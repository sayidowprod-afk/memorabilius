'use client'
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import { fmtPrice } from '@/lib/marketplace'
import { parsePrice, OFFER_TTL_HOURS } from '@/lib/offers'
import ModalShell from '@/components/ModalShell'
import TradeReputation from '@/components/TradeReputation'
import PcBobbles from '@/components/PcBobbles'
import FollowCounts from '@/components/FollowCounts'
import FollowButton from '@/components/FollowButton'
import LevelBadge from '@/components/LevelBadge'
import OnlineIndicator from '@/components/OnlineIndicator'
import { InstagramIcon, XIcon, DiscordIcon } from '@/components/SocialIcons'
import { useTheme } from '@/lib/ThemeContext'
import { makeUseT } from '@/lib/i18nFeature'
import { currentLocale } from '@/lib/uiLocale'

const useT = makeUseT({
  cardsLbl: ['Cartes', 'Cards', 'Karten', 'Cartas', 'Carte'],
  chosen1: ['({n} choisie)', '({n} chosen)', '({n} gewählt)', '({n} elegida)', '({n} scelta)'],
  chosenN: ['({n} choisies)', '({n} chosen)', '({n} gewählt)', '({n} elegidas)', '({n} scelte)'],
  step1: ['1 · Cartes ', '1 · Cards ', '1 · Karten ', '1 · Cartas ', '1 · Carte '],
  askingPrice: ['Prix demandé', 'Asking price', 'Wunschpreis', 'Precio pedido', 'Prezzo richiesto'],
  step2: ['2 · Ton offre', '2 · Your offer', '2 · Dein Angebot', '2 · Tu oferta', '2 · La tua offerta'],
  quickDiscount: ['Remise rapide', 'Quick discount', 'Schneller Rabatt', 'Descuento rápido', 'Sconto rapido'],
  pseudoDiscordCopie: ['Pseudo Discord copié', 'Discord username copied', 'Discord-Name kopiert', 'Nombre de Discord copiado', 'Nome Discord copiato'],
  voirSaGalerie: ['Voir sa galerie ↗', 'View their gallery ↗', 'Seine Galerie ansehen ↗', 'Ver su galería ↗', 'Vedi la sua galleria ↗'],
  cartesMaximumParOffre: ['{v0} cartes maximum par offre.', '{v0} cards maximum per offer.', 'Höchstens {v0} Karten pro Angebot.', 'Máximo {v0} cartas por oferta.', 'Massimo {v0} carte per offerta.'],
  choisisDAbordUne: ['Choisis d’abord une carte.', 'Choose a card first.', 'Wähle zuerst eine Karte.', 'Elige primero una carta.', 'Scegli prima una carta.'],
  choisisAuMoinsUne: ['Choisis au moins une carte.', 'Choose at least one card.', 'Wähle mindestens eine Karte.', 'Elige al menos una carta.', 'Scegli almeno una carta.'],
  indiqueUnPrixValide: ['Indique un prix valide.', 'Enter a valid price.', 'Gib einen gültigen Preis ein.', 'Indica un precio válido.', 'Indica un prezzo valido.'],
  tonOffreDoitEtre: ['Ton offre doit être inférieure au prix demandé ({v0}).', 'Your offer must be below the asking price ({v0}).', 'Dein Angebot muss unter dem Wunschpreis liegen ({v0}).', 'Tu oferta debe ser inferior al precio pedido ({v0}).', 'La tua offerta deve essere inferiore al prezzo richiesto ({v0}).'],
  envoiImpossible: ['Envoi impossible.', 'Could not send.', 'Senden nicht möglich.', 'No se pudo enviar.', 'Invio non riuscito.'],
  offreGroupeeEnvoyee: ['Offre groupée envoyée.', 'Bundle offer sent.', 'Sammelangebot gesendet.', 'Oferta de lote enviada.', 'Offerta di gruppo inviata.'],
  offreEnvoyee: ['Offre envoyée.', 'Offer sent.', 'Angebot gesendet.', 'Oferta enviada.', 'Offerta inviata.'],
  connexionImpossibleReessaie: ['Connexion impossible. Réessaie.', 'Cannot connect. Try again.', 'Verbindung nicht möglich. Versuche es erneut.', 'No se puede conectar. Inténtalo de nuevo.', 'Impossibile connettersi. Riprova.'],
  offreA: ['💶 Offre à {v0}', '💶 Offer to {v0}', '💶 Angebot an {v0}', '💶 Oferta a {v0}', '💶 Offerta a {v0}'],
  envoi: ['Envoi…', 'Sending…', 'Wird gesendet…', 'Enviando…', 'Invio…'],
  envoyerLOffreCartes: ['Envoyer l’offre ({v0} cartes)', 'Send the offer ({v0} cards)', 'Angebot senden ({v0} Karten)', 'Enviar la oferta ({v0} cartas)', 'Invia l’offerta ({v0} carte)'],
  envoyerLOffre: ['Envoyer l’offre', 'Send the offer', 'Angebot senden', 'Enviar la oferta', 'Invia l’offerta'],
  annuler: ['Annuler', 'Cancel', 'Abbrechen', 'Cancelar', 'Annulla'],
  choisisUneOuPlusieurs: ['Choisis une ou plusieurs cartes et propose un prix pour le tout. {v0} a {v1} h pour accepter, refuser ou te répondre par un autre prix. Aucun paiement sur Memorabilius : la suite se règle entre vous.', 'Choose one or more cards and offer a price for all of them. {v0} has {v1} h to accept, decline or reply with another price. No payment on Memorabilius: the rest is settled between you.', 'Wähle eine oder mehrere Karten und schlage einen Preis für alle vor. {v0} hat {v1} Std., um anzunehmen, abzulehnen oder mit einem anderen Preis zu antworten. Keine Zahlung über Memorabilius: Der Rest regelt ihr untereinander.', 'Elige una o varias cartas y propón un precio por todas. {v0} tiene {v1} h para aceptar, rechazar o responderte con otro precio. Ningún pago en Memorabilius: el resto se resuelve entre vosotros.', 'Scegli una o più carte e proponi un prezzo per tutte. {v0} ha {v1} h per accettare, rifiutare o risponderti con un altro prezzo. Nessun pagamento su Memorabilius: il resto si regola tra voi.'],
  chargement: ['Chargement…', 'Loading…', 'Wird geladen…', 'Cargando…', 'Caricamento…'],
  ceMembreNA: ['Ce membre n’a aucune carte à vendre avec un prix affiché.', 'This member has no card for sale with a displayed price.', 'Dieses Mitglied hat keine Karte zum Verkauf mit angezeigtem Preis.', 'Este miembro no tiene ninguna carta en venta con precio visible.', 'Questo membro non ha nessuna carta in vendita con un prezzo visibile.'],
  cartes: [' · {v0} cartes', ' · {v0} cards', ' · {v0} Karten', ' · {v0} cartas', ' · {v0} carte'],
  pourLeTout: [' pour le tout', ' for all of them', ' für alle zusammen', ' por todas', ' per tutte'],
  tonPrixMoinsDe: ['ton prix (moins de {v0})', 'your price (less than {v0})', 'dein Preis (weniger als {v0})', 'tu precio (menos de {v0})', 'il tuo prezzo (meno di {v0})'],
  prixEn: ['Prix en €', 'Price in €', 'Preis in €', 'Precio en €', 'Prezzo in €'],
  prixProposeEnEuros: ['Prix proposé en euros', 'Price offered in euros', 'Vorgeschlagener Preis in Euro', 'Precio propuesto en euros', 'Prezzo proposto in euro'],
  soitDeMoinsQue: ['Soit {v0} % de moins que le prix demandé.', 'That is {v0} % less than the asking price.', 'Das sind {v0} % weniger als der Wunschpreis.', 'Es un {v0} % menos que el precio pedido.', 'È il {v0}% in meno del prezzo richiesto.'],
  unPetitMotFacultatif: ['Un petit mot (facultatif)', 'A short note (optional)', 'Eine kurze Nachricht (optional)', 'Un mensaje breve (opcional)', 'Un breve messaggio (facoltativo)'],
  messageAuVendeur: ['Message au vendeur', 'Message to the seller', 'Nachricht an den Verkäufer', 'Mensaje al vendedor', 'Messaggio al venditore'],
})
type TFn = ReturnType<typeof useT>

