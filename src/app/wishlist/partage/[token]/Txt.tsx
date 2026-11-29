'use client'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  notFoundTitle: ['Lien introuvable', 'Link not found', 'Link nicht gefunden', 'Enlace no encontrado', 'Link non trovato'],
  notFound: ['Cette wishlist n’est plus partagée, ou le lien est incorrect.', 'This wishlist is no longer shared, or the link is incorrect.', 'Diese Wunschliste wird nicht mehr geteilt oder der Link ist falsch.', 'Esta wishlist ya no se comparte, o el enlace es incorrecto.', 'Questa wishlist non è più condivisa, oppure il link non è corretto.'],
  backHome: ['Retour à l’accueil', 'Back to the home page', 'Zurück zur Startseite', 'Volver al inicio', 'Torna alla home'],
  wishlistOf: ['Wishlist de', 'Wishlist of', 'Wunschliste von', 'Wishlist de', 'Wishlist di'],
  collector: ['Collectionneur', 'Collector', 'Sammler', 'Coleccionista', 'Collezionista'],
  viewGallery: ['Voir sa galerie', 'View their gallery', 'Seine Galerie ansehen', 'Ver su galería', 'Vedi la sua galleria'],
  countOne: ['{n} carte recherchée. Tu en as une ? Écris-lui depuis sa galerie.', '{n} card wanted. Got one? Message them from their gallery.', '{n} Karte gesucht. Hast du eine? Schreibe ihm über seine Galerie.', '{n} carta buscada. ¿Tienes una? Escríbele desde su galería.', '{n} carta cercata. Ne hai una? Scrivigli dalla sua galleria.'],
  countMany: ['{n} cartes recherchées. Tu en as une ? Écris-lui depuis sa galerie.', '{n} cards wanted. Got one? Message them from their gallery.', '{n} Karten gesucht. Hast du eine? Schreibe ihm über seine Galerie.', '{n} cartas buscadas. ¿Tienes alguna? Escríbele desde su galería.', '{n} carte cercate. Ne hai una? Scrivigli dalla sua galleria.'],
  empty: ['Cette wishlist est vide pour le moment.', 'This wishlist is empty for now.', 'Diese Wunschliste ist im Moment leer.', 'Esta wishlist está vacía por ahora.', 'Questa wishlist è per ora vuota.'],
})

export type TxtKey = 'notFoundTitle' | 'notFound' | 'backHome' | 'wishlistOf' | 'collector' | 'viewGallery' | 'countOne' | 'countMany' | 'empty'

export function Txt({ k, n }: { k: TxtKey; n?: number }) {
  const T = useT()
  return <>{T(k, { n })}</>
}
