'use client'
import { useEffect, useMemo, useState } from 'react'
import SpendingTracker, { type Budgets, NO_BUDGETS } from '@/components/SpendingTracker'
import { ActivityLog, Clock, DetailsPanel, EXTRA_CSS, Lightbox, MesAchatsSkeleton, PrefsModal, type Compare, type LogEvent } from '@/components/AchatExtras'
import { groupOrders, orderTotals } from '@/lib/achatsOrders'
import DataTable, { type Col } from '@/components/DataTable'
import { askConfirm } from '@/components/ConfirmHost'
import { findMatch, indexCartes, matchesQuery, rappels, statutOf, STATUT_COLOR, statutLabel, trackingUrl, type CarteLite, type Statut } from '@/lib/achatsUi'
import type { AlertPrefs } from '@/lib/achatsAlertPrefs'
import { makeUseT } from '@/lib/i18nFeature'
import { useLang } from '@/lib/LangContext'
import { currentLocale } from '@/lib/uiLocale'

const useT = makeUseT({
  agoNever: ['jamais', 'never', 'nie', 'nunca', 'mai'],
  agoNow: ['à l’instant', 'just now', 'gerade eben', 'ahora mismo', 'proprio ora'],
  agoMin: ['il y a {m} min', '{m} min ago', 'vor {m} Min.', 'hace {m} min', '{m} min fa'],
  agoH: ['il y a {h} h', '{h} h ago', 'vor {h} Std.', 'hace {h} h', '{h} h fa'],
  agoD: ['il y a {d} j', '{d} d ago', 'vor {d} T.', 'hace {d} d', '{d} g fa'],
  purchase1: ['Achat', 'Purchase', 'Kauf', 'Compra', 'Acquisto'],
  articleP: ['Article {v0}', 'Item {v0}', 'Artikel {v0}', 'Artículo {v0}', 'Articolo {v0}'],
  sellerColon: ['Vendeur : {v0}', 'Seller: {v0}', 'Verkäufer: {v0}', 'Vendedor: {v0}', 'Venditore: {v0}'],
  estimated: ['Estimé', 'Estimated', 'Geschätzt', 'Estimado', 'Stimato'],
  stepBought: ['Acheté', 'Bought', 'Gekauft', 'Comprado', 'Acquistato'],
  stepPaid: ['Payé', 'Paid', 'Bezahlt', 'Pagado', 'Pagato'],
  stepReceived: ['Reçu', 'Received', 'Erhalten', 'Recibido', 'Ricevuto'],
  ebayLine: ['eBay · {v0} · mis à jour {v1}', 'eBay · {v0} · updated {v1}', 'eBay · {v0} · aktualisiert {v1}', 'eBay · {v0} · actualizado {v1}', 'eBay · {v0} · aggiornato {v1}'],
  linkedAccount: ['compte relié', 'linked account', 'verknüpftes Konto', 'cuenta vinculada', 'account collegato'],
  auctionOngoing: ['enchère en cours', 'auction in progress', 'laufende Auktion', 'subasta en curso', 'asta in corso'],
  auctionsOngoing: ['enchères en cours', 'auctions in progress', 'laufende Auktionen', 'subastas en curso', 'aste in corso'],
  orderImported: ['commande importée', 'order imported', 'Bestellung importiert', 'pedido importado', 'ordine importato'],
  ordersImported: ['commandes importées', 'orders imported', 'Bestellungen importiert', 'pedidos importados', 'ordini importati'],
  searchEverywhere: ['Rechercher partout : carte, joueur, vendeur, étiquette, note…', 'Search everywhere: card, player, seller, tag, note…', 'Überall suchen: Karte, Spieler, Verkäufer, Tag, Notiz…', 'Buscar en todo: carta, jugador, vendedor, etiqueta, nota…', 'Cerca ovunque: carta, giocatore, venditore, etichetta, nota…'],
  searchAria: ['Rechercher dans mes achats, enchères et articles suivis', 'Search my purchases, auctions and followed items', 'In meinen Käufen, Auktionen und beobachteten Artikeln suchen', 'Buscar en mis compras, subastas y artículos seguidos', 'Cerca nei miei acquisti, aste e articoli seguiti'],
  searchCount: ['{a} achat(s) · {b} enchère(s) · {c} article(s) suivi(s)', '{a} purchase(s) · {b} auction(s) · {c} followed item(s)', '{a} Käufe · {b} Auktionen · {c} beobachtete Artikel', '{a} compra(s) · {b} subasta(s) · {c} artículo(s) seguido(s)', '{a} acquisti · {b} aste · {c} articoli seguiti'],
  bids1: ['{v0} enchère', '{v0} bid', '{v0} Gebot', '{v0} puja', '{v0} offerta'],
  bidsN: ['{v0} enchères', '{v0} bids', '{v0} Gebote', '{v0} pujas', '{v0} offerte'],
  limitLine: ['{v0} % de ta limite ({v1})', '{v0}% of your limit ({v1})', '{v0} % deines Limits ({v1})', '{v0} % de tu límite ({v1})', '{v0}% del tuo limite ({v1})'],
  limitWarn: [' · attention', ' · careful', ' · Vorsicht', ' · atención', ' · attenzione'],
  limitReached: [' · limite atteinte', ' · limit reached', ' · Limit erreicht', ' · límite alcanzado', ' · limite raggiunto'],
  setLimit: ['Fixer ma limite (alerte à 90 %)', 'Set my limit (alert at 90%)', 'Mein Limit festlegen (Warnung bei 90 %)', 'Fijar mi límite (alerta al 90 %)', 'Imposta il mio limite (avviso al 90%)'],
  exAmount300: ['Ex. 300', 'E.g. 300', 'z. B. 300', 'Ej. 300', 'Es. 300'],
  exAmount250: ['Ex. 250', 'E.g. 250', 'z. B. 250', 'Ej. 250', 'Es. 250'],
  alertBelow: ['🔔 M’alerter sous un prix', '🔔 Alert me below a price', '🔔 Bei einem Preis darunter benachrichtigen', '🔔 Avisarme por debajo de un precio', '🔔 Avvisami sotto un prezzo'],
  noMatchQ: ['Aucun achat ne correspond à « {v0} ».', 'No purchase matches “{v0}”.', 'Kein Kauf passt zu „{v0}“.', 'Ninguna compra coincide con «{v0}».', 'Nessun acquisto corrisponde a «{v0}».'],
  noMatchFilters: ['Aucun achat ne correspond à ces filtres.', 'No purchase matches these filters.', 'Kein Kauf passt zu diesen Filtern.', 'Ninguna compra coincide con estos filtros.', 'Nessun acquisto corrisponde a questi filtri.'],
  bulkActions: ['Actions groupées', 'Bulk actions', 'Sammelaktionen', 'Acciones en lote', 'Azioni di gruppo'],
  selected1: ['{v0} sélectionné', '{v0} selected', '{v0} ausgewählt', '{v0} seleccionado', '{v0} selezionato'],
  selectedN: ['{v0} sélectionnés', '{v0} selected', '{v0} ausgewählt', '{v0} seleccionados', '{v0} selezionati'],
  tagPh: ['# étiquette', '# tag', '# Tag', '# etiqueta', '# etichetta'],
  tagAria: ['Étiquette à ajouter', 'Tag to add', 'Hinzuzufügendes Tag', 'Etiqueta que añadir', 'Etichetta da aggiungere'],
  eraseAll: ['Tout effacer', 'Erase everything', 'Alles löschen', 'Borrarlo todo', 'Cancella tutto'],
  modifier: ['{v0} : {v1} · modifier', '{v0}: {v1} · edit', '{v0}: {v1} · ändern', '{v0}: {v1} · editar', '{v0}: {v1} · modifica'],
  montantInvalide: ['Montant invalide', 'Invalid amount', 'Ungültiger Betrag', 'Importe no válido', 'Importo non valido'],
  commandeDeArticles: ['Commande de {v0} articles', 'Order of {v0} items', 'Bestellung mit {v0} Artikeln', 'Pedido de {v0} artículos', 'Ordine di {v0} articoli'],
  statut: ['Statut', 'Status', 'Status', 'Estado', 'Stato'],
  vendeur: ['Vendeur', 'Seller', 'Verkäufer', 'Vendedor', 'Venditore'],
  total: ['Total', 'Total', 'Gesamt', 'Total', 'Totale'],
  commandeDeArticles2: ['commande de {v0} articles', 'order of {v0} items', 'Bestellung mit {v0} Artikeln', 'pedido de {v0} artículos', 'ordine di {v0} articoli'],
  achat: ['Achat : {v0}', 'Purchase: {v0}', 'Kauf: {v0}', 'Compra: {v0}', 'Acquisto: {v0}'],
  paye: ['Payé : {v0}', 'Paid: {v0}', 'Bezahlt: {v0}', 'Pagado: {v0}', 'Pagato: {v0}'],
  expedie: ['Expédié : {v0}', 'Shipped: {v0}', 'Versendet: {v0}', 'Enviado: {v0}', 'Spedito: {v0}'],
  recu: ['Reçu : {v0}', 'Received: {v0}', 'Erhalten: {v0}', 'Recibido: {v0}', 'Ricevuto: {v0}'],
  cartesAjouteesATa: ['Cartes ajoutées à ta collection.', 'Cards added to your collection.', 'Karten zu deiner Sammlung hinzugefügt.', 'Cartas añadidas a tu colección.', 'Carte aggiunte alla tua collezione.'],
  carteAjouteeATa: ['Carte ajoutée à ta collection.', 'Card added to your collection.', 'Karte zu deiner Sammlung hinzugefügt.', 'Carta añadida a tu colección.', 'Carta aggiunta alla tua collezione.'],
  peutEtreDejaDans: ['⚠ Peut-être déjà dans ta collection :', '⚠ Possibly already in your collection:', '⚠ Möglicherweise schon in deiner Sammlung:', '⚠ Quizá ya esté en tu colección:', '⚠ Forse già nella tua collezione:'],
  dansTaWishlist: ['♥ Dans ta wishlist : {v0}', '♥ In your wishlist: {v0}', '♥ In deiner Wunschliste: {v0}', '♥ En tu wishlist: {v0}', '♥ Nella tua wishlist: {v0}'],
  ouvrir: ['Ouvrir', 'Open', 'Öffnen', 'Abrir', 'Apri'],
  voirLAnnonce: ['Voir l’annonce', 'View the listing', 'Anzeige ansehen', 'Ver el anuncio', 'Vedi l’annuncio'],
  suivreLeColis: ['Suivre le colis', 'Track the parcel', 'Paket verfolgen', 'Seguir el paquete', 'Segui il pacco'],
  marqueCommeRecu: ['Marqué comme reçu.', 'Marked as received.', 'Als erhalten markiert.', 'Marcado como recibido.', 'Segnato come ricevuto.'],
  marquerRecu: ['Marquer reçu', 'Mark received', 'Als erhalten markieren', 'Marcar como recibido', 'Segna come ricevuto'],
  maCollection: ['+ Ma collection ({v0})', '+ My collection ({v0})', '+ Meine Sammlung ({v0})', '+ Mi colección ({v0})', '+ La mia collezione ({v0})'],
  maCollection2: ['+ Ma collection', '+ My collection', '+ Meine Sammlung', '+ Mi colección', '+ La mia collezione'],
  fermer: ['Fermer', 'Close', 'Schließen', 'Cerrar', 'Chiudi'],
  details: ['Détails', 'Details', 'Details', 'Detalles', 'Dettagli'],
  supprimerCetAchatVinted: ['Supprimer cet achat Vinted ?', 'Delete this Vinted purchase?', 'Diesen Vinted-Kauf löschen?', '¿Eliminar esta compra de Vinted?', 'Eliminare questo acquisto Vinted?'],
  supprimer: ['Supprimer', 'Delete', 'Löschen', 'Eliminar', 'Elimina'],
  dontDePortUne: ['dont {v0} de port (une seule fois)', 'of which {v0} shipping (once)', 'davon {v0} Versand (einmalig)', 'de los cuales {v0} de envío (una sola vez)', 'di cui {v0} di spedizione (una sola volta)'],
  remiseDeLotSur: ['Remise de lot : −{v0} sur le prix des annonces', 'Bundle discount: −{v0} off the listing prices', 'Bundle-Rabatt: −{v0} auf die Anzeigenpreise', 'Descuento por lote: −{v0} sobre el precio de los anuncios', 'Sconto lotto: −{v0} sul prezzo degli annunci'],
  dontDouaneTaxesFrais: ['dont douane / taxes / frais : {v0}', 'of which customs / taxes / fees: {v0}', 'davon Zoll / Steuern / Gebühren: {v0}', 'de los cuales aduana / impuestos / gastos: {v0}', 'di cui dogana / tasse / spese: {v0}'],
  dePort: [' + {v0} de port', ' + {v0} shipping', ' + {v0} Versand', ' + {v0} de envío', ' + {v0} di spedizione'],
  acheteLe: [' · acheté le {v0}', ' · bought on {v0}', ' · gekauft am {v0}', ' · comprado el {v0}', ' · acquistato il {v0}'],
  etAutres: ['… et {v0} autres', '… and {v0} more', '… und {v0} weitere', '… y {v0} más', '… e altri {v0}'],
  expedie2: ['Expédié', 'Shipped', 'Versendet', 'Enviado', 'Spedito'],
  enAttenteDExpedition: ['En attente d’expédition', 'Awaiting shipment', 'Wartet auf Versand', 'En espera de envío', 'In attesa di spedizione'],
  expedition: ['Expédition', 'Shipping', 'Versand', 'Envío', 'Spedizione'],
  colisArrive: ['colis arrivé', 'parcel arrived', 'Paket angekommen', 'paquete llegado', 'pacco arrivato'],
  colis: ['Colis', 'Parcel', 'Paket', 'Paquete', 'Pacco'],
  numeroDeSuiviCopie: ['Numéro de suivi copié.', 'Tracking number copied.', 'Sendungsnummer kopiert.', 'Número de seguimiento copiado.', 'Numero di tracciamento copiato.'],
  copier: ['Copier', 'Copy', 'Kopieren', 'Copiar', 'Copia'],
  mesAchats: ['Mes achats', 'My purchases', 'Meine Käufe', 'Mis compras', 'I miei acquisti'],
  achatVinted: ['+ Achat Vinted', '+ Vinted purchase', '+ Vinted-Kauf', '+ Compra de Vinted', '+ Acquisto Vinted'],
  actualiserEbay: ['Actualiser eBay', 'Refresh eBay', 'eBay aktualisieren', 'Actualizar eBay', 'Aggiorna eBay'],
  deconnecterEbay: ['Déconnecter eBay', 'Disconnect eBay', 'eBay trennen', 'Desconectar eBay', 'Disconnetti eBay'],
  taConnexionAEbay: ['Ta connexion à eBay a expiré. Reconnecte ton compte pour reprendre la mise à jour.', 'Your eBay connection has expired. Reconnect your account to resume updating.', 'Deine eBay-Verbindung ist abgelaufen. Verbinde dein Konto erneut, um die Aktualisierung fortzusetzen.', 'Tu conexión con eBay ha caducado. Vuelve a conectar tu cuenta para reanudar la actualización.', 'La tua connessione a eBay è scaduta. Ricollega il tuo account per riprendere l’aggiornamento.'],
  derniereActualisation: ['Dernière actualisation : {v0}', 'Last refresh: {v0}', 'Letzte Aktualisierung: {v0}', 'Última actualización: {v0}', 'Ultimo aggiornamento: {v0}'],
  retrouveToutCeQue: ['Retrouve tout ce que tu achètes sur eBay', 'Find everything you buy on eBay', 'Finde alles, was du bei eBay kaufst', 'Encuentra todo lo que compras en eBay', 'Trova tutto ciò che acquisti su eBay'],
  relieTonCompteEbay: ['Relie ton compte eBay : tes enchères en cours, tes achats et les articles que tu suis arrivent ici tout seuls, avec les photos, le suivi des commandes et des alertes avant la fin d’une enchère.', 'Link your eBay account: your ongoing auctions, your purchases and the items you follow arrive here on their own, with photos, order tracking and alerts before an auction ends.', 'Verbinde dein eBay-Konto: Deine laufenden Auktionen, deine Käufe und die Artikel, die du beobachtest, erscheinen hier von selbst, mit Fotos, Bestellverfolgung und Benachrichtigungen vor dem Ende einer Auktion.', 'Vincula tu cuenta de eBay: tus subastas en curso, tus compras y los artículos que sigues llegan aquí solos, con fotos, seguimiento de pedidos y alertas antes del final de una subasta.', 'Collega il tuo account eBay: le tue aste in corso, i tuoi acquisti e gli articoli che segui arrivano qui da soli, con foto, tracciamento degli ordini e avvisi prima della fine di un’asta.'],
  redirectionVersEbay: ['Redirection vers eBay…', 'Redirecting to eBay…', 'Weiterleitung zu eBay…', 'Redirigiendo a eBay…', 'Reindirizzamento a eBay…'],
  connecterMonCompteEbay: ['Connecter mon compte eBay', 'Connect my eBay account', 'Mein eBay-Konto verbinden', 'Conectar mi cuenta de eBay', 'Collega il mio account eBay'],
  tuTeConnectesDirectement: ['Tu te connectes directement chez eBay : on ne voit jamais ton mot de passe.', 'You connect directly on eBay: we never see your password.', 'Du meldest dich direkt bei eBay an: Wir sehen dein Passwort nie.', 'Te conectas directamente en eBay: nunca vemos tu contraseña.', 'Ti colleghi direttamente su eBay: non vediamo mai la tua password.'],
  lectureSeuleMemorabiliusNe: ['Lecture seule : Memorabilius ne place aucune enchère et n’achète rien à ta place.', 'Read-only: Memorabilius places no bids and buys nothing for you.', 'Nur Lesezugriff: Memorabilius gibt keine Gebote ab und kauft nichts für dich.', 'Solo lectura: Memorabilius no hace ninguna puja ni compra nada por ti.', 'Sola lettura: Memorabilius non fa nessuna offerta e non acquista nulla al posto tuo.'],
  tuPeuxTeDeconnecter: ['Tu peux te déconnecter et effacer tes données à tout moment.', 'You can disconnect and erase your data at any time.', 'Du kannst die Verbindung jederzeit trennen und deine Daten löschen.', 'Puedes desconectarte y borrar tus datos en cualquier momento.', 'Puoi scollegarti e cancellare i tuoi dati in qualsiasi momento.'],
  depensesCeMoisCi: ['dépensés ce mois-ci', 'spent this month', 'diesen Monat ausgegeben', 'gastado este mes', 'speso questo mese'],
  aSurveiller: ['À surveiller', 'To watch', 'Im Blick behalten', 'A vigilar', 'Da tenere d’occhio'],
  voir: ['Voir', 'View', 'Ansehen', 'Ver', 'Vedi'],
  encheresEnCours: ['Enchères en cours', 'Ongoing auctions', 'Laufende Auktionen', 'Subastas en curso', 'Aste in corso'],
  enTete: ['En tête', 'Leading', 'Führend', 'En cabeza', 'In testa'],
  surencheri: ['Surenchéri', 'Outbid', 'Überboten', 'Superado', 'Superata'],
  achats: ['Achats', 'Purchases', 'Käufe', 'Compras', 'Acquisti'],
  cartes: ['▦ Cartes', '▦ Cards', '▦ Karten', '▦ Cartas', '▦ Carte'],
  terminer: ['Terminer', 'Done', 'Fertig', 'Terminar', 'Fine'],
  selectionner: ['Sélectionner', 'Select', 'Auswählen', 'Seleccionar', 'Seleziona'],
  aucunAchatPourL: ['Aucun achat pour l’instant', 'No purchases yet', 'Noch keine Käufe', 'Aún no hay compras', 'Ancora nessun acquisto'],
  ebayNeDonneQue: ['eBay ne donne que les 60 derniers jours à la première connexion : l’historique se construit ensuite au fil du temps. Tu peux aussi ajouter un achat Vinted.', 'eBay only provides the last 60 days on the first connection: the history then builds up over time. You can also add a Vinted purchase.', 'eBay liefert bei der ersten Verbindung nur die letzten 60 Tage: Der Verlauf baut sich danach mit der Zeit auf. Du kannst auch einen Vinted-Kauf hinzufügen.', 'eBay solo da los últimos 60 días en la primera conexión: el historial se va construyendo con el tiempo. También puedes añadir una compra de Vinted.', 'eBay fornisce solo gli ultimi 60 giorni alla prima connessione: la cronologia si costruisce poi nel tempo. Puoi anche aggiungere un acquisto Vinted.'],
  connecteEbayPourImporter: ['Connecte eBay pour importer tes achats automatiquement, ou ajoute un achat Vinted depuis une capture.', 'Connect eBay to import your purchases automatically, or add a Vinted purchase from a screenshot.', 'Verbinde eBay, um deine Käufe automatisch zu importieren, oder füge einen Vinted-Kauf per Screenshot hinzu.', 'Conecta eBay para importar tus compras automáticamente, o añade una compra de Vinted desde una captura.', 'Collega eBay per importare automaticamente i tuoi acquisti, oppure aggiungi un acquisto Vinted da uno screenshot.'],
  connecterEbay: ['Connecter eBay', 'Connect eBay', 'eBay verbinden', 'Conectar eBay', 'Collega eBay'],
  tout: ['Tout', 'All', 'Alle', 'Todo', 'Tutto'],
  aRecevoir: ['À recevoir', 'To receive', 'Zu erhalten', 'Por recibir', 'Da ricevere'],
  aPayer: ['À payer', 'To pay', 'Zu bezahlen', 'Por pagar', 'Da pagare'],
  terminees: ['Terminées', 'Completed', 'Abgeschlossen', 'Finalizadas', 'Completati'],
  toutesSources: ['Toutes sources', 'All sources', 'Alle Quellen', 'Todas las fuentes', 'Tutte le fonti'],
  trier: ['Trier', 'Sort', 'Sortieren', 'Ordenar', 'Ordina'],
  dateRecent: ['Date (récent)', 'Date (recent)', 'Datum (neueste)', 'Fecha (reciente)', 'Data (recente)'],
  prixDecroissant: ['Prix décroissant', 'Price descending', 'Preis absteigend', 'Precio descendente', 'Prezzo decrescente'],
  sousTonSeuil: ['Sous ton seuil', 'Below your threshold', 'Unter deiner Schwelle', 'Por debajo de tu umbral', 'Sotto la tua soglia'],
  journalDActivite: ['Journal d’activité', 'Activity log', 'Aktivitätsprotokoll', 'Registro de actividad', 'Registro attività'],
  toutSelectionner: ['Tout sélectionner', 'Select all', 'Alle auswählen', 'Seleccionar todo', 'Seleziona tutto'],
  etiquetteAjoutee: ['Étiquette ajoutée.', 'Tag added.', 'Tag hinzugefügt.', 'Etiqueta añadida.', 'Etichetta aggiunta.'],
  etiqueter: ['Étiqueter', 'Tag', 'Taggen', 'Etiquetar', 'Etichetta'],
  maCollection3: ['→ Ma collection', '→ My collection', '→ Meine Sammlung', '→ Mi colección', '→ La mia collezione'],
  annuler: ['Annuler', 'Cancel', 'Abbrechen', 'Cancelar', 'Annulla'],
  deconnecterEbay2: ['Déconnecter eBay ?', 'Disconnect eBay?', 'eBay trennen?', '¿Desconectar eBay?', 'Disconnettere eBay?'],
  memorabiliusNAuraPlus: ['Memorabilius n’aura plus accès à ton compte eBay. Tu peux garder l’historique de tes achats ou tout effacer.', 'Memorabilius will no longer have access to your eBay account. You can keep your purchase history or erase everything.', 'Memorabilius hat dann keinen Zugriff mehr auf dein eBay-Konto. Du kannst deinen Kaufverlauf behalten oder alles löschen.', 'Memorabilius ya no tendrá acceso a tu cuenta de eBay. Puedes conservar el historial de tus compras o borrarlo todo.', 'Memorabilius non avrà più accesso al tuo account eBay. Puoi conservare la cronologia dei tuoi acquisti o cancellare tutto.'],
  deconnecterGarderLHistorique: ['Déconnecter, garder l’historique', 'Disconnect, keep history', 'Trennen, Verlauf behalten', 'Desconectar y conservar el historial', 'Disconnetti, conserva la cronologia'],
})
type TFn = ReturnType<typeof useT>

