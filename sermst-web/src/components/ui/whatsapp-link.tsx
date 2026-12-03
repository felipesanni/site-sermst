'use client';

import { usePathname } from 'next/navigation';
import Image from 'next/image';
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from 'react';
import { createWhatsAppClickPayload } from '@/lib/whatsapp-attribution';
import type { WhatsAppAttributionButtonId } from '@/lib/whatsapp-attribution-contract';

const PHONE = '5511915146447';
const CORRELATION_MARKER_ENABLED =
  process.env.NEXT_PUBLIC_WHATSAPP_CORRELATION_MARKER_ENABLED === 'true';

function getWhatsAppMessage(pathname: string, customMessage?: string): string {
  if (customMessage) return customMessage;

  if (pathname === '/')
    return 'Olá! Vim pela Home do site da SERMST e gostaria de um orçamento';
  if (pathname.startsWith('/servicos'))
    return 'Olá! Vim pela página de Serviços da SERMST e gostaria de um orçamento';
  if (pathname.startsWith('/saude'))
    return 'Olá! Vim pela página de Saúde Ocupacional da SERMST e gostaria de mais informações';
  if (pathname.startsWith('/rh'))
    return 'Olá! Vim pela página de RH e eSocial da SERMST e preciso de ajuda';
  if (pathname.startsWith('/normas'))
    return 'Olá! Vim pela página de Normas Regulamentadoras da SERMST';
  if (pathname.startsWith('/treinamentos'))
    return 'Olá! Vim pela página de Treinamentos da SERMST e gostaria de um orçamento';
  if (pathname.startsWith('/dicionario'))
    return 'Olá! Vim pelo Dicionário SST da SERMST';
  if (pathname === '/contato')
    return 'Olá! Vim pela página de Contato da SERMST e gostaria de falar com a equipe';
  if (pathname === '/quem-somos')
    return 'Olá! Vim pela página Quem Somos da SERMST e gostaria de mais informações';
  if (pathname === '/a-clinica')
    return 'Olá! Vim pela página da Clínica SERMST e gostaria de mais informações';
  if (pathname === '/solucoes')
    return 'Olá! Vim pela página de Soluções da SERMST e gostaria de um orçamento';
  if (pathname === '/guia')
    return 'Olá! Vim pelo Guia de Encaminhamento da SERMST';
  return 'Olá! Vim pelo site da SERMST e gostaria de mais informações';
}

function buildUrl(pathname: string, customMessage?: string): string {
  return `https://wa.me/${PHONE}?text=${encodeURIComponent(getWhatsAppMessage(pathname, customMessage))}`;
}

function withInvisibleCorrelationMarker(href: string, clickId: string): string {
  if (!CORRELATION_MARKER_ENABLED) return href;

  try {
    const url = new URL(href);
    if (!['wa.me', 'www.wa.me', 'api.whatsapp.com'].includes(url.hostname)) return href;

    const id = clickId.replaceAll('-', '');
    const encodedId = Array.from(id, (digit) =>
      String.fromCodePoint(0xfe00 + Number.parseInt(digit, 16)),
    ).join('');
    const message = url.searchParams.get('text') ?? '';
    url.searchParams.set('text', `${message}\u2063${encodedId}\u2063`);
    return url.toString();
  } catch {
    return href;
  }
}

function submitAttribution(payload: ReturnType<typeof createWhatsAppClickPayload>): void {
  if (!payload || typeof window === 'undefined') return;

  const endpoint = process.env.NEXT_PUBLIC_WHATSAPP_CLICK_ENDPOINT?.trim() || '/api/whatsapp/click';

  try {
    void fetch(endpoint, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // A falha de medição nunca deve atrasar ou impedir a abertura do WhatsApp.
    });
  } catch {
    // The anchor's normal navigation remains available if fetch is unavailable.
  }
}

function trackWhatsAppClick(
  pathname: string,
  placement: WhatsAppAttributionButtonId,
  clickId: string,
): void {
  if (typeof window === 'undefined') return;

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: 'sermst_whatsapp_click',
    click_id: clickId,
    cta_placement: placement,
    conversion_stage: 'contato_iniciado',
    page_path: pathname,
  });
}

type TrackedWhatsAppLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'href' | 'onClick'
> & {
  href?: string;
  message?: string;
  placement: WhatsAppAttributionButtonId;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  children?: ReactNode;
};

