'use client'
import { useTheme } from '@/lib/ThemeContext'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import Image from 'next/image'
import { useLang } from '@/lib/LangContext'
import EmptyState from '@/components/EmptyState'
import { toast } from '@/lib/toast'
import SuggestInput from '@/components/SuggestInput'
import { suggestPlayers, suggestTeams } from '@/lib/wishSuggest'
import CardTagBadges from '@/components/CardTagBadges'
import { parsePrice } from '@/lib/marketplace'
import { getTeamByName, teamLogoUrl } from '@/lib/sportsTeams'
import { currentLocale } from '@/lib/uiLocale'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  recherche: ['Recherché', 'Wanted', 'Gesucht', 'Buscado', 'Cercato'],
  chargement: ['Chargement', 'Loading', 'Wird geladen', 'Cargando', 'Caricamento'],
  prixCible: ['🎯 Prix cible : {v0}', '🎯 Target price: {v0}', '🎯 Zielpreis: {v0}', '🎯 Precio objetivo: {v0}', '🎯 Prezzo obiettivo: {v0}'],
  carteAjouteeSansL: ['Carte ajoutée sans l’équipe (mise à jour de la base à appliquer).', 'Card added without the team (database update pending).', 'Karte ohne Team hinzugefügt (Datenbank-Update steht aus).', 'Carta añadida sin el equipo (actualización de la base de datos pendiente).', 'Carta aggiunta senza la squadra (aggiornamento del database in sospeso).'],
  carteAjouteeMaisLe: ['Carte ajoutée, mais le prix cible n’a pas pu être enregistré (mise à jour de la base à appliquer).', 'Card added, but the target price could not be saved (database update pending).', 'Karte hinzugefügt, aber der Zielpreis konnte nicht gespeichert werden (Datenbank-Update steht aus).', 'Carta añadida, pero no se pudo guardar el precio objetivo (actualización de la base de datos pendiente).', 'Carta aggiunta, ma non è stato possibile salvare il prezzo obiettivo (aggiornamento del database in sospeso).'],
  partagerMaWishlist: ['🔗 Partager ma wishlist', '🔗 Share my wishlist', '🔗 Meine Wunschliste teilen', '🔗 Compartir mi wishlist', '🔗 Condividi la mia wishlist'],
  equipeFacultatif: ['Équipe, facultatif', 'Team, optional', 'Team, optional', 'Equipo, opcional', 'Squadra, facoltativa'],
  avecUnJoueurSeulement: ['Avec un joueur : seulement ses cartes dans cette équipe. Sans joueur : toutes les cartes de l’équipe (ajoute AUTO, RC ou PATCH pour préciser, ex. les autos des 76ers).', 'With a player: only their cards in this team. Without a player: all the team’s cards (add AUTO, RC or PATCH to narrow down, e.g. the 76ers’ autos).', 'Mit Spieler: nur seine Karten in diesem Team. Ohne Spieler: alle Karten des Teams (füge AUTO, RC oder PATCH hinzu, um einzugrenzen, z. B. die Autogramme der 76ers).', 'Con un jugador: solo sus cartas en este equipo. Sin jugador: todas las cartas del equipo (añade AUTO, RC o PATCH para precisar, p. ej. los autos de los 76ers).', 'Con un giocatore: solo le sue carte in questa squadra. Senza giocatore: tutte le carte della squadra (aggiungi AUTO, RC o PATCH per precisare, es. gli autografi dei 76ers).'],
  prixCibleFacultatif: ['Prix cible (€), facultatif', 'Target price (€), optional', 'Zielpreis (€), optional', 'Precio objetivo (€), opcional', 'Prezzo obiettivo (€), facoltativo'],
  tuEsPrevenuQuand: ['Tu es prévenu quand un membre met cette carte en vente à ce prix ou moins. Toi seul le vois.', 'You are notified when a member lists this card for sale at this price or less. Only you can see it.', 'Du wirst benachrichtigt, wenn ein Mitglied diese Karte zu diesem Preis oder günstiger anbietet. Nur du siehst das.', 'Se te avisa cuando un miembro pone esta carta en venta a este precio o menos. Solo tú lo ves.', 'Vieni avvisato quando un membro mette in vendita questa carta a questo prezzo o meno. Lo vedi solo tu.'],
})
type TFn = ReturnType<typeof useT>

