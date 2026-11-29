import type { Metadata } from 'next'
import TcgGuideView from './TcgGuideView'

export const revalidate = 604800

export const metadata: Metadata = {
  title: 'Guide des cartes à jouer (TCG) | Memorabilius',
  description: 'Pokémon, Magic, Yu-Gi-Oh!, Lorcana, One Piece : comment classer, décrire, évaluer et échanger ses cartes à jouer sur Memorabilius.',
}

export default function TcgGuide() {
  return <TcgGuideView />
}
