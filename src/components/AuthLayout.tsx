'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useLang } from '@/lib/LangContext'

// 288 · Connexion et inscription plus accueillantes : un mur de vraies cartes récentes en fond (très discret), et sur grand écran
// quelques mots sur ce que le site apporte, à côté du formulaire. Même source d'images que l'accueil.
const PITCH = {
  fr: { title: 'Ta collection mérite une vraie vitrine', points: ['📷 Ta galerie gratuite : l’IA identifie tes cartes à partir d’une photo.', '🔄 Échange, vends et suis ta wishlist avec d’autres collectionneurs.', '💰 Prix eBay en direct, setlists et calendrier des sorties.'] },
  en: { title: 'Your collection deserves a real showcase', points: ['📷 Your free gallery: AI identifies your cards from a photo.', '🔄 Trade, sell and follow your wishlist with other collectors.', '💰 Live eBay prices, setlists and release calendar.'] },
  es: { title: 'Tu colección merece un verdadero escaparate', points: ['📷 Tu galería gratis: la IA identifica tus cartas a partir de una foto.', '🔄 Intercambia, vende y sigue tu wishlist con otros coleccionistas.', '💰 Precios de eBay en directo, setlists y calendario de lanzamientos.'] },
  de: { title: 'Deine Sammlung verdient eine echte Vitrine', points: ['📷 Deine kostenlose Galerie: Die KI erkennt deine Karten anhand eines Fotos.', '🔄 Tausche, verkaufe und verfolge deine Wunschliste mit anderen Sammlern.', '💰 eBay-Preise live, Setlists und Erscheinungskalender.'] },
  it: { title: 'La tua collezione merita una vera vetrina', points: ['📷 La tua galleria gratuita: l’IA identifica le tue carte da una foto.', '🔄 Scambia, vendi e segui la tua wishlist con altri collezionisti.', '💰 Prezzi eBay in diretta, setlist e calendario delle uscite.'] },
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { lang } = useLang()
  const [imgs, setImgs] = useState<string[]>([])

  useEffect(() => {
    let cancelled = false
    // Le mur n'est qu'un décor : il attend que le formulaire soit affiché et utilisable. Sur téléphone, 12 cartes différentes
    // suffisent à le remplir (24 sur grand écran). Miniatures uniquement : les photos complètes pesaient ~17 Mo.
    const load = () => {
      const unique = window.matchMedia('(max-width: 700px)').matches ? 12 : 24
      supabase.from('cartes_manuelles').select('image_recto_thumb').not('image_recto_thumb', 'is', null).neq('image_recto_thumb', '').eq('is_horizontal', false)
        .order('created_at', { ascending: false }).limit(unique)
        .then(({ data }) => {
          if (cancelled) return
          const urls = Array.from(new Set((data || []).map((r: { image_recto_thumb: string | null }) => r.image_recto_thumb).filter(Boolean))) as string[]
          setImgs(urls.sort(() => Math.random() - 0.5))
        })
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    const later = () => { timer = setTimeout(load, 600) }
    if (document.readyState === 'complete') later()
    else window.addEventListener('load', later, { once: true })
    return () => { cancelled = true; clearTimeout(timer); window.removeEventListener('load', later) }
  }, [])

  const pitch = PITCH[lang as keyof typeof PITCH] || PITCH.en

  return (
    <div className="auth-split">
      {/* Le mur couvre tout l'écran : on répète les images disponibles pour remplir la grille, quelle que soit la taille de l'écran */}
      <div className="auth-wall" aria-hidden="true">
        <div className="auth-wall-in">
          {imgs.length > 0 && Array.from({ length: 150 }, (_, i) => imgs[i % imgs.length]).map((u, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={u} alt="" loading="lazy" />
          ))}
        </div>
      </div>
      <aside className="auth-pitch">
        <h2 className="da-display">{pitch.title}</h2>
        <ul>{pitch.points.map(p => <li key={p}>{p}</li>)}</ul>
      </aside>
      <div className="auth-form">{children}</div>
    </div>
  )
}
