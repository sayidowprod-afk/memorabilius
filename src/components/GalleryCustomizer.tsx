'use client'
import { GALLERY_THEMES, teamBackground, type GalleryThemeId } from '@/lib/galleryThemes'
import { ballStyle } from '@/lib/ballThemes'
import TeamColorPicker from '@/components/TeamColorPicker'
import TeamPicker from '@/components/TeamPicker'
import ModalShell from '@/components/ModalShell'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  personnaliserMaGalerie: ['🎨 Personnaliser ma galerie', '🎨 Customize my gallery', '🎨 Meine Galerie anpassen', '🎨 Personalizar mi galería', '🎨 Personalizza la mia galleria'],
  enregistrer: ['Enregistrer', 'Save', 'Speichern', 'Guardar', 'Salva'],
  annuler: ['Annuler', 'Cancel', 'Abbrechen', 'Cancelar', 'Annulla'],
  aucun: ['Aucun', 'None', 'Keine', 'Ninguna', 'Nessuna'],
  choisisUneEquipePlus: [' (choisis une équipe plus bas)', ' (choose a team below)', ' (wähle unten ein Team)', ' (elige un equipo más abajo)', ' (scegli una squadra qui sotto)'],
  n2CouleurDeLa: ['2 · Couleur de la galerie', '2 · Gallery colour', '2 · Galeriefarbe', '2 · Color de la galería', '2 · Colore della galleria'],
  n3EquipesFavorites5: ['3 · Équipes favorites (5 maximum)', '3 · Favourite teams (5 maximum)', '3 · Lieblingsteams (maximal 5)', '3 · Equipos favoritos (5 como máximo)', '3 · Squadre preferite (massimo 5)'],
  tuVoisChaqueChangement: ['Tu vois chaque changement tout de suite sur ta galerie. Rien n’est enregistré tant que tu n’appuies pas sur « Enregistrer ». Les visiteurs verront ces choix.', 'You see every change right away on your gallery. Nothing is saved until you press “Save”. Visitors will see these choices.', 'Du siehst jede Änderung sofort in deiner Galerie. Nichts wird gespeichert, bis du auf „Speichern“ tippst. Besucher sehen diese Auswahl.', 'Ves cada cambio enseguida en tu galería. No se guarda nada hasta que pulses «Guardar». Los visitantes verán estas elecciones.', 'Vedi ogni modifica subito sulla tua galleria. Non viene salvato nulla finché non premi «Salva». I visitatori vedranno queste scelte.'],
})
type TFn = ReturnType<typeof useT>

// Personnalisation de la galerie (bouton 🎨) : fond, couleur et équipes favorites au même endroit, avec aperçu en direct sur la galerie derrière.
// Un seul « Enregistrer ». Les cartes ne sont jamais modifiées.
export default function GalleryCustomizer({ theme, onTheme, accent, onAccent, favs, onFavs, teamColors, onSave, onClose, saving }: {
  theme: GalleryThemeId | null; onTheme: (t: GalleryThemeId | null) => void
  accent: string; onAccent: (hex: string) => void
  favs: string[]; onFavs: (t: string[]) => void
  teamColors: [string, string] | null
  onSave: () => void; onClose: () => void; saving: boolean
}) {
  const T = useT()
  const head: React.CSSProperties = { fontWeight: 800, fontSize: 12, letterSpacing: '.1em', textTransform: 'uppercase', color: '#9fb0e6', margin: '16px 0 8px' }
  const hex = /^#[0-9a-fA-F]{6}$/.test(accent) ? accent : '#003DA6'
  return (
    <ModalShell title={T('personnaliserMaGalerie')} onClose={onClose} variant="sheet" maxWidth={760} backdrop={false}
      footer={<>
        <button type="button" className="btn-main btn-primary" onClick={onSave} disabled={saving}>{saving ? 'Enregistrement…' : T('enregistrer')}</button>
        <button type="button" className="da-confirm-btn" onClick={onClose}>{T('annuler')}</button>
      </>}>
        <div style={head}>1 · Fond</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8 }}>
          <button type="button" onClick={() => onTheme(null)} style={{ height: 60, border: `3px solid ${theme === null ? '#ffd84d' : '#3a4a8a'}`, background: '#0a0f24', color: '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>{T('aucun')}</button>
          {GALLERY_THEMES.map(t => (
            <button key={t.id} type="button" onClick={() => onTheme(t.id)} className="gtheme-bg" data-gtheme={t.id} data-swatch="1"
              style={{ ...(t.id === 'equipe' && teamColors ? { background: teamBackground(teamColors) } : ballStyle(t.id)), position: 'relative', height: 60, border: `3px solid ${theme === t.id ? '#ffd84d' : '#3a4a8a'}`, color: '#fff', fontWeight: 800, fontSize: 12, cursor: 'pointer', textShadow: '0 1px 4px #000', display: 'flex', alignItems: 'flex-end', padding: 6, textAlign: 'left' }}>
              {t.label}{t.id === 'equipe' && !teamColors ? T('choisisUneEquipePlus') : ''}
            </button>
          ))}
        </div>

        <div style={head}>{T('n2CouleurDeLa')}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <input type="color" value={hex} onChange={e => onAccent(e.target.value)} aria-label="Couleur libre" style={{ width: 50, height: 40, padding: 2, cursor: 'pointer' }} />
          <span style={{ fontSize: 13, color: '#b9c3e8' }}>{hex}</span>
        </div>
        <div style={{ marginTop: 8 }}><TeamColorPicker value={hex} onPick={onAccent} /></div>

        <div style={head}>{T('n3EquipesFavorites5')}</div>
        <TeamPicker value={favs} onChange={onFavs} max={5} />
        <p style={{ fontSize: 12, color: '#9aa6bb', margin: '12px 0 0' }}>{T('tuVoisChaqueChangement')}</p>
    </ModalShell>
  )
}
