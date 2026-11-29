import type { Metadata } from 'next'
import NouveautesList from './NouveautesList'

export const metadata: Metadata = {
  title: 'Nouveautés | Memorabilius',
  description: 'Les dernières nouveautés et améliorations de Memorabilius.',
  alternates: { canonical: '/nouveautes' },
}

export default function NouveautesPage() {
  return <NouveautesList />
}
