'use client'
// Compare ma galerie avec celle d'un autre membre : ce que j'ai et qu'il cherche, ce qu'il a et que je cherche, et les cartes en commun.
import { use, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { currentLocale } from '@/lib/uiLocale'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  thisMember: ['Ce membre', 'This member', 'Dieses Mitglied', 'Este miembro', 'Questo membro'],
  ceMembreEstIntrouvable: ['Ce membre est introuvable.', 'This member cannot be found.', 'Dieses Mitglied wurde nicht gefunden.', 'Este miembro no se encuentra.', 'Questo membro non è stato trovato.'],
  cEstTaPropre: ['C’est ta propre galerie : choisis un autre membre à comparer.', 'This is your own gallery: pick another member to compare.', 'Das ist deine eigene Galerie: Wähle ein anderes Mitglied zum Vergleichen.', 'Esta es tu propia galería: elige otro miembro para comparar.', 'Questa è la tua galleria: scegli un altro membro da confrontare.'],
  laComparaisonAEchoue: ['La comparaison a échoué, réessaie dans un instant.', 'The comparison failed, try again in a moment.', 'Der Vergleich ist fehlgeschlagen, versuche es gleich noch einmal.', 'La comparación falló, inténtalo de nuevo en un momento.', 'Il confronto non è riuscito, riprova tra un momento.'],
  retourALAnnuaire: ['Retour à l’annuaire', 'Back to the directory', 'Zurück zum Verzeichnis', 'Volver al directorio', 'Torna all’elenco'],
  comparaisonEnCoursJusqu: ['Comparaison en cours… (jusqu’à quelques secondes pour de grosses collections)', 'Comparing… (up to a few seconds for large collections)', 'Vergleich läuft… (bei großen Sammlungen bis zu einigen Sekunden)', 'Comparando… (hasta unos segundos para colecciones grandes)', 'Confronto in corso… (fino a qualche secondo per collezioni grandi)'],
  comparerAvec: ['Comparer avec', 'Compare with', 'Vergleichen mit', 'Comparar con', 'Confronta con'],
  voirSaGalerie: ['Voir sa galerie', 'See their gallery', 'Seine Galerie ansehen', 'Ver su galería', 'Vedi la sua galleria'],
  taGalerieCartesLa: ['Ta galerie : {v0} cartes · la sienne : {v1} cartes (cartes privées exclues).', 'Your gallery: {v0} cards · theirs: {v1} cards (private cards excluded).', 'Deine Galerie: {v0} Karten · seine: {v1} Karten (private Karten ausgenommen).', 'Tu galería: {v0} cartas · la suya: {v1} cartas (cartas privadas excluidas).', 'La tua galleria: {v0} carte · la sua: {v1} carte (carte private escluse).'],
  tuAsIlCherche: ['Tu as, il cherche', 'You have, they want', 'Du hast, er sucht', 'Tú tienes, él busca', 'Tu hai, lui cerca'],
  tesCartesQuiCorrespondent: ['Tes cartes qui correspondent à la wishlist de {v0} : de quoi lui proposer un échange.', 'Your cards matching {v0}’s wishlist: something to propose a trade with.', 'Deine Karten, die zur Wunschliste von {v0} passen: etwas, womit du einen Tausch vorschlagen kannst.', 'Tus cartas que coinciden con la wishlist de {v0}: algo con lo que proponerle un intercambio.', 'Le tue carte che corrispondono alla wishlist di {v0}: qualcosa con cui proporgli uno scambio.'],
  aucuneDeTesCartes: ['Aucune de tes cartes ne correspond à sa wishlist.', 'None of your cards match their wishlist.', 'Keine deiner Karten passt zu seiner Wunschliste.', 'Ninguna de tus cartas coincide con su wishlist.', 'Nessuna delle tue carte corrisponde alla sua wishlist.'],
  ilATuCherches: ['Il a, tu cherches', 'They have, you want', 'Er hat, du suchst', 'Él tiene, tú buscas', 'Lui ha, tu cerchi'],
  sesCartesQuiCorrespondent: ['Ses cartes qui correspondent à ta wishlist{v0}.', 'Their cards matching your wishlist{v0}.', 'Seine Karten, die zu deiner Wunschliste passen{v0}.', 'Sus cartas que coinciden con tu wishlist{v0}.', 'Le sue carte che corrispondono alla tua wishlist{v0}.'],
  aucuneDeSesCartes: ['Aucune de ses cartes ne correspond à ta wishlist.', 'None of their cards match your wishlist.', 'Keine seiner Karten passt zu deiner Wunschliste.', 'Ninguna de sus cartas coincide con tu wishlist.', 'Nessuna delle sue carte corrisponde alla tua wishlist.'],
  cartesIdentiquesDansVos: ['Cartes identiques dans vos deux galeries.', 'Identical cards in both your galleries.', 'Identische Karten in euren beiden Galerien.', 'Cartas idénticas en vuestras dos galerías.', 'Carte identiche nelle vostre due gallerie.'],
  aucuneCarteIdentiquePour: ['Aucune carte identique pour le moment.', 'No identical card for now.', 'Vorerst keine identische Karte.', 'Ninguna carta idéntica por ahora.', 'Nessuna carta identica per ora.'],
  seulesLesCartesQui: ['Seules les cartes qui correspondent sont affichées : la wishlist complète de l’autre membre reste privée.', 'Only matching cards are shown: the other member’s full wishlist stays private.', 'Es werden nur passende Karten angezeigt: Die vollständige Wunschliste des anderen Mitglieds bleibt privat.', 'Solo se muestran las cartas que coinciden: la wishlist completa del otro miembro sigue siendo privada.', 'Vengono mostrate solo le carte corrispondenti: la wishlist completa dell’altro membro resta privata.'],
})
type TFn = ReturnType<typeof useT>

