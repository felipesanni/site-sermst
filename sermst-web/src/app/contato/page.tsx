import type { Metadata } from 'next';
import Link from 'next/link';
import { LeadForm } from '@/components/forms/lead-form';
import { FadeIn } from '@/components/ui/fade-in';
import { WhatsAppTrackedLink } from '@/components/ui/whatsapp-link';
import { BreadcrumbJsonLd } from '@/components/seo/breadcrumb-jsonld';
import { companyFacts } from '@/lib/company-facts';

export const metadata: Metadata = {
  title: 'Contato SERMST | Orçamento Medicina do Trabalho',
  description:
    'Fale com a SERMST para solicitar orçamento de exames admissionais, PGR, PCMSO, LTCAT, treinamentos e gestão de eSocial SST em São Paulo e Grande SP.',

  alternates: {
    canonical: 'https://sermst.com.br/contato',
  },
  openGraph: {
    title: 'Contato SERMST | Orçamento Medicina do Trabalho',
    description:
      'Solicite orçamento para exames ocupacionais, PGR, PCMSO, laudos e gestão eSocial. Fale com a equipe da SERMST para definir o escopo do atendimento.',
    url: 'https://sermst.com.br/contato',
    type: 'website',
    locale: 'pt_BR',
  },
};

const contactPaths = [
  {
    title: 'Exames ocupacionais',
    description:
      'Para admissional, demissional, periódico, retorno ao trabalho, mudança de função e ASO com rapidez operacional.',
    cta: 'https://wa.me/5511915146447?text=Olá!%20Vim%20da%20página%20de%20contato%20da%20SERMST%20e%20preciso%20de%20exames%20ocupacionais%20para%20minha%20empresa.',
    label: 'Solicitar exames',
    buttonId: 'contact_card_exams',
  },
  {
    title: 'PGR, PCMSO e laudos',
    description:
      'Para regularizar documentação obrigatória, revisar conformidade técnica e reduzir exposição a passivos trabalhistas.',
    cta: 'https://wa.me/5511915146447?text=Olá!%20Vim%20da%20página%20de%20contato%20da%20SERMST%20e%20quero%20orçamento%20para%20PGR,%20PCMSO%20ou%20laudos%20de%20SST.',
    label: 'Solicitar proposta',
    buttonId: 'contact_card_sst',
  },
  {
    title: 'eSocial SST',
    description:
      'Para empresas que precisam organizar S-2220, S-2240 e os fluxos de envio com menos retrabalho.',
    cta: 'https://wa.me/5511915146447?text=Olá!%20Vim%20da%20página%20de%20contato%20da%20SERMST%20e%20preciso%20regularizar%20o%20eSocial%20SST%20da%20minha%20empresa.',
    label: 'Regularizar eSocial',
    buttonId: 'contact_card_esocial',
  },
] as const;

const differentiators = [
  `Uma trajetória de ${companyFacts.history.phrase} em saúde e segurança do trabalho.`,
  `${companyFacts.livesServed.phrase} e ${companyFacts.companiesServed.phrase}.`,
  'Estrutura própria para acelerar ASO, exames complementares e fluxos ocupacionais.',
  'Atendimento para São Paulo, Grande ABC, Osasco, Guarulhos, Barueri e região.',
];

const contactPageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ContactPage',
  '@id': 'https://sermst.com.br/contato',
  url: 'https://sermst.com.br/contato',
  name: 'Contato SERMST',
  description: 'Fale com a SERMST para solicitar orçamento de exames admissionais, PGR, PCMSO, LTCAT, treinamentos e gestão de eSocial SST em São Paulo e Grande SP.',
  provider: { '@id': 'https://sermst.com.br/#organization' },
  contactPoint: [
    {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      telephone: '+55-11-3229-7567',
      email: 'comercial@sermst.com.br',
      availableLanguage: 'Portuguese',
    },
    {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      url: 'https://wa.me/5511915146447',
      availableLanguage: 'Portuguese',
    },
  ],
};

const objections = [
  {
    q: 'Minha empresa ainda não sabe exatamente o que precisa.',
    a: 'Tudo bem. O primeiro contato serve justamente para entender porte, atividade, urgência e risco antes de indicar exames, laudos ou gestão de SST.',
  },
  {
    q: 'Estamos com urgência para admissão e não podemos perder tempo.',
    a: 'A SERMST já trabalha com operação orientada a velocidade, principalmente em exames ocupacionais, ASO e integração com rotinas de RH.',
  },
  {
    q: 'Já temos documentos, mas não sabemos se estão corretos.',
    a: 'Esse é um cenário comum. A equipe pode avaliar se PGR, PCMSO, LTCAT e eventos de eSocial estão coerentes com a realidade da operação.',
  },
];

