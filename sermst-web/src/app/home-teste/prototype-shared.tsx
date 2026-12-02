'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check, Menu, X } from 'lucide-react'
import styles from './page.module.css'
import { proofPoints, regionalCards, serviceGroups, structureItems } from './prototype-data'

const navigation = [
  { href: '#exames-ocupacionais', label: 'Exames' },
  { href: '#solucoes-sst', label: 'Soluções de SST' },
  { href: '#estrutura', label: 'Estrutura' },
  { href: '#diagnostico', label: 'Diagnóstico' },
]

export function PrototypeHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuId = 'home-teste-mobile-navigation'

  useEffect(() => {
    if (!menuOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [menuOpen])

  return (
      <header className={`${styles.siteHeader} ${styles.headerExecutive}`}>
      <div className={styles.headerInner}>
        <Link className={styles.brand} href="/" aria-label="SERMST — página inicial">
          <Image src="/images/site/logo-branco.png" alt="SERMST Gestão Ocupacional" width={156} height={48} priority />
        </Link>

        <nav className={styles.desktopNav} aria-label="Navegação principal">
          {navigation.map((item) => (
            <a key={item.href} href={item.href}>{item.label}</a>
          ))}
        </nav>

        <div className={styles.headerActions}>
          <a className={styles.headerPhone} href="tel:+5511915146447">(11) 91514-6447</a>
          <Link className={styles.headerCta} href="/contato">
            Falar com a equipe <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          <button
            className={styles.menuToggle}
            type="button"
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav className={styles.mobileNav} id={menuId} aria-label="Navegação móvel">
          {navigation.map((item) => (
            <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
              {item.label}<ArrowUpRight size={15} aria-hidden="true" />
            </a>
          ))}
          <Link href="/contato" onClick={() => setMenuOpen(false)}>
            Falar com a equipe<ArrowRight size={16} aria-hidden="true" />
          </Link>
        </nav>
      ) : null}
    </header>
  )
}

export function TrustStrip() {
  return (
    <section className={styles.trustStrip} aria-label="Experiência e alcance da SERMST">
      <div className={styles.trustInner}>
        {proofPoints.map((fact) => (
          <div className={styles.trustItem} key={fact.label}>
            <strong>{fact.value}</strong>
            <span>{fact.label}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

export function ServiceGroups() {
  return (
    <div className={styles.serviceGroups}>
      {serviceGroups.map((group, groupIndex) => (
        <section className={styles.serviceGroup} id={group.id} key={group.id}>
          <div className={styles.serviceGroupHeading} data-reveal="copy">
            <span className={styles.serviceGroupNumber}>0{groupIndex + 1}</span>
            <div>
              <span className={styles.serviceGroupLabel}>{group.label}</span>
              <h3>{group.title}</h3>
            </div>
          </div>
          <div className={styles.serviceGrid} data-reveal="group" data-reveal-delay="80">
            {group.services.map((service) => (
              <Link className={styles.serviceCard} href={service.href} key={service.href}>
                <span className={styles.serviceCardTop} aria-hidden="true"><ArrowUpRight size={17} /></span>
                <h4>{service.title}</h4>
                <p>{service.description}</p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

export function StructureChecklist() {
  return (
    <ul className={styles.structureList}>
      {structureItems.map((item) => (
        <li key={item}>
          <span aria-hidden="true"><Check size={15} strokeWidth={2.3} /></span>
          <p>{item}</p>
        </li>
      ))}
    </ul>
  )
}

export function RegionalLinks() {
  return (
    <div className={styles.regionalGrid} data-reveal="group">
      {regionalCards.map((place) => (
        <Link
          className={styles.regionalCard}
          href={'/servicos/exame-admissional-expresso/' + place.slug}
          key={place.slug}
        >
          <span>{place.city}</span>
          <p>{place.description}</p>
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      ))}
    </div>
  )
}

export function PrototypeFooter() {
  return (
    <footer className={`${styles.siteFooter} ${styles.footerExecutive}`}>
      <div className={styles.footerInner}>
        <div className={styles.footerBrand}>
          <Image src="/images/site/logo-branco.png" alt="SERMST Gestão Ocupacional" width={144} height={44} />
          <p>Mais de 55 anos em saúde ocupacional e SST.</p>
        </div>
        <nav className={styles.footerLinks} aria-label="Links do rodapé">
          <Link href="/servicos">Serviços</Link>
          <Link href="/quem-somos">Quem Somos</Link>
          <Link href="/contato">Contato</Link>
          <a href="https://wa.me/5511915146447" target="_blank" rel="noreferrer">WhatsApp</a>
        </nav>
        <small>SERMST Gestão Ocupacional · São Paulo, Brasil</small>
      </div>
    </footer>
  )
}
