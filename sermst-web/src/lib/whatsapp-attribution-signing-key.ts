import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, type KeyObject, randomUUID } from 'node:crypto';
import { chmod, mkdir, open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';

const DEFAULT_ROTATION_INTERVAL_MS = 90 * 24 * 60 * 60 * 1_000;
const DEFAULT_PREVIOUS_KEY_OVERLAP_MS = 15 * 60 * 1_000;
const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');
const LOCK_STALE_AFTER_MS = 30_000;
const LOCK_WAIT_MS = 10_000;

export type WhatsAppAttributionJwk = {
  alg: 'EdDSA';
  crv: 'Ed25519';
  kid: string;
  kty: 'OKP';
  use: 'sig';
  x: string;
};

type StoredPublicKey = {
  kid: string;
  jwk: WhatsAppAttributionJwk;
  validUntil: number;
};

type StoredCurrentKey = {
  createdAt: number;
  kid: string;
  privateKeyPkcs8Base64: string;
  jwk: WhatsAppAttributionJwk;
};

type StoredKeySet = {
  version: 1;
  current: StoredCurrentKey;
  previous: StoredPublicKey[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function keyIdFor(publicBytes: Buffer): string {
  return createHash('sha256').update(publicBytes).digest('hex').slice(0, 32);
}

function makePublicJwk(publicKey: KeyObject): WhatsAppAttributionJwk {
  const exported = publicKey.export({ format: 'jwk' });
  if (!exported.x || exported.crv !== 'Ed25519' || exported.kty !== 'OKP') {
    throw new Error('Generated attribution key is not Ed25519.');
  }

  const publicBytes = Buffer.from(exported.x, 'base64url');
  if (publicBytes.byteLength !== 32) throw new Error('Generated attribution public key has an invalid length.');

  return {
    alg: 'EdDSA',
    crv: 'Ed25519',
    kid: keyIdFor(publicBytes),
    kty: 'OKP',
    use: 'sig',
    x: exported.x,
  };
}

function validatePublicJwk(value: unknown): WhatsAppAttributionJwk | null {
  if (
    !isRecord(value)
    || value.alg !== 'EdDSA'
    || value.crv !== 'Ed25519'
    || typeof value.kid !== 'string'
    || !/^[0-9a-f]{32}$/u.test(value.kid)
    || value.kty !== 'OKP'
    || value.use !== 'sig'
    || typeof value.x !== 'string'
    || !/^[A-Za-z0-9_-]{43}$/u.test(value.x)
    || Object.keys(value).some((key) => !['alg', 'crv', 'kid', 'kty', 'use', 'x'].includes(key))
  ) {
    return null;
  }

  const publicBytes = Buffer.from(value.x, 'base64url');
  if (publicBytes.byteLength !== 32 || keyIdFor(publicBytes) !== value.kid) return null;

  try {
    const publicKey = createPublicKey({ key: Buffer.concat([ED25519_SPKI_PREFIX, publicBytes]), format: 'der', type: 'spki' });
    return publicKey.asymmetricKeyType === 'ed25519' ? value as WhatsAppAttributionJwk : null;
  } catch {
    return null;
  }
}

function parseStoredKeySet(raw: string): StoredKeySet | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(value) || value.version !== 1 || !isRecord(value.current) || !Array.isArray(value.previous)) {
    return null;
  }

  const current = value.current;
  const currentJwk = validatePublicJwk(current.jwk);
  if (
    typeof current.createdAt !== 'number'
    || !Number.isFinite(current.createdAt)
    || typeof current.kid !== 'string'
    || typeof current.privateKeyPkcs8Base64 !== 'string'
    || !currentJwk
    || current.kid !== currentJwk.kid
  ) {
    return null;
  }

  let privateKey: KeyObject;
  try {
    privateKey = createPrivateKey({
      key: Buffer.from(current.privateKeyPkcs8Base64, 'base64'),
      format: 'der',
      type: 'pkcs8',
    });
  } catch {
    return null;
  }
  if (privateKey.asymmetricKeyType !== 'ed25519') return null;

  const derivedJwk = makePublicJwk(createPublicKey(privateKey));
  if (derivedJwk.kid !== currentJwk.kid || derivedJwk.x !== currentJwk.x) return null;

  const previous: StoredPublicKey[] = [];
  for (const previousValue of value.previous) {
    if (!isRecord(previousValue)) return null;
    const jwk = validatePublicJwk(previousValue.jwk);
    if (
      !jwk
      || previousValue.kid !== jwk.kid
      || typeof previousValue.validUntil !== 'number'
      || !Number.isFinite(previousValue.validUntil)
      || jwk.kid === currentJwk.kid
      || previous.some((key) => key.kid === jwk.kid)
    ) {
      return null;
    }
    previous.push({ kid: jwk.kid, jwk, validUntil: previousValue.validUntil });
  }

  return {
    version: 1,
    current: {
      createdAt: current.createdAt,
      kid: currentJwk.kid,
      privateKeyPkcs8Base64: current.privateKeyPkcs8Base64,
      jwk: currentJwk,
    },
    previous,
  };
}

function newKey(now: number): StoredCurrentKey {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const jwk = makePublicJwk(publicKey);
  return {
    createdAt: now,
    kid: jwk.kid,
    privateKeyPkcs8Base64: privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64'),
    jwk,
  };
}

export class RotatingWhatsAppAttributionKeyStore {
  constructor(
    private readonly options: {
      directory: string;
      now?: () => number;
      rotationIntervalMs?: number;
      previousKeyOverlapMs?: number;
    },
  ) {}

  async getSigningKey(): Promise<{ kid: string; privateKey: KeyObject }> {
    const state = await this.getCurrentState();
    return {
      kid: state.current.kid,
      privateKey: createPrivateKey({
        key: Buffer.from(state.current.privateKeyPkcs8Base64, 'base64'),
        format: 'der',
        type: 'pkcs8',
      }),
    };
  }

  async getJwks(): Promise<{ keys: WhatsAppAttributionJwk[] }> {
    const state = await this.getCurrentState();
    const now = this.now();
    return {
      keys: [
        state.current.jwk,
        ...state.previous.filter((key) => key.validUntil > now).map((key) => key.jwk),
      ],
    };
  }

  private now(): number {
    return (this.options.now ?? Date.now)();
  }

  private filePath(): string {
    return path.join(this.options.directory, 'keys.json');
  }

  private async readState(): Promise<StoredKeySet | null> {
    let raw: string;
    try {
      raw = await readFile(this.filePath(), 'utf8');
    } catch (error) {
      if (isRecord(error) && error.code === 'ENOENT') return null;
      throw error;
    }

    const state = parseStoredKeySet(raw);
    if (!state) throw new Error('Persisted WhatsApp attribution key state is invalid.');
    return state;
  }

  private async getCurrentState(): Promise<StoredKeySet> {
    await mkdir(this.options.directory, { recursive: true, mode: 0o700 });
    await chmod(this.options.directory, 0o700);
    await rm(`${this.filePath()}.bak`, { force: true });
    const rotationInterval = this.options.rotationIntervalMs ?? DEFAULT_ROTATION_INTERVAL_MS;
    const current = await this.readState();
    if (current && this.now() - current.current.createdAt < rotationInterval) return current;

    const releaseLock = await this.acquireLock();
    try {
      const latest = await this.readState();
      const now = this.now();
      if (latest && now - latest.current.createdAt < rotationInterval) return latest;

      const previousKeyOverlap = this.options.previousKeyOverlapMs ?? DEFAULT_PREVIOUS_KEY_OVERLAP_MS;
      const previous = latest
        ? [
            ...latest.previous.filter((key) => key.validUntil > now),
            { kid: latest.current.kid, jwk: latest.current.jwk, validUntil: now + previousKeyOverlap },
          ].slice(-7)
        : [];
      const next: StoredKeySet = {
        version: 1,
        current: newKey(now),
        previous,
      };

      await this.writeState(next);
      return next;
    } finally {
      await releaseLock();
    }
  }

  private async writeState(state: StoredKeySet): Promise<void> {
    const file = this.filePath();
    const temporary = `${file}.${randomUUID()}.tmp`;
    await writeFile(temporary, JSON.stringify(state), { flag: 'wx', mode: 0o600 });
    await chmod(temporary, 0o600);
    await rename(temporary, file);
    await rm(`${file}.bak`, { force: true });
  }

  private async acquireLock(): Promise<() => Promise<void>> {
    const lockPath = path.join(this.options.directory, 'keys.lock');
    const deadline = this.now() + LOCK_WAIT_MS;

    while (this.now() < deadline) {
      try {
        const lock = await open(lockPath, 'wx', 0o600);
        await lock.writeFile(JSON.stringify({ acquiredAt: this.now() }));
        return async () => {
          await lock.close();
          await rm(lockPath, { force: true });
        };
      } catch (error) {
        if (!isRecord(error) || error.code !== 'EEXIST') throw error;

        try {
          const lockStats = await stat(lockPath);
          if (this.now() - lockStats.mtimeMs > LOCK_STALE_AFTER_MS) {
            await rm(lockPath, { force: true });
            continue;
          }
        } catch {
          continue;
        }

        await delay(50);
      }
    }

    throw new Error('Timed out while waiting for the WhatsApp attribution key store lock.');
  }
}

function defaultKeyStore(): RotatingWhatsAppAttributionKeyStore {
  const configuredDirectory = process.env.WHATSAPP_ATTRIBUTION_KEY_STORE_DIR?.trim();
  if (process.env.NODE_ENV === 'production' && !configuredDirectory) {
    throw new Error('WHATSAPP_ATTRIBUTION_KEY_STORE_DIR must point to persistent storage in production.');
  }

  return new RotatingWhatsAppAttributionKeyStore({
    directory: configuredDirectory || path.join(tmpdir(), 'sermst-whatsapp-attribution-keys'),
  });
}

let singleton: RotatingWhatsAppAttributionKeyStore | null = null;

export function getWhatsAppAttributionSigningKeyStore(): RotatingWhatsAppAttributionKeyStore {
  singleton ??= defaultKeyStore();
  return singleton;
}
