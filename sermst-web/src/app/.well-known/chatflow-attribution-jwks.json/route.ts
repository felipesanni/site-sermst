import { getWhatsAppAttributionSigningKeyStore } from '@/lib/whatsapp-attribution-signing-key';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(): Promise<Response> {
  try {
    const jwks = await getWhatsAppAttributionSigningKeyStore().getJwks();
    return Response.json(jwks, {
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return Response.json({ error: 'Chaves de atribuição indisponíveis.' }, {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
