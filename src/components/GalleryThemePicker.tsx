'use client'
import { GALLERY_THEMES, teamBackground, type GalleryThemeId } from '@/lib/galleryThemes'
import { ballStyle } from '@/lib/ballThemes'
import ModalShell from '@/components/ModalShell'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  themeDeMaGalerie: ['🎨 Thème de ma galerie', '🎨 My gallery theme', '🎨 Thema meiner Galerie', '🎨 Tema de mi galería', '🎨 Tema della mia galleria'],
  enregistrer: ['Enregistrer', 'Save', 'Speichern', 'Guardar', 'Salva'],
  annuler: ['Annuler', 'Cancel', 'Abbrechen', 'Cancelar', 'Annulla'],
  aucun: ['Aucun', 'None', 'Keines', 'Ninguno', 'Nessuno'],
  choisisUneEquipeFavorite: [' (choisis une équipe favorite dans ton profil)', ' (choose a favourite team in your profile)', ' (wähle in deinem Profil ein Lieblingsteam)', ' (elige un equipo favorito en tu perfil)', ' (scegli una squadra preferita nel tuo profilo)'],
  lesVisiteursDeTa: ['Les visiteurs de ta galerie verront ce fond. Tes cartes ne sont jamais modifiées.', 'Visitors to your gallery will see this background. Your cards are never modified.', 'Besucher deiner Galerie sehen diesen Hintergrund. Deine Karten werden nie verändert.', 'Los visitantes de tu galería verán este fondo. Tus cartas nunca se modifican.', 'I visitatori della tua galleria vedranno questo sfondo. Le tue carte non vengono mai modificate.'],
})
type TFn = ReturnType<typeof useT>

// Choix du thème de la galerie depuis Paramètres : choix + « Enregistrer » (la galerie n'est pas derrière, donc pas d'aperçu en direct ici).
export default function GalleryThemePicker({ value, teamColors, onPreview, onSave, onClose, saving }: {
  value: GalleryThemeId | null; teamColors?: [string, string] | null; onPreview: (t: GalleryThemeId | null) => void; onSave: () => void; onClose: () => void; saving: boolean
}) {
  const T = useT()
  return (
    <ModalShell title={T('themeDeMaGalerie')} onClose={onClose} variant="sheet" maxWidth={760}
      footer={<>
        <button type="button" className="btn-main btn-primary" onClick={onSave} disabled={saving}>{saving ? 'Enregistrement…' : T('enregistrer')}</button>
        <button type="button" className="da-confirm-btn" onClick={onClose}>{T('annuler')}</button>
      </>}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8 }}>
        <button type="button" onClick={() => onPreview(null)} style={{ height: 64, border: `3px solid ${value === null ? '#ffd84d' : '#3a4a8a'}`, background: '#0a0f24', color: '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>{T('aucun')}</button>
        {GALLERY_THEMES.map(t => (
          <button key={t.id} type="button" onClick={() => onPreview(t.id)} className="gtheme-bg" data-gtheme={t.id} data-swatch="1"
            style={{ ...(t.id === 'equipe' && teamColors ? { background: teamBackground(teamColors) } : ballStyle(t.id)), position: 'relative', height: 64, border: `3px solid ${value === t.id ? '#ffd84d' : '#3a4a8a'}`, color: '#fff', fontWeight: 800, fontSize: 12, cursor: 'pointer', textShadow: '0 1px 4px #000', display: 'flex', alignItems: 'flex-end', padding: 6, textAlign: 'left' }}>
            {t.label}{t.id === 'equipe' && !teamColors ? T('choisisUneEquipeFavorite') : ''}
          </button>
        ))}
      </div>
      <p style={{ fontSize: 12, color: 'var(--text2, #9aa6bb)', margin: '12px 0 0' }}>{T('lesVisiteursDeTa')}</p>
    </ModalShell>
  )
}
