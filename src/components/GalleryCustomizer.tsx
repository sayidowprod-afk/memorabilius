'use client'
import { useState } from 'react'
import { GALLERY_THEMES, teamBackground, type GalleryThemeId } from '@/lib/galleryThemes'
import { ballStyle } from '@/lib/ballThemes'
import TeamColorPicker from '@/components/TeamColorPicker'
import TeamPicker from '@/components/TeamPicker'
import ModalShell from '@/components/ModalShell'
import { makeUseT } from '@/lib/i18nFeature'
import { GALLERY_FRAMES, GALLERY_CARDBGS, type GalleryFrameId, type GalleryCardBgId } from '@/lib/galleryFrames'

const useT = makeUseT({
  personnaliserMaGalerie: ['🎨 Personnaliser ma galerie', '🎨 Customize my gallery', '🎨 Meine Galerie anpassen', '🎨 Personalizar mi galería', '🎨 Personalizza la mia galleria'],
  enregistrer: ['Enregistrer', 'Save', 'Speichern', 'Guardar', 'Salva'],
  annuler: ['Annuler', 'Cancel', 'Abbrechen', 'Cancelar', 'Annulla'],
  aucun: ['Aucun', 'None', 'Keine', 'Ninguna', 'Nessuna'],
  choisisUneEquipePlus: [' (choisis une équipe plus bas)', ' (choose a team below)', ' (wähle unten ein Team)', ' (elige un equipo más abajo)', ' (scegli una squadra qui sotto)'],
  n2CouleurDeLa: ['2 · Couleur de la galerie', '2 · Gallery colour', '2 · Galeriefarbe', '2 · Color de la galería', '2 · Colore della galleria'],
  n3EquipesFavorites5: ['3 · Équipes favorites (5 maximum)', '3 · Favourite teams (5 maximum)', '3 · Lieblingsteams (maximal 5)', '3 · Equipos favoritos (5 como máximo)', '3 · Squadre preferite (massimo 5)'],
  n4CadreDuGrail: ['4 · Cadre du Grail Wall', '4 · Grail Wall frame', '4 · Rahmen der Grail Wall', '4 · Marco del Grail Wall', '4 · Cornice del Grail Wall'],
  cadreDore: ['Doré', 'Gold', 'Gold', 'Dorado', 'Dorato'],
  cadreBois: ['Bois', 'Wood', 'Holz', 'Madera', 'Legno'],
  cadreNoir: ['Noir', 'Black', 'Schwarz', 'Negro', 'Nero'],
  cadreNeon: ['Néon', 'Neon', 'Neon', 'Neón', 'Neon'],
  cadreChrome: ['Chrome', 'Chrome', 'Chrom', 'Cromo', 'Cromo'],
  cadreMusee: ['Musée', 'Museum', 'Museum', 'Museo', 'Museo'],
  cadreBoitier: ['Boîtier', 'Case', 'Hülle', 'Estuche', 'Custodia'],
  tabFond: ['Fond', 'Background', 'Hintergrund', 'Fondo', 'Sfondo'],
  tabCouleur: ['Couleur', 'Colour', 'Farbe', 'Color', 'Colore'],
  tabEquipes: ['Équipes', 'Teams', 'Teams', 'Equipos', 'Squadre'],
  tabCartes: ['Cartes', 'Cards', 'Karten', 'Cartas', 'Carte'],
  cardbgDefaut: ['Par défaut', 'Default', 'Standard', 'Predeterminado', 'Predefinito'],
  cardbgMinuit: ['Minuit', 'Midnight', 'Mitternacht', 'Medianoche', 'Mezzanotte'],
  cardbgCarbone: ['Carbone', 'Carbon', 'Carbon', 'Carbono', 'Carbonio'],
  cardbgVelours: ['Velours', 'Velvet', 'Samt', 'Terciopelo', 'Velluto'],
  cardbgAccent: ['Laqué', 'Lacquered', 'Lackiert', 'Lacado', 'Laccato'],
  cardbgBois: ['Bois', 'Wood', 'Holz', 'Madera', 'Legno'],
  cardbgCuir: ['Cuir', 'Leather', 'Leder', 'Cuero', 'Pelle'],
  cardbgHolo: ['Holographique', 'Holographic', 'Holografisch', 'Holográfico', 'Olografico'],
  cardbgPain: ['Pain d’épice', 'Gingerbread', 'Lebkuchen', 'Pan de jengibre', 'Pan di zenzero'],
  cardbgHint: ['Le fond derrière chaque carte de ta collection.', 'The background behind each card in your collection.', 'Der Hintergrund hinter jeder Karte deiner Sammlung.', 'El fondo detrás de cada carta de tu colección.', 'Lo sfondo dietro ogni carta della tua collezione.'],
  tabCadres: ['Cadres', 'Frames', 'Rahmen', 'Marcos', 'Cornici'],
  apercuEnDirect: ['Aperçu en direct', 'Live preview', 'Live-Vorschau', 'Vista previa en directo', 'Anteprima dal vivo'],
  enregistrement: ['Enregistrement…', 'Saving…', 'Speichern…', 'Guardando…', 'Salvataggio…'],
  couleurLibre: ['Couleur libre', 'Custom colour', 'Freie Farbe', 'Color libre', 'Colore libero'],
  maGalerie: ['Mon pseudo', 'My username', 'Mein Name', 'Mi nombre', 'Il mio nome'],
  tuVoisChaqueChangement: ['Tu vois chaque changement tout de suite sur ta galerie. Rien n’est enregistré tant que tu n’appuies pas sur « Enregistrer ». Les visiteurs verront ces choix.', 'You see every change right away on your gallery. Nothing is saved until you press “Save”. Visitors will see these choices.', 'Du siehst jede Änderung sofort in deiner Galerie. Nichts wird gespeichert, bis du auf „Speichern“ tippst. Besucher sehen diese Auswahl.', 'Ves cada cambio enseguida en tu galería. No se guarda nada hasta que pulses «Guardar». Los visitantes verán estas elecciones.', 'Vedi ogni modifica subito sulla tua galleria. Non viene salvato nulla finché non premi «Salva». I visitatori vedranno queste scelte.'],
})
type TFn = ReturnType<typeof useT>
export default function GalleryCustomizer({ theme, onTheme, frame, onFrame, cardBg, onCardBg, accent, onAccent, favs, onFavs, teamColors, onSave, onClose, saving, name, avatar }: {
  theme: GalleryThemeId | null; onTheme: (t: GalleryThemeId | null) => void
  frame: GalleryFrameId | null; onFrame: (f: GalleryFrameId | null) => void
  cardBg: GalleryCardBgId | null; onCardBg: (b: GalleryCardBgId | null) => void
  accent: string; onAccent: (hex: string) => void
  favs: string[]; onFavs: (t: string[]) => void
  teamColors: [string, string] | null
  onSave: () => void; onClose: () => void; saving: boolean
  name?: string; avatar?: string | null
}) {
  const T = useT()
  const [tab, setTab] = useState<'fond' | 'couleur' | 'equipes' | 'cadres' | 'cartes'>('cadres')
  const hex = /^#[0-9a-fA-F]{6}$/.test(accent) ? accent : '#003DA6'
  const tabs: [typeof tab, string][] = [['fond', T('tabFond')], ['couleur', T('tabCouleur')], ['equipes', T('tabEquipes')], ['cartes', T('tabCartes')], ['cadres', T('tabCadres')]]
  const frameName = (f: GalleryFrameId | null) => T(({ or: 'cadreDore', bois: 'cadreBois', noir: 'cadreNoir', neon: 'cadreNeon', chrome: 'cadreChrome', musee: 'cadreMusee', boitier: 'cadreBoitier' } as const)[f || 'or'])
  const themeStyle = theme ? (theme === 'equipe' && teamColors ? { background: teamBackground(teamColors) } : ballStyle(theme)) : { background: '#0a0f24' }
  return (
    <ModalShell title={T('personnaliserMaGalerie')} onClose={onClose} variant="sheet" maxWidth={980} backdrop={false}
      footer={<>
        <button type="button" className="btn-main btn-primary" onClick={onSave} disabled={saving}>{saving ? T('enregistrement') : T('enregistrer')}</button>
        <button type="button" className="da-confirm-btn" onClick={onClose}>{T('annuler')}</button>
      </>}>
      <div className="gcust-tabs" role="tablist">
        {tabs.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>)}
      </div>
      <div className="gcust">
        <div className="gcust-opts">
          {tab === 'fond' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8 }}>
              <button type="button" onClick={() => onTheme(null)} style={{ height: 60, border: `3px solid ${theme === null ? '#ffd84d' : '#3a4a8a'}`, background: '#0a0f24', color: '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>{T('aucun')}</button>
              {GALLERY_THEMES.map(t => (
                <button key={t.id} type="button" onClick={() => onTheme(t.id)} className="gtheme-bg" data-gtheme={t.id} data-swatch="1"
                  style={{ ...(t.id === 'equipe' && teamColors ? { background: teamBackground(teamColors) } : ballStyle(t.id)), position: 'relative', height: 60, border: `3px solid ${theme === t.id ? '#ffd84d' : '#3a4a8a'}`, color: '#fff', fontWeight: 800, fontSize: 12, cursor: 'pointer', textShadow: '0 1px 4px #000', display: 'flex', alignItems: 'flex-end', padding: 6, textAlign: 'left' }}>
                  {t.label}{t.id === 'equipe' && !teamColors ? T('choisisUneEquipePlus') : ''}
                </button>
              ))}
            </div>
          )}
          {tab === 'couleur' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <input type="color" value={hex} onChange={e => onAccent(e.target.value)} aria-label={T('couleurLibre')} style={{ width: 50, height: 40, padding: 2, cursor: 'pointer' }} />
                <span style={{ fontSize: 13, color: '#b9c3e8' }}>{hex}</span>
              </div>
              <div style={{ marginTop: 10 }}><TeamColorPicker value={hex} onPick={onAccent} /></div>
            </>
          )}
          {tab === 'equipes' && (
            <>
              <p className="gcust-lab">{T('n3EquipesFavorites5')}</p>
              <TeamPicker value={favs} onChange={onFavs} max={5} />
            </>
          )}
          {tab === 'cartes' && (
            <>
              <p className="gcust-lab">{T('cardbgHint')}</p>
              <div className="gframe-pick">
                {([null, ...GALLERY_CARDBGS] as (GalleryCardBgId | null)[]).map(b => (
                  <button key={b || 'defaut'} type="button" className={'gframe-sw gcard-sw' + (cardBg === b ? ' on' : '')} data-b={b || 'defaut'} onClick={() => onCardBg(b)} aria-pressed={cardBg === b}>
                    <span className="gcard-mini" style={{ ['--cardbg-accent' as string]: hex }}><i /></span>
                    <b>{T(({ defaut: 'cardbgDefaut', minuit: 'cardbgMinuit', carbone: 'cardbgCarbone', velours: 'cardbgVelours', accent: 'cardbgAccent', bois: 'cardbgBois', cuir: 'cardbgCuir', holo: 'cardbgHolo', pain_epice: 'cardbgPain' } as const)[b || 'defaut'])}</b>
                  </button>
                ))}
              </div>
            </>
          )}
          {tab === 'cadres' && (
            <div className="gframe-pick">
              {([null, ...GALLERY_FRAMES] as (GalleryFrameId | null)[]).map(f => (
                <button key={f || 'or'} type="button" className={'gframe-sw' + (frame === f ? ' on' : '')} data-f={f || 'or'} onClick={() => onFrame(f)} aria-pressed={frame === f}>
                  <span className="gframe-mini"><i /></span>
                  <b>{frameName(f)}</b>
                </button>
              ))}
            </div>
          )}
          <p style={{ fontSize: 12, color: '#9aa6bb', margin: '14px 0 0' }}>{T('tuVoisChaqueChangement')}</p>
        </div>
        <aside className="gcust-prev" aria-label={T('apercuEnDirect')}>
          <p className="gcust-lab">{T('apercuEnDirect')}</p>
          <div className="gcust-stage gtheme-bg" data-gtheme={theme || undefined} style={themeStyle}>
            <div className="gcust-head" style={{ background: `linear-gradient(to top left, ${hex}, color-mix(in srgb, ${hex} 35%, #050b20) 70%)` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'U')}&background=003DA6&color=fff&size=96`} alt="" width={44} height={44} style={{ borderColor: hex }} />
              <strong>{name || T('maGalerie')}</strong>
            </div>
            <div className="gcust-wall" data-f={frame || 'or'}>
              {[0, 1, 2].map(i => <span key={i} className="gframe-mini big"><i /></span>)}
            </div>
            <div className="gcust-cap">{frameName(frame)}</div>
          </div>
        </aside>
      </div>
    </ModalShell>
  )
}