// Affichage de « Mes achats » (sans logique réseau) : utilisé par /mes-achats et par la page de démonstration locale.
export type Conn = { statut: 'en_attente' | 'connecte' | 'expire'; ebay_user_id: string | null; derniere_synchro_at: string | null; derniere_erreur: string | null }
export type Row = {
  id: string; type: 'achat' | 'enchere' | 'suivi'; source?: 'ebay' | 'vinted'; item_id: string | null; transaction_id: string | null; titre: string | null; photo_url: string | null; photo_mini: string | null
  vendeur: string | null; vendeur_note: number | null; devise: string | null; prix: number | null; frais_port: number | null
  total_paye?: number | null; autres_frais?: number | null; order_id?: string | null
  prix_actuel: number | null; ma_mise_max: number | null; en_tete: boolean | null; nb_encheres: number | null
  fin_at: string | null; achete_at: string | null; paye_at: string | null; expedie_at: string | null
  lien: string | null; lien_commande: string | null
  // données perso (migration 20261104)
  suivi_numero?: string | null; transporteur?: string | null; notes?: string | null; tags?: string[] | null
  valeur_estimee?: number | null; limite_perso?: number | null; seuil_alerte?: number | null; recu_at?: string | null; carte_id?: string | null
}

const money = (v: number | null, devise: string | null) =>
  v === null ? '—' : v.toLocaleString(currentLocale(), { style: 'currency', currency: devise && devise.length === 3 ? devise : 'EUR' })
