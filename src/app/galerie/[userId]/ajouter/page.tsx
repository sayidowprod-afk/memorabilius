'use client'
import HelpTip from '@/components/HelpTip'
import { toast } from '@/lib/toast'
import PriceFormField from '@/components/PriceFormField'
import { parsePrice } from '@/lib/marketplace'
import { useState, use, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useHideBottomNav } from '@/lib/useHideBottomNav'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { checkUser } from '@/lib/currentUser'
import { resolveRouteUserId, useRouteUserId } from '@/lib/routeUserId'
import { galleryMemClear } from '@/lib/galleryMem'
import { makeThumb } from '@/lib/thumbnail'
import { nextPaint } from '@/lib/nextPaint'
import TcgFields, { TcgKindPicker } from '@/components/TcgFields'
import { isTcg, getTcgGame } from '@/lib/tcgGames'
import { useLang } from '@/lib/LangContext'
import { useTheme } from '@/lib/ThemeContext'
import dynamic from 'next/dynamic'
import { fireConfetti } from '@/components/Confetti'
import { hapticSuccess } from '@/lib/haptics'
import CameraCapture from '@/components/CameraCapture'
import CollectionTagSelect from '@/components/CollectionTagSelect'
import { SELECTABLE_FORMATS, getFormat } from '@/lib/cardFormats'
import { makeUseT } from '@/lib/i18nFeature'
import { currentLocale } from '@/lib/uiLocale'

const useT = makeUseT({
  cetteGalerieNEstPas: ['Cette galerie n’est pas la tienne : on t’emmène dans la tienne, reprends ton ajout.', 'This is not your gallery: taking you to yours, please redo your add.', 'Das ist nicht deine Galerie: wir bringen dich zu deiner, bitte wiederhole das Hinzufügen.', 'Esta galería no es la tuya: te llevamos a la tuya, repite la adición.', 'Questa galleria non è la tua: ti portiamo alla tua, ripeti l’aggiunta.'],
  carteEnCours: ['Carte en cours', 'Card in progress', 'Karte in Bearbeitung', 'Carta en curso', 'Carta in corso'],
  exAutoInPerson: ['Ex : auto in person, achetée 40€ le 12/03...', 'E.g.: auto in person, bought for €40 on 12/03...', 'Z. B.: Autogramm persönlich, für 40 € am 12.03. gekauft...', 'Ej.: autógrafo en persona, comprada por 40 € el 12/03...', 'Es.: autografo di persona, acquistata a 40 € il 12/03...'],
  publiqueVisibleSurLa: ['Publique — visible sur la fiche de la carte. Cliquer pour rendre privée.', 'Public — visible on the card page. Click to make private.', 'Öffentlich – auf der Kartenseite sichtbar. Klicken, um privat zu machen.', 'Pública: visible en la ficha de la carta. Haz clic para hacerla privada.', 'Pubblica: visibile sulla scheda della carta. Clicca per renderla privata.'],
  priveeVisibleSeulementPar: ['Privée — visible seulement par toi. Cliquer pour rendre publique.', 'Private — visible only to you. Click to make public.', 'Privat – nur für dich sichtbar. Klicken, um öffentlich zu machen.', 'Privada: solo visible para ti. Haz clic para hacerla pública.', 'Privata: visibile solo a te. Clicca per renderla pubblica.'],
  publiqueVisibleSurLa2: ['🌍 Publique — visible sur la fiche de la carte.', '🌍 Public — visible on the card page.', '🌍 Öffentlich – auf der Kartenseite sichtbar.', '🌍 Pública: visible en la ficha de la carta.', '🌍 Pubblica: visibile sulla scheda della carta.'],
  priveeVisibleSeulementPar2: ['🔒 Privée — visible seulement par toi.', '🔒 Private — visible only to you.', '🔒 Privat – nur für dich sichtbar.', '🔒 Privada: solo visible para ti.', '🔒 Privata: visibile solo a te.'],
  connexionInstableLaPhoto: ['Connexion instable : la photo n’a pas pu être envoyée, réessaie dans un instant.', 'Unstable connection: the photo could not be sent, try again in a moment.', 'Instabile Verbindung: Das Foto konnte nicht gesendet werden, versuche es gleich noch einmal.', 'Conexión inestable: no se pudo enviar la foto, inténtalo de nuevo en un momento.', 'Connessione instabile: impossibile inviare la foto, riprova tra un momento.'],
  erreurUpload: ['Erreur upload : ', 'Upload error: ', 'Fehler beim Hochladen: ', 'Error al subir: ', 'Errore di caricamento: '],
  erreur: ['Erreur {v0}', 'Error {v0}', 'Fehler {v0}', 'Error {v0}', 'Errore {v0}'],
  erreur2: ['Erreur : ', 'Error: ', 'Fehler: ', 'Error: ', 'Errore: '],
  connexionInstableLaCarte: ['Connexion instable : la carte n’a pas été enregistrée, réessaie dans un instant.', 'Unstable connection: the card was not saved, try again in a moment.', 'Instabile Verbindung: Die Karte wurde nicht gespeichert, versuche es gleich noch einmal.', 'Conexión inestable: la carta no se guardó, inténtalo de nuevo en un momento.', 'Connessione instabile: la carta non è stata salvata, riprova tra un momento.'],
  ajouterPlusieursCartesD: ['📚 Ajouter plusieurs cartes d’un coup (recto + verso) →', '📚 Add several cards at once (front + back) →', '📚 Mehrere Karten auf einmal hinzufügen (Vorder- + Rückseite) →', '📚 Añadir varias cartas de golpe (anverso + reverso) →', '📚 Aggiungi più carte in una volta (fronte + retro) →'],
  reprendreTonBrouillon: ['Reprendre ton brouillon ?', 'Resume your draft?', 'Deinen Entwurf fortsetzen?', '¿Retomar tu borrador?', 'Riprendere la tua bozza?'],
  enregistre: ['{v0} — enregistré {v1}', '{v0} — saved {v1}', '{v0} – gespeichert {v1}', '{v0} — guardado {v1}', '{v0} — salvato {v1}'],
  repartirDeZero: ['Repartir de zéro', 'Start from scratch', 'Von vorn beginnen', 'Empezar de cero', 'Ricomincia da zero'],
  versionParticuliereDeLa: ['Version particulière de la carte : autre couleur, autre finition ou tirage plus rare (Silver, Gold, Refractor…). Laisse vide pour une carte de base.', 'A particular version of the card: another colour, another finish or a rarer print run (Silver, Gold, Refractor…). Leave empty for a base card.', 'Eine besondere Version der Karte: andere Farbe, anderes Finish oder seltenere Auflage (Silver, Gold, Refractor…). Leer lassen für eine Basiskarte.', 'Una versión particular de la carta: otro color, otro acabado o una tirada más rara (Silver, Gold, Refractor…). Déjalo vacío para una carta base.', 'Una versione particolare della carta: altro colore, altra finitura o tiratura più rara (Silver, Gold, Refractor…). Lascia vuoto per una carta base.'],
  morceauDeMaillotOu: ['Morceau de maillot ou d’équipement inséré dans la carte.', 'A piece of jersey or equipment inserted into the card.', 'Ein Stück Trikot oder Ausrüstung, das in die Karte eingearbeitet ist.', 'Un trozo de camiseta o de equipamiento insertado en la carta.', 'Un pezzo di maglia o di attrezzatura inserito nella carta.'],
  noteDonneeParUne: ['Note donnée par une société de gradation (PSA, BGS, SGC) de 1 à 10. Laisse vide si la carte n’est pas gradée.', 'Grade given by a grading company (PSA, BGS, SGC) from 1 to 10. Leave empty if the card is not graded.', 'Note einer Grading-Firma (PSA, BGS, SGC) von 1 bis 10. Leer lassen, wenn die Karte nicht gegradet ist.', 'Nota dada por una empresa de gradación (PSA, BGS, SGC) de 1 a 10. Déjalo vacío si la carta no está gradada.', 'Voto dato da una società di gradazione (PSA, BGS, SGC) da 1 a 10. Lascia vuoto se la carta non è gradata.'],
  leNumeroImprimeSur: ['Le numéro imprimé sur la carte dans son set, par exemple 124.', 'The number printed on the card within its set, for example 124.', 'Die auf die Karte gedruckte Nummer innerhalb ihres Sets, zum Beispiel 124.', 'El número impreso en la carta dentro de su set, por ejemplo 124.', 'Il numero stampato sulla carta all’interno del suo set, ad esempio 124.'],
  pourUneCarteA: ['Pour une carte à tirage limité : 12/99 veut dire la 12e carte sur 99 exemplaires. 1/1 = carte unique.', 'For a limited-print card: 12/99 means the 12th card out of 99 copies. 1/1 = unique card.', 'Bei limitierter Auflage: 12/99 bedeutet die 12. Karte von 99 Exemplaren. 1/1 = Unikat.', 'Para una carta de tirada limitada: 12/99 significa la carta 12 de 99 ejemplares. 1/1 = carta única.', 'Per una carta a tiratura limitata: 12/99 significa la 12ª carta su 99 esemplari. 1/1 = carta unica.'],
  numeroDeCertificationInscrit: ['Numéro de certification inscrit sur l’étiquette du boîtier d’une carte gradée.', 'Certification number on the label of a graded card’s case.', 'Zertifizierungsnummer auf dem Etikett des Gehäuses einer gegradeten Karte.', 'Número de certificación inscrito en la etiqueta de la caja de una carta gradada.', 'Numero di certificazione riportato sull’etichetta della custodia di una carta gradata.'],
  memeCarteEnPlusieurs: ['même carte en plusieurs exemplaires : une seule fiche', 'same card in several copies: a single entry', 'dieselbe Karte in mehreren Exemplaren: ein einziger Eintrag', 'la misma carta en varios ejemplares: una sola ficha', 'stessa carta in più esemplari: una sola scheda'],
})
type TFn = ReturnType<typeof useT>
const CardScanner = dynamic(() => import('@/components/CardScanner'), { ssr: false })
const BinderLibrary = dynamic(() => import('@/components/BinderLibrary'), { ssr: false })

const CARD_RATIO = 2.5 / 3.5
const ACCENT = '#003DA6'

// Réduit une photo importée à ~2400px max avant de la manipuler. Une photo de
// téléphone (12 Mpx) décodée en plusieurs bitmaps pleine résolution (scanner +
// OpenCV + Gemini) saturait la mémoire et faisait crasher le navigateur mobile
// vers la 3e photo. 2400px garde la carte recadrée au moins en FHD.
async function downscaleToDataURL(file: File, maxDim = 2400): Promise<string> {
  // Les photos tres haute resolution (12000x9000+ px, capteurs recents) echouaient
  // parfois au decodage via <img> sur la WebView Android ("Image illisible,
  // reessayez") -- createImageBitmap emprunte un chemin de decodage different,
  // generalement plus robuste et moins gourmand en memoire (pas de layout DOM),
  // donc tente d'abord cette voie avant de retomber sur l'ancienne methode
  // <img>+canvas si indisponible ou en echec. imageOrientation: 'from-image'
  // reproduit l'auto-rotation EXIF qu'<img> applique nativement -- sans ca,
  // certaines photos portrait ressortiraient pivotees.
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height))
      const w = Math.max(1, Math.round(bitmap.width * scale))
      const h = Math.max(1, Math.round(bitmap.height * scale))
      const c = document.createElement('canvas')
      c.width = w; c.height = h
      c.getContext('2d')!.drawImage(bitmap, 0, 0, w, h)
      bitmap.close()
      const dataUrl = c.toDataURL('image/jpeg', 0.9)
      c.width = 0; c.height = 0
      return dataUrl
    } catch { /* repli ci-dessous */ }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.max(1, Math.round(img.naturalWidth * scale))
      const h = Math.max(1, Math.round(img.naturalHeight * scale))
      const c = document.createElement('canvas')
      c.width = w; c.height = h
      c.getContext('2d')!.drawImage(img, 0, 0, w, h)
      const dataUrl = c.toDataURL('image/jpeg', 0.9)
      c.width = 0; c.height = 0 // libère le backing store
      resolve(dataUrl)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image illisible')) }
    img.src = url
  })
}

