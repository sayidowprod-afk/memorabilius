'use client'
import { useEffect } from 'react'

// Met l'adresse lisible (/galerie/pseudo) dans la barre sans recharger la page. Avant : redirection serveur, qui, arrivée après
// l'écran de chargement, devenait un rechargement complet une seconde plus tard (liens d'e-mails, notifications, Discord...).
// En repassant history.state tel quel, Next garde la page affichée : pas de second rendu ni de seconde vue comptée.
export default function AdresseLisible({ slug }: { slug: string }) {
  useEffect(() => {
    const { pathname, search, hash } = window.location
    const cible = `/galerie/${slug}`
    if (pathname !== cible) window.history.replaceState(window.history.state, '', cible + search + hash)
  }, [slug])
  return null
}
