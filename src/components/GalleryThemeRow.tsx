'use client'
import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import { GALLERY_THEMES, isGalleryTheme, favoriteTeamColors, type GalleryThemeId } from '@/lib/galleryThemes'
import GalleryThemePicker from '@/components/GalleryThemePicker'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  enregistrementImpossibleLaMigration: ['Enregistrement impossible (la migration du thème est-elle passée ?)', 'Cannot save (did the theme migration run?)', 'Speichern nicht möglich (wurde die Theme-Migration ausgeführt?)', 'No se puede guardar (¿se ejecutó la migración del tema?)', 'Impossibile salvare (la migrazione del tema è stata eseguita?)'],
  themeEnregistre: ['Thème enregistré.', 'Theme saved.', 'Thema gespeichert.', 'Tema guardado.', 'Tema salvato.'],
  aucun: ['Aucun', 'None', 'Keines', 'Ninguno', 'Nessuno'],
  themeDeMaGalerie: ['Thème de ma galerie', 'My gallery theme', 'Thema meiner Galerie', 'Tema de mi galería', 'Tema della mia galleria'],
  leFondDeTa: ['Le fond de ta galerie, vu aussi par tes visiteurs : bois, marbre, tapis, néon, ardoise, parquet, ou les couleurs de ton équipe favorite. Actuel :', 'Your gallery’s background, also seen by your visitors: wood, marble, carpet, neon, slate, parquet, or your favourite team’s colours. Current:', 'Der Hintergrund deiner Galerie, den auch deine Besucher sehen: Holz, Marmor, Teppich, Neon, Schiefer, Parkett oder die Farben deines Lieblingsteams. Aktuell:', 'El fondo de tu galería, que también ven tus visitantes: madera, mármol, alfombra, neón, pizarra, parqué o los colores de tu equipo favorito. Actual:', 'Lo sfondo della tua galleria, visto anche dai tuoi visitatori: legno, marmo, tappeto, neon, ardesia, parquet o i colori della tua squadra preferita. Attuale:'],
  choisir: ['🎨 Choisir', '🎨 Choose', '🎨 Auswählen', '🎨 Elegir', '🎨 Scegli'],
})
type TFn = ReturnType<typeof useT>

// Réglage « Thème de ma galerie » (page Paramètres) : même choix que le bouton 🎨 de la galerie, enregistré sur le profil.
export default function GalleryThemeRow({ row, rowLabel, rowSub }: { row: CSSProperties; rowLabel: CSSProperties; rowSub: CSSProperties }) {
  const T = useT()
  const [uid, setUid] = useState<string | null>(null)
  const [saved, setSaved] = useState<GalleryThemeId | null>(null)
  const [team, setTeam] = useState<[string, string] | null>(null)
  const [open, setOpen] = useState(false)
  const [pick, setPick] = useState<GalleryThemeId | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || cancelled) return
      setUid(user.id)
      const { data } = await supabase.from('profiles').select('galerie_theme, favorite_teams').eq('id', user.id).maybeSingle()
      if (cancelled || !data) return
      const t: unknown = (data as { galerie_theme?: unknown }).galerie_theme
      setSaved(isGalleryTheme(t) ? t : null)
      setTeam(favoriteTeamColors((data as { favorite_teams?: string[] }).favorite_teams))
    })()
    return () => { cancelled = true }
  }, [])

  if (!uid) return null
  const save = async () => {
    setSaving(true)
    const { error } = await supabase.from('profiles').update({ galerie_theme: pick }).eq('id', uid)
    setSaving(false)
    if (error) { toast.error(T('enregistrementImpossibleLaMigration')); return }
    setSaved(pick); setOpen(false); toast.success(T('themeEnregistre'))
  }
  const label = saved ? GALLERY_THEMES.find(t => t.id === saved)?.label : T('aucun')
  return (
    <div style={{ ...row, alignItems: 'flex-start' }}>
      <div>
        <div style={rowLabel}>{T('themeDeMaGalerie')}</div>
        <div style={rowSub}>{T('leFondDeTa')} <b>{label}</b>.</div>
      </div>
      <button type="button" className="da-confirm-btn" onClick={() => { setPick(saved); setOpen(true) }}>{T('choisir')}</button>
      {open && <GalleryThemePicker value={pick} teamColors={team} onPreview={setPick} onSave={save} saving={saving} onClose={() => setOpen(false)} />}
    </div>
  )
}
