'use client'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import QRCode from 'qrcode'
import { supabase } from '@/lib/supabase'
import SkeletonBlock from '@/components/SkeletonBlock'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  enSalonOuA: ['En salon ou à une rencontre : montre ton QR à l’autre collectionneur, ou scanne le sien. Tu vois tout de suite ce qu’il a pour toi, et ce que tu as pour lui.', 'At a fair or a meet-up: show your QR to the other collector, or scan theirs. You immediately see what they have for you, and what you have for them.', 'Auf einer Messe oder bei einem Treffen: Zeige dem anderen Sammler deinen QR oder scanne seinen. Du siehst sofort, was er für dich hat und was du für ihn hast.', 'En una feria o en un encuentro: enseña tu QR al otro coleccionista o escanea el suyo. Ves enseguida lo que tiene para ti y lo que tú tienes para él.', 'In fiera o a un incontro: mostra il tuo QR all’altro collezionista o scansiona il suo. Vedi subito cosa ha per te e cosa hai tu per lui.'],
  monQrDeRencontre: ['Mon QR de rencontre', 'My meet-up QR', 'Mein Treffen-QR', 'Mi QR de encuentro', 'Il mio QR d’incontro'],
  monteLaLuminositeDe: ['Monte la luminosité de l’écran pour qu’il se scanne bien.', 'Turn up the screen brightness so it scans well.', 'Erhöhe die Bildschirmhelligkeit, damit er sich gut scannen lässt.', 'Sube el brillo de la pantalla para que se escanee bien.', 'Aumenta la luminosità dello schermo per una buona scansione.'],
  scannerSonQr: ['Scanner son QR', 'Scan their QR', 'Seinen QR scannen', 'Escanear su QR', 'Scansiona il suo QR'],
  scannerUnQr: ['📷 Scanner un QR', '📷 Scan a QR', '📷 QR scannen', '📷 Escanear un QR', '📷 Scansiona un QR'],
  tuPeuxAussiLe: ['Tu peux aussi le scanner avec l’appareil photo de ton téléphone : le lien ouvre directement cet onglet.', 'You can also scan it with your phone’s camera: the link opens this tab directly.', 'Du kannst ihn auch mit der Kamera deines Telefons scannen: Der Link öffnet direkt diesen Tab.', 'También puedes escanearlo con la cámara de tu teléfono: el enlace abre directamente esta pestaña.', 'Puoi anche scansionarlo con la fotocamera del telefono: il link apre direttamente questa scheda.'],
  cEstTonPropre: ['C’est ton propre QR. Fais-le scanner par l’autre collectionneur.', 'This is your own QR. Have the other collector scan it.', 'Das ist dein eigener QR. Lass ihn vom anderen Sammler scannen.', 'Este es tu propio QR. Haz que lo escanee el otro coleccionista.', 'Questo è il tuo QR. Fallo scansionare all’altro collezionista.'],
  ceLienDeRencontre: ['Ce lien de rencontre n’est pas valide.', 'This meet-up link is not valid.', 'Dieser Treffen-Link ist ungültig.', 'Este enlace de encuentro no es válido.', 'Questo link d’incontro non è valido.'],
  rencontreAvec: ['Rencontre avec', 'Meet-up with', 'Treffen mit', 'Encuentro con', 'Incontro con'],
  echangeParfait: ['⭐ Échange parfait', '⭐ Perfect trade', '⭐ Perfekter Tausch', '⭐ Intercambio perfecto', '⭐ Scambio perfetto'],
  fermer: ['Fermer', 'Close', 'Schließen', 'Cerrar', 'Chiudi'],
  rienEnCommunPour: ['Rien en commun pour l’instant : aucune carte à vendre ou échanger de {v0} ne correspond à ta wishlist, et inversement.', 'Nothing in common for now: none of {v0}’s cards for sale or trade match your wishlist, and vice versa.', 'Vorerst nichts Gemeinsames: keine Verkaufs- oder Tauschkarte von {v0} passt zu deiner Wunschliste, und umgekehrt.', 'Nada en común por ahora: ninguna carta en venta o intercambio de {v0} coincide con tu wishlist, y viceversa.', 'Nulla in comune per ora: nessuna carta in vendita o scambio di {v0} corrisponde alla tua wishlist, e viceversa.'],
  voirSaGalerie: ['Voir sa galerie →', 'See their gallery →', 'Seine Galerie ansehen →', 'Ver su galería →', 'Vedi la sua galleria →'],
  ilAPourToi: ['Il a pour toi ({v0})', 'They have for you ({v0})', 'Er hat für dich ({v0})', 'Tiene para ti ({v0})', 'Ha per te ({v0})'],
  aucuneCarteDeTa: ['Aucune carte de ta wishlist.', 'No card from your wishlist.', 'Keine Karte deiner Wunschliste.', 'Ninguna carta de tu wishlist.', 'Nessuna carta della tua wishlist.'],
  tuAsPourLui: ['Tu as pour lui ({v0})', 'You have for them ({v0})', 'Du hast für ihn ({v0})', 'Tienes para él ({v0})', 'Hai per lui ({v0})'],
  aucuneDeTesCartes: ['Aucune de tes cartes à échanger ne l’intéresse.', 'None of your cards for trade interests them.', 'Keine deiner Tauschkarten interessiert ihn.', 'Ninguna de tus cartas para intercambiar le interesa.', 'Nessuna delle tue carte da scambiare lo interessa.'],
  proposerUnEchange: ['🔄 Proposer un échange', '🔄 Propose a trade', '🔄 Tausch vorschlagen', '🔄 Proponer un intercambio', '🔄 Proponi uno scambio'],
  ceQrNEst: ['Ce QR n’est pas un QR de rencontre Memorabilius.', 'This QR is not a Memorabilius meet-up QR.', 'Dieser QR ist kein Memorabilius-Treffen-QR.', 'Este QR no es un QR de encuentro de Memorabilius.', 'Questo QR non è un QR d’incontro di Memorabilius.'],
  impossibleDOuvrirLa: ['Impossible d’ouvrir la caméra. Autorise-la, ou scanne le QR avec l’appareil photo de ton téléphone.', 'Cannot open the camera. Allow it, or scan the QR with your phone’s camera.', 'Die Kamera kann nicht geöffnet werden. Erlaube sie oder scanne den QR mit der Kamera deines Telefons.', 'No se puede abrir la cámara. Permítela o escanea el QR con la cámara de tu teléfono.', 'Impossibile aprire la fotocamera. Consentila o scansiona il QR con la fotocamera del telefono.'],
  scannerUnQr2: ['Scanner un QR', 'Scan a QR', 'QR scannen', 'Escanear un QR', 'Scansiona un QR'],
  viseLeQrDe: ['Vise le QR de l’autre collectionneur', 'Aim at the other collector’s QR', 'Richte die Kamera auf den QR des anderen Sammlers', 'Apunta al QR del otro coleccionista', 'Inquadra il QR dell’altro collezionista'],
  annuler: ['Annuler', 'Cancel', 'Abbrechen', 'Cancelar', 'Annulla'],
})
type TFn = ReturnType<typeof useT>

