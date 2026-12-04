'use client'
// Réglage « Mes cartes dans les packs » (activé par défaut). Invisible tant que la colonne profiles.packs_refus n'existe pas.
import { useEffect, useState, type CSSProperties, type ComponentType } from 'react'
import { supabase } from '@/lib/supabase'
import { usePacksT } from '@/lib/packsI18n'

type Props = {
  userId: string; row: CSSProperties; rowLabel: CSSProperties; rowSub: CSSProperties
  Toggle: ComponentType<{ on: boolean; onClick: () => void }>
}

export default function PacksRefusRow({ userId, row, rowLabel, rowSub, Toggle }: Props) {
  const T = usePacksT()
  const [refus, setRefus] = useState<boolean | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    supabase.from('profiles').select('packs_refus').eq('id', userId).maybeSingle()
      .then(({ data }) => { if (data) setRefus(!!(data as { packs_refus?: boolean }).packs_refus) })
  }, [userId])

  if (refus === null) return null

  const toggle = async () => {
    const next = !refus
    setRefus(next)
    setFailed(false)
    const { error } = await supabase.from('profiles').update({ packs_refus: next }).eq('id', userId)
    if (error) { setRefus(!next); setFailed(true) }
  }

  return (
    <div className="da-panel da-panel-pad da-panel-gap">
      <h3 style={{ fontWeight: 800, marginBottom: 4 }}>🎁 {T('setTitle')}</h3>
      <div style={row}>
        <div>
          <div style={rowLabel}>{T('setRow')}</div>
          <div style={rowSub}>{T('setDesc')}</div>
          {failed && <div role="alert" style={{ ...rowSub, color: '#c0392b' }}>{T('setErr')}</div>}
        </div>
        <Toggle on={!refus} onClick={toggle} />
      </div>
    </div>
  )
}