export default function ContatoPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <BreadcrumbJsonLd items={[{ name: 'Início', item: 'https://sermst.com.br' }, { name: 'Contato' }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(contactPageSchema) }} />
      <section className="relative overflow-hidden bg-brand-900 text-white">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
        <div className="relative z-10 mx-auto max-w-[1280px] px-6 py-14 md:py-20 lg:px-8 lg:py-24">
          <div className="max-w-4xl">
            <FadeIn direction="up" viewport={false}>
              <span className="mb-5 inline-block rounded-full border border-accent-pink/20 bg-accent-pink/10 px-4 py-2 text-xs font-black uppercase tracking-[0.2em] text-accent-pink md:mb-6">
                Orçamento e atendimento comercial
              </span>
              <h1 className="h1-standard mb-5 text-white drop-shadow-[0_10px_25px_rgba(0,0,0,0.35)] md:mb-6">
                Fale com a SERMST para regularizar SST, acelerar exames e reduzir risco trabalhista
              </h1>
              <p className="max-w-3xl text-lg leading-relaxed text-slate-300 md:text-2xl">
                Se sua empresa precisa de exame admissional, PGR, PCMSO, LTCAT, treinamentos ou gestão de eSocial SST, esta é a página para falar com o time comercial da SERMST e avançar com mais clareza, rapidez e segurança técnica.
              </p>
            </FadeIn>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-20 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_0.9fr]">
          <FadeIn direction="right" className="min-w-0">
            <LeadForm />
          </FadeIn>

          <FadeIn direction="left" delay={0.1} className="min-w-0">
            <div className="surface-panel h-full">
              <span className="kicker">
                Canais oficiais
              </span>
              <h2 className="mb-6 text-2xl font-black text-brand-900">
                Atendimento rápido para empresas
              </h2>
              <div className="space-y-5 text-slate-700">
                <WhatsAppTrackedLink
                  href="https://wa.me/5511915146447?text=Olá!%20Vim%20da%20página%20de%20contato%20da%20SERMST%20e%20quero%20falar%20sobre%20SST%20para%20minha%20empresa."
                  target="_blank"
                  rel="noopener"
                  placement="contact_main"
                  className="btn-whatsapp btn-whatsapp-solid flex w-full"
                >
                  Falar pelo WhatsApp
                </WhatsAppTrackedLink>
                <a
                  href="mailto:comercial@sermst.com.br"
                  className="btn-outline-safe flex w-full"
                >
                  comercial@sermst.com.br
                </a>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <p className="mb-2 text-sm font-black uppercase tracking-widest text-brand-900">
                    Telefone comercial
                  </p>
                  <a
                    href="tel:+551132297567"
                    className="text-lg font-semibold text-slate-700 transition-colors hover:text-accent-pink"
                  >
                    (11) 3229-7567
                  </a>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 pb-20 lg:px-8">
        <FadeIn direction="up">
          <div className="mb-6 rounded-[2rem] border border-brand-900/10 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-3xl">
                <span className="kicker">Pré-diagnóstico gratuito</span>
                <h2 className="mt-2 text-2xl font-black text-brand-900">Prefere chegar com o enquadramento pronto?</h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Antes de falar com o comercial, use a Calculadora de Risco para cruzar CNPJ ou CNAE com RAT, SESMT e NR-05/CIPA. Ela ajuda a qualificar o cenário e já pode enviar esse resumo para a SERMST.
                </p>
              </div>
              <Link href="/rh/calculadora-cnae-grau-de-risco" className="btn-dark-safe w-full lg:w-auto">
                Usar Calculadora de Risco
              </Link>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {contactPaths.map((path) => (
              <WhatsAppTrackedLink
                key={path.title}
                href={path.cta}
                target="_blank"
                rel="noopener"
                placement={path.buttonId}
                className="card-clean group"
              >
                <span className="kicker">
                  Demandas mais comuns
                </span>
                <h3 className="mb-4 text-2xl font-black text-brand-900 transition-colors group-hover:text-accent-pink">
                  {path.title}
                </h3>
                <p className="mb-8 leading-relaxed text-slate-600">
                  {path.description}
                </p>
                <span className="inline-flex items-center gap-2 font-bold text-brand-900 transition-colors group-hover:text-accent-pink">
                  {path.label}
                  <span aria-hidden="true">→</span>
                </span>
              </WhatsAppTrackedLink>
            ))}
          </div>
        </FadeIn>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-[1280px] items-start gap-10 px-6 py-20 lg:grid-cols-2 lg:px-8">
          <FadeIn direction="right" className="min-w-0">
            <div>
              <span className="kicker">
                Por que a SERMST
              </span>
              <h2 className="mb-6 text-3xl font-black text-brand-900 md:text-4xl">
                O contato comercial precisa levar a uma solução técnica confiável
              </h2>
              <div className="mb-8 space-y-4 text-lg leading-relaxed text-slate-700">
                <p>
                  Nem toda empresa chega aqui no mesmo estágio. Algumas sabem que precisam de exame admissional urgente. Outras sabem apenas que existe um risco de multa, um documento vencido ou um problema no eSocial, mas ainda não conseguem nomear a solução.
                </p>
                <p>
                  A SERMST trabalha os dois cenários. Para quem tem demanda imediata, fluxo expresso. Para quem ainda está tentando entender a dimensão do problema, diagnóstico técnico antes de propor qualquer serviço. Você só contrata depois que entende exatamente o que precisa.
                </p>
              </div>
              <ul className="space-y-4">
                {differentiators.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-slate-700">
                    <span className="mt-1 font-black text-accent-pink">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </FadeIn>

          <FadeIn direction="left" delay={0.1} className="min-w-0">
            <div className="surface-panel-muted">
              <span className="kicker">
                Objeções comuns
              </span>
              <h2 className="mb-6 text-2xl font-black text-brand-900">
                Dúvidas que costumam aparecer antes do primeiro contato
              </h2>
              <div className="space-y-6">
                {objections.map((item) => (
                  <div key={item.q} className="border-b border-slate-200 pb-6 last:border-0 last:pb-0">
                    <h3 className="mb-2 text-lg font-black text-brand-900">{item.q}</h3>
                    <p className="leading-relaxed text-slate-600">{item.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </FadeIn>
        </div>
      </section>
    </div>
  );
}