// Taux : euros pour 1 unité de la devise (ex. USD -> 0.92). Sans taux connu, on garde le prix d'origine.
export type Rates = Record<string, number> | null
const toEur = (v: number, devise: string | null, rates: Rates): number | null =>
  !devise || devise === 'EUR' ? v : rates?.[devise] ? v * rates[devise] : null
// Prix converti en euros (gros) + prix d'origine (petit) quand l'annonce n'est pas en euros.
function fmt(v: number | null, devise: string | null, rates: Rates): { main: string; sub: string | null } {
  if (v === null) return { main: '—', sub: null }
  const e = devise && devise !== 'EUR' ? toEur(v, devise, rates) : null
  return e === null ? { main: money(v, devise), sub: null } : { main: money(e, 'EUR'), sub: `${money(v, devise)} · converti` }
}
// Les liens suivent le site eBay de l'utilisateur (ebay.fr pour un francophone), pas celui de l'annonce.
const annonceUrl = (r: Row, tld: string) => (r.item_id ? `https://www.ebay.${tld}/itm/${r.item_id}` : r.lien)
const commandeUrl = (r: Row, tld: string) =>
  r.item_id && r.transaction_id ? `https://www.ebay.${tld}/vod/FetchOrderDetails?itemid=${r.item_id}&transid=${r.transaction_id}` : r.lien_commande
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(currentLocale(), { day: 'numeric', month: 'short' }) : '')
const ago = (iso: string | null, now: number, T: TFn) => {
  if (!iso) return T('agoNever')
  const m = Math.floor((now - new Date(iso).getTime()) / 60000)
  if (m < 1) return T('agoNow')
  if (m < 60) return T('agoMin', { m })
  const h = Math.floor(m / 60)
  return h < 24 ? T('agoH', { h }) : T('agoD', { d: Math.floor(h / 24) })
}
const clip = (t: string | null, n = 60, T: TFn) => (t && t.length > n ? t.slice(0, n - 1) + '…' : t || T('purchase1'))

function Photo({ r, onZoom }: { r: Row; onZoom?: () => void }) {
  const [src, setSrc] = useState(r.photo_url || r.photo_mini)
  if (!src) return <div className="ma-photo ma-nophoto" aria-hidden="true">🃏</div>
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`ma-photo${onZoom ? ' zoom' : ''}`} src={src} alt={r.titre || ''} loading="lazy" onClick={onZoom}
    onError={() => { if (src !== r.photo_mini && r.photo_mini) setSrc(r.photo_mini); else setSrc(null) }} />
}

// Étiquette de provenance : eBay ou Vinted
function SrcTag({ r }: { r: Row }) {
  const v = r.source === 'vinted'
  return <span className={`ma-src ${v ? 'vi' : 'eb'}`}>{v ? 'Vinted' : 'eBay'}</span>
}
const StatutTag = ({ s }: { s: Statut }) => <span className="ma-tag" style={{ background: STATUT_COLOR[s] }}>{statutLabel(s)}</span>

function Step({ done, label, sub }: { done: boolean; label: string; sub?: string }) {
  return (
    <div className={`ma-step${done ? ' done' : ''}`}>
      <i />
      <span>{label}{sub ? <em> · {sub}</em> : null}</span>
    </div>
  )
}

// Petit champ « montant » replié : limite perso d'une enchère, seuil d'alerte d'un article suivi.
function InlineAmount({ label, current, placeholder, onSave }: { label: string; current: number | null; placeholder: string; onSave: (v: number | null) => Promise<string | null> }) {
  const T = useT()
  const [open, setOpen] = useState(false)
  const [v, setV] = useState('')
  const [err, setErr] = useState<string | null>(null)
  if (!open) return <button type="button" className="ma-linkbtn" onClick={() => { setV(current !== null ? String(current) : ''); setErr(null); setOpen(true) }}>{current !== null ? T('modifier', { v0: label, v1: money(current, 'EUR') }) : label}</button>
  const save = async () => {
    const n = v.trim() === '' ? null : Number(v.replace(',', '.'))
    if (n !== null && (!Number.isFinite(n) || n < 0)) { setErr(T('montantInvalide')); return }
    const e = await onSave(n)
    if (e) setErr(e); else setOpen(false)
  }
  return (
    <span className="ma-inline">
      <input className="ma-det-in" style={{ width: 110 }} inputMode="decimal" autoFocus value={v} placeholder={placeholder} aria-label={label}
        onChange={e => setV(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setOpen(false) }} />
      <button type="button" className="ma-btn primary" style={{ padding: '5px 10px' }} onClick={save}>OK</button>
      <button type="button" className="ma-btn ghost" style={{ padding: '5px 10px' }} onClick={() => setOpen(false)}>×</button>
      {err && <span className="ma-meta" style={{ color: '#d6293e' }}>{err}</span>}
    </span>
  )
}

