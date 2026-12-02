import type { Metadata } from 'next'
import { HomePrototype } from './home-prototype'

export const metadata: Metadata = {
  title: 'Prévia de home premium | SERMST',
  description: 'Protótipo experimental de uma nova direção visual para a página inicial da SERMST.',
  robots: { index: false, follow: false },
  alternates: { canonical: '/home-teste' },
}

export default function HomeTestePage() {
  return <HomePrototype />
}
