// Langue d'affichage courante, lue dans le cookie « geo-lang » que LangProvider tient à jour à chaque chargement.
// Sert aux fonctions qui ne sont pas des composants (formatage de dates et de montants) et ne peuvent donc pas utiliser le contexte de langue.
const LOCALES: Record<string, string> = { fr: 'fr-FR', en: 'en-US', de: 'de-DE', es: 'es-ES', it: 'it-IT' }

// Tant que LangProvider n'a pas résolu la langue (premier rendu, identique au rendu serveur), on reste en français : évite les écarts d'hydratation.
let ready = false
export function markLangReady() { ready = true }

export function currentLocale(): string {
  if (typeof document === 'undefined' || !ready) return 'fr-FR'
  const m = document.cookie.match(/(?:^|;\s*)geo-lang=(\w+)/)
  return LOCALES[m?.[1] || ''] || 'fr-FR'
}

export type UiLang = 'fr' | 'en' | 'de' | 'es' | 'it'
/** Langue d'affichage courante (même source que currentLocale). */
export function currentLang(): UiLang {
  if (typeof document === 'undefined' || !ready) return 'fr'
  const m = document.cookie.match(/(?:^|;\s*)geo-lang=(\w+)/)
  const l = m?.[1] as UiLang | undefined
  return l && LOCALES[l] ? l : 'fr'
}
