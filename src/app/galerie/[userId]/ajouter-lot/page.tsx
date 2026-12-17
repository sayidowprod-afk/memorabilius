'use client'
// Ajout en lot : plusieurs cartes d'un coup, avec recto ET verso pour chacune.
// Une seule liste de cartes (`entries`) reçoit toutes les sources : photos choisies, rafale caméra, page de classeur.
// Les photos sont réduites, envoyées, puis (au choix) identifiées par l'IA existante (/api/scan-card, 1 scan par carte).
// Une carte non identifiée est enregistrée « À compléter » : rien n'est perdu. On peut arrêter, reprendre, et réessayer les échecs.
import { use, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { checkUser } from '@/lib/currentUser'
import { routeIsAnotherGallery, resolveRouteUserId, useRouteUserId } from '@/lib/routeUserId'
import { galleryMemClear } from '@/lib/galleryMem'
import { toast } from '@/lib/toast'
import { useIsAppUI } from '@/lib/useIsNative'
import { NAV_TOTAL_HEIGHT_CSS } from '@/lib/nativeLayout'
import { cropQuad, type Quad } from '@/lib/perspectiveCrop'
import { detectCornersYOLO, waitForYOLO } from '@/lib/cornerDetectorYolo'
import CornerEditor from '@/components/CornerEditor'
import BurstCamera from '@/components/BurstCamera'
import LotReview from '@/components/LotReview'
import { TCG_GAMES, getTcgGame } from '@/lib/tcgGames'
import CollectionTagSelect from '@/components/CollectionTagSelect'
import { detectBinderCards } from '@/lib/binderDetect'
import { draftPut, draftDelete, draftPutMeta, draftLoad, draftClear, type DraftEntry } from '@/lib/lotDraft'
import { makeUseT } from '@/lib/i18nFeature'
import { parsePrice } from '@/lib/marketplace'

const useT = makeUseT({
  weakNote: [' · emplacements estimés : {n} (contour jaune), ignorés tant que tu ne les coches pas', ' · estimated slots: {n} (yellow outline), skipped until you tick them', ' · geschätzte Plätze: {n} (gelbe Umrandung), übersprungen, bis du sie ankreuzt', ' · huecos estimados: {n} (contorno amarillo), omitidos hasta que los marques', ' · posizioni stimate: {n} (contorno giallo), ignorate finché non le spunti'],
  running: ['Ajout en cours… {a} / {b}', 'Upload in progress… {a} / {b}', 'Hinzufügen läuft… {a} / {b}', 'Añadiendo… {a} / {b}', 'Aggiunta in corso… {a} / {b}'],
  retryErr: ['Réessayer les échecs : {n}', 'Retry the failures: {n}', 'Fehlgeschlagene wiederholen: {n}', 'Reintentar los fallos: {n}', 'Riprova i falliti: {n}'],
  retryAnd: ['Réessayer les échecs : {n} et continuer (restantes : {p})', 'Retry the failures: {n} and continue (remaining: {p})', 'Fehlgeschlagene wiederholen: {n} und fortfahren (übrig: {p})', 'Reintentar los fallos: {n} y continuar (restantes: {p})', 'Riprova i falliti: {n} e continua (rimaste: {p})'],
  resume: ['Reprendre (restantes : {n})', 'Resume (remaining: {n})', 'Fortsetzen (übrig: {n})', 'Reanudar (restantes: {n})', 'Riprendi (rimaste: {n})'],
  maxCards: ['Maximum {max} cartes par ajout — non ajoutées : {n}.', 'Maximum {max} cards per batch — not added: {n}.', 'Höchstens {max} Karten pro Vorgang – nicht hinzugefügt: {n}.', 'Máximo {max} cartas por tanda — no añadidas: {n}.', 'Massimo {max} carte per aggiunta — non aggiunte: {n}.'],
  foundN: ['Cartes trouvées : {n}', 'Cards found: {n}', 'Gefundene Karten: {n}', 'Cartas encontradas: {n}', 'Carte trovate: {n}'],
  layoutN: ['disposition {c} × {r}', 'layout {c} × {r}', 'Layout {c} × {r}', 'disposición {c} × {r}', 'disposizione {c} × {r}'],
  guessedHint: [' (devinée, change-la dans le menu si besoin)', ' (guessed, change it in the menu if needed)', ' (erraten, ändere es bei Bedarf im Menü)', ' (adivinada, cámbiala en el menú si hace falta)', ' (indovinata, cambiala dal menu se serve)'],
  layoutUnknown: [' · disposition non reconnue', ' · layout not recognised', ' · Layout nicht erkannt', ' · disposición no reconocida', ' · disposizione non riconosciuta'],
  backUnmatched: ['Verso non apparié : cartes repérées {n} sur {total}. Vérifie que la photo montre bien la page retournée en entier.', 'Back not matched: cards detected {n} of {total}. Make sure the photo shows the whole page turned over.', 'Rückseite nicht zugeordnet: erkannte Karten {n} von {total}. Prüfe, dass das Foto die ganze umgedrehte Seite zeigt.', 'Reverso sin emparejar: cartas detectadas {n} de {total}. Comprueba que la foto muestre toda la página dada la vuelta.', 'Retro non abbinato: carte rilevate {n} su {total}. Verifica che la foto mostri l’intera pagina rigirata.'],
  draftDone: ['Déjà ajoutées : {done} sur {total}. ', 'Already added: {done} of {total}. ', 'Bereits hinzugefügt: {done} von {total}. ', 'Ya añadidas: {done} de {total}. ', 'Già aggiunte: {done} su {total}. '],
  draftLeft: ['Pas encore ajoutées : {n} (photos gardées sur cet appareil).', 'Not added yet: {n} (photos kept on this device).', 'Noch nicht hinzugefügt: {n} (Fotos auf diesem Gerät gespeichert).', 'Aún sin añadir: {n} (fotos guardadas en este dispositivo).', 'Non ancora aggiunte: {n} (foto conservate su questo dispositivo).'],
  entriesN: ['Cartes : {n} (max {max})', 'Cards: {n} (max {max})', 'Karten: {n} (max. {max})', 'Cartas: {n} (máx. {max})', 'Carte: {n} (max {max})'],
  skippedN: ['ignorées : {n}', 'skipped: {n}', 'übersprungen: {n}', 'omitidas: {n}', 'ignorate: {n}'],
  addedN: ['Cartes ajoutées : {n}', 'Cards added: {n}', 'Hinzugefügte Karten: {n}', 'Cartas añadidas: {n}', 'Carte aggiunte: {n}'],
  ofWhichTodo: ['dont {n} à compléter', 'of which {n} to complete', 'davon {n} zu ergänzen', 'de las cuales {n} por completar', 'di cui {n} da completare'],
  addedShort: ['Ajoutées : {n}', 'Added: {n}', 'Hinzugefügt: {n}', 'Añadidas: {n}', 'Aggiunte: {n}'],
  failedN: ['en échec : {n}', 'failed: {n}', 'fehlgeschlagen: {n}', 'con error: {n}', 'non riuscite: {n}'],
  remainingN: ['restantes : {n}', 'remaining: {n}', 'übrig: {n}', 'restantes: {n}', 'rimaste: {n}'],
  addOneBtn: ['Ajouter {n} carte', 'Add {n} card', '{n} Karte hinzufügen', 'Añadir {n} carta', 'Aggiungi {n} carta'],
  addManyBtn: ['Ajouter {n} cartes', 'Add {n} cards', '{n} Karten hinzufügen', 'Añadir {n} cartas', 'Aggiungi {n} carte'],
  modeAlt: ['Recto, verso, recto, verso…', 'Front, back, front, back…', 'Vorderseite, Rückseite, Vorderseite, Rückseite…', 'Anverso, reverso, anverso, reverso…', 'Fronte, retro, fronte, retro…'],
  modeSingle: ['Recto seulement', 'Front only', 'Nur Vorderseite', 'Solo anverso', 'Solo fronte'],
  recto: ['Recto', 'Front', 'Vorderseite', 'Anverso', 'Fronte'],
  verso: ['Verso', 'Back', 'Rückseite', 'Reverso', 'Retro'],
  corners: ['coins', 'corners', 'Ecken', 'esquinas', 'angoli'],
  collectionLbl: ['Collection :', 'Collection:', 'Sammlung:', 'Colección:', 'Collezione:'],
  photoIllisibleImpossibleD: ['Photo illisible : impossible d’ouvrir le réglage des coins.', 'Unreadable photo: cannot open the corner settings.', 'Foto unlesbar: Die Eckeneinstellung kann nicht geöffnet werden.', 'Foto ilegible: no se pueden abrir los ajustes de esquinas.', 'Foto illeggibile: impossibile aprire la regolazione degli angoli.'],
  versoNonApparieToutes: [' · verso non apparié (toutes les cartes n’ont pas été repérées des deux côtés)', ' · back not matched (not all cards were detected on both sides)', ' · Rückseite nicht zugeordnet (nicht alle Karten wurden auf beiden Seiten erkannt)', ' · reverso sin emparejar (no se detectaron todas las cartas por ambos lados)', ' · retro non abbinato (non tutte le carte sono state rilevate su entrambi i lati)'],
  versosAssocies: [' · versos associés.', ' · backs matched.', ' · Rückseiten zugeordnet.', ' · reversos emparejados.', ' · retri abbinati.'],
  tuPeuxMaintenantAjouter: ['. Tu peux maintenant ajouter le verso de la page, ou lancer l’ajout.', '. You can now add the back of the page, or start the upload.', '. Du kannst jetzt die Rückseite der Seite hinzufügen oder den Upload starten.', '. Ahora puedes añadir el reverso de la página o iniciar la subida.', '. Ora puoi aggiungere il retro della pagina o avviare il caricamento.'],
  chargementDuDetecteur: ['Chargement du détecteur…', 'Loading the detector…', 'Detektor wird geladen…', 'Cargando el detector…', 'Caricamento del rilevatore…'],
  leModeleDeDetection: ['le modèle de détection ne s’est pas chargé, réessaie.', 'the detection model did not load, try again.', 'das Erkennungsmodell wurde nicht geladen, versuche es erneut.', 'el modelo de detección no se cargó, inténtalo de nuevo.', 'il modello di rilevamento non si è caricato, riprova.'],
  echec: ['Échec : ', 'Failed: ', 'Fehlgeschlagen: ', 'Fallo: ', 'Errore: '],
  erreur: ['erreur', 'error', 'Fehler', 'error', 'errore'],
  aucuneCarteTrouveeSur: ['aucune carte trouvée sur la photo.', 'no card found in the photo.', 'keine Karte auf dem Foto gefunden.', 'no se encontró ninguna carta en la foto.', 'nessuna carta trovata nella foto.'],
  decoupageDesCartes: ['Découpage des cartes…', 'Cutting out the cards…', 'Karten werden ausgeschnitten…', 'Recortando las cartas…', 'Ritaglio delle carte…'],
  laDispositionDeLa: ['la disposition de la page n’a pas été reconnue : choisis-la dans le menu puis refais la page.', 'the page layout was not recognised: choose it in the menu and redo the page.', 'das Seitenlayout wurde nicht erkannt: Wähle es im Menü und wiederhole die Seite.', 'no se reconoció la disposición de la página: elígela en el menú y repite la página.', 'il layout della pagina non è stato riconosciuto: sceglilo nel menu e ripeti la pagina.'],
  decoupageDesVersos: ['Découpage des versos…', 'Cutting out the backs…', 'Rückseiten werden ausgeschnitten…', 'Recortando los reversos…', 'Ritaglio dei retri…'],
  detecteurIndisponible: ['détecteur indisponible', 'detector unavailable', 'Detektor nicht verfügbar', 'detector no disponible', 'rilevatore non disponibile'],
  taSessionAExpire: ['Ta session a expiré : reconnecte-toi puis reviens ici (tes photos de cette page seront à rechoisir).', 'Your session has expired: sign in again and come back here (you will need to re-pick this page’s photos).', 'Deine Sitzung ist abgelaufen: Melde dich erneut an und komm hierher zurück (die Fotos dieser Seite musst du neu auswählen).', 'Tu sesión ha caducado: vuelve a iniciar sesión y regresa aquí (tendrás que volver a elegir las fotos de esta página).', 'La tua sessione è scaduta: accedi di nuovo e torna qui (dovrai riselezionare le foto di questa pagina).'],
  envoiDeLaPhoto: ['envoi de la photo : ', 'photo upload: ', 'Foto-Upload: ', 'subida de la foto: ', 'caricamento della foto: '],
  limiteDIdentificationsAtteinte: ['Limite d’identifications atteinte : les cartes suivantes sont enregistrées « À compléter ».', 'Identification limit reached: the following cards are saved as “To complete”.', 'Identifikationslimit erreicht: Die folgenden Karten werden als „Zu ergänzen“ gespeichert.', 'Límite de identificaciones alcanzado: las siguientes cartas se guardan como «Por completar».', 'Limite di identificazioni raggiunto: le carte seguenti vengono salvate come «Da completare».'],
  ajoutee: ['Ajoutée', 'Added', 'Hinzugefügt', 'Añadida', 'Aggiunta'],
  ajouteeACompleter: ['Ajoutée, à compléter', 'Added, to complete', 'Hinzugefügt, zu ergänzen', 'Añadida, por completar', 'Aggiunta, da completare'],
  echec2: ['Échec', 'Failed', 'Fehlgeschlagen', 'Error', 'Non riuscito'],
  enAttente: ['En attente', 'Waiting', 'Wartet', 'En espera', 'In attesa'],
  detectionDesCoins: ['Détection des coins…', 'Detecting corners…', 'Ecken werden erkannt…', 'Detectando esquinas…', 'Rilevamento degli angoli…'],
  envoiDesPhotos: ['Envoi des photos…', 'Uploading photos…', 'Fotos werden hochgeladen…', 'Enviando fotos…', 'Invio delle foto…'],
  ajouteeACompleter2: ['Ajoutée — à compléter', 'Added — to complete', 'Hinzugefügt – zu ergänzen', 'Añadida — por completar', 'Aggiunta — da completare'],
  unAjoutEstEn: ['Un ajout est en cours : quitter maintenant l’interrompt. Continuer ?', 'An upload is in progress: leaving now will interrupt it. Continue?', 'Ein Upload läuft: Wenn du jetzt gehst, wird er unterbrochen. Fortfahren?', 'Hay una subida en curso: salir ahora la interrumpe. ¿Continuar?', 'Un caricamento è in corso: uscire ora lo interrompe. Continuare?'],
  ajouterUneSeuleCarte: ['← Ajouter une seule carte', '← Add a single card', '← Nur eine Karte hinzufügen', '← Añadir una sola carta', '← Aggiungi una sola carta'],
  ajouterPlusieursCartes: ['Ajouter plusieurs cartes', 'Add several cards', 'Mehrere Karten hinzufügen', 'Añadir varias cartas', 'Aggiungi più carte'],
  ajouteTesCartes: ['Ajoute tes cartes', 'Add your cards', 'Füge deine Karten hinzu', 'Añade tus cartas', 'Aggiungi le tue carte'],
  parPhotosEnRafale: ['par photos, en rafale ou par page de classeur', 'by photos, in bursts or by binder page', 'per Foto, im Serienmodus oder pro Ordnerseite', 'por fotos, en ráfaga o por página de archivador', 'tramite foto, a raffica o per pagina di raccoglitore'],
  verifieLaListePuis: [', vérifie la liste, puis lance l’ajout. Les photos sont envoyées en haute qualité et les cartes identifiées automatiquement. Tu pourras corriger chaque carte ensuite.', ', check the list, then start the upload. Photos are sent in high quality and the cards are identified automatically. You can correct each card afterwards.', ', prüfe die Liste und starte dann den Upload. Die Fotos werden in hoher Qualität gesendet und die Karten automatisch erkannt. Du kannst jede Karte danach korrigieren.', ', revisa la lista y lanza la subida. Las fotos se envían en alta calidad y las cartas se identifican automáticamente. Podrás corregir cada carta después.', ', controlla l’elenco, poi avvia il caricamento. Le foto vengono inviate in alta qualità e le carte identificate automaticamente. Potrai correggere ogni carta in seguito.'],
  reprendreTonLot: ['Reprendre ton lot ?', 'Resume your batch?', 'Deinen Stapel fortsetzen?', '¿Retomar tu lote?', 'Riprendere il tuo lotto?'],
  n1AjouteDesCartes: ['1 · Ajoute des cartes', '1 · Add cards', '1 · Karten hinzufügen', '1 · Añade cartas', '1 · Aggiungi carte'],
  choisirDesPhotos: ['📷 Choisir des photos', '📷 Choose photos', '📷 Fotos auswählen', '📷 Elegir fotos', '📷 Scegli le foto'],
  laCameraResteOuverte: ['La caméra reste ouverte : tu prends recto, verso, recto, verso…', 'The camera stays open: you shoot front, back, front, back…', 'Die Kamera bleibt offen: Du fotografierst Vorderseite, Rückseite, Vorderseite, Rückseite…', 'La cámara sigue abierta: haces anverso, reverso, anverso, reverso…', 'La fotocamera resta aperta: scatti fronte, retro, fronte, retro…'],
  rangementDesPhotosChoisies: ['Rangement des photos choisies', 'How the chosen photos are arranged', 'Anordnung der gewählten Fotos', 'Orden de las fotos elegidas', 'Disposizione delle foto scelte'],
  tousLesRectosPuis: ['Tous les rectos, puis tous les versos', 'All fronts, then all backs', 'Erst alle Vorderseiten, dann alle Rückseiten', 'Todos los anversos, luego todos los reversos', 'Prima tutti i fronti, poi tutti i retri'],
  commentSontRangeesLes: ['Comment sont rangées les photos que tu vas choisir (la rafale s’organise toute seule).', 'How the photos you are about to choose are arranged (burst mode organises itself).', 'Wie die Fotos, die du auswählst, angeordnet sind (der Serienmodus ordnet sich selbst).', 'Cómo se ordenan las fotos que vas a elegir (la ráfaga se organiza sola).', 'Come sono disposte le foto che stai per scegliere (la raffica si organizza da sola).'],
  pageDeClasseurPhoto: ['📖 Page de classeur : photo du recto', '📖 Binder page: photo of the front', '📖 Ordnerseite: Foto der Vorderseite', '📖 Página de archivador: foto del anverso', '📖 Pagina di raccoglitore: foto del fronte'],
  versoDejaAjoute: ['Verso déjà ajouté', 'Back already added', 'Rückseite bereits hinzugefügt', 'Reverso ya añadido', 'Retro già aggiunto'],
  photoDeLaMeme: ['Photo de la même page retournée', 'Photo of the same page turned over', 'Foto derselben Seite, umgedreht', 'Foto de la misma página dada la vuelta', 'Foto della stessa pagina rigirata'],
  versoAjoute: ['Verso ajouté', 'Back added', 'Rückseite hinzugefügt', 'Reverso añadido', 'Retro aggiunto'],
  ajouterLeVersoDe: ['Ajouter le verso de la page', 'Add the back of the page', 'Rückseite der Seite hinzufügen', 'Añadir el reverso de la página', 'Aggiungi il retro della pagina'],
  dispositionDeLaPage: ['Disposition de la page', 'Page layout', 'Seitenlayout', 'Disposición de la página', 'Disposizione della pagina'],
  photographieUnePageDe: ['Photographie une page de classeur : les cartes sont repérées et découpées toutes seules, la disposition (3 × 3, 3 × 4…) est devinée. Le verso se photographie ensuite, page retournée.', 'Photograph a binder page: the cards are detected and cut out automatically, the layout (3 × 3, 3 × 4…) is guessed. The back is photographed afterwards, with the page turned over.', 'Fotografiere eine Ordnerseite: Die Karten werden automatisch erkannt und ausgeschnitten, das Layout (3 × 3, 3 × 4…) wird erraten. Die Rückseite fotografierst du danach, bei umgedrehter Seite.', 'Fotografía una página de archivador: las cartas se detectan y recortan solas, la disposición (3 × 3, 3 × 4…) se adivina. El reverso se fotografía después, con la página dada la vuelta.', 'Fotografa una pagina di raccoglitore: le carte vengono rilevate e ritagliate da sole, il layout (3 × 3, 3 × 4…) viene indovinato. Il retro si fotografa dopo, con la pagina rigirata.'],
  voirLesCartesReperees: ['Voir les cartes repérées sur la photo', 'See the cards detected in the photo', 'Auf dem Foto erkannte Karten ansehen', 'Ver las cartas detectadas en la foto', 'Vedi le carte rilevate nella foto'],
  detectionVerso: ['Détection verso', 'Back detection', 'Rückseiten-Erkennung', 'Detección del reverso', 'Rilevamento del retro'],
  detectionRecto: ['Détection recto', 'Front detection', 'Vorderseiten-Erkennung', 'Detección del anverso', 'Rilevamento del fronte'],
  pourToutesLesCartes: ['Pour toutes les cartes de ce lot', 'For all cards in this batch', 'Für alle Karten dieses Stapels', 'Para todas las cartas de este lote', 'Per tutte le carte di questo lotto'],
  typeDeCartes: ['Type de cartes', 'Card type', 'Kartentyp', 'Tipo de cartas', 'Tipo di carte'],
  aVendreEchangerTu: ['À vendre / échanger (tu pourras mettre un prix carte par carte ensuite)', 'For sale / trade (you can set a price card by card afterwards)', 'Zu verkaufen / tauschen (den Preis kannst du danach Karte für Karte festlegen)', 'En venta / intercambio (podrás poner un precio carta por carta después)', 'In vendita / scambio (potrai impostare un prezzo carta per carta in seguito)'],
  n2VerifieLaListe: ['2 · Vérifie la liste', '2 · Check the list', '2 · Liste prüfen', '2 · Revisa la lista', '2 · Controlla l’elenco'],
  recadrerAutomatiquementLesPhotos: ['Recadrer automatiquement les photos de cartes seules (détection des coins)', 'Auto-crop single-card photos (corner detection)', 'Einzelkarten-Fotos automatisch zuschneiden (Eckenerkennung)', 'Recortar automáticamente las fotos de cartas sueltas (detección de esquinas)', 'Ritaglia automaticamente le foto di carte singole (rilevamento degli angoli)'],
  identifierLesCartesAvec: ['Identifier les cartes avec l’IA (1 identification par carte)', 'Identify the cards with AI (1 identification per card)', 'Karten mit KI erkennen (1 Erkennung pro Karte)', 'Identificar las cartas con IA (1 identificación por carta)', 'Identifica le carte con l’IA (1 identificazione per carta)'],
  carteRecto: ['Carte {v0}, recto', 'Card {v0}, front', 'Karte {v0}, Vorderseite', 'Carta {v0}, anverso', 'Carta {v0}, fronte'],
  carteVerso: ['Carte {v0}, verso', 'Card {v0}, back', 'Karte {v0}, Rückseite', 'Carta {v0}, reverso', 'Carta {v0}, retro'],
  pasDeVerso: ['Pas de verso', 'No back', 'Keine Rückseite', 'Sin reverso', 'Nessun retro'],
  carte: ['Carte {v0}', 'Card {v0}', 'Karte {v0}', 'Carta {v0}', 'Carta {v0}'],
  ignoree: ['Ignorée', 'Skipped', 'Übersprungen', 'Omitida', 'Ignorata'],
  echec3: ['Échec : {v0}', 'Failed: {v0}', 'Fehlgeschlagen: {v0}', 'Fallo: {v0}', 'Errore: {v0}'],
  reessayerCetteCarte: ['↻ Réessayer cette carte', '↻ Retry this card', '↻ Diese Karte erneut versuchen', '↻ Reintentar esta carta', '↻ Riprova questa carta'],
  collectionDeLaCarte: ['Collection de la carte {v0}', 'Collection of card {v0}', 'Sammlung der Karte {v0}', 'Colección de la carta {v0}', 'Collezione della carta {v0}'],
  leLot: ['« {v0} » (le lot)', '“{v0}” (the batch)', '„{v0}“ (der Stapel)', '«{v0}» (el lote)', '«{v0}» (il lotto)'],
  aucuneLeLot: ['aucune (le lot)', 'none (the batch)', 'keine (der Stapel)', 'ninguna (el lote)', 'nessuna (il lotto)'],
  aucuneCollection: ['Aucune collection', 'No collection', 'Keine Sammlung', 'Sin colección', 'Nessuna collezione'],
  recadrageAVerifier: ['Recadrage à vérifier', 'Crop to check', 'Zuschnitt prüfen', 'Recorte por revisar', 'Ritaglio da verificare'],
  reglerLesCoins: ['Régler les coins', 'Adjust the corners', 'Ecken anpassen', 'Ajustar las esquinas', 'Regola gli angoli'],
  emplacementEstimePochetteVide: ['Emplacement estimé (pochette vide ?) : ajouter quand même', 'Estimated slot (empty sleeve?): add anyway', 'Geschätzter Platz (leere Hülle?): trotzdem hinzufügen', 'Hueco estimado (¿funda vacía?): añadir de todos modos', 'Posizione stimata (bustina vuota?): aggiungi comunque'],
  inverserRectoEtVerso: ['Inverser recto et verso', 'Swap front and back', 'Vorder- und Rückseite tauschen', 'Intercambiar anverso y reverso', 'Inverti fronte e retro'],
  retirerCetteCarte: ['Retirer cette carte', 'Remove this card', 'Diese Karte entfernen', 'Quitar esta carta', 'Rimuovi questa carta'],
  carte2: ['Carte {v0} · {v1}', 'Card {v0} · {v1}', 'Karte {v0} · {v1}', 'Carta {v0} · {v1}', 'Carta {v0} · {v1}'],
  verifierLesCartes: ['Vérifier les cartes', 'Check the cards', 'Karten prüfen', 'Revisar las cartas', 'Controlla le carte'],
  voirMaGalerieEt: ['Voir ma galerie et compléter', 'View my gallery and complete', 'Meine Galerie ansehen und ergänzen', 'Ver mi galería y completar', 'Vedi la mia galleria e completa'],
  voirMaGalerie: ['Voir ma galerie', 'View my gallery', 'Meine Galerie ansehen', 'Ver mi galería', 'Vedi la mia galleria'],
  ajouterDAutresCartes: ['Ajouter d’autres cartes', 'Add more cards', 'Weitere Karten hinzufügen', 'Añadir más cartas', 'Aggiungi altre carte'],
  avancementDeLAjout: ['Avancement de l’ajout', 'Upload progress', 'Fortschritt des Uploads', 'Progreso de la subida', 'Avanzamento del caricamento'],
  arreter: ['Arrêter', 'Stop', 'Stopp', 'Detener', 'Ferma'],
  hintTitle: ['Comment corriger tes cartes', 'How to fix your cards', 'So korrigierst du deine Karten', 'Cómo corregir tus cartas', 'Come correggere le tue carte'],
  hintBubble: ['Touche le bouton collection (en bas à droite de chaque carte) pour choisir sa collection, la mettre en vente / échange et fixer son prix.', 'Tap the collection button (bottom right of each card) to choose its collection, list it for sale / trade and set its price.', 'Tippe auf den Sammlungs-Button (unten rechts auf jeder Karte), um Sammlung, Verkauf / Tausch und Preis festzulegen.', 'Toca el botón de colección (abajo a la derecha de cada carta) para elegir su colección, ponerla en venta / intercambio y fijar su precio.', 'Tocca il pulsante collezione (in basso a destra di ogni carta) per scegliere la collezione, metterla in vendita / scambio e fissare il prezzo.'],
  hintRow: ['Une fois les cartes lues par l’IA, touche le crayon ✎ (sous la croix) pour vérifier et corriger leurs infos avant l’ajout. ⇄ inverse le recto et le verso.', 'Once the AI has read the cards, tap the pencil ✎ (under the cross) to check and fix their info before adding. ⇄ swaps front and back.', 'Sobald die KI die Karten gelesen hat, tippe auf den Stift ✎ (unter dem Kreuz), um die Infos vor dem Hinzufügen zu prüfen und zu korrigieren. ⇄ tauscht Vorder- und Rückseite.', 'Cuando la IA haya leído las cartas, toca el lápiz ✎ (bajo la cruz) para revisar y corregir su info antes de añadir. ⇄ intercambia anverso y reverso.', 'Quando l’IA ha letto le carte, tocca la matita ✎ (sotto la croce) per controllare e correggere le info prima di aggiungere. ⇄ inverte fronte e retro.'],
  sheetTitle: ['Collection, vente, prix', 'Collection, sale, price', 'Sammlung, Verkauf, Preis', 'Colección, venta, precio', 'Collezione, vendita, prezzo'],
  sheetColl: ['Collection', 'Collection', 'Sammlung', 'Colección', 'Collezione'],
  sheetSale: ['Vente / échange', 'Sale / trade', 'Verkauf / Tausch', 'Venta / intercambio', 'Vendita / scambio'],
  collOnly: ['Collection seule', 'Collection only', 'Nur Sammlung', 'Solo colección', 'Solo collezione'],
  saleTrade: ['À vendre / échanger', 'For sale / trade', 'Zu verkaufen / tauschen', 'En venta / intercambio', 'In vendita / scambio'],
  priceOpt: ['Prix (optionnel)', 'Price (optional)', 'Preis (optional)', 'Precio (opcional)', 'Prezzo (opzionale)'],
  samePrice: ['Même prix pour toutes (optionnel)', 'Same price for all (optional)', 'Gleicher Preis für alle (optional)', 'Mismo precio para todas (opcional)', 'Stesso prezzo per tutte (opzionale)'],
  backToLot: ['Revenir au réglage du lot', 'Back to the batch setting', 'Zurück zur Einstellung des Stapels', 'Volver al ajuste del lote', 'Torna all’impostazione del lotto'],
  applyBtn: ['Appliquer', 'Apply', 'Übernehmen', 'Aplicar', 'Applica'],
  checkEdit: ['Vérifier / modifier', 'Check / edit', 'Prüfen / ändern', 'Revisar / editar', 'Controlla / modifica'],
  saleShort: ['Vente', 'Sale', 'Verkauf', 'Venta', 'Vendita'],
  readyLbl: ['Prête · vérifie les infos', 'Ready · check the info', 'Bereit · Infos prüfen', 'Lista · revisa la info', 'Pronta · controlla le info'],
  savingLbl: ['Enregistrement…', 'Saving…', 'Speichern…', 'Guardando…', 'Salvataggio…'],
  analyzeBtn: ['Analyser {n} cartes avec l’IA', 'Analyse {n} cards with AI', '{n} Karten mit KI analysieren', 'Analizar {n} cartas con IA', 'Analizza {n} carte con l’IA'],
  reviewFirst: ['Vérifier les infos avant d’ajouter', 'Check the info before adding', 'Infos vor dem Hinzufügen prüfen', 'Revisar la info antes de añadir', 'Controlla le info prima di aggiungere'],
  editTitle: ['Vérifier et modifier', 'Check and edit', 'Prüfen und ändern', 'Revisar y editar', 'Controlla e modifica'],
  fPlayer: ['Joueur', 'Player', 'Spieler', 'Jugador', 'Giocatore'],
  fTeam: ['Équipe', 'Team', 'Team', 'Equipo', 'Squadra'],
  fYear: ['Année', 'Year', 'Jahr', 'Año', 'Anno'],
  fBrand: ['Marque', 'Brand', 'Marke', 'Marca', 'Marca'],
  fColl: ['Collection', 'Set', 'Kollektion', 'Colección', 'Collezione'],
  fVari: ['Variation / Insert', 'Variant / Insert', 'Variante / Insert', 'Variación / Insert', 'Variazione / Insert'],
  fNum: ['N° de carte', 'Card no.', 'Kartennr.', 'N.º de carta', 'N. carta'],
  fPrint: ['Numérotation (ex. 12/99)', 'Numbering (e.g. 12/99)', 'Nummerierung (z. B. 12/99)', 'Numeración (p. ej. 12/99)', 'Numerazione (es. 12/99)'],
  swapShort: ['Inverser', 'Swap', 'Tauschen', 'Invertir', 'Inverti'],
  removeShort: ['Retirer', 'Remove', 'Entfernen', 'Quitar', 'Rimuovi'],
  toComplete: ['À compléter', 'To complete', 'Zu ergänzen', 'Por completar', 'Da completare'],
  aucuneCarteAAjouter: ['Aucune carte à ajouter', 'No cards to add', 'Keine Karten zum Hinzufügen', 'Ninguna carta para añadir', 'Nessuna carta da aggiungere'],
})
type TFn = ReturnType<typeof useT>

type Photo = { file: File; url: string }
type SrcRef = { full: HTMLCanvasElement; quad: Quad }
type CropRes = { file: File; ok: boolean; quad?: Quad }
// cropped : la photo est déjà une carte découpée (page de classeur) ; src : la grande photo d'origine, pour réajuster les coins
// weak : emplacement simplement estimé (peut-être une pochette vide) ; skip : ignorée à l'ajout ; session/slot : d'où vient la carte dans la page de classeur
// rawRecto/rawVerso : photos d'origine gardées après le recadrage automatique (pour réajuster les coins) ; quadRecto/quadVerso : coins trouvés
// check : le recadrage automatique a échoué sur cette face (« à vérifier ») ; det : détection des coins faite dès l'ajout à la liste
type Entry = { id: number; recto: Photo; verso: Photo | null; cropped?: boolean; src?: { recto?: SrcRef; verso?: SrcRef }; weak?: boolean; skip?: boolean; session?: number; slot?: number
  rawRecto?: File; rawVerso?: File; quadRecto?: Quad; quadVerso?: Quad; check?: { recto?: boolean; verso?: boolean }; det?: 'pending' | 'done' }
type Status = 'wait' | 'detect' | 'upload' | 'scan' | 'ready' | 'save' | 'done' | 'todo' | 'error'
type Mode = 'alt' | 'split' | 'single'
type Analysed = { full: HTMLCanvasElement; quads: Quad[]; weak: boolean[]; lattice: boolean; grid: [number, number]; overlay: string }
type Binder = { id: number; A: Analysed; B: Analysed | null }
type St = { s: Status; msg?: string; nom?: string; id?: string; info?: string }

const MAX_CARDS = 30
const MAX_SIDE = 4096 // taille maximale gardée en mémoire pour une photo de page de classeur
const PARALLEL = 3 // cartes envoyées en même temps
const GRIDS = ['3x3', '2x2', '3x2', '2x3', '3x4', '4x3'] // [lignes]x[colonnes]
let nextId = 1
let nextSession = 1

const photoOf = (file: File): Photo => ({ file, url: URL.createObjectURL(file) })
const isOver = (s?: Status) => s === 'done' || s === 'todo'
// ligne d'info d'une carte lue par l'IA (année · marque collection · variation · n° · RC · AUTO)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const infoOf = (row: Record<string, any>) => [row.annee, [row.marque, row.collection].filter(Boolean).join(' '), row.variation, (row.num || row.card_number) ? '#' + (row.num || row.card_number) : '', row.rc ? 'RC' : '', row.auto ? 'AUTO' : ''].filter(Boolean).join(' · ')
const isTodoRow = (nom: unknown) => !nom || nom === 'Carte à compléter'

function buildEntries(photos: Photo[], mode: Mode): Entry[] {
  if (mode === 'single') return photos.map(p => ({ id: nextId++, recto: p, verso: null }))
  if (mode === 'split') {
    const half = Math.floor(photos.length / 2)
    return Array.from({ length: half }, (_, i) => ({ id: nextId++, recto: photos[i], verso: photos[half + i] ?? null }))
  }
  const out: Entry[] = []
  for (let i = 0; i < photos.length; i += 2) out.push({ id: nextId++, recto: photos[i], verso: photos[i + 1] ?? null })
  return out
}

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }) } catch { /* repli ci-dessous */ }
  return await new Promise((res, rej) => {
    const img = new Image(); const u = URL.createObjectURL(file)
    img.onload = () => { URL.revokeObjectURL(u); res(img) }; img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('image illisible')) }; img.src = u
  })
}
const dimsOf = (img: ImageBitmap | HTMLImageElement) => ({ w: 'naturalWidth' in img ? img.naturalWidth : img.width, h: 'naturalHeight' in img ? img.naturalHeight : img.height })

