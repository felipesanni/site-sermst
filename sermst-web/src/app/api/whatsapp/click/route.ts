import { sign, type KeyObject } from 'node:crypto';
import { getWhatsAppAttributionSigningKeyStore } from '@/lib/whatsapp-attribution-signing-key';
import { WHATSAPP_ATTRIBUTION_BUTTON_IDS } from '@/lib/whatsapp-attribution-contract';

export const runtime = 'nodejs';

const MAX_BODY_BYTES = 8_192;
const ATTRIBUTION_FIELDS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'origem',
] as const;

const SOURCE_CONTEXT_FIELDS = [
  'source',
  'medium',
  'classification',
  'referrer_host',
] as const;

const ALLOWED_BUTTON_IDS: ReadonlySet<string> = new Set(
  WHATSAPP_ATTRIBUTION_BUTTON_IDS,
);

type AttributionSourceContext = {
  source: string;
  medium: string;
  classification: string;
  referrer_host: string;
};

type AttributionTouch = Record<(typeof ATTRIBUTION_FIELDS)[number], string> & {
  source_context?: AttributionSourceContext;
};

type ClickEvent = {
  schema_version: 1;
  event: 'whatsapp_click';
  click_id: string;
  occurred_at: string;
  button_id: string;
  entry_page: string;
  click_page: string;
  attribution: {
    first_touch: AttributionTouch;
    last_touch: AttributionTouch;
  };
};

function corsHeaders(origin: string): HeadersInit {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '600',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
}

function jsonResponse(body: Record<string, unknown>, status = 200, origin?: string): Response {
  return Response.json(body, {
    status,
    headers: origin ? corsHeaders(origin) : { 'Cache-Control': 'no-store' },
  });
}

function hasExactKeys(value: Record<string, unknown>, allowedKeys: readonly string[]): boolean {
  return (
    Object.keys(value).length === allowedKeys.length &&
    Object.keys(value).every((key) => allowedKeys.includes(key))
  );
}

function hasOnlyKeys(value: Record<string, unknown>, allowedKeys: readonly string[]): boolean {
  return Object.keys(value).every((key) => allowedKeys.includes(key));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isSafeAttributionValue(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 100) return false;
  if (value === '') return true;

  return (
    value === value.trim().normalize('NFKC') &&
    /^[\p{L}\p{N} _~.-]+$/u.test(value) &&
    !/^\+?\d[\d\s().-]{7,}\d$/u.test(value)
  );
}

function parseSourceContext(value: unknown): AttributionSourceContext | null {
  if (!isPlainObject(value) || !hasExactKeys(value, SOURCE_CONTEXT_FIELDS)) return null;
  if (
    !isSafeAttributionValue(value.source) ||
    !isSafeAttributionValue(value.medium) ||
    typeof value.classification !== 'string' ||
    value.classification.length > 80 ||
    !/^[a-z0-9_]+$/iu.test(value.classification) ||
    typeof value.referrer_host !== 'string' ||
    value.referrer_host.length > 253 ||
    (value.referrer_host !== '' && !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*$/iu.test(value.referrer_host))
  ) {
    return null;
  }

  return {
    source: value.source,
    medium: value.medium,
    classification: value.classification,
    referrer_host: value.referrer_host,
  };
}

function parseTouch(value: unknown): AttributionTouch | null {
  if (
    !isPlainObject(value) ||
    !ATTRIBUTION_FIELDS.every((key) => Object.hasOwn(value, key)) ||
    !hasOnlyKeys(value, [...ATTRIBUTION_FIELDS, 'source_context'])
  ) {
    return null;
  }
  if (!ATTRIBUTION_FIELDS.every((key) => isSafeAttributionValue(value[key]))) return null;

  const hasSourceContext = Object.hasOwn(value, 'source_context');
  const sourceContext = hasSourceContext ? parseSourceContext(value.source_context) : null;
  if (hasSourceContext && !sourceContext) return null;

  return {
    ...Object.fromEntries(ATTRIBUTION_FIELDS.map((key) => [key, value[key]])),
    ...(sourceContext ? { source_context: sourceContext } : {}),
  } as AttributionTouch;
}

function isSafePath(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 512 &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !/[?#\\\u0000-\u001f]/u.test(value)
  );
}

function parseClickEvent(value: unknown): Omit<ClickEvent, 'occurred_at'> | null {
  const topLevelKeys = [
    'schema_version',
    'event',
    'click_id',
    'button_id',
    'entry_page',
    'click_page',
    'attribution',
  ] as const;
  if (!isPlainObject(value) || !hasExactKeys(value, topLevelKeys)) return null;

  if (
    value.schema_version !== 1 ||
    value.event !== 'whatsapp_click' ||
    typeof value.click_id !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(value.click_id) ||
    typeof value.button_id !== 'string' ||
    !ALLOWED_BUTTON_IDS.has(value.button_id) ||
    !isSafePath(value.entry_page) ||
    !isSafePath(value.click_page) ||
    !isPlainObject(value.attribution) ||
    !hasExactKeys(value.attribution, ['first_touch', 'last_touch'])
  ) {
    return null;
  }

  const firstTouch = parseTouch(value.attribution.first_touch);
  const lastTouch = parseTouch(value.attribution.last_touch);
  if (!firstTouch || !lastTouch) return null;

  return {
    schema_version: 1,
    event: 'whatsapp_click',
    click_id: value.click_id,
    button_id: value.button_id,
    entry_page: value.entry_page,
    click_page: value.click_page,
    attribution: { first_touch: firstTouch, last_touch: lastTouch },
  };
}

async function readBoundedBody(request: Request): Promise<string | null> {
  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (declaredLength > MAX_BODY_BYTES) return null;

  if (!request.body) return '';

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(body);
  } catch {
    return null;
  }
}

function getExpectedOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || request.headers.get('host') || url.host;
  const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const protocol = forwardedProto || url.protocol.replace(':', '');

  try {
    return new URL(`${protocol}://${host}`).origin;
  } catch {
    return url.origin;
  }
}

function getRequestHostname(request: Request): string {
  const rawHost = request.headers.get('host')?.split(',')[0]?.trim()
    || request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
    || new URL(request.url).host;
  const match = /^([a-z0-9.-]+)(?::\d{1,5})?$/iu.exec(rawHost);
  return match?.[1]?.toLowerCase() ?? '';
}

function getAllowedOrigin(request: Request): string | null {
  const origin = request.headers.get('origin');
  if (!origin) return null;

  try {
    if (new URL(origin).origin !== origin) return null;
  } catch {
    return null;
  }

  const trustedSiteOrigins = new Set([
    'https://sermst.com.br',
    'https://www.sermst.com.br',
  ]);
  if (origin !== getExpectedOrigin(request) && !trustedSiteOrigins.has(origin)) return null;

  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'same-site') return null;

  const requiredIngressHost = process.env.WHATSAPP_CLICK_INGRESS_HOST?.trim().toLowerCase();
  if (!requiredIngressHost && process.env.NODE_ENV === 'production') return null;
  if (requiredIngressHost && getRequestHostname(request) !== requiredIngressHost) return null;

  return origin;
}

export async function OPTIONS(request: Request): Promise<Response> {
  const origin = getAllowedOrigin(request);
  if (!origin) return jsonResponse({ ok: false, error: 'Requisição não permitida.' }, 403);

  const requestedMethod = request.headers.get('access-control-request-method')?.toUpperCase();
  const requestedHeaders = (request.headers.get('access-control-request-headers') ?? '')
    .split(',')
    .map((header) => header.trim().toLowerCase())
    .filter(Boolean);
  if (requestedMethod !== 'POST' || requestedHeaders.some((header) => header !== 'content-type')) {
    return jsonResponse({ ok: false, error: 'Preflight não permitido.' }, 403, origin);
  }

  return new Response(null, { status: 204, headers: corsHeaders(origin) });
}

export async function POST(request: Request): Promise<Response> {
  const origin = getAllowedOrigin(request);
  if (!origin) return jsonResponse({ ok: false, error: 'Requisição não permitida.' }, 403);
  const respond = (body: Record<string, unknown>, status = 200) => jsonResponse(body, status, origin);

  if (process.env.WHATSAPP_CLICK_GATEWAY_RATE_LIMIT_CONFIGURED !== 'true') {
    return respond(
      { ok: false, status: 'gateway_rate_limit_not_configured' },
      503,
    );
  }

  const contentType = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (contentType !== 'application/json') {
    return respond({ ok: false, error: 'Content-Type inválido.' }, 415);
  }

  const rawBody = await readBoundedBody(request);
  if (rawBody === null) {
    return respond({ ok: false, error: 'Payload acima do limite permitido.' }, 413);
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return respond({ ok: false, error: 'Payload inválido.' }, 400);
  }

  const clickEvent = parseClickEvent(parsedBody);
  if (!clickEvent) {
    return respond({ ok: false, error: 'Formato de atribuição inválido.' }, 400);
  }

  const endpoint = process.env.CHATFLOW_ATTRIBUTION_ENDPOINT?.trim();
  if (!endpoint) {
    return respond({ ok: true, forwarded: false, status: 'integration_not_configured' }, 202);
  }

  let endpointUrl: URL;
  try {
    endpointUrl = new URL(endpoint);
  } catch {
    return respond({ ok: false, error: 'Endpoint de atribuição inválido.' }, 503);
  }
  const isPrivateServiceHost = /^[a-z0-9][a-z0-9_-]{0,62}$/iu.test(endpointUrl.hostname)
    && endpointUrl.hostname.toLowerCase() !== 'localhost';
  if (
    endpointUrl.username
    || endpointUrl.password
    || (endpointUrl.protocol !== 'https:' && !(endpointUrl.protocol === 'http:' && isPrivateServiceHost))
  ) {
    return respond({ ok: false, error: 'Use HTTPS público ou o hostname privado de serviço do Easypanel.' }, 503);
  }

  const outgoingEvent: ClickEvent = {
    ...clickEvent,
    occurred_at: new Date().toISOString(),
  };
  const outgoingBody = JSON.stringify(outgoingEvent);
  const timestamp = Math.floor(Date.now() / 1_000).toString();
  let signingKey: { kid: string; privateKey: KeyObject };
  try {
    signingKey = await getWhatsAppAttributionSigningKeyStore().getSigningKey();
  } catch {
    return respond({ ok: false, error: 'A chave de atribuição não está disponível.' }, 503);
  }
  const signature = sign(null, Buffer.from(`${timestamp}.${outgoingBody}`, 'utf8'), signingKey.privateKey)
    .toString('base64url');

  try {
    const response = await fetch(endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Site-Timestamp': timestamp,
        'X-Site-Key-Id': signingKey.kid,
        'X-Site-Signature': `v2=${signature}`,
        'Idempotency-Key': clickEvent.click_id,
      },
      body: outgoingBody,
      signal: AbortSignal.timeout(5_000),
      cache: 'no-store',
    });

    if (!response.ok) {
      return respond({ ok: false, error: 'O destino de atribuição não aceitou o evento.' }, 502);
    }

    return respond({ ok: true, forwarded: true }, 202);
  } catch {
    return respond({ ok: false, error: 'Não foi possível encaminhar a atribuição.' }, 502);
  }
}
