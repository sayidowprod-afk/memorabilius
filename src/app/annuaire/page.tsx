'use client'
import { useEffect, useState, useRef, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { withTimeout } from '@/lib/withTimeout'
import { useLang } from '@/lib/LangContext'
import FirstMemberBadge from '@/components/FirstMemberBadge'
import { useTheme } from '@/lib/ThemeContext'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { SPORTS_TEAMS, getTeamById } from '@/lib/sportsTeams'
import ClearableInput from '@/components/ClearableInput'
import ScrollToTopButton from '@/components/ScrollToTopButton'
import TeamBadge from '@/components/TeamBadge'
import DensityToggle from '@/components/DensityToggle'
import { saveScroll, readScroll, arrivedByBack, scrollToWhenReady } from '@/lib/scrollMemory'
import { currentLocale } from '@/lib/uiLocale'

interface Stats { total: number; rc: number; auto: number; num: number; patch: number }
const FIRST_LABEL = { fr: 'Premier membre de Memorabilius', en: 'First Memorabilius member', de: 'Erstes Memorabilius-Mitglied', es: 'Primer miembro de Memorabilius', it: 'Primo membro di Memorabilius' }
interface Collector { id: string; display_name: string; avatar_url: string; lien_csv: string; stats?: Stats; favorite_teams?: string[]; is_donor?: boolean; titre_special?: string | null }

export default function Annuaire() {
  return (
    <Suspense fallback={<p style={{ textAlign: 'center', padding: 60, color: '#bbb' }}>Chargement...</p>}>
      <AnnuaireContent />
    </Suspense>
  )
}

function AnnuaireContent() {
  const { t, lang } = useLang()
  const { dark } = useTheme()
  const router = useRouter()
  const searchParams = useSearchParams()
  const teamIdFromUrl = searchParams.get('team_id') || ''

  const [collectors, setCollectors] = useState<Collector[]>([])
  // Membres de la team filtrée (null = pas de filtre actif) -- distinct de
  // `collectors` (toujours la liste complète) pour ne jamais la muter, sinon
  // retirer le filtre ne pouvait plus jamais restaurer la liste complete
  // (cf. bug : applyTeamFilter faisait auparavant collectors.filter(...) sur
  // lui-meme, retirer le filtre ne remettait rien).
  const [teamMemberIds, setTeamMemberIds] = useState<Set<string> | null>(null)
  const [loading, setLoading] = useState(true)
  // Garde la place dans la liste au retour arrière (ouvrir une galerie puis revenir)
  const backRef = useRef<boolean | null>(null)
  if (backRef.current === null && typeof window !== 'undefined') backRef.current = arrivedByBack()
  useEffect(() => {
    let timer: number | undefined
    const onScroll = () => { window.clearTimeout(timer); timer = window.setTimeout(() => saveScroll('annuaire'), 150) }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); window.clearTimeout(timer) }
  }, [])
  const restoredRef = useRef(false)
  useEffect(() => {
    if (loading || restoredRef.current) return
    restoredRef.current = true
    const saved = readScroll('annuaire')
    if (backRef.current && saved && saved.y > 200 && Date.now() - saved.at < 30 * 60 * 1000) scrollToWhenReady(saved.y)
  }, [loading])
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 600px)')
    setIsMobile(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])
  const [sortKey, setSortKey] = useState<'display_name' | 'total' | 'rc' | 'auto' | 'num' | 'patch'>('total')
  const [sortAsc, setSortAsc] = useState(false)
  const [teamFilter, setTeamFilter] = useState<string>(teamIdFromUrl)
  const [teams, setTeams] = useState<any[]>([])
  const [teamName, setTeamName] = useState<string>('')
  const [search, setSearch] = useState('')
  const [nbaFilter, setNbaFilter] = useState('')

  // Aperçu au survol (desktop uniquement, voir @media hover:hover plus bas) --
  // cache par collectionneur pour ne jamais refetcher au survol repété, et un
  // court delai avant de lancer la requete pour ignorer un simple passage
  // rapide de la souris.
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const hoverCardsCache = useRef<Map<string, string[]>>(new Map())
  const [hoverCards, setHoverCards] = useState<string[] | null>(null)
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hoverCloseRef = useRef<ReturnType<typeof setTimeout> | null>(null)   // fermeture retardée : laisse le temps d’aller sur la carte
  // true juste avant qu'on ecrive nous-memes l'URL (recherche/filtres) -- voir
  // l'effet de resynchronisation plus bas, qui s'en sert pour ignorer l'echo.
  const selfNavRef = useRef(false)

  const scheduleHoverPreview = (id: string, x: number, y: number) => {
    if (hoverCloseRef.current) { clearTimeout(hoverCloseRef.current); hoverCloseRef.current = null }
    if (hoverId === id) return   // la carte déjà ouverte reste là où elle est : elle ne suit plus la souris, on peut donc l’atteindre
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    hoverTimerRef.current = setTimeout(async () => {
      setHoverPos({ x, y })
      setHoverId(id)
      const cached = hoverCardsCache.current.get(id)
      if (cached) { setHoverCards(cached); return }
      setHoverCards(null)
      const { data } = await supabase.from('cartes_manuelles')
        .select('image_recto').eq('user_id', id)
        .order('created_at', { ascending: false }).limit(4)
      const imgs = (data || []).map(d => d.image_recto).filter(Boolean) as string[]
      hoverCardsCache.current.set(id, imgs)
      setHoverCards(imgs)
    }, 300)
  }
  const cancelHoverPreview = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    if (hoverCloseRef.current) clearTimeout(hoverCloseRef.current)
    hoverCloseRef.current = setTimeout(() => setHoverId(null), 220)
  }
  const keepHoverPreview = () => { if (hoverCloseRef.current) { clearTimeout(hoverCloseRef.current); hoverCloseRef.current = null } }

  // Resynchronise l'état des filtres avec l'URL à chaque changement (y compris
  // navigation arrière/avant), pour ne pas perdre la recherche/team en revenant
  // de la page d'un collectionneur. MAIS : updateUrlParams() ci-dessous écrit
  // aussi l'URL depuis `search` (debounced) -- sans garde, taper vite créait un
  // aller-retour qui perdait des lettres (la 2e lettre tapée arrivait pendant
  // que l'echo de l'URL, encore sur la 1ere lettre, re-ecrasait `search`).
  // selfNavRef distingue "on vient d'ecrire nous-memes l'URL" (ignorer l'echo)
  // de "l'URL a change de l'exterieur" (vrai retour arriere -> resynchroniser).
  useEffect(() => {
    if (selfNavRef.current) { selfNavRef.current = false; return }
    setTeamFilter(searchParams.get('team_id') || '')
    setSearch(searchParams.get('q') || '')
    setNbaFilter(searchParams.get('nba') || '')
  }, [searchParams])

  useEffect(() => {
    if (!teamFilter) { setTeamName(''); return }
    const t = teams.find(t => String(t.id) === teamFilter)
    if (t) setTeamName(t.name)
  }, [teamFilter, teams])

  useEffect(() => {
    supabase.from('teams').select('id, name').then(({ data }) => {
      setTeams(data || [])
      if (teamIdFromUrl && data) {
        const t = data.find((t: any) => String(t.id) === teamIdFromUrl)
        if (t) setTeamName(t.name)
      }
    })
    loadData()
  }, [])

  // Appliquer le filtre team quand il change (pas besoin de dependre de
  // `collectors`, qui reste toujours la liste complete -- voir plus bas).
  useEffect(() => {
    applyTeamFilter(teamFilter)
  }, [teamFilter])

  const loadData = async () => {
    // try/finally : un rejet (reseau, RLS...) ne doit jamais laisser la page
    // bloquee sur son etat "loading" pour toujours -- voir HangWatchdog.tsx
    // pour le contexte general de ce type de bug (page/section restee
    // chargee indefiniment sans aucune erreur visible en console).
    try {
      const { data: profiles } = await withTimeout(
        supabase
          .from('profiles')
          .select('id, display_name, avatar_url, lien_csv, stats_total, stats_rc, stats_auto, stats_num, stats_patch, stats_updated_at, favorite_teams, is_donor, titre_special')
          .not('display_name', 'is', null)
          .neq('display_name', '')
          .eq('is_demo', false)
          .order('stats_total', { ascending: false, nullsFirst: false })
          .limit(2000),
        8000, { data: null } as any
      )

      if (!profiles) return

      // Utiliser les stats en cache directement
      setCollectors(profiles.map((p: any) => ({
        ...p,
        favorite_teams: Array.isArray(p.favorite_teams) ? p.favorite_teams : [],
        stats: {
          total: p.stats_total || 0,
          rc: p.stats_rc || 0,
          auto: p.stats_auto || 0,
          num: p.stats_num || 0,
          patch: p.stats_patch || 0,
        }
      })))
      // Les stats affichees sont en cache (profiles.stats_total etc.) -- tenues a jour
      // par le cron nightly /api/recalcul-stats, qui priorise desormais les profils les
      // plus perimes. Pas de recalcul cote client ici : `recalc-user` exige d'etre
      // authentifie en tant que le profil concerne, donc ca echouait silencieusement
      // pour toute personne autre que soi-meme en parcourant l'annuaire.
    } finally {
      setLoading(false)
    }
  }

  const applyTeamFilter = async (tid: string) => {
    if (!tid) { setTeamMemberIds(null); return }
    const { data: members } = await supabase
      .from('team_members')
      .select('user_id')
      .eq('team_id', parseInt(tid))
    setTeamMemberIds(new Set((members || []).map((m: any) => m.user_id)))
  }

  const updateUrlParams = (patch: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(patch)) {
      if (value) params.set(key, value)
      else params.delete(key)
    }
    selfNavRef.current = true
    router.replace(`?${params.toString()}`, { scroll: false })
  }

  const handleTeamChange = async (tid: string) => {
    setTeamFilter(tid)
    updateUrlParams({ team_id: tid })
  }

  const handleSearchChange = (v: string) => {
    setSearch(v)
  }
  const debouncedSearch = useDebouncedValue(search, 200)
  useEffect(() => { updateUrlParams({ q: debouncedSearch }) }, [debouncedSearch])

  const handleNbaChange = (v: string) => {
    setNbaFilter(v)
    updateUrlParams({ nba: v })
  }

  const clearAllFilters = () => {
    setSearch(''); setTeamFilter(''); setNbaFilter('')
    updateUrlParams({ team_id: '', q: '', nba: '' })
  }

  // Recherche insensible aux accents ("alacarte" doit trouver "àlacarte") --
  // decompose les caracteres accentues (NFD) puis retire les marques
  // diacritiques, meme principe que lib/setMatcher.ts.
  const normSearch = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const normalizedSearch = normSearch(debouncedSearch)
  const sorted = [...collectors].filter(c =>
    (!normalizedSearch || normSearch(c.display_name || '').includes(normalizedSearch)) &&
    (!nbaFilter || (c.favorite_teams || []).includes(nbaFilter)) &&
    (!teamMemberIds || teamMemberIds.has(c.id))
  ).sort((a, b) => {
    if (sortKey === 'display_name') return sortAsc ? (a.display_name || '').localeCompare(b.display_name || '') : (b.display_name || '').localeCompare(a.display_name || '')
    const av = (a.stats?.[sortKey] || 0) as number
    const bv = (b.stats?.[sortKey] || 0) as number
    return sortAsc ? av - bv : bv - av
  })

  // Rendu progressif : avec jusqu'à 2000 profils, monter toutes les lignes en
  // DOM d'un coup ralentit le scroll/tri (surtout mobile). Le tri/filtre
  // reste sur `sorted` (liste complète, sinon le tri global casserait), seul
  // le NOMBRE DE LIGNES AFFICHÉES est plafonné puis étendu au scroll.
  const RENDER_STEP = 100
  const [renderLimit, setRenderLimit] = useState(RENDER_STEP)
  useEffect(() => { setRenderLimit(RENDER_STEP) }, [debouncedSearch, nbaFilter, teamFilter, sortKey, sortAsc])
  const visible = sorted.slice(0, renderLimit)
  const sentinelEl = useRef<HTMLTableRowElement | null>(null)
  useEffect(() => {
    const node = sentinelEl.current
    if (!node) return
    const obs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) setRenderLimit(n => Math.min(n + RENDER_STEP, sorted.length))
    }, { rootMargin: '400px' })
    obs.observe(node)
    return () => obs.disconnect()
  }, [sorted.length])

  const handleSort = (k: typeof sortKey) => {
    if (sortKey === k) setSortAsc(!sortAsc)
    else { setSortKey(k); setSortAsc(false) }
  }

  const th =(k: typeof sortKey, label: string) => (
    <th onClick={() => handleSort(k)} style={{ background: 'transparent', padding: isMobile ? '10px 6px' : '16px 15px', textAlign: isMobile ? 'center' : 'left', fontSize: isMobile ? 10 : 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: dark ? '#fff' : '#06122e', borderBottom: `2px solid ${dark ? '#fff' : '#06122e'}`, cursor: 'pointer', whiteSpace: 'nowrap' }}>
      {label}{sortKey === k ? (sortAsc ? ' ↑' : ' ↓') : ''}
    </th>
  )

  // Sur téléphone les colonnes sont étroites : les grands nombres (« 11 906 ») sont écrits plus petit pour ne pas se chevaucher.
  const mobileSize = (v: number | null) => { const d = v == null ? 1 : String(v).length; return d >= 5 ? 17 : d === 4 ? 19 : 22 }
  const badge = (val: number, bg: string, color: string) => (
    <span className="da-display" style={{ whiteSpace: 'nowrap', fontSize: isMobile ? mobileSize(val) : 40, lineHeight: 1, color: bg === 'total' ? (dark ? '#fff' : '#06122e') : color }}>{val == null ? '—' : val.toLocaleString(currentLocale())}</span>
  )


  return (
    <div style={{ maxWidth: 'var(--page-max, 1200px)', margin: '0 auto', fontFamily: 'Inter, sans-serif' }}>
      <ScrollToTopButton />
      <style>{`
        .sticker-badge-sm {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: default;
          line-height: 1;
          transition: transform 0.15s;
        }
        .sticker-badge-sm:hover { transform: scale(1.2); }
        .sticker-badge-sm::after {
          content: attr(data-label);
          position: absolute;
          bottom: calc(100% + 6px);
          left: 50%;
          transform: translateX(-50%);
          background: rgba(0,0,0,0.82);
          color: white;
          font-size: 11px;
          font-weight: 700;
          padding: 3px 8px;
          border-radius: 6px;
          white-space: nowrap;
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.15s;
          z-index: 20;
          font-family: inherit;
        }
        .sticker-badge-sm:hover::after { opacity: 1; }

        .sticker-holo {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: default;
          line-height: 1;
          transition: transform 0.15s;
          animation: holo-glow 3s linear infinite;
        }
        .sticker-holo:hover { transform: scale(1.2); }
        .sticker-holo::after {
          content: attr(data-label);
          position: absolute;
          bottom: calc(100% + 6px);
          left: 50%;
          transform: translateX(-50%);
          background: rgba(0,0,0,0.82);
          color: white;
          font-size: 11px;
          font-weight: 700;
          padding: 3px 8px;
          border-radius: 6px;
          white-space: nowrap;
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.15s;
          z-index: 20;
          font-family: inherit;
        }
        .sticker-holo:hover::after { opacity: 1; }
        @keyframes holo-glow {
          0%   { text-shadow: 0 0 1px white, 0 0 2px #ff6b6b, 0 0 4px #ff6b6b; }
          16%  { text-shadow: 0 0 1px white, 0 0 2px #ffd93d, 0 0 4px #ffd93d; }
          33%  { text-shadow: 0 0 1px white, 0 0 2px #6bcb77, 0 0 4px #6bcb77; }
          50%  { text-shadow: 0 0 1px white, 0 0 2px #4d96ff, 0 0 4px #4d96ff; }
          66%  { text-shadow: 0 0 1px white, 0 0 2px #c77dff, 0 0 4px #c77dff; }
          83%  { text-shadow: 0 0 1px white, 0 0 2px #ff6b9d, 0 0 4px #ff6b9d; }
          100% { text-shadow: 0 0 1px white, 0 0 2px #ff6b6b, 0 0 4px #ff6b6b; }
        }
        .holo-name {
          background: linear-gradient(90deg,#ff0080,#ff8c00,#ffee00,#00e676,#00b0ff,#e040fb,#ff0080);
          background-size: 300% 100%;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: holo-text 10s linear infinite;
        }
        @keyframes holo-text {
          0%   { background-position: 0% 50%; }
          100% { background-position: 300% 50%; }
        }
        @media (max-width: 600px) {
          .holo-name { animation: none; background-position: 30% 50%; }
        }
        .annuaire-row { transition: background 0.15s; position: relative; }
        .annuaire-donor td:first-child { background: linear-gradient(90deg, rgba(255,213,74,0.16), transparent 90%); box-shadow: inset 6px 0 0 #ffd54a; }
        @media (hover: hover) and (pointer: fine) {
          .annuaire-row:hover td { background-color: rgba(120,140,200,0.10); }
        }
        @media (prefers-reduced-motion: reduce) {
          .annuaire-row { transition: none; }
          .annuaire-row:hover { transform: none; }
        }
      `}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <h1 style={{ fontWeight: 900, fontSize: 32, letterSpacing: '-0.5px', margin: 0 }}>
          {teamName ? `${lang === 'fr' ? 'Team' : 'Team'} : ${teamName}` : t('directory_title')}
        </h1>
        {teamName && (
          <button onClick={() => handleTeamChange('')} style={{ fontSize: 12, color: '#999', background: 'none', border: '1px solid #ddd', borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>
            {t('directory_back_all_teams')}
          </button>
        )}
        <DensityToggle />
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <ClearableInput
          value={search}
          onChange={handleSearchChange}
          placeholder={t('directory_search_placeholder')}
          containerStyle={{ flex: '1 1 200px', minWidth: 180, width: 'auto' }}
        />
        <select value={teamFilter} onChange={e => handleTeamChange(e.target.value)} style={{ flex: '1 1 160px', minWidth: 140 }}>
          <option value="">{t('all_teams')}</option>
          {teams.map(t => <option key={t.id} value={String(t.id)}>{t.name}</option>)}
        </select>
        <select value={nbaFilter} onChange={e => handleNbaChange(e.target.value)} style={{ flex: '1 1 160px', minWidth: 140 }}>
          <option value="">{t('directory_all_nba')}</option>
          {SPORTS_TEAMS.map(t => <option key={t.id} value={t.id}>{t.name} ({t.sport.toUpperCase()})</option>)}
        </select>
        {(search || teamFilter || nbaFilter) && (
          <button
            type="button"
            onClick={clearAllFilters}
            style={{ padding: '8px 14px', background: dark ? '#2a2a2a' : '#fff3e0', color: '#e67e22', border: '1px solid #ffe0b2', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            ✕ {t('gallery_clear_filters')}
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ borderRadius: 12, overflow: 'hidden', background: dark ? '#1e1e1e' : 'white', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
          {Array.from({ length: 10 }).map((_, i) => (
            // tailles réglées en CSS : « isMobile » n'est connu qu'après l'affichage, et les lignes rétrécissaient sous les yeux sur téléphone
            <div key={i} className="annuaire-skel-row" style={{ borderBottom: `1px solid ${dark ? '#2a2a2a' : '#f5f5f5'}`, display: 'flex', alignItems: 'center' }}>
              <div className="annuaire-skel-pulse annuaire-skel-av" style={{ borderRadius: '50%', background: dark ? '#333' : '#eee', flexShrink: 0 }} />
              <div className="annuaire-skel-pulse" style={{ height: 12, borderRadius: 4, background: dark ? '#333' : '#eee', width: `${40 + (i % 4) * 10}%` }} />
            </div>
          ))}
          <style>{`@keyframes annuaireSkelPulse { from{opacity:1} to{opacity:.5} } .annuaire-skel-pulse{ animation: annuaireSkelPulse 1.4s ease infinite alternate }
            .annuaire-skel-row{ padding: 15px; gap: 15px } .annuaire-skel-av{ width: 42px; height: 42px }
            @media (max-width: 600px){ .annuaire-skel-row{ padding: 10px 8px; gap: 8px } .annuaire-skel-av{ width: 28px; height: 28px } }`}</style>
        </div>
      ) : (
        <div style={{ borderRadius: 0, border: `1px solid ${dark ? 'rgba(255,255,255,0.28)' : '#06122e'}`, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', background: 'transparent', tableLayout: 'fixed' }}>
            <colgroup>
              <col style={{ width: isMobile ? '37%' : '40%' }} />
              <col style={{ width: isMobile ? '15%' : '12%' }} />
              <col style={{ width: isMobile ? '13%' : '12%' }} />
              <col style={{ width: isMobile ? '11%' : '12%' }} />
              <col style={{ width: isMobile ? '11%' : '12%' }} />
              <col style={{ width: isMobile ? '13%' : '12%' }} />
            </colgroup>
            <thead><tr>
              {th('display_name', isMobile ? 'Nom' : t('directory_collector'))}
              {th('total', isMobile ? 'Tot.' : t('directory_total'))}
              {th('rc', 'RC')}
              {th('auto', 'Auto')}
              {th('patch', isMobile ? 'Pat.' : 'Patch')}
              {th('num', isMobile ? '#' : '# Num')}
            </tr></thead>
            <tbody>
              {sorted.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#bbb' }}>{t('annuaire_no_collectors')}</td></tr>
              )}
              {visible.map(c => (
                <tr key={c.id} className={c.is_donor ? 'annuaire-row annuaire-donor' : 'annuaire-row'}
                  style={{ cursor: 'pointer' }}
                  onClick={e => { if (!(e.target as HTMLElement).closest('a,button')) router.push(`/galerie/${c.id}`) }} /* toute la ligne ouvre la galerie : cible tactile de la hauteur de la ligne, pas seulement le pseudo de 18 px */
                  onMouseEnter={!isMobile ? e => scheduleHoverPreview(c.id, e.clientX, e.clientY) : undefined}
                  onMouseMove={!isMobile ? e => scheduleHoverPreview(c.id, e.clientX, e.clientY) : undefined}
                  onMouseLeave={!isMobile ? cancelHoverPreview : undefined}>
                  <td style={{ padding: isMobile ? '10px 8px' : 15, borderBottom: `1px solid ${dark ? '#2a2a2a' : '#f5f5f5'}`, overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 15, minWidth: 0 }}>
                      <img src={c.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(c.display_name || 'U')}&background=003DA6&color=fff`} loading="lazy" width={isMobile ? 34 : 48} height={isMobile ? 34 : 48} style={{ width: isMobile ? 34 : 48, height: isMobile ? 34 : 48, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} alt={c.display_name} />
                      <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <Link href={`/galerie/${c.id}`} className={c.is_donor ? 'da-display holo-name' : 'da-display'} style={{ color: c.is_donor ? undefined : (dark ? '#fff' : '#06122e'), fontSize: isMobile ? 18 : 32, lineHeight: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textDecoration: 'none' }}>{c.display_name || 'Collectionneur'}</Link>
                        {(c.favorite_teams || []).slice(0, 3).map((id: string) => (
                          <span key={id} className="sticker-badge-sm" data-label={getTeamById(id)?.name ?? id} style={{ fontSize: 18 }}>
                            <TeamBadge teamId={id} size={isMobile ? 15 : 18} />
                          </span>
                        ))}
                        {c.titre_special === 'premier' && (
                          <FirstMemberBadge small label={FIRST_LABEL[lang as keyof typeof FIRST_LABEL] || FIRST_LABEL.fr} />
                        )}
                        {c.is_donor && (
                          <span className="sticker-holo" data-label="Donateur Ko-fi" style={{ fontSize: isMobile ? 14 : 18, color: '#ffd54a' }}>☕</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: isMobile ? '10px 1px' : 15, borderBottom: `1px solid ${dark ? '#2a2a2a' : '#f5f5f5'}`, textAlign: 'center' }}>{badge(c.stats?.total ?? 0, 'total', '')}</td>
                  <td style={{ padding: isMobile ? '10px 1px' : 15, borderBottom: `1px solid ${dark ? '#2a2a2a' : '#f5f5f5'}`, textAlign: 'center' }}>{badge(c.stats?.rc ?? 0, '', dark ? '#F97316' : '#ea580c')}</td>
                  <td style={{ padding: isMobile ? '10px 1px' : 15, borderBottom: `1px solid ${dark ? '#2a2a2a' : '#f5f5f5'}`, textAlign: 'center' }}>{badge(c.stats?.auto ?? 0, '', dark ? '#3B82F6' : '#2563eb')}</td>
                  <td style={{ padding: isMobile ? '10px 1px' : 15, borderBottom: `1px solid ${dark ? '#2a2a2a' : '#f5f5f5'}`, textAlign: 'center' }}>{badge(c.stats?.patch ?? 0, '', dark ? '#EF4444' : '#dc2626')}</td>
                  <td style={{ padding: isMobile ? '10px 1px' : 15, borderBottom: `1px solid ${dark ? '#2a2a2a' : '#f5f5f5'}`, textAlign: 'center' }}>{badge(c.stats?.num ?? 0, '', dark ? '#A855F7' : '#9333ea')}</td>
                </tr>
              ))}
              {renderLimit < sorted.length && (
                <tr ref={sentinelEl}><td colSpan={6} style={{ textAlign: 'center', padding: 16, color: '#bbb', fontSize: 12 }}>…</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {hoverId && (() => {
        const hc = visible.find(c => c.id === hoverId) || sorted.find(c => c.id === hoverId)
        if (!hc) return null
        return (
          <div style={{
            position: 'fixed', left: Math.min(hoverPos.x + 10, window.innerWidth - 260), top: Math.min(hoverPos.y + 10, window.innerHeight - 290),
            zIndex: 500, background: dark ? '#1e1e1e' : 'white', borderRadius: 12, padding: 12, width: 240,
            boxShadow: '0 8px 28px rgba(0,0,0,0.25)', border: `1px solid ${dark ? '#333' : '#eee'}`,
          }} onMouseEnter={keepHoverPreview} onMouseLeave={cancelHoverPreview}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <img src={hc.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(hc.display_name || 'U')}&background=003DA6&color=fff`}
                style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }} alt="" />
              <span style={{ fontWeight: 800, fontSize: 13, color: dark ? '#f0f0f0' : '#121212', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{hc.display_name}</span>
            </div>
            <div style={{ display: 'flex', gap: 4, marginBottom: hoverCards === null || hoverCards.length > 0 ? 8 : 0 }}>
              {[['Total', hc.stats?.total], ['RC', hc.stats?.rc], ['Auto', hc.stats?.auto]].map(([label, val]) => (
                <span key={label as string} style={{ fontSize: 10, fontWeight: 700, color: dark ? '#aaa' : '#666', background: dark ? '#2a2a2a' : '#f5f5f5', borderRadius: 6, padding: '2px 6px' }}>{label} {val ?? 0}</span>
              ))}
            </div>
            {hoverCards === null ? (
              <div style={{ fontSize: 11, color: dark ? '#888' : '#999', textAlign: 'center', padding: 8 }}>…</div>
            ) : hoverCards.length > 0 && (
              <div style={{ display: 'flex', gap: 4 }}>
                {hoverCards.map((img, i) => (
                  <img key={i} src={img} alt="" style={{ width: 48, height: 67, objectFit: 'cover', flexShrink: 0 }} />
                ))}
              </div>
            )}
            {(hc.favorite_teams || []).length > 0 && (
              <div style={{ display: 'flex', gap: 5, alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
                {(hc.favorite_teams || []).slice(0, 4).map((id: string) => <TeamBadge key={id} teamId={id} size={20} />)}
              </div>
            )}
            <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
              <Link href={'/galerie/' + hc.id} style={{ flex: 1, textAlign: 'center', padding: '6px 8px', borderRadius: 8, background: '#003DA6', color: '#fff', fontWeight: 800, fontSize: 12, textDecoration: 'none' }}>Voir la galerie</Link>
              <Link href={'/messages?to=' + hc.id} style={{ flex: 1, textAlign: 'center', padding: '6px 8px', borderRadius: 8, border: '1px solid ' + (dark ? '#444' : '#ccc'), color: dark ? '#eee' : '#222', fontWeight: 800, fontSize: 12, textDecoration: 'none' }}>Écrire</Link>
            </div>
          </div>
        )
      })()}
    </div>
  )
}