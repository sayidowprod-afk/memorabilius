import type { Metadata } from 'next'
import LangPick from '@/components/LangPick'
import { Fr } from './texts.fr'
import { En } from './texts.en'
import { De } from './texts.de'
import { Es } from './texts.es'
import { It } from './texts.it'

export const metadata: Metadata = {
  title: "Conditions Générales d'Utilisation",
  description: "Conditions Générales d'Utilisation (CGU) du site Memorabilius.",
  robots: { index: false, follow: false },
}

export default function CGUPage() {
  return <LangPick fr={<Fr />} en={<En />} de={<De />} es={<Es />} it={<It />} />
}
