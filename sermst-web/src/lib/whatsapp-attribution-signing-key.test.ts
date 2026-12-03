import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createPublicKey, sign, verify } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { RotatingWhatsAppAttributionKeyStore } from './whatsapp-attribution-signing-key';

const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');
const temporaryDirectories: string[] = [];
type TestStoreOptions = {
  now: () => number;
  rotationIntervalMs?: number;
  previousKeyOverlapMs?: number;
};

async function makeStore(options: TestStoreOptions) {
  const directory = await mkdtemp(path.join(tmpdir(), 'sermst-attribution-keys-'));
  temporaryDirectories.push(directory);
  const store = new RotatingWhatsAppAttributionKeyStore({ directory, ...options });
  return { store, directory };
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe('RotatingWhatsAppAttributionKeyStore', () => {
  it('persists the current signing key across store instances', async () => {
    const now = 1_000;
    const { store, directory } = await makeStore({ now: () => now });
    const firstKey = await store.getSigningKey();
    const restoredStore = new RotatingWhatsAppAttributionKeyStore({ directory, now: () => now });

    await expect(restoredStore.getSigningKey()).resolves.toMatchObject({ kid: firstKey.kid });
  });

  it('fails closed when the persisted key state is corrupt', async () => {
    const now = 1_000;
    const { store, directory } = await makeStore({ now: () => now });
    await store.getSigningKey();

    const file = path.join(directory, 'keys.json');
    const corrupt = '{"version":1,';
    await writeFile(file, corrupt, 'utf8');

    const restoredStore = new RotatingWhatsAppAttributionKeyStore({ directory, now: () => now });
    await expect(restoredStore.getSigningKey()).rejects.toThrow('Persisted WhatsApp attribution key state is invalid.');
    await expect(readFile(file, 'utf8')).resolves.toBe(corrupt);
  });

  it('rotates automatically and exposes the prior public key only during overlap', async () => {
    let now = 1_000;
    const { store } = await makeStore({
      now: () => now,
      rotationIntervalMs: 100,
      previousKeyOverlapMs: 50,
    });
    const oldKey = await store.getSigningKey();
    const payload = Buffer.from('timestamp.{}');
    const oldSignature = sign(null, payload, oldKey.privateKey);

    now += 100;
    const newKey = await store.getSigningKey();
    expect(newKey.kid).not.toBe(oldKey.kid);

    const overlapJwks = await store.getJwks();
    expect(overlapJwks.keys.map(({ kid }) => kid)).toEqual([newKey.kid, oldKey.kid]);
    const oldJwk = overlapJwks.keys.find(({ kid }) => kid === oldKey.kid);
    expect(oldJwk).toBeDefined();
    const oldPublicKey = createPublicKey({
      key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(oldJwk!.x, 'base64url')]),
      format: 'der',
      type: 'spki',
    });
    expect(verify(null, payload, oldPublicKey, oldSignature)).toBe(true);

    now += 51;
    await expect(store.getJwks()).resolves.toMatchObject({ keys: [{ kid: newKey.kid }] });
  });
});