interface WishItem {
  id: string; nom: string; equipe?: string | null; annee: string; marque: string
  collection: string; variation: string; num: string
  rc: boolean; auto: boolean; patch: boolean; notes: string; prix_cible?: number | null
}

interface Collector { id: string; display_name: string; slug: string | null; cardImg?: string; accent?: string }

const empty = { nom: '', equipe: '', prix_cible: '', annee: '', marque: '', collection: '', variation: '', num: '', rc: false, auto: false, patch: false, notes: '' }

function WishCard({ item, accent, isOwner, onRemove }: {
  item: WishItem; accent: string; isOwner?: boolean; onRemove: () => void
}) {
  const T = useT()
  const [collectors, setCollectors] = useState<Collector[] | null>(null)
  const [cardImg, setCardImg] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const { t } = useLang()
  const { dark } = useTheme()
  const teamOnly = !item.nom.trim() // wishlist sans joueur (ex. tous les autos des 76ers) : pas de recherche de carte, le logo de l'équipe sert d'image
  const teamLogo = teamOnly ? teamLogoUrl(getTeamByName(item.equipe) as never) : ''

  useEffect(() => {
    if (teamOnly) { setCollectors([]); return }
    const params = new URLSearchParams({ name: item.nom })
    if (item.annee) params.set('year', item.annee)
    if (item.marque) params.set('brand', item.marque)
    if (item.collection) params.set('set', item.collection)
    if (item.variation) params.set('variant', item.variation)
    if (item.num) params.set('num', item.num)
    if (item.equipe) params.set('team', item.equipe)
    if (item.rc) params.set('rc', 'true')
    if (item.auto) params.set('auto', 'true')
    if (item.patch) params.set('patch', 'true')
    if (item.equipe) params.set('team', item.equipe)
    // Réponse gardée 10 min dans l'onglet (revenir sur la page est instantané) ; en cas d'échec ou de réponse lente on réessaie
    // deux fois au lieu de laisser un « ? » définitif.
    const key = `mb_wish_same:${params}`
    const apply = (d: Collector[]) => {
      setCollectors(d || []); setFailed(false)
      const first = (d || []).find(c => c.cardImg)
      if (first?.cardImg) setCardImg(first.cardImg)
    }
    try {
      const c = JSON.parse(sessionStorage.getItem(key) || 'null')
      if (c && Date.now() - c.at < 10 * 60 * 1000) { apply(c.d); return }
    } catch { /* rien */ }
    let cancelled = false
    const load = async (attempt: number) => {
      try {
        const r = await fetch(`/api/same-card?${params}`)
        if (!r.ok) throw new Error(String(r.status))
        const d: Collector[] = await r.json()
        if (cancelled) return
        apply(d)
        try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), d })) } catch { /* rien */ }
      } catch {
        if (cancelled) return
        if (attempt < 2) setTimeout(() => load(attempt + 1), 1500 * (attempt + 1))
        else setFailed(true)
      }
    }
    load(0)
    return () => { cancelled = true }
  }, [item.id])

  const tags = [
    item.rc && { label: 'RC', bg: '#F97316' },
    item.auto && { label: 'AUTO', bg: '#3B82F6' },
    item.patch && { label: 'PATCH', bg: '#EF4444' },
    item.num && { label: item.num, bg: '#A855F7' },
  ].filter(Boolean) as { label: string; bg: string }[]

  const isSupabase = cardImg?.includes('supabase.co')

  return (
    <div className={`wanted-poster${dark ? ' dk' : ''}`}>
      <div className="wp-head da-display">{T('recherche')}</div>
      {/* Card image area */}
      <div className="wp-pic">
        {teamOnly && teamLogo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={teamLogo} alt={item.equipe || ''} style={{ width: '70%', height: '70%', objectFit: 'contain', opacity: 0.9 }} />
        ) : cardImg ? (
          isSupabase ? (
            <Image
              src={cardImg}
              alt={item.nom}
              fill
              sizes="200px"
              style={{ objectFit: 'cover' }}
              unoptimized
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cardImg} alt={item.nom} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          )
        ) : collectors === null && !failed && !teamOnly ? (
          <span className="wp-q da-display" style={{ opacity: 0.35 }} aria-label={T('chargement')}>…</span>
        ) : (
          <span className="wp-q da-display">?</span>
        )}
        {/* Owner delete button overlay */}
        {isOwner && (
          <button
            onClick={onRemove}
            style={{
              position: 'absolute', top: 6, right: 6,
              background: 'rgba(0,0,0,0.65)', border: 'none', borderRadius: 0,
              width: 24, height: 24, cursor: 'pointer', color: 'white',
              fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
              backdropFilter: 'blur(4px)',
            }}
          >✕</button>
        )}
      </div>

      {/* Info area */}
      <div className="wp-info">
        <div className="wp-name da-display">{item.nom || item.equipe}</div>
        <div className="wp-meta" style={{ fontSize: 11, lineHeight: 1.3 }}>
          {[item.nom ? item.equipe : null, item.annee, item.marque, item.collection].filter(Boolean).join(' · ')}
        </div>

        {tags.length > 0 && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 2 }}>
            <CardTagBadges rc={!!item.rc} auto={!!item.auto} patch={!!item.patch} num={item.num} size="md" />
          </div>
        )}

        {isOwner && item.prix_cible != null && (
          <div style={{ fontSize: 11, fontWeight: 800, marginTop: 2 }}>{T('prixCible', { v0: Number(item.prix_cible).toLocaleString(currentLocale(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 }) })}</div>
        )}

        {item.notes && (
          <div className="wp-note" style={{ fontSize: 10, fontStyle: 'italic', lineHeight: 1.3 }}>
            &ldquo;{item.notes}&rdquo;
          </div>
        )}

        {/* Possédée par */}
        {collectors && collectors.length > 0 && (
          <div style={{ marginTop: 'auto', paddingTop: 6 }}>
            <div className="wp-lab" style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>
              {t('wishlist_owned_by')}
            </div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {collectors.map(c => (
                <Link key={c.id} href={`/galerie/${c.id}`} style={{
                  fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 20,
                  background: (c.accent || accent) + '18', color: c.accent || accent,
                  textDecoration: 'none', border: `1px solid ${(c.accent || accent)}44`,
                }}>
                  {c.display_name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function PublicWishlist({ userId, accent, isOwner }: { userId: string; accent: string; isOwner?: boolean }) {
  const T = useT()
  const [items, setItems] = useState<WishItem[]>([])
  const [form, setForm] = useState(empty)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const { t, lang } = useLang()

  useEffect(() => {
    supabase.from('wishlist').select('*').eq('user_id', userId).order('created_at', { ascending: false })
      .then(async ({ data }) => {
        const list = (data || []) as WishItem[]
        // prix cibles : table privée (propriétaire seul) ; erreur ignorée si la migration n'est pas appliquée
        if (isOwner && list.length) {
          try {
            const { data: pc } = await supabase.from('wishlist_prix_cible').select('wishlist_id, prix').eq('user_id', userId)
            const byId = new Map((pc || []).map((x: { wishlist_id: string; prix: number }) => [x.wishlist_id, Number(x.prix)]))
            setItems(list.map(w => (byId.has(w.id) ? { ...w, prix_cible: byId.get(w.id)! } : w)))
            return
          } catch { /* rien */ }
        }
        setItems(list)
      })
  }, [userId, isOwner])

  const save = async () => {
    if (!form.nom.trim() && !form.equipe.trim()) return // un joueur, ou au moins une équipe
    setSaving(true)
    const { prix_cible, equipe, ...rest } = form
    const target = parsePrice(prix_cible)
    // l'équipe n'est envoyée que si elle est remplie ; colonne absente (base pas à jour) : carte ajoutée sans l'équipe, et on le dit
    let first = await supabase.from('wishlist').insert({ ...rest, ...(equipe.trim() ? { equipe: equipe.trim() } : {}), user_id: userId }).select().single()
    if (first.error && equipe.trim()) {
      toast.error(T('carteAjouteeSansL'))
      first = await supabase.from('wishlist').insert({ ...rest, user_id: userId }).select().single()
    }
    const data = first.data as WishItem | null
    if (data) {
      let saved: WishItem = data
      // le prix cible est rangé à part, dans une table que toi seul peux lire
      if (target !== null) {
        const { error: e2 } = await supabase.from('wishlist_prix_cible').insert({ wishlist_id: data.id, user_id: userId, prix: target })
        if (e2) toast.error(T('carteAjouteeMaisLe'))
        else saved = { ...data, prix_cible: target }
      }
      setItems(prev => [saved, ...prev])
      supabase.auth.getSession().then(({ data: { session } }) => {
        fetch('/api/wishlist-notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}` },
          body: JSON.stringify({ wishItem: data, wishUserId: userId }),
        })
      })
    }
    setForm(empty)
    setShowForm(false)
    setSaving(false)
  }

  const remove = async (id: string) => {
    await supabase.from('wishlist_prix_cible').delete().eq('wishlist_id', id) // prix cible rangé à part (erreur ignorée si la table n'existe pas encore)
    const { error } = await supabase.from('wishlist').delete().eq('id', id)
    if (error) { toast.error(t('wishlist_remove_error')); return }
    setItems(prev => prev.filter(i => i.id !== id))
  }

  if (items.length === 0 && !isOwner) return <EmptyState icon="🎯" title={t('wishlist_none')} compact />

  return (
    <div style={{ paddingBottom: 20 }}>
      {isOwner && (
        <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
          <a href="/wishlist?salon=1" style={{ border: '2px solid var(--border, #ccc)', borderRadius: 10, padding: '8px 14px', fontWeight: 800, fontSize: 13, textDecoration: 'none', color: 'inherit' }}>📱 Mode salon</a>
          <a href="/wishlist?salon=0" style={{ border: '2px solid var(--border, #ccc)', borderRadius: 10, padding: '8px 14px', fontWeight: 800, fontSize: 13, textDecoration: 'none', color: 'inherit' }}>{T('partagerMaWishlist')}</a>
          <button onClick={() => setShowForm(!showForm)} style={{
            background: showForm ? 'var(--bg3, #eee)' : accent, color: showForm ? 'var(--text2, #333)' : 'white',
            border: 'none', borderRadius: 10, padding: '10px 20px',
            fontWeight: 800, fontSize: 13, cursor: 'pointer',
          }}>
            {showForm ? t('wishlist_cancel_add') : t('wishlist_add')}
          </button>
        </div>
      )}

      {showForm && isOwner && (
        <div style={{ background: 'var(--card-bg, #fff)', borderRadius: 14, padding: 20, marginBottom: 20, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', border: '1px solid var(--border, #eee)' }}>
          <h3 style={{ fontWeight: 800, margin: '0 0 14px', fontSize: 14 }}>{t('wishlist_new_wanted')}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
            <div style={{ gridColumn: '1/-1' }}>
              <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text3, #888)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>{t('setlist_player')}</label>
              <SuggestInput value={form.nom} onChange={v => setForm(p => ({ ...p, nom: v }))} getSuggestions={suggestPlayers} placeholder="Ex: Shai Gilgeous-Alexander" />
            </div>
            <div style={{ gridColumn: '1/-1' }}>
              <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text3, #888)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>{T('equipeFacultatif')}</label>
              <SuggestInput value={form.equipe} onChange={v => setForm(p => ({ ...p, equipe: v }))} getSuggestions={suggestTeams} minChars={1} placeholder="Ex: Philadelphia 76ers" />
              <div style={{ fontSize: 11, color: 'var(--text3, #888)', marginTop: 4 }}>{T('avecUnJoueurSeulement')}</div>
            </div>
            <div>
              <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text3, #888)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>{t('gallery_year_label')}</label>
              <input value={form.annee} onChange={e => setForm(p => ({ ...p, annee: e.target.value }))} placeholder="2024-25" />
            </div>
            <div>
              <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text3, #888)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>{t('setlist_brand')}</label>
              <input value={form.marque} onChange={e => setForm(p => ({ ...p, marque: e.target.value }))} placeholder="Panini" />
            </div>
            <div>
              <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text3, #888)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>{t('gallery_collection_label')}</label>
              <input value={form.collection} onChange={e => setForm(p => ({ ...p, collection: e.target.value }))} placeholder="National Treasures" />
            </div>
            <div>
              <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text3, #888)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>{t('wishlist_variation_label')}</label>
              <input value={form.variation} onChange={e => setForm(p => ({ ...p, variation: e.target.value }))} placeholder="Holo" />
            </div>
            <div>
              <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text3, #888)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>{t('wishlist_num_label')}</label>
              <input value={form.num} onChange={e => setForm(p => ({ ...p, num: e.target.value }))} placeholder="/99" />
            </div>
            <div style={{ gridColumn: '1/-1' }}>
              <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text3, #888)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>{T('prixCibleFacultatif')}</label>
              <input inputMode="decimal" value={form.prix_cible} onChange={e => setForm(p => ({ ...p, prix_cible: e.target.value }))} placeholder="Ex : 60" />
              <div style={{ fontSize: 11, color: 'var(--text3, #888)', marginTop: 4 }}>{T('tuEsPrevenuQuand')}</div>
            </div>
            <div style={{ gridColumn: '1/-1' }}>
              <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text3, #888)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>{t('wishlist_notes_label')}</label>
              <input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder={t('wishlist_notes_placeholder')} />
            </div>
            <div style={{ gridColumn: '1/-1', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(['rc', 'auto', 'patch'] as const).map(k => (
                <button key={k} onClick={() => setForm(p => ({ ...p, [k]: !p[k] }))} style={{
                  padding: '6px 14px', border: 'none', borderRadius: 6, cursor: 'pointer',
                  fontSize: 11, fontWeight: 800, textTransform: 'uppercase',
                  background: form[k] ? (k === 'rc' ? '#F97316' : k === 'auto' ? '#3B82F6' : '#EF4444') : 'var(--bg3, #f0f0f0)',
                  color: form[k] ? 'white' : 'var(--text2, #333)',
                }}>{k}</button>
              ))}
            </div>
          </div>
          <button onClick={save} disabled={saving || (!form.nom.trim() && !form.equipe.trim())} style={{
            marginTop: 14, width: '100%', background: (form.nom.trim() || form.equipe.trim()) ? accent : 'var(--border, #ccc)',
            color: 'white', border: 'none', borderRadius: 10, padding: '11px',
            fontWeight: 800, fontSize: 13, cursor: (form.nom.trim() || form.equipe.trim()) ? 'pointer' : 'default',
          }}>
            {saving ? t('wishlist_saving') : t('wishlist_submit')}
          </button>
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
        gap: 12,
      }}>
        {items.map(item => (
          <WishCard
            key={item.id}
            item={item}
            accent={accent}
            isOwner={isOwner}
            onRemove={() => remove(item.id)}
          />
        ))}
      </div>
    </div>
  )
}