export type MesAchatsViewProps = {
  conn: Conn | null
  rows: Row[]
  busy: 'connect' | 'sync' | 'disconnect' | null
  msg: string | null
  now: number
  confirmOut: boolean
  onConnect: () => void
  onSync: () => void
  onAskDisconnect: () => void
  onDisconnect: (deleteData: boolean) => void
  onCancelDisconnect: () => void
  tld?: string          // site eBay de l'utilisateur : fr, de, com…
  rates?: Rates
  budgets?: Budgets
  onSaveBudgets?: (b: Budgets) => void
  onAddVinted?: () => void
  onDeleteVinted?: (id: string) => void
  userId?: string
  cartes?: CarteLite[]                  // collection du membre (détection de doublons)
  wishlist?: CarteLite[]                // wishlist du membre
  notifs?: Array<{ message: string; created_at: string }>   // alertes eBay reçues (journal)
  prefs?: AlertPrefs
  onSavePrefs?: (p: AlertPrefs) => void
  onPatch?: (ids: string[], patch: Record<string, unknown>) => Promise<string | null>
  onAddTags?: (ids: string[], tags: string[]) => Promise<string | null>
  onCollection?: (ids: string[]) => Promise<string | null>
  onCompare?: (titre: string) => Promise<Compare | null>
  loading?: boolean                     // chargement initial : squelette à la place de la page
}

type Filtre = 'tout' | 'arecevoir' | 'apayer' | 'terminees'
type Vue = 'cartes' | 'liste' | 'tableau'
const VUE_LS = 'memorabilius-vue-achats'

