'use client'
// Texte traduit pour une page serveur : <Tr t={['fr', 'en', 'de', 'es', 'it']} /> (variables {n} via la prop v).
import { useLang } from '@/lib/LangContext'
import { translate, type Tr as TrTuple, type Vars } from '@/lib/i18nFeature'

export default function Tr({ t, v }: { t: TrTuple; v?: Vars }) {
  const { lang } = useLang()
  return <>{translate(t, lang, v)}</>
}
