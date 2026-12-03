import type { NextConfig } from "next";

/**
 * SERMST - Configuracao Next.js
 *
 * Os redirects 301 abaixo preservam o SEO conquistado no site WordPress antigo.
 * Fonte: Google Search Console (16 meses) - 42 URLs com cliques + URLs com alta
 * impressao. Mapeamento documentado em Apoio/inventario-migracao.md.
 *
 * Regras:
 * - Tudo que tem trafego B2B vai para o equivalente novo (saude/rh/servicos/normas)
 * - DR Exames, particular, convenio e DETRAN -> home (escopo fora do B2B)
 * - Tags, categorias e author do WP -> home
 * - Geo-bairro (3 paginas, 120 cliques) -> /servicos/exame-admissional-expresso/sao-paulo
 *
 * IMPORTANTE: Antes do go-live, validar que /lp-aso (destino dos Google Ads atuais)
 * esta coberta para nao queimar budget de anuncios em 404.
 */

const securityHeaders = [
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // NOTA: Content-Type NÃO deve ser definido globalmente aqui.
  // Aplicar Content-Type a todos os routes substitui o MIME type dos bundles JS/CSS,
  // fazendo o browser recusar executar scripts (nosniff bloqueia text/html como JS).
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      // GTM injeta scripts dinamicamente — precisa de 'unsafe-inline' + todos os domínios que usa
      // Referência: https://developers.google.com/tag-platform/security/guides/csp
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://googletagmanager.com https://ssl.google-analytics.com https://www.google-analytics.com https://tagmanager.google.com https://connect.facebook.net https://googleads.g.doubleclick.net https://www.googleadservices.com https://pagead2.googlesyndication.com https://www.google.com https://challenges.cloudflare.com https://static.cloudflareinsights.com https://www.clarity.ms https://scripts.clarity.ms https://assets.calendly.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://tagmanager.google.com https://www.googletagmanager.com https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob: https: https://www.google-analytics.com https://ssl.google-analytics.com https://www.googletagmanager.com https://www.facebook.com",
      "connect-src 'self' https://click.sermst.com.br https://www.google-analytics.com https://ssl.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://region1.analytics.google.com https://stats.g.doubleclick.net https://www.googletagmanager.com https://hooks.zapier.com https://brasilapi.com.br https://n8n.projeto.app.br https://www.facebook.com https://graph.facebook.com https://www.google.com https://google.com https://googleads.g.doubleclick.net https://ad.doubleclick.net https://www.googleadservices.com https://pagead2.googlesyndication.com https://cm.doubleclick.net https://challenges.cloudflare.com https://static.cloudflareinsights.com https://www.clarity.ms https://scripts.clarity.ms https://*.clarity.ms https://c.bing.com https://l.clarity.ms https://calendly.com https://*.calendly.com",
      "frame-src https://www.googletagmanager.com https://td.doubleclick.net https://www.google.com https://challenges.cloudflare.com https://www.facebook.com https://calendly.com https://*.calendly.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self' https://www.facebook.com",
    ].join('; '),
  },
];

const pageCacheHeaders = [
  {
    key: 'Cache-Control',
    value: 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400',
  },
];

const isDevelopment = process.env.NODE_ENV === 'development';

