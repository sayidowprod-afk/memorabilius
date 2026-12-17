'use client'
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import CardTagBadges from '@/components/CardTagBadges'
import FranchiseChecklist, { type FranchisePlayer } from '@/components/FranchiseChecklist'
import PlayerCardPopup from '@/components/PlayerCardPopup'
import { cleanFranchise } from '@/lib/franchiseExclude'
import { SPORTS_TEAMS, teamLogoUrl } from '@/lib/sportsTeams'
import { teamSlug, normalizeName } from '@/lib/playerSlug'
import FunkoBox from '@/components/FunkoBox'
import { TEAM_COLORS, teamPalette } from '@/lib/teamColors'
import type { BobbleFig } from '@/lib/bobbleheadsServer'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  typePlayer: ['Joueur', 'Player', 'Spieler', 'Jugador', 'Giocatore'],
  typeTeam: ['Équipe', 'Team', 'Team', 'Equipo', 'Squadra'],
  typeCollection: ['Collection', 'Collection', 'Sammlung', 'Colección', 'Collezione'],
  retourAuxPcs: ['← Retour aux PCs', '← Back to PCs', '← Zurück zu den PCs', '← Volver a las PC', '← Torna alle PC'],
  aucuneCarteDansTa: ['Aucune carte dans ta collection', 'No cards in your collection', 'Keine Karten in deiner Sammlung', 'Ninguna carta en tu colección', 'Nessuna carta nella tua collezione'],
  fermer: ['Fermer', 'Close', 'Schließen', 'Cerrar', 'Chiudi'],
  ajouteCeQueTu: ['Ajoute ce que tu collectionnes', 'Add what you collect', 'Füge hinzu, was du sammelst', 'Añade lo que coleccionas', 'Aggiungi ciò che collezioni'],
  aucunPcPartage: ['Aucun PC partagé', 'No shared PC', 'Keine geteilte PC', 'Ninguna PC compartida', 'Nessuna PC condivisa'],
  annuler: ['✕ Annuler', '✕ Cancel', '✕ Abbrechen', '✕ Cancelar', '✕ Annulla'],
  ajouter: ['+ Ajouter', '+ Add', '+ Hinzufügen', '+ Añadir', '+ Aggiungi'],
  chargementDeLaGalerie: ['Chargement de la galerie…', 'Loading the gallery…', 'Galerie wird geladen…', 'Cargando la galería…', 'Caricamento della galleria…'],
  aucunPcSuivi: ['Aucun PC suivi', 'No PC followed', 'Keine PC verfolgt', 'Ninguna PC seguida', 'Nessuna PC seguita'],
  joueurEquipeOuCollection: ['Joueur, équipe ou collection — suis tes cartes', 'Player, team or collection — follow your cards', 'Spieler, Team oder Sammlung – verfolge deine Karten', 'Jugador, equipo o colección: sigue tus cartas', 'Giocatore, squadra o collezione: segui le tue carte'],
  aucunPcPartagePour: ['Aucun PC partagé pour l\'instant.', 'No shared PC for now.', 'Vorerst keine geteilte PC.', 'Ninguna PC compartida por ahora.', 'Nessuna PC condivisa per ora.'],
  glisserPourReordonner: ['⠿ Glisser pour réordonner', '⠿ Drag to reorder', '⠿ Zum Umsortieren ziehen', '⠿ Arrastra para reordenar', '⠿ Trascina per riordinare'],
  complete: ['{v0}% complété', '{v0}% complete', '{v0} % vollständig', '{v0} % completado', '{v0}% completato'],
  cartes: ['cartes', 'cards', 'Karten', 'cartas', 'carte'],
  checklistCompleteDuJoueur: ['Checklist complète du joueur', 'Player’s full checklist', 'Vollständige Checkliste des Spielers', 'Checklist completa del jugador', 'Checklist completa del giocatore'],
  tousLesJoueursDe: ['Tous les joueurs de la franchise', 'All the franchise’s players', 'Alle Spieler der Franchise', 'Todos los jugadores de la franquicia', 'Tutti i giocatori della franchigia'],
  retirer: ['Retirer', 'Remove', 'Entfernen', 'Quitar', 'Rimuovi'],
  cartes2: ['✓ {v0} / {v1} cartes ›', '✓ {v0} / {v1} cards ›', '✓ {v0} / {v1} Karten ›', '✓ {v0} / {v1} cartas ›', '✓ {v0} / {v1} carte ›'],
})
type TFn = ReturnType<typeof useT>

// PC "equipe" -> franchise connue (nom complet, ou dernier mot : "76ers" -> Philadelphia 76ers)
function findFranchiseTeam(name: string) {
  const n = normalizeName(name)
  if (!n) return null
  const exact = SPORTS_TEAMS.find(t => normalizeName(t.name) === n)
  if (exact) return exact
  const last = SPORTS_TEAMS.filter(t => normalizeName(t.name).split(' ').slice(-1)[0] === n.split(' ').slice(-1)[0])
  return last.length === 1 ? last[0] : null
}

