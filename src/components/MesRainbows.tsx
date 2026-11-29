'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  calculDeTesRainbows: ['Calcul de tes Rainbows… (quelques secondes)', 'Calculating your Rainbows… (a few seconds)', 'Deine Rainbows werden berechnet… (einige Sekunden)', 'Calculando tus Rainbows… (unos segundos)', 'Calcolo dei tuoi Rainbow… (qualche secondo)'],
  impossibleDeCalculerTes: ['Impossible de calculer tes Rainbows pour le moment.', 'Could not calculate your Rainbows right now.', 'Deine Rainbows konnten im Moment nicht berechnet werden.', 'No se pudieron calcular tus Rainbows por ahora.', 'Impossibile calcolare i tuoi Rainbow al momento.'],
  aucunRainbowPourL: ['Aucun Rainbow pour l’instant. Il apparaît dès que tu as au moins deux parallèles d’un même joueur dans un même produit (par exemple Embiid en Prizm Silver et Prizm Gold), avec leur set connu dans les setlists.', 'No Rainbow yet. It appears as soon as you have at least two parallels of the same player in the same product (for example Embiid in Prizm Silver and Prizm Gold), with their set known in the setlists.', 'Noch kein Rainbow. Er erscheint, sobald du mindestens zwei Parallels desselben Spielers im selben Produkt hast (zum Beispiel Embiid in Prizm Silver und Prizm Gold), mit ihrem bekannten Set in den Setlists.', 'Aún no hay ningún Rainbow. Aparece en cuanto tienes al menos dos paralelas de un mismo jugador en un mismo producto (por ejemplo Embiid en Prizm Silver y Prizm Gold), con su set conocido en las setlists.', 'Ancora nessun Rainbow. Compare appena hai almeno due parallele dello stesso giocatore nello stesso prodotto (per esempio Embiid in Prizm Silver e Prizm Gold), con il loro set noto nelle setlist.'],
  pourChaqueJoueurLes: ['Pour chaque joueur, les parallèles de sa carte que tu as, sur toutes celles qui existent. Un clic ouvre ta carte ; le volet « Parallèles » du viewer montre le détail.', 'For each player, the parallels of his card that you have, out of all that exist. A click opens your card; the viewer’s “Parallels” panel shows the details.', 'Für jeden Spieler die Parallels seiner Karte, die du hast, von allen, die es gibt. Ein Klick öffnet deine Karte; der Bereich „Parallels“ im Viewer zeigt die Details.', 'Para cada jugador, las paralelas de su carta que tienes, de todas las que existen. Un clic abre tu carta; el panel «Paralelas» del visor muestra el detalle.', 'Per ogni giocatore, le parallele della sua carta che hai, tra tutte quelle esistenti. Un clic apre la tua carta; il pannello «Parallele» del visualizzatore mostra i dettagli.'],
  ouvrir: ['Ouvrir ', 'Open ', 'Öffnen ', 'Abrir ', 'Apri '],
})
type TFn = ReturnType<typeof useT>

// 890 · « Mes Rainbows » (Objectifs) : les joueurs dont je collectionne les parallèles dans un même produit, avec ma progression.
interface Rainbow { player: string; setId: number; setName: string; cardNumber: string | null; owned: number; total: number; thumb: string | null; image: string | null }

export default function MesRainbows({ accent, dark, onOpen }: { accent: string; dark: boolean; onOpen?: (image: string) => boolean | void }) {
  const T = useT()
  const [rows, setRows] = useState<Rainbow[] | null>(null)
  const [err, setErr] = useState(false)
  useEffect(() => {
    let cancel = false
    ;(async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { setRows([]); return }
      try {
        const r = await fetch('/api/mes-rainbows', { headers: { Authorization: 'Bearer ' + session.access_token } })
        if (!r.ok) throw new Error()
        const d = await r.json()
        if (!cancel) setRows(d.rainbows || [])
      } catch { if (!cancel) { setErr(true); setRows([]) } }
    })()
    return () => { cancel = true }
  }, [])

  const muted = dark ? '#8794bd' : '#777'
  if (rows === null) return <p style={{ color: muted, fontSize: 14 }}>{T('calculDeTesRainbows')}</p>
  if (err) return <p style={{ color: '#c0392b', fontSize: 14 }}>{T('impossibleDeCalculerTes')}</p>
  if (!rows.length) return <p style={{ color: muted, fontSize: 14, lineHeight: 1.5 }}>{T('aucunRainbowPourL')}</p>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p style={{ margin: 0, color: muted, fontSize: 13 }}>{T('pourChaqueJoueurLes')}</p>
      {rows.map(r => {
        const pct = Math.round(r.owned / r.total * 100)
        return (
          <div key={r.setId + r.player + (r.cardNumber || '')} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 10, border: '1px solid ' + (dark ? '#2a2a2a' : '#e6e6e6'), background: dark ? '#1a1a1a' : '#fff' }}>
            <button type="button" onClick={() => r.image && onOpen?.(r.image)} aria-label={T('ouvrir') + r.player}
              style={{ flex: 'none', width: 52, padding: 0, border: 0, background: 'none', cursor: r.image ? 'pointer' : 'default' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {r.thumb ? <img src={r.thumb} alt="" style={{ width: '100%', aspectRatio: '5 / 7', objectFit: 'cover', display: 'block' }} /> : <div style={{ aspectRatio: '5 / 7', background: dark ? '#222' : '#eee' }} />}
            </button>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: 15 }}>{r.player}</div>
              <div style={{ fontSize: 12, color: muted, overflowWrap: 'anywhere' }}>{r.setName}{r.cardNumber ? ' · n° ' + r.cardNumber : ''}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                <div style={{ flex: 1, height: 8, background: dark ? '#2a2a2a' : '#eee' }}><div style={{ width: pct + '%', height: '100%', background: pct === 100 ? '#1e9e57' : accent }} /></div>
                <b style={{ fontSize: 13 }}>{r.owned} / {r.total}</b>
              </div>
            </div>
            <Link href={'/setlist/' + r.setId} prefetch={false} style={{ fontSize: 12, fontWeight: 700, color: accent, textDecoration: 'none', flex: 'none' }}>Set →</Link>
          </div>
        )
      })}
    </div>
  )
}