/** Shared click capture for every WhatsApp link, including custom message links. */
export function WhatsAppTrackedLink({
  href,
  message,
  placement,
  onClick,
  onAuxClick,
  children,
  rel,
  ...anchorProps
}: TrackedWhatsAppLinkProps) {
  const pathname = usePathname() || '/';
  const resolvedHref = href ?? buildUrl(pathname, message);

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0) return;

    recordClick(event);
  }

  function handleAuxClick(event: MouseEvent<HTMLAnchorElement>) {
    onAuxClick?.(event);
    if (event.defaultPrevented || event.button !== 1) return;

    recordClick(event);
  }

  function recordClick(event: MouseEvent<HTMLAnchorElement>) {
    const payload = createWhatsAppClickPayload(placement, pathname);
    if (!payload) return;

    // Update the link synchronously so the browser opens WhatsApp in the same gesture.
    event.currentTarget.href = withInvisibleCorrelationMarker(resolvedHref, payload.click_id);
    trackWhatsAppClick(pathname, placement, payload.click_id);
    submitAttribution(payload);
  }

  const safeRel = anchorProps.target === '_blank' ? rel ?? 'noopener noreferrer' : rel;

  return (
    <a
      {...anchorProps}
      href={resolvedHref}
      rel={safeRel}
      onClick={handleClick}
      onAuxClick={handleAuxClick}
      data-analytics-cta="whatsapp"
      data-analytics-placement={placement}
    >
      {children}
    </a>
  );
}

/** Botão rosa do topo (desktop) */
export function WhatsAppHeaderLink() {
  return (
    <WhatsAppTrackedLink
      target="_blank"
      placement="header_button"
      className="force-pink-btn flex items-center gap-2 rounded px-6 py-2 text-sm font-bold text-white shadow-lg transition-colors"
    >
      <Image
        src="/images/site/whatsapp.png"
        alt="WhatsApp"
        width={20}
        height={20}
        className="h-5 w-5 object-contain brightness-0 invert"
      />
      (11) 91514-6447
    </WhatsAppTrackedLink>
  );
}

/** Link textual do topo (desktop) */
export function WhatsAppHeaderTextLink() {
  return (
    <WhatsAppTrackedLink
      target="_blank"
      placement="header_text"
      className="flex items-center gap-2 text-sm font-medium transition-colors hover:text-accent-pink"
    >
      <Image
        src="/images/site/whatsapp.png"
        alt="WhatsApp"
        width={16}
        height={16}
        className="h-4 w-4 object-contain [filter:brightness(0)_saturate(100%)_invert(14%)_sepia(98%)_saturate(2600%)_hue-rotate(334deg)_brightness(95%)_contrast(110%)]"
      />
      Falar no WhatsApp
    </WhatsAppTrackedLink>
  );
}

/** Botão do menu mobile */
export function WhatsAppMobileLink() {
  return (
    <WhatsAppTrackedLink
      target="_blank"
      placement="mobile_menu"
      className="flex items-center justify-center gap-2 rounded-2xl bg-accent-pink px-4 py-3 text-sm font-bold text-white shadow-lg"
    >
      <Image
        src="/images/site/whatsapp.png"
        alt="WhatsApp"
        width={16}
        height={16}
        className="h-4 w-4 object-contain brightness-0 invert"
      />
      WhatsApp
    </WhatsAppTrackedLink>
  );
}

/** Botão flutuante (canto inferior direito) */
export function WhatsAppFloatingButton() {
  return (
    <WhatsAppTrackedLink
      target="_blank"
      placement="floating_button"
      aria-label="Fale pelo WhatsApp"
      className="force-whatsapp-bg fixed bottom-6 right-6 z-50 flex items-center justify-center rounded-full border-2 border-white p-4 shadow-[0_10px_30px_rgba(37,211,102,0.4)] transition-transform hover:scale-110"
    >
      <Image
        src="/images/site/whatsapp.png"
        alt="WhatsApp"
        width={32}
        height={32}
        className="h-8 w-8 object-contain brightness-0 invert drop-shadow-md"
      />
      <span className="force-pink-btn absolute -right-1 -top-1 h-4 w-4 animate-pulse rounded-full border-2 border-white" />
    </WhatsAppTrackedLink>
  );
}

export function WhatsAppInlineLink({
  label,
  className,
  placement,
  message,
  href,
  children,
  onClick,
}: {
  label?: string;
  className?: string;
  placement: WhatsAppAttributionButtonId;
  message?: string;
  href?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  children?: ReactNode;
}) {
  return (
    <WhatsAppTrackedLink
      href={href}
      message={message}
      target="_blank"
      placement={placement}
      className={className}
      onClick={onClick}
    >
      {children ?? label}
    </WhatsAppTrackedLink>
  );
}
