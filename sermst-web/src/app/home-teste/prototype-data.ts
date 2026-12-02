import { companyFacts } from '@/lib/company-facts'

export const proofPoints = [
  companyFacts.history,
  companyFacts.livesServed,
  companyFacts.companiesServed,
  companyFacts.accreditedClinics,
]

export const serviceGroups = [
  {
    id: 'exames-ocupacionais',
    label: 'Medicina ocupacional',
    title: 'Exames para cada etapa do vínculo',
    services: [
      {
        title: 'Clínica de exame admissional',
        description: 'Atendimento clínico, exames complementares e emissão do ASO para novas contratações empresariais.',
        href: '/servicos/exame-admissional-expresso/sao-paulo',
      },
      {
        title: 'Exame demissional',
        description: 'Avaliação ocupacional para formalizar o encerramento do vínculo de trabalho.',
        href: '/saude/exame-demissional',
      },
      {
        title: 'Exame periódico',
        description: 'Acompanhamento da saúde do trabalhador conforme os riscos e o PCMSO da empresa.',
        href: '/saude/exame-periodico-ocupacional',
      },
      {
        title: 'Retorno ao trabalho',
        description: 'Avaliação antes da retomada das atividades após afastamentos previstos na NR-07.',
        href: '/saude/exame-retorno-ao-trabalho',
      },
      {
        title: 'ASO',
        description: 'Entenda o atestado emitido nos exames ocupacionais e o que a empresa deve conferir.',
        href: '/saude/aso-atestado-saude-ocupacional',
      },
      {
        title: 'Exames complementares',
        description: 'Audiometria, espirometria, análises clínicas e outros exames definidos pelo PCMSO.',
        href: '/servicos/exames-complementares-laboratoriais/sao-paulo',
      },
    ],
  },
  {
    id: 'solucoes-sst',
    label: 'Segurança do trabalho',
    title: 'Programas, laudos e gestão',
    services: [
      {
        title: 'PCMSO e NR-07',
        description: 'Planejamento médico ocupacional alinhado aos riscos e à rotina da empresa.',
        href: '/servicos/pcmso-nr07-programa/sao-paulo',
      },
      {
        title: 'PGR e NR-01',
        description: 'Identificação dos riscos ocupacionais e plano de ação para cada operação.',
        href: '/servicos/pgr-nr01-gerenciamento-riscos/sao-paulo',
      },
      {
        title: 'LTCAT',
        description: 'Laudo técnico para exposição a agentes nocivos e obrigações previdenciárias.',
        href: '/servicos/ltcat-laudo-tecnico-previdenciario/sao-paulo',
      },
      {
        title: 'eSocial SST',
        description: 'Apoio no envio e na conferência dos eventos S-2220 e S-2240.',
        href: '/servicos/gestao-esocial-s2220-s2240/sao-paulo',
      },
      {
        title: 'Treinamentos',
        description: 'Capacitações obrigatórias de acordo com a função, o risco e a norma aplicável.',
        href: '/servicos/treinamentos-nrs-cipa-brigada/sao-paulo',
      },
      {
        title: 'Planos SST',
        description: 'Exames, documentos e vencimentos reunidos em uma rotina mensal.',
        href: '/assinaturas',
      },
    ],
  },
] as const

export const regionalCards = [
  { city: 'São Paulo', slug: 'sao-paulo', description: 'Unidade central com atendimento especializado.' },
  { city: 'Santo André', slug: 'santo-andre', description: 'Suporte completo para o polo industrial do ABC.' },
  { city: 'São Bernardo', slug: 'sao-bernardo', description: 'Atendimento para operações industriais e fabris.' },
  { city: 'São Caetano', slug: 'sao-caetano', description: 'Saúde ocupacional para serviços e tecnologia.' },
  { city: 'Diadema', slug: 'diadema', description: 'SST focada em operações químicas e metal mecânicas.' },
  { city: 'Osasco', slug: 'osasco', description: 'Fluxo ágil para empresas de logística, varejo e tech.' },
  { city: 'Guarulhos', slug: 'guarulhos', description: 'Atendimento para operações aeroportuárias e logísticas.' },
  { city: 'Barueri', slug: 'barueri', description: 'Apoio para empresas de Alphaville e polos corporativos.' },
] as const

export const structureItems = [
  'Laboratório de análises próprio e certificado',
  'Atendimento in company para rotinas selecionadas',
  'Estrutura centralizada para reduzir deslocamentos',
  'Mais controle sobre exames complementares e fluxo ocupacional',
]