interface Card {
  f: string; b: string; n: string; t: string; s: string; y: string
  br: string; v: string; num: string; auto: boolean; rc: boolean; patch: boolean
}

type PCType = 'player' | 'team' | 'collection'

interface PCEntry {
  id: string; type: PCType; name: string
  manualChecks?: Record<string, boolean>   // PC equipe : joueurs coches / decoches a la main dans la liste de la franchise
  manualAutos?: Record<string, boolean>    // PC equipe : « j'ai son auto » coche / decoche a la main (onglet Autos de la franchise)
  firstName?: string; lastName?: string; addedAt: number
  kit?: string   // PC joueur avec figurine : tenue choisie ('dom' par défaut, 'ext', 'alt')
}

interface PlayerStats { total: number; owned: number; loading: boolean }

const TYPE_KEY = { player: 'typePlayer', team: 'typeTeam', collection: 'typeCollection' } as const
const TYPE_COLOR: Record<PCType, string> = { player: '#3b82f6', team: '#10b981', collection: '#f59e0b' }

function getBestCard(pool: Card[]): Card | undefined {
  const withImg = pool.filter(c => c.f)
  if (!withImg.length) return pool[0]
  const score = (c: Card) => {
    let s = 0
    if (c.auto) s += 100000
    const n = c.num ? parseInt(c.num) : null
    if (n && n > 0) s += 10000 - Math.min(n, 9999)
    return s
  }
  return [...withImg].sort((a, b) => score(b) - score(a))[0]
}