interface SellerCard { id: string; nom: string; annee: string | null; marque: string | null; image_recto: string | null; prix_vente: number | null }
interface SellerProfile {
  id: string; display_name: string | null; avatar_url: string | null; bio: string | null; slug: string | null
  pcs?: { type?: string; name?: string }[] | null
  couleur_bordure?: string | null; instagram?: string | null; twitter?: string | null; discord?: string | null; last_seen?: string | null; is_donor?: boolean | null
  stats_total?: number | null; stats_rc?: number | null; stats_auto?: number | null; stats_patch?: number | null; stats_num?: number | null
}

const MAX_LOT = 10
const DISCOUNTS = [5, 10, 15] as const
const round2 = (n: number) => Math.round(n * 100) / 100
const asInput = (n: number) => String(round2(n)).replace('.', ',')

// Fenêtre de profil du vendeur : EXACTEMENT le bandeau de profil de sa galerie (mêmes classes .da-profile, avatar avec niveau, nom, réputation,
// abonnés, bio, réseaux, boutons, chiffres, figurines des PCs), mais en colonne.
function SellerWindow({ sellerId, fallbackName }: { sellerId: string; fallbackName: string }) {
  const T = useT()
  const { dark } = useTheme()
  const [p, setP] = useState<SellerProfile | null>(null)
  const [narrow, setNarrow] = useState(false)
  useEffect(() => { const m = window.matchMedia('(max-width: 860px)'); const f = () => setNarrow(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  useEffect(() => {
    let off = false
    supabase.from('profiles').select('id, display_name, avatar_url, bio, slug, pcs, couleur_bordure, instagram, twitter, discord, last_seen, is_donor, stats_total, stats_rc, stats_auto, stats_patch, stats_num').eq('id', sellerId).maybeSingle()
      .then(({ data }) => { if (!off) setP((data as SellerProfile) || null) })
    return () => { off = true }
  }, [sellerId])
  const name = p?.display_name || fallbackName
  const accent = p?.couleur_bordure || '#003DA6'
  const src = p?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=003DA6&color=fff&size=128`
  const nums = [
    { val: p?.stats_total, label: T('cardsLbl'), color: undefined as string | undefined },
    { val: p?.stats_rc, label: 'RC', color: '#F97316' },
    { val: p?.stats_auto, label: 'Auto', color: '#3B82F6' },
    { val: p?.stats_patch, label: 'Patch', color: '#EF4444' },
    { val: p?.stats_num, label: 'Num', color: '#A855F7' },
  ]
  return (
    <div className="da-profile da-grain om-side" style={{ ['--da-accent' as string]: accent, position: 'relative', background: dark ? '#1e1e1e' : 'white', boxShadow: 'var(--elevation-md)' }}>
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(to top left, ${accent}${dark ? '3d' : '2b'}, transparent 70%)`, pointerEvents: 'none' }} />
      <div className="om-in" style={{ position: 'relative', padding: '24px 22px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center' }}>
        <div style={{ position: 'relative' }}>
          <LevelBadge userId={sellerId} accent={accent} avatarClassName="profile-avatar-halo">
            <img src={src} width={80} height={80} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} alt={name} />
          </LevelBadge>
          <div style={{ position: 'absolute', bottom: 2, right: 2 }}><OnlineIndicator lastSeen={p?.last_seen ?? null} size={16} /></div>
        </div>
        <h1 className={p?.is_donor ? 'holo-name' : ''} style={{ margin: 0 }}>{name}</h1>
        <TradeReputation userId={sellerId} />
        <FollowCounts userId={sellerId} onOpenList={() => {}} />
        <div className="om-btns" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' }}>
          {p?.instagram && <a href={`https://instagram.com/${p.instagram.replace('@', '')}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: '50%', color: '#E1306C', background: dark ? '#2a1a20' : '#fce4ec' }}><InstagramIcon size={15} /></a>}
          {p?.twitter && <a href={`https://x.com/${p.twitter.replace('@', '')}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: '50%', color: dark ? '#e0e0e0' : '#121212', background: dark ? '#1a1a1a' : '#f0f0f0' }}><XIcon size={13} /></a>}
          {p?.discord && <button type="button" title={p.discord} onClick={() => { navigator.clipboard.writeText(p.discord!).then(() => toast.success(T('pseudoDiscordCopie')), () => {}) }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: '50%', border: 'none', color: '#5865F2', background: dark ? '#1a1c33' : '#eef0ff', cursor: 'pointer' }}><DiscordIcon size={15} /></button>}
          <Link href={`/messages?to=${sellerId}`} style={{ fontSize: 12, fontWeight: 700, color: 'white', background: accent, padding: '5px 12px', borderRadius: 20, textDecoration: 'none' }}>Message</Link>
          <FollowButton targetUserId={sellerId} accent={accent} />
        </div>
        {p?.bio && <p style={{ fontSize: 13, margin: 0, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{p.bio}</p>}
        <div className="om-bottom" style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        {/* les figurines poussent vers le haut depuis leur ligne de base : on réserve la place au-dessus (seulement si le joueur en a) */}
        <div className="om-bob"><div style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}><PcBobbles pcs={p?.pcs} ownerId={sellerId} maxHeight={narrow ? 70 : 120} /></div></div>
        <div className="om-statsrow" style={{ display: 'grid', gridTemplateColumns: `repeat(${nums.filter(n => n.val != null).length || 1}, 1fr)`, width: '100%', borderTop: '1px solid rgba(255,255,255,.28)', paddingTop: 12 }}>
          {nums.filter(n => n.val != null).map((n, i) => (
            <div key={n.label} style={{ textAlign: 'center', minWidth: 0, borderLeft: i ? '1px solid rgba(255,255,255,.22)' : 'none' }}>
              <div className="da-num" style={{ fontSize: 22, fontWeight: 900, color: n.color || accent, lineHeight: 1 }}>{Number(n.val).toLocaleString(currentLocale())}</div>
              <div style={{ fontSize: 9, fontWeight: 700, color: '#999', textTransform: 'uppercase', marginTop: 2 }}>{n.label}</div>
            </div>
          ))}
        </div>
        <Link href={`/galerie/${p?.slug || sellerId}`} target="_blank" style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.12em', textTransform: 'uppercase', marginTop: 4 }}>{T('voirSaGalerie')}</Link>
        </div>
      </div>
    </div>
  )
}

// Offre de prix (acheteur) : on choisit UNE ou PLUSIEURS cartes à vendre chez ce membre et on propose un prix pour le tout (boutons -5 / -10 / -15 %, ou prix libre).
// Aucun paiement : si le vendeur accepte, la suite (envoi, règlement) se passe entre membres.
export default function OfferModal({ sellerId, sellerName, presetCardId, onClose, onCreated }: {
  sellerId: string; sellerName: string; presetCardId?: string; dark?: boolean; onClose: () => void; onCreated: () => void
}) {
  const T = useT()
  const [cards, setCards] = useState<SellerCard[] | null>(null)
  const [picked, setPicked] = useState<string[]>(presetCardId ? [presetCardId] : [])
  const [price, setPrice] = useState('')
  const [discount, setDiscount] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const { data } = await supabase.from('cartes_manuelles')
        .select('id, nom, annee, marque, image_recto, prix_vente')
        .eq('user_id', sellerId).eq('disponible_vente', true).or('vendue.is.null,vendue.eq.false')
        .order('created_at', { ascending: false }).limit(200)
      if (!cancelled) setCards(((data as SellerCard[]) || []).filter(c => c.prix_vente != null))
    })()
    return () => { cancelled = true }
  }, [sellerId])

  const chosen = useMemo(() => (cards || []).filter(c => picked.includes(c.id)), [cards, picked])
  const total = useMemo(() => round2(chosen.reduce((s, c) => s + Number(c.prix_vente), 0)), [chosen])

  // une remise choisie suit la sélection (le prix est recalculé si on ajoute / retire une carte)
  useEffect(() => { if (discount != null && total > 0) setPrice(asInput(total * (1 - discount / 100))) }, [total, discount])

  const toggle = (id: string) => setPicked(p => p.includes(id) ? p.filter(x => x !== id) : p.length >= MAX_LOT ? (toast.error(T('cartesMaximumParOffre', { v0: MAX_LOT })), p) : [...p, id])
  const applyDiscount = (d: number) => {
    if (!total) { toast.error(T('choisisDAbordUne')); return }
    if (discount === d) { setDiscount(null); setPrice(asInput(total)); return }   // re-clic : la remise s'enlève, le prix complet revient
    setDiscount(d); setPrice(asInput(total * (1 - d / 100)))
  }

  const sub: React.CSSProperties = { color: 'var(--text2, #9aa6bb)' }
  const head: React.CSSProperties = { fontWeight: 800, fontSize: 'var(--fs-xs)', letterSpacing: '.08em', textTransform: 'uppercase', margin: '0 0 var(--sp-2)', ...sub }
  const p = parsePrice(price)

  const submit = async () => {
    if (!chosen.length) { toast.error(T('choisisAuMoinsUne')); return }
    if (p == null) { toast.error(T('indiqueUnPrixValide')); return }
    if (p >= total) { toast.error(T('tonOffreDoitEtre', { v0: fmtPrice(total) })); return }
    setBusy(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/offers', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token ?? ''}` }, body: JSON.stringify({ sellerId, cardId: chosen[0].id, cardIds: chosen.map(c => c.id), price: p, message }) })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(json.error || T('envoiImpossible')); setBusy(false); return }
      toast.success(chosen.length > 1 ? T('offreGroupeeEnvoyee') : T('offreEnvoyee'))
      onCreated()
    } catch { toast.error(T('connexionImpossibleReessaie')); setBusy(false) }
  }

  return (
    <ModalShell title={T('offreA', { v0: sellerName })} onClose={onClose} maxWidth={620} side={<SellerWindow sellerId={sellerId} fallbackName={sellerName} />}
      footer={<>
        <button type="button" onClick={submit} disabled={busy || !chosen.length} className="btn-main btn-primary">{busy ? T('envoi') : chosen.length > 1 ? T('envoyerLOffreCartes', { v0: chosen.length }) : T('envoyerLOffre')}</button>
        <button type="button" onClick={onClose} disabled={busy} className="da-confirm-btn">{T('annuler')}</button>
      </>}>
      <div className="om-main">
        <div>
          <p className="om-intro" style={{ fontSize: 'var(--fs-sm)', margin: '0 0 var(--sp-4)', lineHeight: 1.5, ...sub }}>{T('choisisUneOuPlusieurs', { v0: sellerName, v1: OFFER_TTL_HOURS })}</p>

          <div style={head}>{T('step1')}{chosen.length > 0 && <span style={{ color: '#2f6bff' }}>{T(chosen.length > 1 ? 'chosenN' : 'chosen1', { n: chosen.length })}</span>}</div>
          {cards === null ? <div style={{ fontSize: 'var(--fs-sm)', ...sub }}>{T('chargement')}</div> : cards.length === 0 ? (
            <div style={{ fontSize: 'var(--fs-sm)', ...sub }}>{T('ceMembreNA')}</div>
          ) : (
            <div className="om-cards">
              {cards.map(c => {
                const on = picked.includes(c.id)
                return (
                  <button key={c.id} type="button" className={`om-tile${on ? ' on' : ''}`} onClick={() => toggle(c.id)} aria-pressed={on} title={c.nom}>
                    {c.image_recto ? <img src={c.image_recto} alt="" /> : <div className="om-ph" />}
                    <span className="om-ck">✓</span>
                    <span className="om-pr">{fmtPrice(Number(c.prix_vente))}</span>
                    <span className="om-nm">{c.nom}</span>
                  </button>
                )
              })}
            </div>
          )}
          {chosen.length > 0 && (
            <div className="om-total"><span>{T('askingPrice')}{chosen.length > 1 ? T('cartes', { v0: chosen.length }) : ''}</span><b>{fmtPrice(total)}</b></div>
          )}

          <div style={{ ...head, marginTop: 'var(--sp-4)' }}>{T('step2')}{chosen.length > 1 ? T('pourLeTout') : ''}</div>
          <div className="om-disc" role="group" aria-label={T('quickDiscount')}>
            {DISCOUNTS.map(d => (
              <button key={d} type="button" className={discount === d ? 'on' : ''} onClick={() => applyDiscount(d)}>−{d} %</button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 'var(--sp-2)', alignItems: 'center' }}>
            <input inputMode="decimal" value={price} onChange={e => { setPrice(e.target.value); setDiscount(null) }} placeholder={total ? T('tonPrixMoinsDe', { v0: fmtPrice(total) }) : T('prixEn')} aria-label={T('prixProposeEnEuros')} style={{ flex: 1 }} />
            <span style={{ fontWeight: 800 }}>€</span>
          </div>
          {p != null && total > 0 && p < total && (
            <div style={{ fontSize: 'var(--fs-xs)', marginTop: 6, ...sub }}>{T('soitDeMoinsQue', { v0: Math.round((1 - p / total) * 100) })}</div>
          )}
          <input value={message} onChange={e => setMessage(e.target.value.slice(0, 300))} placeholder={T('unPetitMotFacultatif')} aria-label={T('messageAuVendeur')} style={{ marginTop: 'var(--sp-2)' }} />
        </div>
      </div>
    </ModalShell>
  )
}
