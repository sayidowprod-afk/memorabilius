'use client'
import { useCallback, useEffect, useState } from 'react'
import { eur, toEur, type CardMarket, type Seg } from '@/lib/playerCardMarket'
import { currentLocale } from '@/lib/uiLocale'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  sessionExpiree: ['Session expirée.', 'Session expired.', 'Sitzung abgelaufen.', 'Sesión caducada.', 'Sessione scaduta.'],
  pasAssezDAnnonces: ['pas assez d’annonces', 'not enough listings', 'nicht genug Anzeigen', 'no hay suficientes anuncios', 'annunci insufficienti'],
  marcheDesCartes: ['Marché des cartes {v0}', 'Cards market {v0}', 'Kartenmarkt {v0}', 'Mercado de cartas {v0}', 'Mercato delle carte {v0}'],
  calculating: ['· calcul…', '· calculating…', '· Berechnung…', '· calculando…', '· calcolo…'],
  actualiser: ['↻ Actualiser', '↻ Refresh', '↻ Aktualisieren', '↻ Actualizar', '↻ Aggiorna'],
  misAJourLe: ['mis à jour le {v0}', 'updated on {v0}', 'aktualisiert am {v0}', 'actualizado el {v0}', 'aggiornato il {v0}'],
  statsNonCalculeesL: ['Stats non calculées : l’équipe n’est pas cochée dans « Fiches joueurs ». Coche-la pour un calcul en lot, ou calcule celle-ci avec le bouton.', 'Stats not computed: the team is not ticked in “Player sheets”. Tick it for a batch calculation, or compute this one with the button.', 'Statistiken nicht berechnet: Das Team ist unter „Spielerkarten“ nicht angehakt. Hake es für eine Stapelberechnung an oder berechne dieses mit der Schaltfläche.', 'Estadísticas sin calcular: el equipo no está marcado en «Fichas de jugadores». Márcalo para un cálculo en lote o calcula esta con el botón.', 'Statistiche non calcolate: la squadra non è spuntata in «Schede giocatori». Spuntala per un calcolo in blocco o calcola questa con il pulsante.'],
  cartesRepertoriees: ['cartes répertoriées', 'cards listed', 'erfasste Karten', 'cartas registradas', 'carte censite'],
  joueurAbsentDuCatalogue: ['Joueur absent du catalogue TCDB.', 'Player missing from the TCDB catalogue.', 'Spieler fehlt im TCDB-Katalog.', 'Jugador ausente del catálogo TCDB.', 'Giocatore assente dal catalogo TCDB.'],
  ebayAnnoncesEnCours: ['eBay · annonces en cours{v0} · prix médians demandés (€)', 'eBay · current listings{v0} · median asking prices (€)', 'eBay · aktuelle Anzeigen{v0} · mittlere Angebotspreise (€)', 'eBay · anuncios actuales{v0} · precios medianos pedidos (€)', 'eBay · annunci attuali{v0} · prezzi mediani richiesti (€)'],
  echantillonToutesCartes: ['Échantillon toutes cartes', 'Sample of all cards', 'Stichprobe aller Karten', 'Muestra de todas las cartas', 'Campione di tutte le carte'],
  prixDemandesNfl: ['Prix demandés par les vendeurs (pas des ventes conclues), catégorie Football Cards, convertis en euros (eBay US).', 'Prices asked by sellers (not completed sales), Football Cards category, converted to euros (eBay US).', 'Von Verkäufern verlangte Preise (keine abgeschlossenen Verkäufe), Kategorie Football Cards, in Euro umgerechnet (eBay US).', 'Precios pedidos por los vendedores (no ventas concluidas), categoría Football Cards, convertidos a euros (eBay US).', 'Prezzi richiesti dai venditori (non vendite concluse), categoria Football Cards, convertiti in euro (eBay US).'],
  prixDemandesParLes: ['Prix demandés par les vendeurs (pas des ventes conclues), catégorie Basketball Cards, convertis en euros (eBay US).', 'Prices asked by sellers (not completed sales), Basketball Cards category, converted to euros (eBay US).', 'Von Verkäufern verlangte Preise (keine abgeschlossenen Verkäufe), Kategorie Basketball Cards, in Euro umgerechnet (eBay US).', 'Precios pedidos por los vendedores (no ventas concluidas), categoría Basketball Cards, convertidos a euros (eBay US).', 'Prezzi richiesti dai venditori (non vendite concluse), categoria Basketball Cards, convertiti in euro (eBay US).'],
  marcheEbayIndisponible: ['Marché eBay indisponible.', 'eBay market unavailable.', 'eBay-Markt nicht verfügbar.', 'Mercado de eBay no disponible.', 'Mercato eBay non disponibile.'],
})
type TFn = ReturnType<typeof useT>

// Bloc « Marché des cartes » d'une fiche joueur : catalogue mondial (TCDB) + annonces eBay en cours.
// Mis en cache sur la fiche ; « Actualiser » relance le calcul. Les prix sont des prix DEMANDÉS (annonces), en dollars.
const nf = (n: number) => n.toLocaleString(currentLocale())

