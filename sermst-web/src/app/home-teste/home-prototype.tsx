import styles from './page.module.css'
import { ExecutiveHome } from './variants/executive-home'
import { ExperienceMotion } from './experience-motion'

export function HomePrototype() {
  return (
    <div className={styles.prototypeRoot} data-home-teste="true">
      <ExecutiveHome />
      <ExperienceMotion />
    </div>
  )
}