type C = { id: string; nom: string; annee: string | null; marque: string | null; collection: string | null; variation: string | null; num: string | null; image: string | null }
type Result = {
  friend: { id: string; display_name: string | null; avatar_url: string | null; slug: string | null }
  counts: { mine: number; theirs: number; myWishlist: number }
  iHave: C[]; iHaveTotal: number; theyHave: C[]; theyHaveTotal: number; common: C[]; commonTotal: number
}

function Tile({ c }: { c: C }) {
  return (
    <div className="da-cmp-tile">
      {c.image
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={c.image} alt={c.nom} loading="lazy" />
        : <div className="da-cmp-ph">?</div>}
      <div className="da-cmp-n">{c.nom}</div>
      <div className="da-cmp-s">{[c.annee, c.marque, c.collection, c.variation].filter(Boolean).join(' · ')}</div>
    </div>
  )
}

function Section({ title, hint, list, total, empty }: { title: string; hint: string; list: C[]; total: number; empty: string }) {
  return (
    <section className="da-cmp-sec">
      <div className="da-cmp-head"><h2>{title}</h2><span className="da-cmp-count">{total}</span></div>
      <p className="da-cmp-hint">{hint}</p>
      {list.length === 0 ? <div className="da-cmp-empty">{empty}</div> : (
        <div className="da-cmp-grid">{list.map(c => <Tile key={c.id} c={c} />)}</div>
      )}
      {total > list.length && <p className="da-cmp-hint">… et {total - list.length} autre{total - list.length > 1 ? 's' : ''}.</p>}
    </section>
  )
}

export default function ComparerPage({ params }: { params: Promise<{ friend: string }> }) {
  const T = useT()
  const { friend } = use(params)
  const router = useRouter()
  const [res, setRes] = useState<Result | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    let alive = true
    ;(async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.replace('/connexion'); return }
      try {
        const r = await fetch(`/api/comparer?friend=${encodeURIComponent(friend)}`, { headers: { Authorization: `Bearer ${session.access_token}` } })
        const d = await r.json().catch(() => ({}))
        if (!alive) return
        if (r.status === 404) setErr(T('ceMembreEstIntrouvable'))
        else if (r.status === 400) setErr(T('cEstTaPropre'))
        else if (!r.ok) setErr(T('laComparaisonAEchoue'))
        else setRes(d as Result)
      } catch { if (alive) setErr(T('laComparaisonAEchoue')) }
    })()
    return () => { alive = false }
  }, [friend, router])

  if (err) return <main className="da-cmp"><h1>Comparer</h1><p>{err}</p><Link href="/annuaire" style={{ textDecoration: 'underline' }}>{T('retourALAnnuaire')}</Link></main>
  if (!res) return <main className="da-cmp"><h1>Comparer</h1><div className="da-cmp-load"><div className="sk" /><div className="sk" /><div className="sk" />{T('comparaisonEnCoursJusqu')}</div></main>

  const name = res.friend.display_name || T('thisMember')
  return (
    <main className="da-cmp">
      <div className="da-cmp-top">
        {res.friend.avatar_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={res.friend.avatar_url} alt="" width={52} height={52} className="da-cmp-av" />
        )}
        <div style={{ minWidth: 0 }}>
          <div className="da-cmp-kicker">{T('comparerAvec')}</div>
          <h1>{name}</h1>
        </div>
        <Link href={`/galerie/${res.friend.slug || res.friend.id}`} className="btn-main btn-secondary" style={{ marginLeft: 'auto', padding: '10px 16px', fontSize: 13 }}>{T('voirSaGalerie')}</Link>
      </div>
      <p className="da-cmp-hint">{T('taGalerieCartesLa', { v0: res.counts.mine.toLocaleString(currentLocale()), v1: res.counts.theirs.toLocaleString(currentLocale()) })}</p>

      <Section title={T('tuAsIlCherche')} hint={T('tesCartesQuiCorrespondent', { v0: name })} list={res.iHave} total={res.iHaveTotal} empty={T('aucuneDeTesCartes')} />
      <Section title={T('ilATuCherches')} hint={T('sesCartesQuiCorrespondent', { v0: res.counts.myWishlist === 0 ? ' (ta wishlist est vide : ajoute-y des cartes)' : '' })} list={res.theyHave} total={res.theyHaveTotal} empty={T('aucuneDeSesCartes')} />
      <Section title="En commun" hint={T('cartesIdentiquesDansVos')} list={res.common} total={res.commonTotal} empty={T('aucuneCarteIdentiquePour')} />
      <p className="da-cmp-hint" style={{ marginTop: 22 }}>{T('seulesLesCartesQui')}</p>
    </main>
  )
}
