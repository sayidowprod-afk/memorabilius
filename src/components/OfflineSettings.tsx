'use client'
import { useEffect, useState } from 'react'
import { useIsNative, useIsAppUI } from '@/lib/useIsNative'
import { useAuth } from '@/lib/AuthContext'
import { isNativeOfflineEnabled, enableNativeOffline, disableNativeOffline } from '@/lib/offlineMode'
import { askConfirm } from '@/components/ConfirmHost'
import { prepareOffline, prepareHd, planHd, verifyOffline, type VerifyReport, readPrepState, clearPrepState, PREP_EVENT, type PrepState, type PrepProgress } from '@/lib/offlinePrepare'
import { makeUseT } from '@/lib/i18nFeature'
import { currentLocale } from '@/lib/uiLocale'

const useT = makeUseT({
  confirmHd: ['Télécharger {n} images HD ({size}) pour le viewer 3D hors ligne ? Fais-le de préférence en Wi-Fi.', 'Download {n} HD images ({size}) for the offline 3D viewer? Preferably on Wi-Fi.', '{n} HD-Bilder ({size}) für den Offline-3D-Viewer herunterladen? Am besten im WLAN.', '¿Descargar {n} imágenes HD ({size}) para el visor 3D sin conexión? Mejor con Wi-Fi.', 'Scaricare {n} immagini HD ({size}) per il visualizzatore 3D offline? Meglio in Wi-Fi.'],
  confirmLeger: ['Télécharger {n} photos en grand, version légère ({size}), pour voir tes cartes hors ligne ? Fais-le de préférence en Wi-Fi.', 'Download {n} large photos, light version ({size}), to view your cards offline? Preferably on Wi-Fi.', '{n} große Fotos in der leichten Version ({size}) herunterladen, um deine Karten offline anzusehen? Am besten im WLAN.', '¿Descargar {n} fotos grandes en versión ligera ({size}) para ver tus cartas sin conexión? Mejor con Wi-Fi.', 'Scaricare {n} foto grandi in versione leggera ({size}) per vedere le tue carte offline? Meglio in Wi-Fi.'],
  grandLeger: ['Grand format léger :', 'Light large photos:', 'Große Fotos (leicht):', 'Fotos grandes ligeras:', 'Foto grandi leggere:'],
  ajouterLeger: ['Ajouter le grand format (léger)', 'Add large photos (light)', 'Große Fotos hinzufügen (leicht)', 'Añadir fotos grandes (ligeras)', 'Aggiungi foto grandi (leggere)'],
  mettreAJourLeger: ['Mettre à jour le grand format', 'Update large photos', 'Große Fotos aktualisieren', 'Actualizar fotos grandes', 'Aggiorna foto grandi'],
  telechargementGrand: ['Téléchargement des photos… {v0}/{v1}', 'Downloading photos… {v0}/{v1}', 'Fotos werden heruntergeladen… {v0}/{v1}', 'Descargando fotos… {v0}/{v1}', 'Download delle foto… {v0}/{v1}'],
  toutEstLa: ['Ces photos sont déjà sur cet appareil.', 'These photos are already on this device.', 'Diese Fotos sind bereits auf diesem Gerät.', 'Estas fotos ya están en este dispositivo.', 'Queste foto sono già su questo dispositivo.'],
  telecharger: ['Télécharger', 'Download', 'Herunterladen', 'Descargar', 'Scarica'],
  aboutSize: ['environ {s}', 'about {s}', 'etwa {s}', 'unos {s}', 'circa {s}'],
  severalHundred: ['plusieurs centaines de Mo', 'several hundred MB', 'mehrere hundert MB', 'varios cientos de MB', 'diverse centinaia di MB'],
  pagesReady: ['Pages prêtes ({when}).', 'Pages ready ({when}).', 'Seiten bereit ({when}).', 'Páginas listas ({when}).', 'Pagine pronte ({when}).'],
  imagesLbl: ['Images :', 'Images:', 'Bilder:', 'Imágenes:', 'Immagini:'],
  incomplete: ['(incomplet)', '(incomplete)', '(unvollständig)', '(incompleto)', '(incompleto)'],
  imagesNotYet: ['Les images ne sont pas encore téléchargées.', 'The images have not been downloaded yet.', 'Die Bilder sind noch nicht heruntergeladen.', 'Las imágenes aún no se han descargado.', 'Le immagini non sono ancora state scaricate.'],
  hd3d: ['HD (viewer 3D) :', 'HD (3D viewer):', 'HD (3D-Viewer):', 'HD (visor 3D):', 'HD (visualizzatore 3D):'],
  notDownloaded: ['pas encore téléchargée.', 'not downloaded yet.', 'noch nicht heruntergeladen.', 'aún no descargada.', 'non ancora scaricata.'],
  inProgress: ['En cours…', 'In progress…', 'Läuft…', 'En curso…', 'In corso…'],
  galerie: ['Galerie', 'Gallery', 'Galerie', 'Galería', 'Galleria'],
  collData: ['Données de la collection ({n} requêtes)', 'Collection data ({n} requests)', 'Sammlungsdaten ({n} Anfragen)', 'Datos de la colección ({n} solicitudes)', 'Dati della collezione ({n} richieste)'],
  viewer3d: ['Viewer 3D ({n} fichiers de code)', '3D viewer ({n} code files)', '3D-Viewer ({n} Code-Dateien)', 'Visor 3D ({n} archivos de código)', 'Visualizzatore 3D ({n} file di codice)'],
  modeHorsLigneDesactive: ['Mode hors ligne désactivé. Redémarre l\'app pour finir de le retirer.', 'Offline mode turned off. Restart the app to finish removing it.', 'Offline-Modus deaktiviert. Starte die App neu, um ihn vollständig zu entfernen.', 'Modo sin conexión desactivado. Reinicia la app para terminar de quitarlo.', 'Modalità offline disattivata. Riavvia l’app per rimuoverla del tutto.'],
  activeRedemarreLApp: ['Activé. Redémarre l\'app, puis laisse-la ouverte quelques instants avec du réseau : elle prépare ta collection toute seule.', 'Enabled. Restart the app, then leave it open for a few moments with a network connection: it prepares your collection on its own.', 'Aktiviert. Starte die App neu und lass sie dann einige Augenblicke mit Netzverbindung geöffnet: Sie bereitet deine Sammlung von selbst vor.', 'Activado. Reinicia la app y déjala abierta unos instantes con red: prepara tu colección sola.', 'Attivata. Riavvia l’app e lasciala aperta qualche istante con la rete: prepara da sola la tua collezione.'],
  impossibleDeModifierLe: ['Impossible de modifier le mode hors ligne sur cet appareil.', 'Cannot change offline mode on this device.', 'Der Offline-Modus kann auf diesem Gerät nicht geändert werden.', 'No se puede cambiar el modo sin conexión en este dispositivo.', 'Impossibile modificare la modalità offline su questo dispositivo.'],
  laPreparationAEchoue: ['La préparation a échoué. Réessaie avec une meilleure connexion.', 'Preparation failed. Try again with a better connection.', 'Die Vorbereitung ist fehlgeschlagen. Versuche es mit einer besseren Verbindung erneut.', 'Falló la preparación. Inténtalo de nuevo con mejor conexión.', 'Preparazione non riuscita. Riprova con una connessione migliore.'],
  touteLaHdEst: ['Toute la HD est déjà sur cet appareil.', 'All the HD is already on this device.', 'Alle HD-Bilder sind bereits auf diesem Gerät.', 'Todo el HD ya está en este dispositivo.', 'Tutto l’HD è già su questo dispositivo.'],
  pasAssezDEspace: ['Pas assez d\'espace : il faut environ {v0}, il reste {v1}. Libère de la place sur l\'appareil.', 'Not enough space: about {v0} needed, {v1} left. Free up space on the device.', 'Nicht genug Speicherplatz: etwa {v0} nötig, {v1} frei. Gib Speicherplatz auf dem Gerät frei.', 'No hay espacio suficiente: hacen falta unos {v0}, quedan {v1}. Libera espacio en el dispositivo.', 'Spazio insufficiente: servono circa {v0}, ne restano {v1}. Libera spazio sul dispositivo.'],
  leTelechargementHdA: ['Le téléchargement HD a échoué. Réessaie avec une meilleure connexion.', 'The HD download failed. Try again with a better connection.', 'Der HD-Download ist fehlgeschlagen. Versuche es mit einer besseren Verbindung erneut.', 'Falló la descarga HD. Inténtalo de nuevo con mejor conexión.', 'Download HD non riuscito. Riprova con una connessione migliore.'],
  verificationImpossibleSurCet: ['Vérification impossible sur cet appareil.', 'Cannot verify on this device.', 'Auf diesem Gerät ist keine Überprüfung möglich.', 'No se puede comprobar en este dispositivo.', 'Verifica impossibile su questo dispositivo.'],
  preparationDesPages: ['Préparation des pages… {v0}/{v1}', 'Preparing pages… {v0}/{v1}', 'Seiten werden vorbereitet… {v0}/{v1}', 'Preparando las páginas… {v0}/{v1}', 'Preparazione delle pagine… {v0}/{v1}'],
  telechargementHd: ['Téléchargement HD… {v0}/{v1}', 'Downloading HD… {v0}/{v1}', 'HD wird heruntergeladen… {v0}/{v1}', 'Descargando HD… {v0}/{v1}', 'Download HD… {v0}/{v1}'],
  telechargementDesImages: ['Téléchargement des images… {v0}/{v1}', 'Downloading images… {v0}/{v1}', 'Bilder werden heruntergeladen… {v0}/{v1}', 'Descargando imágenes… {v0}/{v1}', 'Download delle immagini… {v0}/{v1}'],
  beta: ['BÊTA', 'BETA', 'BETA', 'BETA', 'BETA'],
  consulterLAccueilEt: ['Consulter l\'accueil et ta galerie sans connexion (mode avion). Lecture seule.', 'Browse the home page and your gallery without a connection (airplane mode). Read-only.', 'Startseite und Galerie ohne Verbindung ansehen (Flugmodus). Nur Lesezugriff.', 'Consulta el inicio y tu galería sin conexión (modo avión). Solo lectura.', 'Consulta la home e la tua galleria senza connessione (modalità aereo). Sola lettura.'],
  active: ['Activé', 'On', 'An', 'Activado', 'Attivo'],
  desactive: ['Désactivé', 'Off', 'Aus', 'Desactivado', 'Disattivato'],
  pasEncorePrepareCa: ['Pas encore préparé : ça se fait tout seul quelques secondes après ton arrivée sur le site, avec du réseau.', 'Not prepared yet: it happens on its own a few seconds after you arrive on the site, with a network connection.', 'Noch nicht vorbereitet: Das geschieht von selbst wenige Sekunden nach deiner Ankunft auf der Seite, mit Netzverbindung.', 'Aún no preparado: se hace solo unos segundos después de entrar en el sitio, con red.', 'Non ancora preparato: avviene da solo pochi secondi dopo il tuo arrivo sul sito, con la rete.'],
  mettreAJour: ['Mettre à jour', 'Update', 'Aktualisieren', 'Actualizar', 'Aggiorna'],
  telechargerMaCollection: ['Télécharger ma collection', 'Download my collection', 'Meine Sammlung herunterladen', 'Descargar mi colección', 'Scarica la mia collezione'],
  mettreAJourLa: ['Mettre à jour la HD', 'Update the HD', 'HD aktualisieren', 'Actualizar el HD', 'Aggiorna l’HD'],
  ajouterLaHdViewer: ['Ajouter la HD (viewer 3D)', 'Add the HD (3D viewer)', 'HD hinzufügen (3D-Viewer)', 'Añadir el HD (visor 3D)', 'Aggiungi l’HD (visualizzatore 3D)'],
  verification: ['Vérification…', 'Checking…', 'Wird überprüft…', 'Comprobando…', 'Verifica…'],
  verifierLeTelechargement: ['Vérifier le téléchargement', 'Check the download', 'Download überprüfen', 'Comprobar la descarga', 'Verifica il download'],
  accueil: ['Accueil', 'Home', 'Startseite', 'Inicio', 'Home'],
  espaceUtilise: ['Espace utilisé : {v0}', 'Space used: {v0}', 'Belegter Speicher: {v0}', 'Espacio usado: {v0}', 'Spazio usato: {v0}'],
  lesImagesPeuventRepresenter: ['Les images peuvent représenter plusieurs centaines de Mo : de préférence en Wi-Fi.', 'Images can take up several hundred MB: preferably on Wi-Fi.', 'Bilder können mehrere hundert MB belegen: am besten im WLAN.', 'Las imágenes pueden ocupar varios cientos de MB: mejor con Wi-Fi.', 'Le immagini possono occupare diverse centinaia di MB: meglio in Wi-Fi.'],
})
type TFn = ReturnType<typeof useT>

