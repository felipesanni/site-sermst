import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { siteImages } from '@/lib/site-images'
import heroTeam from '../assets/hero-equipe-sermst.jpg'
import styles from '../page.module.css'
import {
  PrototypeFooter,
  PrototypeHeader,
  RegionalLinks,
  ServiceGroups,
  StructureChecklist,
  TrustStrip,
} from '../prototype-shared'

export function HomeLayout() {
  const themeClass = styles.executive
  const structureImage = siteImages.home.clinicOperations

  return (
    <div className={`${styles.variant} ${themeClass}`}>
      <PrototypeHeader />

      <section className={styles.hero} id="inicio">
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>
              <span className={styles.eyebrowMark} aria-hidden="true" />
              Mais de 55 anos em saúde ocupacional e SST
            </span>
            <h1 className={styles.heroTitle}>
              <span className={styles.titleMask}><span className={styles.titleLine}>Exames ocupacionais e SST</span></span>
              <em className={styles.titleMask}><span className={styles.titleLine}>sem desorganizar o RH</span></em>
            </h1>
            <p className={styles.heroLead}>
              Exames admissionais, demissionais e periódicos, ASO, PCMSO, PGR, LTCAT e eSocial em um fluxo pensado para admissões, prazos e documentos da empresa.
            </p>
            <div className={styles.heroActions}>
              <Link href="#exames-ocupacionais" className={styles.primaryAction}>
                Ver exames ocupacionais <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link href="#solucoes-sst" className={styles.secondaryAction}>
                Ver soluções de SST <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className={styles.heroVisual}>
            <div className={styles.heroImageFrame}>
              <Image
                src={heroTeam}
                alt="Equipe médica da SERMST em ambiente de atendimento ocupacional"
                fill
                preload
                sizes="100vw"
                className={`${styles.heroImage} ${styles.heroIntroImage}`}
              />
              <div className={styles.heroImageOverlay} aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      <TrustStrip />

      <section className={styles.solutionsSection} id="solucoes">
        <div className={styles.sectionShell}>
          <div className={styles.solutionsIntro}>
            <div className={styles.sectionTitleBlock} data-reveal="copy">
              <span className={styles.sectionEyebrow}>Medicina ocupacional e segurança do trabalho</span>
              <h2>Soluções em medicina do trabalho que apoiam a operação</h2>
            </div>
            <div className={styles.solutionsBody} data-reveal="copy" data-reveal-delay="80">
              <p>Exames ocupacionais, programas, laudos e apoio ao eSocial ficam conectados à rotina do RH, sem perder de vista os riscos de cada função.</p>
              <p>A SERMST atende empresas em todo o Brasil, inclusive operações com várias localidades, e centraliza exames, documentos e vencimentos em uma rotina mais fácil de acompanhar.</p>
            </div>
          </div>

          <div className={styles.serviceFinderIntro} data-reveal="copy">
            <span className={styles.sectionEyebrow}>Encontre o caminho certo</span>
            <div>
              <h3>O que sua empresa precisa resolver agora?</h3>
              <p>Comece pelo exame ou pela obrigação de SST. Cada opção leva a uma página específica, com as informações e o próximo passo daquele serviço.</p>
            </div>
          </div>
          <ServiceGroups />
          <p className={styles.solutionsFootnote}>
            Se ainda está definindo o que precisa resolver, veja as <Link href="/solucoes">soluções de SST organizadas por necessidade</Link>.
          </p>
        </div>
      </section>

      <section className={styles.diagnosticSection} id="diagnostico">
        <div className={styles.diagnosticInner}>
          <div className={styles.diagnosticNumber} aria-hidden="true">01</div>
          <div className={styles.diagnosticCopy} data-reveal="copy">
            <span className={styles.sectionEyebrow}>Diagnóstico inicial</span>
            <h2>Saiba quais são as obrigações de SST da sua empresa</h2>
            <p>Com alguns dados básicos, você descobre em segundos o grau de risco, o RAT, a necessidade de CIPA e as principais exigências legais da empresa. Um diagnóstico inicial das obrigações de SST, sem pegadinhas nem enrolação.</p>
          </div>
          <Link className={styles.diagnosticAction} href="/rh/calculadora-cnae-grau-de-risco">
            Analisar agora <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className={styles.structureSection} id="estrutura">
        <div className={styles.structureInner}>
          <div className={styles.structureVisual} data-reveal="image">
            <Image
              src={structureImage.src}
              alt={structureImage.alt}
              fill
              sizes="(max-width: 860px) 100vw, 46vw"
              className={styles.heroImage}
            />
          </div>
          <div className={styles.structureCopy} data-reveal="copy" data-reveal-delay="80">
            <span className={styles.sectionEyebrow}>Tecnologia e cuidado</span>
            <h2>Segurança e economia para sua empresa</h2>
            <p>A SERMST gerencia a saúde ocupacional da empresa com estrutura própria, leitura técnica e atendimento ágil para reduzir perda de tempo e aumentar previsibilidade.</p>
            <StructureChecklist />
          </div>
        </div>
      </section>

      <section className={styles.commitmentSection}>
        <div className={styles.commitmentInner}>
          <span className={styles.commitmentMark} aria-hidden="true">“</span>
          <div data-reveal="copy">
            <span className={styles.sectionEyebrow}>Compromisso SERMST</span>
            <h2>Falamos de dono para dono.</h2>
            <p>A equipe avalia o que a empresa já tem antes de recomendar mudanças. Se os documentos estiverem adequados, isso também faz parte do retorno.</p>
          </div>
          <Link href="/contato" className={styles.commitmentLink}>
            Falar com a equipe <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className={styles.regionalSection} id="presenca-regional">
        <div className={styles.sectionShell}>
          <div className={styles.regionalIntro}>
            <div className={styles.sectionTitleBlock} data-reveal="copy">
              <span className={styles.sectionEyebrow}>Presença regional</span>
              <h2>Exames ocupacionais e SST em toda a Grande São Paulo</h2>
            </div>
            <p data-reveal="copy" data-reveal-delay="80">A unidade central atende empresas da capital, do ABC e da Grande São Paulo. Escolha a região para conferir como funciona o atendimento e falar com a equipe.</p>
          </div>
          <RegionalLinks />
        </div>
      </section>

      <section className={styles.closingSection}>
        <div className={styles.closingInner}>
          <div data-reveal="copy">
            <span className={styles.sectionEyebrow}>Atendimento rápido, sem gargalo</span>
            <h2>Faça exames no mesmo dia, organize laudos com mais previsibilidade e tenha apoio comercial para destravar a rotina de SST da sua empresa.</h2>
          </div>
          <Link className={styles.closingAction} href="/contato">
            Falar com a equipe <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <PrototypeFooter />
    </div>
  )
}
