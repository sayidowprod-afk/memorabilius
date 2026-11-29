'use client'
// Traductions propres à une fonctionnalité (setlist, jeux, achats…) : chaque texte est un tableau
// [français, anglais, allemand, espagnol, italien]. Le type impose les 5 langues : impossible d'en oublier une.
// Variables : « {n} » dans le texte, valeur passée en second argument : t('cle', { n: 3 }).
import { useCallback } from 'react'
import { useLang, type Lang } from '@/lib/LangContext'

export type Tr = readonly [fr: string, en: string, de: string, es: string, it: string]

const IDX: Record<Lang, number> = { fr: 0, en: 1, de: 2, es: 3, it: 4 }

export type Vars = Record<string, string | number | null | undefined>

export function translate(tr: Tr | undefined, lang: Lang, vars?: Vars): string {
  const raw = tr ? (tr[IDX[lang]] || tr[1] || tr[0]) : ''
  return vars ? raw.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : raw
}

export function makeUseT<K extends string>(dict: Record<K, Tr>) {
  return function useT() {
    const { lang } = useLang()
    // Identité stable tant que la langue ne change pas : utilisable dans les dépendances de useEffect / useMemo.
    return useCallback((key: K, vars?: Vars) => translate(dict[key], lang, vars), [lang])
  }
}