// Une photo décodée une seule fois, réduite à plusieurs tailles (au lieu de la décoder à chaque taille : moins de mémoire, plus rapide)
async function resizeMany(file: File, specs: { max: number; q: number }[]): Promise<{ blob: Blob; w: number; h: number }[]> {
  const img = await decode(file)
  try {
    const { w: w0, h: h0 } = dimsOf(img)
    const out: { blob: Blob; w: number; h: number }[] = []
    for (const { max, q } of specs) {
      const scale = Math.min(1, max / Math.max(w0, h0))
      const w = Math.max(1, Math.round(w0 * scale)), h = Math.max(1, Math.round(h0 * scale))
      const c = document.createElement('canvas'); c.width = w; c.height = h
      c.getContext('2d')!.drawImage(img as CanvasImageSource, 0, 0, w, h)
      const blob: Blob = await new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('encodage impossible')), 'image/jpeg', q))
      c.width = c.height = 0
      out.push({ blob, w, h })
    }
    return out
  } finally { if ('close' in img) img.close() }
}

// Photo entière sur un canvas, limitée à MAX_SIDE pour ne pas saturer la mémoire du téléphone
async function loadCanvas(file: File): Promise<HTMLCanvasElement> {
  const img = await decode(file)
  try {
    const { w: W, h: H } = dimsOf(img)
    const k = Math.min(1, MAX_SIDE / Math.max(W, H))
    const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k)
    c.getContext('2d')!.drawImage(img as CanvasImageSource, 0, 0, c.width, c.height)
    return c
  } finally { if ('close' in img) img.close() }
}
const freeCanvas = (c: HTMLCanvasElement) => { c.width = 0; c.height = 0 }

