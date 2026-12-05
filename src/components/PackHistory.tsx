'use client'
/* eslint-disable @next/next/no-img-element */
// « Mes cartes tirées » : toutes les cartes sorties de tes packs, avec tri, filtres et doublons.
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { RARITY_COLOR, type MemberInfo, type Rarity } from '@/lib/packs'
import MemberCard from '@/components/MemberCard'
import { usePacksT, rarityKey, type PacksKey } from '@/lib/packsI18n'
import { useLang, localeFor } from '@/lib/LangContext'
import { CardImg, Pills, hasPatch, setLabel } from '@/app/packs/PacksClient'
import ShareToDiscord from '@/components/ShareToDiscord'
import dynamic from 'next/dynamic'
const PackTrade = dynamic(() => import('@/components/PackTrade'), { ssr: false })
import '@/app/packs/packs.css'
import '@/app/packs/packs-v2.css'

type Pulled = {
  id: number; setId: number; qty: number; first: string; last: string; rarity: Rarity; player: string; team: string | null; number: string | null
  variation: string | null; rc: boolean; auto: boolean; patch?: boolean; run?: number | null; img: string; set: string | null; year: number | null; brand: string | null; sport: string | null; credit: string | null; member?: MemberInfo | null
}
type Sort = 'recent' | 'rarity' | 'az' | 'team' | 'year' | 'qty'
const SORTS: { id: Sort; key: PacksKey }[] = [
  { id: 'recent', key: 'sortRecent' }, { id: 'rarity', key: 'sortRarity' }, { id: 'az', key: 'sortAz' },
  { id: 'team', key: 'sortTeam' }, { id: 'year', key: 'sortYear' }, { id: 'qty', key: 'sortQty' },
]
const norm = (t: string) => (t || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export default function PackHistory({ onClose }: { onClose: () => void }) {
  const T = usePacksT()
  const { lang } = useLang()
  const [cards, setCards] = useState<Pulled[] | null>(null)
  const [err, setErr] = useState('')
  const [uid, setUid] = useState<string | null>(null)
  const [sort, setSort] = useState<Sort>('recent')
  const [rar, setRar] = useState<Rarity | 0>(0)
  const [kind, setKind] = useState<'' | 'rc' | 'auto' | 'patch' | 'dup'>('')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<Pulled | null>(null)
  const [trade, setTrade] = useState(false)
  const [wished, setWished] = useState<Set<number>>(new Set())

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (sel) setSel(null); else onClose() } }
    window.addEventListener('keydown', key)
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', key) }
  }, [onClose, sel])

  useEffect(() => {
    let off = false
    supabase.auth.getSession().then(async ({ data }) => {
      const t = data.session?.access_token
      if (!t) { setErr(T('hLogin')); return }
      setUid(data.session?.user?.id || null)
      try {
        const r = await fetch('/api/packs?view=inventory', { headers: { Authorization: 'Bearer ' + t } })
        const j = await r.json().catch(() => ({}))
        if (off) return
        if (!r.ok) { setErr(j.error ? T('hUnavail') + ' : ' + j.error : T('hUnavail')); return }
        setCards(j.cards as Pulled[])
      } catch { if (!off) setErr(T('hConn')) }
    })
    return () => { off = true }
  }, [])

  const counts = useMemo(() => {
    const c: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    for (const x of cards || []) c[x.rarity] += 1
    return c
  }, [cards])
  const total = (cards || []).reduce((s, x) => s + x.qty, 0)

  const list = useMemo(() => {
    let l = [...(cards || [])]
    if (rar) l = l.filter(x => x.rarity === rar)
    if (kind === 'rc') l = l.filter(x => x.rc)
    if (kind === 'auto') l = l.filter(x => x.auto)
    if (kind === 'patch') l = l.filter(x => hasPatch(x))
    if (kind === 'dup') l = l.filter(x => x.qty > 1)
    const n = norm(q).trim()
    if (n) l = l.filter(x => norm([x.player, x.team, x.set, x.variation, x.year].filter(Boolean).join(' ')).includes(n))
    const cmp: Record<Sort, (a: Pulled, b: Pulled) => number> = {
      recent: (a, b) => b.last.localeCompare(a.last),
      rarity: (a, b) => b.rarity - a.rarity || a.player.localeCompare(b.player),
      az: (a, b) => a.player.localeCompare(b.player),
      team: (a, b) => (a.team || '~').localeCompare(b.team || '~') || a.player.localeCompare(b.player),
      year: (a, b) => (b.year || 0) - (a.year || 0) || a.player.localeCompare(b.player),
      qty: (a, b) => b.qty - a.qty || b.rarity - a.rarity,
    }
    return l.sort(cmp[sort])
  }, [cards, rar, kind, q, sort])

  async function toWishlist(c: Pulled) {
    if (!uid || wished.has(c.id)) return
    setWished(w => new Set(w).add(c.id))
    const { data: ex } = await supabase.from('wishlist').select('id').eq('user_id', uid).eq('nom', c.player).eq('collection', c.set || '').eq('variation', c.variation || '').limit(1)
    if (ex && ex.length) return
    const { error } = await supabase.from('wishlist').insert({
      user_id: uid, nom: c.player, annee: c.year ? String(c.year) : '', marque: c.brand || '', collection: c.set || '', variation: c.variation || '',
      num: '', rc: c.rc, auto: c.auto, patch: hasPatch(c), notes: [c.number ? `#${c.number}` : '', c.team || ''].filter(Boolean).join(' · '),
    })
    if (error) setWished(w => { const n = new Set(w); n.delete(c.id); return n })
  }

  return (
    <div className="pk ph" role="dialog" aria-modal="true" aria-label={T('hTitle')}>
      <div className="ph-head">
        <div>
          <h2 className="da-display">{T('hTitle')}</h2>
          <small>{cards ? T('hCount', { a: cards.length, b: total }) : T('loadingDots')}</small>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button type="button" className="ph-trade" onClick={() => setTrade(true)}>{T('hTrade')}</button>
          <button type="button" className="ph-x" onClick={onClose} aria-label={T('close')}>✕</button>
        </div>
      </div>

      {cards && cards.length > 0 && (
        <div className="ph-bar">
          <input className="ph-search" value={q} onChange={e => setQ(e.target.value)} placeholder={T('hSearch')} />
          <div className="ph-filtres">
            <select className="ph-sort" value={rar} onChange={e => setRar(Number(e.target.value) as Rarity | 0)} aria-label={T('selRar')}>
              <option value={0}>{T('selRar')}</option>
              {([5, 4, 3, 2, 1] as Rarity[]).map(r => <option key={r} value={r}>{T(rarityKey(r))} ({counts[r]})</option>)}
            </select>
            <select className="ph-sort" value={kind} onChange={e => setKind(e.target.value as typeof kind)} aria-label={T('selType')}>
              {([['', T('selType')], ['rc', 'RC'], ['auto', T('fSigned')], ['patch', T('fPatch')], ['dup', T('fDup')]] as const).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
            <select className="ph-sort" value={sort} onChange={e => setSort(e.target.value as Sort)} aria-label={T('hSort')}>
              {SORTS.map(s => <option key={s.id} value={s.id}>{T(s.key)}</option>)}
            </select>
          </div>
        </div>
      )}

      <div className="ph-body">
        {err && <p className="ph-empty">{err}</p>}
        {cards && cards.length === 0 && !err && <p className="ph-empty">{T('hEmpty')}</p>}
        {cards && cards.length > 0 && list.length === 0 && <p className="ph-empty">{T('hNoMatch')}</p>}
        <div className="ph-grid">
          {list.map(c => (
            <button key={c.id} type="button" className={'ph-card' + (c.member ? ' membre' : '')} style={{ ['--rc' as string]: RARITY_COLOR[c.rarity] }} onClick={() => setSel(c)} title={`${c.player} · ${T(rarityKey(c.rarity))}`}>
              <span className="ph-art">{c.member ? <MemberCard name={c.player} img={c.img} info={c.member} /> : <CardImg src={c.img} />}</span>
              {c.qty > 1 && <span className="ph-qty">×{c.qty}</span>}
              <span className="ph-name">{c.player}</span>
              <span className="ph-rar">{T(rarityKey(c.rarity))}</span>
            </button>
          ))}
        </div>
      </div>

      {trade && <PackTrade onClose={() => setTrade(false)} />}
      {sel && (
        <div className="ph-detail" onClick={e => { if (e.target === e.currentTarget) setSel(null) }}>
          <div className="ph-detail-card" style={{ ['--rc' as string]: RARITY_COLOR[sel.rarity] }}>
            <button type="button" className="ph-x" onClick={() => setSel(null)} aria-label={T('close')}>✕</button>
            <div className={'ph-big' + (sel.member ? ' membre' : '')}><span className="ph-art">{sel.member ? <MemberCard name={sel.player} img={sel.img} info={sel.member} /> : <CardImg src={sel.img} />}</span></div>
            <div className="ph-info">
              <span className="pk-rar">{T(rarityKey(sel.rarity))}</span>
              <b className="da-display">{sel.player}</b>
              <small>{[sel.team, sel.number ? `#${sel.number}` : ''].filter(Boolean).join(' · ')}</small>
              <small>{setLabel(sel.year, sel.set)}</small>
              {!sel.member && <Pills c={{ ...sel, setId: sel.setId } as never} />}
              <small>{sel.qty > 1 ? T('hDrawnN', { n: sel.qty }) : T('hDrawnOnce')}{T('hLast', { d: new Date(sel.last).toLocaleDateString(localeFor(lang)) })}</small>
              <div className="pk-acts">
                {sel.member
                  ? <Link href={`/galerie/${sel.member.id}`} onClick={onClose}>{T('mGallery')}</Link>
                  : <button type="button" className={wished.has(sel.id) ? 'on' : ''} onClick={() => void toWishlist(sel)}>{wished.has(sel.id) ? T('inWish') : T('wish')}</button>}
                {sel.setId > 0 && <Link href={`/setlist/${sel.setId}`} onClick={onClose}>{T('seeSet')}</Link>}
                {sel.rarity >= 4 && <ShareToDiscord entryId={sel.id} />}
              </div>
              {sel.credit && !sel.member && <small className="cr">{T('photoCredit', { c: sel.credit })}</small>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
