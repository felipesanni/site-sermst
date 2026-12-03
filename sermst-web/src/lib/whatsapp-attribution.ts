export const WHATSAPP_ATTRIBUTION_STORAGE_KEY = 'sermst_whatsapp_attribution_v1';

const ATTRIBUTION_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'origem',
] as const;

export type WhatsAppAttributionKey = (typeof ATTRIBUTION_KEYS)[number];

export type WhatsAppAttributionTouch = Record<WhatsAppAttributionKey, string>;

export type WhatsAppAttributionState = {
  schema_version: 1;
  entry_page: string;
  first_touch: WhatsAppAttributionTouch;
  last_touch: WhatsAppAttributionTouch;
};

export type WhatsAppClickPayload = {
  schema_version: 1;
  event: 'whatsapp_click';
  click_id: string;
  button_id: string;
  entry_page: string;
  click_page: string;
  attribution: {
    first_touch: WhatsAppAttributionTouch;
    last_touch: WhatsAppAttributionTouch;
  };
};

const EMPTY_TOUCH: WhatsAppAttributionTouch = {
  utm_source: '',
  utm_medium: '',
  utm_campaign: '',
  utm_content: '',
  utm_term: '',
  origem: '',
};

let memoryState: WhatsAppAttributionState | null = null;
// Default on so missing build-time env values cannot silently disable browser capture.
const CAPTURE_ENABLED =
  process.env.NEXT_PUBLIC_WHATSAPP_ATTRIBUTION_CAPTURE_ENABLED !== 'false';

function clearStoredState(): void {
  memoryState = null;
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.removeItem(WHATSAPP_ATTRIBUTION_STORAGE_KEY);
  } catch {
    // Removing old attribution must not affect normal site navigation.
  }
}

function emptyTouch(): WhatsAppAttributionTouch {
  return { ...EMPTY_TOUCH };
}

function normalizeAttributionValue(value: string | null): string {
  if (!value) return '';

  const normalized = value.trim().normalize('NFKC');
  if (
    normalized.length > 100 ||
    !/^[\p{L}\p{N} _~.-]+$/u.test(normalized) ||
    /^\+?\d[\d\s().-]{7,}\d$/u.test(normalized)
  ) {
    return '';
  }

  return normalized;
}

function normalizePath(value: unknown): string | null {
  if (
    typeof value !== 'string' ||
    value.length > 512 ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    /[?#\\\u0000-\u001f]/u.test(value)
  ) {
    return null;
  }

  return value;
}

function normalizeTouch(value: unknown): WhatsAppAttributionTouch | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;

  const record = value as Record<string, unknown>;
  if (Object.keys(record).some((key) => !ATTRIBUTION_KEYS.includes(key as WhatsAppAttributionKey))) {
    return null;
  }

  const touch = emptyTouch();
  for (const key of ATTRIBUTION_KEYS) {
    const item = record[key];
    if (typeof item !== 'string') return null;
    const normalized = normalizeAttributionValue(item);
    if (item && !normalized) return null;
    touch[key] = normalized;
  }

  return touch;
}

function normalizeState(value: unknown): WhatsAppAttributionState | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;

  const record = value as Record<string, unknown>;
  const entryPage = normalizePath(record.entry_page);
  const firstTouch = normalizeTouch(record.first_touch);
  const lastTouch = normalizeTouch(record.last_touch);
  if (record.schema_version !== 1 || !entryPage || !firstTouch || !lastTouch) return null;

  return {
    schema_version: 1,
    entry_page: entryPage,
    first_touch: firstTouch,
    last_touch: lastTouch,
  };
}

function readStoredState(): WhatsAppAttributionState | null {
  if (typeof window === 'undefined') return memoryState;

  try {
    const stored = window.localStorage.getItem(WHATSAPP_ATTRIBUTION_STORAGE_KEY);
    if (stored) {
      const parsed = normalizeState(JSON.parse(stored));
      if (parsed) {
        memoryState = parsed;
        return parsed;
      }
    }
  } catch {
    // The attribution flow must keep working when browser storage is disabled.
  }

  return memoryState;
}

function writeStoredState(state: WhatsAppAttributionState): void {
  memoryState = state;

  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WHATSAPP_ATTRIBUTION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // The in-memory copy covers the current page when persistent storage is blocked.
  }
}

function getCurrentTouch(url: URL): WhatsAppAttributionTouch {
  const touch = emptyTouch();
  for (const key of ATTRIBUTION_KEYS) {
    touch[key] = normalizeAttributionValue(url.searchParams.get(key));
  }
  return touch;
}

function hasAttribution(touch: WhatsAppAttributionTouch): boolean {
  return ATTRIBUTION_KEYS.some((key) => touch[key] !== '');
}

/** Captures the first landing page once and replaces last touch only on an attributed visit. */
export function captureWhatsAppAttribution(href?: string): WhatsAppAttributionState | null {
  if (typeof window === 'undefined') return null;
  if (!CAPTURE_ENABLED) {
    clearStoredState();
    return null;
  }

  let currentUrl: URL;
  try {
    currentUrl = new URL(href ?? window.location.href, window.location.origin);
  } catch {
    return readStoredState();
  }

  if (currentUrl.origin !== window.location.origin) return readStoredState();

  const currentPath = normalizePath(currentUrl.pathname) ?? '/';
  const currentTouch = getCurrentTouch(currentUrl);
  const existing = readStoredState();

  const state: WhatsAppAttributionState = existing
    ? {
        ...existing,
        last_touch: hasAttribution(currentTouch) ? currentTouch : existing.last_touch,
      }
    : {
        schema_version: 1,
        entry_page: currentPath,
        first_touch: currentTouch,
        last_touch: currentTouch,
      };

  writeStoredState(state);
  return state;
}

function createClickId(): string {
  const cryptoApi = typeof window !== 'undefined' ? window.crypto : undefined;
  if (cryptoApi?.randomUUID) return cryptoApi.randomUUID();

  const bytes = new Uint8Array(16);
  if (cryptoApi?.getRandomValues) {
    cryptoApi.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function createWhatsAppClickPayload(
  buttonId: string,
  clickPage: string,
): WhatsAppClickPayload | null {
  const state = captureWhatsAppAttribution();
  const normalizedClickPage = normalizePath(clickPage);
  if (!state || !normalizedClickPage) return null;

  return {
    schema_version: 1,
    event: 'whatsapp_click',
    click_id: createClickId(),
    button_id: buttonId,
    entry_page: state.entry_page,
    click_page: normalizedClickPage,
    attribution: {
      first_touch: state.first_touch,
      last_touch: state.last_touch,
    },
  };
}
