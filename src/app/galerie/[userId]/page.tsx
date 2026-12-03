import type { Metadata } from 'next'
import { cache, Suspense } from 'react'
import { redirect } from 'next/navigation'
import GalerieClient from './GalerieClient'
import { resolveProfileBySlugParam, canonicalProfileSlug } from '@/lib/resolveProfileSlug'
import { createServerClient } from '@/lib/supabaseServer'
import { PROFILE_COLUMNS } from '@/lib/profileColumns'

// Sans timeout sur ce client, un hang Supabase (incident externe ou
// connexion coupee sans RST) bloquait le rendu de CETTE page jusqu'au kill
// dur de la fonction serverless Vercel a 300s -- observe en prod les
// 2026-10-24/25 : 5959 "Task timed out after 300 seconds" en 16h sur
// /galerie/[userId], le point le plus chaud de tout le site. Voir
// src/lib/supabaseServer.ts.
const supabase = createServerClient()

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Résout le paramètre de route (UUID, pseudo court, ou slug complet avec
// suffixe — voir src/lib/resolveProfileSlug.ts) vers l'UUID réel une seule
// fois, ici, avant que quoi que ce soit d'autre ne s'en serve. Bug trouvé en
// testant le partage par QR : GalerieClient utilisait le userId brut (donc le
// slug tel quel) pour filtrer ses requêtes user_id — une UUID column ne
// matche jamais une chaîne de type slug, donc toute visite via une URL en
// slug affichait une galerie vide et rendait les actions (suppression,
// bascule privé, renommage de tag...) silencieusement no-op. En résolvant
// ici et en ne passant que l'UUID en aval, tout le composant redevient
// correct sans devoir traquer chaque usage individuellement.
//
// Enveloppé avec React cache() : generateMetadata() et GaleriePage() appellent
// tous les deux resolveUserId() pour la MÊME visite, ce qui refaisait la même
// requête DB deux fois par chargement de page. cache() ne mémorise le résultat
// que pour la durée de cette unique requête (pas de persistance entre deux
// visites, pas d'ISR) -- aucune donnée n'est jamais réutilisée d'un chargement
// à l'autre, la page reste aussi réactive/à jour qu'avant. Ça élimine juste
// l'aller-retour DB en double.
const resolveUserId = cache(async (rawUserId: string): Promise<string> => {
  const profile = await resolveProfileBySlugParam(supabase, rawUserId)
  return profile?.id || rawUserId
})

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ userId: string }>
  searchParams: Promise<{ card?: string }>
}): Promise<Metadata> {
  const { userId: rawUserId } = await params
  const { card } = await searchParams
  const cardUrl = card ? decodeURIComponent(card) : null
  const userId = await resolveUserId(rawUserId)

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, avatar_url')
    .eq('id', userId)
    .single()
  const name = profile?.display_name || 'Collectionneur'

  if (cardUrl) {
    // Cherche dans les cartes manuelles (cartes CSV n'y sont pas — on affiche quand même l'image)
    const { data: cardRow } = await supabase
      .from('cartes_manuelles')
      .select('nom, marque, collection, annee')
      .eq('user_id', userId)
      .eq('image_recto', cardUrl)
      .maybeSingle()

    const cardName = cardRow?.nom || `Carte de ${name}`
    const cardDesc = cardRow
      ? [cardRow.marque, cardRow.collection, cardRow.annee].filter(Boolean).join(' · ')
      : `Collection de ${name} sur Memorabilius`

    return {
      title: `${cardName} | Memorabilius`,
      description: cardDesc,
      openGraph: {
        title: cardName,
        description: cardDesc,
        images: [{ url: cardUrl, width: 400, height: 560, alt: cardName }],
      },
      twitter: {
        card: 'summary_large_image',
        title: cardName,
        description: cardDesc,
        images: [cardUrl],
      },
    }
  }

  return {
    title: `Galerie de ${name} | Memorabilius`,
    description: `Découvrez la collection de cartes de sport de ${name} sur Memorabilius.`,
    openGraph: {
      title: `Galerie de ${name} | Memorabilius`,
      description: `Découvrez la collection de cartes de sport de ${name}.`,
      // openGraph.images omis → Next.js utilise opengraph-image.tsx (1200×630)
    },
    twitter: {
      card: 'summary_large_image',
      title: `Galerie de ${name} | Memorabilius`,
      description: `Découvrez la collection de cartes de sport de ${name}.`,
    },
  }
}

export interface PreviewCard { id: string; image_recto: string; is_horizontal: boolean; thumb?: string }

// Aperçu purement visuel affiché pendant le chargement réel côté client (voir
// GalerieClient) — seul but : donner quelque chose à regarder plus tôt, sans
// toucher à la logique de chargement/tri/filtres existante qui reste seule
// source de vérité. Volontairement absent pour les galeries encore basées sur
// un CSV externe (ordre différent, imprévisible sans parser le CSV côté serveur).
//
// Note : PreviewCard est dupliqué (structure identique) côté GalerieClient
// plutôt qu'importé, pour garder ce composant client autonome. userId est
// déjà résolu (UUID) à ce stade.
const HEADER_FIELDS = ['id', 'slug', 'display_name', 'avatar_url', 'bio', 'instagram', 'twitter', 'discord', 'is_donor', 'titre_special',
  'favorite_team', 'favorite_teams', 'created_at', 'last_seen', 'stats_total', 'stats_rc', 'stats_auto', 'stats_patch', 'stats_num', 'pcs',
  'galerie_theme', 'galerie_cadre', 'galerie_fond_cartes', 'couleur_bordure', 'page_banner', 'page_bg', 'page_frame_color', 'page_name_color',
  'page_pattern', 'collection_focus', 'lien_csv', 'lien_logo', 'is_demo']