// ── Main component ────────────────────────────────────────────────────────────
export default function MesPCTab({ cards, cardsLoaded = true, userId, accent, dark, isOwner, initialPCs }: {
  cards: Card[]; cardsLoaded?: boolean; userId: string; accent: string; dark: boolean; isOwner: boolean; initialPCs?: PCEntry[]
}) {
  const T = useT()
  const storageKey = `memorabilius_pcs_${userId}`
  const [pcs, setPCs]   = useState<PCEntry[]>([])
  const [pStats, setPStats] = useState<Map<string, PlayerStats>>(new Map())
  const [figs, setFigs] = useState<Record<string, BobbleFig>>({})   // figurines prêtes des joueurs suivis (par nom)
  const [selected, setSelected] = useState<PCEntry | null>(null)
  const [showAdd, setShowAdd]   = useState(false)
  const [addType, setAddType]   = useState<PCType>('player')
  const [addSearch, setAddSearch] = useState('')
  const [showSug, setShowSug]   = useState(false)
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null)
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Franchise complete des PC "equipe" (liste de tous les joueurs de la franchise, chargee a la demande)
  const [franchise, setFranchise] = useState<Record<string, FranchisePlayer[]>>({})
  const [frOpen, setFrOpen] = useState<PCEntry | null>(null)
  // Popup checklist complete d'un joueur (pastille bleue, voir PlayerCardPopup.tsx) --
  // meme mecanisme que frOpen ci-dessus pour les equipes.
  const [playerPopupOpen, setPlayerPopupOpen] = useState<PCEntry | null>(null)
  const ownedNames = useMemo(() => cards.map(c => c.n).filter(Boolean), [cards])
  // ce que j'ai de chaque joueur dans ma galerie : au moins une carte RC / auto / patch / numerotee
  const ownedFlags = useMemo(() => {
    const m: Record<string, { rc: boolean; auto: boolean; patch: boolean; num: boolean }> = {}
    for (const c of cards) {
      if (!c.n) continue
      const k = normalizeName(c.n)
      const f = m[k] || (m[k] = { rc: false, auto: false, patch: false, num: false })
      if (c.rc) f.rc = true
      if (c.auto) f.auto = true
      if (c.patch) f.patch = true
      if (c.num && String(c.num).trim()) f.num = true
    }
    return m
  }, [cards])
  const ownedKeys = useMemo(() => new Set(ownedNames.map(n => normalizeName(n))), [ownedNames])
  useEffect(() => {
    for (const pc of pcs) {
      if (pc.type !== 'team') continue
      const team = findFranchiseTeam(pc.name)
      if (!team) continue
      const slug = teamSlug(team.name)
      if (franchise[slug]) continue
      import(`@/data/franchise/${slug}.json`).then(m => setFranchise(prev => ({ ...prev, [slug]: cleanFranchise(slug, m.default as FranchisePlayer[]) }))).catch(() => {})
    }
  }, [pcs, franchise])

  const bg     = dark ? '#1a1a2e' : '#ffffff'
  const bg2    = dark ? '#252540' : '#f8f9fc'
  const border = dark ? '#2a2a4a' : '#e8eaf0'
  const text   = dark ? '#f0f2f8' : '#111111'
  const muted  = dark ? '#666e88' : '#888888'

  useEffect(() => {
    if (initialPCs?.length) { setPCs(initialPCs); return }
    try { const s = localStorage.getItem(storageKey); if (s) setPCs(JSON.parse(s)) } catch {}
  }, [storageKey, initialPCs])

  async function savePCs(next: PCEntry[]) {
    setPCs(next)
    // l'en-tête de la galerie (figurines des PC) suit tout de suite le choix de tenue
    try { window.dispatchEvent(new CustomEvent('pcs-updated', { detail: { userId, pcs: next } })) } catch { /* rien */ }
    try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch {}
    if (isOwner) {
      supabase.from('profiles').update({ pcs: next } as any).eq('id', userId)
        .then(({ error }) => { if (error) console.warn('pcs sync:', error.message) })
    }
  }

  const pcPlayerNames = pcs.filter(p => p.type === 'player').map(p => p.name).join('|')
  useEffect(() => {
    const names = pcPlayerNames ? pcPlayerNames.split('|') : []
    if (!names.length) return
    let off = false
    for (let i = 0; i < names.length; i += 8) {
      fetch(`/api/bobble-figs?names=${encodeURIComponent(names.slice(i, i + 8).join('|'))}`)
        .then(r => (r.ok ? r.json() : { figs: [] }))
        .then(d => { if (off || !Array.isArray(d?.figs)) return; setFigs(cur => { const n = { ...cur }; for (const x of d.figs) n[x.name] = x.fig; return n }) })
        .catch(() => { /* pas de figurine */ })
    }
    return () => { off = true }
  }, [pcPlayerNames])

  // photos des joueurs suivis qui n'ont pas (encore) de bobblehead : servent de fond à leur boîte
  const [photos, setPhotos] = useState<Record<string, string | null>>({})
  const noFigNames = pcs.filter(p => p.type === 'player' && !figs[p.name]).map(p => p.name).join('|')
  useEffect(() => {
    const names = noFigNames ? noFigNames.split('|').filter(n => !(n in photos)).slice(0, 48) : []
    if (!names.length) return
    let off = false
    fetch('/api/player-photos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ names, sport: 'nba' }) })
      .then(r => (r.ok ? r.json() : { photos: {} }))
      .then(d => { if (!off && d?.photos) setPhotos(cur => ({ ...cur, ...Object.fromEntries(names.map(n => [n, d.photos[n] ?? null])) })) })
      .catch(() => { /* photo de la carte en secours */ })
    return () => { off = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noFigNames])

  const fetchPlayerStats = useCallback(async (pc: PCEntry) => {
    setPStats(prev => new Map(prev).set(pc.id, { total: 0, owned: 0, loading: true }))
    try {
      // Fallback: extraire depuis pc.name si firstName/lastName absent (ancien PC sans ces champs)
      const parts = pc.name.trim().split(' ')
      const firstName = pc.firstName || parts[0] || ''
      const lastName  = pc.lastName  || parts[parts.length - 1] || ''
      const res = await fetch(
        `/api/player-checklist?firstName=${encodeURIComponent(firstName)}&lastName=${encodeURIComponent(lastName)}`
      )
      if (!res.ok) throw new Error()
      const { entries } = await res.json() as { entries: { id: number }[] }
      const total = entries.length
      let owned = 0
      if (total > 0) {
        const ids = entries.map(e => e.id)
        for (let i = 0; i < ids.length; i += 500) {
          const { data } = await supabase.from('user_set_completion')
            .select('id').eq('user_id', userId).in('entry_id', ids.slice(i, i + 500))
          owned += data?.length ?? 0
        }
      }
      setPStats(prev => new Map(prev).set(pc.id, { total, owned, loading: false }))
    } catch {
      setPStats(prev => new Map(prev).set(pc.id, { total: 0, owned: 0, loading: false }))
    }
  }, [userId])

  useEffect(() => {
    for (const pc of pcs) {
      if (pc.type === 'player' && !pStats.has(pc.id)) fetchPlayerStats(pc)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pcs])

  const playerNames     = useMemo(() => [...new Set(cards.map(c => c.n?.trim()).filter(Boolean))].sort(), [cards])
  const teamNames       = useMemo(() => [...new Set(cards.map(c => c.t?.trim()).filter(Boolean))].sort(), [cards])
  const collectionNames = useMemo(() => [...new Set(cards.map(c => c.s?.trim()).filter(Boolean))].sort(), [cards])

  // joueurs : ceux de ma galerie d'abord, puis TOUS les joueurs du site (ceux qui ont une page joueur), cherchés au fil de la frappe
  const [remoteNames, setRemoteNames] = useState<string[]>([])
  useEffect(() => {
    const q = addSearch.trim()
    if (addType !== 'player' || q.length < 2) { setRemoteNames([]); return }
    let off = false
    const timer = setTimeout(() => {
      fetch(`/api/search-suggest?q=${encodeURIComponent(q)}&max=15`).then(r => (r.ok ? r.json() : { players: [] })).then(d => { if (!off) setRemoteNames(Array.isArray(d?.players) ? d.players : []) }).catch(() => {})
    }, 220)
    return () => { off = true; clearTimeout(timer) }
  }, [addSearch, addType])

  const sourceNames = addType === 'player' ? playerNames : addType === 'team' ? teamNames : collectionNames
  const suggestions = useMemo(() => {
    const q = addSearch.toLowerCase()
    const local = !addSearch ? sourceNames.slice(0, 14) : sourceNames.filter(n => n.toLowerCase().includes(q))
    if (addType !== 'player') return local.slice(0, 14)
    const seen = new Set(local.map(n => n.toLowerCase()))
    return [...local, ...remoteNames.filter(n => !seen.has(n.toLowerCase()))].slice(0, 16)
  }, [sourceNames, addSearch, addType, remoteNames])

  function getPool(pc: PCEntry) {
    const name = pc.name.toLowerCase()
    if (pc.type === 'player') return cards.filter(c => c.n?.trim().toLowerCase() === name)
    if (pc.type === 'collection') return cards.filter(c => c.s?.trim().toLowerCase() === name)
    // Équipe : cartes directement taguées avec cette équipe + cartes SANS champ équipe
    // pour des joueurs connus de cette équipe (couvre les vieux sets sans team renseigné).
    // Ne jamais inclure une carte taguée avec une AUTRE équipe même si le joueur est connu.
    const directMatch = (c: Card) => c.t?.trim().toLowerCase() === name
    const teamPlayers = new Set(cards.filter(directMatch).map(c => c.n?.trim().toLowerCase()).filter(Boolean))
    return cards.filter(c => directMatch(c) || (!c.t?.trim() && c.n && teamPlayers.has(c.n.trim().toLowerCase())))
  }

  function getTeamCollStats(pc: PCEntry) {
    const pool = getPool(pc)
    const sets = new Set(pool.map(c => c.s)).size
    const years = [...new Set(pool.map(c => c.y).filter(Boolean))].map(Number).filter(n => !isNaN(n))
    const yearStr = years.length === 0 ? '' : years.length === 1 ? `${years[0]}` : `${Math.min(...years)}–${Math.max(...years)}`
    return { count: pool.length, sets, yearStr, pool }
  }

  function addPC(name: string) {
    const trimmed = name.trim(); if (!trimmed) return
    if (pcs.some(p => p.type === addType && p.name.toLowerCase() === trimmed.toLowerCase())) {
      setShowAdd(false); setAddSearch(''); return
    }
    const parts = trimmed.split(' ')
    const entry: PCEntry = {
      id: `${addType}_${trimmed.replace(/\s+/g, '_')}_${Date.now()}`,
      type: addType, name: trimmed,
      firstName: addType === 'player' ? parts[0] : undefined,
      lastName:  addType === 'player' ? parts[parts.length - 1] : undefined,
      addedAt: Date.now(),
    }
    const next = [...pcs, entry]
    savePCs(next)
    if (addType === 'player') fetchPlayerStats(entry)
    setShowAdd(false); setAddSearch('')
  }

  function removePC(id: string) {
    if (selected?.id === id) setSelected(null)
    savePCs(pcs.filter(p => p.id !== id))
    setPStats(prev => { const n = new Map(prev); n.delete(id); return n })
  }

  function handleDragStart(idx: number) { setDragIdx(idx) }
  function handleDragOver(e: React.DragEvent, idx: number) { e.preventDefault(); setDragOverIdx(idx) }
  function handleDrop(targetIdx: number) {
    if (dragIdx === null || dragIdx === targetIdx) { setDragIdx(null); setDragOverIdx(null); return }
    const next = [...pcs]
    const [moved] = next.splice(dragIdx, 1)
    next.splice(targetIdx, 0, moved)
    savePCs(next)
    setDragIdx(null); setDragOverIdx(null)
  }
  function handleDragEnd() { setDragIdx(null); setDragOverIdx(null) }

  // ── Detail view ─────────────────────────────────────────────────────────────
  if (selected) {
    const { pool, count } = getTeamCollStats(selected)
    return (
      <div style={{ padding: '12px 0' }}>
        <button onClick={() => setSelected(null)} style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '7px 14px', borderRadius: 8, background: bg2,
          border: `1.5px solid ${border}`, color: muted,
          fontSize: 13, fontWeight: 700, cursor: 'pointer', marginBottom: 16,
        }}>{T('retourAuxPcs')}</button>

        <div>
          <div style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: 18, fontWeight: 900, color: text, margin: '0 0 2px' }}>{selected.name}</h2>
            <p style={{ fontSize: 12, color: muted, margin: 0 }}>{count} carte{count > 1 ? 's' : ''} dans ta collection</p>
          </div>
          {pool.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 32, background: bg2, borderRadius: 12, border: `1.5px solid ${border}`, color: muted, fontSize: 14 }}>
              {T('aucuneCarteDansTa')}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 600, overflowY: 'auto' }}>
              {pool.map((card, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 12px', background: bg, borderRadius: 8, border: `1px solid ${border}` }}>
                  {card.f && <img src={card.f} alt="" style={{ width: 28, height: 40, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }} />}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{card.n}</div>
                    <div style={{ fontSize: 11, color: muted }}>{card.y && `${card.y} `}{card.s}{card.v ? ` · ${card.v}` : ''}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 3, flexShrink: 0 }}>
                    <CardTagBadges rc={card.rc} auto={card.auto} patch={card.patch} size="xs" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  // ── Grid view ────────────────────────────────────────────────────────────────
  const frTeam = frOpen ? findFranchiseTeam(frOpen.name) : null
  const frList = frTeam ? franchise[teamSlug(frTeam.name)] : undefined
  return (
    <div style={{ padding: '16px 0' }}>
      {frOpen && frTeam && frList && (
        <div onClick={() => setFrOpen(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 3000, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '4vh 12px', overflowY: 'auto', overscrollBehavior: 'contain' }}>
          <div onClick={e => e.stopPropagation()} style={{ position: 'relative', width: '100%', maxWidth: 980, background: dark ? '#10162b' : '#ffffff', border: `3px solid ${dark ? '#ffffff55' : '#111'}`, padding: '22px 20px 26px' }}>
            <button onClick={() => setFrOpen(null)} aria-label={T('fermer')} style={{ position: 'absolute', top: 8, right: 10, zIndex: 2, background: 'none', border: 'none', fontSize: 26, cursor: 'pointer', color: muted, lineHeight: 1 }}>×</button>
            <FranchiseChecklist team={frTeam.name} players={frList} color={frTeam.color} ownedNames={ownedNames} ownedFlags={ownedFlags} sport={frTeam.sport}
              overrides={frOpen.manualChecks || {}}
              onToggle={isOwner ? (key, value) => {
                const cur = { ...(frOpen.manualChecks || {}) }
                if (value === undefined) delete cur[key]
                else cur[key] = value
                const updated = { ...frOpen, manualChecks: cur }
                savePCs(pcs.map(p => (p.id === frOpen.id ? updated : p)))
                setFrOpen(updated)
              } : undefined}
              autoOverrides={frOpen.manualAutos || {}}
              onToggleAuto={isOwner ? (key, value) => {
                const cur = { ...(frOpen.manualAutos || {}) }
                if (value === undefined) delete cur[key]
                else cur[key] = value
                const updated = { ...frOpen, manualAutos: cur }
                savePCs(pcs.map(p => (p.id === frOpen.id ? updated : p)))
                setFrOpen(updated)
              } : undefined} />
          </div>
        </div>
      )}
      {playerPopupOpen && (
        <div onClick={() => setPlayerPopupOpen(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 3000, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '4vh 12px', overflowY: 'auto', overscrollBehavior: 'contain' }}>
          <div onClick={e => e.stopPropagation()} style={{ position: 'relative', width: '100%', maxWidth: 980, background: dark ? '#10162b' : '#ffffff', border: `3px solid ${dark ? '#ffffff55' : '#111'}`, padding: '22px 20px 26px' }}>
            <button onClick={() => setPlayerPopupOpen(null)} aria-label={T('fermer')} style={{ position: 'absolute', top: 8, right: 10, zIndex: 2, background: 'none', border: 'none', fontSize: 26, cursor: 'pointer', color: muted, lineHeight: 1 }}>×</button>
            <PlayerCardPopup playerName={playerPopupOpen.name} userId={userId} color={TYPE_COLOR.player} />
          </div>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 className="on-deco" style={{ fontSize: 18, fontWeight: 900, color: text, margin: '0 0 2px' }}>PCs</h2>
          <p className="on-deco-2" style={{ fontSize: 12, color: muted, margin: 0 }}>
            {pcs.length === 0
              ? (isOwner ? T('ajouteCeQueTu') : T('aucunPcPartage'))
              : `${pcs.length} PC${pcs.length > 1 ? 's' : ''} suivi${pcs.length > 1 ? 's' : ''}`}
          </p>
        </div>
        {isOwner && (
          <button onClick={() => { setShowAdd(!showAdd); setAddSearch('') }} style={{
            padding: '9px 16px', background: showAdd ? bg2 : accent,
            color: showAdd ? muted : 'white', border: `1.5px solid ${showAdd ? border : accent}`,
            borderRadius: 10, cursor: 'pointer', fontWeight: 800, fontSize: 13,
          }}>{showAdd ? T('annuler') : T('ajouter')}</button>
        )}
      </div>

      {showAdd && isOwner && (
        <div style={{ marginBottom: 20, background: bg2, borderRadius: 12, padding: '14px 16px', border: `1.5px solid ${border}`, position: 'relative' }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            {(['player', 'team', 'collection'] as PCType[]).map(t => (
              <button key={t} onClick={() => { setAddType(t); setAddSearch('') }} style={{
                padding: '5px 14px', borderRadius: 20, fontWeight: 800, fontSize: 12, cursor: 'pointer',
                background: addType === t ? TYPE_COLOR[t] : bg,
                color: addType === t ? 'white' : muted,
                border: `1.5px solid ${addType === t ? TYPE_COLOR[t] : border}`,
              }}>{T(TYPE_KEY[t])}</button>
            ))}
          </div>
          <input
            autoFocus value={addSearch}
            onChange={e => { setAddSearch(e.target.value); setShowSug(true) }}
            onFocus={() => setShowSug(true)}
            onBlur={() => { blurTimer.current = setTimeout(() => setShowSug(false), 150) }}
            onKeyDown={e => {
              if (e.key === 'Enter' && addSearch.trim()) addPC(addSearch)
              if (e.key === 'Escape') { setShowAdd(false); setAddSearch('') }
            }}
            placeholder={addType === 'player' ? 'Ex: Joel Embiid, Luka Doncic…' : addType === 'team' ? 'Ex: Philadelphia 76ers…' : 'Ex: Prizm 2023-24…'}
            style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: `2px solid ${accent}`, fontSize: 14, fontWeight: 600, background: bg, color: text, outline: 'none', boxSizing: 'border-box' }}
          />
          {showSug && !cardsLoaded && cards.length === 0 && !addSearch.trim() && (
            <div style={{ position: 'absolute', top: 'calc(100% - 6px)', left: 16, right: 16, background: bg, border: `1.5px solid ${border}`, borderRadius: 10, boxShadow: '0 8px 28px rgba(0,0,0,0.14)', zIndex: 60, padding: '12px 14px', fontSize: 13, color: muted, fontStyle: 'italic' }}>
              {T('chargementDeLaGalerie')}
            </div>
          )}
          {showSug && (cardsLoaded || addSearch.trim()) && (suggestions.length > 0 || addSearch.trim()) && (
            <div style={{ position: 'absolute', top: 'calc(100% - 6px)', left: 16, right: 16, background: bg, border: `1.5px solid ${border}`, borderRadius: 10, boxShadow: '0 8px 28px rgba(0,0,0,0.14)', zIndex: 60, maxHeight: 260, overflowY: 'auto' }}>
              {suggestions.map(name => (
                <button key={name}
                  onMouseDown={e => { e.preventDefault(); if (blurTimer.current) clearTimeout(blurTimer.current) }}
                  onClick={() => addPC(name)}
                  style={{ display: 'block', width: '100%', padding: '10px 14px', textAlign: 'left', background: 'none', border: 'none', borderBottom: `1px solid ${border}`, cursor: 'pointer', fontSize: 13, fontWeight: 700, color: text }}
                >{name}</button>
              ))}
              {addSearch.trim() && !sourceNames.some(n => n.toLowerCase() === addSearch.toLowerCase()) && !remoteNames.some(n => n.toLowerCase() === addSearch.trim().toLowerCase()) && (
                <button
                  onMouseDown={e => { e.preventDefault(); if (blurTimer.current) clearTimeout(blurTimer.current) }}
                  onClick={() => addPC(addSearch.trim())}
                  style={{ display: 'block', width: '100%', padding: '10px 14px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: accent }}
                >Ajouter « {addSearch.trim()} »</button>
              )}
            </div>
          )}
        </div>
      )}

      {pcs.length === 0 && !showAdd && isOwner && (
        <div style={{ textAlign: 'center', padding: '52px 24px', background: bg2, borderRadius: 16, border: `2px dashed ${border}` }}>
          <div style={{ fontSize: 42, marginBottom: 12 }}>⭐</div>
          <div style={{ fontSize: 15, fontWeight: 800, color: text, marginBottom: 6 }}>{T('aucunPcSuivi')}</div>
          <div style={{ fontSize: 13, color: muted, marginBottom: 20 }}>{T('joueurEquipeOuCollection')}</div>
          <button onClick={() => setShowAdd(true)} style={{ padding: '10px 22px', background: accent, color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 800, fontSize: 13 }}>{T('ajouter')}</button>
        </div>
      )}

      {pcs.length === 0 && !isOwner && (
        <div style={{ textAlign: 'center', padding: '40px 24px', color: muted, fontSize: 14 }}>
          {T('aucunPcPartagePour')}
        </div>
      )}

      {pcs.length > 0 && (
        <div>
          {isOwner && pcs.length > 1 && (
            <p style={{ fontSize: 11, color: muted, marginBottom: 10, marginTop: -8 }}>{T('glisserPourReordonner')}</p>
          )}
          <div className="pc-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 224px)', gap: 16 }}>
            {pcs.map((pc, idx) => {
              const pool = getPool(pc)
              const bestCard = getBestCard(pool)
              const photo = bestCard?.f
              const initials = pc.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
              const badgeColor = TYPE_COLOR[pc.type]
              const s = pStats.get(pc.id)
              const { count, sets, yearStr } = getTeamCollStats(pc)
              const boxy = pc.type === 'player' && !!figs[pc.name]
              const isPlayer = pc.type === 'player'
              const isDragging = dragIdx === idx
              const isOver = dragOverIdx === idx && dragIdx !== idx

              let statLine = ''; let sub = ''; let pct = 0; let done = false
              if (pc.type === 'player') {
                if (s?.loading) { statLine = '…'; sub = 'Calcul en cours' }
                else if (s && s.total > 0) {
                  pct = (count / s.total) * 100; done = count >= s.total
                  statLine = `${count} / ${s.total}`
                  sub = T('complete', { v0: Math.round(pct) })
                } else if (s) { statLine = '—'; sub = 'Non répertorié' }
              } else if (pc.type === 'team') {
                statLine = String(count); sub = `${sets} set${sets > 1 ? 's' : ''}`
              } else {
                statLine = String(count); sub = yearStr || 'Collection'
              }

              const fTeam = pc.type === 'team' ? findFranchiseTeam(pc.name) : null
              if (isPlayer || fTeam) {
                const fig = boxy ? figs[pc.name] : undefined
                const words = pc.name.trim().split(/\s+/)
                const first = isPlayer ? (pc.firstName || words[0] || '') : words.slice(0, -1).join(' ')
                const last = isPlayer ? (pc.lastName || words.slice(1).join(' ') || words[0]) : words[words.length - 1]
                const oldAb = pc.kit && pc.kit.includes('-') ? pc.kit.split('-')[0] : null   // ancienne équipe choisie (Bobcats, SuperSonics) : la boîte prend ses couleurs
                const isMlb = !!fig?.sport   // joueur de baseball ou de football américain : couleurs et logo de son équipe
                const mlbTeam = isMlb ? SPORTS_TEAMS.find(t => t.id === `${fig!.sport}:${oldAb || fig!.body.team}`) : null
                const pal = isPlayer
                  ? (isMlb ? { primary: mlbTeam?.color || '#1b3a8a', secondary: '#ffffff' } : (Object.values(TEAM_COLORS).find(t => t.abbr === (oldAb || fig?.body.team)) ?? { primary: '#1b3a8a', secondary: '#ffffff' }))
                  : (teamPalette(fTeam!.name) ?? { primary: fTeam!.color || '#003da6', secondary: '#ffffff' })
                const list = fTeam ? franchise[teamSlug(fTeam.name)] : undefined
                // logo de l'équipe de la tenue affichée (rond blanc en bas à gauche de la boîte)
                const badgeAb = isPlayer && fig ? (oldAb || fig.body.team) : ''
                const badgeTeam = badgeAb ? SPORTS_TEAMS.find(t => t.id === `${isMlb ? fig!.sport : 'nba'}:${badgeAb}`) : null
                const badge = badgeTeam ? teamLogoUrl(badgeTeam, true) : isMlb ? undefined : badgeAb === 'SEA' ? '/team-logos/hist-seattle-supersonics.svg' : badgeAb === 'BOB' ? '/team-logos/hist-charlotte-bobcats.png' : undefined
                const have = list ? list.filter(x => { const k = normalizeName(x[0]); return pc.manualChecks && k in pc.manualChecks ? pc.manualChecks[k] : ownedKeys.has(k) }).length : 0
                return (
                  <div key={pc.id} draggable={isOwner} onDragStart={() => handleDragStart(idx)} onDragOver={e => handleDragOver(e, idx)} onDrop={() => handleDrop(idx)} onDragEnd={handleDragEnd}
                    style={{ opacity: isDragging ? 0.4 : 1, transform: isOver ? 'scale(1.02)' : 'none', transition: 'transform .15s, opacity .15s', cursor: isOwner ? 'grab' : 'pointer', outline: isOver ? `3px solid ${accent}` : 'none' }}>
                    <FunkoBox
                      kind={isPlayer ? 'player' : 'team'} first={first} last={last} bg={pal.primary} accent={pal.secondary}
                      fig={fig} kit={pc.kit} pct={isPlayer ? pct : 0} photo={isPlayer && !boxy ? (photos[pc.name] || photo) : undefined}
                      logo={fTeam ? teamLogoUrl(fTeam, true) : undefined}
                      badge={badge}
                      top={isPlayer
                        ? (s?.loading ? <b>…</b> : s && s.total > 0 ? <><b>{count}</b><i /><b>{s.total}</b></> : <b>—</b>)
                        : <><b>{count}</b><small>{T('cartes')}</small></>}
                      statsTitle={isPlayer ? T('checklistCompleteDuJoueur') : `${sets} set${sets > 1 ? 's' : ''}`}
                      onStats={() => { if (isPlayer) { if (s && s.total > 0) setPlayerPopupOpen(pc) } else setSelected(pc) }}
                      side={!isPlayer && list ? <><b>{have}</b><i /><b>{list.length}</b></> : undefined}
                      sidePct={list && list.length ? (have / list.length) * 100 : 0}
                      sideTitle={T('tousLesJoueursDe')}
                      onSide={() => setFrOpen(pc)}
                      onOpen={!isPlayer ? () => setSelected(pc) : undefined}
                      isOwner={isOwner}
                      onKit={k => savePCs(pcs.map(x => x.id === pc.id ? { ...x, kit: k } : x))}
                      onRemove={() => removePC(pc.id)}
                    />
                  </div>
                )
              }

              return (
                <div
                  key={pc.id}
                  draggable={isOwner}
                  onDragStart={() => handleDragStart(idx)}
                  onDragOver={e => handleDragOver(e, idx)}
                  onDrop={() => handleDrop(idx)}
                  onDragEnd={handleDragEnd}
                  style={{
                    background: bg, border: `1.5px solid ${isOver ? accent : border}`,
                    borderRadius: 14, overflow: 'hidden', display: 'flex', flexDirection: 'column',
                    position: 'relative', cursor: isOwner ? 'grab' : 'default',
                    opacity: isDragging ? 0.4 : 1,
                    transform: isOver ? 'scale(1.02)' : 'none',
                    transition: 'transform 0.15s, opacity 0.15s, border-color 0.15s',
                    boxShadow: dark ? 'none' : '0 2px 10px rgba(0,0,0,0.07)',
                  }}
                >
                  {isOwner && (
                    <button onClick={() => removePC(pc.id)} title={T('retirer')} style={{
                      position: 'absolute', top: 8, right: 8, zIndex: 2,
                      width: 24, height: 24, borderRadius: '50%',
                      background: 'rgba(0,0,0,0.5)', border: 'none', cursor: 'pointer',
                      color: 'white', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0,
                    }}>×</button>
                  )}
                  <div style={{ height: 120, background: bg2, overflow: 'hidden', position: 'relative', flexShrink: 0 }}>
                    {photo ? (
                      <img src={photo} alt={pc.name} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: `${badgeColor}18` }}>
                        <span style={{ fontSize: 40, fontWeight: 900, color: badgeColor, opacity: 0.5 }}>{initials}</span>
                      </div>
                    )}
                    <span style={{
                      position: 'absolute', bottom: 6, left: 8, background: badgeColor, color: 'white',
                      fontSize: 9, fontWeight: 800, padding: '2px 7px', borderRadius: 10, textTransform: 'uppercase', letterSpacing: '0.04em',
                    }}>{T(TYPE_KEY[pc.type])}</span>
                  </div>
                  <div style={{ padding: '10px 12px 12px', display: 'flex', flexDirection: 'column', gap: 7, flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {pc.name}
                    </div>
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 900, color: text, lineHeight: 1 }}>{statLine}</div>
                      <div style={{ fontSize: 11, color: muted, marginTop: 2 }}>{sub}</div>
                    </div>
                    {pc.type === 'player' && s && !s.loading && s.total > 0 && (
                      <div style={{ height: 4, background: border, borderRadius: 2, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: done ? '#27ae60' : accent, borderRadius: 2, transition: 'width 0.6s' }} />
                      </div>
                    )}
                    {pc.type === 'player' && s?.loading && (
                      <div style={{ height: 4, background: border, borderRadius: 2, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: '35%', background: `${accent}44`, borderRadius: 2 }} />
                      </div>
                    )}
                    {pc.type === 'team' && (() => {
                      const team = findFranchiseTeam(pc.name)
                      const list = team ? franchise[teamSlug(team.name)] : undefined
                      if (!team || !list) return null
                      // meme calcul que la liste de la franchise : cases cochees / decochees a la main par-dessus la detection automatique
                      const have = list.filter(p => { const k = normalizeName(p[0]); return pc.manualChecks && k in pc.manualChecks ? pc.manualChecks[k] : ownedKeys.has(k) }).length
                      return (
                        <button onClick={e => { e.stopPropagation(); setFrOpen(pc) }} title={T('tousLesJoueursDe')} style={{
                          alignSelf: 'flex-start', padding: '2px 8px', background: `${TYPE_COLOR.team}1f`, color: TYPE_COLOR.team,
                          border: `1px solid ${TYPE_COLOR.team}66`, borderRadius: 10, cursor: 'pointer', fontWeight: 800, fontSize: 11,
                        }}>🏛 {have} / {list.length} joueurs ›</button>
                      )
                    })()}
                    {pc.type === 'player' && s && !s.loading && s.total > 0 && (
                      <button onClick={e => { e.stopPropagation(); setPlayerPopupOpen(pc) }} title={T('checklistCompleteDuJoueur')} style={{
                        alignSelf: 'flex-start', padding: '2px 8px', background: `${TYPE_COLOR.player}1f`, color: TYPE_COLOR.player,
                        border: `1px solid ${TYPE_COLOR.player}66`, borderRadius: 10, cursor: 'pointer', fontWeight: 800, fontSize: 11,
                      }}>{T('cartes2', { v0: count, v1: s.total })}</button>
                    )}
                    {pc.type !== 'player' && (
                      <button onClick={() => setSelected(pc)} style={{
                        width: '100%', padding: '7px 0', background: 'transparent',
                        color: accent, border: `1.5px solid ${accent}`, borderRadius: 8,
                        cursor: 'pointer', fontWeight: 800, fontSize: 12, marginTop: 'auto',
                      }}
                        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = `${accent}18` }}
                        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
                      >Voir →</button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
