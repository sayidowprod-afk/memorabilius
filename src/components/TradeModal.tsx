'use client'
import { teamList, hasTeam } from '@/lib/cardTeams'
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useLang } from '@/lib/LangContext'
import { SPORT_LABELS, Sport, inferSportFromTeamName } from '@/lib/sportsTeams'
import { sportColor } from '@/lib/sportColors'
import CardTagBadges from '@/components/CardTagBadges'
import ModalCloseButton from '@/components/ModalCloseButton'
import { loadDraft, saveDraft, clearDraft } from '@/lib/tradeDrafts'

interface CardInfo {
  id: string
  nom: string
  annee: string
  marque: string
  equipe: string
  image_recto: string | null
  image_recto_thumb?: string | null
  rc: boolean
  auto: boolean
  patch: boolean
  isManuelle: boolean
  valeur?: number | null
  disponible_vente?: boolean | null
}

interface Filters {
  search: string
  annee: string
  marque: string
  equipe: string
  sport: Sport | ''
  rc: boolean
  auto: boolean
  patch: boolean
}

const emptyFilters = (): Filters => ({ search: '', annee: '', marque: '', equipe: '', sport: '', rc: false, auto: false, patch: false })

interface TradeModalProps {
  // Optionnelle : proposer un echange depuis un profil ou un match, sans carte
  // precise visee (l'utilisateur choisit dans la grille du destinataire).
  targetCard?: { id: string; nom: string; annee: string; marque: string; image_recto?: string }
  // Pre-selections (ex: depuis un match wishlist) -- ids de cartes du destinataire / des miennes.
  initialTargetSelected?: string[]
  initialMySelected?: string[]
  initialMessage?: string
  // Contre-offre : id de l'offre d'origine (voir api/trades POST `counterOf`)
  counterOfId?: string
  // false = reste sur la page appelante apres l'envoi (ex: /trades) au lieu d'ouvrir le chat
  redirectToChat?: boolean
  targetUserId: string
  targetUserName: string
  onClose: () => void
  onSuccess: () => void
}

function parseCSVCards(csvText: string): CardInfo[] {
  const rows = csvText.split(/\r?\n/).slice(4)
  const cards: CardInfo[] = []
  for (const row of rows) {
    const c = row.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
    if (!c[0] || !c[0].includes('http')) continue
    const imageUrl = c[0].trim()
    cards.push({
      id: imageUrl,
      nom: (c[2] || '').trim(),
      annee: (c[4] || '').trim(),
      marque: (c[5] || '').trim(),
      equipe: (c[3] || '').trim(),
      image_recto: imageUrl,
      auto: c[9]?.toLowerCase().includes('oui') || false,
      rc: c[10]?.toLowerCase().includes('oui') || false,
      patch: c[11]?.toLowerCase().includes('oui') || false,
      isManuelle: false,
    })
  }
  return cards
}

function applyFilters(cards: CardInfo[], f: Filters): CardInfo[] {
  return cards.filter(c => {
    if (f.rc && !c.rc) return false
    if (f.auto && !c.auto) return false
    if (f.patch && !c.patch) return false
    if (f.annee && c.annee !== f.annee) return false
    if (f.marque && c.marque !== f.marque) return false
    if (f.equipe && !hasTeam(c.equipe, f.equipe)) return false
    if (f.sport && inferSportFromTeamName(c.equipe) !== f.sport) return false
    if (f.search.trim()) {
      const q = f.search.toLowerCase()
      const nom = (c.nom || '').toLowerCase()
      const annee = c.annee || ''
      const marque = (c.marque || '').toLowerCase()
      const equipe = (c.equipe || '').toLowerCase()
      if (!nom.includes(q) && !annee.includes(q) && !marque.includes(q) && !equipe.includes(q)) return false
    }
    return true
  })
}