// Le profil et le Grail Wall partent avec la page : l'en-tête a tout de suite sa taille finale (avant, il grandissait après coup et poussait tout vers le bas).
async function fetchInitialPreview(userId: string): Promise<{ cards: PreviewCard[]; grail: PreviewCard[]; profile: Record<string, unknown> | null }> {
  const empty = { cards: [], grail: [], profile: null }
  try {
    // Profil et listes demandés EN MÊME TEMPS (avant : le profil d'abord, puis le reste = un aller-retour de plus avant d'envoyer la page).
    // Pour une galerie basée sur un CSV externe (rare) ces listes sont demandées pour rien, c'est sans conséquence.
    const [{ data: profile }, { data: privateRows }, { data: rows }, { data: grailRows }] = await Promise.all([
      supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', userId).single(),
      supabase.from('cartes_privees').select('card_key').eq('user_id', userId),
      (async () => {
        const q = (cols: string) => supabase.from('cartes_manuelles').select(cols).eq('user_id', userId).not('image_recto', 'is', null).order('position', { ascending: true }).limit(80)
        const r = await q('id, image_recto, is_horizontal, position, image_recto_thumb')
        return r.error ? await q('id, image_recto, is_horizontal, position') : r
      })(),
      supabase.from('grail_cards').select('card_key').eq('user_id', userId).order('position').limit(5),
    ])
    if (!profile) return empty
    // Seuls les champs affichés dans l'en-tête sont recopiés dans la page (liste fermée) : jamais l'e-mail ni les réglages personnels,
    // ni l'ordre des cartes (jusqu'à 400 Ko). Le navigateur relit le profil de toute façon.
    const publicProfile = Object.fromEntries(HEADER_FIELDS.map(k => [k, (profile as Record<string, unknown>)[k]]).filter(([, v]) => v !== undefined))
    if (profile.lien_csv) return { cards: [], grail: [], profile: publicProfile }
    const privateSet = new Set((privateRows || []).map((r: any) => r.card_key))

    let candidates = (rows || []).filter((r: any) => !privateSet.has(r.image_recto))

    const galleryOrder: string[] = profile.gallery_order || []
    if (galleryOrder.length > 0) {
      const orderMap = new Map(galleryOrder.map((key, idx) => [key, idx]))
      candidates = [...candidates].sort((a: any, b: any) =>
        (orderMap.get(a.id) ?? 99999) - (orderMap.get(b.id) ?? 99999))
    }

    const cards: PreviewCard[] = candidates.slice(0, 24)
      .map((r: any) => ({ id: r.id, image_recto: r.image_recto, is_horizontal: !!r.is_horizontal, thumb: r.image_recto_thumb || undefined }))

    const grailKeys = (grailRows || []).map((r: any) => r.card_key).filter((k: string) => !privateSet.has(k))
    let grail: PreviewCard[] = []
    if (grailKeys.length > 0) {
      const q = (cols: string) => supabase.from('cartes_manuelles').select(cols).in('image_recto', grailKeys)
      let r = await q('id, image_recto, is_horizontal, image_recto_thumb')
      if (r.error) r = await q('id, image_recto, is_horizontal')
      const grailCardRows = r.data
      const byKey = new Map((grailCardRows || []).map((r: any) => [r.image_recto, r]))
      grail = grailKeys
        .map(k => byKey.get(k))
        .filter(Boolean)
        .map((r: any) => ({ id: r.id, image_recto: r.image_recto, is_horizontal: !!r.is_horizontal, thumb: r.image_recto_thumb || undefined }))
    }

    return { cards, grail, profile: publicProfile }
  } catch {
    return empty
  }
}

export default async function GaleriePage({
  params, searchParams,
}: {
  params: Promise<{ userId: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { userId: rawUserId } = await params
  const userId = await resolveUserId(rawUserId)

  // Toute visite via l'UUID brut OU le slug complet avec suffixe (ancien lien,
  // notification, favori, partage...) bascule automatiquement vers l'URL la plus
  // lisible possible : le pseudo seul ("tched69") quand il ne désigne qu'un profil,
  // sinon le slug complet ("tched69-75b2") pour désambiguïser. Plutôt que de
  // traquer chaque endroit du code qui construit encore un lien en UUID/slug long,
  // on corrige la barre d'adresse une bonne fois pour toutes ici.
  if (UUID_RE.test(rawUserId) || /-[0-9a-f]{4}$/i.test(rawUserId)) {
    const { data: profile } = await supabase.from('profiles').select('slug').eq('id', userId).single()
    const canonical = profile?.slug ? await canonicalProfileSlug(supabase, profile.slug) : null
    if (canonical && canonical !== rawUserId) {
      const sp = await searchParams
      const qs = new URLSearchParams()
      for (const [k, v] of Object.entries(sp)) {
        if (v == null) continue
        if (Array.isArray(v)) v.forEach(x => qs.append(k, x))
        else qs.set(k, v)
      }
      const suffix = qs.toString()
      redirect(`/galerie/${canonical}${suffix ? `?${suffix}` : ''}`)
    }
  }

  const { cards: initialCards, grail: initialGrailCards, profile: initialProfile } = await fetchInitialPreview(userId)
  return (
    <Suspense fallback={<div style={{ padding: '80px 20px', textAlign: 'center', color: '#999', fontSize: 14 }}>Chargement de la galerie…</div>}>
      <GalerieClient userId={userId} initialCards={initialCards} initialGrailCards={initialGrailCards} initialProfile={initialProfile} initialNoel={new Date().getMonth() === 11} />
    </Suspense>
  )
}