export default function MesAchatsView({
  conn, rows, busy, msg, now, confirmOut, onConnect, onSync, onAskDisconnect, onDisconnect, onCancelDisconnect, tld = 'fr', rates = null,
  budgets = NO_BUDGETS, onSaveBudgets, onAddVinted, onDeleteVinted, userId, cartes = [], wishlist = [], notifs = [], prefs, onSavePrefs,
  onPatch, onAddTags, onCollection, onCompare, loading = false,
}: MesAchatsViewProps) {
  const T = useT()
  const { lang } = useLang()
  const connected = conn?.statut === 'connecte'
  const hasData = connected || rows.length > 0
  const P = (v: number | null, d: string | null) => fmt(v, d, rates)

  const [q, setQ] = useState('')
  const [filtre, setFiltre] = useState<Filtre>('tout')
  const [srcF, setSrcF] = useState<'all' | 'ebay' | 'vinted'>('all')
  const [tri, setTri] = useState<'date' | 'prix' | 'vendeur'>('date')
  const [vue, setVue] = useState<Vue>(() => {
    try { const v = localStorage.getItem(VUE_LS); if (v === 'cartes' || v === 'liste' || v === 'tableau') return v } catch { /* sans stockage */ }
    return typeof window !== 'undefined' && window.innerWidth <= 520 ? 'liste' : 'cartes'
  })
  const [open, setOpen] = useState<string | null>(null)          // achat dont le panneau « Détails » est ouvert
  const [selMode, setSelMode] = useState(false)
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [bulkTag, setBulkTag] = useState('')
  const [lb, setLb] = useState<{ items: Array<{ src: string; title: string }>; start: number } | null>(null)
  const [prefsOpen, setPrefsOpen] = useState(false)
  const [note, setNote] = useState<{ text: string; ko?: boolean } | null>(null)
  const [working, setWorking] = useState<string | null>(null)

  useEffect(() => { try { localStorage.setItem(VUE_LS, vue) } catch { /* sans stockage */ } }, [vue])
  useEffect(() => { if (!note) return; const id = setTimeout(() => setNote(null), 6000); return () => clearTimeout(id) }, [note])

  const inQ = (r: Row) => matchesQuery(r, q)
  const encheres = rows.filter(r => r.type === 'enchere' && inQ(r)).sort((a, b) => (a.fin_at || '9').localeCompare(b.fin_at || '9'))
  const achatsAll = rows.filter(r => r.type === 'achat')
  const achatsQ = achatsAll.filter(inQ).sort((a, b) => (b.achete_at || '').localeCompare(a.achete_at || ''))
  const suivis = rows.filter(r => r.type === 'suivi' && inQ(r)).sort((a, b) => (a.fin_at || '9').localeCompare(b.fin_at || '9'))
  const nbEncheresAll = rows.filter(r => r.type === 'enchere').length

  // filtres + tri des achats
  const statutOfRow = (r: Row) => statutOf(r, now)
  const bySrc = achatsQ.filter(r => srcF === 'all' || (r.source || 'ebay') === srcF)
  const counts = {
    tout: bySrc.length,
    arecevoir: bySrc.filter(r => ['preparation', 'transit'].includes(statutOfRow(r))).length,
    apayer: bySrc.filter(r => statutOfRow(r) === 'apayer').length,
    terminees: bySrc.filter(r => statutOfRow(r) === 'recu').length,
  }
  const filtered = bySrc.filter(r => {
    const s = statutOfRow(r)
    return filtre === 'tout' || (filtre === 'arecevoir' && (s === 'preparation' || s === 'transit')) || (filtre === 'apayer' && s === 'apayer') || (filtre === 'terminees' && s === 'recu')
  })
  const gAmount = (g: Row[]) => {
    const r = g[0]
    const raw = g.length > 1 ? orderTotals(g).total : (r.total_paye ?? ((r.prix || 0) + (r.frais_port || 0) + (r.autres_frais || 0)))
    return toEur(raw, r.devise, rates) ?? raw
  }
  const groups = groupOrders(filtered)
  if (tri === 'prix') groups.sort((x, y) => gAmount(y) - gAmount(x))
  else if (tri === 'vendeur') groups.sort((x, y) => (x[0].vendeur || '~').localeCompare(y[0].vendeur || '~', 'fr'))

  const achatsCols: Col<Row[]>[] = [
    { key: 'date', label: 'Date', sort: g => g[0].achete_at || null, render: g => (g[0].achete_at ? day(g[0].achete_at) : '—') },
    { key: 'titre', label: 'Article', sort: g => (g[0].titre || '').toLowerCase(), render: g => <span>{g.length > 1 ? T('commandeDeArticles', { v0: g.length }) : (g[0].titre || '—')} <small style={{ opacity: .7 }}>· {g[0].source === 'vinted' ? 'Vinted' : 'eBay'}</small></span> },
    { key: 'statut', label: T('statut'), sort: g => statutLabel(statutOfRow(g[0])), render: g => statutLabel(statutOfRow(g[0])) },
    { key: 'vendeur', label: T('vendeur'), sort: g => (g[0].vendeur || '').toLowerCase() || null, render: g => g[0].vendeur || '—' },
    { key: 'total', label: T('total'), align: 'right', sort: g => gAmount(g), render: g => money(gAmount(g), 'EUR'), total: rows => money(rows.reduce((a, g) => a + gAmount(g), 0), 'EUR') },
  ]

  // doublons avec la collection et correspondances avec la wishlist (recherche par mots, sans réseau)
  const cIdx = useMemo(() => indexCartes(cartes), [cartes])
  const wIdx = useMemo(() => indexCartes(wishlist), [wishlist])
  const dups = useMemo(() => {
    const m = new Map<string, CarteLite>()
    if (!cIdx.length) return m
    for (const r of rows) { if (r.carte_id || !r.titre) continue; const c = findMatch(r.titre, cIdx); if (c) m.set(r.id, c) }
    return m
  }, [rows, cIdx])
  const wishes = useMemo(() => {
    const m = new Map<string, CarteLite>()
    if (!wIdx.length) return m
    for (const r of rows) { if (r.type === 'achat' || !r.titre) continue; const c = findMatch(r.titre, wIdx, 'auto'); if (c) m.set(r.id, c) }
    return m
  }, [rows, wIdx])

  const reminders = useMemo(() => rappels(rows, now), [rows, now, lang])

  // journal d'activité : événements des commandes + alertes reçues
  const events = ((): LogEvent[] => {
    const ev: LogEvent[] = []
    for (const g of groupOrders(achatsAll)) {
      const r = g[0], t = g.length > 1 ? T('commandeDeArticles2', { v0: g.length }) : clip(r.titre, 50, T)
      if (r.achete_at) ev.push({ t: new Date(r.achete_at).getTime(), icon: '🛒', texte: T('achat', { v0: t }) })
      if (r.paye_at && r.paye_at !== r.achete_at && Math.abs(new Date(r.paye_at).getTime() - new Date(r.achete_at || r.paye_at).getTime()) > 60000) ev.push({ t: new Date(r.paye_at).getTime(), icon: '💳', texte: T('paye', { v0: t }) })
      if (r.expedie_at) ev.push({ t: new Date(r.expedie_at).getTime(), icon: '📦', texte: T('expedie', { v0: t }) })
      if (r.recu_at) ev.push({ t: new Date(r.recu_at).getTime(), icon: '🏠', texte: T('recu', { v0: t }) })
    }
    for (const n of notifs) {
      const m = n.message
      ev.push({ t: new Date(n.created_at).getTime(), icon: /gagnée/i.test(m) ? '🏆' : /surench/i.test(m) ? '⚠️' : /limite/i.test(m) ? '📈' : /seuil/i.test(m) ? '📉' : /échapp|perdue/i.test(m) ? '💔' : '⏱', texte: m })
    }
    return ev.filter(e => Number.isFinite(e.t)).sort((a, b) => b.t - a.t).slice(0, 80)
  })()

  const run = async (key: string, fn: () => Promise<string | null>, ok: string) => {
    setWorking(key)
    try { const err = await fn(); setNote(err ? { text: err, ko: true } : { text: ok }) } finally { setWorking(null) }
  }
  const patch = (ids: string[], p: Record<string, unknown>) => (onPatch ? onPatch(ids, p) : Promise.resolve<string | null>('Indisponible.'))
  const addToCollection = (ids: string[]) => { if (onCollection) run('col-' + ids[0], () => onCollection(ids), ids.length > 1 ? T('cartesAjouteesATa') : T('carteAjouteeATa')) }

  const openLb = (list: Row[], start: number) => {
    const items = list.map(r => ({ src: r.photo_url || r.photo_mini || '', title: r.titre || '' })).filter(i => i.src)
    if (items.length) setLb({ items, start: Math.min(start, items.length - 1) })
  }
  const toggleSel = (g: Row[]) => setSel(prev => {
    const n = new Set(prev), ids = g.map(r => r.id), on = ids.every(i => n.has(i))
    ids.forEach(i => (on ? n.delete(i) : n.add(i)))
    return n
  })
  const selCount = groups.filter(g => g.every(r => sel.has(r.id))).length
  const selIds = [...sel]
  const leaveSel = () => { setSelMode(false); setSel(new Set()); setBulkTag('') }

  const paidEur = (g: Row[]) => gAmount(g)
  const gain = (g: Row[]) => {
    if (!g.every(r => r.valeur_estimee != null)) return null
    const est = g.reduce((a, r) => a + (r.valeur_estimee || 0), 0), paid = paidEur(g)
    return paid > 0 ? { est, diff: est - paid, pct: Math.round(((est - paid) / paid) * 100) } : null
  }
  const note$ = (r: Row, tone = 'dup') => {
    const d = dups.get(r.id), w = wishes.get(r.id)
    return (
      <>
        {d && userId && <div className={`ma-note ${tone}`}>{T('peutEtreDejaDans')} <a href={`/galerie/${userId}/editer/${d.id}`}>{d.nom}{d.annee ? ` (${d.annee})` : ''}</a></div>}
        {w && <div className="ma-note wish">{T('dansTaWishlist', { v0: w.nom })}</div>}
      </>
    )
  }

  // Un achat (ou une commande de plusieurs articles) : carte complète ou ligne compacte selon la vue.
  const purchase = (g: Row[]) => {
    const r = g[0], multi = g.length > 1
    const s = statutOf(r, now), t = multi ? orderTotals(g) : null
    const ids = g.map(x => x.id)
    const isOpen = open === r.id
    const checked = ids.every(i => sel.has(i))
    const gn = gain(g)
    const inColl = g.filter(x => x.carte_id).length
    const price = P(multi ? t!.total : (r.total_paye ?? r.prix), r.devise)
    const title = multi ? T('commandeDeArticles', { v0: g.length }) : r.titre
    const track = r.suivi_numero ? trackingUrl(r.transporteur || null, r.suivi_numero) : null
    const orderLink = commandeUrl(r, tld)
    // aussi en « préparation » : le vendeur n'a pas toujours déclaré l'expédition sur eBay alors que le colis est bien arrivé
    const canReceive = (s === 'transit' || s === 'preparation') && !!onPatch
    const links = (
      <>
        {!multi && annonceUrl(r, tld) && <a href={annonceUrl(r, tld)!} target="_blank" rel="noopener noreferrer">{vue === 'liste' ? T('ouvrir') : T('voirLAnnonce')}</a>}
        {s === 'recu' ? null : track ? <a href={track.url} target="_blank" rel="noopener noreferrer">Suivre chez {track.label}</a>
          : orderLink && (r.expedie_at || r.paye_at) && <a href={orderLink} target="_blank" rel="noopener noreferrer">{T('suivreLeColis')}</a>}
        {canReceive && <button type="button" className="ma-linkbtn" disabled={working === 'rec-' + r.id} onClick={() => run('rec-' + r.id, () => patch(ids, { recu: true }), T('marqueCommeRecu'))}>{T('marquerRecu')}</button>}
        {onCollection && (inColl === g.length && userId
          ? <a href={`/galerie/${userId}/editer/${g[0].carte_id}`}>✓ En collection</a>
          : <button type="button" className="ma-linkbtn" disabled={working === 'col-' + ids[0]} onClick={() => addToCollection(ids.filter((_, i) => !g[i].carte_id))}>{working === 'col-' + ids[0] ? 'Ajout…' : multi ? T('maCollection', { v0: g.length - inColl }) : T('maCollection2')}</button>)}
        {onPatch && <button type="button" className="ma-linkbtn" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.id)}>{isOpen ? T('fermer') : T('details')}</button>}
        {!multi && r.source === 'vinted' && onDeleteVinted && <button className="ma-del" onClick={async () => { if (await askConfirm(T('supprimerCetAchatVinted'), { danger: true, confirmLabel: T('supprimer') })) onDeleteVinted(r.id) }}>{T('supprimer')}</button>}
      </>
    )
    const tags = (g.flatMap(x => x.tags || []).filter((x, i, a) => a.indexOf(x) === i))
    const panel = isOpen && onPatch && (
      <DetailsPanel key={r.id} row={r} ids={ids} onPatch={patch} onClose={() => setOpen(null)} onCompare={onCompare}
        priceEur={multi ? null : (toEur(r.prix ?? 0, r.devise, rates) ?? r.prix)} />
    )
    const selBox = selMode && <input type="checkbox" className="ma-sel" aria-label={T('selectionner')} checked={checked} onChange={() => toggleSel(g)} />
    const lbList = g.filter(x => x.photo_url || x.photo_mini)

    if (vue === 'liste') {
      return (
        <article key={'l-' + r.id} className={`ma-row src-${r.source === 'vinted' ? 'vi' : 'eb'}`}>
          <div className="ma-row-main">
            {selBox}
            <div className="ma-row-photo"><Photo r={r} onZoom={lbList.length ? () => openLb(lbList, 0) : undefined} />{multi && <span className="ma-row-n">{g.length}</span>}</div>
            <div className="ma-rbody">
              <div className="ma-rtitle"><SrcTag r={r} />{title}</div>
              <div className="ma-rmeta"><StatutTag s={s} /> {r.achete_at ? day(r.achete_at) : ''}{r.vendeur ? ` · ${r.vendeur}` : ''}</div>
              {gn && <div className={`ma-gain ${gn.diff >= 0 ? 'up' : 'down'}`}>{gn.diff >= 0 ? '▲ +' : '▼ −'}{money(Math.abs(gn.diff), 'EUR')} ({gn.pct > 0 ? '+' : ''}{gn.pct} %)</div>}
            </div>
            <div className="ma-rprice">{price.main}</div>
          </div>
          {tags.length > 0 && <div className="ma-tags">{tags.map(x => <span key={x} className="ma-chip on">#{x}</span>)}</div>}
          {note$(r)}
          <div className="ma-ractions">{links}</div>
          {panel}
        </article>
      )
    }

    return (
      <article key={'c-' + r.id} className={`ma-card src-${r.source === 'vinted' ? 'vi' : 'eb'}${multi ? ' ma-order' : ''}`}>
        {selBox}
        {multi ? (
          <div className="ma-mosaic" aria-hidden={lbList.length ? undefined : true}>
            {g.slice(0, 4).map((x, i) => <Photo key={x.id} r={x} onZoom={lbList.length ? () => openLb(lbList, i) : undefined} />)}
          </div>
        ) : <Photo r={r} onZoom={lbList.length ? () => openLb(lbList, 0) : undefined} />}
        <div className="ma-body">
          <div className="ma-title"><SrcTag r={r} />{title}</div>
          <div className="ma-line">
            <span className="da-num ma-price">{price.main}</span>
            <StatutTag s={s} />
            {price.sub && <span className="ma-meta">{price.sub}</span>}
          </div>
          {multi ? (
            <>
              {t!.port !== null && <div className="ma-meta">{T('dontDePortUne', { v0: P(t!.port, r.devise).main })}</div>}
              {t!.remise !== null && <div className="ma-meta" style={{ color: '#1e9e57', fontWeight: 700 }}>{T('remiseDeLotSur', { v0: P(t!.remise, r.devise).main })}</div>}
              {t!.extra !== null && <div className="ma-meta">{T('dontDouaneTaxesFrais', { v0: P(t!.extra, r.devise).main })}</div>}
            </>
          ) : (
            <>
              <div className="ma-meta">{r.prix !== null && r.total_paye != null && r.total_paye !== r.prix ? T('articleP', { v0: P(r.prix, r.devise).main }) : ''}{r.frais_port !== null && r.frais_port > 0 ? T('dePort', { v0: P(r.frais_port, r.devise).main }) : ''}</div>
              {r.autres_frais != null && r.autres_frais > 0 && <div className="ma-meta">{T('dontDouaneTaxesFrais', { v0: P(r.autres_frais, r.devise).main })}</div>}
            </>
          )}
          <div className="ma-meta">{r.vendeur ? <>{T('sellerColon', { v0: r.vendeur })}{r.vendeur_note !== null ? ` (${r.vendeur_note.toLocaleString(currentLocale())})` : ''}</> : null}{r.achete_at ? T('acheteLe', { v0: day(r.achete_at) }) : ''}</div>
          {multi && (
            <ul className="ma-items">
              {g.slice(0, 12).map(x => <li key={x.id}>{annonceUrl(x, tld) ? <a href={annonceUrl(x, tld)!} target="_blank" rel="noopener noreferrer">{x.titre}</a> : x.titre}</li>)}
              {g.length > 12 && <li>{T('etAutres', { v0: g.length - 12 })}</li>}
            </ul>
          )}
          {gn && <div className={`ma-gain ${gn.diff >= 0 ? 'up' : 'down'}`}>{T('estimated')} {money(gn.est, 'EUR')} · {gn.diff >= 0 ? '▲ +' : '▼ −'}{money(Math.abs(gn.diff), 'EUR')} ({gn.pct > 0 ? '+' : ''}{gn.pct} %)</div>}
          {tags.length > 0 && <div className="ma-tags">{tags.map(x => <span key={x} className="ma-chip on">#{x}</span>)}</div>}
          {!multi && r.notes && <div className="ma-meta ma-notetxt">📝 {r.notes}</div>}
          {note$(r)}
          <div className="ma-steps">
            <Step done={!!r.achete_at} label={T('stepBought')} sub={day(r.achete_at)} />
            <Step done={!!r.paye_at} label={T('stepPaid')} sub={day(r.paye_at)} />
            <Step done={!!r.expedie_at || s === 'recu'} label={r.expedie_at || s === 'recu' ? T('expedie2') : r.paye_at ? T('enAttenteDExpedition') : T('expedition')} sub={[day(r.expedie_at), r.transporteur].filter(Boolean).join(' · ')} />
            <Step done={s === 'recu'} label={T('stepReceived')} sub={r.recu_at ? day(r.recu_at) : s === 'recu' ? T('colisArrive') : undefined} />
          </div>
          {r.suivi_numero && (
            <div className="ma-meta">📦 {r.transporteur || T('colis')} · <b>{r.suivi_numero}</b>{' '}
              <button type="button" className="ma-linkbtn" onClick={() => { try { navigator.clipboard?.writeText(r.suivi_numero!) ; setNote({ text: T('numeroDeSuiviCopie') }) } catch { /* presse-papiers indisponible */ } }}>{T('copier')}</button></div>
          )}
          <div className="ma-links">{links}</div>
        </div>
        {panel}
      </article>
    )
  }

  // Même calcul que le suivi « Dépenses » (SpendingTracker) : une commande = un seul achat, au total réellement payé
  // (port, frais et remise de lot compris), mois en heure locale. Avant, chaque article était additionné
  // séparément (port compté plusieurs fois sur les commandes multi-articles) -> chiffre plus élevé que le suivi.
  const nowD = new Date(now)
  const spent = groupOrders(achatsAll.filter(a => a.achete_at)).filter(g => {
    const d = new Date(g[0].achete_at!)
    return d.getFullYear() === nowD.getFullYear() && d.getMonth() === nowD.getMonth()
  }).reduce<Record<string, number>>((acc, g) => {
    const a = g[0]
    const total = g.length > 1 ? orderTotals(g).total : (a.total_paye ?? ((a.prix || 0) + (a.frais_port || 0) + (a.autres_frais || 0)))
    const e = toEur(total, a.devise, rates)
    const d = e === null ? (a.devise || 'EUR') : 'EUR'
    acc[d] = (acc[d] || 0) + (e === null ? total : e)
    return acc
  }, {})
  // Évolution par rapport au mois dernier (en euros), seulement si les données remontent assez loin (eBay n'importe que ~60 jours au départ)
  const withDate = achatsAll.filter(x => x.achete_at)
  const prevStart = new Date(nowD.getFullYear(), nowD.getMonth() - 1, 1)
  const firstBuy = withDate.length ? Math.min(...withDate.map(x => new Date(x.achete_at!).getTime())) : null
  const prevEur = groupOrders(withDate).filter(g => {
    const d = new Date(g[0].achete_at!)
    return d.getFullYear() === prevStart.getFullYear() && d.getMonth() === prevStart.getMonth()
  }).reduce((acc, g) => {
    const a = g[0]
    const total = g.length > 1 ? orderTotals(g).total : (a.total_paye ?? ((a.prix || 0) + (a.frais_port || 0) + (a.autres_frais || 0)))
    return acc + (toEur(total, a.devise, rates) ?? 0)
  }, 0)
  const curEur = spent.EUR || 0
  const trend = firstBuy !== null && firstBuy <= prevStart.getTime() && prevEur > 0 ? Math.round(((curEur - prevEur) / prevEur) * 100) : null
  const spentLabel = Object.entries(spent).map(([d, v]) => money(v, d)).join(' + ') || money(0, 'EUR')
  const nbCmd = groupOrders(achatsAll).length
  const firstLoad = busy === 'sync' && rows.length === 0 && connected

  if (loading) {
    return (
      <div className="ma-wrap">
        <style>{CSS}</style>
        <style>{EXTRA_CSS}</style>
        <h1 style={{ margin: '0 0 20px', fontSize: 38 }}>{T('mesAchats')}</h1>
        <MesAchatsSkeleton />
      </div>
    )
  }

  return (
    <div className="ma-wrap">
      <style>{CSS}</style>
      <style>{EXTRA_CSS}</style>
      <div className="ma-head">
        <div>
          <h1 style={{ margin: 0, fontSize: 38 }}>{T('mesAchats')}</h1>
          {connected && <div className="ma-sub">{T('ebayLine', { v0: conn?.ebay_user_id || T('linkedAccount'), v1: ago(conn?.derniere_synchro_at || null, now, T) })}</div>}
        </div>
        <div className="ma-actions">
          {onAddVinted && <button className="ma-btn" onClick={onAddVinted}>{T('achatVinted')}</button>}
          {connected && <button className="ma-btn" disabled={busy !== null} onClick={onSync}>{busy === 'sync' ? 'Actualisation…' : T('actualiserEbay')}</button>}
          {prefs && onSavePrefs && <button className="ma-btn ghost" onClick={() => setPrefsOpen(true)}>🔔 Alertes</button>}
          {connected && <button className="ma-btn ghost" disabled={busy !== null} onClick={onAskDisconnect}>{T('deconnecterEbay')}</button>}
        </div>
      </div>

      {msg && <div className="ma-alert">{msg}</div>}
      {note && <div className={`ma-alert${note.ko ? '' : ' ok'}`} role="status">{note.text}</div>}
      {conn?.statut === 'expire' && <div className="ma-alert">{T('taConnexionAEbay')}</div>}
      {connected && conn?.derniere_erreur && !msg && <div className="ma-alert">{T('derniereActualisation', { v0: conn.derniere_erreur })}</div>}

      {!connected && (
        <div className="ma-hero">
          <h2 style={{ margin: '0 0 8px', fontSize: 26 }}>{T('retrouveToutCeQue')}</h2>
          <p style={{ margin: '0 0 18px', color: 'var(--text2)', lineHeight: 1.55 }}>
            {T('relieTonCompteEbay')}
          </p>
          <button className="ma-btn primary" disabled={busy === 'connect'} onClick={onConnect}>
            {busy === 'connect' ? T('redirectionVersEbay') : conn?.statut === 'expire' ? 'Reconnecter eBay' : T('connecterMonCompteEbay')}
          </button>
          <ul className="ma-points">
            <li>{T('tuTeConnectesDirectement')}</li>
            <li>{T('lectureSeuleMemorabiliusNe')}</li>
            <li>{T('tuPeuxTeDeconnecter')}</li>
          </ul>
        </div>
      )}

      {hasData && firstLoad && <MesAchatsSkeleton />}

      {hasData && !firstLoad && (
        <>
          <div className="ma-stats">
            <div><span className="da-num">{nbEncheresAll}</span><small>{T(nbEncheresAll > 1 ? 'auctionsOngoing' : 'auctionOngoing')}</small></div>
            <div><span className="da-num">{nbCmd}</span><small>{T(nbCmd > 1 ? 'ordersImported' : 'orderImported')}</small></div>
            <div><span className="da-num">{spentLabel}</span><small>{T('depensesCeMoisCi')}</small>{trend !== null && <small className={`ma-trend ${trend > 0 ? 'up' : trend < 0 ? 'down' : ''}`}>{trend > 0 ? '▲ +' : trend < 0 ? '▼ −' : '= '}{Math.abs(trend)} % vs mois dernier</small>}</div>
          </div>

          <input className="ma-search" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={T('searchEverywhere')} aria-label={T('searchAria')} />
          {q.trim() && <div className="ma-meta" style={{ margin: '-4px 0 12px' }}>{T('searchCount', { a: achatsQ.length, b: encheres.length, c: suivis.length })}</div>}

          {!q.trim() && reminders.length > 0 && (
            <section>
              <h2 className="ma-h2">{T('aSurveiller')}</h2>
              <div className="ma-remind">
                {reminders.slice(0, 6).map(m => (
                  <div key={m.id} className={`ma-rem ${m.kind}`}>
                    <span aria-hidden="true" className="ma-rem-ico">{m.kind === 'paiement' ? '💳' : m.kind === 'nonexp' ? '📭' : '🚚'}</span>
                    <div className="ma-rem-t"><b>{m.texte}</b><small>{m.sous}</small></div>
                    {m.kind === 'transit' && onPatch && <button type="button" className="ma-linkbtn" onClick={() => run('rem-' + m.id, () => patch([m.row.id], { recu: true }), T('marqueCommeRecu'))}>{T('marquerRecu')}</button>}
                    {commandeUrl(m.row, tld) && <a className="ma-linkbtn" href={commandeUrl(m.row, tld)!} target="_blank" rel="noopener noreferrer">{T('voir')}</a>}
                  </div>
                ))}
                {reminders.length > 6 && <div className="ma-meta">… et {reminders.length - 6} autre{reminders.length - 6 > 1 ? 's' : ''}</div>}
              </div>
            </section>
          )}

          {onSaveBudgets && <SpendingTracker rows={rows} rates={rates} budgets={budgets} onSaveBudgets={onSaveBudgets} />}

          {encheres.length > 0 && (
            <section>
              <h2 className="ma-h2">{T('encheresEnCours')}</h2>
              <div className="ma-grid">
                {encheres.map(r => {
                  const lim = r.limite_perso ?? r.ma_mise_max
                  const limPct = lim && r.prix_actuel !== null ? r.prix_actuel / lim : null
                  const lbL = [r].filter(x => x.photo_url || x.photo_mini)
                  return (
                    <article key={r.id} className="ma-card src-eb">
                      <Photo r={r} onZoom={lbL.length ? () => openLb(lbL, 0) : undefined} />
                      <div className="ma-body">
                        <div className="ma-title"><SrcTag r={r} />{r.titre}</div>
                        <div className="ma-line">
                          <span className="da-num ma-price">{P(r.prix_actuel, r.devise).main}</span>{P(r.prix_actuel, r.devise).sub && <span className="ma-meta">{P(r.prix_actuel, r.devise).sub}</span>}
                          {r.en_tete === true && <span className="ma-tag ok">{T('enTete')}</span>}
                          {r.en_tete === false && <span className="ma-tag ko">{T('surencheri')}</span>}
                        </div>
                        <div className="ma-meta">
                          {r.ma_mise_max !== null && <>Ma mise max : {P(r.ma_mise_max, r.devise).main} ·</>}
                          {r.nb_encheres !== null && <>{T(r.nb_encheres > 1 ? 'bidsN' : 'bids1', { v0: r.nb_encheres })}</>}
                        </div>
                        {r.fin_at && <Clock fin={r.fin_at} now={now} />}
                        {limPct !== null && lim && (
                          <div className={`ma-lim${limPct >= 1 ? ' over' : limPct >= 0.9 ? ' warn' : ''}`}>
                            <div className="ma-timebar"><i className={limPct >= 1 ? 'r' : limPct >= 0.9 ? 'o' : 'b'} style={{ width: `${Math.min(100, limPct * 100)}%` }} /></div>
                            <div className="ma-meta">{T('limitLine', { v0: Math.round(limPct * 100), v1: P(lim, r.devise).main })}{limPct >= 0.9 && limPct < 1 ? T('limitWarn') : limPct >= 1 ? T('limitReached') : ''}</div>
                          </div>
                        )}
                        {note$(r)}
                        <div className="ma-links">
                          {annonceUrl(r, tld) && <a href={annonceUrl(r, tld)!} target="_blank" rel="noopener noreferrer">{T('voirLAnnonce')}</a>}
                          {onPatch && <InlineAmount label={T('setLimit')} current={r.limite_perso ?? null} placeholder={T('exAmount300')} onSave={v => patch([r.id], { limite_perso: v })} />}
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          )}

          <section>
            <div className="ma-sec-head">
              <h2 className="ma-h2" style={{ margin: 0 }}>{T('achats')}</h2>
              {achatsAll.length > 0 && (
                <div className="ma-toolbar">
                  <div className="ma-seg" role="group" aria-label="Affichage">
                    <button type="button" className={vue === 'cartes' ? 'on' : ''} aria-pressed={vue === 'cartes'} onClick={() => setVue('cartes')}>{T('cartes')}</button>
                    <button type="button" className={vue === 'liste' ? 'on' : ''} aria-pressed={vue === 'liste'} onClick={() => setVue('liste')}>☰ Liste</button>
                    <button type="button" className={vue === 'tableau' ? 'on' : ''} aria-pressed={vue === 'tableau'} onClick={() => setVue('tableau')}>☷ Tableau</button>
                  </div>
                  {(onCollection || onAddTags) && <button type="button" className={`ma-btn${selMode ? ' primary' : ' ghost'}`} style={{ padding: '7px 12px' }} onClick={() => (selMode ? leaveSel() : setSelMode(true))}>{selMode ? T('terminer') : T('selectionner')}</button>}
                </div>
              )}
            </div>

            {achatsAll.length === 0 ? (
              <div className="ma-empty ma-empty-rich">
                <div className="ma-empty-ico" aria-hidden="true">📦</div>
                <b>{T('aucunAchatPourL')}</b>
                <p>{connected ? T('ebayNeDonneQue') : T('connecteEbayPourImporter')}</p>
                <div className="ma-actions" style={{ justifyContent: 'center' }}>
                  {!connected && <button className="ma-btn primary" onClick={onConnect}>{T('connecterEbay')}</button>}
                  {connected && <button className="ma-btn" disabled={busy !== null} onClick={onSync}>{T('actualiserEbay')}</button>}
                  {onAddVinted && <button className="ma-btn" onClick={onAddVinted}>{T('achatVinted')}</button>}
                </div>
              </div>
            ) : (
              <>
                <div className="ma-filters">
                  {([['tout', T('tout')], ['arecevoir', T('aRecevoir')], ['apayer', T('aPayer')], ['terminees', T('terminees')]] as const).map(([k, l]) => (
                    <button key={k} type="button" className={`ma-fchip${filtre === k ? ' on' : ''}`} aria-pressed={filtre === k} onClick={() => setFiltre(k)}>{l} · {counts[k]}</button>
                  ))}
                  <span className="ma-fsep" />
                  {(['all', 'ebay', 'vinted'] as const).map(k => (
                    <button key={k} type="button" className={`ma-fchip${srcF === k ? ' on' : ''}`} aria-pressed={srcF === k} onClick={() => setSrcF(k)}>{k === 'all' ? T('toutesSources') : k === 'ebay' ? 'eBay' : 'Vinted'}</button>
                  ))}
                  <label className="ma-sort">{T('trier')}
                    <select value={tri} onChange={e => setTri(e.target.value as typeof tri)}>
                      <option value="date">{T('dateRecent')}</option><option value="prix">{T('prixDecroissant')}</option><option value="vendeur">{T('vendeur')}</option>
                    </select>
                  </label>
                </div>
                {groups.length === 0 && <div className="ma-empty">{q.trim() ? T('noMatchQ', { v0: q }) : T('noMatchFilters')}</div>}
                {vue === 'tableau'
                  ? (groups.length > 0 && <DataTable<Row[]> caption={T('mesAchats')} rows={groups} rowKey={g => g[0].id} defaultSort={{ key: 'date', dir: 'desc' }} cols={achatsCols} />)
                  : <div className={vue === 'liste' ? 'ma-list' : 'ma-grid'}>{groups.map(purchase)}</div>}
              </>
            )}
          </section>

          {suivis.length > 0 && (
            <section>
              <h2 className="ma-h2">Articles suivis</h2>
              <div className="ma-grid">
                {suivis.map(r => {
                  const under = r.seuil_alerte != null && r.prix_actuel !== null && r.prix_actuel <= r.seuil_alerte
                  const lbL = [r].filter(x => x.photo_url || x.photo_mini)
                  return (
                    <article key={r.id} className="ma-card src-eb">
                      <Photo r={r} onZoom={lbL.length ? () => openLb(lbL, 0) : undefined} />
                      <div className="ma-body">
                        <div className="ma-title"><SrcTag r={r} />{r.titre}</div>
                        <div className="ma-line">
                          <span className="da-num ma-price">{P(r.prix_actuel, r.devise).main}</span>{P(r.prix_actuel, r.devise).sub && <span className="ma-meta">{P(r.prix_actuel, r.devise).sub}</span>}
                          {under && <span className="ma-tag ok">{T('sousTonSeuil')}</span>}
                        </div>
                        {r.fin_at && <Clock fin={r.fin_at} now={now} />}
                        {note$(r)}
                        <div className="ma-links">
                          {annonceUrl(r, tld) && <a href={annonceUrl(r, tld)!} target="_blank" rel="noopener noreferrer">{T('voirLAnnonce')}</a>}
                          {onPatch && <InlineAmount label={T('alertBelow')} current={r.seuil_alerte ?? null} placeholder={T('exAmount250')} onSave={v => patch([r.id], { seuil_alerte: v })} />}
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          )}

          <section>
            <h2 className="ma-h2">{T('journalDActivite')}</h2>
            <ActivityLog events={events} />
          </section>
        </>
      )}

      {selMode && (
        <div className="ma-bulk" role="region" aria-label={T('bulkActions')}>
          <b>{T(selCount > 1 ? 'selectedN' : 'selected1', { v0: selCount })}</b>
          <button type="button" className="ma-linkbtn" onClick={() => setSel(new Set(groups.flatMap(g => g.map(r => r.id))))}>{T('toutSelectionner')}</button>
          {onAddTags && (
            <>
              <input className="ma-det-in" style={{ width: 130 }} value={bulkTag} maxLength={24} placeholder={T('tagPh')} aria-label={T('tagAria')} onChange={e => setBulkTag(e.target.value)} />
              <button type="button" className="ma-btn" disabled={!selCount || !bulkTag.trim() || working === 'bulk-tag'} onClick={() => run('bulk-tag', () => onAddTags(selIds, [bulkTag]), T('etiquetteAjoutee')).then(() => setBulkTag(''))}>{T('etiqueter')}</button>
            </>
          )}
          {onCollection && <button type="button" className="ma-btn primary" disabled={!selCount || working === 'bulk-col'} onClick={() => run('bulk-col', () => onCollection(selIds.filter(id => !rows.find(r => r.id === id)?.carte_id)), T('cartesAjouteesATa'))}>{T('maCollection3')}</button>}
          <button type="button" className="ma-btn ghost" onClick={leaveSel}>{T('annuler')}</button>
        </div>
      )}

      {lb && <Lightbox items={lb.items} start={lb.start} onClose={() => setLb(null)} />}
      {prefsOpen && prefs && onSavePrefs && <PrefsModal prefs={prefs} onSave={onSavePrefs} onClose={() => setPrefsOpen(false)} />}

      {confirmOut && (
        <div className="ma-modal" role="dialog" aria-modal="true" onClick={onCancelDisconnect}>
          <div className="ma-modal-box" onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 8px', fontSize: 22 }}>{T('deconnecterEbay2')}</h3>
            <p style={{ margin: '0 0 16px', color: 'var(--text2)', lineHeight: 1.5 }}>{T('memorabiliusNAuraPlus')}</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="ma-btn" disabled={busy !== null} onClick={() => onDisconnect(false)}>{T('deconnecterGarderLHistorique')}</button>
              <button className="ma-btn danger" disabled={busy !== null} onClick={() => onDisconnect(true)}>{T('eraseAll')}</button>
              <button className="ma-btn ghost" onClick={onCancelDisconnect}>{T('annuler')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const CSS = `
.ma-wrap { max-width: 980px; margin: 36px auto 60px; padding: 0 16px; box-sizing: border-box; }
.ma-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; flex-wrap: wrap; margin-bottom: 20px; }
.ma-sub { color: var(--text2); font-size: 13px; margin-top: 4px; }
.ma-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.ma-btn { border: 3px solid var(--text); background: var(--bg2); color: var(--text); padding: 9px 16px; font: 800 12px system-ui, sans-serif; letter-spacing: .06em; text-transform: uppercase; cursor: pointer; border-radius: 0; }
.ma-btn:disabled { opacity: .55; cursor: default; }
.ma-btn.primary { background: #2f6bff; border-color: #2f6bff; color: #fff; padding: 13px 22px; }
.ma-btn.ghost { border-color: var(--border); color: var(--text2); }
.ma-btn.danger { border-color: #d6293e; color: #d6293e; }
.ma-alert { border-left: 5px solid #d6293e; background: var(--bg2); padding: 12px 14px; margin-bottom: 16px; font-size: 14px; }
.ma-alert.ok { border-left-color: #1e9e57; }
.ma-hero { border: 3px solid var(--border); background: var(--bg2); padding: 24px; }
.ma-points { margin: 18px 0 0; padding-left: 18px; color: var(--text2); font-size: 13px; line-height: 1.7; }
.ma-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 26px; }
.ma-stats > div { border: 3px solid var(--border); background: var(--bg2); padding: 12px 14px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ma-stats .da-num { font-size: 26px; line-height: 1.1; overflow-wrap: anywhere; }
.ma-stats small { color: var(--text2); font-size: 12px; }
.ma-h2 { font-size: 24px; margin: 28px 0 12px; font-family: 'Surfquest', Impact, 'Arial Narrow', sans-serif; font-weight: 400; text-transform: uppercase; letter-spacing: .02em; }
.ma-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 440px), 1fr)); gap: 12px; }
.ma-list { display: flex; flex-direction: column; gap: 8px; }
.ma-card { display: flex; flex-wrap: wrap; gap: 14px; border: 3px solid var(--border); background: var(--bg2); padding: 12px; min-width: 0; position: relative; }
.ma-card.src-eb, .ma-row.src-eb { border-left: 6px solid #2f6bff; } .ma-card.src-vi, .ma-row.src-vi { border-left: 6px solid #09b1ba; }
.ma-photo { width: 110px; height: 110px; flex-shrink: 0; object-fit: contain; background: var(--bg3); }
.ma-nophoto { display: flex; align-items: center; justify-content: center; font-size: 34px; }
.ma-body { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 5px; }
.ma-title { font-weight: 700; font-size: 14px; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ma-line { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.ma-price { font-size: 24px; }
.ma-meta { color: var(--text2); font-size: 12px; }
.ma-tag { font: 800 11px system-ui, sans-serif; letter-spacing: .05em; text-transform: uppercase; padding: 3px 8px; color: #fff; }
.ma-tag.ok { background: #1e9e57; } .ma-tag.ko { background: #d6293e; }
.ma-clock { font-size: 13px; font-weight: 700; color: var(--text2); }
.ma-clock.urgent { color: #d6293e; }
.ma-steps { display: flex; flex-direction: column; gap: 4px; margin-top: 2px; }
.ma-step { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--text3); }
.ma-step i { width: 10px; height: 10px; border: 2px solid var(--text3); flex-shrink: 0; }
.ma-step.done { color: var(--text); font-weight: 700; } .ma-step.done i { background: #1e9e57; border-color: #1e9e57; }
.ma-step em { font-style: normal; font-weight: 400; color: var(--text2); }
.ma-links { display: flex; gap: 14px; flex-wrap: wrap; align-items: center; margin-top: auto; padding-top: 4px; }
.ma-links a { font: 800 12px system-ui, sans-serif; letter-spacing: .05em; text-transform: uppercase; color: #2f6bff; text-decoration: none; }
.ma-links a:hover { text-decoration: underline; }
.ma-mosaic { width: 110px; height: 110px; flex-shrink: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 2px; background: var(--bg3); }
.ma-mosaic .ma-photo { width: 100%; height: 100%; }
.ma-items { margin: 2px 0 2px; padding-left: 16px; font-size: 12px; color: var(--text2); line-height: 1.5; max-height: 110px; overflow-y: auto; }
.ma-items a { color: inherit; text-decoration: none; } .ma-items a:hover { text-decoration: underline; }
.ma-del { background: none; border: 2px solid rgba(214, 41, 62, .55); padding: 5px 10px; font: 800 12px system-ui, sans-serif; letter-spacing: .05em; text-transform: uppercase; color: #ef6b78; cursor: pointer; margin-left: auto; }
.ma-del:hover { background: #b42318; border-color: #b42318; color: #fff; }
.ma-trend { display: block; margin-top: 2px; font-weight: 700; color: var(--text2, #aaa); }
.ma-trend.up { color: #ffb36b; }
.ma-trend.down { color: #6fe0a8; }
.ma-src { display: inline-block; font: 800 10px system-ui, sans-serif; letter-spacing: .06em; text-transform: uppercase; padding: 2px 6px; margin-right: 7px; vertical-align: 1px; color: #fff; }
.ma-src.eb { background: #2f6bff; } .ma-src.vi { background: #09b1ba; }
.ma-search { width: 100%; box-sizing: border-box; margin: 0 0 12px; padding: 11px 14px; border: 3px solid var(--border); background: var(--input-bg); color: var(--text); font: 600 14px system-ui, sans-serif; border-radius: 0; }
.ma-search:focus { outline: none; border-color: #2f6bff; }
.ma-empty { border: 3px dashed var(--border); padding: 22px; color: var(--text2); font-size: 14px; line-height: 1.5; }
.ma-empty-rich { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.ma-empty-rich p { margin: 0 0 10px; max-width: 480px; }
.ma-empty-rich b { color: var(--text); font-size: 18px; }
.ma-empty-ico { font-size: 44px; line-height: 1; }
.ma-modal { position: fixed; inset: 0; background: rgba(0,0,0,.55); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 1000; }
.ma-modal-box { background: var(--bg2); border: 3px solid var(--border); padding: 22px; max-width: 440px; width: 100%; max-height: 92vh; overflow-y: auto; }
.ma-sec-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; flex-wrap: wrap; margin: 28px 0 12px; }
.ma-toolbar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.ma-seg { display: inline-flex; border: 3px solid var(--border); }
.ma-seg button { background: transparent; border: 0; color: var(--text2); font: 800 11px system-ui, sans-serif; letter-spacing: .06em; text-transform: uppercase; padding: 7px 12px; cursor: pointer; }
.ma-seg button.on { background: #2f6bff; color: #fff; }
.ma-filters { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-bottom: 12px; }
.ma-fchip { border: 3px solid var(--border); background: var(--bg2); color: var(--text); font: 800 11px system-ui, sans-serif; letter-spacing: .04em; text-transform: uppercase; padding: 6px 11px; cursor: pointer; border-radius: 0; }
.ma-fchip.on { background: #2f6bff; border-color: #2f6bff; color: #fff; }
.ma-fsep { width: 1px; align-self: stretch; background: var(--border); margin: 0 4px; }
.ma-sort { margin-left: auto; font: 800 11px system-ui, sans-serif; letter-spacing: .05em; text-transform: uppercase; color: var(--text2); display: flex; align-items: center; gap: 6px; }
.ma-sort select { border: 3px solid var(--border); background: var(--input-bg); color: var(--text); font: 700 12px system-ui, sans-serif; padding: 5px 8px; border-radius: 0; text-transform: none; letter-spacing: 0; }
.ma-row { border: 3px solid var(--border); background: var(--bg2); padding: 8px 10px; display: flex; flex-direction: column; gap: 6px; min-width: 0; position: relative; }
.ma-row-main { display: flex; align-items: center; gap: 10px; min-width: 0; }
.ma-row-photo { position: relative; flex-shrink: 0; }
.ma-row-photo .ma-photo { width: 56px; height: 56px; font-size: 22px; }
.ma-row-n { position: absolute; right: -4px; bottom: -4px; background: #2f6bff; color: #fff; font: 800 10px system-ui, sans-serif; padding: 1px 5px; }
.ma-rbody { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.ma-rtitle { font-weight: 700; font-size: 13.5px; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ma-rmeta { font-size: 12px; color: var(--text2); display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.ma-rprice { font: 400 20px 'Surfquest', Impact, 'Arial Narrow', sans-serif; text-transform: none; white-space: nowrap; }
.ma-ractions { display: flex; gap: 14px; flex-wrap: wrap; align-items: center; border-top: 1px solid var(--border); padding-top: 6px; }
.ma-ractions a { font: 800 12px system-ui, sans-serif; letter-spacing: .05em; text-transform: uppercase; color: #2f6bff; text-decoration: none; }
.ma-gain { font-size: 12.5px; font-weight: 800; } .ma-gain.up { color: #1e9e57; } .ma-gain.down { color: #d6293e; }
.ma-tags { display: flex; gap: 6px; flex-wrap: wrap; }
.ma-tags .ma-chip { cursor: default; }
.ma-note { font-size: 12px; padding: 4px 8px; border-left: 4px solid var(--border); background: var(--bg3); color: var(--text2); }
.ma-note.dup { border-left-color: #c98a12; } .ma-note.wish { border-left-color: #d6293e; }
.ma-note a { color: #2f6bff; font-weight: 700; }
.ma-notetxt { white-space: pre-wrap; overflow-wrap: anywhere; }
.ma-inline { display: inline-flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.ma-lim .ma-timebar { margin-bottom: 2px; }
.ma-remind { display: flex; flex-direction: column; gap: 8px; }
.ma-rem { display: flex; align-items: center; gap: 12px; border: 3px solid var(--border); border-left-width: 6px; background: var(--bg2); padding: 10px 12px; }
.ma-rem.paiement { border-left-color: #c98a12; } .ma-rem.nonexp { border-left-color: #d6293e; } .ma-rem.transit { border-left-color: #2f6bff; }
.ma-rem-ico { font-size: 22px; } .ma-rem-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; font-size: 14px; }
.ma-rem-t small { color: var(--text2); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ma-rem a.ma-linkbtn { text-decoration: none; }
.ma-sel { width: 22px; height: 22px; accent-color: #2f6bff; flex-shrink: 0; cursor: pointer; }
.ma-card > .ma-sel { position: absolute; top: 8px; right: 8px; background: var(--bg2); }
.ma-bulk { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 900; background: var(--bg2); border: 3px solid #2f6bff; padding: 10px 14px; display: flex; gap: 10px; align-items: center; flex-wrap: wrap; max-width: calc(100vw - 24px); box-shadow: 0 8px 30px rgba(0,0,0,.5); }
@media (max-width: 520px) {
  .ma-mosaic { width: 84px; height: 84px; }
  .ma-photo { width: 84px; height: 84px; } .ma-stats .da-num { font-size: 20px; } .ma-card { gap: 10px; }
  .ma-row-photo .ma-photo { width: 52px; height: 52px; }
  .ma-ractions { justify-content: space-between; gap: 8px; }
  .ma-sort { margin-left: 0; }
}
`

export const MA_CSS = CSS
