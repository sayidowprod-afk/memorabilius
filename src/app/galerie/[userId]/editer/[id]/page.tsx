'use client'
import { toast } from '@/lib/toast'
import TcgFields, { TcgKindPicker } from '@/components/TcgFields'
import { isTcg, getTcgGame } from '@/lib/tcgGames'
import { useIsAppUI } from '@/lib/useIsNative'
import { NAV_TOTAL_HEIGHT_CSS } from '@/lib/nativeLayout'
import PriceFormField from '@/components/PriceFormField'
import { parsePrice } from '@/lib/marketplace'
import { useState, use, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useHideBottomNav } from '@/lib/useHideBottomNav'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { checkUser } from '@/lib/currentUser'
import { routeIsAnotherGallery, resolveRouteUserId } from '@/lib/routeUserId'
import { galleryMemClear } from '@/lib/galleryMem'
import { makeThumb } from '@/lib/thumbnail'
import { nextPaint } from '@/lib/nextPaint'
import { useLang } from '@/lib/LangContext'
import CardScanner from '@/components/CardScanner'
import CollectionTagSelect from '@/components/CollectionTagSelect'
import { SELECTABLE_FORMATS, getFormat } from '@/lib/cardFormats'
import { askConfirm } from '@/components/ConfirmHost'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  exAutoInPerson: ['Ex : auto in person, achetée 40€ le 12/03...', 'E.g.: auto in person, bought for €40 on 12/03...', 'Z. B.: Autogramm persönlich, für 40 € am 12.03. gekauft...', 'Ej.: autógrafo en persona, comprada por 40 € el 12/03...', 'Es.: autografo di persona, acquistata a 40 € il 12/03...'],
  publiqueVisibleSurLa: ['Publique — visible sur la fiche de la carte. Cliquer pour rendre privée.', 'Public — visible on the card page. Click to make private.', 'Öffentlich – auf der Kartenseite sichtbar. Klicken, um privat zu machen.', 'Pública: visible en la ficha de la carta. Haz clic para hacerla privada.', 'Pubblica: visibile sulla scheda della carta. Clicca per renderla privata.'],
  priveeVisibleSeulementPar: ['Privée — visible seulement par toi. Cliquer pour rendre publique.', 'Private — visible only to you. Click to make public.', 'Privat – nur für dich sichtbar. Klicken, um öffentlich zu machen.', 'Privada: solo visible para ti. Haz clic para hacerla pública.', 'Privata: visibile solo a te. Clicca per renderla pubblica.'],
  publiqueVisibleSurLa2: ['🌍 Publique — visible sur la fiche de la carte.', '🌍 Public — visible on the card page.', '🌍 Öffentlich – auf der Kartenseite sichtbar.', '🌍 Pública: visible en la ficha de la carta.', '🌍 Pubblica: visibile sulla scheda della carta.'],
  priveeVisibleSeulementPar2: ['🔒 Privée — visible seulement par toi.', '🔒 Private — visible only to you.', '🔒 Privat – nur für dich sichtbar.', '🔒 Privada: solo visible para ti.', '🔒 Privata: visibile solo a te.'],
  erreurUpload: ['Erreur upload : ', 'Upload error: ', 'Fehler beim Hochladen: ', 'Error al subir: ', 'Errore di caricamento: '],
  erreur: ['Erreur {v0}', 'Error {v0}', 'Fehler {v0}', 'Error {v0}', 'Errore {v0}'],
  nonConnecte: ['Non connecté', 'Not signed in', 'Nicht angemeldet', 'No has iniciado sesión', 'Non connesso'],
  connexionInstableLesModifications: ['Connexion instable : les modifications n’ont pas été enregistrées, réessaie dans un instant.', 'Unstable connection: the changes were not saved, try again in a moment.', 'Instabile Verbindung: Die Änderungen wurden nicht gespeichert, versuche es gleich noch einmal.', 'Conexión inestable: los cambios no se guardaron, inténtalo de nuevo en un momento.', 'Connessione instabile: le modifiche non sono state salvate, riprova tra un momento.'],
  erreur2: ['Erreur : ', 'Error: ', 'Fehler: ', 'Error: ', 'Errore: '],
  modificationGroupee: ['Modification groupée', 'Bulk edit', 'Sammelbearbeitung', 'Edición en grupo', 'Modifica multipla'],
  ajoutezLes4Photos: ['Ajoutez les 4 photos (couvertures + intérieurs)', 'Add the 4 photos (covers + interiors)', 'Füge die 4 Fotos hinzu (Cover + Innenseiten)', 'Añade las 4 fotos (portadas + interiores)', 'Aggiungi le 4 foto (copertine + interni)'],
  memeCarteEnPlusieurs: ['même carte en plusieurs exemplaires : une seule fiche', 'same card in several copies: a single entry', 'dieselbe Karte in mehreren Exemplaren: ein einziger Eintrag', 'la misma carta en varios ejemplares: una sola ficha', 'stessa carta in più esemplari: una sola scheda'],
})
type TFn = ReturnType<typeof useT>

// Réduit une photo importée à ~2400px avant traitement (évite les crashs mémoire
// mobile causés par les photos 12 Mpx décodées en plusieurs bitmaps pleine résolution).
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
      c.width = 0; c.height = 0
      resolve(dataUrl)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image illisible')) }
    img.src = url
  })
}

// Notes libres sur la carte (ex: "auto in person", prix payé...) + bascule
// publique/privée -- privé par défaut, jamais affiché nulle part tant que
// l'utilisateur ne choisit pas explicitement de le rendre visible sur la
// fiche publique de la carte.
// Icone oeil / oeil barre -- SVG inline (pas d'emoji, rendu trop discret/pas
// assez lisible comme bouton d'apres retour utilisateur).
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