const nextConfig: NextConfig = {
  output: 'standalone',
  allowedDevOrigins: ['127.0.0.1', '127.0.0.2'],

  async headers() {
    return [
      ...(isDevelopment ? [] : [
      // ── Arquivos estáticos do Next.js (_next/static/) ─────────────────────
      // Hashes no nome garantem unicidade → cache imutável por 1 ano.
      // Content-Type explícito evita que proxy/CDN mal configurado devolva
      // "text/html" para .js, o que causaria MIME type error + nosniff bloqueio.
      {
        source: '/_next/static/chunks/:path*.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      ]),
      // ── Páginas ────────────────────────────────────────────────────────────
      {
        source: '/',
        headers: isDevelopment ? securityHeaders : [...securityHeaders, ...pageCacheHeaders],
      },
      {
        source: '/:path((?!_next/static|.*\\..*).*)',
        headers: isDevelopment ? securityHeaders : [...securityHeaders, ...pageCacheHeaders],
      },
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        source: '/apresentacao-comercial/:path*',
        headers: [
          ...securityHeaders,
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive, nosnippet' },
        ],
      },
    ];
  },

  async redirects() {
    return [
      // www → sem-www: evita conteúdo duplicado (canonicals apontam para sermst.com.br)
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.sermst.com.br' }],
        destination: 'https://sermst.com.br/:path*',
        permanent: true,
      },
      {
        source: '/diag',
        destination: 'https://sermst.com.br/diagnostico?origem=instagram_organico&utm_source=instagram&utm_medium=organic&utm_campaign=bio&utm_content=perfil',
        permanent: true,
      },
      // Consolida o antigo cluster Empresario nas novas URLs informacionais.
      { source: '/empresario/cnpj-ativo-significa-empresa-regularizada', destination: '/empresario/cnpj-ativo-o-que-significa', permanent: true },
      { source: '/empresario/nota-fiscal-mei-nao-significa-empresa-regularizada', destination: '/empresario/nota-fiscal-mei', permanent: true },
      { source: '/empresario/simples-nacional-nao-elimina-obrigacoes-da-empresa', destination: '/empresario/simples-nacional', permanent: true },
      { source: '/empresario/alvara-de-funcionamento-nao-basta', destination: '/empresario/alvara-de-funcionamento', permanent: true },
      { source: '/empresario/folha-de-pagamento-nao-e-a-unica-obrigacao', destination: '/empresario/folha-de-pagamento', permanent: true },
      { source: '/empresario/vigilancia-sanitaria-e-documentos-da-empresa', destination: '/empresario/vigilancia-sanitaria', permanent: true },
      { source: '/empresario/empresa-pequena-com-funcionario-quais-obrigacoes', destination: '/empresario/mei-pode-ter-funcionario', permanent: true },
      { source: '/empresario/primeiro-funcionario-o-que-muda-na-pratica', destination: '/empresario/mei-pode-ter-funcionario', permanent: true },
      { source: '/empresario/documentos-obrigatorios-empresa-com-funcionarios', destination: '/empresario/direitos-trabalhistas', permanent: true },
      { source: '/empresario/contador-cuida-de-tudo', destination: '/empresario/o-que-faz-um-contador', permanent: true },
      { source: '/empresario/fiscalizacao-empresa-o-que-podem-cobrar', destination: '/empresario/direitos-trabalhistas', permanent: true },
      { source: '/empresario/empresa-regularizada-com-funcionarios', destination: '/empresario/cnpj-ativo-o-que-significa', permanent: true },
      // Variantes com slash final vistas no GSC durante a migracao.
      // Mantemos redirects explicitos para acelerar a consolidacao dos sinais.
      { source: "/exames/como-funciona-o-exame-admissional/", destination: "/exames/como-funciona-o-exame-admissional", permanent: true },
      { source: "/exames/funcao-encarregado-responsabilidades-e-perfil-ideal/", destination: "/rh/funcao-encarregado", permanent: true },
      { source: "/exames/o-que-um-gerente-faz-funcoes-responsabilidades/", destination: "/rh/o-que-um-gerente-faz", permanent: true },
      { source: "/exames/como-funciona-exame-demissional/", destination: "/saude/exame-demissional", permanent: true },
      { source: "/medicina-do-trabalho/exame-admissional-perto-de-mim/", destination: "/servicos/exame-admissional-expresso/sao-paulo", permanent: true },
      { source: "/medicina-do-trabalho/funcao-do-encarregado-responsabilidades-competencias-e-impacto-no-ambiente-de-trabalho/", destination: "/rh/funcao-encarregado", permanent: true },
      { source: "/medicina-do-trabalho/lista-cnae-brasil-o-guia-completo-para-empresas-e-empreendedores/", destination: "/rh/lista-cnae-brasil", permanent: true },
      { source: "/medicina-do-trabalho/nr-1-atualizada/", destination: "/normas/nr-01-pgr-atualizada", permanent: true },
      { source: "/medicina-do-trabalho/o-que-um-gerente-faz-funcoes-habilidades-e-impacto-nas-empresas/", destination: "/rh/o-que-um-gerente-faz", permanent: true },
      { source: "/medicina-do-trabalho/como-funciona-o-exame-demissional-guia-completo-e-estrategico/", destination: "/saude/exame-demissional", permanent: true },
      { source: "/sao-paulo/pinheiros/clinica-para-exame-admissional-em-pinheiros/", destination: "/servicos/exame-admissional-expresso/sao-paulo", permanent: true },
      { source: "/sao-paulo/exame-admissional-na-vila-mariana/", destination: "/servicos/exame-admissional-expresso/sao-paulo", permanent: true },
      { source: "/seguranca-do-trabalho/nr-18-guia-completo/", destination: "/normas/nr-18-construcao-civil", permanent: true },
      { source: "/sao-paulo/pinheiros/clinica-para-exame-admissional-em-pinheiros", destination: "/servicos/exame-admissional-expresso/sao-paulo", permanent: true },
      { source: "/sao-paulo/onde-realizar-exame-admissional-na-liberdade-sao-paulo", destination: "/servicos/exame-admissional-expresso/sao-paulo", permanent: true },
      { source: "/sao-paulo/exame-admissional-na-vila-mariana", destination: "/servicos/exame-admissional-expresso/sao-paulo", permanent: true },
      { source: "/sermst", destination: "/quem-somos", permanent: true },
      { source: "/sobre", destination: "/quem-somos", permanent: true },
      { source: "/missao-visao-e-valores", destination: "/quem-somos", permanent: true },
      { source: "/saude-ocupacional", destination: "/saude", permanent: true },
      { source: "/seguranca-do-trabalho", destination: "/servicos", permanent: true },
      { source: "/exames-ocupacionais", destination: "/servicos", permanent: true },
      { source: "/exames", destination: "/servicos", permanent: true },
      { source: "/exames/", destination: "/servicos", permanent: true },
      { source: "/treinamentos", destination: "/servicos/treinamentos-nrs-cipa-brigada/sao-paulo", permanent: true },
      { source: "/esocial-sst", destination: "/servicos/gestao-esocial-s2220-s2240/sao-paulo", permanent: true },
      { source: "/clinicas-credenciadas", destination: "/a-clinica", permanent: true },
      { source: "/lp-aso", destination: "/contato", permanent: true },
      { source: "/saude-ocupacional/exames-ocupacionais", destination: "/servicos/exame-admissional-expresso/sao-paulo", permanent: true },
      { source: "/saude-ocupacional/exames-complementares", destination: "/servicos/exames-complementares-laboratoriais/sao-paulo", permanent: true },
      { source: "/saude-ocupacional/pcmso-nr-07", destination: "/saude/pcmso-programa-controle-medico", permanent: true },
      { source: "/seguranca-do-trabalho/prg-nr01-programa-geral-de-riscos", destination: "/servicos/pgr-nr01-gerenciamento-riscos/sao-paulo", permanent: true },
      { source: "/seguranca-do-trabalho/ltcat-nr-15", destination: "/servicos/ltcat-laudo-tecnico-previdenciario/sao-paulo", permanent: true },
      { source: "/seguranca-do-trabalho/cipa-nr-05", destination: "/normas/nr-05-cipa", permanent: true },
      { source: "/seguranca-do-trabalho/nr-6-epi", destination: "/normas/nr-06-epi", permanent: true },
      { source: "/seguranca-do-trabalho/o-que-e-dds", destination: "/normas/dds", permanent: true },
      { source: "/seguranca-do-trabalho/dds", destination: "/normas/dds", permanent: true },
      { source: "/seguranca-do-trabalho/sesmt", destination: "/normas/sesmt", permanent: true },
      { source: "/seguranca-do-trabalho/nr-4-sesmt", destination: "/normas/sesmt", permanent: true },
      { source: "/seguranca-do-trabalho/pericia-judiciaria-assistente", destination: "/servicos/pericia-trabalhista-assistente-tecnico/sao-paulo", permanent: true },
      { source: "/seguranca-do-trabalho/laudo-pgr-para-construcao-civil", destination: "/servicos/pgr-nr01-gerenciamento-riscos/sao-paulo", permanent: true },
      { source: "/seguranca-do-trabalho/vasos-de-pressao-nr-13", destination: "/normas/nr-13-vasos-de-pressao", permanent: true },
      { source: "/seguranca-do-trabalho/insalubridade-nr-15", destination: "/normas/nr-15-insalubridade", permanent: true },
      { source: "/seguranca-do-trabalho/periculosidade-nr-16", destination: "/normas/nr-16-periculosidade", permanent: true },
      { source: "/seguranca-do-trabalho/ergonomia-nr-17", destination: "/normas/nr-17-ergonomia", permanent: true },
      { source: "/seguranca-do-trabalho/eletricidade-nr-10-e-nbr-5419", destination: "/normas/nr-10-eletricidade", permanent: true },
      { source: "/seguranca-do-trabalho/nr-18-guia-completo", destination: "/normas/nr-18-construcao-civil", permanent: true },
      { source: "/seguranca-do-trabalho/nr-35-e-nr-18", destination: "/normas/nr-35-trabalho-em-altura", permanent: true },
      { source: "/seguranca-do-trabalho/ppp-portaria-3-214-78-do-mte", destination: "/normas/ppp-eletronico", permanent: true },
      { source: "/seguranca-do-trabalho/pgrs-prgss", destination: "/normas/pgrs-residuos", permanent: true },
      { source: "/medicina-do-trabalho/exame-admissional-perto-de-mim", destination: "/servicos/exame-admissional-expresso/sao-paulo", permanent: true },
      { source: "/medicina-do-trabalho/o-que-e-saude-ocupacional-um-guia-completo", destination: "/saude/o-que-e-saude-ocupacional", permanent: true },
      { source: "/medicina-do-trabalho/exame-pcmso-tudo-o-que-voce-precisa-saber-sobre-o-controle-de-saude-ocupacional", destination: "/saude/pcmso-programa-controle-medico", permanent: true },
      { source: "/medicina-do-trabalho/aso-tudo-o-que-voce-precisa-saber-sobre-o-atestado-de-saude-ocupacional", destination: "/saude/aso-atestado-saude-ocupacional", permanent: true },
      { source: "/medicina-do-trabalho/tudo-sobre-o-aso-admissional-garantindo-a-saude-e-seguranca-no-trabalho", destination: "/saude/aso-atestado-saude-ocupacional", permanent: true },
      { source: "/medicina-do-trabalho/como-funciona-o-exame-demissional-guia-completo-e-estrategico", destination: "/saude/exame-demissional", permanent: true },
      { source: "/medicina-do-trabalho/funcao-do-encarregado-responsabilidades-competencias-e-impacto-no-ambiente-de-trabalho", destination: "/rh/funcao-encarregado", permanent: true },
      { source: "/medicina-do-trabalho/lista-cnae-brasil-o-guia-completo-para-empresas-e-empreendedores", destination: "/rh/lista-cnae-brasil", permanent: true },
      { source: "/medicina-do-trabalho/o-que-um-gerente-faz-funcoes-habilidades-e-impacto-nas-empresas", destination: "/rh/o-que-um-gerente-faz", permanent: true },
      { source: "/medicina-do-trabalho/como-fazer-uma-carta-de-recomendacao-guia-completo-e-pratico", destination: "/rh/carta-recomendacao", permanent: true },
      { source: "/medicina-do-trabalho/como-fazer-uma-carta-de-demissao-guia-completo-para-profissionais", destination: "/rh/carta-demissao", permanent: true },
      { source: "/medicina-do-trabalho/gestao-de-sst-a-chave-para-um-ambiente-de-trabalho-seguro-e-saudavel", destination: "/saude/gestao-sst", permanent: true },
      { source: "/medicina-do-trabalho/esocial-sst-mudou", destination: "/rh/multa-esocial-s2220", permanent: true },
      { source: "/medicina-do-trabalho/como-funciona-o-exame-admissional-tudo-o-que-voce-precisa-saber", destination: "/exames/como-funciona-o-exame-admissional", permanent: true },
      { source: "/medicina-do-trabalho/nr-07-tudo-o-que-voce-precisa-saber-sobre-o-controle-medico-de-saude-ocupacional", destination: "/normas/o-que-e-nr-07", permanent: true },
      { source: "/medicina-do-trabalho/nr-1-atualizada", destination: "/normas/nr-01-pgr-atualizada", permanent: true },
      { source: "/uncategorized/nr-1-atualizada", destination: "/normas/nr-01-pgr-atualizada", permanent: true },
      { source: "/exames/funcao-encarregado-responsabilidades-e-perfil-ideal", destination: "/rh/funcao-encarregado", permanent: true },
      { source: "/exames/o-que-um-gerente-faz-funcoes-responsabilidades", destination: "/rh/o-que-um-gerente-faz", permanent: true },
      { source: "/exames/como-funciona-exame-demissional", destination: "/saude/exame-demissional", permanent: true },
      { source: "/exames/como-fazer-uma-carta-de-demissao", destination: "/rh/carta-demissao", permanent: true },
      { source: "/exames/quando-demitir-um-funcionario-guia-completo-para-gestores", destination: "/rh/quando-demitir-funcionario", permanent: true },
      { source: "/exames/como-evitar-processos-trabalhistas-guia-completo-para-empresas-e-rh", destination: "/rh/evitar-processos-trabalhistas", permanent: true },
      { source: "/exames/como-treinar-gerentes-guia-completo-para-desenvolver-lideres-de-alto-desempenho", destination: "/rh/treinamento-gerentes", permanent: true },
      { source: "/exames/o-que-sao-epis-entenda-os-equipamentos-de-protecao", destination: "/normas/nr-06-epi", permanent: true },
      { source: "/exames/onde-fazer-exame-admissional", destination: "/servicos/exame-admissional-expresso/sao-paulo", permanent: true },
      { source: "/exames/gestao-de-sst-o-guia-completo-para-empresas-que-buscam-seguranca", destination: "/saude/gestao-sst", permanent: true },
      { source: "/exames/exame-toxicologico-guia-completo-para-motoristas-e-empresas", destination: "/servicos/exame-toxicologico-clt/sao-paulo", permanent: true },
      { source: "/exames/audiometria-ocupacional", destination: "/servicos/audiometria-ocupacional-clinica/sao-paulo", permanent: true },
      { source: "/exames/nr07-guia-completo-da-norma-regulamentadora-no-7", destination: "/normas/o-que-e-nr-07", permanent: true },
      { source: "/exames/exame-toxicologico-o-que-voce-precisa-saber", destination: "/servicos/exame-toxicologico-clt/sao-paulo", permanent: true },
      { source: "/exames/pcmso-tudo-o-que-voce-precisa-saber-sobre-o-programa-de-controle-medico", destination: "/saude/pcmso-programa-controle-medico", permanent: true },
      { source: "/exames-clinicos/eletrocardiograma-de-alta-resolucao", destination: "/servicos/exames-complementares-laboratoriais/sao-paulo", permanent: true },
      { source: "/exames-clinicos/polissonografia", destination: "/servicos/exames-complementares-laboratoriais/sao-paulo", permanent: true },
      { source: "/exames-clinicos/audiometria", destination: "/servicos/audiometria-ocupacional-clinica/sao-paulo", permanent: true },
      { source: "/exames-clinicos/espirometria", destination: "/servicos/exames-complementares-laboratoriais/sao-paulo", permanent: true },
      { source: "/exames-clinicos/eletroencefalograma", destination: "/servicos/exames-complementares-laboratoriais/sao-paulo", permanent: true },
      { source: "/exames-clinicos/holter-e-mapa-de-24-horas", destination: "/servicos/exames-complementares-laboratoriais/sao-paulo", permanent: true },
      { source: "/exames-laboratoriais/exame-toxicologico-ocupacional", destination: "/servicos/exame-toxicologico-clt/sao-paulo", permanent: true },
      { source: "/exames-laboratoriais/contraprova-toxicologicos", destination: "/servicos/exame-toxicologico-clt/sao-paulo", permanent: true },
      { source: "/servicos/exames-admissionais", destination: "/servicos/exame-admissional-expresso/sao-paulo", permanent: true },
      { source: "/servicos/exame-admissional", destination: "/servicos/exame-admissional-expresso/sao-paulo", permanent: true },
      { source: "/servicos/exame-demissional", destination: "/servicos/exame-demissional/sao-paulo", permanent: true },
      // /blog existe no Next.js — não redirecionar a raiz, só posts antigos do WP
      { source: "/blog/cipa-como-implementar-na-minha-empresa-2", destination: "/normas/nr-05-cipa", permanent: true },
      { source: "/blog/seguranca-do-trabalho-o-que-e-cipa", destination: "/normas/nr-05-cipa", permanent: true },
      { source: "/blog/o-perfil-profissiografico-ppp-agora-sera-digital", destination: "/normas/ppp-eletronico", permanent: true },
      { source: "/blog/a-partir-de-que-dia-as-movimentacoes-de-sst-aparecem-no-ppp-eletronico", destination: "/normas/ppp-eletronico", permanent: true },
      { source: "/blog/o-esocial-sst-ja-e-obrigatorio-sua-empresa-esta-preparada", destination: "/servicos/gestao-esocial-s2220-s2240/sao-paulo", permanent: true },
      { source: "/blog/saude-ocupacional-o-que-e-o-esocial", destination: "/servicos/gestao-esocial-s2220-s2240/sao-paulo", permanent: true },
      { source: "/blog/esocial-sst-obrigatorio-a-partir-de-janeiro-de-2022", destination: "/servicos/gestao-esocial-s2220-s2240/sao-paulo", permanent: true },
      { source: "/blog/esocial-conheca-a-nossa-proposta", destination: "/servicos/gestao-esocial-s2220-s2240/sao-paulo", permanent: true },
      { source: "/blog/conheca-o-pacote-de-solucoes-esocial-da-sermst", destination: "/servicos/gestao-esocial-s2220-s2240/sao-paulo", permanent: true },
      { source: "/blog/esocial-periodo-de-adaptacao-era-para-adaptar", destination: "/servicos/gestao-esocial-s2220-s2240/sao-paulo", permanent: true },
      { source: "/blog/e-social-o-prazo-esta-no-fim", destination: "/servicos/gestao-esocial-s2220-s2240/sao-paulo", permanent: true },
      { source: "/blog/saude-ocupacional-o-que-fazer-quando-trabalhadores-insistem-em-nao-utilizar-os-epis", destination: "/normas/nr-06-epi", permanent: true },
      { source: "/blog/saude-ocupacional-descumprimento-das-normas-pode-causar-multas-e-impasses-trabalhistas", destination: "/rh/multa-esocial-s2220", permanent: true },
      { source: "/blog/seguranca-do-trabalho-documentacoes-legais", destination: "/servicos/pgr-nr01-gerenciamento-riscos/sao-paulo", permanent: true },
      { source: "/blog/seguranca-do-trabalho-a-relacao-com-a-medicina-do-trabalho", destination: "/saude/gestao-sst", permanent: true },
      { source: "/blog/podcast-ao-vivo-com-a-participacao-de-luiz-cesar-sannino", destination: "/quem-somos", permanent: true },
      { source: "/blog/conheca-os-principais-exames-e-avaliacoes-realizados-pela-sermst", destination: "/servicos", permanent: true },
      { source: "/dr-exames", destination: "/", permanent: true },
      { source: "/exames-realizados-pela-dr-exames", destination: "/", permanent: true },
      { source: "/exames-particulares", destination: "/", permanent: true },
      { source: "/exames-convenios", destination: "/", permanent: true },
      { source: "/atendimento-a-convenios", destination: "/", permanent: true },
      { source: "/exames-clinicos/colesterol-total-e-fracoes-soro{/}?", destination: "/", permanent: true },
      { source: "/exames-laboratoriais/hemograma-sangue-total", destination: "/", permanent: true },
      { source: "/exames-laboratoriais/exame-de-urina-primeiro-jato", destination: "/", permanent: true },
      { source: "/exames-laboratoriais/exame-toxicologico-detran", destination: "/", permanent: true },
      { source: "/blog/voce-passou-em-um-concurso-publico-agende-seu-exame-toxicologico", destination: "/", permanent: true },
      { source: "/category/sao-paulo/:bairro*", destination: "/servicos/exame-admissional-expresso/sao-paulo", permanent: true },
      { source: "/blog/page/:n*", destination: "/saude", permanent: true },
      { source: "/tag/:slug*", destination: "/", permanent: true },
      { source: "/category/:slug*", destination: "/", permanent: true },
      { source: "/author/:slug*", destination: "/", permanent: true },
      { source: "/staff/:slug*", destination: "/quem-somos", permanent: true },
      { source: "/home/attachment/:slug*", destination: "/", permanent: true },
      { source: "/servicos/attachment/:path*", destination: "/servicos", permanent: true },
      // -- Posts de campanha (Janeiro Branco, Outubro Rosa, etc.) sem equivalente B2B --
      { source: "/blog/campanha-janeiro-branco-a-vida-pede-equilibrio", destination: "/", permanent: true },
      { source: "/blog/dezembro-vermelho", destination: "/", permanent: true },
      { source: "/blog/outubro-rosa", destination: "/", permanent: true },
      { source: "/blog/trabalhar-sim-adoecer-nao", destination: "/", permanent: true },
      { source: "/blog/saude-ocupacional-acoes-praticas", destination: "/saude", permanent: true },
      { source: "/blog/as-praticas-de-saude-ocupacional-sao-obrigatorias-por-lei", destination: "/saude", permanent: true },
      { source: "/blog/saude-ocupacional-o-que-e-como-promover", destination: "/saude", permanent: true },
      // /blog existe no Next.js -- nao redirecionar a raiz, so posts antigos do WP

      // -- Posts de blog sem equivalente mapeado (reportados no GSC como 404) --
      { source: "/blog/os-riscos-do-trabalho-em-altura-e-o-papel-da-nr-35", destination: "/normas/nr-35-trabalho-em-altura", permanent: true },
      { source: "/blog/prazo-prorrogado-regularize-seu-exame-toxicologico-e-evite-multas", destination: "/servicos/exame-toxicologico-clt/sao-paulo", permanent: true },
      { source: "/blog/novas-regras-para-concessao-de-beneficios-por-incapacidade-temporaria-pelo-inss", destination: "/saude", permanent: true },
      { source: "/blog/agosto-dourado", destination: "/", permanent: true },

      // -- Paginas WP sem equivalente direto --
      { source: "/termos-e-condicoes", destination: "/", permanent: true },
      // /politica-de-privacidade agora é uma página nativa do Next.js.
      // { source: "/guia", destination: "/dicionario", permanent: true }, // removido — /guia agora é página ativa
      { source: "/ebook", destination: "/contato", permanent: true },
      { source: "/obrigado-sermst", destination: "/contato", permanent: true },
      // Sitemaps WordPress legados → sitemap.xml do Next.js
      { source: "/category-sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/post-sitemap.xml", destination: "/sitemap.xml", permanent: true },
      // Arquivos e diretórios WP sem equivalente
      { source: "/wp-content/:path*", destination: "/", permanent: true },
      { source: "/v1/attachment/:path*", destination: "/", permanent: true },
      { source: "/v1", destination: "/", permanent: true },
      { source: "/lp", destination: "/contato", permanent: true },
      { source: "/contato/", destination: "/contato", permanent: true },
      { source: "/lp-aso1", destination: "/contato", permanent: true },
      { source: "/lp-aso1/:path*", destination: "/contato", permanent: true },
      { source: "/lp-aso-form", destination: "/contato", permanent: true },
      { source: "/lp-obra", destination: "/contato", permanent: true },
      { source: "/servicos/medicina-do-trabalho", destination: "/solucoes", permanent: true },
      { source: "/servicos/saude/:slug*", destination: "/saude/:slug*", permanent: true },

      // -- Posts /medicina-do-trabalho/ ausentes --
      { source: "/medicina-do-trabalho/o-que-sao-exames-laborais-e-por-que-sao-importantes", destination: "/servicos/exames-complementares-laboratoriais/sao-paulo", permanent: true },
      { source: "/medicina-do-trabalho/pcmso-tudo-o-que-voce-precisa-saber", destination: "/saude/pcmso-programa-controle-medico", permanent: true },
      { source: "/medicina-do-trabalho/tudo-sobre-o-aso-atestado-de-saude-ocupacional", destination: "/saude/aso-atestado-saude-ocupacional", permanent: true },
      { source: "/medicina-do-trabalho/tudo-o-que-voce-precisa-saber-sobre-o-pcmso", destination: "/saude/pcmso-programa-controle-medico", permanent: true },
      { source: "/medicina-do-trabalho/treinamento-rh-um-guia-completo-para-potencializar-equipes-e-resultados", destination: "/rh/treinamento-gerentes", permanent: true },
      { source: "/medicina-do-trabalho/o-que-sao-epis-um-guia-completo-para-a-seguranca-no-trabalho", destination: "/normas/nr-06-epi", permanent: true },
      { source: "/medicina-do-trabalho/quando-demitir-um-funcionario-guia-completo-e-estrategico", destination: "/rh/quando-demitir-funcionario", permanent: true },
      { source: "/medicina-do-trabalho/quando-contratar-um-funcionario-guia-completo-para-empresas-e-empreendedores", destination: "/rh", permanent: true },
      { source: "/medicina-do-trabalho/processos-trabalhistas-exemplos-e-como-evita-los", destination: "/rh/evitar-processos-trabalhistas", permanent: true },
      { source: "/medicina-do-trabalho/inteligencia-emocional-nas-empresas-como-transformar-o-ambiente-de-trabalho", destination: "/rh", permanent: true },
      { source: "/medicina-do-trabalho/inteligencia-emocional-nas-empresas", destination: "/rh", permanent: true },
      { source: "/medicina-do-trabalho/como-treinar-gerentes-estrategias-para-desenvolver-lideres-de-sucesso", destination: "/rh/treinamento-gerentes", permanent: true },
      { source: "/medicina-do-trabalho/como-evitar-processos-trabalhistas-estrategias-para-empresas-e-empregadores", destination: "/rh/evitar-processos-trabalhistas", permanent: true },
      { source: "/medicina-do-trabalho/como-criar-lideres-o-guia-completo-para-formar-gestores-inspiradores", destination: "/rh/treinamento-gerentes", permanent: true },
      { source: "/medicina-do-trabalho/qual-o-salario-ideal-guia-completo-para-empresas-e-profissionais", destination: "/rh", permanent: true },

      // -- Posts /exames/ ausentes --
      { source: "/exames/como-fazer-uma-carta-de-recomendacao-guia-completo", destination: "/rh/carta-recomendacao", permanent: true },
      { source: "/exames/treinamento-em-recursos-humanos-guia-completo-para-profissionais-e-empresas", destination: "/rh/treinamento-gerentes", permanent: true },
      { source: "/exames/como-desenvolver-lideres-eficazes", destination: "/rh/treinamento-gerentes", permanent: true },

      // -- Posts /sao-paulo/ ausentes --
      { source: "/sao-paulo/como-funcionam-os-exames-admissionais-no-brasil", destination: "/exames/como-funciona-o-exame-admissional", permanent: true },
      { source: "/sao-paulo/exame-admissional-barato-na-mooca-guia-completo", destination: "/servicos/exame-admissional-expresso/sao-paulo", permanent: true },

      // -- Portfolio (site WP legado) --
      { source: "/portfolio/exames-ocupacionais", destination: "/servicos", permanent: true },
      { source: "/portfolio/:slug*", destination: "/servicos", permanent: true },

      // -- URLs com acento (canônicas antigas) → URLs sem acento (corretas) --
      { source: "/rh/fun%C3%A7%C3%A3o-encarregado",           destination: "/rh/funcao-encarregado",               permanent: true },
      { source: "/rh/função-encarregado",                      destination: "/rh/funcao-encarregado",               permanent: true },
      { source: "/rh/carta-demiss%C3%A3o",                     destination: "/rh/carta-demissao",                   permanent: true },
      { source: "/rh/carta-demissão",                          destination: "/rh/carta-demissao",                   permanent: true },
      { source: "/rh/carta-recomenda%C3%A7%C3%A3o",           destination: "/rh/carta-recomendacao",               permanent: true },
      { source: "/rh/carta-recomendação",                      destination: "/rh/carta-recomendacao",               permanent: true },
      { source: "/rh/quando-demitir-funcion%C3%A1rio",         destination: "/rh/quando-demitir-funcionario",       permanent: true },
      { source: "/rh/quando-demitir-funcionário",              destination: "/rh/quando-demitir-funcionario",       permanent: true },
      // -- Typo: hífen extra em multa-esocial --
      { source: "/rh/multa-esocial-s-2220",                    destination: "/rh/multa-esocial-s2220",              permanent: true },
      { source: "/dicionario/multa-esocial-s2220",             destination: "/rh/multa-esocial-s2220",              permanent: true },
      { source: "/dicionario/multa-esocial-s-2220",            destination: "/rh/multa-esocial-s2220",              permanent: true },
      // -- Slugs de treinamentos com acento (antigos) → sem acento (corretos) --
      { source: "/treinamentos/nr-10-seguran%C3%A7a-eletrica", destination: "/treinamentos/nr-10-seguranca-eletrica",          permanent: true },
      { source: "/treinamentos/nr-10-segurança-eletrica",       destination: "/treinamentos/nr-10-seguranca-eletrica",          permanent: true },
      { source: "/treinamentos/nr-18-seguran%C3%A7a-construcao-civil", destination: "/treinamentos/nr-18-seguranca-construcao-civil", permanent: true },
      { source: "/treinamentos/nr-18-segurança-construcao-civil",      destination: "/treinamentos/nr-18-seguranca-construcao-civil", permanent: true },
      { source: "/saude/import%C3%A2ncia-do-exame-periodico", destination: "/saude/exame-periodico-ocupacional", permanent: true },
      { source: "/saude/importância-do-exame-periodico", destination: "/saude/exame-periodico-ocupacional", permanent: true },

      // -- Slugs legados de normas com página canônica equivalente --
      { source: "/normas/nr-04-sesmt",   destination: "/normas/sesmt", permanent: true },
      { source: "/normas/nr-04",         destination: "/normas/sesmt", permanent: true },
      { source: "/normas/o-que-e-nr-04", destination: "/normas/sesmt", permanent: true },
      { source: "/normas/o-que-e-nr-37", destination: "/normas/nr-37", permanent: true },
      { source: "/normas/nr37",          destination: "/normas/nr-37", permanent: true },
      { source: "/normas/o-que-e-nr-01", destination: "/normas/nr-01-pgr-atualizada", permanent: true },
      { source: "/normas/o-que-e-nr-15", destination: "/normas/nr-15-insalubridade",  permanent: true },
      // Canibalização: importancia-do-exame-periodico compete com exame-periodico-ocupacional
      { source: "/saude/importancia-do-exame-periodico", destination: "/saude/exame-periodico-ocupacional", permanent: true },
      // Consolida as duas páginas demissionais na URL informacional mais antiga.
      { source: "/saude/exame-demissional-guia", destination: "/saude/exame-demissional", permanent: true },

      // -- Catch-all para sub-paths de WP (ex: /attachment/) nao cobertos por regras especificas --
      { source: "/saude-ocupacional/:path*", destination: "/saude", permanent: true },
      { source: "/medicina-do-trabalho/:path*", destination: "/saude", permanent: true },
      { source: "/exames/:path((?!como-funciona-o-exame-admissional/?$).*)", destination: "/servicos", permanent: true },
      { source: "/seguranca-do-trabalho/:path*", destination: "/normas", permanent: true },
      { source: "/lp-aso-form/:path*", destination: "/contato", permanent: true },
      { source: "/lp-obra/:path*", destination: "/contato", permanent: true },
    ];
  },
};

export default nextConfig;