// Mode hors ligne dans les paramètres. Sur le web/PWA le service worker est toujours
// actif : on n'affiche que l'état de la préparation et son bouton. Dans l'app
// native, un interrupteur (bêta) l'active -- voir lib/offlineMode.ts pour le
// pourquoi du opt-in.
// hideInAppUI : sur /profil (desktop, navigateur) on le montre ; dans l'interface
// app (native + PWA installée), les réglages sont dans /parametres, lié par la
// barre du bas -- on évite le doublon.
export default function OfflineSettings({ hideInAppUI = false }: { hideInAppUI?: boolean }) {
  const T = useT()
  const isNative = useIsNative()
  const appUI = useIsAppUI()
  const { user } = useAuth()
  const [nativeOn, setNativeOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [state, setState] = useState<PrepState | null>(null)
  const [progress, setProgress] = useState<PrepProgress | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [lightRun, setLightRun] = useState(false)
  const [report, setReport] = useState<VerifyReport | null>(null)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    setNativeOn(isNativeOfflineEnabled())
    const refresh = () => setState(readPrepState())
    refresh()
    window.addEventListener(PREP_EVENT, refresh)
    return () => window.removeEventListener(PREP_EVENT, refresh)
  }, [])

  const supported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator
  if (!supported || !user || (hideInAppUI && appUI)) return null
  // Natif : tant que l'interrupteur n'est pas activé, il n'y a que lui à montrer.
  const active = !isNative || nativeOn

  const toggleNative = async () => {
    setBusy(true); setMsg('')
    try {
      if (nativeOn) {
        await disableNativeOffline()
        clearPrepState()
        setNativeOn(false)
        setMsg(T('modeHorsLigneDesactive'))
      } else {
        await enableNativeOffline()
        setNativeOn(true)
        setMsg(T('activeRedemarreLApp'))
      }
    } catch {
      setMsg(T('impossibleDeModifierLe'))
    } finally {
      setBusy(false)
    }
  }

  const prepare = async () => {
    setPreparing(true); setMsg('')
    try {
      await prepareOffline(user.id, { images: true, onProgress: setProgress })
    } catch {
      setMsg(T('laPreparationAEchoue'))
    } finally {
      setPreparing(false); setProgress(null); setState(readPrepState())
    }
  }

  const fmtSize = (b: number) => b >= 1073741824 ? (b / 1073741824).toFixed(1).replace('.', ',') + ' Go' : Math.round(b / 1048576) + ' Mo'

  // HD : étape à part (plusieurs Go) -- on annonce la taille mesurée et l'espace
  // libre AVANT de télécharger, et on refuse s'il n'y a pas la place.
  const prepareHdFlow = async (light: boolean) => {
    setPreparing(true); setMsg(''); setLightRun(light)
    try {
      const plan = await planHd(user.id, light)
      if (plan.missing === 0) { setMsg(T(light ? 'toutEstLa' : 'touteLaHdEst')); return }
      if (plan.bytes !== null && plan.free !== null && plan.bytes * 1.1 > plan.free) {
        setMsg(T('pasAssezDEspace', { v0: fmtSize(plan.bytes), v1: fmtSize(plan.free) }))
        return
      }
      const size = plan.bytes !== null ? T('aboutSize', { s: fmtSize(plan.bytes) }) : T('severalHundred')
      if (!(await askConfirm(T(light ? 'confirmLeger' : 'confirmHd', { n: plan.missing, size }), { confirmLabel: T('telecharger') }))) return
      await prepareHd(user.id, { light, onProgress: setProgress })
    } catch {
      setMsg(T('leTelechargementHdA'))
    } finally {
      setPreparing(false); setProgress(null); setState(readPrepState())
    }
  }

  const verify = async () => {
    setChecking(true); setMsg('')
    try { setReport(await verifyOffline(user.id)) } catch { setMsg(T('verificationImpossibleSurCet')) } finally { setChecking(false) }
  }

  const when = state ? new Date(state.at).toLocaleString(currentLocale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : null
  const label = progress
    ? progress.phase === 'pages'
      ? T('preparationDesPages', { v0: progress.done, v1: progress.total })
      : progress.phase === 'hd'
        ? T(lightRun ? 'telechargementGrand' : 'telechargementHd', { v0: progress.done, v1: progress.total })
        : T('telechargementDesImages', { v0: progress.done, v1: progress.total })
    : null

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 16, margin: '16px 0', background: 'var(--bg2)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 15 }}>
            📡 Mode hors ligne {isNative && <span style={{ fontSize: 11, fontWeight: 800, color: '#e67e22' }}>{T('beta')}</span>}
          </div>
          <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 4 }}>
            {T('consulterLAccueilEt')}
          </div>
        </div>
        {isNative && (
          <button type="button" onClick={toggleNative} disabled={busy} aria-pressed={nativeOn}
            style={{
              flexShrink: 0, minWidth: 84, padding: '8px 14px', borderRadius: 999, border: 'none', cursor: busy ? 'default' : 'pointer',
              fontWeight: 800, fontSize: 13, color: '#fff', background: nativeOn ? '#27ae60' : '#7f8c8d', opacity: busy ? 0.6 : 1,
            }}>
            {nativeOn ? T('active') : T('desactive')}
          </button>
        )}
      </div>

      {active && (
        <div style={{ marginTop: 12, fontSize: 13, color: 'var(--text2)' }}>
          {label ? (
            <div style={{ fontWeight: 700 }}>{label}</div>
          ) : state ? (
            <div>
              ✓ {T('pagesReady', { when })}{' '}
              {state.imagesTotal > 0
                ? <>{T('imagesLbl')} {state.images}/{state.imagesTotal}{state.imagesDone ? ' ✓' : ' ' + T('incomplete')}.</>
                : <>{T('imagesNotYet')}</>}
            </div>
          ) : (
            <div>{T('pasEncorePrepareCa')}</div>
          )}
          <button type="button" onClick={prepare} disabled={preparing}
            style={{
              marginTop: 10, padding: '8px 14px', borderRadius: 8, border: '1px solid var(--border)',
              background: 'var(--bg3)', color: 'var(--text)', fontWeight: 700, fontSize: 13,
              cursor: preparing ? 'default' : 'pointer', opacity: preparing ? 0.6 : 1,
            }}>
            {preparing ? T('inProgress') : state?.imagesDone ? T('mettreAJour') : T('telechargerMaCollection')}
          </button>
          {state?.imagesDone && (
            <>
              <div style={{ marginTop: 12 }}>
                {state.fullTotal ? <>{T('grandLeger')} {state.full ?? 0}/{state.fullTotal}{state.fullDone ? ' ✓' : ' ' + T('incomplete')}.</> : <>{T('grandLeger')} {T('notDownloaded')}</>}
              </div>
              <button type="button" onClick={() => prepareHdFlow(true)} disabled={preparing}
                style={{
                  marginTop: 8, padding: '8px 14px', borderRadius: 8, border: '1px solid var(--border)',
                  background: 'var(--bg3)', color: 'var(--text)', fontWeight: 700, fontSize: 13,
                  cursor: preparing ? 'default' : 'pointer', opacity: preparing ? 0.6 : 1,
                }}>
                {preparing ? T('inProgress') : state.fullDone ? T('mettreAJourLeger') : T('ajouterLeger')}
              </button>
              <div style={{ marginTop: 12 }}>
                {state.hdTotal ? <>{T('hd3d')} {state.hd ?? 0}/{state.hdTotal}{state.hdDone ? ' ✓' : ' ' + T('incomplete')}.</> : <>{T('hd3d')} {T('notDownloaded')}</>}
              </div>
              <button type="button" onClick={() => prepareHdFlow(false)} disabled={preparing}
                style={{
                  marginTop: 8, padding: '8px 14px', borderRadius: 8, border: '1px solid var(--border)',
                  background: 'var(--bg3)', color: 'var(--text)', fontWeight: 700, fontSize: 13,
                  cursor: preparing ? 'default' : 'pointer', opacity: preparing ? 0.6 : 1,
                }}>
                {preparing ? T('inProgress') : state.hdDone ? T('mettreAJourLa') : T('ajouterLaHdViewer')}
              </button>
            </>
          )}
          <button type="button" onClick={verify} disabled={checking || preparing}
            style={{ marginTop: 8, marginLeft: 8, padding: '8px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg3)', color: 'var(--text)', fontWeight: 700, fontSize: 13, cursor: 'pointer', opacity: checking ? 0.6 : 1 }}>
            {checking ? T('verification') : T('verifierLeTelechargement')}
          </button>
          {report && (
            <div style={{ marginTop: 10, lineHeight: 1.7 }}>
              {([
                [T('accueil'), report.home],
                [T('galerie'), report.gallery],
                [T('collData', { n: report.dataEntries }), report.collectionData],
                [T('viewer3d', { n: report.scripts }), report.viewer],
                [T('imagesLbl') + ' ' + report.images.cached + '/' + report.images.total, report.images.cached === report.images.total],
                // les deux formats « en grand » sont au choix : on ne signale que celui qui a été demandé
                ...(state?.fullTotal ? [[T('grandLeger') + ' ' + report.full.cached + '/' + report.full.total, report.full.cached === report.full.total] as [string, boolean]] : []),
                ...(state?.hdTotal || !state?.fullTotal ? [['HD : ' + report.hd.cached + '/' + report.hd.total, report.hd.cached === report.hd.total] as [string, boolean]] : []),
              ] as [string, boolean][]).map(([name, ok]) => (
                <div key={name} style={{ color: ok ? '#27ae60' : '#e74c3c', fontWeight: 700 }}>{ok ? '✓' : '✗'} {name}</div>
              ))}
              {report.usage !== null && <div>{T('espaceUtilise', { v0: fmtSize(report.usage) })}</div>}
            </div>
          )}
          <div style={{ fontSize: 11, marginTop: 6 }}>{T('lesImagesPeuventRepresenter')}</div>
        </div>
      )}
      {msg && <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 10 }}>{msg}</div>}
    </div>
  )
}