export default function EditerCarte({ params }: { params: Promise<{ userId: string; id: string }> }) {
  const T = useT()
  const { userId, id } = use(params)
  const router = useRouter()
  const searchParams = useSearchParams()
  const { lang, t } = useLang()

  // Mode modification groupée
  const queueParam = searchParams.get('queue') || ''
  const qidxParam = parseInt(searchParams.get('qidx') || '0', 10)
  const queueIds = queueParam ? queueParam.split(',') : []
  const isQueueMode = queueIds.length > 1
  const queueTotal = queueIds.length
  const queueCurrent = qidxParam + 1

  const goNext = (skip = false) => {
    const nextIdx = qidxParam + 1
    if (nextIdx >= queueIds.length) {
      toast.success(t('addcard_bulk_edit_done'))
      router.push(`/galerie/${userId}`)
      return
    }
    const nextId = queueIds[nextIdx]
    router.push(`/galerie/${userId}/editer/${nextId}?queue=${queueParam}&qidx=${nextIdx}`)
  }
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const isAppUI = useIsAppUI()
  const [uploadingRecto, setUploadingRecto] = useState(false)
  const [uploadingVerso, setUploadingVerso] = useState(false)
  const [uploadingIL, setUploadingIL] = useState(false)
  const [uploadingIR, setUploadingIR] = useState(false)
  const [previewRecto, setPreviewRecto] = useState<string | null>(null)
  const [previewVerso, setPreviewVerso] = useState<string | null>(null)
  const [previewIL, setPreviewIL] = useState<string | null>(null)
  const [previewIR, setPreviewIR] = useState<string | null>(null)
  const [form, setForm] = useState({
    nom: '', equipe: '', annee: '', marque: '', collection: '', variation: '', notes_perso: '', notes_perso_public: false,
    grade: 'Raw', cert_number: '', num: '', card_number: '', rc: false, auto: false, patch: false, printing_plate: false,
    image_recto: '', image_verso: '', image_recto_hd: '', image_verso_hd: '', image_recto_thumb: '', collection_tag: '', disponible_vente: false, quantite: '1', prix_vente: '',
    booklet: false, is_horizontal: false, format: 'standard',
    image_interieur_gauche: '', image_interieur_droite: '',
    verso_is_horizontal: null as boolean | null,
    beckett_designation: '',
    storage_binder: '', storage_page: '', storage_slot: '',
    item_type: 'card',
    lien_vinted: '', lien_ebay: '',
    jeu: '', rarete: '', langue: '', edition: '', etat: '', tcg_ref: '',
  })

  const initialFormRef = useRef<string | null>(null)
  const isDirty = () => initialFormRef.current !== null && initialFormRef.current !== JSON.stringify(form)

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty()) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  })

  const [scannerModal, setScannerModal] = useState<{ side: 'recto' | 'verso'; src: string } | null>(null)
  const [cropModal, setCropModal] = useState<{ side: 'recto' | 'verso'; src: string } | null>(null)
  useHideBottomNav(!!cropModal || !!scannerModal)
  const [rotation, setRotation] = useState(0)
  const [imgTransform, setImgTransform] = useState({ x: 0, y: 0, scale: 1 })
  const containerRef = useRef<HTMLDivElement | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const lastPointer = useRef({ x: 0, y: 0 })
  const lastDist = useRef(0)
  const isDragging = useRef(false)
  const rotationRef = useRef(rotation)
  useEffect(() => { rotationRef.current = rotation }, [rotation])
  // la fiche connaît déjà la colonne quantite (migration appliquée) : on peut alors toujours la renvoyer
  const quantiteKnown = useRef(false)
  const thumbKnown = useRef(false) // la colonne image_recto_thumb existe (migration 20261117 appliquée)
  const hadPrivateNote = useRef(false) // une note privée a bien été relue : la vider doit alors l'effacer
  const isHorizontalRef = useRef(false)
  useEffect(() => { isHorizontalRef.current = form.format === 'horizontal' || form.is_horizontal }, [form.format, form.is_horizontal])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) { router.push(`/galerie/${userId}`); return }
      Promise.all([
        supabase.from('cartes_manuelles').select('*').eq('id', id).eq('user_id', session.user.id).single(),
        // note privée : rangée à part, lisible du seul propriétaire (la table n'existe qu'après la migration 20261214 : erreur ignorée avant)
        supabase.from('cartes_notes_privees').select('note').eq('card_id', id).maybeSingle(),
      ]).then(([{ data, error }, { data: priv }]) => {
      if (error || !data) { router.push(`/galerie/${userId}`); return }
      quantiteKnown.current = data.quantite !== undefined
      thumbKnown.current = data.image_recto_thumb !== undefined
      hadPrivateNote.current = !!priv?.note
      if (data.prix_vente == null && data.image_recto) {
        supabase.from('card_values').select('valeur').eq('user_id', session.user.id).eq('card_key', data.image_recto).maybeSingle().then(({ data: v }) => { if (v?.valeur != null) setForm(f => ({ ...f, prix_vente: String(v.valeur) })) })
      }
      const loadedForm = {
        nom: data.nom || '', equipe: data.equipe || '', annee: data.annee || '',
        marque: data.marque || '', collection: data.collection || '', variation: data.variation || '',
        notes_perso: data.notes_perso || (!data.notes_perso_public && priv?.note) || '', notes_perso_public: data.notes_perso_public || false,
        grade: data.grade || 'Raw', cert_number: data.cert_number || '', num: data.num || '', card_number: data.card_number || '',
        rc: data.rc || false, auto: data.auto || false, patch: data.patch || false, printing_plate: data.printing_plate || false,
        image_recto: data.image_recto || '', image_verso: data.image_verso || '',
        image_recto_hd: data.image_recto_hd || '', image_verso_hd: data.image_verso_hd || '', image_recto_thumb: data.image_recto_thumb || '',
        collection_tag: data.collection_tag || '',
        disponible_vente: data.disponible_vente || false,
        quantite: String(data.quantite ?? 1),
        prix_vente: data.prix_vente != null ? String(data.prix_vente) : '',
        booklet: data.booklet || false,
        is_horizontal: data.is_horizontal || false,
        format: data.format || (data.is_horizontal ? 'horizontal' : 'standard'),
        verso_is_horizontal: data.verso_is_horizontal ?? null,
        image_interieur_gauche: data.image_interieur_gauche || '',
        image_interieur_droite: data.image_interieur_droite || '',
        beckett_designation: data.beckett_designation || '',
        storage_binder: data.storage_binder || '',
        storage_page: data.storage_page != null ? String(data.storage_page) : '',
        storage_slot: data.storage_slot || '',
        item_type: (data.item_type && data.item_type !== 'card') ? 'memorabilia' : 'card',
        lien_vinted: data.lien_vinted || '',
        lien_ebay: data.lien_ebay || '',
        jeu: data.jeu || '', rarete: data.rarete || '', langue: data.langue || '', edition: data.edition || '', etat: data.etat || '', tcg_ref: data.tcg_ref || '',
      }
      setForm(loadedForm)
      if (data.image_recto) setPreviewRecto(data.image_recto)
      if (data.image_verso) setPreviewVerso(data.image_verso)
      if (data.image_interieur_gauche) setPreviewIL(data.image_interieur_gauche)
      if (data.image_interieur_droite) setPreviewIR(data.image_interieur_droite)
      // Cliché du formulaire tel que charge, pour detecter une sortie avec
      // des changements non enregistres (bouton "Arreter" ou fermeture de
      // l'onglet).
      initialFormRef.current = JSON.stringify(loadedForm)
      setLoading(false)
    })
  })
  }, [id, userId, router])

  const resetTransform = useCallback(() => {
    if (!imgRef.current || !containerRef.current) return
    const img = imgRef.current
    const container = containerRef.current
    const cw = container.clientWidth
    const ch = container.clientHeight
    const ratio = isHorizontalRef.current ? 3.5 / 2.5 : getFormat(form.format).cropRatio
    // Portrait : contrainte largeur (82vw) ou hauteur (90vh)
    // Paysage  : contrainte largeur (90vw) ou hauteur (82vh) — doit correspondre au CSS du cadre
    const frameW = isHorizontalRef.current
      ? Math.min(cw * 0.90, ch * 0.82 * ratio)
      : Math.min(cw * 0.82, ch * 0.90 * ratio)
    const frameH = frameW / ratio
    const angleRad = (rotationRef.current * Math.PI) / 180
    const absCos = Math.abs(Math.cos(angleRad))
    const absSin = Math.abs(Math.sin(angleRad))
    const scaleW = frameW / (img.width * absCos + img.height * absSin)
    const scaleH = frameH / (img.width * absSin + img.height * absCos)
    setImgTransform({ x: 0, y: 0, scale: Math.min(scaleW, scaleH) })
  }, [])

  useEffect(() => {
    if (cropModal) {
      const rectoHorizontal = form.format === 'horizontal' || form.is_horizontal
      isHorizontalRef.current = cropModal.side === 'verso' ? (form.verso_is_horizontal ?? rectoHorizontal) : rectoHorizontal
      setImgTransform({ x: 0, y: 0, scale: 1 })
    }
  }, [cropModal])
  useEffect(() => { if (cropModal && imgRef.current?.complete) resetTransform() }, [cropModal, resetTransform])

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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, side: 'recto' | 'verso' | 'il' | 'ir') => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const dataUrl = await downscaleToDataURL(file)
      if (side === 'il' || side === 'ir') {
        const res = await fetch(dataUrl)
        const blob = await res.blob()
        await uploadBlob(blob, side)
      } else {
        setScannerModal({ side: side as 'recto' | 'verso', src: dataUrl })
      }
    } catch {
      toast.error(t('addcard_err_image_unreadable'))
    }
  }

  const [scanning, setScanning] = useState(false)
  const [scanError, setScanError] = useState<string | null>(null)
  const [recropping, setRecropping] = useState<'recto' | 'verso' | null>(null)

  // Rouvre l'outil de recadrage (CardScanner) sur la photo deja enregistree en base,
  // pour pouvoir reajuster les coins sans devoir reprendre la carte en photo.
  // Passe par /api/proxy-image (meme origine que le site) plutot qu'un fetch() ou un
  // <img crossOrigin> direct vers le storage Supabase -- les deux echouaient en
  // pratique ("Image illisible"), alors qu'un <img> simple sans CORS affiche la meme
  // URL sans probleme : vraisemblablement une protection anti-bot cote CDN qui
  // bloque specifiquement les requetes CORS/JS. Same-origin = jamais de souci CORS.
  const handleRecrop = (side: 'recto' | 'verso') => {
    const std = side === 'recto' ? form.image_recto : form.image_verso
    if (!std) return
    // On repart de la photo HD quand elle existe : recadrer la version normale (840 px) ferait perdre le FHD.
    let url = (side === 'recto' ? form.image_recto_hd : form.image_verso_hd) || std
    setRecropping(side)
    const img = new Image()
    img.onload = () => {
      try {
        const c = document.createElement('canvas')
        c.width = img.naturalWidth
        c.height = img.naturalHeight
        c.getContext('2d')!.drawImage(img, 0, 0)
        const dataUrl = c.toDataURL('image/jpeg', 0.95)
        c.width = 0; c.height = 0
        setScannerModal({ side, src: dataUrl })
      } catch {
        toast.error(t('addcard_err_image_unreadable'))
      } finally {
        setRecropping(null)
      }
    }
    const load = () => { img.src = `/api/proxy-image?url=${encodeURIComponent(url)}` }
    img.onerror = () => {
      if (url !== std) { url = std; load(); return } // HD introuvable : la version normale
      toast.error(t('addcard_err_image_unreadable')); setRecropping(null)
    }
    load()
  }

  // Détecte l'orientation réelle de l'image (fiable quelle que soit la source : recadrage
  // manuel avec le toggle dédié, ou scan auto par CardScanner où les coins ajustés par
  // l'utilisateur peuvent produire un rendu à l'horizontale sans passer par ce toggle).
  const detectBlobOrientation = (blob: Blob): Promise<boolean> => {
    return new Promise(resolve => {
      const url = URL.createObjectURL(blob)
      const img = new Image()
      img.onload = () => { URL.revokeObjectURL(url); resolve(img.naturalWidth > img.naturalHeight) }
      img.onerror = () => { URL.revokeObjectURL(url); resolve(false) }
      img.src = url
    })
  }

  const uploadBlob = async (blob: Blob, side: 'recto' | 'verso' | 'il' | 'ir', hdBlob?: Blob | null, geminiBlob?: Blob | null) => {
    if (side === 'recto') setUploadingRecto(true)
    else if (side === 'verso') setUploadingVerso(true)
    else if (side === 'il') setUploadingIL(true)
    else setUploadingIR(true)
    if (side === 'recto' || side === 'verso') setScannerModal(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const path = `cartes/${user.id}/${Date.now()}_${side}.jpg`
    const file = new File([blob], `${Date.now()}_${side}.jpg`, { type: 'image/jpeg' })
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true, cacheControl: '31536000' })
    if (error) { toast.error(T('erreurUpload') + error.message); setUploadingRecto(false); setUploadingVerso(false); setUploadingIL(false); setUploadingIR(false); return }

    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    const url = data.publicUrl

    let hdUrl: string | null = null
    if (hdBlob) {
      const hdPath = `cartes/${user.id}/${Date.now()}_${side}_hd.jpg`
      const { error: hdError } = await supabase.storage.from('avatars').upload(hdPath, new File([hdBlob], `${Date.now()}_${side}_hd.jpg`, { type: 'image/jpeg' }), { upsert: true, cacheControl: '31536000' })
      if (!hdError) hdUrl = supabase.storage.from('avatars').getPublicUrl(hdPath).data.publicUrl
    }

    if (side === 'recto') {
      // nouvelle photo = nouvelle miniature (sinon la grille montrerait encore l'ancienne)
      let thumbUrl = ''
      const tb = await makeThumb(blob)
      if (tb) {
        const tPath = `cartes/${user.id}/${Date.now()}_recto_thumb.jpg`
        const { error: tErr } = await supabase.storage.from('avatars').upload(tPath, new File([tb], `${Date.now()}_recto_thumb.jpg`, { type: 'image/jpeg' }), { upsert: true, cacheControl: '31536000' })
        if (!tErr) thumbUrl = supabase.storage.from('avatars').getPublicUrl(tPath).data.publicUrl
      }
      setForm(f => ({ ...f, image_recto: url, image_recto_hd: hdUrl || url, image_recto_thumb: thumbUrl })); setPreviewRecto(url); setUploadingRecto(false)
    }
    else if (side === 'verso') {
      const versoHorizontal = await detectBlobOrientation(blob)
      setForm(f => ({ ...f, image_verso: url, image_verso_hd: hdUrl || url, verso_is_horizontal: versoHorizontal }))
      setPreviewVerso(url); setUploadingVerso(false)
    }
    else if (side === 'il') { setForm(f => ({ ...f, image_interieur_gauche: url })); setPreviewIL(url); setUploadingIL(false) }
    else { setForm(f => ({ ...f, image_interieur_droite: url })); setPreviewIR(url); setUploadingIR(false) }

    if (side === 'recto' || side === 'verso') analyzeCard(geminiBlob || blob, side === 'verso')
  }

  const analyzeCard = async (blob: Blob, fillMissingOnly = false) => {
    setScanning(true); setScanError(null)
    try {
      const base64 = await new Promise<string>(res => {
        const reader = new FileReader()
        reader.onload = () => res((reader.result as string).split(',')[1])
        reader.readAsDataURL(blob)
      })
      const { data: { session: scanSession } } = await supabase.auth.getSession()
      const resp = await fetch('/api/scan-card', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${scanSession?.access_token}` },
        body: JSON.stringify({ imageBase64: base64, mimeType: 'image/jpeg' }),
      })
      const card = await resp.json()
      if (!resp.ok || card.error) { setScanError(card.error || T('erreur', { v0: resp.status })); return }
      setForm(f => ({
        ...f,
        nom:        (fillMissingOnly && f.nom)        ? f.nom        : card.nom        || f.nom,
        equipe:     (fillMissingOnly && f.equipe)     ? f.equipe     : card.equipe     || f.equipe,
        annee:      (fillMissingOnly && f.annee)      ? f.annee      : card.annee      || f.annee,
        marque:     (fillMissingOnly && f.marque)     ? f.marque     : card.marque     || f.marque,
        collection: (fillMissingOnly && f.collection) ? f.collection : card.collection || f.collection,
        variation:  (fillMissingOnly && f.variation)  ? f.variation  : card.variation  || f.variation,
        num:        (fillMissingOnly && f.num)        ? f.num        : card.num        || f.num,
        grade:      (fillMissingOnly && f.grade !== 'Raw') ? f.grade : card.grade      || f.grade,
        rc:   f.rc   || (card.rc   ?? false),
        auto: f.auto || (card.auto ?? false),
        patch: f.patch || (card.patch ?? false),
      }))
    } catch (e: any) { setScanError(e.message) } finally { setScanning(false) }
  }

  const reAnalyzeCard = async () => {
    if (!form.image_recto) return
    setScanning(true); setScanError(null)
    try {
      const { data: { session: scanSession } } = await supabase.auth.getSession()
      if (!scanSession) { setScanError(T('nonConnecte')); return }

      const toBase64 = (url: string): Promise<string> =>
        fetch(url).then(r => r.blob()).then(blob => new Promise<string>(res => {
          const reader = new FileReader()
          reader.onload = () => res((reader.result as string).split(',')[1])
          reader.readAsDataURL(blob)
        }))

      const rectoBase64 = await toBase64(form.image_recto)
      const versoBase64 = form.image_verso ? await toBase64(form.image_verso) : undefined

      let ebayHints: string[] = []
      try {
        const ebayRes = await Promise.race([
          fetch('/api/ebay-image-search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${scanSession.access_token}` },
            body: JSON.stringify({ imageBase64: rectoBase64 }),
          }).then(r => r.json()),
          new Promise<null>(r => setTimeout(() => r(null), 3000)),
        ])
        if (ebayRes?.items?.length) {
          ebayHints = (ebayRes.items as { title: string }[]).slice(0, 5).map(i => i.title).filter(Boolean)
        }
      } catch { /* non-fatal */ }

      const resp = await fetch('/api/scan-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${scanSession.access_token}` },
        body: JSON.stringify({ imageBase64: rectoBase64, imageBase64Verso: versoBase64, mimeType: 'image/jpeg', ebayHints }),
      })
      const card = await resp.json()
      if (!resp.ok || card.error) { setScanError(card.error || T('erreur', { v0: resp.status })); return }

      setForm(f => ({
        ...f,
        nom:        card.nom        || f.nom,
        equipe:     card.equipe     || f.equipe,
        annee:      card.annee      || f.annee,
        marque:     card.marque     || f.marque,
        collection: card.collection || f.collection,
        variation:  card.variation  !== undefined ? card.variation : f.variation,
        num:        card.num        || f.num,
        grade:      card.grade      || f.grade,
        rc:   card.rc   ?? f.rc,
        auto: card.auto ?? f.auto,
        patch: card.patch ?? f.patch,
      }))
      toast.success(t('addcard_analysis_done'))
    } catch (e: any) { setScanError(e.message) } finally { setScanning(false) }
  }

  const getDist = (touches: React.TouchList) =>
    Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY)

  const handleMouseDown = (e: React.MouseEvent) => { isDragging.current = true; lastPointer.current = { x: e.clientX, y: e.clientY } }
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return
    const dx = e.clientX - lastPointer.current.x; const dy = e.clientY - lastPointer.current.y
    lastPointer.current = { x: e.clientX, y: e.clientY }
    setImgTransform(t => ({ ...t, x: t.x + dx, y: t.y + dy }))
  }
  const handleMouseUp = () => { isDragging.current = false }
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) { isDragging.current = true; lastPointer.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }
    else if (e.touches.length === 2) { isDragging.current = false; lastDist.current = getDist(e.touches) }
  }
  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault()
    if (e.touches.length === 1 && isDragging.current) {
      const dx = e.touches[0].clientX - lastPointer.current.x; const dy = e.touches[0].clientY - lastPointer.current.y
      lastPointer.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      setImgTransform(t => ({ ...t, x: t.x + dx, y: t.y + dy }))
    } else if (e.touches.length === 2) {
      const dist = getDist(e.touches); const delta = dist / lastDist.current; lastDist.current = dist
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
    const cropRatio = isHorizontalRef.current ? 3.5 / 2.5 : getFormat(form.format).cropRatio
    const container = containerRef.current
    const cw = container.clientWidth; const ch = container.clientHeight
    const frameW = isHorizontalRef.current
      ? Math.min(cw * 0.90, ch * 0.82 * cropRatio)
      : Math.min(cw * 0.82, ch * 0.90 * cropRatio)
    const frameH = frameW / cropRatio
    const img = imgRef.current
    const angleRad = (rotation * Math.PI) / 180
    const frameX = (cw - frameW) / 2
    const frameY = (ch - frameH) / 2
    // Non plafonné -- même raisonnement que ajouter/page.tsx : la miniature 600x840
    // dérive de ce même canvas, donc elle ne perd rien; le HD/Gemini en profitent.
    const cssDisplayedW = img.naturalWidth * imgTransform.scale
    const pixelScale = img.naturalWidth / cssDisplayedW
    const outCanvas = document.createElement('canvas')
    outCanvas.width = Math.round(frameW * pixelScale)
    outCanvas.height = Math.round(frameH * pixelScale)
    const outCtx = outCanvas.getContext('2d')!
    outCtx.translate(
      (cw / 2 + imgTransform.x - frameX) * pixelScale,
      (ch / 2 + imgTransform.y - frameY) * pixelScale
    )
    outCtx.rotate(angleRad)
    outCtx.scale(imgTransform.scale * pixelScale, imgTransform.scale * pixelScale)
    outCtx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2)
    // Derive de la taille reelle de outCanvas (deja rogne au bon ratio du format)
    // plutot qu'une taille fixe 600x840/840x600 -- voir le meme fix dans
    // ajouter/page.tsx ("l'image est deformee dans la galerie" pour les formats
    // non-standards, slab en particulier).
    const finalCanvas = document.createElement('canvas')
    const thumbScale = Math.min(1, 840 / Math.max(outCanvas.width, outCanvas.height))
    finalCanvas.width = Math.round(outCanvas.width * thumbScale)
    finalCanvas.height = Math.round(outCanvas.height * thumbScale)
    finalCanvas.getContext('2d')!.drawImage(outCanvas, 0, 0, finalCanvas.width, finalCanvas.height)
    setCropModal(null)

    // Plafonné à 1920px (FHD, qualité 80 : très bonne qualité demandée par le propriétaire, sans fichiers trop lourds) (voir ajouter/page.tsx) -- qualité proche de l'original sans
    // fichiers énormes/lents sur les photos très haute résolution.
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
      if (!blob) { setUploadingRecto(false); setUploadingVerso(false); return }
      await uploadBlob(blob, side, hdBlob, geminiBlob)
    }, 'image/jpeg', 0.80)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.nom) { toast.error(t('addcard_err_name_required')); return }
    setSaving(true)

    const { user, unreachable } = await checkUser()
    if (!user && unreachable) { toast.error(T('connexionInstableLesModifications')); setSaving(false); return }
    if (!user) { router.push('/connexion'); return }
    if (await routeIsAnotherGallery(userId, user.id)) { router.push(`/galerie/${user.id}`); return }

    const patchRow: Record<string, unknown> = {
      nom: form.nom, equipe: form.equipe || null, annee: form.annee || null,
      marque: form.marque || null, collection: form.collection || null, variation: form.variation || null,
      notes_perso: form.notes_perso || null, notes_perso_public: form.notes_perso_public, grade: form.grade,
      num: form.num || null, card_number: form.card_number || null, cert_number: form.cert_number || null, rc: form.rc, auto: form.auto, patch: form.patch, printing_plate: form.printing_plate,
      image_recto: form.image_recto || null, image_verso: form.image_verso || null,
      image_recto_hd: form.image_recto_hd || null, image_verso_hd: form.image_verso_hd || null,
      collection_tag: form.collection_tag || null,
      disponible_vente: form.disponible_vente,
      // la colonne quantite n'est envoyée que si elle sert (> 1) ou si la fiche la connaît déjà : la base reste compatible avant la migration
      ...((parseInt(form.quantite, 10) || 1) > 1 || quantiteKnown.current ? { quantite: Math.min(999, Math.max(1, parseInt(form.quantite, 10) || 1)) } : {}),
      // prix facultatif ; retirer Vente/Trade retire le prix
      prix_vente: form.disponible_vente ? parsePrice(form.prix_vente) : null,
      lien_vinted: form.lien_vinted || null,
      lien_ebay: form.lien_ebay || null,
      ...(isTcg(form.jeu) ? { jeu: form.jeu, rarete: form.rarete || null, langue: form.langue || null, edition: form.edition || null, etat: form.etat || null, tcg_ref: form.tcg_ref || null } : {}),
      item_type: form.item_type || 'card',
      format: form.format || 'standard',
      booklet: form.booklet, is_horizontal: form.format === 'horizontal',
      verso_is_horizontal: form.verso_is_horizontal,
      image_interieur_gauche: form.image_interieur_gauche || null,
      image_interieur_droite: form.image_interieur_droite || null,
      beckett_designation: form.beckett_designation || null,
      storage_binder: form.storage_binder || null,
      storage_page: form.storage_page ? parseInt(form.storage_page) : null,
      storage_slot: form.storage_slot || null,
      // miniature : envoyée seulement si la colonne existe (migration 20261117) ou si une miniature vient d'être créée
      ...((thumbKnown.current || form.image_recto_thumb) ? { image_recto_thumb: form.image_recto_thumb || null } : {}),
    }
    let { error } = await supabase.from('cartes_manuelles').update(patchRow).eq('id', id).eq('user_id', user.id)
    if (error && /image_recto_thumb/.test(error.message)) { delete patchRow.image_recto_thumb; ({ error } = await supabase.from('cartes_manuelles').update(patchRow).eq('id', id).eq('user_id', user.id)) }

    if (error) { toast.error(T('erreur2') + error.message); setSaving(false); return }
    // note privée vidée par le propriétaire : à effacer aussi dans sa table à part (une note non vide y est rangée par la base)
    if (hadPrivateNote.current && !form.notes_perso.trim()) {
      const { error: noteErr } = await supabase.from('cartes_notes_privees').delete().eq('card_id', id)
      if (noteErr) { toast.error(T('erreur2') + noteErr.message); setSaving(false); return }
    }
    // prix privé (ou valeur estimée d'une carte en vente) : valeur de la carte, visible par le propriétaire seul ; champ vidé = valeur retirée
    if (form.image_recto) {
      const amt = parsePrice(form.prix_vente)
      if (amt != null) await supabase.from('card_values').upsert({ user_id: user.id, card_key: form.image_recto, valeur: amt }, { onConflict: 'user_id,card_key' })
      else await supabase.from('card_values').delete().eq('user_id', user.id).eq('card_key', form.image_recto)
    }
    galleryMemClear(userId) // la galerie en mémoire a l'ancienne version de cette carte : elle sera rechargée
    if (isQueueMode) { goNext(); return }
    router.push(`/galerie/${userId}`)
  }

  const ImageUploader = ({ side, label, preview, uploading, aspect }: { side: 'recto' | 'verso' | 'il' | 'ir', label: string, preview: string | null, uploading: boolean, aspect?: string }) => {
    const fieldKey = side === 'recto' ? 'image_recto' : side === 'verso' ? 'image_verso' : side === 'il' ? 'image_interieur_gauche' : 'image_interieur_droite'
    const clearPreview = () => {
      setForm(f => ({ ...f, [fieldKey]: '' }))
      if (side === 'recto') setPreviewRecto(null)
      else if (side === 'verso') setPreviewVerso(null)
      else if (side === 'il') setPreviewIL(null)
      else setPreviewIR(null)
    }
    return (
      <div>
        <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 8 }}>{label}</label>
        <div style={{ border: '2px dashed #ddd', borderRadius: 12, overflow: 'hidden', aspectRatio: aspect || '2.5/3.5', position: 'relative', cursor: 'pointer', background: '#fafafa', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          onClick={() => document.getElementById(`camera-${side}`)?.click()}>
          {preview ? <img src={preview} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={label} /> : (
            <div style={{ textAlign: 'center', color: '#bbb' }}>
              <div style={{ fontSize: 40, marginBottom: 8 }}>📷</div>
              <p style={{ fontSize: 13, fontWeight: 600 }}>{uploading ? '...' : t('addcard_click_change')}</p>
            </div>
          )}
          {uploading && (
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ color: 'white', fontWeight: 700 }}>{t('addcard_uploading')}</div>
            </div>
          )}
        </div>
        <input id={`upload-${side}`} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleFileChange(e, side)} />
        <input id={`camera-${side}`} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={e => handleFileChange(e, side)} />
        {!uploading && (
          <button type="button" onClick={() => document.getElementById(`upload-${side}`)?.click()}
            style={{ marginTop: 6, width: '100%', background: '#f0f4ff', color: '#003DA6', border: 'none', borderRadius: 6, padding: '8px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            {t('addcard_import_gallery')}
          </button>
        )}
        {preview && !uploading && (side === 'recto' || side === 'verso') && (
          <button type="button" onClick={() => handleRecrop(side)} disabled={recropping === side}
            style={{ marginTop: 6, width: '100%', background: '#f0fff4', color: '#2e7d32', border: 'none', borderRadius: 6, padding: '8px', fontSize: 12, fontWeight: 700, cursor: recropping === side ? 'wait' : 'pointer' }}>
            {recropping === side ? t('addcard_uploading') : t('addcard_recrop')}
          </button>
        )}
        {preview && (
          <button type="button" onClick={clearPreview}
            style={{ marginTop: 6, width: '100%', background: '#fff5f5', color: '#e74c3c', border: 'none', borderRadius: 6, padding: '6px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            {t('addcard_remove')}
          </button>
        )}
      </div>
    )
  }

  // `key` : sans elle, React réutilise le bloc d'attente pour la page, qui « saute » alors de sa place à la nouvelle
  if (loading) return (
    <div key="attente" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #eee', borderTopColor: '#003DA6', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )

  return (
    <div key="page" style={{ maxWidth: 700, margin: '40px auto', fontFamily: 'Inter, sans-serif', padding: '0 10px' }}>

      {/* Bandeau modification groupée */}
      {isQueueMode && (
        <div style={{ background: '#003DA6', color: 'white', borderRadius: 12, padding: '12px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 160 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.75, marginBottom: 2 }}>
              {T('modificationGroupee')}
            </div>
            <div style={{ fontWeight: 900, fontSize: 16 }}>
              Carte {queueCurrent} / {queueTotal}
              {form.nom && <span style={{ fontWeight: 400, opacity: 0.85, marginLeft: 8 }}>— {form.nom}</span>}
            </div>
            <div style={{ marginTop: 6, height: 3, borderRadius: 2, background: 'rgba(255,255,255,0.25)' }}>
              <div style={{ height: '100%', width: `${(queueCurrent / queueTotal) * 100}%`, background: 'white', borderRadius: 2, transition: 'width 0.3s' }} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => goNext(true)}
              style={{ padding: '8px 16px', borderRadius: 8, border: '1.5px solid rgba(255,255,255,0.5)', background: 'transparent', color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
            >
              Passer →
            </button>
            <button
              type="button"
              onClick={async () => {
                if (isDirty() && !(await askConfirm(t('editcard_unsaved_confirm'), { confirmLabel: 'Quitter', cancelLabel: 'Rester' }))) return
                router.push(`/galerie/${userId}`)
              }}
              style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: 'rgba(255,255,255,0.15)', color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
            >
              ✕ Arrêter
            </button>
          </div>
        </div>
      )}

      <Link href={`/galerie/${userId}`} style={{ color: '#003DA6', fontWeight: 700, fontSize: 14, display: 'inline-block', marginBottom: 20 }}>
        ← {t('addcard_back_to_gallery')}
      </Link>
      <h1 style={{ fontWeight: 900, fontSize: 28, marginBottom: 30 }}>
        {t('addcard_title_edit')}
      </h1>

      <form onSubmit={handleSubmit}>
        {/* Toggle booklet */}
        <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="button"
            onClick={() => setForm(f => ({ ...f, booklet: !f.booklet }))}
            style={{
              background: form.booklet ? '#7b1fa2' : '#f0f0f0',
              color: form.booklet ? 'white' : '#555',
              border: 'none', borderRadius: 20, padding: '10px 20px',
              fontWeight: 800, fontSize: 13, cursor: 'pointer', transition: '0.2s',
            }}>
            📖 BOOKLET
          </button>
          {form.booklet && <span style={{ fontSize: 12, color: '#888' }}>{T('ajoutezLes4Photos')}</span>}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
          <ImageUploader side="recto" label={t('addcard_front_cover')} preview={previewRecto} uploading={uploadingRecto} aspect={form.is_horizontal ? '3.5/2.5' : undefined} />
          <ImageUploader side="verso" label={t('addcard_back_cover')} preview={previewVerso} uploading={uploadingVerso} aspect={(form.verso_is_horizontal ?? form.is_horizontal) ? '3.5/2.5' : undefined} />
        </div>

        {form.booklet && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
            <ImageUploader side="il" label={t('addcard_interior_left')} preview={previewIL} uploading={uploadingIL} aspect="3.5/2.5" />
            <ImageUploader side="ir" label={t('addcard_interior_right')} preview={previewIR} uploading={uploadingIR} aspect="3.5/2.5" />
          </div>
        )}

        {(form.image_recto || form.image_verso) && !scanning && (
          <button type="button" onClick={reAnalyzeCard}
            style={{ width: '100%', background: '#003DA6', color: 'white', border: 'none', borderRadius: 10, padding: '12px', fontSize: 14, fontWeight: 700, cursor: 'pointer', marginBottom: 8 }}>
            {t('addcard_reanalyze')}
          </button>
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
          <div style={{ background: '#fff5f5', border: '1.5px solid #ffc0c0', borderRadius: 10, padding: '10px 16px', marginBottom: 4, fontSize: 12, color: '#c0392b', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
            <span style={{ flexShrink: 0 }}>{scanError.startsWith('Trop de requêtes') ? '⏳' : '⚠️'}</span>
            <span>{scanError}</span>
          </div>
        )}

        <div style={{ background: 'white', borderRadius: 16, padding: 30, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {isTcg(form.jeu) && <TcgKindPicker value={form.jeu} lang={lang} onChange={jeu => setForm(f => ({ ...f, jeu: jeu || f.jeu, marque: getTcgGame(jeu)?.publisher || f.marque }))} />}
          <div style={{ display: isTcg(form.jeu) ? 'none' : undefined }}>
            <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 10 }}>{t('addcard_item_type')}</label>
            <div style={{ display: 'flex', gap: 10 }}>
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
          </div>

          {form.item_type === 'card' && !isTcg(form.jeu) && (
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 10 }}>Format</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {SELECTABLE_FORMATS.map(fmt => (
                <button key={fmt.id} type="button" onClick={() => setForm({ ...form, format: fmt.id })}
                  style={{
                    padding: '8px 14px', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: 12, transition: '0.15s',
                    border: form.format === fmt.id ? '2px solid #003DA6' : '2px solid #e0e0e0',
                    background: form.format === fmt.id ? '#003DA6' : 'white',
                    color: form.format === fmt.id ? 'white' : '#333',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, minWidth: 64,
                  }}>
                  <span style={{ fontSize: 18, lineHeight: 1 }}>{fmt.icon}</span>
                  <span>{fmt.label}</span>
                </button>
              ))}
            </div>
          </div>
          )}

          {isTcg(form.jeu) ? (
            <>
              <TcgFields lang={lang} form={form} onChange={patch => setForm(f => ({ ...f, ...patch }))} />
              <NotesPersoField value={form.notes_perso} isPublic={form.notes_perso_public}
                onChange={v => setForm(f => ({ ...f, notes_perso: v }))} onTogglePublic={() => setForm(f => ({ ...f, notes_perso_public: !f.notes_perso_public }))} />
            </>
          ) : (
          <>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>
              {t('addcard_player_name')}
            </label>
            <input required value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} placeholder={t('addcard_ex_player_name')} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('gallery_team')}</label>
              <input value={form.equipe} onChange={e => setForm({ ...form, equipe: e.target.value })} placeholder={t('addcard_ex_team')} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('gallery_year')}</label>
              <input value={form.annee} onChange={e => setForm({ ...form, annee: e.target.value })} placeholder={t('addcard_ex_year')} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('picker_brand')}</label>
              <input value={form.marque} onChange={e => setForm({ ...form, marque: e.target.value })} placeholder={t('addcard_ex_brand')} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('addcard_label_collection')}</label>
              <input value={form.collection} onChange={e => setForm({ ...form, collection: e.target.value })} placeholder={t('addcard_ex_collection')} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('addcard_label_variation')}</label>
              <input value={form.variation} onChange={e => setForm({ ...form, variation: e.target.value })} placeholder={t('addcard_ex_variation')} />
            </div>
            {form.item_type === 'memorabilia' ? (
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Patch</label>
                <input value={form.card_number} onChange={e => setForm({ ...form, card_number: e.target.value })} placeholder={t('addcard_ex_patch_desc')} />
              </div>
            ) : (
              <NotesPersoField value={form.notes_perso} isPublic={form.notes_perso_public}
                onChange={v => setForm({ ...form, notes_perso: v })} onTogglePublic={() => setForm(f => ({ ...f, notes_perso_public: !f.notes_perso_public }))} />
            )}
          </div>

          {form.item_type === 'memorabilia' && (
            <NotesPersoField value={form.notes_perso} isPublic={form.notes_perso_public}
              onChange={v => setForm({ ...form, notes_perso: v })} onTogglePublic={() => setForm(f => ({ ...f, notes_perso_public: !f.notes_perso_public }))} />
          )}

          <div>
            <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>
              {t('addcard_beckett_optional')}
            </label>
            <input
              value={form.beckett_designation}
              onChange={e => setForm({ ...form, beckett_designation: e.target.value })}
              placeholder={t('addcard_beckett_placeholder')}
            />
            {!form.beckett_designation && (form.annee || form.marque || form.collection) && (
              <p style={{ fontSize: 11, color: '#aaa', marginTop: 4, marginBottom: 0 }}>
                {t('addcard_auto_generated')}
                <em>{[form.annee, form.marque, form.collection, form.variation, form.card_number ? `#${form.card_number}` : '', form.nom].filter(Boolean).join(' ')}</em>
              </p>
            )}
          </div>

          {form.item_type !== 'memorabilia' ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>Grade</label>
                  <input value={form.grade} onChange={e => setForm({ ...form, grade: e.target.value })} placeholder={t('addcard_ex_grade')} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('addcard_label_card_num')}</label>
                  <input value={form.card_number} onChange={e => setForm({ ...form, card_number: e.target.value })} placeholder={t('addcard_ex_card_num')} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('addcard_label_numbering_ex')}</label>
                  <input value={form.num} onChange={e => setForm({ ...form, num: e.target.value })} placeholder={t('addcard_ex_numbering')} />
                </div>
              </div>
              {form.grade.trim() && form.grade.trim().toLowerCase() !== 'raw' && (
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('addcard_label_cert_num')}</label>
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
                <input value={form.grade} onChange={e => setForm({ ...form, grade: e.target.value })}
                  placeholder={t('addcard_ex_size')} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>{t('addcard_label_numbering_limited')}</label>
                <input value={form.num} onChange={e => setForm({ ...form, num: e.target.value })} placeholder={t('addcard_ex_numbering_limited')} />
              </div>
            </>
          )}

          </>
          )}

          <div>
            <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 6 }}>
              {t('addcard_add_to_collection_placeholder')}
            </label>
            <CollectionTagSelect userId={userId} value={form.collection_tag} onChange={tag => setForm({ ...form, collection_tag: tag })} />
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

          {isTcg(form.jeu) ? null : form.item_type !== 'memorabilia' ? (
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 10 }}>{t('addcard_features')}</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {[
                { key: 'rc', label: 'RC', activeBg: '#F97316' },
                { key: 'auto', label: 'AUTO', activeBg: '#3B82F6' },
                { key: 'patch', label: 'PATCH', activeBg: '#EF4444' },
                { key: 'printing_plate', label: 'PRINTING PLATE', activeBg: '#111827' },
                { key: 'booklet', label: '📖 BOOKLET', activeBg: '#7b1fa2' },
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
                { key: 'rc',    label: t('addcard_coa_included'), activeBg: '#7b1fa2' },
                { key: 'auto',  label: t('addcard_autographed'), activeBg: '#2e7d32' },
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

          {/* Localisation physique */}
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#888', display: 'block', marginBottom: 10 }}>
              {t('addcard_physical_location')}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 80px', gap: 12 }}>
              <div>
                <label style={{ fontSize: 11, color: '#aaa', display: 'block', marginBottom: 4 }}>{t('addcard_binder_label')}</label>
                <input value={form.storage_binder} onChange={e => setForm({ ...form, storage_binder: e.target.value })} placeholder={t('addcard_ex_binder')} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: '#aaa', display: 'block', marginBottom: 4 }}>{t('binder_page_prefix')}</label>
                <input type="number" min="1" value={form.storage_page} onChange={e => setForm({ ...form, storage_page: e.target.value })} placeholder="1" />
              </div>
              <div>
                <label style={{ fontSize: 11, color: '#aaa', display: 'block', marginBottom: 4 }}>Slot</label>
                <input value={form.storage_slot} onChange={e => setForm({ ...form, storage_slot: e.target.value })} placeholder="A3" />
              </div>
            </div>
          </div>

          <div className="da-sticky-actions" style={{ bottom: isAppUI ? NAV_TOTAL_HEIGHT_CSS : 0 }}>
            <button type="submit" disabled={saving} className="btn-main btn-primary" style={{ width: '100%' }}>
            {saving ? '...' : isQueueMode
              ? (queueCurrent < queueTotal
                ? t('addcard_save_and_next')
                : `✅ ${t('onboardt_finish')}`)
              : t('addcard_save_changes')}
          </button>
          </div>
        </div>
      </form>

      {scannerModal && (
        <CardScanner
          src={scannerModal.src}
          onResult={blob => uploadBlob(blob, scannerModal.side)}
          onFallback={() => { setCropModal({ side: scannerModal.side, src: scannerModal.src }); setRotation(0); setImgTransform({ x: 0, y: 0, scale: 1 }); setScannerModal(null) }}
          onClose={() => setScannerModal(null)}
        />
      )}

      {cropModal && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.92)', zIndex: 999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          {/* Sélecteur de format — ajuste la forme du cadre en direct (recto uniquement : le
              format détermine la forme physique de la carte, la même pour les deux faces) */}
          {cropModal.side === 'recto' && (
            <div style={{ width: '100%', background: '#1a1a1a', padding: '10px 12px', boxSizing: 'border-box', display: 'flex', gap: 6, overflowX: 'auto', justifyContent: 'flex-start', WebkitOverflowScrolling: 'touch' }}>
              {SELECTABLE_FORMATS.map(f => {
                const active = (form.format || 'standard') === f.id
                return (
                  <button key={f.id} type="button"
                    onClick={() => {
                      setForm(prev => ({ ...prev, format: f.id, is_horizontal: f.id === 'horizontal' }))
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
          {/* Orientation du verso, indépendante du recto */}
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
                    requestAnimationFrame(resetTransform)
                  }}
                  style={{ padding: '7px 14px', borderRadius: 8, border: versoHorizontal ? '2px solid #fff' : '2px solid rgba(255,255,255,0.15)', background: versoHorizontal ? 'rgba(255,255,255,0.18)' : 'transparent', color: 'white', fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  🔄 {t('addcard_horizontal_back')} {versoHorizontal ? '✓' : ''}
                </button>
              </div>
            )
          })()}
          <div ref={containerRef} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}
            style={{ position: 'relative', width: '100%', flex: 1, overflow: 'hidden', cursor: isDragging.current ? 'grabbing' : 'grab', touchAction: 'none', userSelect: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <img ref={imgRef} src={cropModal.src} alt="To crop" onLoad={resetTransform} draggable={false}
              style={{ position: 'absolute', maxWidth: 'none', transform: `translate(${imgTransform.x}px, ${imgTransform.y}px) scale(${imgTransform.scale}) rotate(${rotation}deg)`, transformOrigin: 'center center', pointerEvents: 'none', transition: 'none' }} />
            <div style={{ position: 'absolute', pointerEvents: 'none', width: isHorizontalRef.current ? `min(90%, calc(82vh * ${3.5/2.5}))` : `min(82%, calc(90vh * ${getFormat(form.format).cropRatio}))`, aspectRatio: isHorizontalRef.current ? '3.5/2.5' : getFormat(form.format).displayRatio, boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)', borderRadius: 6 }}>
              {[
                { top: -2, left: -2, borderTop: '3px solid white', borderLeft: '3px solid white', borderRadius: '4px 0 0 0' },
                { top: -2, right: -2, borderTop: '3px solid white', borderRight: '3px solid white', borderRadius: '0 4px 0 0' },
                { bottom: -2, left: -2, borderBottom: '3px solid white', borderLeft: '3px solid white', borderRadius: '0 0 0 4px' },
                { bottom: -2, right: -2, borderBottom: '3px solid white', borderRight: '3px solid white', borderRadius: '0 0 4px 0' },
              ].map((style, i) => <div key={i} style={{ position: 'absolute', width: 22, height: 22, ...style }} />)}
            </div>
          </div>
          <div style={{ width: '100%', background: '#1a1a1a', padding: '14px 20px 20px', boxSizing: 'border-box' }}>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', textAlign: 'center', margin: '0 0 10px' }}>
              {t('addcard_drag_zoom_hint')}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', whiteSpace: 'nowrap', width: 52 }}>🔍 {Math.round(imgTransform.scale * 100)}%</span>
              <input type="range" min="-100" max="200" value={Math.round(Math.log2(imgTransform.scale) * 60)}
                onChange={e => { const scale = Math.pow(2, Number(e.target.value) / 60); setImgTransform(t => ({ ...t, scale: Math.max(0.1, Math.min(10, scale)) })) }}
                style={{ flex: 1, accentColor: '#fff', cursor: 'pointer', height: 4 }} />
              <button type="button" onClick={resetTransform}
                style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.12)', color: 'white', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {t('addcard_fit')}
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', whiteSpace: 'nowrap', width: 52 }}>🔄 {rotation}°</span>
              <input type="range" min="-180" max="180" value={rotation} onChange={e => setRotation(Number(e.target.value))}
                style={{ flex: 1, accentColor: '#fff', cursor: 'pointer', height: 4 }} />
              <div style={{ width: 68 }} />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" onClick={() => setCropModal(null)}
                style={{ flex: 1, padding: 14, background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer', color: 'white', fontSize: 15 }}>
                {t('profile_cancel')}
              </button>
              <button type="button" onClick={applyCropAndUpload} disabled={cropBusy}
                style={{ flex: 2, padding: 14, background: 'white', color: '#111', border: 'none', borderRadius: 12, fontWeight: 800, cursor: 'pointer', fontSize: 15 }}>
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
