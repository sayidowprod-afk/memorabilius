'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { playerSlug, normalizeName } from '@/lib/playerSlug'
import { TAG_BASE, type TagKind } from '@/lib/cardTags'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  signIn: ['Connecte-toi', 'Sign in', 'Melde dich an', 'Inicia sesión', 'Accedi'],
  toSeeOwned: ['pour voir ceux dont tu as déjà une carte.', 'to see the ones you already have a card of.', 'um zu sehen, von welchen du schon eine Karte hast.', 'para ver aquellos de los que ya tienes una carta.', 'per vedere quelli di cui hai già una carta.'],
  autoExists: ['Auto existante', 'Auto exists', 'Auto vorhanden', 'Auto existente', 'Auto esistente'],
  tousLesJoueursDe: ['Tous les joueurs de la franchise ({v0})', 'All the franchise’s players ({v0})', 'Alle Spieler der Franchise ({v0})', 'Todos los jugadores de la franquicia ({v0})', 'Tutti i giocatori della franchigia ({v0})'],
  chaqueJoueurAyantUne: ['Chaque joueur ayant une carte recensée sous les couleurs des {v0}. Le défi : une carte de chacun.', 'Every player with a card listed under the {v0} colours. The challenge: one card of each.', 'Jeder Spieler mit einer erfassten Karte in den Farben der {v0}. Die Herausforderung: eine Karte von jedem.', 'Cada jugador con una carta registrada con los colores de los {v0}. El reto: una carta de cada uno.', 'Ogni giocatore con una carta censita con i colori dei {v0}. La sfida: una carta di ciascuno.'],
  chercherUnJoueur: ['Chercher un joueur…', 'Search a player…', 'Spieler suchen…', 'Buscar un jugador…', 'Cerca un giocatore…'],
  tous: ['Tous', 'All', 'Alle', 'Todos', 'Tutti'],
  jeLesAi: ['Je les ai', 'I have them', 'Habe ich', 'Los tengo', 'Ce li ho'],
  ilMeManque: ['Il me manque', 'I’m missing them', 'Fehlen mir', 'Me faltan', 'Mi mancano'],
  nAfficherQueLes: ['N\'afficher que les joueurs ayant au moins une carte auto recensee avec cette franchise, meme si je ne l\'ai pas', 'Only show players with at least one auto card listed for this franchise, even if I don’t have it', 'Nur Spieler mit mindestens einer erfassten Auto-Karte dieser Franchise anzeigen, auch wenn ich sie nicht habe', 'Mostrar solo los jugadores con al menos una carta auto registrada con esta franquicia, aunque yo no la tenga', 'Mostra solo i giocatori con almeno una carta auto censita con questa franchigia, anche se non ce l’ho'],
  mesCartes: ['Mes cartes :', 'My cards:', 'Meine Karten:', 'Mis cartas:', 'Le mie carte:'],
  afficherLesJoueursDont: ['Afficher les joueurs dont j’ai une carte {v0}', 'Show players I have a {v0} card of', 'Spieler anzeigen, von denen ich eine {v0}-Karte habe', 'Mostrar los jugadores de los que tengo una carta {v0}', 'Mostra i giocatori di cui ho una carta {v0}'],
  afficherLesJoueursDont2: ['Afficher les joueurs dont il me manque une carte {v0}', 'Show players I’m missing a {v0} card of', 'Spieler anzeigen, von denen mir eine {v0}-Karte fehlt', 'Mostrar los jugadores de los que me falta una carta {v0}', 'Mostra i giocatori di cui mi manca una carta {v0}'],
  retirerCeFiltre: ['Retirer ce filtre', 'Remove this filter', 'Diesen Filter entfernen', 'Quitar este filtro', 'Rimuovi questo filtro'],
  toutesEpoques: ['Toutes époques', 'All eras', 'Alle Epochen', 'Todas las épocas', 'Tutte le epoche'],
  mesCartesDeCe: ['Mes cartes de ce joueur', 'My cards of this player', 'Meine Karten dieses Spielers', 'Mis cartas de este jugador', 'Le mie carte di questo giocatore'],
  jAiUneCarte: ['J’ai une carte {v0}', 'I have a {v0} card', 'Ich habe eine {v0}-Karte', 'Tengo una carta {v0}', 'Ho una carta {v0}'],
  pasDeCarte: ['Pas de carte {v0}', 'No {v0} card', 'Keine {v0}-Karte', 'Ninguna carta {v0}', 'Nessuna carta {v0}'],
  decocherJeNeL: ['Décocher (je ne l’ai pas)', 'Untick (I don’t have it)', 'Abwählen (ich habe sie nicht)', 'Desmarcar (no la tengo)', 'Deseleziona (non ce l’ho)'],
  aucunJoueurNeCorrespond: ['Aucun joueur ne correspond.', 'No player matches.', 'Kein Spieler passt.', 'Ningún jugador coincide.', 'Nessun giocatore corrisponde.'],
  modePlayers: ['Joueurs', 'Players', 'Spieler', 'Jugadores', 'Giocatori'],
  modeAutos: ['Autos', 'Autos', 'Autos', 'Autos', 'Auto'],
  playersWord: ['joueurs', 'players', 'Spieler', 'jugadores', 'giocatori'],
  autosOfTitle: ['Un auto par joueur', 'One auto per player', 'Ein Auto pro Spieler', 'Un auto por jugador', 'Un auto per giocatore'],
  autosSub: ['Les joueurs de la franchise ayant au moins une carte auto recensée. Ton auto est détecté dans ta galerie ; tu peux aussi le cocher à la main.', 'The franchise’s players with at least one listed auto card. Your auto is detected from your gallery; you can also tick it by hand.', 'Die Spieler der Franchise mit mindestens einer erfassten Auto-Karte. Dein Auto wird in deiner Galerie erkannt; du kannst es auch von Hand abhaken.', 'Los jugadores de la franquicia con al menos una carta auto registrada. Tu auto se detecta en tu galería; también puedes marcarlo a mano.', 'I giocatori della franchigia con almeno una carta auto censita. Il tuo auto viene rilevato nella tua galleria; puoi anche spuntarlo a mano.'],
  autoHave: ['J’ai son auto', 'I have their auto', 'Ich habe ihr Auto', 'Tengo su auto', 'Ho il suo auto'],
  autoMiss: ['Auto manquant', 'Auto missing', 'Auto fehlt', 'Auto faltante', 'Auto mancante'],
  cocherAuto: ['Cocher (j’ai son auto)', 'Tick (I have their auto)', 'Abhaken (ich habe ihr Auto)', 'Marcar (tengo su auto)', 'Spunta (ho il suo auto)'],
  decocherAuto: ['Décocher (je n’ai pas son auto)', 'Untick (I don’t have their auto)', 'Abwählen (ich habe ihr Auto nicht)', 'Desmarcar (no tengo su auto)', 'Deseleziona (non ho il suo auto)'],
  cocherJeLai: ['Cocher (je l’ai)', 'Tick (I have it)', 'Abhaken (ich habe sie)', 'Marcar (la tengo)', 'Spunta (ce l’ho)'],
  triLabel: ['Tri', 'Sort', 'Sortierung', 'Orden', 'Ordine'],
  triAlpha: ['A → Z', 'A → Z', 'A → Z', 'A → Z', 'A → Z'],
  triChrono: ['Chronologique', 'Chronological', 'Chronologisch', 'Cronológico', 'Cronologico'],
  epoqueLabel: ['Époque', 'Era', 'Epoche', 'Época', 'Epoca'],
  filtrerParCarte: ['Filtrer par type de carte', 'Filter by card type', 'Nach Kartentyp filtern', 'Filtrar por tipo de carta', 'Filtra per tipo di carta'],
  voirPlus: ['Voir plus ({v0})', 'See more ({v0})', 'Mehr anzeigen ({v0})', 'Ver más ({v0})', 'Vedi altro ({v0})'],
})
type TFn = ReturnType<typeof useT>