declare const BarcodeDetector: any

const SITE_URL = 'https://www.memorabilius.fr'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Onglet « Rencontre » de la page Échanges : pour un salon ou une rencontre en vrai.
// Chacun montre son QR (un simple lien vers cet onglet) ; l'autre le scanne (appareil photo du téléphone ou bouton « Scanner » ici) et voit
// d'un coup ce que chacun a pour l'autre. Les correspondances viennent des mêmes calculs que l'onglet « Pour toi » (/api/trades/matches) :
// rien de plus n'est exposé que ce que les membres voient déjà dans leurs échanges.
type Props = {
  userId: string
  matches: any[] | null
  partnerId: string | null
  onPartner: (id: string | null) => void
  onPropose: (m: { id: string; name: string; theyHave: any[]; theyWantFromMe: any[] }) => void
  onViewCard: (card: any, owner: string | null) => void
}

export default function RencontreTab({ userId, matches, partnerId, onPartner, onPropose, onViewCard }: Props) {
  const T = useT()
  const [qr, setQr] = useState('')
  const [scanning, setScanning] = useState(false)
  const [scanMsg, setScanMsg] = useState('')
  const [partner, setPartner] = useState<{ name: string; avatar: string | null } | null>(null)
  const link = `${SITE_URL}/trades?tab=rencontre&avec=${userId}`

  useEffect(() => {
    QRCode.toDataURL(link, { width: 520, margin: 2, errorCorrectionLevel: 'M' }).then(setQr).catch(() => {})
  }, [link])

  // profil de l'autre (pour l'afficher même quand rien ne correspond)
  useEffect(() => {
    setPartner(null)
    if (!partnerId || !UUID.test(partnerId)) return
    let off = false
    Promise.resolve(supabase.from('profiles').select('display_name, avatar_url').eq('id', partnerId).maybeSingle())
      .then(({ data }) => { if (!off && data) setPartner({ name: data.display_name || 'Collectionneur', avatar: data.avatar_url || null }) })
      .catch(() => {})
    return () => { off = true }
  }, [partnerId])

  const match = partnerId && matches ? matches.find((m: any) => m.id === partnerId) : null
  const name = match?.name || partner?.name || 'Collectionneur'
  const avatar = match?.avatar || partner?.avatar || null

  const cards = (list: any[], owner: string | null) => (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {list.slice(0, 12).map((c: any) => (
        <button key={c.id} type="button" onClick={() => c.image_recto && onViewCard(c, owner)} title={[c.nom, c.annee, c.marque, c.collection].filter(Boolean).join(' · ')}
          style={{ width: 72, background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: c.image_recto ? 'pointer' : 'default', color: 'inherit' }}>
          <div style={{ aspectRatio: '2.5/3.5', overflow: 'hidden', background: 'var(--bg3, #f4f4f4)' }}>
            {c.image_recto && <img loading="lazy" src={c.image_recto_thumb || c.image_recto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
          </div>
          <div style={{ fontSize: 10, fontWeight: 700, marginTop: 3, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.nom}</div>
        </button>
      ))}
      {list.length > 12 && <div style={{ alignSelf: 'center', fontSize: 12, fontWeight: 700, color: 'var(--text3, #888)' }}>+{list.length - 12}</div>}
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <p style={{ fontSize: 13, color: 'var(--text3, #888)', margin: 0, lineHeight: 1.5 }}>
        {T('enSalonOuA')}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, alignItems: 'start' }}>
        <div style={{ border: '2px solid #003DA6', background: 'var(--card-bg, #fff)', padding: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1.2, color: 'var(--text3, #888)' }}>{T('monQrDeRencontre')}</div>
          <div style={{ background: '#fff', padding: 6, width: '100%', maxWidth: 260 }}>
            {qr ? <img src={qr} alt={T('monQrDeRencontre')} style={{ width: '100%', display: 'block' }} /> : <SkeletonBlock style={{ width: '100%', aspectRatio: '1' }} />}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text3, #888)', textAlign: 'center' }}>{T('monteLaLuminositeDe')}</div>
        </div>

        <div style={{ border: '2px solid var(--border, #e5e5e5)', background: 'var(--card-bg, #fff)', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1.2, color: 'var(--text3, #888)' }}>{T('scannerSonQr')}</div>
          <button type="button" onClick={() => { setScanMsg(''); setScanning(true) }}
            style={{ background: '#003DA6', color: '#fff', border: 'none', padding: '14px 18px', fontWeight: 800, fontSize: 15, cursor: 'pointer' }}>
            {T('scannerUnQr')}
          </button>
          <div style={{ fontSize: 12, color: 'var(--text3, #888)', lineHeight: 1.5 }}>
            {T('tuPeuxAussiLe')}
          </div>
          {scanMsg && <div style={{ fontSize: 13, color: '#d6293e', fontWeight: 700 }}>{scanMsg}</div>}
        </div>
      </div>

      {partnerId && (
        <div style={{ border: match?.perfect ? '2px solid #f39c12' : '1px solid var(--border, #eee)', background: 'var(--card-bg, #fff)', padding: 16 }}>
          {partnerId === userId ? (
            <div style={{ fontSize: 14, fontWeight: 700 }}>{T('cEstTonPropre')}</div>
          ) : !UUID.test(partnerId) ? (
            <div style={{ fontSize: 14, fontWeight: 700 }}>{T('ceLienDeRencontre')}</div>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
                <img src={avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=003DA6&color=fff`} alt="" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }} />
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text3, #888)' }}>{T('rencontreAvec')}</div>
                  <Link href={`/galerie/${partnerId}`} style={{ fontWeight: 900, fontSize: 18, color: 'inherit', textDecoration: 'none' }}>{name}</Link>
                </div>
                {match?.perfect && <span style={{ background: '#f39c12', color: '#fff', fontSize: 11, fontWeight: 900, padding: '3px 10px', borderRadius: 20 }}>{T('echangeParfait')}</span>}
                <button type="button" onClick={() => onPartner(null)} style={{ marginLeft: 'auto', background: 'none', border: '1px solid var(--border, #ddd)', padding: '6px 10px', fontSize: 12, fontWeight: 700, cursor: 'pointer', color: 'inherit' }}>{T('fermer')}</button>
              </div>
              {matches === null ? (
                <SkeletonBlock style={{ height: 110 }} />
              ) : !match ? (
                <div style={{ fontSize: 14, lineHeight: 1.5 }}>
                  {T('rienEnCommunPour', { v0: name })}
                  <div style={{ marginTop: 10 }}>
                    <Link href={`/galerie/${partnerId}`} style={{ fontWeight: 800, color: '#003DA6' }}>{T('voirSaGalerie')}</Link>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text3, #888)', marginBottom: 8 }}>{T('ilAPourToi', { v0: match.theyHave.length })}</div>
                      {match.theyHave.length ? cards(match.theyHave, match.id) : <div style={{ fontSize: 13, color: 'var(--text3, #888)' }}>{T('aucuneCarteDeTa')}</div>}
                    </div>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text3, #888)', marginBottom: 8 }}>{T('tuAsPourLui', { v0: match.theyWantFromMe.length })}</div>
                      {match.theyWantFromMe.length ? cards(match.theyWantFromMe, null) : <div style={{ fontSize: 13, color: 'var(--text3, #888)' }}>{T('aucuneDeTesCartes')}</div>}
                    </div>
                  </div>
                  <button type="button" onClick={() => onPropose(match)}
                    style={{ marginTop: 16, background: '#1b5e20', color: '#fff', border: 'none', padding: '12px 20px', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>
                    {T('proposerUnEchange')}
                  </button>
                </>
              )}
            </>
          )}
        </div>
      )}

      {scanning && (
        <QrScan
          onClose={() => setScanning(false)}
          onFound={val => {
            setScanning(false)
            try {
              const u = new URL(/^https?:\/\//i.test(val) ? val : 'https://' + val.replace(/^\/+/, ''))
              const id = u.searchParams.get('avec') || ''
              if (u.searchParams.get('tab') === 'rencontre' && UUID.test(id)) { onPartner(id); return }
            } catch { /* QR illisible */ }
            setScanMsg(T('ceQrNEst'))
          }}
          onError={msg => { setScanning(false); setScanMsg(msg) }}
        />
      )}
    </div>
  )
}

// Caméra arrière plein écran qui lit un QR (lecteur natif s'il existe, sinon jsQR : WebView Android, Safari, Firefox).
function QrScan({ onClose, onFound, onError }: { onClose: () => void; onFound: (val: string) => void; onError: (msg: string) => void }) {
  const T = useT()
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    let stopped = false
    let raf = 0
    let stream: MediaStream | null = null
    const stop = () => { stopped = true; if (raf) cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop()) }
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (stopped) { stream.getTracks().forEach(t => t.stop()); return }
        const v = videoRef.current
        if (!v) return
        v.srcObject = stream
        try { await v.play() } catch { /* lecture démarrée malgré tout */ }
        let native: any = null
        if (typeof BarcodeDetector !== 'undefined') { try { native = new BarcodeDetector({ formats: ['qr_code'] }) } catch { native = null } }
        const jsQR = native ? null : (await import('jsqr')).default
        const grab = document.createElement('canvas')
        const gctx = grab.getContext('2d', { willReadFrequently: true })!
        let last = 0
        const scan = async () => {
          if (stopped) return
          if (!v || v.readyState < 2) { raf = requestAnimationFrame(scan); return }
          try {
            let val: string | null = null
            if (native) {
              const codes = await native.detect(v)
              val = codes.map((c: any) => c.rawValue as string).find((x: string) => !!x) || null
            } else if (jsQR && performance.now() - last > 120) {
              last = performance.now()
              const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight))
              grab.width = Math.max(1, Math.round(v.videoWidth * k)); grab.height = Math.max(1, Math.round(v.videoHeight * k))
              gctx.drawImage(v, 0, 0, grab.width, grab.height)
              const img = gctx.getImageData(0, 0, grab.width, grab.height)
              val = jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' })?.data || null
            }
            if (val) { stop(); onFound(val); return }
          } catch { /* image ignorée */ }
          raf = requestAnimationFrame(scan)
        }
        raf = requestAnimationFrame(scan)
      } catch {
        stop(); onError(T('impossibleDOuvrirLa'))
      }
    })()
    return stop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return createPortal(
    <div role="dialog" aria-label={T('scannerUnQr2')} style={{ position: 'fixed', inset: 0, zIndex: 100000, background: '#000', display: 'flex', flexDirection: 'column' }}>
      <video ref={videoRef} playsInline muted style={{ flex: 1, minHeight: 0, width: '100%', objectFit: 'cover' }} />
      <div style={{ position: 'absolute', left: '50%', top: '42%', width: 230, height: 230, transform: 'translate(-50%,-50%)', border: '3px solid #fff', boxShadow: '0 0 0 100vmax rgba(0,0,0,.45)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div style={{ color: '#fff', fontWeight: 800, fontSize: 14, textShadow: '0 1px 4px #000' }}>{T('viseLeQrDe')}</div>
        <button type="button" onClick={onClose} style={{ background: '#fff', color: '#111', border: 'none', padding: '12px 28px', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>{T('annuler')}</button>
      </div>
    </div>,
    document.body
  )
}
