'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { captureDiagnosticAttribution } from '@/lib/diagnostic-attribution'
import { captureWhatsAppAttribution } from '@/lib/whatsapp-attribution'

export function RouteAnalyticsTracker() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const hasSkippedInitialPageViewRef = useRef(false)
  const previousLocationRef = useRef<string>('')
  const queryString = searchParams.toString()

  useEffect(() => {
    if (typeof window === 'undefined' || !pathname) {
      return
    }

    const pagePath = `${pathname}${queryString ? `?${queryString}` : ''}`
    const pageLocation = `${window.location.origin}${pagePath}`
    const isClientNavigation = hasSkippedInitialPageViewRef.current
    const pageReferrer = previousLocationRef.current || document.referrer || ''

    // Captura primeiro a origem desta navegação e só então atualiza a atribuição
    // persistente do WhatsApp. Falha de armazenamento nunca deve impedir a navegação.
    try {
      captureDiagnosticAttribution({
        storage: window.sessionStorage,
        href: pageLocation,
        referrer: document.referrer || '',
        siteHost: window.location.hostname,
        isClientNavigation,
      })
    } catch {
      // O fallback do WhatsApp continua disponível quando sessionStorage falha.
    }
    try {
      captureWhatsAppAttribution(pageLocation)
    } catch {
      // A atribuição não deve impedir navegação nem medição de página.
    }

    // O Google tag envia o page_view inicial e detecta as mudancas de historico
    // do App Router. Este componente publica apenas o evento tecnico no dataLayer.
    if (!hasSkippedInitialPageViewRef.current) {
      hasSkippedInitialPageViewRef.current = true
      previousLocationRef.current = pageLocation
      return
    }

    // Evita duplicidade causada por reexecucoes do efeito sem mudanca real de URL.
    if (previousLocationRef.current === pageLocation) {
      return
    }

    window.dataLayer = window.dataLayer || []
    window.dataLayer.push({
      event: 'virtual_page_view',
      page_title: document.title,
      page_path: pagePath,
      page_location: pageLocation,
      page_referrer: pageReferrer,
    })

    previousLocationRef.current = pageLocation
  }, [pathname, queryString])

  return null
}