// [nom, premiere saison, derniere saison, nb d'entrees de checklist, au moins une carte auto existe (toutes checklists, pas seulement ma collection)]
export type FranchisePlayer = [string, number, number, number, boolean?]
// Ce que le collectionneur possede d'un joueur dans sa galerie : au moins une carte RC / auto / patch / numerotee
export type OwnedFlags = Record<TagKind, boolean>
const KINDS: { k: TagKind; l: string }[] = [{ k: 'rc', l: 'RC' }, { k: 'auto', l: 'Auto' }, { k: 'patch', l: 'Patch' }, { k: 'num', l: 'Num' }]

const DECADES = [2020, 2010, 2000, 1990, 1980, 1970, 1960, 1950]
const decadeOf = (y: number) => Math.floor(y / 10) * 10

// overrides / onToggle (proprietaire uniquement) : case cochee ou decochee a la main, par-dessus le calcul automatique depuis la galerie.
// overrides[cle] = true -> force « je l'ai » ; false -> force « il me manque » ; absent -> automatique. sport : pour retrouver les photos des joueurs.
// autoOverrides / onToggleAuto : pareil mais pour l'onglet Autos (« j'ai l'auto de ce joueur »).
export default function FranchiseChecklist({ team, players, color, ownedNames, ownedFlags, overrides, onToggle, autoOverrides, onToggleAuto, sport }: {
  team: string; players: FranchisePlayer[]; color: string; ownedNames?: string[]; ownedFlags?: Record<string, OwnedFlags>
  overrides?: Record<string, boolean>; onToggle?: (key: string, value: boolean | undefined) => void
  autoOverrides?: Record<string, boolean>; onToggleAuto?: (key: string, value: boolean | undefined) => void; sport?: string
}) {
  const T = useT()
  const [owned, setOwned] = useState<Set<string> | null>(null) // null = non connecte / en chargement
  const [autoOwned, setAutoOwned] = useState<Set<string> | null>(null) // noms (normalises) pour qui j'ai au moins une carte auto -- utilise seulement si ownedFlags n'est pas fourni par l'appelant
  const [loggedIn, setLoggedIn] = useState(false)
  const [decade, setDecade] = useState<number | null>(null)
  const [filter, setFilter] = useState<'all' | 'have' | 'miss'>('all')
  const [q, setQ] = useState('')
  const [limit, setLimit] = useState(120)
  const [order, setOrder] = useState<'alpha' | 'chrono'>('alpha')
  // filtre par type de carte (MA collection) : 0 = ignore, 1 = j'en ai, 2 = il me manque (un clic fait tourner)
  const [tf, setTf] = useState<Record<TagKind, 0 | 1 | 2>>({ rc: 0, auto: 0, patch: 0, num: 0 })
  // onglet : tous les joueurs, ou seulement ceux ayant un auto recense (le defi habituel : un auto par joueur)
  const [mode, setMode] = useState<'players' | 'autos'>('players')
  const [photos, setPhotos] = useState<Record<string, string | null>>({})
  const askedRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    // collection deja connue de l'appelant (ex. galerie d'un utilisateur, CSV compris) : pas besoin de la relire
    if (ownedNames) { setLoggedIn(true); setOwned(new Set(ownedNames.map(n => normalizeName(n)))); return }
    let cancelled = false
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || cancelled) return
      setLoggedIn(true)
      const names = new Set<string>()
      const autoNames = new Set<string>()
      for (let from = 0; ; from += 1000) {
        const { data } = await supabase.from('cartes_manuelles').select('nom, auto').eq('user_id', user.id).order('id').range(from, from + 999)
        for (const c of data || []) if (c.nom) { const k = normalizeName(c.nom); names.add(k); if (c.auto) autoNames.add(k) }
        if (!data || data.length < 1000) break
      }
      if (!cancelled) { setOwned(names); setAutoOwned(autoNames) }
    })()
    return () => { cancelled = true }
  }, [ownedNames])

  // ordre alphabetique par nom de famille (les suffixes Jr / Sr / II... ne comptent pas), ou chronologique (premiere saison)
  const rows = useMemo(() => {
    const SUFFIX = new Set(['jr', 'sr', 'ii', 'iii', 'iv', 'v'])
    const sortKey = (name: string) => {
      const w = normalizeName(name).split(' ').filter(Boolean)
      while (w.length > 1 && SUFFIX.has(w[w.length - 1])) w.pop()
      return `${w[w.length - 1] || ''} ${w.slice(0, -1).join(' ')}`
    }
    const r = players.map(p => ({ name: p[0], y0: p[1], y1: p[2], n: p[3], hasAuto: !!p[4], key: normalizeName(p[0]), sk: sortKey(p[0]) }))
    if (order === 'alpha') r.sort((a, b) => a.sk.localeCompare(b.sk, 'fr'))
    else r.sort((a, b) => (a.y0 || 9999) - (b.y0 || 9999) || a.sk.localeCompare(b.sk, 'fr'))
    return r
  }, [players, order])
  const autoHas = (key: string) => !!(owned && owned.has(key))
  const hasOf = (key: string) => (overrides && key in overrides ? overrides[key] : autoHas(key))
  const haveCount = owned ? rows.filter(r => hasOf(r.key)).length : 0
  const pct = rows.length ? Math.round((haveCount / rows.length) * 100) : 0
  // parmi les joueurs ayant au moins une carte auto recensee (toutes checklists), combien j'en possede une (MA collection)
  const autoRows = rows.filter(r => r.hasAuto)
  const autoDetected = (key: string) => (ownedFlags ? !!ownedFlags[key]?.auto : !!(autoOwned && autoOwned.has(key)))
  // coche a la main par-dessus la detection automatique depuis la galerie
  const hasAutoOf = (key: string) => (autoOverrides && key in autoOverrides ? autoOverrides[key] : autoDetected(key))
  const autoKnown = !!(ownedFlags || autoOwned)
  const autoHaveCount = autoKnown ? autoRows.filter(r => hasAutoOf(r.key)).length : 0
  const autoPct = autoRows.length ? Math.round((autoHaveCount / autoRows.length) * 100) : 0
  const inAutos = mode === 'autos'
  // dans l'onglet Autos, « avoir » = avoir l'auto du joueur ; sinon = avoir une carte quelconque du joueur
  const haveOf = (key: string) => (inAutos ? hasAutoOf(key) : hasOf(key))
  const nq = normalizeName(q)
  const list = rows.filter(r => {
    if (inAutos && !r.hasAuto) return false
    if (decade != null && !(r.y0 && decadeOf(r.y0) <= decade && decadeOf(r.y1 || r.y0) >= decade)) return false
    if (filter === 'have' && !haveOf(r.key)) return false
    if (filter === 'miss' && (inAutos ? autoKnown : owned) && haveOf(r.key)) return false
    if (nq && !r.key.includes(nq)) return false
    if (ownedFlags && !inAutos) {
      const fl = ownedFlags[r.key]
      for (const { k } of KINDS) {
        if (tf[k] === 1 && !(fl && fl[k])) return false
        if (tf[k] === 2 && fl && fl[k]) return false
      }
    }
    return true
  })
  // photos des joueurs affiches (par lots de 40, a mesure qu'ils apparaissent) : remplacent le « ? »
  const visibleKey = list.slice(0, limit).map(r => r.name).join('|')
  useEffect(() => {
    if (!sport) return
    const need = list.slice(0, limit).map(r => r.name).filter(n => !askedRef.current.has(n))
    if (need.length === 0) return
    let cancelled = false
    ;(async () => {
      for (let i = 0; i < need.length && !cancelled; i += 40) {
        const chunk = need.slice(i, i + 40)
        chunk.forEach(n => askedRef.current.add(n))
        try {
          const r = await fetch('/api/player-photos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ names: chunk, sport }) })
          if (!r.ok) continue
          const d = await r.json() as { photos: Record<string, string | null> }
          if (!cancelled) setPhotos(prev => ({ ...prev, ...d.photos }))
          // les joueurs que le serveur n'a pas eu le temps de traiter seront redemandes au prochain affichage
          chunk.forEach(n => { if (!(n in d.photos)) askedRef.current.delete(n) })
        } catch { chunk.forEach(n => askedRef.current.delete(n)) }
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleKey, sport])

  const presentDecades = DECADES.filter(d => rows.some(r => r.y0 && decadeOf(r.y0) <= d && decadeOf(r.y1 || r.y0) >= d))

  const showAutoTab = autoRows.length > 0
  const total = inAutos ? autoRows.length : rows.length
  const seg: { v: 'all' | 'have' | 'miss'; l: string }[] = [
    { v: 'all', l: T('tous') },
    { v: 'have', l: inAutos ? T('autoHave') : T('jeLesAi') },
    { v: 'miss', l: inAutos ? T('autoMiss') : T('ilMeManque') },
  ]
  const toggleCell = (r: { key: string }, has: boolean) => {
    const next = !has
    if (inAutos) onToggleAuto?.(r.key, next === autoDetected(r.key) ? undefined : next)
    else onToggle?.(r.key, next === autoHas(r.key) ? undefined : next)
  }
  const canToggle = inAutos ? !!onToggleAuto : !!onToggle

  return (
    <section className="fr fr2" style={{ ['--fr-c' as string]: color }}>
      <h2 className="fr-title">{T('tousLesJoueursDe', { v0: rows.length })}</h2>
      <p className="fr-sub">{inAutos ? T('autosSub') : T('chaqueJoueurAyantUne', { v0: team })}</p>

      <div className="fr-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={!inAutos} className={'fr-tab' + (!inAutos ? ' on' : '')} onClick={() => { setMode('players'); setFilter('all'); setLimit(120) }}>
          <span className="fr-tab-l">{T('modePlayers')}</span>
          <span className="fr-tab-n"><b>{loggedIn && owned ? haveCount : rows.length}</b>{loggedIn && owned ? ` / ${rows.length}` : ''} <small>{T('playersWord')}</small></span>
          {loggedIn && owned && <span className="fr-bar"><i style={{ width: `${pct}%` }} /></span>}
        </button>
        {showAutoTab && (
          <button type="button" role="tab" aria-selected={inAutos} className={'fr-tab fr-tab-auto' + (inAutos ? ' on' : '')} style={{ ['--tk' as string]: TAG_BASE.auto }} onClick={() => { setMode('autos'); setFilter('all'); setLimit(120) }}>
            <span className="fr-tab-l">{T('modeAutos')}</span>
            <span className="fr-tab-n"><b>{loggedIn && autoKnown ? autoHaveCount : autoRows.length}</b>{loggedIn && autoKnown ? ` / ${autoRows.length}` : ''} <small>{loggedIn && autoKnown ? `· ${autoPct} %` : ''}</small></span>
            {loggedIn && autoKnown && <span className="fr-bar"><i style={{ width: `${autoPct}%` }} /></span>}
          </button>
        )}
      </div>
      {!loggedIn && <p className="fr-sub"><Link href="/connexion">{T('signIn')}</Link> {T('toSeeOwned')}</p>}

      <div className="fr-bar-tools">
        <input value={q} onChange={e => { setQ(e.target.value); setLimit(120) }} placeholder={T('chercherUnJoueur')} className="fr-search" />
        {loggedIn && (
          <div className="fr-seg" role="group">
            {seg.map(s => (
              <button key={s.v} type="button" className={filter === s.v ? 'on' : ''} onClick={() => { setFilter(s.v); setLimit(120) }}>{s.l}</button>
            ))}
          </div>
        )}
        <label className="fr-sel"><span>{T('epoqueLabel')}</span>
          <select value={decade ?? ''} onChange={e => { setDecade(e.target.value ? Number(e.target.value) : null); setLimit(120) }}>
            <option value="">{T('toutesEpoques')}</option>
            {presentDecades.map(d => <option key={d} value={d}>{d}s</option>)}
          </select>
        </label>
        <label className="fr-sel"><span>{T('triLabel')}</span>
          <select value={order} onChange={e => { setOrder(e.target.value as 'alpha' | 'chrono'); setLimit(120) }}>
            <option value="alpha">{T('triAlpha')}</option>
            <option value="chrono">{T('triChrono')}</option>
          </select>
        </label>
      </div>
      {ownedFlags && !inAutos && (
        <div className="fr-tools">
          <span className="fr-tools-l">{T('mesCartes')}</span>
          {KINDS.map(({ k, l }) => (
            <button key={k} type="button" className={'fr-chip fr-tf' + (tf[k] === 1 ? ' on' : tf[k] === 2 ? ' no' : '')} style={{ ['--tk' as string]: TAG_BASE[k] }}
              title={tf[k] === 0 ? T('afficherLesJoueursDont', { v0: l }) : tf[k] === 1 ? T('afficherLesJoueursDont2', { v0: l }) : T('retirerCeFiltre')}
              onClick={() => { setTf(prev => ({ ...prev, [k]: ((prev[k] + 1) % 3) as 0 | 1 | 2 })); setLimit(120) }}>
              {l}{tf[k] === 1 ? ' ✓' : tf[k] === 2 ? ' ✗' : ''}
            </button>
          ))}
        </div>
      )}
      <div className="fr-count">{list.length} / {total}</div>
      <div className="fr-grid">
        {list.slice(0, limit).map(r => {
          const has = haveOf(r.key)
          const manual = inAutos ? !!(autoOverrides && r.key in autoOverrides) : !!(overrides && r.key in overrides)
          const photo = photos[r.name]
          return (
            <div key={r.name} className={'fr-cell' + (has ? ' have' : '') + (canToggle ? ' can-toggle' : '') + (inAutos ? ' auto-mode' : '')}>
              <Link href={`/joueur/${playerSlug(r.name)}`} prefetch={false} className="fr-link" title={r.name}>
                <span className="fr-photo">
                  {photo
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={photo} alt="" loading="lazy" referrerPolicy="no-referrer" />
                    : <b>{r.name.split(' ').slice(0, 2).map(w => w[0]).join('')}</b>}
                </span>
                <span className="fr-txt">
                  <span className="fr-name">{r.name}</span>
                  <span className="fr-years">{r.y0 ? (r.y1 && r.y1 !== r.y0 ? `${r.y0} – ${r.y1}` : r.y0) : ''}</span>
                  {ownedFlags && ownedFlags[r.key] && (
                    <span className="fr-kinds" aria-label={T('mesCartesDeCe')}>
                      {KINDS.map(({ k, l }) => (
                        <i key={k} className={ownedFlags[r.key][k] ? 'on' : ''} style={{ ['--tk' as string]: TAG_BASE[k] }} title={ownedFlags[r.key][k] ? T('jAiUneCarte', { v0: l }) : T('pasDeCarte', { v0: l })}>{k === 'num' ? 'N' : k === 'auto' ? 'A' : k === 'patch' ? 'P' : 'RC'}</i>
                      ))}
                    </span>
                  )}
                </span>
              </Link>
              {canToggle ? (
                <button type="button" className={'fr-chk' + (has ? ' on' : '') + (manual ? ' manual' : '')} aria-pressed={has}
                  title={has ? (inAutos ? T('decocherAuto') : T('decocherJeNeL')) : (inAutos ? T('cocherAuto') : T('cocherJeLai'))}
                  onClick={() => toggleCell(r, has)}>{has ? '✓' : ''}</button>
              ) : (
                has && <span className="fr-chk on static">✓</span>
              )}
            </div>
          )
        })}
      </div>
      {list.length === 0 && <p className="fr-sub">{T('aucunJoueurNeCorrespond')}</p>}
      {limit < list.length && (
        <div style={{ textAlign: 'center', marginTop: 14 }}>
          <button type="button" className="fr-chip on" onClick={() => setLimit(l => l + 200)}>{T('voirPlus', { v0: list.length - limit })}</button>
        </div>
      )}
    </section>
  )
}