// Recadre une photo de carte seule avec le détecteur de coins maison (YOLO) : même résultat que l'ajout à l'unité, sans l'écran de réglage.
// Si rien de fiable n'est trouvé, la photo d'origine est gardée telle quelle.
async function autoCrop(file: File): Promise<CropRes> {
  let full: HTMLCanvasElement | null = null
  try {
    full = await loadCanvas(file)
    const W = full.width, H = full.height
    const small = document.createElement('canvas'); const k = Math.min(1, 1280 / Math.max(W, H)); small.width = Math.round(W * k); small.height = Math.round(H * k)
    small.getContext('2d')!.drawImage(full, 0, 0, small.width, small.height)
    const el = await new Promise<HTMLImageElement>((res, rej) => small.toBlob(b => {
      if (!b) return rej(new Error('encodage impossible'))
      const u = URL.createObjectURL(b); const im = new Image(); im.onload = () => { URL.revokeObjectURL(u); res(im) }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('image illisible')) }; im.src = u
    }, 'image/jpeg', 0.9))
    const pts = await detectCornersYOLO(el)
    const sw = small.width, sh = small.height
    freeCanvas(small)
    if (!pts || pts.length !== 4) return { file, ok: false }
    const q: Quad = { topLeft: { x: pts[0].x / sw, y: pts[0].y / sh }, topRight: { x: pts[1].x / sw, y: pts[1].y / sh }, bottomRight: { x: pts[2].x / sw, y: pts[2].y / sh }, bottomLeft: { x: pts[3].x / sw, y: pts[3].y / sh } }
    const ps = [q.topLeft, q.topRight, q.bottomRight, q.bottomLeft]
    const area = Math.abs(ps.reduce((a, p, i) => { const r = ps[(i + 1) % 4]; return a + (p.x * r.y - r.x * p.y) }, 0)) / 2
    const w = (Math.hypot((q.topRight.x - q.topLeft.x) * W, (q.topRight.y - q.topLeft.y) * H) + Math.hypot((q.bottomRight.x - q.bottomLeft.x) * W, (q.bottomRight.y - q.bottomLeft.y) * H)) / 2
    const h = (Math.hypot((q.bottomLeft.x - q.topLeft.x) * W, (q.bottomLeft.y - q.topLeft.y) * H) + Math.hypot((q.bottomRight.x - q.topRight.x) * W, (q.bottomRight.y - q.topRight.y) * H)) / 2
    const ratio = w / Math.max(1, h)
    const plausible = area > 0.1 && ((ratio > 0.55 && ratio < 0.95) || (ratio > 1.05 && ratio < 1.8)) && ps.every(p => p.x > -0.02 && p.x < 1.02 && p.y > -0.02 && p.y < 1.02)
    if (!plausible) return { file, ok: false }
    return { file: new File([await cropQuad(full, q, 3200)], file.name.replace(/\.\w+$/, '') + '_recadree.jpg', { type: 'image/jpeg' }), ok: true, quad: q }
  } catch { return { file, ok: false } } finally { if (full) freeCanvas(full) }
}