export default function CardMarketPanel({ sheetId, getToken, dark, color, labelStyle, nfl }: {
  nfl?: boolean; sheetId: string; getToken: () => Promise<string | null>; dark: boolean; color: string; labelStyle: React.CSSProperties
}) {
  const T = useT()
  const [data, setData] = useState<CardMarket | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)

  // Renvoie { market } ou { error } sans toucher à l'état : l'appelant décide quoi afficher.
  const fetchMarket = useCallback(async (refresh: boolean): Promise<{ market?: CardMarket; error?: string }> => {
    try {
      const tok = await getToken()
      if (!tok) return { error: T('sessionExpiree') }
      const res = await fetch('/api/admin/player-sheets-market', {
        method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ sheetId, refresh }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) return { error: json.error === 'migration' ? 'Migration 20261107 à lancer dans Supabase.' : 'Calcul impossible.' }
      return { market: json.market }
    } catch { return { error: 'Calcul impossible.' } }
  }, [getToken, sheetId])

  const load = async (refresh: boolean) => {
    setLoading(true); setErr(null)
    const r = await fetchMarket(refresh)
    if (r.market) setData(r.market)
    if (r.error) setErr(r.error)
    setLoading(false)
  }

  // premier affichage : `loading` est déjà vrai, on lit le cache (ou on calcule la première fois)
  useEffect(() => {
    let off = false
    fetchMarket(false).then(r => {
      if (off) return
      if (r.market) setData(r.market)
      if (r.error) setErr(r.error)
      setLoading(false)
    })
    return () => { off = true }
  }, [fetchMarket])

  const box: React.CSSProperties = { border: `1px solid ${dark ? '#333' : '#e5e5e5'}`, borderRadius: 10, padding: '8px 10px', background: dark ? '#111' : '#fafafa' }
  const big: React.CSSProperties = { fontSize: 20, fontWeight: 900, lineHeight: 1.1, color }
  const small: React.CSSProperties = { fontSize: 11, color: dark ? '#aaa' : '#777' }
  const c = data?.catalog, m = data?.market
  const usd = (n: number) => eur(toEur(n, m))
  const seg = (label: string, s: Seg | null | undefined) => (
    <div style={box} key={label}>
      <div style={small}>{label}</div>
      {s ? <><div style={big}>{usd(s.median)}</div><div style={small}>{s.n} annonce{s.n > 1 ? 's' : ''} · {usd(s.min)} – {usd(s.max)}</div></>
        : <div style={{ ...small, marginTop: 4 }}>{T('pasAssezDAnnonces')}</div>}
    </div>
  )

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span style={labelStyle}>{T('marcheDesCartes', { v0: loading ? T('calculating') : '' })}</span>
        <button type="button" onClick={() => load(true)} disabled={loading} style={{ padding: '3px 10px', borderRadius: 14, border: `1px solid ${color}`, background: 'transparent', color, fontWeight: 700, fontSize: 11.5, cursor: loading ? 'wait' : 'pointer' }}>{data ? T('actualiser') : '▶ Calculer'}</button>
        {data?.at && <span style={small}>{T('misAJourLe', { v0: new Date(data.at).toLocaleDateString(currentLocale()) })}</span>}
      </div>
      {err && <div style={{ fontSize: 12, color: '#e74c3c', marginTop: 6 }}>{err}</div>}
      {!data && !loading && !err && <div style={small}>{T('statsNonCalculeesL')}</div>}
      {data && (
        <div style={{ display: 'grid', gap: 10, marginTop: 8 }}>
          {c ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))', gap: 8 }}>
                <div style={box}><div style={big}>{nf(c.total)}</div><div style={small}>{T('cartesRepertoriees')}</div></div>
                <div style={box}><div style={big}>{nf(c.sets)}</div><div style={small}>sets</div></div>
                <div style={box}><div style={big}>{nf(c.rc)}</div><div style={small}>RC</div></div>
                <div style={box}><div style={big}>{nf(c.auto)}</div><div style={small}>autos</div></div>
                <div style={box}><div style={big}>{nf(c.patch)}</div><div style={small}>patchs</div></div>
              </div>
              <div style={small}>
                {c.firstYear && c.lastYear ? `${c.firstYear === c.lastYear ? c.firstYear : `${c.firstYear}–${c.lastYear}`} · ` : ''}
                {c.topBrands.map(b => `${b.brand} (${nf(b.count)})`).join(' · ')}
              </div>
              <div style={small}>Sets principaux : {c.topSets.map(s => `${s.year ? s.year + ' ' : ''}${s.name.replace(/^\d{4}(-\d{2})?\s*/, '')}`).join(' · ')}</div>
            </>
          ) : <div style={small}>{T('joueurAbsentDuCatalogue')}</div>}
          {m ? (
            <>
              <div style={{ ...small, fontWeight: 700 }}>
                {T('ebayAnnoncesEnCours', { v0: m.listings != null ? ` (${nf(m.listings)} pour ce joueur)` : '' })}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
                {seg(T('echantillonToutesCartes'), m.all)}{seg('RC', m.rc)}{seg('Autos', m.auto)}{seg('Patchs', m.patch)}{seg('PSA 10', m.psa10)}
              </div>
              <div style={{ ...small, fontStyle: 'italic' }}>{T(nfl ? 'prixDemandesNfl' : 'prixDemandesParLes')}</div>
            </>
          ) : <div style={small}>{T('marcheEbayIndisponible')}</div>}
        </div>
      )}
    </div>
  )
}
