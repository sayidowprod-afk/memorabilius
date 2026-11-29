import type { Metadata } from 'next'
import LangPick from '@/components/LangPick'
import { Fr } from './texts.fr'
import { En } from './texts.en'
import { De } from './texts.de'
import { Es } from './texts.es'
import { It } from './texts.it'

export const metadata: Metadata = {
  title: 'Politique de confidentialité',
  description: 'Politique de confidentialité et protection des données (RGPD) du site Memorabilius.',
}

export default function ConfidentialitePage() {
  return <LangPick fr={<Fr />} en={<En />} de={<De />} es={<Es />} it={<It />} />
}