const toBase64 = (blob: Blob) => new Promise<string>(res => { const r = new FileReader(); r.onload = () => res((r.result as string).split(',')[1]); r.readAsDataURL(blob) })

// Analyse une page de classeur : cartes trouvées (en fractions de la photo), emplacements simplement estimés, image de contrôle
async function analyse(full: HTMLCanvasElement, rows: number, cols: number, label: string, say: (m: string) => void): Promise<Analysed> {
  const W = full.width, H = full.height
  const res = await detectBinderCards(full, rows, cols, m => say(`${label} : ${m}`))
  const k = Math.min(1, 700 / W), cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k)
  const ctx = cv.getContext('2d')!; ctx.drawImage(full, 0, 0, cv.width, cv.height); ctx.lineWidth = 3; ctx.font = 'bold 26px sans-serif'
  res.slots.forEach((sl, i) => {
    const q = sl.quad, pts = [q.topLeft, q.topRight, q.bottomRight, q.bottomLeft]
    ctx.strokeStyle = ctx.fillStyle = sl.how === 'prédite' ? '#ffd84d' : '#3ddc97'
    ctx.beginPath(); pts.forEach((p, j) => { if (j) ctx.lineTo(p.x * k, p.y * k); else ctx.moveTo(p.x * k, p.y * k) }); ctx.closePath(); ctx.stroke()
    ctx.fillText(String(i + 1), q.topLeft.x * k + 8, q.topLeft.y * k + 28)
  })
  const norm = (p: { x: number; y: number }) => ({ x: p.x / W, y: p.y / H })
  const quads: Quad[] = res.slots.map(sl => ({ topLeft: norm(sl.quad.topLeft), topRight: norm(sl.quad.topRight), bottomRight: norm(sl.quad.bottomRight), bottomLeft: norm(sl.quad.bottomLeft) }))
  const overlay = cv.toDataURL('image/jpeg', 0.8); freeCanvas(cv)
  return { full, quads, weak: res.slots.map(sl => sl.how === 'prédite'), lattice: res.lattice, grid: res.grid, overlay }
}

