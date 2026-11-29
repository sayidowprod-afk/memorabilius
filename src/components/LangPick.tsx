'use client'
// Affiche la version du contenu qui correspond à la langue du site (pages longues, ex. documents juridiques).
import type { ReactNode } from 'react'
import { useLang } from '@/lib/LangContext'

export default function LangPick({ fr, en, de, es, it }: { fr: ReactNode; en: ReactNode; de: ReactNode; es: ReactNode; it: ReactNode }) {
  const { lang } = useLang()
  const m = { fr, en, de, es, it }
  return <>{m[lang] ?? en}</>
}