function CardGrid({
  cards, selected, onToggle, loading, emptyMsg,
}: {
  cards: CardInfo[]
  selected: Set<string>
  onToggle: (id: string) => void
  loading: boolean
  emptyMsg: string
}) {
  const { t } = useLang()
  if (loading) return <div style={{ color: 'var(--text3, #aaa)', fontSize: 13, padding: '12px 0', textAlign: 'center' }}>{t('setlist_loading')}</div>
  if (cards.length === 0) return <div style={{ color: 'var(--text3, #aaa)', fontSize: 13, padding: '12px 0', textAlign: 'center' }}>{emptyMsg}</div>
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6, maxHeight: 180, overflowY: 'auto', padding: 2 }}>
      {cards.map(c => {
        const isSel = selected.has(c.id)
        return (
          <button key={c.id} onClick={() => onToggle(c.id)}
            title={`${c.nom} ${c.annee} ${c.isManuelle ? '' : '(CSV)'}`}
            style={{
              border: isSel ? '2.5px solid #003DA6' : '2px solid transparent',
              borderRadius: 8, background: isSel ? '#e8f0ff' : 'var(--bg3, #f5f5f5)',
              padding: 3, cursor: 'pointer', position: 'relative',
              aspectRatio: '2.5/3.5', overflow: 'hidden',
            }}
          >
            {c.image_recto
              ? <img src={c.image_recto_thumb || c.image_recto} alt="" loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🃏</div>
            }
            {isSel && (
              <div style={{ position: 'absolute', top: 3, right: 3, background: '#003DA6', borderRadius: '50%', width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, color: '#fff', fontWeight: 900 }}>✓</div>
            )}
            {(c.rc || c.auto || c.patch) && (
              <div style={{ position: 'absolute', bottom: 2, left: 2, display: 'flex', gap: 2 }}>
                <CardTagBadges rc={c.rc} auto={c.auto} patch={c.patch} size="xs" compact />
              </div>
            )}
            {c.isManuelle && c.disponible_vente && (
              <div title="Carte à vendre / échanger" style={{ position: 'absolute', bottom: 2, right: 2, background: '#1e9e57', color: '#fff', fontSize: 8, fontWeight: 900, width: 14, height: 14, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 1.5px #fff' }}>€</div>
            )}
            {!c.isManuelle && (
              <div style={{ position: 'absolute', top: 2, left: 2, background: 'rgba(0,0,0,0.5)', color: '#fff', fontSize: 6, fontWeight: 900, padding: '1px 3px', borderRadius: 3 }}>CSV</div>
            )}
          </button>
        )
      })}
    </div>
  )
}

const selStyle: React.CSSProperties = { padding: '5px 8px', borderRadius: 8, border: '1.5px solid var(--border, #e0e0e0)', fontSize: 11, background: 'var(--card-bg, #fff)', color: 'var(--text, #121212)', cursor: 'pointer', fontFamily: 'inherit' }