export default function AjoutLotPage({ params }: { params: Promise<{ userId: string }> }) {
  const T = useT()
  const { userId } = use(params)
  const { uid: ownerId, resolved: ownerResolved } = useRouteUserId(userId) // identifiant réel (l'adresse peut contenir le pseudo lisible)
  const router = useRouter()
  const isAppUI = useIsAppUI()
  const inputRef = useRef<HTMLInputElement>(null)
  const binderRef = useRef<HTMLInputElement>(null)
  const versoRef = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<Mode>('alt')
  const [entries, setEntries] = useState<Entry[]>([])
  const [useAI, setUseAI] = useState(true)
  // réglages appliqués à toutes les cartes de ce lot (comme dans l'ajout d'une seule carte)
  const [collectionTag, setCollectionTag] = useState('')
  const [forSale, setForSale] = useState(false)
  const [lotJeu, setLotJeu] = useState('') // '' = cartes de sport ; sinon toutes les cartes du lot sont des cartes à jouer de ce jeu
  // collection propre à une carte ('' = celle du lot, NONE = aucune collection)
  const NONE = '__none'
  const [cardTag, setCardTag] = useState<Record<number, string>>({})
  const [lotPrice, setLotPrice] = useState('') // prix commun (optionnel) quand le lot est « à vendre / échanger »
  const [cardSell, setCardSell] = useState<Record<number, { on: boolean; price: string }>>({}) // vente propre à une carte (absent = réglage du lot)
  const readyRef = useRef(new Map<number, { row: Record<string, any>; uploaded: string[]; sig: string }>()) // eslint-disable-line @typescript-eslint/no-explicit-any
  const [editId, setEditId] = useState<number | null>(null) // carte lue par l'IA, ouverte pour verification
  const [review, setReview] = useState(true) // verifier les infos avant d'enregistrer
  const [phase, setPhase] = useState<'read' | 'save'>('read')
  useEffect(() => { try { if (localStorage.getItem('lotReview') === '0') setReview(false) } catch {} }, [])
  const [optId, setOptId] = useState<number | null>(null) // carte dont la feuille « collection, vente, prix » est ouverte
  const [reviewStart, setReviewStart] = useState<string | undefined>(undefined)
  const [hintOpen, setHintOpen] = useState(false)
  useEffect(() => { try { setHintOpen(localStorage.getItem('lotHintOff') !== '1') } catch { setHintOpen(true) } }, [])
  const [allTags, setAllTags] = useState<string[]>([])
  // liste des collections proposées : calculée UNE fois (elle était recalculée et retriée pour chaque carte à chaque mise à jour de l'écran)
  const tagOptions = useMemo(() => [...new Set([...allTags, ...(collectionTag ? [collectionTag] : [])])].sort(), [allTags, collectionTag])
  useEffect(() => {
    let off = false
    if (!ownerResolved) return
    ;(async () => {
      const [a, b, c, d] = await Promise.all([
        supabase.from('cartes_manuelles').select('collection_tag').eq('user_id', ownerId).not('collection_tag', 'is', null),
        supabase.from('carte_tags').select('collection_tag').eq('user_id', ownerId),
        supabase.from('card_collections').select('collection').eq('user_id', ownerId),
        supabase.from('collection_tab_settings').select('tag').eq('user_id', ownerId),
      ])
      /* eslint-disable @typescript-eslint/no-explicit-any */
      const all = [...(a.data || []).map((r: any) => r.collection_tag), ...(b.data || []).map((r: any) => r.collection_tag), ...(c.data || []).map((r: any) => r.collection), ...(d.data || []).map((r: any) => r.tag)].filter(Boolean)
      if (!off) setAllTags([...new Set(all as string[])].sort())
    })().catch(() => {})
    return () => { off = true }
  }, [ownerId, ownerResolved])
  const [running, setRunning] = useState(false)
  const [status, setStatus] = useState<Record<number, St>>({})
  const cancelRef = useRef(false)
  const [binder, setBinder] = useState<Binder | null>(null)
  const [binderOpen, setBinderOpen] = useState(false)
  const [binderMsg, setBinderMsg] = useState<string | null>(null)
  const [binderBusy, setBinderBusy] = useState(false)
  const [autoCorners, setAutoCorners] = useState(true)
  const [burst, setBurst] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [editing, setEditing] = useState<{ id: number; side: 'recto' | 'verso' } | null>(null)
  const [gridSel, setGridSel] = useState('auto')
  // toujours la dernière valeur, pour le nettoyage à la fermeture de la page
  const live = useRef<{ entries: Entry[]; binder: Binder | null }>({ entries: [], binder: null })
  useEffect(() => { live.current = { entries, binder } })
  const statusRef = useRef<Record<number, St>>({})

  useEffect(() => {
    checkUser().then(async ({ user, unreachable }) => { if (user) { if (await routeIsAnotherGallery(userId, user.id)) router.replace(`/galerie/${user.id}/ajouter-lot`) } else if (!unreachable) router.replace('/connexion') })
  }, [userId, router])

  // libère les photos gardées en mémoire quand on quitte la page
  useEffect(() => () => {
    const { entries: es, binder: b } = live.current
    es.forEach(e => { URL.revokeObjectURL(e.recto.url); if (e.verso) URL.revokeObjectURL(e.verso.url) })
    if (b) { freeCanvas(b.A.full); if (b.B) freeCanvas(b.B.full) }
    es.forEach(e => { if (e.src) { if (e.src.recto) freeCanvas(e.src.recto.full); if (e.src.verso) freeCanvas(e.src.verso.full) } })
  }, [])

  // pendant l'envoi : prévient avant de fermer la page, et garde l'écran allumé (le téléphone ne doit pas se mettre en veille)
  useEffect(() => {
    if (!running) return
    const onLeave = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', onLeave)
    let lock: { release?: () => Promise<void> } | null = null
    ;(navigator as unknown as { wakeLock?: { request: (t: string) => Promise<typeof lock> } }).wakeLock?.request('screen').then(l => { lock = l }).catch(() => {})
    return () => { window.removeEventListener('beforeunload', onLeave); lock?.release?.().catch(() => {}) }
  }, [running])

  const set = (id: number, v: St) => { statusRef.current = { ...statusRef.current, [id]: v }; setStatus(statusRef.current) }
  const freePhotos = (e: Entry) => { URL.revokeObjectURL(e.recto.url); if (e.verso) URL.revokeObjectURL(e.verso.url) }

  // ajoute des cartes à la liste, dans la limite de MAX_CARDS (les photos en trop sont libérées et signalées)
  const addEntries = (list: Entry[]) => {
    const room = Math.max(0, MAX_CARDS - entries.length)
    const keep = list.slice(0, room), drop = list.slice(room)
    drop.forEach(freePhotos)
    if (drop.length) toast.error(T('maxCards', { max: MAX_CARDS, n: drop.length }))
    if (keep.length) setEntries(es => [...es, ...keep])
    return keep
  }

  // le rangement choisi (recto/verso…) s'applique aux photos qu'on choisit ensuite : les cartes déjà dans la liste ne bougent pas
  const onPick = (files: FileList | null) => {
    if (!files?.length) return
    const photos = Array.from(files).filter(f => f.type.startsWith('image/')).map(photoOf)
    const list = buildEntries(photos, mode)
    const used = new Set(list.flatMap(e => [e.recto.url, e.verso?.url]))
    photos.filter(p => !used.has(p.url)).forEach(p => URL.revokeObjectURL(p.url)) // photo restée sans paire (nombre impair en mode « tous les rectos puis tous les versos »)
    addEntries(list)
  }
  // rafale caméra : les photos prises arrivent comme si on les avait choisies (recto, verso, recto, verso… ou recto seul)
  const onBurstDone = (files: File[], faces: 1 | 2) => {
    setBurst(false)
    addEntries(buildEntries(files.map(photoOf), faces === 2 ? 'alt' : 'single'))
  }

  const removeEntry = (id: number) => {
    const e = entries.find(x => x.id === id)
    if (e) freePhotos(e)
    setEntries(es => es.filter(x => x.id !== id))
    if (e?.src && !e.session) { if (e.src.recto) freeCanvas(e.src.recto.full); if (e.src.verso) freeCanvas(e.src.verso.full) }
  }
  const dropReady = (id: number) => {
    const rd = readyRef.current.get(id); readyRef.current.delete(id)
    if (rd?.uploaded.length) supabase.storage.from('avatars').remove(rd.uploaded).catch(() => {})
  }
  useEffect(() => {
    // une carte lue dont la photo a changé (coins, inversion) ou qui a été retirée doit être relue : on libère ses fichiers déjà envoyés
    for (const [id, rd] of [...readyRef.current]) {
      const e = entries.find(x => x.id === id)
      if (!e || rd.sig !== e.recto.url + '|' + (e.verso?.url ?? '')) {
        dropReady(id)
        if (e && statusRef.current[id]?.s === 'ready') { const n = { ...statusRef.current }; delete n[id]; statusRef.current = n; setStatus(n) }
      }
    }
  }, [entries]) // eslint-disable-line react-hooks/exhaustive-deps
  const editReady = (id: number, patch: Record<string, unknown>) => {
    const rd = readyRef.current.get(id); if (!rd) return
    rd.row = { ...rd.row, ...patch }
    const nom = isTodoRow(rd.row.nom) ? '' : String(rd.row.nom)
    set(id, { ...(statusRef.current[id] ?? { s: 'ready' }), s: statusRef.current[id]?.s === 'error' ? 'error' : 'ready', nom, info: infoOf(rd.row) })
  }
  const toggleSkip = (id: number) => setEntries(es => es.map(e => e.id === id ? { ...e, skip: !e.skip } : e))
  const swap = (id: number) => setEntries(es => es.map(e => e.id === id && e.verso ? { ...e, recto: e.verso, verso: e.recto, src: e.src?.verso ? { recto: e.src.verso, verso: e.src.recto } : e.src,
    rawRecto: e.rawVerso, rawVerso: e.rawRecto, quadRecto: e.quadVerso, quadVerso: e.quadRecto, check: e.check ? { recto: e.check.verso, verso: e.check.recto } : e.check } : e))
  // réajustement manuel des coins : on redécoupe la carte depuis la grande photo d'origine
  const saveCorners = async (q: Quad) => {
    if (!editing) return
    const { id, side } = editing
    const e = entries.find(x => x.id === id); const ref = e?.src?.[side]
    setEditing(null)
    if (!e || !ref) return
    const photo = photoOf(new File([await cropQuad(ref.full, q, e.rawRecto || e.rawVerso ? 3200 : undefined)], `${e.session ? 'classeur' : 'carte'}_${id}_${side}.jpg`, { type: 'image/jpeg' }))
    URL.revokeObjectURL(e[side]!.url)
    setEntries(es => es.map(x => x.id === id ? { ...x, [side]: photo, src: { ...x.src, [side]: { full: ref.full, quad: q } }, check: { ...x.check, [side]: false } } : x))
  }
  // ouvre le réglage des coins : pour une photo de carte seule, la grande photo d'origine est rechargée à la demande (rien n'est gardé en mémoire avant)
  const openEditor = async (id: number, side: 'recto' | 'verso') => {
    const e = entries.find(x => x.id === id); if (!e) return
    if (e.src?.[side]) { setEditing({ id, side }); return }
    const raw = side === 'recto' ? e.rawRecto : e.rawVerso
    if (!raw) return
    try {
      const full = await loadCanvas(raw)
      const q = (side === 'recto' ? e.quadRecto : e.quadVerso) || { topLeft: { x: 0.12, y: 0.08 }, topRight: { x: 0.88, y: 0.08 }, bottomRight: { x: 0.88, y: 0.92 }, bottomLeft: { x: 0.12, y: 0.92 } }
      setEntries(es => es.map(x => x.id === id ? { ...x, src: { ...x.src, [side]: { full, quad: q } } } : x))
      setEditing({ id, side })
    } catch { toast.error(T('photoIllisibleImpossibleD')) }
  }
  const clearAll = () => {
    for (const id of [...readyRef.current.keys()]) dropReady(id)
    entries.forEach(e => { freePhotos(e); if (e.src) { if (e.src.recto) freeCanvas(e.src.recto.full); if (e.src.verso) freeCanvas(e.src.verso.full) } })
    if (binder) { freeCanvas(binder.A.full); if (binder.B) freeCanvas(binder.B.full) }
    setEntries([]); statusRef.current = {}; setStatus({}); setBinder(null); setBinderMsg(null)
  }

  // ── Page de classeur ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  // Le détecteur maison (YOLO dans le navigateur, le même que le scanner) cherche les cartes sur toute la photo, en déduit le réseau régulier
  // des pochettes (donc la disposition, si on ne l'a pas précisée) pour retrouver celles qu'il a ratées, puis affine chaque carte (lib/binderDetect.ts).
  // Aucun appel serveur, aucun coût. On photographie le recto, puis (facultatif) le verso de la page retournée.
  const versoSlot = (g: [number, number], i: number) => Math.floor(i / g[1]) * g[1] + (g[1] - 1 - (i % g[1])) // verso en miroir : la colonne c du recto est la colonne (cols-1-c) du verso

  const buildFromBinder = async (b: Binder, room: number): Promise<Entry[]> => {
    const { A, B } = b
    const [r, c] = A.grid
    const paired = !!B && A.lattice && B.lattice && r > 0 && A.quads.length === r * c && B.quads.length === r * c
    const out: Entry[] = []
    const mk = async (full: HTMLCanvasElement, q: Quad, nm: string) => photoOf(new File([await cropQuad(full, q)], nm, { type: 'image/jpeg' }))
    for (let i = 0; i < A.quads.length && out.length < room; i++) {
      const vq = paired && B ? B.quads[versoSlot(A.grid, i)] : null
      out.push({
        id: nextId++, cropped: true, session: b.id, slot: i, weak: A.weak[i], skip: A.weak[i],
        recto: await mk(A.full, A.quads[i], `classeur_${i + 1}_recto.jpg`),
        verso: vq && B ? await mk(B.full, vq, `classeur_${i + 1}_verso.jpg`) : null,
        src: { recto: { full: A.full, quad: A.quads[i] }, verso: vq && B ? { full: B.full, quad: vq } : undefined },
      })
    }
    return out
  }
  const describe = (b: Binder, count: number, guessed: boolean) => {
    const { A, B } = b
    const weak = A.weak.filter(Boolean).length
    const [r, c] = A.grid
    const paired = !!B && A.lattice && B.lattice && r > 0 && A.quads.length === r * c && B.quads.length === r * c
    return `${T('foundN', { n: count })}${r ? ` · ${T('layoutN', { c, r })}${guessed ? T('guessedHint') : ''}` : T('layoutUnknown')}`
      + `${weak ? T('weakNote', { n: weak }) : ''}`
      + `${B && !paired ? T('versoNonApparieToutes') : ''}`
      + (B && paired ? T('versosAssocies') : T('tuPeuxMaintenantAjouter'))
  }

  const withBinderBusy = async (fn: () => Promise<void>) => {
    if (binderBusy || running) return
    setBinderBusy(true)
    try {
      setBinderMsg(T('chargementDuDetecteur'))
      if (!(await waitForYOLO(30000))) throw new Error(T('leModeleDeDetection'))
      await fn()
    } catch (e: unknown) { setBinderMsg(T('echec') + ((e as Error)?.message || T('erreur'))) }
    finally { setBinderBusy(false) }
  }
  const selGrid = (sel: string): [number, number] => sel === 'auto' ? [0, 0] : (sel.split('x').map(Number) as [number, number])

  const onBinderRecto = (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    void withBinderBusy(async () => {
      const [rows, cols] = selGrid(gridSel)
      const full = await loadCanvas(f)
      const A = await analyse(full, rows, cols, 'Page', setBinderMsg)
      if (!A.quads.length) { freeCanvas(full); throw new Error(T('aucuneCarteTrouveeSur')) }
      const b: Binder = { id: nextSession++, A, B: null }
      setBinderMsg(T('decoupageDesCartes'))
      const added = addEntries(await buildFromBinder(b, Math.max(0, MAX_CARDS - entries.length)))
      setBinder(b)
      setBinderMsg(describe(b, added.length, gridSel === 'auto'))
    })
  }

  const onBinderVerso = (files: FileList | null) => {
    const f = files?.[0]
    if (!f || !binder) return
    void withBinderBusy(async () => {
      const full = await loadCanvas(f)
      const [r, c] = binder.A.grid
      if (!r) { freeCanvas(full); throw new Error(T('laDispositionDeLa')) }
      const B = await analyse(full, r, c, 'Verso', setBinderMsg)
      const b: Binder = { ...binder, B }
      const paired = B.lattice && binder.A.lattice && binder.A.quads.length === r * c && B.quads.length === r * c
      if (!paired) { freeCanvas(full); setBinderMsg(T('backUnmatched', { n: B.quads.length, total: r * c })); return }
      setBinderMsg(T('decoupageDesVersos'))
      const cut = new Map<number, Entry['verso'] | null>()
      for (const e of entries) if (e.session === b.id && e.slot !== undefined) {
        const q = B.quads[versoSlot(binder.A.grid, e.slot)]
        const bl = await cropQuad(full, q)
        cut.set(e.id, photoOf(new File([bl], `classeur_${e.slot + 1}_verso.jpg`, { type: 'image/jpeg' })))
      }
      setEntries(es => es.map(e => {
        const v = cut.get(e.id); if (!v) return e
        if (e.verso) URL.revokeObjectURL(e.verso.url)
        return { ...e, verso: v, src: { ...e.src!, verso: { full, quad: B.quads[versoSlot(binder.A.grid, e.slot!)] } } }
      }))
      setBinder(b)
      setBinderMsg(describe(b, binder.A.quads.length, false))
    })
  }

  // changer la disposition après coup refait l'analyse de la dernière page de classeur (ses cartes sont remplacées)
  const changeGrid = (sel: string) => {
    setGridSel(sel)
    if (!binder || running || binderBusy) return
    const mine = entries.filter(e => e.session === binder.id)
    if (!mine.length || mine.some(e => isOver(status[e.id]?.s))) return
    void withBinderBusy(async () => {
      const [rows, cols] = selGrid(sel)
      const A = await analyse(binder.A.full, rows, cols, 'Page', setBinderMsg)
      const B = binder.B && A.grid[0] ? await analyse(binder.B.full, A.grid[0], A.grid[1], 'Verso', setBinderMsg) : null
      mine.forEach(freePhotos)
      const b: Binder = { id: nextSession++, A, B }
      setEntries(es => es.filter(e => e.session !== binder.id))
      setBinderMsg(T('decoupageDesCartes'))
      const made = await buildFromBinder(b, MAX_CARDS)
      setEntries(es => [...es, ...made.slice(0, Math.max(0, MAX_CARDS - es.length))])
      setBinder(b)
      setBinderMsg(describe(b, made.length, sel === 'auto'))
    })
  }

  // ── Détection des coins dès l'ajout à la liste (439) ──────────────────────────────────────────────────────────────────────────
  // Chaque photo de carte seule est recadrée tout de suite (une à la fois), pour qu'on voie le résultat avant d'envoyer. Si le détecteur ne trouve
  // rien de fiable, la photo est gardée telle quelle et marquée « recadrage à vérifier » : on peut régler les coins à la main.
  const detBusy = useRef(false)
  const [detTick, setDetTick] = useState(0)
  useEffect(() => {
    if (!autoCorners || running || detBusy.current) return
    const next = entries.find(e => !e.cropped && !e.det && !isOver(statusRef.current[e.id]?.s))
    if (!next) return
    detBusy.current = true
    setEntries(es => es.map(x => x.id === next.id ? { ...x, det: 'pending' } : x))
    ;(async () => {
      let r: CropRes | null = null, v: CropRes | null = null, failed = false
      try {
        if (!(await waitForYOLO(30000))) throw new Error(T('detecteurIndisponible'))
        r = await autoCrop(next.recto.file)
        if (next.verso) v = await autoCrop(next.verso.file)
      } catch { failed = true }
      setEntries(es => es.map(x => {
        if (x.id !== next.id) return x
        const rPhoto = r?.ok ? photoOf(r.file) : null, vPhoto = v?.ok ? photoOf(v.file) : null
        if (rPhoto) URL.revokeObjectURL(x.recto.url)
        if (vPhoto && x.verso) URL.revokeObjectURL(x.verso.url)
        return { ...x, det: 'done', cropped: true, rawRecto: x.recto.file, rawVerso: x.verso?.file, quadRecto: r?.quad, quadVerso: v?.quad,
          recto: rPhoto || x.recto, verso: vPhoto || x.verso, check: { recto: failed || !r?.ok, verso: !!x.verso && (failed || !v?.ok) } }
      }))
      detBusy.current = false
      setDetTick(t => t + 1)
    })()
  }, [entries, autoCorners, running, detTick])

  // ── Brouillon : reprise après coupure (442) ─────────────────────────────────────────────────────────────────────────────────────
  // Les cartes pas encore ajoutées sont gardées sur l'appareil. Si la page se ferme, on propose de reprendre au retour.
  const [draftInfo, setDraftInfo] = useState<{ n: number; done: number; total: number } | null>(null)
  const draftSaved = useRef<Map<number, string>>(new Map())
  const [draftReady, setDraftReady] = useState(false)
  useEffect(() => {
    let off = false
    draftLoad(userId).then(({ meta, entries: es }) => {
      if (off) return
      if (es.length) setDraftInfo({ n: es.length, done: meta?.done ?? 0, total: meta?.total ?? es.length })
      else draftClear(userId)
      setDraftReady(true)
    })
    return () => { off = true }
  }, [userId])
  useEffect(() => {
    if (!draftReady || draftInfo) return // tant que l'ancien brouillon n'est ni repris ni effacé, on ne l'écrase pas
    const pending = entries.filter(e => !isOver(status[e.id]?.s))
    const live = new Set(pending.map(e => e.id))
    for (const [id] of [...draftSaved.current]) if (!live.has(id)) { draftSaved.current.delete(id); draftDelete(userId, id) }
    for (const e of pending) {
      const sig = [e.recto.url, e.verso?.url, e.skip, e.check?.recto, e.check?.verso, cardTag[e.id]].join('|')
      if (draftSaved.current.get(e.id) === sig) continue
      draftSaved.current.set(e.id, sig)
      const d: DraftEntry = { recto: e.recto.file, verso: e.verso?.file ?? null, rawRecto: e.rawRecto, rawVerso: e.rawVerso, quadRecto: e.quadRecto, quadVerso: e.quadVerso, cropped: e.cropped, weak: e.weak, skip: e.skip, check: e.check, tag: cardTag[e.id] }
      draftPut(userId, e.id, d)
    }
    if (pending.length) draftPutMeta(userId, { collectionTag, forSale, useAI, autoCorners, total: entries.length, done: entries.length - pending.length, savedAt: Date.now() })
  }, [entries, status, cardTag, collectionTag, forSale, useAI, autoCorners, draftInfo, draftReady, userId])
  const resumeDraft = async () => {
    const { meta, entries: es } = await draftLoad(userId)
    await draftClear(userId)
    draftSaved.current = new Map()
    const made: Entry[] = es.slice(0, MAX_CARDS).map(d => ({
      id: nextId++, recto: photoOf(d.recto), verso: d.verso ? photoOf(d.verso) : null, rawRecto: d.rawRecto, rawVerso: d.rawVerso, quadRecto: d.quadRecto, quadVerso: d.quadVerso,
      cropped: d.cropped, weak: d.weak, skip: d.skip, check: d.check, det: d.cropped ? 'done' : undefined,
    }))
    const tags: Record<number, string> = {}
    made.forEach((m, i) => { if (es[i].tag) tags[m.id] = es[i].tag as string })
    if (meta) { setCollectionTag(meta.collectionTag || ''); setForSale(!!meta.forSale); setUseAI(meta.useAI !== false); setAutoCorners(meta.autoCorners !== false) }
    setCardTag(m => ({ ...m, ...tags }))
    setEntries(list => [...list, ...made])
    setDraftInfo(null)
  }
  const dropDraft = async () => { await draftClear(userId); draftSaved.current = new Map(); setDraftInfo(null) }

  // ── Envoi ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const included = entries.filter(e => !e.skip)
  const doneN = included.filter(e => isOver(status[e.id]?.s)).length
  const errN = included.filter(e => status[e.id]?.s === 'error').length
  const todoN = included.filter(e => status[e.id]?.s === 'todo').length
  const pendingN = included.length - doneN
  const readToDoN = included.filter(e => !isOver(status[e.id]?.s) && !readyRef.current.has(e.id)).length
  const progN = phase === 'read' ? included.filter(e => { const x = status[e.id]?.s; return x === 'ready' || x === 'done' || x === 'todo' || x === 'error' }).length : doneN + errN
  const skippedN = entries.length - included.length

  // only : ne traiter que cette carte (bouton « Réessayer » d'une carte en échec) ; sinon toutes celles qui restent
  const run = async (only?: number) => {
    if (running || !pendingN) return
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { toast.error(T('taSessionAExpire')); router.replace('/connexion'); return }
    if (await routeIsAnotherGallery(userId, session.user.id)) { router.replace(`/galerie/${session.user.id}/ajouter-lot`); return }
    cancelRef.current = false; setRunning(true)
    const uid = session.user.id // identifiant réel (l'adresse peut contenir le pseudo)
    const auth = { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }
    let aiOn = useAI
    let aiNote = ''
    // le détecteur de coins ne traite qu'une photo à la fois ; le reste (envoi, identification) se fait en parallèle
    let chain: Promise<unknown> = Promise.resolve()
    const exclusive = <T,>(fn: () => Promise<T>): Promise<T> => { const p = chain.then(fn, fn); chain = p.catch(() => {}); return p }

    // Deux temps : (1) lire = recadrage, envoi des photos, identification par l'IA -> carte « prête » (rien n'est encore enregistré) ;
    // (2) ajouter = enregistrement des cartes prêtes, avec les infos corrigées, la collection, la vente et le prix.
    let added = 0
    const counted: Promise<unknown>[] = []
    const readOne = async (e: Entry) => {
      const uploaded: string[] = []
      try {
        let rectoFile = e.recto.file, versoFile = e.verso?.file ?? null
        if (autoCorners && !e.cropped) {
          set(e.id, { s: 'detect' })
          await exclusive(async () => {
            if (!(await waitForYOLO(30000))) return // détecteur indisponible : la photo est ajoutée telle quelle (pas d'échec), à recadrer ensuite avec « coins »
            rectoFile = (await autoCrop(rectoFile)).file
            if (versoFile) versoFile = (await autoCrop(versoFile)).file
          })
        }
        set(e.id, { s: 'upload' })
        const ts = `${Date.now()}_${e.id}`
        const [rStd, rHd, rAi, rTh] = await resizeMany(rectoFile, [{ max: 840, q: 0.85 }, { max: 1920, q: 0.8 }, { max: 1200, q: 0.9 }, { max: 520, q: 0.8 }])
        const up = async (blob: Blob, name: string) => {
          const path = `cartes/${uid}/${ts}_${name}.jpg`
          const { error } = await supabase.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '31536000' })
          if (error) throw new Error(T('envoiDeLaPhoto') + error.message)
          uploaded.push(path)
          return supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl
        }
        // 644 : les trois envois de la face avant partent en même temps (avant : l'un après l'autre). On attend qu'ils soient tous terminés avant de réagir à une erreur,
        // pour que la liste des fichiers envoyés (nettoyage en cas d'échec) soit complète.
        const rectoUps = await Promise.allSettled([up(rStd.blob, 'recto'), up(rHd.blob, 'recto_hd'), up(rTh.blob, 'recto_thumb')]) // la 3e est la miniature de la grille
        const rectoFail = rectoUps.find(r => r.status === 'rejected') as PromiseRejectedResult | undefined
        if (rectoFail) throw rectoFail.reason
        const [imageRecto, imageRectoHd, imageRectoThumb] = rectoUps.map(r => (r as PromiseFulfilledResult<string>).value)
        let imageVerso: string | null = null, imageVersoHd: string | null = null, versoHorizontal: boolean | null = null, vAi: Blob | null = null
        if (versoFile) {
          const [vStd, vHd, vA] = await resizeMany(versoFile, [{ max: 840, q: 0.85 }, { max: 1920, q: 0.8 }, { max: 1200, q: 0.9 }])
          const versoUps = await Promise.allSettled([up(vStd.blob, 'verso'), up(vHd.blob, 'verso_hd')])
          const versoFail = versoUps.find(r => r.status === 'rejected') as PromiseRejectedResult | undefined
          if (versoFail) throw versoFail.reason
          imageVerso = (versoUps[0] as PromiseFulfilledResult<string>).value; imageVersoHd = (versoUps[1] as PromiseFulfilledResult<string>).value
          versoHorizontal = vStd.w > vStd.h; vAi = vA.blob
        }

        let card: any = null // eslint-disable-line @typescript-eslint/no-explicit-any
        if (aiOn) {
          set(e.id, { s: 'scan' })
          const body: Record<string, unknown> = { imageBase64: await toBase64(rAi.blob), mimeType: 'image/jpeg', itemType: 'card' }
          if (vAi) body.imageBase64Verso = await toBase64(vAi)
          const resp = await fetch('/api/scan-card', { method: 'POST', headers: auth, body: JSON.stringify(body) })
          const d = await resp.json().catch(() => ({}))
          if (resp.ok && !d.error) card = d
          else if (resp.status === 429) { aiOn = false; aiNote = d.error || T('limiteDIdentificationsAtteinte') }
        }

        const nom = (card?.nom || '').trim()
        const horizontal = rStd.w > rStd.h
        const row = {
          user_id: uid, nom: nom || 'Carte à compléter', equipe: card?.equipe || null, annee: card?.annee || null, marque: card?.marque || null,
          collection: card?.collection || null, variation: card?.variation || null, num: card?.num || null, card_number: card?.card_number || null,
          grade: card?.grade || 'Raw', rc: !!card?.rc, auto: !!card?.auto, patch: !!card?.patch, printing_plate: false, booklet: false,
          format: horizontal ? 'horizontal' : 'standard', is_horizontal: horizontal, verso_is_horizontal: versoHorizontal,
          image_recto: imageRecto, image_verso: imageVerso, image_recto_hd: imageRectoHd, image_verso_hd: imageVersoHd, image_recto_thumb: imageRectoThumb,
          ...((lotJeu || getTcgGame(card?.jeu)) ? { jeu: lotJeu || String(card?.jeu).toLowerCase(), rarete: card?.rarete || null, langue: card?.langue || null } : {}),
          notes_perso_public: false, item_type: 'card',
        }
        readyRef.current.set(e.id, { row, uploaded, sig: e.recto.url + '|' + (e.verso?.url ?? '') })
        set(e.id, { s: 'ready', nom, info: infoOf(row) })
      } catch (err: unknown) {
        // photos déjà envoyées mais carte non créée : on les retire pour ne pas laisser de fichiers orphelins
        if (uploaded.length) supabase.storage.from('avatars').remove(uploaded).catch(() => {})
        set(e.id, { s: 'error', msg: (err as Error)?.message || 'échec' })
      }
    }
    const saveOne = async (e: Entry) => {
      const rd = readyRef.current.get(e.id); if (!rd) return
      const prev = statusRef.current[e.id]
      set(e.id, { ...prev, s: 'save' })
      try {
        const sell = cardSell[e.id] ?? { on: forSale, price: lotPrice }
        const nom = isTodoRow(rd.row.nom) ? '' : String(rd.row.nom).trim()
        const row = {
          ...rd.row, nom: nom || 'Carte à compléter', notes_perso: nom ? null : 'À compléter (ajout en lot)',
          collection_tag: (cardTag[e.id] === NONE ? '' : (cardTag[e.id] || collectionTag)) || null, disponible_vente: sell.on, prix_vente: sell.on ? parsePrice(sell.price) : null,
        } as Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
        let { data: ins, error } = await supabase.from('cartes_manuelles').insert(row).select('id').single()
        // colonne image_recto_thumb ajoutée par la migration 20261117 : tant qu'elle manque, on enregistre sans la miniature
        if (error && /image_recto_thumb/.test(error.message)) { const { image_recto_thumb: _t, ...rest } = row; void _t; ({ data: ins, error } = await supabase.from('cartes_manuelles').insert(rest).select('id').single()) }
        if (error && /\b(jeu|rarete|langue)\b/.test(error.message)) { const { jeu: _j, rarete: _r, langue: _l, ...rest } = row as typeof row & { jeu?: string; rarete?: string | null; langue?: string | null }; void _j; void _r; void _l; ({ data: ins, error } = await supabase.from('cartes_manuelles').insert(rest).select('id').single()) }
        if (error) throw new Error(error.message)
        readyRef.current.delete(e.id)
        galleryMemClear(uid)
        // statistiques et badges recalculés une fois toutes les 10 cartes puis à la fin du lot (avant : après chaque carte)
        const defer = ++added % 10 !== 0
        counted.push(fetch('/api/card-added', { method: 'POST', headers: auth, body: JSON.stringify({ userId: uid, rc: row.rc, auto: row.auto, patch: row.patch, num: !!row.num, defer }) }).catch(() => {}))
        if (nom) fetch('/api/wishlist-notify', { method: 'PUT', headers: auth, body: JSON.stringify({ card: { nom, equipe: row.equipe, annee: row.annee, marque: row.marque, collection: row.collection, variation: row.variation, num: row.num, rc: row.rc, auto: row.auto, patch: row.patch }, cardUserId: userId }) }).catch(() => {})
        const newId = (ins as { id?: string } | null)?.id
        set(e.id, nom ? { s: 'done', nom, id: newId, info: infoOf(row) } : { s: 'todo', msg: 'À compléter', id: newId, info: infoOf(row) })
      } catch (err: unknown) {
        set(e.id, { ...prev, s: 'error', msg: (err as Error)?.message || 'échec' })
      }
    }
    const runQueue = async (queue: Entry[], one: (e: Entry) => Promise<void>) => {
      let qi = 0
      const worker = async () => { while (!cancelRef.current) { const x = queue[qi++]; if (!x) break; await one(x) } }
      await Promise.all(Array.from({ length: Math.min(PARALLEL, queue.length) }, worker))
    }
    const pick = (ready: boolean) => entries.filter(e => !e.skip && !isOver(statusRef.current[e.id]?.s) && readyRef.current.has(e.id) === ready && (only === undefined || e.id === only))
    const toRead = pick(false)
    if (toRead.length) {
      setPhase('read')
      toRead.forEach(e => set(e.id, { s: 'wait' }))
      await runQueue(toRead, readOne)
      { const n = { ...statusRef.current }; for (const e of toRead) if (n[e.id]?.s === 'wait') delete n[e.id]; statusRef.current = n; setStatus(n) }
    }
    // on enregistre si rien n'était à lire (2e clic), ou si la vérification avant ajout est désactivée
    if ((!toRead.length || !review) && !cancelRef.current) {
      setPhase('save')
      await runQueue(pick(true), saveOne)
    }
    if (added % 10 !== 0) Promise.allSettled(counted).then(() => fetch('/api/card-added', { method: 'POST', headers: auth, body: JSON.stringify({ userId: uid, finalize: true }) })).catch(() => {})
    // les cartes arrêtées avant leur tour repassent « en attente »
    { const n = { ...statusRef.current }; for (const e of entries) if (n[e.id]?.s === 'wait') delete n[e.id]; statusRef.current = n; setStatus(n) }
    setRunning(false)
    releaseDone()
    if (aiNote) toast.error(aiNote)
  }

  // les cartes ajoutées n'ont plus besoin de leurs grandes photos : on libère la mémoire (les autres gardent les leurs, pour les coins)
  const releaseDone = () => {
    const { entries: es, binder: b } = live.current
    const st = statusRef.current
    const doneIds = new Set(es.filter(e => isOver(st[e.id]?.s)).map(e => e.id))
    if (!doneIds.size || !es.some(e => doneIds.has(e.id) && e.src)) return
    const keep = new Set<HTMLCanvasElement>()
    es.forEach(e => { if (!doneIds.has(e.id) && e.src) { if (e.src.recto) keep.add(e.src.recto.full); if (e.src.verso) keep.add(e.src.verso.full) } })
    es.forEach(e => { if (doneIds.has(e.id) && e.src) { for (const r of [e.src.recto, e.src.verso]) if (r && !keep.has(r.full)) freeCanvas(r.full) } })
    if (b && !keep.has(b.A.full) && !(b.B && keep.has(b.B.full))) { freeCanvas(b.A.full); if (b.B) freeCanvas(b.B.full); setBinder(null) }
    setEntries(list => list.map(e => doneIds.has(e.id) && e.src ? { ...e, src: undefined } : e))
  }


  // 283 · pastille d'état sur la miniature : roue pendant le traitement, coche verte quand la carte est ajoutée, point d'exclamation si elle est à compléter
  const badge = (s?: Status) => {
    if (!s || s === 'wait') return null
    if (s === 'detect' || s === 'upload' || s === 'scan' || s === 'save') return <span className="da-lot-badge run" role="img" aria-label="En cours" />
    if (s === 'ready') return <span className="da-lot-badge ok selection-check-pop" role="img" aria-label={T('readyLbl')}>✓</span>
    if (s === 'done') return <span className="da-lot-badge ok selection-check-pop" role="img" aria-label={T('ajoutee')}>✓</span>
    if (s === 'todo') return <span className="da-lot-badge todo selection-check-pop" role="img" aria-label={T('ajouteeACompleter')}>!</span>
    return <span className="da-lot-badge err" role="img" aria-label={T('echec2')}>✕</span>
  }
  const label: Record<Status, string> = { wait: T('enAttente'), detect: T('detectionDesCoins'), upload: T('envoiDesPhotos'), scan: 'Identification…', ready: T('readyLbl'), save: T('savingLbl'), done: T('ajoutee'), todo: T('ajouteeACompleter2'), error: T('echec2') }
  const idle = !running && !binderBusy
  const lastBinderEntries = binder ? entries.filter(e => e.session === binder.id) : []
  const canVerso = !!binder && !binder.B && lastBinderEntries.length > 0 && idle && !lastBinderEntries.some(e => isOver(status[e.id]?.s))

  return (
    <div className="lot-v2" style={{ maxWidth: 820, margin: '0 auto', padding: '24px 16px 120px' }}>
      <Link href={`/galerie/${userId}/ajouter`} style={{ fontSize: 13, textDecoration: 'underline' }} onClick={e => { if (running && !window.confirm(T('unAjoutEstEn'))) e.preventDefault() }}>{T('ajouterUneSeuleCarte')}</Link>
      <h1 style={{ margin: '10px 0 4px' }}>{T('ajouterPlusieursCartes')}</h1>
      <p style={{ color: 'var(--text2, #666)', margin: '0 0 18px' }}>{T('ajouteTesCartes')} <b>{T('parPhotosEnRafale')}</b>{T('verifieLaListePuis')}</p>

      {draftInfo && entries.length === 0 && (
        <div role="status" style={{ border: '3px solid #e0a526', padding: '12px 14px', margin: '0 0 16px', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 100%', minWidth: 0 }}>
            <b>{T('reprendreTonLot')}</b>
            <div style={{ fontSize: 13, color: 'var(--text2, #666)' }}>{draftInfo.done > 0 ? T('draftDone', { done: draftInfo.done, total: draftInfo.total }) : ''}{T('draftLeft', { n: draftInfo.n })}</div>
          </div>
          <button type="button" className="da-confirm-btn primary" onClick={resumeDraft}>Reprendre</button>
          <button type="button" className="da-confirm-btn" onClick={dropDraft}>Effacer</button>
        </div>
      )}

      <div className="da-lot-label" style={{ marginTop: 18 }}>{T('n1AjouteDesCartes')}</div>
      <input ref={inputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={e => { onPick(e.target.files); e.target.value = '' }} />
      <input ref={binderRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { onBinderRecto(e.target.files); e.target.value = '' }} />
      <input ref={versoRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { onBinderVerso(e.target.files); e.target.value = '' }} />

      <div className="da-lot-box lot-src">
        <div className="lot-modes" role="radiogroup" aria-label={T('rangementDesPhotosChoisies')}>
          {([['alt', T('modeAlt')], ['split', T('tousLesRectosPuis')], ['single', T('modeSingle')]] as const).map(([m, l]) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)} disabled={running}>{l}</button>
          ))}
        </div>
        <div className="lot-cap">{T('commentSontRangeesLes')}</div>
        <div className="lot-tiles">
          <button type="button" onClick={() => inputRef.current?.click()} disabled={running}><b>🖼️</b>{T('choisirDesPhotos')}</button>
          <button type="button" onClick={() => setBurst(true)} disabled={running} title={T('laCameraResteOuverte')}><b>🎞️</b>Mode rafale</button>
          <button type="button" onClick={() => { setBinderOpen(true); binderRef.current?.click() }} disabled={running || binderBusy}><b>📖</b>{T('pageDeClasseurPhoto')}</button>
        </div>
        {(binderOpen || binder) && <div className="lot-cap">{binderMsg || T('photographieUnePageDe')}</div>}
        {(binderOpen || binder) && <div className="lot-binder">
          <label>Disposition
            <select aria-label={T('dispositionDeLaPage')} value={gridSel} onChange={e => changeGrid(e.target.value)} disabled={running || binderBusy}>
              <option value="auto">Automatique</option>
              {GRIDS.map(g => <option key={g} value={g}>{g.split('x').reverse().join(' × ')}</option>)}
            </select>
          </label>
          {binder && <button type="button" className="da-confirm-btn" onClick={() => versoRef.current?.click()} disabled={!canVerso} title={binder.B ? T('versoDejaAjoute') : T('photoDeLaMeme')}>↩︎ {binder.B ? T('versoAjoute') : T('ajouterLeVersoDe')}</button>}
        </div>}
      </div>
      {binder && (
        <details style={{ margin: '10px 0' }}>
          <summary style={{ cursor: 'pointer', fontSize: 13 }} className="da-lot-link">{T('voirLesCartesReperees')}</summary>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>{[binder.A.overlay, ...(binder.B ? [binder.B.overlay] : [])].map((u, i) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={i} src={u} alt={i ? T('detectionVerso') : T('detectionRecto')} style={{ maxWidth: 320, width: '100%', border: '1px solid #3a4a8a' }} />)}</div>
        </details>
      )}

      {entries.length > 0 && (
        <>
        <div className="da-lot-label" style={{ marginTop: 18 }}>{T('pourToutesLesCartes')}</div>
        <div className="da-lot-box lot-set" style={{ pointerEvents: running ? 'none' : undefined, opacity: running ? 0.6 : 1 }}>
          <div>
            <div className="lot-fl">Collection</div>
            <CollectionTagSelect userId={ownerId} value={collectionTag} onChange={setCollectionTag} />
          </div>
          <div>
            <div className="lot-fl">{T('typeDeCartes')}</div>
            <select value={lotJeu} onChange={e => setLotJeu(e.target.value)} disabled={running}>
              <option value="">🏀 Sport</option>
              {TCG_GAMES.map(g => <option key={g.id} value={g.id}>{g.emoji} {g.label}</option>)}
            </select>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="lot-sw">
            <span className="lot-sw-t"><b>🏷️ {T('saleTrade')}</b></span>
            <input type="checkbox" role="switch" checked={forSale} onChange={e => setForSale(e.target.checked)} disabled={running} />
            <i aria-hidden="true" />
          </label>
          {forSale && <input className="lot-sw-price" inputMode="decimal" aria-label={T('samePrice')} placeholder={T('samePrice')} value={lotPrice} onChange={e => setLotPrice(e.target.value.replace(/[^0-9.,]/g, ''))} disabled={running} />}
          </div>
        </div>

          <div className="da-lot-label" style={{ marginTop: 18 }}>{T('n2VerifieLaListe')}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--text2, #666)' }}>{T('entriesN', { n: entries.length, max: MAX_CARDS })}{skippedN ? ` · ${T('skippedN', { n: skippedN })}` : ''}</span>
            {idle && <button type="button" className="da-lot-link" onClick={clearAll}>Tout effacer</button>}
          </div>
          <label className="da-lot-ai" style={{ marginTop: 0 }}><input type="checkbox" checked={autoCorners} onChange={e => setAutoCorners(e.target.checked)} disabled={running} /> {T('recadrerAutomatiquementLesPhotos')}</label>
          <label className="da-lot-ai"><input type="checkbox" checked={review} onChange={e => { setReview(e.target.checked); try { localStorage.setItem('lotReview', e.target.checked ? '1' : '0') } catch {} }} disabled={running} /> {T('reviewFirst')}</label>
          <label className="da-lot-ai"><input type="checkbox" checked={useAI} onChange={e => setUseAI(e.target.checked)} disabled={running} /> {T('identifierLesCartesAvec')}</label>
        </>
      )}

      {entries.length > 0 && hintOpen && (
        <div className="lot-hint">
          <div><b>💡 {T('hintTitle')}</b><button type="button" aria-label="✕" onClick={() => { setHintOpen(false); try { localStorage.setItem('lotHintOff', '1') } catch {} }}>✕</button></div>
          <p>🏷️ {T('hintBubble')}</p>
          <p>👆 {T('hintRow')}</p>
        </div>
      )}

      <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
        {entries.map((e, i) => {
          const st = status[e.id]
          const over = isOver(st?.s)
          return (
            <div key={e.id} className={'da-lot-row' + (st?.s === 'error' ? ' err' : '') + (e.skip ? ' skip' : '')}>
              <div className="da-lot-num">{i + 1}</div>
              <div className="da-lot-photos">
                <figure><img src={e.recto.url} loading="lazy" decoding="async" alt={T('carteRecto', { v0: i + 1 })} className={st && (st.s === 'upload' || st.s === 'scan' || st.s === 'detect') ? 'busy' : undefined} />{badge(st?.s)}<figcaption>{T('recto')}{(e.src?.recto || e.rawRecto) && idle && !over && <> · <button type="button" className="da-lot-link" onClick={() => openEditor(e.id, 'recto')}>{T('corners')}</button></>}</figcaption></figure>
                {e.verso ? <figure><img src={e.verso.url} loading="lazy" decoding="async" alt={T('carteVerso', { v0: i + 1 })} /><figcaption>{T('verso')}{(e.src?.verso || e.rawVerso) && idle && !over && <> · <button type="button" className="da-lot-link" onClick={() => openEditor(e.id, 'verso')}>{T('corners')}</button></>}</figcaption></figure> : <figure className="empty"><div>{T('pasDeVerso')}</div></figure>}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{st?.nom || T('carte', { v0: i + 1 })}</div>
                <div style={{ fontSize: 13, color: st?.s === 'error' ? '#ff8a8a' : st?.s === 'done' ? '#3ddc97' : 'var(--text2, #666)' }}>{e.skip && !st ? T('ignoree') : st ? (st.s === 'error' ? T('echec3', { v0: st.msg }) : label[st.s]) : label.wait}</div>
                {st?.s === 'error' && idle && <button type="button" className="da-confirm-btn primary" style={{ marginTop: 6, padding: '6px 12px', fontSize: 13 }} onClick={() => run(e.id)}>{T('reessayerCetteCarte')}</button>}
                {st?.s === 'ready' && !st.nom && <span className="lot-ia todo">! {T('toComplete')}</span>}
                {st?.info && <div className="lot-info">{st.info}</div>}
                {over && st?.id && <button type="button" className="lot-pen" title={T('checkEdit')} aria-label={T('checkEdit')} onClick={() => { setReviewStart(st.id); setReviewOpen(true) }}>✎</button>}
                {st?.s === 'ready' && idle && <button type="button" className="lot-pen" title={T('checkEdit')} aria-label={T('checkEdit')} onClick={() => setEditId(e.id)}>✎</button>}
                {e.det === 'pending' && !over && <div style={{ fontSize: 12, color: 'var(--text2, #666)', marginTop: 4 }}>Recadrage en cours…</div>}
                {(e.check?.recto || e.check?.verso) && !over && (
                  <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ background: '#c98a12', color: '#fff', fontSize: 11, fontWeight: 800, padding: '3px 8px', letterSpacing: '.04em', textTransform: 'uppercase' }}>{T('recadrageAVerifier')}</span>
                    {idle && <button type="button" className="da-confirm-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => openEditor(e.id, e.check?.recto ? 'recto' : 'verso')}>{T('reglerLesCoins')}</button>}
                  </div>
                )}
                {e.weak && !over && <label className="da-lot-warn"><input type="checkbox" checked={!e.skip} onChange={() => toggleSkip(e.id)} disabled={running} /> {T('emplacementEstimePochetteVide')}</label>}
              </div>
              {idle && !over && (
                <div className="da-lot-actions">
                {(() => {
                    const sl = cardSell[e.id], on = sl ? sl.on : forSale, price = sl ? sl.price : lotPrice
                    const tag = cardTag[e.id] === NONE ? T('aucuneCollection') : (cardTag[e.id] || collectionTag || T('aucuneCollection'))
                    return <button type="button" className={'lot-pill lot-coll' + (on ? ' sale' : '') + ((sl || cardTag[e.id]) ? ' own' : '')} onClick={() => setOptId(e.id)} aria-label={T('sheetTitle')}>{on ? '🏷️ ' + (parsePrice(price) != null ? price + ' €' : T('saleShort')) : '📁 ' + tag} ▾</button>
                  })()}
                  {e.verso && <button type="button" className="lot-swap" onClick={() => swap(e.id)} title={T('inverserRectoEtVerso')} aria-label={T('inverserRectoEtVerso')}><svg className="lot-swapico" viewBox="0 0 28 18" width="26" height="17" aria-hidden="true"><rect x="1" y="2" width="9" height="14" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" /><rect x="18" y="2" width="9" height="14" rx="1.5" fill="currentColor" fillOpacity=".35" stroke="currentColor" strokeWidth="1.4" /><path d="M12 6h4m-1.5-1.5L16 6l-1.5 1.5M16 12h-4m1.5-1.5L12 12l1.5 1.5" stroke="currentColor" fill="none" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg><span className="lot-bl">{T('swapShort')}</span></button>}
                  <button type="button" className="lot-rm" onClick={() => removeEntry(e.id)} title={T('retirerCetteCarte')} aria-label={T('retirerCetteCarte')}>✕</button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {editId !== null && readyRef.current.get(editId) && (() => {
        const rd = readyRef.current.get(editId)!
        const idx = entries.findIndex(x => x.id === editId) + 1
        const F = ({ l, k }: { l: string; k: string }) => <label className="lot-f"><span>{l}</span><input value={String(isTodoRow(rd.row[k]) && k === 'nom' ? '' : (rd.row[k] ?? ''))} onChange={ev => editReady(editId, { [k]: ev.target.value || (k === 'nom' ? 'Carte à compléter' : null) })} /></label>
        return (
          <div className="lot-sheet-bg" onClick={() => setEditId(null)}>
            <div className="lot-sheet" role="dialog" aria-label={T('editTitle')} onClick={ev => ev.stopPropagation()}>
              <div className="lot-sheet-h"><b>✏️ {T('carte', { v0: idx })} · {T('editTitle')}</b><button type="button" aria-label="✕" onClick={() => setEditId(null)}>✕</button></div>
              <F l={T('fPlayer')} k="nom" />
              <div className="lot-2c"><F l={T('fTeam')} k="equipe" /><F l={T('fYear')} k="annee" /><F l={T('fBrand')} k="marque" /><F l={T('fColl')} k="collection" /></div>
              <F l={T('fVari')} k="variation" />
              <div className="lot-2c"><F l={T('fNum')} k="card_number" /><F l={T('fPrint')} k="num" /></div>
              <div className="lot-chips">{([['rc', 'RC'], ['auto', 'AUTO'], ['patch', 'PATCH']] as const).map(([k, l]) => <button key={k} type="button" className={'lot-chip' + (rd.row[k] ? ' on' : '')} onClick={() => editReady(editId, { [k]: !rd.row[k] })}>{l}</button>)}</div>
              <button type="button" className="btn-main btn-primary" onClick={() => setEditId(null)}>{T('applyBtn')}</button>
            </div>
          </div>
        )
      })()}

      {optId !== null && (() => {
        const e = entries.find(x => x.id === optId); if (!e) return null
        const idx = entries.findIndex(x => x.id === optId) + 1
        const sl = cardSell[optId], on = sl ? sl.on : forSale, price = sl ? sl.price : lotPrice
        const curTag = cardTag[optId] || ''
        return (
          <div className="lot-sheet-bg" onClick={() => setOptId(null)}>
            <div className="lot-sheet" role="dialog" aria-label={T('sheetTitle')} onClick={ev => ev.stopPropagation()}>
              <div className="lot-sheet-h"><b>⚙️ {T('carte', { v0: idx })} · {T('sheetTitle')}</b><button type="button" aria-label="✕" onClick={() => setOptId(null)}>✕</button></div>
              <div className="lot-lab">{T('sheetColl')}</div>
              <select aria-label={T('sheetColl')} value={curTag} onChange={ev => setCardTag(m => { const n = { ...m }; if (ev.target.value === '') delete n[optId]; else n[optId] = ev.target.value; return n })}>
                <option value="">{collectionTag ? T('leLot', { v0: collectionTag }) : T('aucuneLeLot')}</option>
                <option value={NONE}>{T('aucuneCollection')}</option>
                {tagOptions.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <div className="lot-lab">{T('sheetSale')}</div>
              <div className="lot-seg">
                <button type="button" className={!on ? 'on' : ''} onClick={() => setCardSell(m => ({ ...m, [optId]: { on: false, price: '' } }))}>📦 {T('collOnly')}</button>
                <button type="button" className={on ? 'on sale' : ''} onClick={() => setCardSell(m => ({ ...m, [optId]: { on: true, price: m[optId]?.price ?? lotPrice } }))}>🏷️ {T('saleTrade')}</button>
              </div>
              {on && <input inputMode="decimal" aria-label={T('priceOpt')} placeholder={T('priceOpt')} value={price} onChange={ev => setCardSell(m => ({ ...m, [optId]: { on: true, price: ev.target.value.replace(/[^0-9.,]/g, '') } }))} />}
              {(sl || curTag) && <button type="button" className="lot-link" onClick={() => { setCardSell(m => { const n = { ...m }; delete n[optId]; return n }); setCardTag(m => { const n = { ...m }; delete n[optId]; return n }) }}>↺ {T('backToLot')}</button>}
              <button type="button" className="btn-main btn-primary" onClick={() => setOptId(null)}>{T('applyBtn')}</button>
            </div>
          </div>
        )
      })()}

      {reviewOpen && <LotReview userId={ownerId} count={doneN} startId={reviewStart} onClose={() => { setReviewOpen(false); setReviewStart(undefined) }} />}
      {burst && <BurstCamera maxCards={Math.max(1, MAX_CARDS - entries.length)} onDone={onBurstDone} onClose={() => setBurst(false)} />}
      {editing && (() => { const ref = entries.find(x => x.id === editing.id)?.src?.[editing.side]; return ref ? <CornerEditor full={ref.full} quad={ref.quad} label={T('carte2', { v0: entries.findIndex(x => x.id === editing.id) + 1, v1: editing.side })} onSave={saveCorners} onCancel={() => setEditing(null)} /> : null })()}

      {entries.length > 0 && (
        <div className="da-sticky-actions" style={{ bottom: isAppUI ? NAV_TOTAL_HEIGHT_CSS : 0 }}>
          {!running && pendingN === 0 && doneN > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <b style={{ flex: 1, minWidth: 180 }}>{T('addedN', { n: doneN })}{todoN ? ` · ${T('ofWhichTodo', { n: todoN })}` : ''}{skippedN ? ` · ${T('skippedN', { n: skippedN })}` : ''}</b>
              <button type="button" className="da-confirm-btn primary" onClick={() => setReviewOpen(true)}>{T('verifierLesCartes')}</button>
              <Link href={`/galerie/${userId}`} className="da-confirm-btn" style={{ textDecoration: 'none' }}>{todoN ? T('voirMaGalerieEt') : T('voirMaGalerie')}</Link>
              <button type="button" className="da-confirm-btn" onClick={clearAll}>{T('ajouterDAutresCartes')}</button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              {running && <div className="da-lot-progress" role="progressbar" aria-valuemin={0} aria-valuemax={included.length} aria-valuenow={progN} aria-label={T('avancementDeLAjout')}><i style={{ width: `${Math.round((progN / Math.max(1, included.length)) * 100)}%` }} /></div>}
              {!running && doneN > 0 && <span style={{ fontSize: 13, flex: '1 1 100%' }}>{T('addedShort', { n: doneN })}{errN ? ` · ${T('failedN', { n: errN })}` : ''} · {T('remainingN', { n: pendingN })}</span>}
              {running && <button type="button" className="da-confirm-btn" onClick={() => { cancelRef.current = true }}>{T('arreter')}</button>}
              <button type="button" className="btn-main btn-primary" style={{ flex: 1 }} disabled={running || pendingN === 0} onClick={() => run()}>
                {running ? T('running', { a: progN, b: included.length })
                  : pendingN === 0 ? T('aucuneCarteAAjouter')
                  : (readToDoN > 0 && review) ? T('analyzeBtn', { n: readToDoN })
                  : errN > 0 ? (pendingN > errN ? T('retryAnd', { n: errN, p: pendingN }) : T('retryErr', { n: errN }))
                  : doneN > 0 ? T('resume', { n: pendingN })
                  : T(pendingN > 1 ? 'addManyBtn' : 'addOneBtn', { n: pendingN })}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
