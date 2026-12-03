import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WHATSAPP_ATTRIBUTION_STORAGE_KEY } from '@/lib/whatsapp-attribution'

describe('WhatsApp attribution', () => {
  beforeEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
    window.localStorage.clear()
    window.history.replaceState({}, '', '/')
  })

  it('captures UTMs when the public build flag is enabled', async () => {
    vi.stubEnv('NEXT_PUBLIC_WHATSAPP_ATTRIBUTION_CAPTURE_ENABLED', 'true')
    const { captureWhatsAppAttribution } = await import('@/lib/whatsapp-attribution')
    window.history.replaceState(
      {},
      '',
      '/?origem=instagram_organico&utm_source=instagram&utm_medium=organic&utm_campaign=bio&utm_content=perfil',
    )

    expect(captureWhatsAppAttribution()).toMatchObject({
      schema_version: 1,
      entry_page: '/',
      first_touch: {
        origem: 'instagram_organico',
        utm_source: 'instagram',
        utm_medium: 'organic',
        utm_campaign: 'bio',
        utm_content: 'perfil',
      },
      last_touch: {
        origem: 'instagram_organico',
        utm_source: 'instagram',
        utm_medium: 'organic',
        utm_campaign: 'bio',
        utm_content: 'perfil',
      },
    })
    expect(window.localStorage.getItem(WHATSAPP_ATTRIBUTION_STORAGE_KEY)).toContain('"utm_source":"instagram"')
  })

  it('preserves first touch and updates last touch on a later attributed visit', async () => {
    vi.stubEnv('NEXT_PUBLIC_WHATSAPP_ATTRIBUTION_CAPTURE_ENABLED', 'true')
    const { captureWhatsAppAttribution } = await import('@/lib/whatsapp-attribution')
    window.history.replaceState({}, '', '/servicos?utm_source=instagram&utm_medium=organic')
    captureWhatsAppAttribution()

    window.history.replaceState({}, '', '/contato')
    expect(captureWhatsAppAttribution()).toMatchObject({
      entry_page: '/servicos',
      first_touch: { utm_source: 'instagram', utm_medium: 'organic' },
      last_touch: { utm_source: 'instagram', utm_medium: 'organic' },
    })

    window.history.replaceState({}, '', '/contato?utm_source=google&utm_medium=cpc&utm_campaign=pesquisa')
    expect(captureWhatsAppAttribution()).toMatchObject({
      entry_page: '/servicos',
      first_touch: { utm_source: 'instagram', utm_medium: 'organic' },
      last_touch: { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'pesquisa' },
    })
  })

  it('creates a unique click payload with the captured UTMs', async () => {
    vi.stubEnv('NEXT_PUBLIC_WHATSAPP_ATTRIBUTION_CAPTURE_ENABLED', 'true')
    const { createWhatsAppClickPayload } = await import('@/lib/whatsapp-attribution')
    window.history.replaceState({}, '', '/?utm_source=instagram&utm_medium=organic&utm_campaign=bio')

    const payload = createWhatsAppClickPayload('floating_button', '/')

    expect(payload?.click_id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
    expect(payload).toMatchObject({
      schema_version: 1,
      event: 'whatsapp_click',
      button_id: 'floating_button',
      entry_page: '/',
      click_page: '/',
      attribution: {
        first_touch: {
          utm_source: 'instagram',
          utm_medium: 'organic',
          utm_campaign: 'bio',
        },
        last_touch: {
          utm_source: 'instagram',
          utm_medium: 'organic',
          utm_campaign: 'bio',
        },
      },
    })
  })

  it('does not store attribution while capture is disabled', async () => {
    vi.stubEnv('NEXT_PUBLIC_WHATSAPP_ATTRIBUTION_CAPTURE_ENABLED', 'false')
    const { captureWhatsAppAttribution } = await import('@/lib/whatsapp-attribution')
    window.history.replaceState({}, '', '/?utm_source=instagram&utm_medium=organic')

    expect(captureWhatsAppAttribution()).toBeNull()
    expect(window.localStorage.getItem(WHATSAPP_ATTRIBUTION_STORAGE_KEY)).toBeNull()
  })
})