function FilterBar({ cards, filters, onChange }: { cards: CardInfo[]; filters: Filters; onChange: (f: Filters) => void }) {
  const { t } = useLang()
  const années = useMemo(() => [...new Set(cards.map(c => c.annee).filter(Boolean))].sort().reverse(), [cards])
  const marques = useMemo(() => [...new Set(cards.map(c => c.marque).filter(Boolean))].sort(), [cards])
  const équipes = useMemo(() => teamList(cards.map(c => c.equipe)), [cards])
  const sports = useMemo(() => [...new Set(cards.map(c => inferSportFromTeamName(c.equipe)).filter((s): s is Sport => !!s))], [cards])
  const hasActive = filters.rc || filters.auto || filters.patch || filters.annee || filters.marque || filters.equipe || filters.sport || filters.search

  const Tag = ({ label, key2, bg }: { label: string; key2: 'rc' | 'auto' | 'patch'; bg: string }) => (
    <button onClick={() => onChange({ ...filters, [key2]: !filters[key2] })} style={{
      border: filters[key2] ? 'none' : '1.5px solid #ddd', borderRadius: 20, padding: '5px 12px',
      fontSize: 11, fontWeight: 800, cursor: 'pointer',
      background: filters[key2] ? bg : '#fff', color: filters[key2] ? '#fff' : '#666',
    }}>{label}</button>
  )

  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
      {années.length > 0 && (
        <select value={filters.annee} onChange={e => onChange({ ...filters, annee: e.target.value })}
          style={{ ...selStyle, borderColor: filters.annee ? '#003DA6' : '#e0e0e0' }}>
          <option value="">{t('gallery_year')}</option>
          {années.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      )}
      {marques.length > 0 && (
        <select value={filters.marque} onChange={e => onChange({ ...filters, marque: e.target.value })}
          style={{ ...selStyle, borderColor: filters.marque ? '#003DA6' : '#e0e0e0' }}>
          <option value="">{t('picker_brand')}</option>
          {marques.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      )}
      {sports.length > 0 && (
        <select value={filters.sport} onChange={e => onChange({ ...filters, sport: e.target.value as Sport | '' })}
          style={{ ...selStyle, borderColor: filters.sport ? sportColor(filters.sport) : '#e0e0e0' }}>
          <option value="">Sport</option>
          {sports.map(sp => <option key={sp} value={sp}>{SPORT_LABELS[sp]}</option>)}
        </select>
      )}
      {équipes.length > 0 && (
        <select value={filters.equipe} onChange={e => onChange({ ...filters, equipe: e.target.value })}
          style={{ ...selStyle, borderColor: filters.equipe ? '#003DA6' : '#e0e0e0' }}>
          <option value="">{t('gallery_team')}</option>
          {équipes.map(eq => <option key={eq} value={eq}>{eq}</option>)}
        </select>
      )}
      <Tag label="RC" key2="rc" bg="#F97316" />
      <Tag label="Auto" key2="auto" bg="#3B82F6" />
      <Tag label="Patch" key2="patch" bg="#EF4444" />
      {hasActive && (
        <button onClick={() => onChange(emptyFilters())}
          style={{ border: 'none', background: 'none', fontSize: 11, color: '#aaa', cursor: 'pointer', padding: '5px 4px' }}>
          {t('trademodal_clear')}
        </button>
      )}
    </div>
  )
}

export default function TradeModal({ targetCard, initialTargetSelected, initialMySelected, initialMessage, counterOfId, redirectToChat = true, targetUserId, targetUserName, onClose, onSuccess }: TradeModalProps) {
  const router = useRouter()
  const { t } = useLang()

  const [targetCards, setTargetCards] = useState<CardInfo[]>(targetCard ? [{
    id: targetCard.id, nom: targetCard.nom, annee: targetCard.annee, marque: targetCard.marque, equipe: '',
    image_recto: targetCard.image_recto || null, rc: false, auto: false, patch: false, isManuelle: true,
  }] : [])
  const [targetSelected, setTargetSelected] = useState<Set<string>>(new Set([...(targetCard ? [targetCard.id] : []), ...(initialTargetSelected || [])]))
  const [targetFilters, setTargetFilters] = useState<Filters>(emptyFilters())
  const [targetLoading, setTargetLoading] = useState(true)

  const [myCards, setMyCards] = useState<CardInfo[]>([])
  const [mySelected, setMySelected] = useState<Set<string>>(new Set(initialMySelected || []))
  const [myFilters, setMyFilters] = useState<Filters>(emptyFilters())
  const [myLoading, setMyLoading] = useState(true)

  const [message, setMessage] = useState(initialMessage || '')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [justSent, setJustSent] = useState(false)
  const [draftBack, setDraftBack] = useState(false)

  // Brouillon (747) : repris à l'ouverture si je n'arrive pas d'un match ni d'une contre-offre ; enregistré à la fermeture si l'offre n'a pas été envoyée.
  const draftState = useRef({ targetSelected, mySelected, message, justSent })
  draftState.current = { targetSelected, mySelected, message, justSent }
  useEffect(() => {
    if (counterOfId || targetCard || initialTargetSelected?.length || initialMySelected?.length || initialMessage) return
    const d = loadDraft(targetUserId)
    if (!d) return
    setTargetSelected(new Set(d.targetIds)); setMySelected(new Set(d.myIds)); setMessage(d.message || ''); setDraftBack(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const closeWithDraft = useCallback(() => {
    const st = draftState.current
    if (!counterOfId && !st.justSent && (st.targetSelected.size > 0 || st.mySelected.size > 0 || st.message.trim())) {
      saveDraft({ userId: targetUserId, name: targetUserName, targetIds: [...st.targetSelected], myIds: [...st.mySelected], message: st.message, at: Date.now() })
    }
    onClose()
  }, [counterOfId, targetUserId, targetUserName, onClose])

  // Toutes les cartes d'un membre : Supabase plafonne chaque réponse à 1000 lignes, donc on lit par tranches (sans ça, au-delà de 1000 cartes la fenêtre de trade n'en montrait qu'une partie).
  const fetchAllManuelles = useCallback(async (userId: string) => {
    const all: any[] = []
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from('cartes_manuelles')
        .select('id, nom, annee, marque, equipe, image_recto, image_recto_thumb, rc, auto, patch, valeur, disponible_vente')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }).order('id', { ascending: true })
        .range(from, from + 999)
      if (error || !data) break
      all.push(...data)
      if (data.length < 1000) break
    }
    return all
  }, [])

  const fetchTargetCards = useCallback(async () => {
    const [manuelles, { data: profile }, { data: privees }] = await Promise.all([
      fetchAllManuelles(targetUserId),
      supabase.from('profiles').select('lien_csv').eq('id', targetUserId).single(),
      supabase.from('cartes_privees').select('card_key').eq('user_id', targetUserId),
    ])
    const privateKeys = new Set((privees || []).map((p: any) => p.card_key))
    const manuelCards: CardInfo[] = (manuelles || [])
      .filter(c => !privateKeys.has(c.image_recto))
      .map(c => ({ ...c, nom: c.nom || '', annee: c.annee || '', marque: c.marque || '', equipe: c.equipe || '', isManuelle: true }))
    let csvCards: CardInfo[] = []
    if (profile?.lien_csv) {
      try {
        const res = await fetch(profile.lien_csv + '&t=' + Date.now())
        if (res.ok) csvCards = parseCSVCards(await res.text()).filter(c => !privateKeys.has(c.image_recto))
      } catch { setError(t('trademodal_err_csv_target')) }
    }
    setTargetCards([...manuelCards, ...csvCards])
    setTargetLoading(false)
  }, [targetUserId, fetchAllManuelles])

  const fetchMyCards = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return
    const [manuelles, { data: profile }] = await Promise.all([
      fetchAllManuelles(session.user.id),
      supabase.from('profiles').select('lien_csv').eq('id', session.user.id).single(),
    ])
    const manuelCards: CardInfo[] = (manuelles || []).map(c => ({ ...c, nom: c.nom || '', annee: c.annee || '', marque: c.marque || '', equipe: c.equipe || '', isManuelle: true }))
    let csvCards: CardInfo[] = []
    if (profile?.lien_csv) {
      try {
        const res = await fetch(profile.lien_csv + '&t=' + Date.now())
        if (res.ok) csvCards = parseCSVCards(await res.text())
      } catch { setError(t('trademodal_err_csv_mine')) }
    }
    setMyCards([...manuelCards, ...csvCards])
    setMyLoading(false)
  }, [fetchAllManuelles])

  useEffect(() => { fetchTargetCards(); fetchMyCards() }, [fetchTargetCards, fetchMyCards])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeWithDraft() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [closeWithDraft])

  const toggleTarget = (id: string) => setTargetSelected(prev => {
    const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next
  })
  const toggleMy = (id: string) => setMySelected(prev => {
    const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next
  })

  // Valeur estimee (cartes de galerie ayant une valeur ; CSV = inconnue) --
  // toi donnes = mes cartes selectionnees, tu recois = celles du destinataire.
  const sumSel = (cards: CardInfo[], sel: Set<string>) => cards.filter(c => sel.has(c.id)).reduce((a, c) => a + (Number(c.valeur) || 0), 0)
  const giveValue = sumSel(myCards, mySelected)
  const getValue = sumSel(targetCards, targetSelected)

  const filteredTarget = applyFilters(targetCards, targetFilters)
  const filteredMy = applyFilters(myCards, myFilters)

  const submit = async () => {
    if (targetSelected.size === 0) { setError(t('trademodal_err_select_target')); return }
    // Garde-fou defensif : les cartes pre-selectionnees (ex. match wishlist)
    // existent des l'ouverture de la modale via initialTargetSelected/
    // initialMySelected, AVANT que targetCards/myCards (charges en async)
    // soient prets -- un envoi a ce moment-la traitait silencieusement toute
    // carte "pas encore trouvee" comme une carte manuelle (id errone envoye
    // pour une carte CSV), echouant cote serveur sans que l'utilisateur
    // comprenne pourquoi. Le bouton est deja desactive pendant le chargement,
    // ce garde-fou protege aussi un appel direct a submit().
    if (myLoading || targetLoading) { setError(t('trademodal_err_still_loading')); return }
    setSending(true); setError('')
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setError(t('trademodal_err_session')); setSending(false); return }

    const requestedCards = [...targetSelected].map(id => {
      const card = targetCards.find(c => c.id === id)
      if (!card) return { id, isManuelle: true }
      return card.isManuelle
        ? { id, isManuelle: true }
        : { id, isManuelle: false, nom: card.nom, annee: card.annee, marque: card.marque, image: card.image_recto }
    })

    const offeredCards = [...mySelected].map(id => {
      const card = myCards.find(c => c.id === id)!
      return card.isManuelle
        ? { id, isManuelle: true }
        : { id, isManuelle: false, nom: card.nom, annee: card.annee, marque: card.marque, image: card.image_recto }
    })

    try {
      const res = await fetch('/api/trades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ receiverId: targetUserId, offeredCards, requestedCards, message: message.trim() || undefined, counterOf: counterOfId }),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || t('trademodal_err_generic')); setSending(false); return }
      setJustSent(true)
      clearDraft(targetUserId)
      setTimeout(() => {
        onSuccess()
        if (redirectToChat) router.push(`/messages?to=${targetUserId}`)
      }, 650)
    } catch {
      setError(t('trademodal_err_network'))
      setSending(false)
    }
  }

  const sectionLabel = (label: string, count: number) => (
    <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text2, #888)' }}>
      {label} <span style={{ color: '#003DA6' }}>({count} {count > 1 ? t('trademodal_selected_suffix_plural') : t('trademodal_selected_suffix')})</span>
    </div>
  )

  const inputStyle: React.CSSProperties = { border: '1.5px solid var(--border, #e0e0e0)', borderRadius: 10, padding: '7px 12px', fontSize: 13, fontFamily: 'inherit', outline: 'none', width: '100%', boxSizing: 'border-box', background: 'var(--card-bg, #fff)', color: 'var(--text, #121212)' }

  const modal = (
    <div onClick={closeWithDraft} className="modal-glass-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 10000000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: 'var(--card-bg, #fff)', color: 'var(--text, #121212)', borderRadius: 18, padding: 24, width: '100%', maxWidth: 560, maxHeight: '92vh', display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', boxSizing: 'border-box' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>{counterOfId ? `↩️ ${t('trades_counter_title')}` : t('trademodal_title')}</h2>
          <ModalCloseButton onClick={closeWithDraft} />
        </div>

        {/* Section : cartes du destinataire */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {draftBack && <div style={{ fontSize: 12, fontWeight: 700, color: '#003DA6' }}>📝 Brouillon repris : tu peux le modifier ou l’envoyer.</div>}
          {sectionLabel(`${t('trademodal_cards_of')} ${targetUserName} ${t('trademodal_target_cards')}`, targetSelected.size)}
          <input type="text" autoFocus placeholder={t('trademodal_search')} value={targetFilters.search}
            onChange={e => setTargetFilters(f => ({ ...f, search: e.target.value }))}
            style={inputStyle} />
          <FilterBar cards={targetCards} filters={targetFilters} onChange={setTargetFilters} />
          <CardGrid cards={filteredTarget} selected={targetSelected} onToggle={toggleTarget} loading={targetLoading} emptyMsg={`${targetUserName} ${t('trademodal_no_cards_target')}`} />
        </div>

        <div style={{ height: 1, background: 'var(--border, #f0f0f0)' }} />

        {/* Section : mes cartes */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {sectionLabel(t('trademodal_my_cards'), mySelected.size)}
          <input type="text" placeholder={t('trademodal_search_mine')} value={myFilters.search}
            onChange={e => setMyFilters(f => ({ ...f, search: e.target.value }))}
            style={inputStyle} />
          <FilterBar cards={myCards} filters={myFilters} onChange={setMyFilters} />
          <CardGrid cards={filteredMy} selected={mySelected} onToggle={toggleMy} loading={myLoading} emptyMsg={t('trademodal_my_empty')} />
        </div>

        {(giveValue > 0 || getValue > 0) && (
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12, color: 'var(--text2, #555)', background: 'var(--bg3, #f8f8f8)', borderRadius: 10, padding: '8px 12px' }}>
            <span>{t('trades_value_give')} <b>{giveValue.toFixed(0)}€</b></span>
            <span>{t('trades_value_get')} <b>{getValue.toFixed(0)}€</b></span>
            <span style={{ fontWeight: 800, color: Math.abs(giveValue - getValue) <= Math.max(5, Math.max(giveValue, getValue) * 0.15) ? '#1b5e20' : '#c0392b' }}>
              {t('trades_value_gap')} {Math.abs(giveValue - getValue).toFixed(0)}€
            </span>
          </div>
        )}

        <div>
          <textarea placeholder={t('trademodal_message_placeholder')} value={message} onChange={e => setMessage(e.target.value)}
            maxLength={300} rows={2}
            style={{ width: '100%', boxSizing: 'border-box', resize: 'none', border: '1.5px solid var(--border, #e0e0e0)', borderRadius: 10, padding: '10px 12px', fontSize: 14, fontFamily: 'inherit', outline: 'none', background: 'var(--card-bg, #fff)', color: 'var(--text, #121212)' }}
          />
          <p style={{ fontSize: 11, color: 'var(--text3, #999)', margin: '4px 0 0', textAlign: 'right' }}>{message.length}/300</p>
        </div>

        {error && <div style={{ color: '#c00', fontSize: 13, fontWeight: 600 }}>{error}</div>}
        {!error && targetSelected.size === 0 && (
          <div style={{ color: 'var(--text3, #999)', fontSize: 12, fontWeight: 600, textAlign: 'center' }}>
            {t('trademodal_hint_select_target')}
          </div>
        )}

        <button onClick={submit} disabled={sending || justSent || targetSelected.size === 0 || myLoading || targetLoading}
          style={{
            background: (sending || justSent || targetSelected.size === 0 || myLoading || targetLoading) ? '#ccc' : '#003DA6',
            color: '#fff', border: 'none', borderRadius: 50, padding: '13px 24px',
            fontWeight: 800, fontSize: 15, cursor: (sending || justSent || targetSelected.size === 0 || myLoading || targetLoading) ? 'default' : 'pointer',
            position: 'relative', overflow: 'hidden',
          }}
        >
          {justSent
            ? <span className="trade-sent-fly" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>🃏 <span style={{ fontSize: 18 }}>→</span> ✓ {t('trademodal_sent')}</span>
            : sending ? t('trademodal_sending') : `${counterOfId ? t('trades_counter_send') : t('trademodal_send_offer')} (${targetSelected.size}↔${mySelected.size})`}
        </button>
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : null
}