// Marques connues (pour séparer marque / collection dans une désignation Beckett).
// Ordre : les libellés les plus longs d'abord pour matcher « Upper Deck » avant « UD ».
const KNOWN_BRANDS: { match: RegExp; brand: string }[] = [
  { match: /^upper\s+deck/i, brand: 'Upper Deck' },
  { match: /^ud\b/i,          brand: 'Upper Deck' },
  { match: /^o-?pee-?chee/i,  brand: 'O-Pee-Chee' },
  { match: /^panini/i,        brand: 'Panini' },
  { match: /^topps/i,         brand: 'Topps' },
  { match: /^bowman/i,        brand: 'Bowman' },
  { match: /^donruss/i,       brand: 'Donruss' },
  { match: /^fleer/i,         brand: 'Fleer' },
  { match: /^score/i,         brand: 'Score' },
  { match: /^leaf/i,          brand: 'Leaf' },
  { match: /^sage/i,          brand: 'Sage' },
  { match: /^futera/i,        brand: 'Futera' },
  { match: /^pinnacle/i,      brand: 'Pinnacle' },
  { match: /^sp\b/i,          brand: 'SP' },
]

// Décompose une désignation type Beckett en champs.
// Ex : « 2007-08 UD Black 50th Anniversary Autographs #BR Bill Russell »
//   → année 2007-08 · marque Upper Deck · collection « Black 50th Anniversary Autographs »
//   · n° BR · joueur Bill Russell · auto ✓
function parseDesignation(raw: string) {
  const out: {
    annee?: string; marque?: string; collection?: string; nom?: string
    card_number?: string; num?: string; auto?: boolean; rc?: boolean; patch?: boolean; printing_plate?: boolean
  } = {}
  let s = ` ${raw.trim().replace(/\s+/g, ' ')} `

  // Numérotation (ex : 25/99) — mais pas une saison écrite avec un "/" (ex: 2007/08),
  // que ce regex générique attraperait sinon par erreur avant même que l'année ne
  // soit extraite plus bas, marquant la carte comme numérotée à tort.
  const numMatch = s.match(/\b(\d{1,5})\/(\d{1,5})\b/)
  if (numMatch) {
    const [full, a, b] = numMatch
    const looksLikeSeason = /^(19|20)\d{2}$/.test(a) && b.length === 2 && (parseInt(a.slice(2), 10) + 1) % 100 === parseInt(b, 10)
    if (!looksLikeSeason) { out.num = full; s = s.replace(full, ' ') }
  }

  // N° de carte (#BR, #1, #HTR-IFS…)
  const cardMatch = s.match(/#\s*([A-Za-z0-9][A-Za-z0-9-]*)/)
  let hashIndex = -1
  if (cardMatch) { out.card_number = cardMatch[1]; hashIndex = cardMatch.index ?? -1 }

  // Année en tête (2023, 2007-08, 2007/08, 2007-2008)
  const yearMatch = s.match(/\b((?:19|20)\d{2}(?:[-/]\d{2,4})?)\b/)
  let afterYearIndex = 0
  if (yearMatch) { out.annee = yearMatch[1]; afterYearIndex = (yearMatch.index ?? 0) + yearMatch[0].length }

  // Caractéristiques
  if (/\bauto(?:graph)?s?\b/i.test(s)) out.auto = true
  if (/\brookie\b|\brc\b|\byrc\b/i.test(s)) out.rc = true
  if (/\bpatch\b/i.test(s)) out.patch = true
  if (/\bprinting\s+plate\b|\bprint\s+plate\b|\bplate\b/i.test(s)) out.printing_plate = true

  // Bloc « marque + collection » : entre l'année et le #
  const midEnd = hashIndex >= 0 ? hashIndex : s.length
  let mid = s.slice(afterYearIndex, midEnd).replace(/#.*/, '').trim()
  // Retire une numérotation résiduelle du bloc
  mid = mid.replace(/\b\d{1,5}\/\d{1,5}\b/g, '').trim()

  for (const b of KNOWN_BRANDS) {
    if (b.match.test(mid)) {
      out.marque = b.brand
      const rest = mid.replace(b.match, '').trim()
      if (rest) out.collection = rest
      break
    }
  }
  if (!out.marque && mid) out.collection = mid

  // Joueur : texte après le # (hors n° de carte). Beckett place le joueur en fin.
  if (hashIndex >= 0 && cardMatch) {
    const afterHash = s.slice(hashIndex + cardMatch[0].length)
    let player = afterHash
      .replace(/\b\d{1,5}\/\d{1,5}\b/g, '')
      .replace(/\bprinting\s+plate\b|\bprint\s+plate\b/gi, '')
      .replace(/\b(auto(?:graph)?s?|rookie|rc|yrc|patch|plate|mem|relic|serial|numbered)\b/gi, '')
      .replace(/\s+/g, ' ').trim()
    // Garde jusqu'à ~4 mots (nom + prénom, éventuel Jr./III)
    if (player) out.nom = player.split(' ').slice(0, 4).join(' ')
  }

  return out
}

// Notes libres sur la carte (ex: "auto in person", prix payé...) + bascule
// publique/privée -- privé par défaut, jamais affiché nulle part tant que
// l'utilisateur ne choisit pas explicitement de le rendre visible sur la
// fiche publique de la carte.
// Icone oeil / oeil barre -- SVG inline (pas d'emoji, rendu trop discret/pas
// assez lisible comme bouton d'apres retour utilisateur).
// 652 : si l'IA reconnaît une carte à jouer, on bascule la fiche en TCG et on remplit jeu / rareté / langue (sans écraser ce qui est déjà saisi)
function tcgFromScan(card: any, f: { jeu: string; rarete: string; langue: string }) {
  const jeu = typeof card?.jeu === 'string' ? card.jeu.trim().toLowerCase() : ''
  if (!getTcgGame(jeu) && !isTcg(f.jeu)) return {}
  const lg = typeof card?.langue === 'string' ? card.langue.trim().toUpperCase() : ''
  return {
    jeu: f.jeu || jeu,
    rarete: f.rarete || (typeof card?.rarete === 'string' ? card.rarete.trim() : ''),
    langue: f.langue || (['FR','EN','JP','DE','ES','IT','PT','KO','ZH'].includes(lg) ? lg : ''),
  }
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a17.7 17.7 0 0 1-3.06 3.94M6.5 6.5C3.4 8.4 1 12 1 12s4 7 11 7a9.6 9.6 0 0 0 4.24-.94M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="M1 1l22 22" />
    </svg>
  )
}

function NotesPersoField({ value, isPublic, onChange, onTogglePublic }: {
  value: string; isPublic: boolean; onChange: (v: string) => void; onTogglePublic: () => void
}) {
  const T = useT()
  return (
    <div>
      <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Notes personnelles</label>
      <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
        <input value={value} onChange={e => onChange(e.target.value)} placeholder={T('exAutoInPerson')} style={{ flex: 1, minWidth: 0 }} />
        <button type="button" onClick={onTogglePublic}
          title={isPublic ? T('publiqueVisibleSurLa') : T('priveeVisibleSeulementPar')}
          style={{
            flexShrink: 0, width: 40, borderRadius: 8, border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: isPublic ? '#2e7d32' : '#c0392b', transition: '0.15s',
          }}>
          <EyeIcon open={isPublic} />
        </button>
      </div>
      <p style={{ fontSize: 11, color: '#999', marginTop: 4 }}>
        {isPublic ? T('publiqueVisibleSurLa2') : T('priveeVisibleSeulementPar2')}
      </p>
    </div>
  )
}

function ImageUploader({ side, label, preview, uploading, aspect, lang, onClear, onFileChange, onCameraClick }: {
  side: 'recto' | 'verso' | 'il' | 'ir'; label: string; preview: string | null; uploading: boolean; aspect?: string
  lang: string; onClear: () => void; onFileChange: (e: React.ChangeEvent<HTMLInputElement>, side: 'recto' | 'verso' | 'il' | 'ir') => void; onCameraClick: (side: 'recto' | 'verso' | 'il' | 'ir') => void
}) {
  const T = useT()
  const { t } = useLang()
  // Juste apres l'upload, l'URL Supabase Storage peut ne pas encore etre
  // propagee sur le CDN -- le <img> echoue alors une fois et affichait
  // l'icone cassee pour toujours (rien ne reessayait). On reessaie
  // automatiquement avec un backoff, en invalidant le cache via un
  // parametre, jusqu'a ce que l'image charge.
  const [retry, setRetry] = useState(0)
  const [loadFailed, setLoadFailed] = useState(false)
  useEffect(() => { setRetry(0); setLoadFailed(false) }, [preview])
  const MAX_RETRIES = 6
  const handleImgError = () => {
    if (retry >= MAX_RETRIES) { setLoadFailed(true); return }
    setTimeout(() => setRetry(r => r + 1), Math.min(800 * (retry + 1), 4000))
  }
  const src = preview ? (retry > 0 ? `${preview}${preview.includes('?') ? '&' : '?'}retry=${retry}` : preview) : null
  return (
    <div>
      <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 8 }}>{label}</label>
      <div
        style={{ border: '2px dashed #ddd', borderRadius: 12, overflow: 'hidden', aspectRatio: aspect || '2.5/3.5', position: 'relative', cursor: 'pointer', background: '#fafafa', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        onClick={() => onCameraClick(side)}
      >
        {src && !loadFailed ? (
          <img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={label} onError={handleImgError} />
        ) : src && loadFailed ? (
          <div style={{ textAlign: 'center', color: '#e74c3c', padding: 10 }}>
            <div style={{ fontSize: 32, marginBottom: 6 }}>⚠️</div>
            <p style={{ fontSize: 12, fontWeight: 600, margin: 0 }}>{t('addcard_click_add')}</p>
          </div>
        ) : (
          <div style={{ textAlign: 'center', color: '#bbb', padding: 10 }}>
            <div style={{ fontSize: 32, marginBottom: 6 }}>📷</div>
            <p style={{ fontSize: 12, fontWeight: 600, margin: 0 }}>{uploading ? '...' : t('addcard_click_add')}</p>
          </div>
        )}
        {uploading && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ color: 'white', fontWeight: 700 }}>{t('addcard_uploading')}</div>
          </div>
        )}
      </div>
      <input id={`upload-${side}`} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => onFileChange(e, side)} />
      {!preview && !uploading && (
        <button type="button"
          onClick={() => document.getElementById(`upload-${side}`)?.click()}
          style={{ marginTop: 6, width: '100%', background: '#f0f4ff', color: '#003DA6', border: 'none', borderRadius: 6, padding: '8px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
          {t('addcard_import_gallery')}
        </button>
      )}
      {preview && (
        <button type="button" onClick={onClear}
          style={{ marginTop: 6, width: '100%', background: '#fff5f5', color: '#e74c3c', border: 'none', borderRadius: 6, padding: '6px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
          {t('addcard_remove')}
        </button>
      )}
    </div>
  )
}

export default function AjouterCarte({ params }: { params: Promise<{ userId: string }> }) {
  const T = useT()
  const { userId } = use(params)
  const { uid: ownerId } = useRouteUserId(userId) // identifiant réel (l'adresse peut contenir le pseudo lisible)
  const router = useRouter()
  const { lang, t } = useLang()
  const { dark } = useTheme()
  const [saving, setSaving] = useState(false)
  const [showDesignation, setShowDesignation] = useState(false)
  // Ce que collectionne le membre : 'sport' (par défaut, rien ne change), 'tcg' ou 'both' (alors le choix du type de carte est proposé)
  const [collectionFocus, setCollectionFocus] = useState<'sport' | 'tcg' | 'both'>('sport')
  useEffect(() => {
    supabase.from('profiles').select('collection_focus').eq('id', ownerId).single().then(({ data, error }) => {
      const f = error ? null : (data as { collection_focus?: string } | null)?.collection_focus
      if (f === 'tcg' || f === 'both') setCollectionFocus(f)
      if (f === 'tcg') setForm(x => (x.jeu ? x : { ...x, jeu: 'pokemon', marque: x.marque || 'Pokémon', item_type: 'card' }))
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerId])
  const [designation, setDesignation] = useState('')
  const [designationDone, setDesignationDone] = useState(false)
  const [uploadingRecto, setUploadingRecto] = useState(false)
  const [uploadingVerso, setUploadingVerso] = useState(false)
  const [previewRecto, setPreviewRecto] = useState<string | null>(null)
  const [previewVerso, setPreviewVerso] = useState<string | null>(null)
  const [previewIL, setPreviewIL] = useState<string | null>(null)
  const [previewIR, setPreviewIR] = useState<string | null>(null)
  const [uploadingIL, setUploadingIL] = useState(false)
  const [uploadingIR, setUploadingIR] = useState(false)
  const [form, setForm] = useState({
    nom: '', equipe: '', annee: '', marque: '', collection: '', variation: '', notes_perso: '', notes_perso_public: true,
    grade: 'Raw', cert_number: '', num: '', card_number: '', rc: false, auto: false, patch: false, printing_plate: false, booklet: false,
    is_horizontal: false, format: 'standard', collection_tag: '', disponible_vente: false, quantite: '1', prix_vente: '',
    image_recto: '', image_verso: '', image_interieur_gauche: '', image_interieur_droite: '',
    image_recto_hd: '', image_verso_hd: '', image_recto_thumb: '',
    verso_is_horizontal: null as boolean | null, // null = même orientation que le recto
    item_type: 'card' as string,
    lien_vinted: '', lien_ebay: '',
    jeu: '', rarete: '', langue: '', edition: '', etat: '', tcg_ref: '',
  })

  // Champs que l'utilisateur a modifiés à la main pendant qu'un scan IA était
  // en cours — sans ça, taper le bon nom du joueur juste après l'upload du
  // recto pouvait se faire écraser 1-3s plus tard par la réponse IA (souvent
  // moins fiable qu'une correction manuelle) sans aucun signe visible du
  // changement.
  const touchedFieldsRef = useRef<Set<string>>(new Set())
  const setField = (key: keyof typeof form, value: string) => {
    touchedFieldsRef.current.add(key)
    setForm(f => ({ ...f, [key]: value }))
  }

  // ── Brouillon automatique : ce qui est saisi (et les photos déjà envoyées) est gardé sur l'appareil, pour reprendre après une interruption ──
  const draftKey = `mb_add_draft_${userId}`
  const [draftOffer, setDraftOffer] = useState<{ form: typeof form; at: number } | null>(null)
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(draftKey)
        if (!raw) return
        const d = JSON.parse(raw)
        if (d && d.form && typeof d.at === 'number' && Date.now() - d.at < 7 * 24 * 3600 * 1000 && (d.form.nom || d.form.image_recto)) setDraftOffer(d)
      } catch { /* brouillon illisible : ignoré */ }
    }, 400)
    return () => window.clearTimeout(t)
  }, [draftKey])
  const draftReadyRef = useRef(false)
  useEffect(() => {
    // pas d'écriture avant d'avoir proposé/reçu la reprise, ni pendant un enregistrement
    const t = window.setTimeout(() => { draftReadyRef.current = true }, 1200)
    return () => window.clearTimeout(t)
  }, [])
  useEffect(() => {
    if (!draftReadyRef.current || draftOffer || saving) return
    const hasContent = !!(form.nom || form.image_recto || form.image_verso || form.equipe || form.marque)
    const t = window.setTimeout(() => {
      try {
        if (hasContent) localStorage.setItem(draftKey, JSON.stringify({ form, at: Date.now() }))
        else localStorage.removeItem(draftKey)
      } catch { /* stockage indisponible */ }
    }, 700)
    return () => window.clearTimeout(t)
  }, [form, draftOffer, saving, draftKey])
  const clearDraft = () => { try { localStorage.removeItem(draftKey) } catch { /* rien */ } }
  const resumeDraft = () => {
    if (!draftOffer) return
    const d = draftOffer.form
    setForm({ ...form, ...d })
    setPreviewRecto(d.image_recto || null); setPreviewVerso(d.image_verso || null)
    setPreviewIL(d.image_interieur_gauche || null); setPreviewIR(d.image_interieur_droite || null)
    setDraftOffer(null)
  }
  const discardDraft = () => { clearDraft(); setDraftOffer(null) }

  type Side = 'recto' | 'verso' | 'il' | 'ir'
  const [scannerModal, setScannerModal] = useState<{ side: Side; src: string; frameRect?: { x: number; y: number; w: number; h: number } } | null>(null)
  const [cameraModal, setCameraModal] = useState<Side | null>(null)
  const [cropModal, setCropModal] = useState<{ side: Side; src: string } | null>(null)
  useHideBottomNav(!!cropModal || !!scannerModal)
  const [rotation, setRotation] = useState(0)

  // Image pan/zoom state (image moves under fixed frame)
  const [imgTransform, setImgTransform] = useState({ x: 0, y: 0, scale: 1 })
  const containerRef = useRef<HTMLDivElement | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)

  // Touch/drag refs
  const lastPointer = useRef({ x: 0, y: 0 })
  const lastDist = useRef(0)
  const isDragging = useRef(false)
  const rotationRef = useRef(rotation)
  useEffect(() => { rotationRef.current = rotation }, [rotation])
  const cropRatioRef = useRef(CARD_RATIO)
  const isHorizontalRef = useRef(false)
  useEffect(() => { isHorizontalRef.current = form.format === 'horizontal' || form.is_horizontal }, [form.format, form.is_horizontal])

  const resetTransform = useCallback(() => {
    if (!imgRef.current || !containerRef.current) return
    const img = imgRef.current
    const container = containerRef.current
    const cw = container.clientWidth
    const ch = container.clientHeight

    const frameW = cropRatioRef.current > 1
      ? Math.min(cw * 0.90, ch * 0.82 * cropRatioRef.current)
      : Math.min(cw * 0.82, ch * 0.90 * cropRatioRef.current)
    const frameH = frameW / cropRatioRef.current

    const angleRad = (rotationRef.current * Math.PI) / 180
    const absCos = Math.abs(Math.cos(angleRad))
    const absSin = Math.abs(Math.sin(angleRad))

    const displayW = img.width
    const displayH = img.height

    const scaleW = frameW / (displayW * absCos + displayH * absSin)
    const scaleH = frameH / (displayW * absSin + displayH * absCos)
    const scale = Math.max(scaleW, scaleH)

    setImgTransform({ x: 0, y: 0, scale })
  }, [])

  useEffect(() => {
    if (scannerModal && (scannerModal.side === 'il' || scannerModal.side === 'ir')) {
      setCropModal({ side: scannerModal.side, src: scannerModal.src })
      setRotation(0)
      setImgTransform({ x: 0, y: 0, scale: 1 })
      setScannerModal(null)
    }
  }, [scannerModal])

  useEffect(() => {
    if (cropModal) {
      const side = cropModal.side
      const rectoHorizontal = form.format === 'horizontal' || form.is_horizontal
      const wantHorizontal = side === 'il' || side === 'ir' ? true
        : side === 'verso' ? (form.verso_is_horizontal ?? rectoHorizontal)
        : rectoHorizontal
      isHorizontalRef.current = wantHorizontal
      cropRatioRef.current = (side === 'il' || side === 'ir' || wantHorizontal) ? 3.5 / 2.5 : getFormat(form.format).cropRatio
      setImgTransform({ x: 0, y: 0, scale: 1 })
    }
  }, [cropModal])

  useEffect(() => {
    if (cropModal && imgRef.current?.complete) {
      resetTransform()
    }
  }, [cropModal, resetTransform])

  // Wheel zoom sans scroll de page (passive: false obligatoire)
  useEffect(() => {
    const el = containerRef.current
    if (!el || !cropModal) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const delta = e.deltaY > 0 ? 0.9 : 1.1
      setImgTransform(t => ({ ...t, scale: Math.max(0.1, Math.min(10, t.scale * delta)) }))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [cropModal])

  // Le décodage plein format d'un fichier a lieu AVANT tout redimensionnement
  // (downscaleToDataURL doit d'abord charger l'image pour connaître ses dimensions) —
  // un fichier anormalement lourd (photo "haute résolution" atypique, panorama,
  // scan...) peut donc encore faire planter la décodage même si le résultat final
  // est ensuite réduit à 1600px. Rejet en amont plutôt que de tenter le décodage.
  const MAX_FILE_BYTES = 30 * 1024 * 1024 // 30 Mo — largement au-dessus d'une photo de téléphone normale

  const processFile = async (file: File, side: 'recto' | 'verso' | 'il' | 'ir') => {
    if (file.size > MAX_FILE_BYTES) { toast.error(t('addcard_err_image_too_large')); return }
    try {
      const src = await downscaleToDataURL(file)
      if (side === 'il' || side === 'ir') {
        setCropModal({ side, src })
        setRotation(0)
        setImgTransform({ x: 0, y: 0, scale: 1 })
      } else {
        setScannerModal({ side, src })
      }
    } catch {
      toast.error(t('addcard_err_image_unreadable'))
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, side: 'recto' | 'verso' | 'il' | 'ir') => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    await processFile(file, side)
  }

  // Coller une image (Ctrl+V, PC uniquement — pas d'équivalent mobile) : va dans la
  // première case encore vide, dans le même ordre que le formulaire (recto → verso
  // → intérieur gauche → intérieur droit pour un booklet). Ignoré si un modal est
  // déjà ouvert (scan/recadrage/caméra en cours) ou si le presse-papiers ne contient
  // pas d'image (laisse le comportement de collage normal, ex. coller du texte).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (scannerModal || cropModal || cameraModal) return
      const items = e.clipboardData?.items
      if (!items) return
      const imageItem = Array.from(items).find(it => it.type.startsWith('image/'))
      if (!imageItem) return
      const file = imageItem.getAsFile()
      if (!file) return

      const side: 'recto' | 'verso' | 'il' | 'ir' | null =
        !form.image_recto ? 'recto'
        : !form.image_verso ? 'verso'
        : form.booklet && !form.image_interieur_gauche ? 'il'
        : form.booklet && !form.image_interieur_droite ? 'ir'
        : null
      if (!side) { toast.error(t('addcard_paste_no_slot')); return }

      e.preventDefault()
      processFile(file, side)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [scannerModal, cropModal, cameraModal, form.image_recto, form.image_verso, form.image_interieur_gauche, form.image_interieur_droite, form.booklet, t])

  const [scanning, setScanning] = useState(false)
  const [scanError, setScanError] = useState<string | null>(null)
  type DupCard = { id: string; nom: string; annee: number | null; marque: string | null; num: string | null; image_recto: string | null }
  const [dupWarning, setDupWarning] = useState<{ cards: DupCard[]; userId: string } | null>(null)
  const rectoBase64Ref    = useRef<string | null>(null)
  const geminiPrediction  = useRef<Record<string, any> | null>(null)
  const ebayHintsRef      = useRef<string[]>([])
  // Incremente a chaque nouveau recto uploade -- la recherche eBay par image
  // qui alimente ebayHintsRef part en arriere-plan avec un timeout de 3s cote
  // UI, mais le fetch sous-jacent n'est jamais annule s'il depasse ce delai.
  // Sans ce garde-fou, une reponse en retard (carte precedente) ecrasait
  // ebayHintsRef.current avec les indices eBay d'une AUTRE carte -- les
  // indices sont pourtant traites comme "autoritaires" par le prompt Gemini,
  // donc ca faussait silencieusement variation/numerotation sur la carte
  // suivante (signale par un utilisateur : "marche les 2-3 premieres cartes,
  // plus jamais ensuite").
  const ebayHintsGenRef   = useRef(0)
  const [waitingForVerso, setWaitingForVerso] = useState(false)
  // Après l'insertion : propose de ranger la carte dans un classeur de la bibliothèque
  const [binderPrompt, setBinderPrompt] = useState<{ userId: string; img: string; back?: string; nom: string } | null>(null)
  const [showBinderPicker, setShowBinderPicker] = useState(false)

  // Détecte l'orientation réelle de l'image (fiable quelle que soit la source : recadrage
  // manuel avec le toggle dédié, ou scan auto par CardScanner où les coins ajustés par
  // l'utilisateur peuvent produire un rendu à l'horizontale sans passer par ce toggle).
  const detectBlobOrientation = (blob: Blob): Promise<boolean> => {
    return new Promise(resolve => {
      const url = URL.createObjectURL(blob)
      const img = new Image()
      // Filet de sécurité : sur un blob pathologique (0 octet, format exotique...),
      // ni onload ni onerror ne se déclenchent forcément dans certains navigateurs —
      // sans ce timeout, uploadBlob() reste bloqué indéfiniment sur "upload en cours",
      // ce qui a l'air d'un plantage de l'app plutôt qu'une simple photo à réessayer.
      const timeout = setTimeout(() => { URL.revokeObjectURL(url); resolve(false) }, 5000)
      img.onload = () => { clearTimeout(timeout); URL.revokeObjectURL(url); resolve(img.naturalWidth > img.naturalHeight) }
      img.onerror = () => { clearTimeout(timeout); URL.revokeObjectURL(url); resolve(false) }
      img.src = url
    })
  }

  const uploadBlob = async (blob: Blob, side: 'recto' | 'verso' | 'il' | 'ir', hdBlob?: Blob | null, geminiBlob?: Blob | null) => {
    if (side === 'recto') setUploadingRecto(true)
    else if (side === 'verso') setUploadingVerso(true)
    else if (side === 'il') setUploadingIL(true)
    else setUploadingIR(true)
    setScannerModal(null)

    // Filet de sécurité global : une carte sur ~5000 fait planter/geler l'app à cette
    // étape (signalé par un utilisateur) sans qu'on ait pu reproduire la cause exacte
    // (fichier atypique, décodage qui échoue autrement qu'en erreur propre...). Sans ce
    // try/catch, une exception inattendue laissait le bouton bloqué en "upload en
    // cours" pour toujours — ça ressemble à un plantage même si ce n'en est pas un.
    // Mieux vaut un message d'erreur clair (photo à réessayer) qu'un blocage silencieux.
    try {
      const { user, unreachable } = await checkUser()
      if (!user) {
        setUploadingRecto(false); setUploadingVerso(false); setUploadingIL(false); setUploadingIR(false)
        // réseau injoignable : pas de renvoi vers la connexion (le membre est toujours connecté), simple nouvel essai
        if (unreachable) toast.error(T('connexionInstableLaPhoto'))
        else router.push('/connexion')
        return
      }

      const path = `cartes/${user.id}/${Date.now()}_${side}.jpg`
      const file = new File([blob], `${Date.now()}_${side}.jpg`, { type: 'image/jpeg' })
      // 644 : photo compressée, version HD et miniature partent EN MÊME TEMPS (avant : l'une après l'autre, donc la somme des trois délais).
      // La miniature n'est jamais attendue : elle s'ajoute à la fiche dès qu'elle est prête.
      const hdPath = hdBlob ? `cartes/${user.id}/${Date.now()}_${side}_hd.jpg` : null
      const mainUp = supabase.storage.from('avatars').upload(path, file, { upsert: true, cacheControl: '31536000' })
      const hdUp = hdBlob && hdPath ? supabase.storage.from('avatars').upload(hdPath, new File([hdBlob], `${Date.now()}_${side}_hd.jpg`, { type: 'image/jpeg' }), { upsert: true, cacheControl: '31536000' }) : null
      const thumbUp: Promise<string> | null = side === 'recto' ? (async () => {
        try {
          const tb = await makeThumb(blob)
          if (!tb) return ''
          const tPath = `cartes/${user.id}/${Date.now()}_recto_thumb.jpg`
          const { error: tErr } = await supabase.storage.from('avatars').upload(tPath, new File([tb], `${Date.now()}_recto_thumb.jpg`, { type: 'image/jpeg' }), { upsert: true, cacheControl: '31536000' })
          return tErr ? '' : supabase.storage.from('avatars').getPublicUrl(tPath).data.publicUrl
        } catch { return '' }
      })() : null
      hdUp?.catch(() => {})
      const { error } = await mainUp
      if (error) { toast.error(T('erreurUpload') + error.message); setUploadingRecto(false); setUploadingVerso(false); setUploadingIL(false); setUploadingIR(false); return }
      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      const url = data.publicUrl
      let hdUrl: string | null = null
      if (hdUp && hdPath) { try { const { error: hdError } = await hdUp; if (!hdError) hdUrl = supabase.storage.from('avatars').getPublicUrl(hdPath).data.publicUrl } catch { /* la HD reste facultative */ } }

      if (side === 'recto') {
        setForm(f => ({ ...f, image_recto: url, image_recto_hd: hdUrl || url, image_recto_thumb: '' })); setPreviewRecto(url); setUploadingRecto(false)
        // la miniature s'ajoute dès qu'elle est prête, seulement si c'est toujours la même photo
        thumbUp?.then(tu => { if (tu) setForm(f => (f.image_recto === url ? { ...f, image_recto_thumb: tu } : f)) })
        // Image envoyée à Gemini : la version 1200px dédiée si dispo, sinon la compressée par défaut.
        const rectoB64 = await new Promise<string>(res => { const reader = new FileReader(); reader.onload = () => res((reader.result as string).split(',')[1]); reader.readAsDataURL(geminiBlob || blob) })
        rectoBase64Ref.current = rectoB64
        ebayHintsRef.current = []
        const myGen = ++ebayHintsGenRef.current
        const { data: { session: ebaySession } } = await supabase.auth.getSession()
        if (ebaySession) {
          Promise.race([
            fetch('/api/ebay-image-search', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ebaySession.access_token}` }, body: JSON.stringify({ imageBase64: rectoB64 }) }).then(r => r.json()),
            new Promise<null>(r => setTimeout(() => r(null), 3000)),
          ]).then((ebayRes: any) => {
            // Ignore une reponse en retard qui ne correspond plus a la carte en cours.
            if (myGen !== ebayHintsGenRef.current) return
            if (ebayRes?.items?.length) ebayHintsRef.current = (ebayRes.items as { title: string }[]).slice(0, 5).map((i: { title: string }) => i.title).filter(Boolean)
          }).catch(() => {})
        }
        setWaitingForVerso(true)
      }
      else if (side === 'verso') {
        const versoHorizontal = await detectBlobOrientation(blob)
        setForm(f => ({ ...f, image_verso: url, image_verso_hd: hdUrl || url, verso_is_horizontal: versoHorizontal }))
        setPreviewVerso(url); setUploadingVerso(false); setWaitingForVerso(false); analyzeCard(geminiBlob || blob, true, rectoBase64Ref.current)
      }
      else if (side === 'il') { setForm(f => ({ ...f, image_interieur_gauche: url })); setPreviewIL(url); setUploadingIL(false) }
      else { setForm(f => ({ ...f, image_interieur_droite: url })); setPreviewIR(url); setUploadingIR(false) }
    } catch (e) {
      console.error('[uploadBlob]', e)
      toast.error(t('addcard_err_image_unreadable'))
      setUploadingRecto(false); setUploadingVerso(false); setUploadingIL(false); setUploadingIR(false)
    }
  }

  // Permet au bouton "Réessayer" (affiché après une erreur, ex: timeout côté API)
  // de relancer exactement la même analyse sans que l'utilisateur ait à remettre
  // la photo — signalé : obligé de réuploader le verso pour que l'analyse reparte.
  const lastAnalyzeRetryRef = useRef<(() => void) | null>(null)

  const analyzeCard = async (blob: Blob, isVerso = false, rectoBase64?: string | null) => {
    lastAnalyzeRetryRef.current = () => analyzeCard(blob, isVerso, rectoBase64)
    setScanning(true)
    setScanError(null)
    try {
      const base64 = await new Promise<string>(res => {
        const reader = new FileReader()
        reader.onload = () => res((reader.result as string).split(',')[1])
        reader.readAsDataURL(blob)
      })

      // Si c'est le verso ET qu'on a le recto → envoyer les deux ensemble
      const body = isVerso && rectoBase64
        ? { imageBase64: rectoBase64, imageBase64Verso: base64, mimeType: 'image/jpeg' }
        : { imageBase64: base64, mimeType: 'image/jpeg' }

      const { data: { session: scanSession } } = await supabase.auth.getSession()

      const resp = await fetch('/api/scan-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${scanSession?.access_token}` },
        body: JSON.stringify({ ...body, ebayHints: ebayHintsRef.current, itemType: form.item_type }),
      })
      const card = await resp.json()
      if (!resp.ok || card.error) {
        setScanError(card.error || T('erreur', { v0: resp.status }))
        return
      }
      geminiPrediction.current = card
      // Un champ tapé à la main pendant que ce scan tournait ne doit jamais être
      // écrasé par la réponse IA qui arrive après coup (voir touchedFieldsRef).
      const kept = touchedFieldsRef.current
      setForm(f => ({
        ...f,
        // Verso avec recto : toujours écraser variation/collection/num (le verso fait autorité)
        // Verso seul (sans recto) : ne remplir que les champs vides
        nom:        kept.has('nom')        ? f.nom        : (isVerso && !rectoBase64 && f.nom)        ? f.nom        : card.nom        || f.nom,
        equipe:     kept.has('equipe')     ? f.equipe     : (isVerso && !rectoBase64 && f.equipe)     ? f.equipe     : card.equipe     || f.equipe,
        annee:      kept.has('annee')      ? f.annee      : (isVerso && !rectoBase64 && f.annee)      ? f.annee      : card.annee      || f.annee,
        marque:     kept.has('marque')     ? f.marque     : (isVerso && !rectoBase64 && f.marque)     ? f.marque     : card.marque     || f.marque,
        collection: kept.has('collection') ? f.collection : card.collection || f.collection,
        variation:  kept.has('variation')  ? f.variation  : card.variation  !== undefined ? card.variation : f.variation,
        num:         kept.has('num')        ? f.num         : card.num         || f.num,
        card_number: kept.has('card_number') ? f.card_number : card.card_number || f.card_number,
        grade:      kept.has('grade')      ? f.grade      : (isVerso && !rectoBase64 && f.grade !== 'Raw') ? f.grade : card.grade || f.grade,
        rc:         f.rc   || (card.rc   ?? false),
        auto:       f.auto || (card.auto ?? false),
        patch:      f.patch || (card.patch ?? false),
        ...tcgFromScan(card, f),
      }))
    } catch (e: any) {
      setScanError(e.message)
    } finally {
      setScanning(false)
    }
  }

  const analyzeRectoOnly = async () => {
    if (!rectoBase64Ref.current) return
    lastAnalyzeRetryRef.current = analyzeRectoOnly
    setWaitingForVerso(false)
    setScanning(true)
    setScanError(null)
    try {
      const { data: { session: scanSession } } = await supabase.auth.getSession()
      const resp = await fetch('/api/scan-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${scanSession?.access_token}` },
        body: JSON.stringify({ imageBase64: rectoBase64Ref.current, ebayHints: ebayHintsRef.current, itemType: form.item_type }),
      })
      const card = await resp.json()
      if (!resp.ok || card.error) { setScanError(card.error || T('erreur', { v0: resp.status })); return }
      geminiPrediction.current = card
      const kept2 = touchedFieldsRef.current
      setForm(f => ({
        ...f,
        nom:        kept2.has('nom')        ? f.nom        : card.nom        || f.nom,
        equipe:     kept2.has('equipe')     ? f.equipe     : card.equipe     || f.equipe,
        annee:      kept2.has('annee')      ? f.annee      : card.annee      || f.annee,
        marque:     kept2.has('marque')     ? f.marque     : card.marque     || f.marque,
        collection: kept2.has('collection') ? f.collection : card.collection || f.collection,
        variation:  kept2.has('variation')  ? f.variation  : card.variation  !== undefined ? card.variation : f.variation,
        num:         kept2.has('num')        ? f.num         : card.num         || f.num,
        card_number: kept2.has('card_number') ? f.card_number : card.card_number || f.card_number,
        grade:      kept2.has('grade')      ? f.grade      : card.grade      || f.grade,
        rc:         f.rc   || (card.rc   ?? false),
        auto:       f.auto || (card.auto ?? false),
        patch:      f.patch || (card.patch ?? false),
        ...tcgFromScan(card, f),
      }))
    } catch (e: any) {
      setScanError(e.message)
    } finally {
      setScanning(false)
    }
  }

  const getDist = (touches: React.TouchList) =>
    Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY)

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true
    lastPointer.current = { x: e.clientX, y: e.clientY }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return
    const dx = e.clientX - lastPointer.current.x
    const dy = e.clientY - lastPointer.current.y
    lastPointer.current = { x: e.clientX, y: e.clientY }
    setImgTransform(t => ({ ...t, x: t.x + dx, y: t.y + dy }))
  }

  const handleMouseUp = () => { isDragging.current = false }

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      isDragging.current = true
      lastPointer.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    } else if (e.touches.length === 2) {
      isDragging.current = false
      lastDist.current = getDist(e.touches)
    }
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault()
    if (e.touches.length === 1 && isDragging.current) {
      const dx = e.touches[0].clientX - lastPointer.current.x
      const dy = e.touches[0].clientY - lastPointer.current.y
      lastPointer.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      setImgTransform(t => ({ ...t, x: t.x + dx, y: t.y + dy }))
    } else if (e.touches.length === 2) {
      const dist = getDist(e.touches)
      const delta = dist / lastDist.current
      lastDist.current = dist
      setImgTransform(t => ({ ...t, scale: Math.max(0.1, Math.min(10, t.scale * delta)) }))
    }
  }

  const handleTouchEnd = () => { isDragging.current = false }

  const [cropBusy, setCropBusy] = useState(false)
  useEffect(() => { setCropBusy(false) }, [cropModal])
  const applyCropAndUpload = async () => {
    if (cropBusy || !cropModal || !containerRef.current || !imgRef.current) return
    setCropBusy(true)
    await nextPaint()
    if (!containerRef.current || !imgRef.current) return
    const side = cropModal.side
    const cropRatio = cropRatioRef.current
    const container = containerRef.current
    const cw = container.clientWidth
    const ch = container.clientHeight
    const isH = cropRatio > 1
    const frameW = isH
      ? Math.min(cw * 0.90, ch * 0.82 * cropRatio)
      : Math.min(cw * 0.82, ch * 0.90 * cropRatio)
    const frameH = frameW / cropRatio

    const img = imgRef.current
    const angleRad = (rotation * Math.PI) / 180

    // Reproduire l'état visuel du cadre sur un canvas intermédiaire de la taille du container
    // puis extraire le rectangle du cadre à pleine résolution
    const frameX = (cw - frameW) / 2
    const frameY = (ch - frameH) / 2

    // pixelScale : ratio pixels naturels / pixels CSS -- non plafonné, pour garder le
    // rognage à la pleine résolution native de la photo (utilisé pour la version HD,
    // dediee au Viewer3D). La miniature 600x840 ci-dessous est dérivée de ce même
    // canvas par sous-échantillonnage, donc elle ne perd rien par rapport à avant.
    const cssDisplayedW = img.naturalWidth * imgTransform.scale
    const pixelScale = img.naturalWidth / cssDisplayedW

    const outCanvas = document.createElement('canvas')
    outCanvas.width = Math.round(frameW * pixelScale)
    outCanvas.height = Math.round(frameH * pixelScale)
    const outCtx = outCanvas.getContext('2d')!

    // Même transform que le CSS (translate + rotate + scale), décalé pour ne montrer que le cadre
    outCtx.translate(
      (cw / 2 + imgTransform.x - frameX) * pixelScale,
      (ch / 2 + imgTransform.y - frameY) * pixelScale
    )
    outCtx.rotate(angleRad)
    outCtx.scale(imgTransform.scale * pixelScale, imgTransform.scale * pixelScale)
    outCtx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2)

    // Derive de la taille reelle de outCanvas (deja rogne au bon ratio du format
    // choisi -- standard, slab, carre, panorama...) plutot qu'une taille fixe
    // 600x840/840x600 qui supposait toujours un ratio carte standard. Une taille
    // fixe etirait/ecrasait tout format dont le vrai ratio differe (slab en
    // particulier, bien plus elance qu'une carte standard) -- signale en prod
    // ("l'image est deformee dans la galerie"). Meme logique de mise a l'echelle
    // que hdCanvas ci-dessous, plafonnee a 840px sur le plus grand cote (taille
    // de la miniature d'avant).
    const finalCanvas = document.createElement('canvas')
    const thumbScale = Math.min(1, 840 / Math.max(outCanvas.width, outCanvas.height))
    finalCanvas.width = Math.round(outCanvas.width * thumbScale)
    finalCanvas.height = Math.round(outCanvas.height * thumbScale)
    const finalCtx = finalCanvas.getContext('2d')!
    finalCtx.drawImage(outCanvas, 0, 0, finalCanvas.width, finalCanvas.height)

    setCropModal(null)

    // HD (pour le Viewer3D uniquement) seulement pour recto/verso -- inutile pour les
    // pages intérieures de reliure (il/ir), jamais affichées en 3D. Plafonné à 1920px (FHD, qualité 80 : très bonne qualité demandée par le propriétaire, sans fichiers trop lourds)
    // (largement au-dessus du 600x840 d'avant) pour éviter des fichiers énormes/lents
    // sur les photos très haute résolution, tout en gardant une qualité proche de l'original.
    const wantsHd = side === 'recto' || side === 'verso'
    let hdBlob: Blob | null = null
    if (wantsHd) {
      const hdScale = Math.min(1, 1920 / Math.max(outCanvas.width, outCanvas.height)) // FHD minimum sur le grand côté
      const hdCanvas = document.createElement('canvas')
      hdCanvas.width = Math.round(outCanvas.width * hdScale)
      hdCanvas.height = Math.round(outCanvas.height * hdScale)
      hdCanvas.getContext('2d')!.drawImage(outCanvas, 0, 0, hdCanvas.width, hdCanvas.height)
      hdBlob = await new Promise(res => hdCanvas.toBlob(b => res(b), 'image/jpeg', 0.8))
    }

    // Image envoyée à Gemini pour l'identification : 1200px max (mesuré : le coût Gemini
    // est identique jusqu'à ~1600-1920px, donc aucune raison de se limiter à 600x840 comme
    // avant -- ça laissait le texte fin illisible pour rien). Dérivée du même canvas HD.
    let geminiBlob: Blob | null = null
    if (wantsHd) {
      const geminiScale = Math.min(1, 1200 / Math.max(outCanvas.width, outCanvas.height))
      const geminiCanvas = document.createElement('canvas')
      geminiCanvas.width = Math.round(outCanvas.width * geminiScale)
      geminiCanvas.height = Math.round(outCanvas.height * geminiScale)
      geminiCanvas.getContext('2d')!.drawImage(outCanvas, 0, 0, geminiCanvas.width, geminiCanvas.height)
      geminiBlob = await new Promise(res => geminiCanvas.toBlob(b => res(b), 'image/jpeg', 0.90))
    }

    finalCanvas.toBlob(async (blob) => {
      if (!blob) { setUploadingRecto(false); setUploadingVerso(false); setUploadingIL(false); setUploadingIR(false); return }
      await uploadBlob(blob, side, hdBlob, geminiBlob)
    }, 'image/jpeg', 0.80)
  }

  const resetForm = () => {
    clearDraft()
    setForm({
      nom: '', equipe: '', annee: '', marque: '', collection: '', variation: '', notes_perso: '', notes_perso_public: true,
      grade: 'Raw', cert_number: '', num: '', card_number: '', rc: false, auto: false, patch: false, printing_plate: false, booklet: false,
      is_horizontal: false, format: 'standard', collection_tag: '', disponible_vente: false, quantite: '1', prix_vente: '',
      image_recto: '', image_verso: '', image_interieur_gauche: '', image_interieur_droite: '',
      image_recto_hd: '', image_verso_hd: '', image_recto_thumb: '',
      verso_is_horizontal: null, item_type: 'card',
      lien_vinted: '', lien_ebay: '',
      jeu: '', rarete: '', langue: '', edition: '', etat: '', tcg_ref: '',
    })
    setPreviewRecto(null); setPreviewVerso(null); setPreviewIL(null); setPreviewIR(null)
    setBinderPrompt(null); setShowBinderPicker(false)
    setDesignation(''); setDesignationDone(false); setShowDesignation(false)
    setScanError(null); setWaitingForVerso(false); rectoBase64Ref.current = null; ebayHintsRef.current = []; ebayHintsGenRef.current++; geminiPrediction.current = null
    // Sans ce clear, un champ corrige a la main sur une carte precedente
    // (ex: "équipe") restait marque "touché" pour toujours -> le résultat
    // Gemini de TOUTES les cartes suivantes de la session était ignoré pour
    // ce champ, qui restait vide (voir kept.has(...) plus bas).
    touchedFieldsRef.current.clear()
    // "Ajouter une autre carte" repart du formulaire vide, mais la page restait
    // scrollée là où l'utilisateur avait fini (confirmation d'ajout, en bas) — le
    // formulaire ré-affiché en haut n'était pas visible sans scroller manuellement.
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const doInsert = async (uid: string) => {
    const row: Record<string, unknown> = {
      user_id: uid, nom: form.nom, equipe: form.equipe || null, annee: form.annee || null,
      marque: form.marque || null, collection: form.collection || null, variation: form.variation || null,
      notes_perso: form.notes_perso || null, notes_perso_public: form.notes_perso_public, grade: form.grade,
      num: form.num || null, card_number: form.card_number || null, cert_number: form.cert_number || null,
      rc: form.rc, auto: form.auto, patch: form.patch, printing_plate: form.printing_plate, booklet: form.booklet,
      format: form.format || 'standard',
      is_horizontal: form.format === 'horizontal',
      verso_is_horizontal: form.verso_is_horizontal,
      image_recto: form.image_recto || null, image_verso: form.image_verso || null,
      image_recto_hd: form.image_recto_hd || null, image_verso_hd: form.image_verso_hd || null,
      image_interieur_gauche: form.image_interieur_gauche || null,
      image_interieur_droite: form.image_interieur_droite || null,
      collection_tag: form.collection_tag || null,
      disponible_vente: form.disponible_vente,
      // n'est envoyée que si > 1 : la base reste compatible tant que la migration quantité n'est pas appliquée
      ...((parseInt(form.quantite, 10) || 1) > 1 ? { quantite: Math.min(999, parseInt(form.quantite, 10)) } : {}),
      // prix facultatif ; retirer Vente/Trade retire le prix
      prix_vente: form.disponible_vente ? parsePrice(form.prix_vente) : null,
      lien_vinted: form.lien_vinted || null,
      lien_ebay: form.lien_ebay || null,
      item_type: form.item_type || 'card',
      ...(form.image_recto_thumb ? { image_recto_thumb: form.image_recto_thumb } : {}),
      ...(isTcg(form.jeu) ? { jeu: form.jeu, rarete: form.rarete || null, langue: form.langue || null, edition: form.edition || null, etat: form.etat || null, tcg_ref: form.tcg_ref || null } : {}),
    }
    let { error } = await supabase.from('cartes_manuelles').insert(row)
    // colonne image_recto_thumb ajoutée par la migration 20261117 : tant qu'elle manque, on enregistre sans la miniature
    if (error && /image_recto_thumb/.test(error.message)) { delete row.image_recto_thumb; ({ error } = await supabase.from('cartes_manuelles').insert(row)) }
    if (error) { toast.error(T('erreur2') + error.message); setSaving(false); return }
    // prix privé (ou valeur estimée d'une carte en vente) : enregistré comme valeur de la carte, visible par le propriétaire seul
    { const amt = parsePrice(form.prix_vente); if (amt != null && form.image_recto) await supabase.from('card_values').upsert({ user_id: uid, card_key: form.image_recto, valeur: amt }, { onConflict: 'user_id,card_key' }) }
    galleryMemClear(userId) // la galerie en mémoire n'a pas cette carte : elle sera rechargée
    clearDraft()
    const { data: { session } } = await supabase.auth.getSession()
    fetch('/api/wishlist-notify', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}` },
      body: JSON.stringify({
        card: { nom: form.nom, equipe: form.equipe, annee: form.annee, marque: form.marque, collection: form.collection, variation: form.variation, num: form.num, rc: form.rc, auto: form.auto, patch: form.patch },
        cardUserId: uid,
      }),
    }).catch(() => {})
    // Attendu (pas fire-and-forget comme wishlist-notify ci-dessus) : la reponse
    // porte le nouveau total de cartes, necessaire pour detecter un jalon rond
    // juste en dessous -- seul cout : un aller-retour deja fait de toute facon.
    const cardAddedTotal = await fetch('/api/card-added', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}` },
      body: JSON.stringify({ userId: uid, rc: form.rc, auto: form.auto, patch: form.patch, num: !!form.num }),
    }).then(r => r.json()).then(d => d.total as number | undefined).catch(() => undefined)

    setSaving(false)

    // Premiere carte JAMAIS ajoutee sur cet appareil : petit moment "wow" avant
    // meme le premier badge (flag local, meme pattern que badges-seen-* dans
    // BadgeBox.tsx -- pas de round-trip DB, juste un signal une fois par appareil).
    const firstCardKey = 'first-card-celebrated'
    if (!localStorage.getItem(firstCardKey)) {
      localStorage.setItem(firstCardKey, '1')
      hapticSuccess()
      fireConfetti()
      toast.success(t('addcard_first_card_celebration'))
    } else if (cardAddedTotal !== undefined) {
      // Jalons ronds de collection (100e/500e/1000e/2500e/5000e carte) --
      // stats_total est deja suivi (podium, badges) mais jamais celebre en
      // dehors des badges eux-memes. Double salve de confetti pour marquer
      // le coup plus fort qu'une celebration de badge normale.
      const MILESTONES = [100, 500, 1000, 2500, 5000, 10000]
      if (MILESTONES.includes(cardAddedTotal)) {
        hapticSuccess()
        fireConfetti()
        setTimeout(() => fireConfetti(), 250)
        toast.success(t('addcard_milestone_celebration').replace('{n}', String(cardAddedTotal)))
      }
    }

    if (form.image_recto) {
      // back manquant ici -> binder_slots.img_back enregistre a null malgre un
      // image_verso deja present sur la carte, meme si elle est rangee dans un
      // classeur quelques secondes apres son ajout (signale : dos absent dans
      // les classeurs pour les cartes "nouvellement saisies" uniquement).
      setBinderPrompt({ userId: uid, img: form.image_recto, back: form.image_verso || undefined, nom: form.nom })
    } else {
      router.push(`/galerie/${userId}`)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.nom) { toast.error(t('addcard_err_name_required')); return }
    setSaving(true)

    const { user, unreachable } = await checkUser()
    if (!user && unreachable) { toast.error(T('connexionInstableLaCarte')); setSaving(false); return }
    if (!user) { router.push('/connexion'); return }
    // Seul un membre connecté ajoute des cartes, et toujours dans SA galerie (l'enregistrement utilise user.id, jamais l'adresse).
    // Avant : si l'adresse (pseudo court, pseudo en doublon, résolution lente) ne se traduisait pas en identifiant, le membre pourtant connecté
    // était renvoyé vers la connexion. Maintenant on ne l'y renvoie que s'il n'est pas connecté ; si l'adresse désigne la galerie de quelqu'un d'autre,
    // on le dit et on l'emmène dans la sienne.
    const routeId = await resolveRouteUserId(userId)
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(routeId) && routeId !== user.id) {
      toast.error(T('cetteGalerieNEstPas')); setSaving(false); router.push(`/galerie/${user.id}/ajouter`); return
    }

    // Doublon = nom + année + marque + collection + variation + numérotation + RC/auto/patch
    // identiques (tout doit matcher, ex: "Les Bleus Blue 11/25" ≠ "Les Bleus Red 11/25" même
    // si le reste est pareil — plusieurs parallèles d'un set peuvent partager le même tirage).
    // Si nom/année/marque est vide, on ne peut pas conclure → on laisse passer
    let dups: DupCard[] | null = null
    if (form.nom.trim() && form.annee && form.marque.trim()) {
      let q = supabase
        .from('cartes_manuelles')
        .select('id, nom, annee, marque, num, image_recto')
        .eq('user_id', user.id)
        .ilike('nom', form.nom.trim())
        // annee est une colonne TEXTE (peut contenir "2007-08", pas juste une année
        // simple) — parseInt() tronquait ça à 2007 et ne matchait jamais la valeur
        // réelle stockée, désactivant silencieusement la détection de doublon pour
        // tout sport en format saison (hockey, basket...).
        .eq('annee', form.annee)
        .ilike('marque', form.marque.trim())
        .eq('rc', form.rc).eq('auto', form.auto).eq('patch', form.patch)
      q = form.num.trim() ? q.eq('num', form.num.trim()) : q.is('num', null)
      q = form.collection.trim() ? q.ilike('collection', form.collection.trim()) : q.is('collection', null)
      q = form.variation.trim() ? q.ilike('variation', form.variation.trim()) : q.is('variation', null)
      const { data } = await q.limit(5)
      dups = data as DupCard[] | null
    }

    if (dups && dups.length > 0) {
      setDupWarning({ cards: dups as DupCard[], userId: user.id })
      setSaving(false)
      return
    }

    await doInsert(user.id)
  }

  // ImageUploader is defined at module scope (below) to prevent React from unmounting
  // it on every parent re-render — a nested component definition creates a new reference each time.

  return (
    <div style={{ maxWidth: 700, margin: '40px auto', fontFamily: 'Inter, sans-serif', padding: '0 10px' }}>
      <Link href={`/galerie/${userId}`} style={{ color: '#003DA6', fontWeight: 700, fontSize: 14, display: 'inline-block', marginBottom: 20 }}>
        ← {t('addcard_back_to_gallery')}
      </Link>
      <h1 style={{ fontWeight: 900, fontSize: 28, marginBottom: 20 }}>
        {t('addcard_title_add')}
      </h1>

      {(collectionFocus !== 'sport' || !!form.jeu) && (
        <TcgKindPicker value={form.jeu} lang={lang} onChange={jeu => setForm(f => ({
          ...f, jeu, item_type: 'card', marque: jeu ? (getTcgGame(jeu)?.publisher || f.marque) : (isTcg(f.jeu) ? '' : f.marque),
          ...(jeu ? { equipe: '', rc: false, auto: false, patch: false, printing_plate: false, num: '', booklet: false } : { rarete: '', langue: '', edition: '', etat: '', tcg_ref: '' }),
        }))} />
      )}

      {/* Sélecteur de type */}
      <div style={{ display: isTcg(form.jeu) ? 'none' : 'flex', gap: 10, marginBottom: 24 }}>
        {([
          { id: 'card',        icon: '🃏', label: t('addcard_type_card') },
          { id: 'memorabilia', icon: '🏆', label: t('addcard_type_memorabilia') },
        ] as const).map(t => (
          <button key={t.id} type="button" onClick={() => setForm(f => ({ ...f, item_type: t.id, grade: '' }))}
            style={{
              padding: '12px 22px', borderRadius: 12, cursor: 'pointer', fontWeight: 800, fontSize: 14, transition: '0.15s',
              border: form.item_type === t.id ? '2px solid #003DA6' : '2px solid #e0e0e0',
              background: form.item_type === t.id ? '#003DA6' : 'white',
              color: form.item_type === t.id ? 'white' : '#333',
              display: 'flex', alignItems: 'center', gap: 7,
            }}>
            <span style={{ fontSize: 20 }}>{t.icon}</span><span>{t.label}</span>
          </button>
        ))}
      </div>

      <Link href={`/galerie/${userId}/ajouter-lot`} className="da-lot-entry">{T('ajouterPlusieursCartesD')}</Link>
      {draftOffer && (
        <div className="da-draft" role="status">
          <div style={{ flex: '1 1 100%', minWidth: 0 }}>
            <b>{T('reprendreTonBrouillon')}</b>
            <div className="da-draft-sub">{T('enregistre', { v0: [draftOffer.form.nom, draftOffer.form.annee, draftOffer.form.marque].filter(Boolean).join(' · ') || T('carteEnCours'), v1: new Date(draftOffer.at).toLocaleString(currentLocale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) })}</div>
          </div>
          <button type="button" className="da-confirm-btn primary" onClick={resumeDraft}>Reprendre</button>
          <button type="button" className="da-confirm-btn" onClick={discardDraft}>{T('repartirDeZero')}</button>
        </div>
      )}
      <form onSubmit={handleSubmit}>
        {/* Format -- avant les photos : determine leur ratio de cadrage juste en dessous */}
        {form.item_type === 'card' && !isTcg(form.jeu) && (
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 10 }}>Format</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {SELECTABLE_FORMATS.map(fmt => (
              <button key={fmt.id} type="button" onClick={() => setForm({ ...form, format: fmt.id, booklet: false })}
                style={{
                  padding: '8px 14px', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: 12, transition: '0.15s',
                  border: (!form.booklet && form.format === fmt.id) ? '2px solid #003DA6' : '2px solid #e0e0e0',
                  background: (!form.booklet && form.format === fmt.id) ? '#003DA6' : 'white',
                  color: (!form.booklet && form.format === fmt.id) ? 'white' : '#333',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, minWidth: 64,
                }}>
                <span style={{ fontSize: 18, lineHeight: 1 }}>{fmt.icon}</span>
                <span>{fmt.label}</span>
              </button>
            ))}
            {/* Booklet = type de carte à part (carte multi-pages), placé avec les formats */}
            <button type="button" onClick={() => setForm(f => ({ ...f, booklet: !f.booklet }))}
              style={{
                padding: '8px 14px', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: 12, transition: '0.15s',
                border: form.booklet ? '2px solid #7b1fa2' : '2px solid #e0e0e0',
                background: form.booklet ? '#7b1fa2' : 'white',
                color: form.booklet ? 'white' : '#333',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, minWidth: 64,
              }}>
              <span style={{ fontSize: 18, lineHeight: 1 }}>📖</span>
              <span>Booklet</span>
            </button>
          </div>
          {form.booklet && <p style={{ fontSize: 12, color: '#888', margin: '8px 0 0' }}>{t('addcard_photos_required')}</p>}
        </div>
        )}

        {/* Photos couvertures */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: form.booklet ? 16 : 24 }}>
          <ImageUploader side="recto" label={form.booklet ? t('addcard_front_cover_booklet') : t('addcard_front_photo')} preview={previewRecto} uploading={uploadingRecto} aspect={getFormat(form.format).displayRatio !== '2.5/3.5' ? getFormat(form.format).displayRatio : undefined} lang={lang} onClear={() => { setForm(f => ({ ...f, image_recto: '' })); setPreviewRecto(null); setWaitingForVerso(false); rectoBase64Ref.current = null; ebayHintsRef.current = []; ebayHintsGenRef.current++ }} onFileChange={handleFileChange} onCameraClick={setCameraModal} />
          <ImageUploader side="verso" label={form.booklet ? t('addcard_back_cover_booklet') : t('addcard_back_photo')} preview={previewVerso} uploading={uploadingVerso} aspect={(form.verso_is_horizontal ?? (form.format === 'horizontal' || form.is_horizontal)) ? '3.5/2.5' : (getFormat(form.format).displayRatio !== '2.5/3.5' ? getFormat(form.format).displayRatio : undefined)} lang={lang} onClear={() => { setForm(f => ({ ...f, image_verso: '' })); setPreviewVerso(null) }} onFileChange={handleFileChange} onCameraClick={setCameraModal} />
        </div>

        {/* Photos intérieures (booklet seulement) */}
        {form.booklet && (
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', color: '#7b1fa2', marginBottom: 10 }}>
              📖 {t('addcard_interior_pages')}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <ImageUploader side="il" label={t('addcard_left_page')} preview={previewIL} uploading={uploadingIL} aspect="3.5/2.5" lang={lang} onClear={() => { setForm(f => ({ ...f, image_interieur_gauche: '' })); setPreviewIL(null) }} onFileChange={handleFileChange} onCameraClick={setCameraModal} />
              <ImageUploader side="ir" label={t('addcard_right_page')} preview={previewIR} uploading={uploadingIR} aspect="3.5/2.5" lang={lang} onClear={() => { setForm(f => ({ ...f, image_interieur_droite: '' })); setPreviewIR(null) }} onFileChange={handleFileChange} onCameraClick={setCameraModal} />
            </div>
          </div>
        )}

        {waitingForVerso && !scanning && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f0f7ff', border: '1.5px solid #c0d8ff', borderRadius: 10, padding: '10px 16px', marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#003DA6', flex: 1 }}>
              {t('addcard_add_back_hint')}
            </span>
            <button type="button" onClick={analyzeRectoOnly} style={{ padding: '6px 14px', borderRadius: 8, border: '1.5px solid #003DA6', background: 'white', color: '#003DA6', fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 }}>
              {t('addcard_analyze_no_back')}
            </button>
          </div>
        )}
        {scanning && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f0f7ff', border: '1.5px solid #c0d8ff', borderRadius: 10, padding: '10px 16px', marginBottom: 4 }}>
            <div style={{ width: 16, height: 16, border: '2px solid #003DA6', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0 }} />
            <span style={{ fontSize: 13, fontWeight: 600, color: '#003DA6' }}>
              {t('addcard_analyzing')}
            </span>
          </div>
        )}
        {scanError && (
          <div style={{ background: '#fff5f5', border: '1.5px solid #ffc0c0', borderRadius: 10, padding: '10px 16px', marginBottom: 4, fontSize: 12, color: '#c0392b', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ flexShrink: 0 }}>{scanError.startsWith('Trop de requêtes') ? '⏳' : '⚠️'}</span>
            <span style={{ flex: 1 }}>{scanError}</span>
            {lastAnalyzeRetryRef.current && (
              <button type="button" onClick={() => lastAnalyzeRetryRef.current?.()}
                style={{ flexShrink: 0, padding: '5px 12px', borderRadius: 8, border: '1.5px solid #c0392b', background: 'white', color: '#c0392b', fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {t('addcard_retry_analyze')}
              </button>
            )}
          </div>
        )}

        <div style={{ background: 'white', borderRadius: 16, padding: 30, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Saisie rapide par désignation (façon Beckett) */}
          <div style={{ border: '1.5px dashed #cbd5e1', borderRadius: 12, padding: showDesignation ? 16 : 0, background: '#f8faff', display: isTcg(form.jeu) ? 'none' : undefined }}>
            <button type="button" onClick={() => setShowDesignation(v => !v)}
              style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: showDesignation ? '0 0 12px' : '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#003DA6', fontWeight: 800, fontSize: 13 }}>
              <span>⚡ {t('addcard_fill_from_designation')}</span>
              <span style={{ fontSize: 16 }}>{showDesignation ? '▲' : '▼'}</span>
            </button>
            {showDesignation && (
              <>
                <textarea
                  value={designation}
                  onChange={e => { setDesignation(e.target.value); setDesignationDone(false) }}
                  rows={2}
                  placeholder={t('addcard_ex_designation')}
                  style={{ width: '100%', boxSizing: 'border-box', borderRadius: 8, border: '1.5px solid #cbd5e1', padding: '10px 12px', fontSize: 13, fontFamily: 'inherit', resize: 'vertical' }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                  <button type="button"
                    onClick={() => {
                      const parsed = parseDesignation(designation)
                      if (!designation.trim()) return
                      setForm(f => ({
                        ...f,
                        nom:         parsed.nom         ?? f.nom,
                        annee:       parsed.annee       ?? f.annee,
                        marque:      parsed.marque      ?? f.marque,
                        collection:  parsed.collection  ?? f.collection,
                        card_number: parsed.card_number ?? f.card_number,
                        num:         parsed.num         ?? f.num,
                        rc:    f.rc    || !!parsed.rc,
                        auto:  f.auto  || !!parsed.auto,
                        patch: f.patch || !!parsed.patch,
                        printing_plate: f.printing_plate || !!parsed.printing_plate,
                      }))
                      setDesignationDone(true)
                    }}
                    style={{ background: '#003DA6', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 16px', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
                    {t('addcard_fill_fields_btn')}
                  </button>
                  {designationDone && (
                    <span style={{ fontSize: 12, color: '#2e7d32', fontWeight: 700 }}>
                      ✓ {t('addcard_fields_filled')}
                    </span>
                  )}
                </div>
                <p style={{ fontSize: 11, color: '#94a3b8', margin: '8px 0 0', lineHeight: 1.4 }}>
                  {t('addcard_designation_format_hint')}
                </p>
              </>
            )}
          </div>

          {isTcg(form.jeu) ? (
            <>
              <TcgFields lang={lang} form={form} onChange={patch => setForm(f => ({ ...f, ...patch }))} />
              <NotesPersoField value={form.notes_perso} isPublic={form.notes_perso_public}
                onChange={v => setField('notes_perso', v)} onTogglePublic={() => setForm(f => ({ ...f, notes_perso_public: !f.notes_perso_public }))} />
            </>
          ) : (
          <>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>
              {t('addcard_player_name')}
            </label>
            <input required value={form.nom} onChange={e => setField('nom', e.target.value)} placeholder={t('addcard_ex_player_name')} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('gallery_team')}</label>
              <input value={form.equipe} onChange={e => setField('equipe', e.target.value)} placeholder={t('addcard_ex_team')} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('gallery_year')}</label>
              <input value={form.annee} onChange={e => setField('annee', e.target.value)} placeholder={t('addcard_ex_year')} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('picker_brand')}</label>
              <input value={form.marque} onChange={e => setField('marque', e.target.value)} placeholder={t('addcard_ex_brand')} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('addcard_label_collection')}</label>
              <input value={form.collection} onChange={e => setField('collection', e.target.value)} placeholder={t('addcard_ex_collection')} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('addcard_label_variation')} <HelpTip text={T('versionParticuliereDeLa')} /></label>
              <input value={form.variation} onChange={e => setField('variation', e.target.value)} placeholder={t('addcard_ex_variation')} />
            </div>
            {form.item_type === 'memorabilia' ? (
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Patch <HelpTip text={T('morceauDeMaillotOu')} /></label>
                <input value={form.card_number} onChange={e => setField('card_number', e.target.value)} placeholder={t('addcard_ex_patch_desc')} />
              </div>
            ) : (
              <NotesPersoField value={form.notes_perso} isPublic={form.notes_perso_public}
                onChange={v => setField('notes_perso', v)} onTogglePublic={() => setForm(f => ({ ...f, notes_perso_public: !f.notes_perso_public }))} />
            )}
          </div>

          {form.item_type === 'memorabilia' && (
            <NotesPersoField value={form.notes_perso} isPublic={form.notes_perso_public}
              onChange={v => setField('notes_perso', v)} onTogglePublic={() => setForm(f => ({ ...f, notes_perso_public: !f.notes_perso_public }))} />
          )}

          {form.item_type !== 'memorabilia' ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Grade <HelpTip text={T('noteDonneeParUne')} /></label>
                  <input value={form.grade} onChange={e => setField('grade', e.target.value)} placeholder={t('addcard_ex_grade')} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('addcard_label_card_num')} <HelpTip text={T('leNumeroImprimeSur')} /></label>
                  <input value={form.card_number} onChange={e => setField('card_number', e.target.value)} placeholder={t('addcard_ex_card_num')} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('addcard_label_numbering')} <HelpTip text={T('pourUneCarteA')} /></label>
                  <input value={form.num} onChange={e => setField('num', e.target.value)} placeholder={t('addcard_ex_numbering')} />
                </div>
              </div>
              {form.grade.trim() && form.grade.trim().toLowerCase() !== 'raw' && (
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('addcard_label_cert_num')} <HelpTip text={T('numeroDeCertificationInscrit')} /></label>
                  <input value={form.cert_number} onChange={e => setForm({ ...form, cert_number: e.target.value })} placeholder={t('addcard_ex_cert_num')} />
                </div>
              )}
            </>
          ) : (
            <>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 8 }}>{t('addcard_label_size')}</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  {['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'].map(s => (
                    <button key={s} type="button" onClick={() => setForm(f => ({ ...f, grade: f.grade === s ? '' : s }))}
                      style={{ padding: '6px 12px', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 12, transition: '0.1s',
                        border: form.grade === s ? '2px solid #003DA6' : '2px solid #e0e0e0',
                        background: form.grade === s ? '#003DA6' : 'white', color: form.grade === s ? 'white' : '#555' }}>
                      {s}
                    </button>
                  ))}
                </div>
                <input value={form.grade} onChange={e => setField('grade', e.target.value)}
                  placeholder={t('addcard_ex_size')} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('addcard_label_numbering_limited')}</label>
                <input value={form.num} onChange={e => setField('num', e.target.value)} placeholder={t('addcard_ex_numbering_limited')} />
              </div>
            </>
          )}

          <div>
            <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>
              {t('addcard_add_to_collection_placeholder')}
            </label>
            <CollectionTagSelect userId={ownerId} value={form.collection_tag} onChange={tag => setForm({ ...form, collection_tag: tag })} />
          </div>

          {/* Disponibilité vente / trade */}
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '10px 14px', borderRadius: 10, border: `2px solid ${form.disponible_vente ? '#003DA6' : '#e0e0e0'}`, background: form.disponible_vente ? '#f0f4ff' : 'white', transition: '0.15s' }}>
            <div onClick={() => setForm(f => ({ ...f, disponible_vente: !f.disponible_vente }))}
              style={{ width: 36, height: 20, borderRadius: 10, background: form.disponible_vente ? '#003DA6' : '#ddd', position: 'relative', flexShrink: 0, transition: '0.2s' }}>
              <div style={{ position: 'absolute', top: 2, left: form.disponible_vente ? 18 : 2, width: 16, height: 16, borderRadius: '50%', background: '#fff', transition: '0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
            </div>
            <span style={{ fontWeight: 700, fontSize: 13, color: form.disponible_vente ? '#003DA6' : '#666' }}>
              {t('addcard_available_sale')}
            </span>
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label htmlFor="qte" style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888' }}>Exemplaires</label>
            <input id="qte" type="number" inputMode="numeric" min={1} max={999} value={form.quantite} onChange={e => setForm(f => ({ ...f, quantite: e.target.value }))}
              style={{ width: 80, padding: '8px 10px', borderRadius: 8, border: '1.5px solid #ddd', fontSize: 14 }} />
            <span style={{ fontSize: 12, color: '#888' }}>{T('memeCarteEnPlusieurs')}</span>
          </div>
          <PriceFormField value={form.prix_vente} onChange={v => setForm(f => ({ ...f, prix_vente: v }))} isPublic={form.disponible_vente} onPublicChange={v => setForm(f => ({ ...f, disponible_vente: v }))} />
          {form.disponible_vente && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 14px', borderRadius: 10, background: '#f0f4ff', border: '2px solid #003DA6' }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#009B77', display: 'block', marginBottom: 4 }}>🛍️ Lien Vinted (facultatif)</label>
                <input type="url" value={form.lien_vinted} onChange={e => setForm({ ...form, lien_vinted: e.target.value })}
                  placeholder="https://www.vinted.fr/items/..."
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #cce0d4', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#E53238', display: 'block', marginBottom: 4 }}>🛒 Lien eBay (facultatif)</label>
                <input type="url" value={form.lien_ebay} onChange={e => setForm({ ...form, lien_ebay: e.target.value })}
                  placeholder="https://www.ebay.fr/itm/..."
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #f5c6c7', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
              </div>
            </div>
          )}

          {form.item_type !== 'memorabilia' ? (
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 10 }}>{t('addcard_features')}</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {[
                { key: 'rc', label: 'RC', activeBg: '#F97316' },
                { key: 'auto', label: 'AUTO', activeBg: '#3B82F6' },
                { key: 'patch', label: 'PATCH', activeBg: '#EF4444' },
                { key: 'printing_plate', label: 'PRINTING PLATE', activeBg: '#111827' },
              ].map(tag => (
                <button key={tag.key} type="button" onClick={() => setForm({ ...form, [tag.key]: !(form as any)[tag.key] })}
                  style={{ padding: '10px 20px', border: 'none', borderRadius: 20, cursor: 'pointer', fontWeight: 900, fontSize: 13, transition: '0.2s',
                    background: (form as any)[tag.key] ? tag.activeBg : '#f0f0f0', color: (form as any)[tag.key] ? 'white' : '#333' }}>
                  {tag.label}
                </button>
              ))}
            </div>
          </div>
          ) : (
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 10 }}>{t('addcard_authentication')}</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {[
                { key: 'rc',   label: t('addcard_coa_included'), activeBg: '#7b1fa2' },
                { key: 'auto', label: t('addcard_autographed'), activeBg: '#2e7d32' },
                { key: 'patch', label: t('addcard_game_worn'), activeBg: '#c0392b' },
              ].map(tag => (
                <button key={tag.key} type="button" onClick={() => setForm({ ...form, [tag.key]: !(form as any)[tag.key] })}
                  style={{ padding: '10px 20px', border: 'none', borderRadius: 20, cursor: 'pointer', fontWeight: 800, fontSize: 13, transition: '0.2s',
                    background: (form as any)[tag.key] ? tag.activeBg : '#f0f0f0', color: (form as any)[tag.key] ? 'white' : '#333' }}>
                  {tag.label}
                </button>
              ))}
            </div>
            {form.auto && (
              <div style={{ marginTop: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 8 }}>
                  {t('addcard_signed_by')}
                </label>
                <input value={form.cert_number} onChange={e => setForm({ ...form, cert_number: e.target.value })} placeholder={t('addcard_ex_player_name')} />
              </div>
            )}
          </div>
          )}

          </>
          )}

          <button type="submit" disabled={saving} className="btn-main btn-primary" style={{ marginTop: 8 }}>
            {saving ? '...' : t('addcard_submit_add')}
          </button>
        </div>
      </form>

      {/* Modal doublon */}
      {dupWarning && createPortal(
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        }}>
          <div style={{
            background: 'white', borderRadius: 16, padding: '28px 24px', maxWidth: 420, width: '100%',
            boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
          }}>
            <div style={{ fontSize: 28, marginBottom: 8, textAlign: 'center' }}>⚠️</div>
            <h3 style={{ fontSize: 17, fontWeight: 900, color: '#111', margin: '0 0 6px', textAlign: 'center' }}>
              {t('addcard_dup_title')}
            </h3>
            <p style={{ fontSize: 13, color: '#666', margin: '0 0 16px', textAlign: 'center' }}>
              {dupWarning.cards.length > 1 ? t('addcard_dup_count_other').replace('{n}', String(dupWarning.cards.length)) : t('addcard_dup_count_one')}
            </p>
            {/* Aperçu des doublons */}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 20, flexWrap: 'wrap' }}>
              {dupWarning.cards.slice(0, 4).map(c => (
                <div key={c.id} style={{ textAlign: 'center' }}>
                  {c.image_recto
                    ? <img src={c.image_recto} alt={c.nom} style={{ width: 72, height: 100, objectFit: 'cover', borderRadius: 6, display: 'block' }} />
                    : <div style={{ width: 72, height: 100, background: '#f0f0f0', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>🃏</div>
                  }
                  <div style={{ fontSize: 10, color: '#999', marginTop: 4, maxWidth: 72, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.annee}{c.marque ? ` · ${c.marque}` : ''}{c.num ? ` · ${c.num}` : ''}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => { setDupWarning(null) }}
                style={{ flex: 1, padding: '11px 0', borderRadius: 10, border: '2px solid #e0e0e0', background: 'white', fontWeight: 700, fontSize: 14, cursor: 'pointer', color: '#333' }}>
                {t('profile_cancel')}
              </button>
              <button
                disabled={saving}
                onClick={async () => { if (saving) return; setSaving(true); setDupWarning(null); await doInsert(dupWarning.userId) }}
                style={{ flex: 1, padding: '11px 0', borderRadius: 10, border: 'none', background: saving ? '#7a94c2' : '#003DA6', color: 'white', fontWeight: 800, fontSize: 14, cursor: saving ? 'wait' : 'pointer' }}>
                {t('addcard_add_anyway')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Proposition de rangement en bibliothèque, juste après l'ajout de la carte
          (portal : évite le piège "contain:layout" sur main > *:first-child qui casse
          position:fixed, voir globals.css et le fix appliqué à trades/page.tsx) */}
      {binderPrompt && !showBinderPicker && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 1500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: dark ? '#1c1c1e' : 'white', borderRadius: 16, padding: '28px 24px', maxWidth: 360, width: '100%', boxShadow: '0 20px 60px rgba(0,0,0,0.25)', textAlign: 'center' }}>
            <img src={binderPrompt.img} alt="" style={{ width: 90, borderRadius: 8, margin: '0 auto 14px', display: 'block' }} />
            <h3 style={{ fontSize: 16, fontWeight: 900, color: dark ? '#eee' : '#111', margin: '0 0 6px' }}>
              {t('addcard_added_title')}
            </h3>
            <p style={{ fontSize: 13, color: dark ? '#999' : '#666', margin: '0 0 18px' }}>
              {t('addcard_file_prompt')}
            </p>
            <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
              <button
                onClick={() => router.push(`/galerie/${userId}`)}
                style={{ flex: 1, padding: '11px 0', borderRadius: 10, border: dark ? '2px solid #3a3a3c' : '2px solid #e0e0e0', background: dark ? '#1c1c1e' : 'white', fontWeight: 700, fontSize: 14, cursor: 'pointer', color: dark ? '#ddd' : '#333' }}>
                {t('addcard_no_thanks')}
              </button>
              <button
                onClick={() => setShowBinderPicker(true)}
                style={{ flex: 1, padding: '11px 0', borderRadius: 10, border: 'none', background: ACCENT, color: 'white', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>
                {t('addcard_file_it')}
              </button>
            </div>
            <button
              onClick={resetForm}
              style={{ width: '100%', padding: '11px 0', borderRadius: 10, border: `2px solid ${ACCENT}`, background: dark ? '#1c1c1e' : 'white', fontWeight: 700, fontSize: 14, cursor: 'pointer', color: ACCENT }}>
              {t('addcard_add_another')}
            </button>
          </div>
        </div>,
        document.body
      )}

      {binderPrompt && showBinderPicker && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 1500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#fafafa', borderRadius: 16, padding: 20, width: '100%', maxWidth: 700, maxHeight: '86vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}>
            <BinderLibrary
              userId={binderPrompt.userId}
              isOwner={true}
              accent={ACCENT}
              pendingCard={{ key: binderPrompt.img, img: binderPrompt.img, back: binderPrompt.back, nom: binderPrompt.nom }}
              onPlaced={() => { setShowBinderPicker(false); setBinderPrompt(null); resetForm() }}
            />
          </div>
        </div>,
        document.body
      )}


      {cameraModal && (
        <CameraCapture
          ratio={(cameraModal === 'il' || cameraModal === 'ir' || (cameraModal === 'verso' ? (form.verso_is_horizontal ?? form.is_horizontal) : form.is_horizontal)) ? 3.5 / 2.5 : undefined}
          onCapture={(blob, frameRect) => {
            const url = URL.createObjectURL(blob)
            setCameraModal(null)
            // La détection auto (OpenCV/Gemini) suppose un ratio carte standard (~2.5:3.5).
            // Pour les formats dont le ratio réel diffère trop (carré, panorama, tobacco),
            // elle échoue systématiquement et déclenche à chaque fois le pipeline IA lourd
            // pour rien — on saute donc directement au recadrage manuel pour ces formats.
            const skipAutoDetect = ['square', 'panorama', 'tobacco'].includes(form.format)
            if (skipAutoDetect) {
              setCropModal({ side: cameraModal, src: url })
              setRotation(0)
              setImgTransform({ x: 0, y: 0, scale: 1 })
            } else {
              setScannerModal({ side: cameraModal, src: url, frameRect })
            }
          }}
          onClose={() => setCameraModal(null)}
        />
      )}

      {scannerModal && !(scannerModal.side === 'il' || scannerModal.side === 'ir') && (
        <CardScanner
          src={scannerModal.src}
          frameRect={scannerModal.frameRect}
          onResult={blob => uploadBlob(blob, scannerModal.side)}
          onFallback={() => {
            setCropModal({ side: scannerModal.side, src: scannerModal.src })
            setRotation(0)
            setImgTransform({ x: 0, y: 0, scale: 1 })
            setScannerModal(null)
          }}
          onClose={() => setScannerModal(null)}
        />
      )}

      {cropModal && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.92)', zIndex: 999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          {/* Sélecteur de format — ajuste la forme du cadre en direct (recto uniquement : le format
              détermine la forme physique de la carte, la même pour les deux faces) */}
          {cropModal.side === 'recto' && (
            <div style={{ width: '100%', background: '#1a1a1a', padding: '10px 12px', boxSizing: 'border-box', display: 'flex', gap: 6, overflowX: 'auto', justifyContent: 'flex-start', WebkitOverflowScrolling: 'touch' }}>
              {SELECTABLE_FORMATS.map(f => {
                const active = (form.format || 'standard') === f.id
                return (
                  <button key={f.id} type="button"
                    onClick={() => {
                      setForm(prev => ({ ...prev, format: f.id, is_horizontal: f.id === 'horizontal' }))
                      cropRatioRef.current = f.cropRatio
                      isHorizontalRef.current = f.id === 'horizontal'
                      requestAnimationFrame(resetTransform)
                    }}
                    style={{ flexShrink: 0, padding: '7px 11px', borderRadius: 8, border: active ? '2px solid #fff' : '2px solid rgba(255,255,255,0.15)', background: active ? 'rgba(255,255,255,0.18)' : 'transparent', color: 'white', fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                    {f.icon} {f.label}
                  </button>
                )
              })}
            </div>
          )}
          {/* Orientation du verso, indépendante du recto (ex: recto vertical, verso à l'horizontale) */}
          {cropModal.side === 'verso' && (() => {
            const rectoHorizontal = form.format === 'horizontal' || form.is_horizontal
            const versoHorizontal = form.verso_is_horizontal ?? rectoHorizontal
            return (
              <div style={{ width: '100%', background: '#1a1a1a', padding: '10px 12px', boxSizing: 'border-box', display: 'flex', justifyContent: 'center' }}>
                <button type="button"
                  onClick={() => {
                    const next = !versoHorizontal
                    setForm(prev => ({ ...prev, verso_is_horizontal: next }))
                    isHorizontalRef.current = next
                    cropRatioRef.current = next ? 3.5 / 2.5 : getFormat(form.format).cropRatio
                    requestAnimationFrame(resetTransform)
                  }}
                  style={{ padding: '7px 14px', borderRadius: 8, border: versoHorizontal ? '2px solid #fff' : '2px solid rgba(255,255,255,0.15)', background: versoHorizontal ? 'rgba(255,255,255,0.18)' : 'transparent', color: 'white', fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  🔄 {t('addcard_horizontal_back')} {versoHorizontal ? '✓' : ''}
                </button>
              </div>
            )
          })()}
          {/* Zone d'interaction : image mobile sous cadre fixe */}
          <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            style={{
              position: 'relative',
              width: '100%',
              flex: 1,
              overflow: 'hidden',
              cursor: isDragging.current ? 'grabbing' : 'grab',
              touchAction: 'none',
              userSelect: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* Image libre (se déplace/zoom) */}
            <img
              ref={imgRef}
              src={cropModal.src}
              alt="To crop"
              onLoad={resetTransform}
              draggable={false}
              style={{
                position: 'absolute',
                maxWidth: 'none',
                transform: `translate(${imgTransform.x}px, ${imgTransform.y}px) scale(${imgTransform.scale}) rotate(${rotation}deg)`,
                transformOrigin: 'center center',
                pointerEvents: 'none',
                transition: 'none',
              }}
            />

            {/* Overlay sombre autour du cadre */}
            {(() => {
              // Calculate frame dimensions relative to container for overlay cutout
              // We use CSS clip-path on 4 separate divs for the shadow
              return null
            })()}

            {/* Cadre fixe centré — juste les coins, pas de bordure pleine */}
            {(() => {
              const isInt = cropModal.side === 'il' || cropModal.side === 'ir'
              const isH = isInt || isHorizontalRef.current
              const fmtRatio = getFormat(form.format).cropRatio
              const ar = isH ? '3.5/2.5' : getFormat(form.format).displayRatio
              const w = isH ? `min(90%, calc(82vh * ${3.5/2.5}))` : `min(82%, calc(90vh * ${fmtRatio}))`
              return (
            <div style={{
              position: 'absolute',
              pointerEvents: 'none',
              width: w,
              aspectRatio: ar,
              boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)',
              borderRadius: 6,
            }}>
              {/* Coins décoratifs blancs */}
              {[
                { top: -2, left: -2, borderTop: '3px solid white', borderLeft: '3px solid white', borderRadius: '4px 0 0 0' },
                { top: -2, right: -2, borderTop: '3px solid white', borderRight: '3px solid white', borderRadius: '0 4px 0 0' },
                { bottom: -2, left: -2, borderBottom: '3px solid white', borderLeft: '3px solid white', borderRadius: '0 0 0 4px' },
                { bottom: -2, right: -2, borderBottom: '3px solid white', borderRight: '3px solid white', borderRadius: '0 0 4px 0' },
              ].map((style, i) => (
                <div key={i} style={{ position: 'absolute', width: 22, height: 22, ...style }} />
              ))}
            </div>
              )
            })()}
          </div>

          {/* Panneau bas */}
          <div style={{ width: '100%', background: '#1a1a1a', padding: '14px 20px 20px', boxSizing: 'border-box' }}>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', textAlign: 'center', margin: '0 0 10px' }}>
              {t('addcard_drag_zoom_hint')}
            </p>

            {/* Slider zoom */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', whiteSpace: 'nowrap', width: 52 }}>
                🔍 {Math.round(imgTransform.scale * 100)}%
              </span>
              <input
                type="range" min="-100" max="200"
                value={Math.round(Math.log2(imgTransform.scale) * 60)}
                onChange={e => {
                  const scale = Math.pow(2, Number(e.target.value) / 60)
                  setImgTransform(t => ({ ...t, scale: Math.max(0.1, Math.min(10, scale)) }))
                }}
                style={{ flex: 1, accentColor: '#fff', cursor: 'pointer', height: 4 }}
              />
              <button
                type="button"
                onClick={resetTransform}
                style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.12)', color: 'white', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
              >
                {t('addcard_fit')}
              </button>
            </div>

            {/* Boutons rotation 90° */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 8, justifyContent: 'center' }}>
              <button type="button" onClick={() => setRotation(r => ((r - 90) % 360))}
                style={{ padding: '7px 18px', background: 'rgba(255,255,255,0.15)', color: 'white', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                ↺ 90°
              </button>
              <button type="button" onClick={() => setRotation(r => ((r + 90) % 360))}
                style={{ padding: '7px 18px', background: 'rgba(255,255,255,0.15)', color: 'white', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                ↻ 90°
              </button>
            </div>

            {/* Slider rotation fine */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', whiteSpace: 'nowrap', width: 52 }}>🔄 {rotation}°</span>
              <input
                type="range" min="-180" max="180" value={rotation}
                onChange={e => setRotation(Number(e.target.value))}
                style={{ flex: 1, accentColor: '#fff', cursor: 'pointer', height: 4 }}
              />
              <div style={{ width: 68 }} />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onClick={() => setCropModal(null)}
                style={{ flex: 1, padding: 14, background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer', color: 'white', fontSize: 15 }}
              >
                {t('profile_cancel')}
              </button>
              <button
                type="button"
                onClick={applyCropAndUpload} disabled={cropBusy}
                style={{ flex: 2, padding: 14, background: 'white', color: '#111', border: 'none', borderRadius: 12, fontWeight: 800, cursor: 'pointer', fontSize: 15 }}
              >
                {cropBusy ? '⏳' : t('addcard_use_image')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
