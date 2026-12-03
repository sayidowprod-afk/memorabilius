'use client'
/* eslint-disable @next/next/no-img-element */
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { EXTRA_CSS, PrefsModal } from '@/components/AchatExtras'
import type { AlertPrefs } from '@/lib/achatsAlertPrefs'
import { MA_CSS, type Row, type Rates } from '@/components/MesAchatsView'
import { achatCosts, encaisse, netOf, profitOf, statsOf, suggestAchat, type Vente, type AnnonceTerminee } from '@/lib/ventesUi'
import { matchesQuery } from '@/lib/achatsUi'
import { askConfirm } from '@/components/ConfirmHost'
import DataTable, { type Col } from '@/components/DataTable'
import { hoursLeft, parsePrice, type Offer } from '@/lib/offers'
import type { EbayAnnonce } from '@/lib/ebayTrading'
import { makeUseT } from '@/lib/i18nFeature'
import { currentLocale } from '@/lib/uiLocale'

import LotCards, { useOfferName } from '@/components/LotCards'

const useT = makeUseT({
  colDate: ['Date', 'Date', 'Datum', 'Fecha', 'Data'],
  colItem: ['Article', 'Item', 'Artikel', 'Artículo', 'Articolo'],
  colBuyer: ['Acheteur', 'Buyer', 'Käufer', 'Comprador', 'Acquirente'],
  colCollected: ['Encaissé', 'Collected', 'Eingenommen', 'Cobrado', 'Incassato'],
  colNet: ['Net', 'Net', 'Netto', 'Neto', 'Netto'],
  colProfit: ['Profit', 'Profit', 'Gewinn', 'Beneficio', 'Profitto'],
  other: ['Autre', 'Other', 'Andere', 'Otro', 'Altro'],
  linkedNote: ['Achat relié : le profit est calculé.', 'Purchase linked: the profit is calculated.', 'Kauf verknüpft: Der Gewinn wird berechnet.', 'Compra vinculada: se calcula el beneficio.', 'Acquisto collegato: il profitto viene calcolato.'],
  unlinkedNote: ['Lien retiré.', 'Link removed.', 'Verknüpfung entfernt.', 'Vínculo retirado.', 'Collegamento rimosso.'],
  mySales: ['Mes ventes', 'My sales', 'Meine Verkäufe', 'Mis ventas', 'Le mie vendite'],
  ebayAuto: ['Ventes eBay importées automatiquement · ', 'eBay sales imported automatically · ', 'eBay-Verkäufe werden automatisch importiert · ', 'Ventas de eBay importadas automáticamente · ', 'Vendite eBay importate automaticamente · '],
  manualHint: ['Vinted, salons et échanges : ajoute-les à la main', 'Vinted, card shows and trades: add them by hand', 'Vinted, Kartenbörsen und Tausch: füge sie von Hand hinzu', 'Vinted, salones e intercambios: añádelos a mano', 'Vinted, fiere e scambi: aggiungili a mano'],
  addSale: ['+ Ajouter une vente', '+ Add a sale', '+ Verkauf hinzufügen', '+ Añadir una venta', '+ Aggiungi una vendita'],
  refreshing: ['Actualisation…', 'Refreshing…', 'Wird aktualisiert…', 'Actualizando…', 'Aggiornamento…'],
  refreshEbay: ['Actualiser eBay', 'Refresh eBay', 'eBay aktualisieren', 'Actualizar eBay', 'Aggiorna eBay'],
  ebayExpired: ['Ta connexion eBay a expiré. ', 'Your eBay connection has expired. ', 'Deine eBay-Verbindung ist abgelaufen. ', 'Tu conexión con eBay ha caducado. ', 'La tua connessione a eBay è scaduta. '],
  importHint: ['Pour importer tes ventes eBay automatiquement, relie ton compte depuis ', 'To import your eBay sales automatically, link your account from ', 'Um deine eBay-Verkäufe automatisch zu importieren, verbinde dein Konto unter ', 'Para importar tus ventas de eBay automáticamente, vincula tu cuenta desde ', 'Per importare automaticamente le tue vendite eBay, collega il tuo account da '],
  myPurchases: ['Mes achats', 'My purchases', 'Meine Käufe', 'Mis compras', 'I miei acquisti'],
  thisMonth: ['Ce mois', 'This month', 'Dieser Monat', 'Este mes', 'Questo mese'],
  thisYear: ['Cette année', 'This year', 'Dieses Jahr', 'Este año', 'Quest’anno'],
  all: ['Tout', 'All', 'Alle', 'Todo', 'Tutto'],
  displayAria: ['Affichage', 'Display', 'Anzeige', 'Vista', 'Visualizzazione'],
  viewCards: ['▦ Cartes', '▦ Cards', '▦ Karten', '▦ Cartas', '▦ Carte'],
  viewTable: ['☷ Tableau', '☷ Table', '☷ Tabelle', '☷ Tabla', '☷ Tabella'],
  statSales: ['{n} vente(s) · {e} encaissé(s)', '{n} sale(s) · {e} collected', '{n} Verkäufe · {e} eingenommen', '{n} venta(s) · {e} cobrado(s)', '{n} vendite · {e} incassati'],
  netLine: ['net après frais et port ({f} de frais)', 'net after fees and shipping ({f} in fees)', 'netto nach Gebühren und Versand ({f} Gebühren)', 'neto tras gastos y envío ({f} de gastos)', 'netto dopo spese e spedizione ({f} di spese)'],
  profitDone: ['profit réalisé', 'realized profit', 'realisierter Gewinn', 'beneficio realizado', 'profitto realizzato'],
  roiLine: [' · rendement {s}{n} %', ' · return {s}{n}%', ' · Rendite {s}{n} %', ' · rendimiento {s}{n} %', ' · rendimento {s}{n}%'],
  noCost: [' · {n} vente(s) sans coût d’achat', ' · {n} sale(s) without purchase cost', ' · {n} Verkäufe ohne Einkaufskosten', ' · {n} venta(s) sin coste de compra', ' · {n} vendite senza costo d’acquisto'],
  noSales: ['Aucune vente pour l’instant', 'No sales yet', 'Noch keine Verkäufe', 'Aún no hay ventas', 'Ancora nessuna vendita'],
  salesConnected: ['Tes ventes eBay apparaissent ici après une actualisation. Tu peux aussi ajouter une vente Vinted ou faite en salon.', 'Your eBay sales appear here after a refresh. You can also add a Vinted sale or one made at a card show.', 'Deine eBay-Verkäufe erscheinen hier nach einer Aktualisierung. Du kannst auch einen Vinted-Verkauf oder einen Verkauf auf einer Kartenbörse hinzufügen.', 'Tus ventas de eBay aparecen aquí tras una actualización. También puedes añadir una venta de Vinted o hecha en un salón.', 'Le tue vendite eBay compaiono qui dopo un aggiornamento. Puoi anche aggiungere una vendita Vinted o fatta in fiera.'],
  salesNotConnected: ['Relie eBay depuis Mes achats pour importer tes ventes, ou ajoute une vente à la main.', 'Link eBay from My purchases to import your sales, or add a sale by hand.', 'Verbinde eBay unter Meine Käufe, um deine Verkäufe zu importieren, oder füge einen Verkauf von Hand hinzu.', 'Vincula eBay desde Mis compras para importar tus ventas, o añade una venta a mano.', 'Collega eBay da I miei acquisti per importare le tue vendite, oppure aggiungi una vendita a mano.'],
  searchPh: ['Rechercher une vente (carte, acheteur, note…)', 'Search a sale (card, buyer, note…)', 'Verkauf suchen (Karte, Käufer, Notiz…)', 'Buscar una venta (carta, comprador, nota…)', 'Cerca una vendita (carta, acquirente, nota…)'],
  searchAria: ['Rechercher dans mes ventes', 'Search my sales', 'In meinen Verkäufen suchen', 'Buscar en mis ventas', 'Cerca nelle mie vendite'],
  noMatchQ: ['Aucune vente ne correspond à « {q} ».', 'No sale matches “{q}”.', 'Kein Verkauf passt zu „{q}“.', 'Ninguna venta coincide con «{q}».', 'Nessuna vendita corrisponde a «{q}».'],
  noMatchPeriod: ['Aucune vente ne correspond à cette période.', 'No sale matches this period.', 'Kein Verkauf passt zu diesem Zeitraum.', 'Ninguna venta coincide con este período.', 'Nessuna vendita corrisponde a questo periodo.'],
  netShort: ['net {v}', 'net {v}', 'netto {v}', 'neto {v}', 'netto {v}'],
  profitWord: ['profit', 'profit', 'Gewinn', 'beneficio', 'profitto'],
  saleWord: ['Vente', 'Sale', 'Verkauf', 'Venta', 'Vendita'],
  buyerColon: ['Acheteur : {v}', 'Buyer: {v}', 'Käufer: {v}', 'Comprador: {v}', 'Acquirente: {v}'],
  soldOn: [' · vendu le {d}', ' · sold on {d}', ' · verkauft am {d}', ' · vendido el {d}', ' · venduto il {d}'],
  feesX: [' · frais {v}', ' · fees {v}', ' · Gebühren {v}', ' · gastos {v}', ' · spese {v}'],
  ebayFeesMissing: [' · frais eBay non renseignés', ' · eBay fees not entered', ' · eBay-Gebühren nicht eingetragen', ' · gastos de eBay no indicados', ' · spese eBay non indicate'],
  shipPaid: [' · port payé {v}', ' · shipping paid {v}', ' · Versand bezahlt {v}', ' · envío pagado {v}', ' · spedizione pagata {v}'],
  linkedTo: ['✓ Relié à l’achat « {t} » · coût {c}', '✓ Linked to the purchase “{t}” · cost {c}', '✓ Mit dem Kauf „{t}“ verknüpft · Kosten {c}', '✓ Vinculado a la compra «{t}» · coste {c}', '✓ Collegato all’acquisto «{t}» · costo {c}'],
  costEntered: ['Coût d’achat saisi : {c}', 'Purchase cost entered: {c}', 'Eingetragene Einkaufskosten: {c}', 'Coste de compra introducido: {c}', 'Costo d’acquisto inserito: {c}'],
  looksLike: ['Ça ressemble à ton achat « {t} » ({c})', 'This looks like your purchase “{t}” ({c})', 'Das sieht aus wie dein Kauf „{t}“ ({c})', 'Se parece a tu compra «{t}» ({c})', 'Somiglia al tuo acquisto «{t}» ({c})'],
  linkBtn: ['Relier', 'Link', 'Verknüpfen', 'Vincular', 'Collega'],
  stepSold: ['Vendu', 'Sold', 'Verkauft', 'Vendido', 'Venduto'],
  stepPaid2: ['Payé', 'Paid', 'Bezahlt', 'Pagado', 'Pagato'],
  stepShipped: ['Expédié', 'Shipped', 'Versendet', 'Enviado', 'Spedito'],
  toShip: ['À expédier', 'To ship', 'Zu versenden', 'Por enviar', 'Da spedire'],
  viewListing: ['Voir l’annonce', 'View the listing', 'Anzeige ansehen', 'Ver el anuncio', 'Vedi l’annuncio'],
  viewOrder: ['Voir la commande', 'View the order', 'Bestellung ansehen', 'Ver el pedido', 'Vedi l’ordine'],
  closeBtn: ['Fermer', 'Close', 'Schließen', 'Cerrar', 'Chiudi'],
  detailsBtn: ['Détails', 'Details', 'Details', 'Detalles', 'Dettagli'],
  deleteSaleQ: ['Supprimer cette vente ?', 'Delete this sale?', 'Diesen Verkauf löschen?', '¿Eliminar esta venta?', 'Eliminare questa vendita?'],
  deleteBtn: ['Supprimer', 'Delete', 'Löschen', 'Eliminar', 'Elimina'],
  saleAdded: ['Vente ajoutée.', 'Sale added.', 'Verkauf hinzugefügt.', 'Venta añadida.', 'Vendita aggiunta.'],
  tlEnded: ['terminée', 'ended', 'beendet', 'terminada', 'terminata'],
  tlDays: ['{d} j {h} h', '{d} d {h} h', '{d} T. {h} Std.', '{d} d {h} h', '{d} g {h} h'],
  ebayListingsAria: ['Annonces en cours sur eBay', 'Ongoing eBay listings', 'Laufende eBay-Anzeigen', 'Anuncios en curso en eBay', 'Annunci in corso su eBay'],
  ongoingEbay: ['En cours sur eBay ({n})', 'Ongoing on eBay ({n})', 'Laufend bei eBay ({n})', 'En curso en eBay ({n})', 'In corso su eBay ({n})'],
  auctionSfx: [' · {e} enchère', ' · {e} auction', ' · {e} Auktion', ' · {e} subasta', ' · {e} asta'],
  auctionsSfx: [' · {e} enchères', ' · {e} auctions', ' · {e} Auktionen', ' · {e} subastas', ' · {e} aste'],
  endedListings: ['Annonces eBay terminées', 'Ended eBay listings', 'Beendete eBay-Anzeigen', 'Anuncios de eBay terminados', 'Annunci eBay terminati'],
  alertsBtn: ['🔔 Alertes', '🔔 Alerts', '🔔 Benachrichtigungen', '🔔 Alertas', '🔔 Avvisi'],
  ebayListing: ['Annonce eBay', 'eBay listing', 'eBay-Anzeige', 'Anuncio de eBay', 'Annuncio eBay'],
  bids1: ['{n} enchère', '{n} bid', '{n} Gebot', '{n} puja', '{n} offerta'],
  bidsN: ['{n} enchères', '{n} bids', '{n} Gebote', '{n} pujas', '{n} offerte'],
  noBids: ['aucune enchère', 'no bids', 'keine Gebote', 'ninguna puja', 'nessuna offerta'],
  fixedPrice: ['prix fixe', 'fixed price', 'Festpreis', 'precio fijo', 'prezzo fisso'],
  watchers1: ['👁 {n} personne suit l’annonce', '👁 {n} person is watching the listing', '👁 {n} Person beobachtet die Anzeige', '👁 {n} persona sigue el anuncio', '👁 {n} persona segue l’annuncio'],
  watchersN: ['👁 {n} personnes suivent l’annonce', '👁 {n} people are watching the listing', '👁 {n} Personen beobachten die Anzeige', '👁 {n} personas siguen el anuncio', '👁 {n} persone seguono l’annuncio'],
  endsIn: ['fin dans {t}', 'ends in {t}', 'endet in {t}', 'termina en {t}', 'termina tra {t}'],
  leadingBy: [' · en tête : {x}', ' · leading: {x}', ' · führend: {x}', ' · en cabeza: {x}', ' · in testa: {x}'],
  endedWeek: ['Terminées depuis 7 jours', 'Ended in the last 7 days', 'In den letzten 7 Tagen beendet', 'Terminados en los últimos 7 días', 'Terminati negli ultimi 7 giorni'],
  soldF: ['vendue', 'sold', 'verkauft', 'vendida', 'venduta'],
  soldTo: [' à {x}', ' to {x}', ' an {x}', ' a {x}', ' a {x}'],
  endedNoBuyer: ['Terminée sans acheteur · ', 'Ended without a buyer · ', 'Ohne Käufer beendet · ', 'Terminada sin comprador · ', 'Terminata senza acquirente · '],
  relist: ['la remettre en vente sur eBay →', 'relist it on eBay →', 'bei eBay erneut einstellen →', 'volver a ponerla en venta en eBay →', 'rimetterla in vendita su eBay →'],
  parcelsAria: ['Colis à expédier', 'Parcels to ship', 'Zu versendende Pakete', 'Paquetes por enviar', 'Pacchi da spedire'],
  shipTitle: ['📦 À expédier ({n})', '📦 To ship ({n})', '📦 Zu versenden ({n})', '📦 Por enviar ({n})', '📦 Da spedire ({n})'],
  lateSfx: [' · {n} en retard', ' · {n} late', ' · {n} verspätet', ' · {n} con retraso', ' · {n} in ritardo'],
  ebaySale: ['Vente eBay', 'eBay sale', 'eBay-Verkauf', 'Venta de eBay', 'Vendita eBay'],
  forBuyer: ['pour {x} · ', 'for {x} · ', 'für {x} · ', 'para {x} · ', 'per {x} · '],
  paidToday: ['payé aujourd’hui', 'paid today', 'heute bezahlt', 'pagado hoy', 'pagato oggi'],
  paidYesterday: ['payé hier', 'paid yesterday', 'gestern bezahlt', 'pagado ayer', 'pagato ieri'],
  paidDaysAgo: ['payé il y a {d} jours', 'paid {d} days ago', 'vor {d} Tagen bezahlt', 'pagado hace {d} días', 'pagato {d} giorni fa'],
  hurry: [' · à expédier vite', ' · ship quickly', ' · bald versenden', ' · enviar pronto', ' · da spedire presto'],
  shipOnEbay: ['Expédier sur eBay →', 'Ship on eBay →', 'Bei eBay versenden →', 'Enviar en eBay →', 'Spedisci su eBay →'],
  offersAria: ['Offres reçues', 'Offers received', 'Erhaltene Angebote', 'Ofertas recibidas', 'Offerte ricevute'],
  offersTitle: ['Offres reçues ({n})', 'Offers received ({n})', 'Erhaltene Angebote ({n})', 'Ofertas recibidas ({n})', 'Offerte ricevute ({n})'],
  cardWord: ['Carte', 'Card', 'Karte', 'Carta', 'Carta'],
  asking: ['prix demandé', 'asking price', 'Wunschpreis', 'precio pedido', 'prezzo richiesto'],
  offerFrom: ['de {x} · expire dans {h} h', 'from {x} · expires in {h} h', 'von {x} · läuft in {h} Std. ab', 'de {x} · caduca en {h} h', 'da {x} · scade tra {h} h'],
  aMember: ['un membre', 'a member', 'ein Mitglied', 'un miembro', 'un membro'],
  yourPrice: ['Ton prix', 'Your price', 'Dein Preis', 'Tu precio', 'Il tuo prezzo'],
  counterAria: ['Ta contre-proposition en euros', 'Your counter-offer in euros', 'Dein Gegenangebot in Euro', 'Tu contraoferta en euros', 'La tua controfferta in euro'],
  counterSent: ['Contre-proposition envoyée.', 'Counter-offer sent.', 'Gegenangebot gesendet.', 'Contraoferta enviada.', 'Controfferta inviata.'],
  sendBtn: ['Envoyer', 'Send', 'Senden', 'Enviar', 'Invia'],
  cancelBtn: ['Annuler', 'Cancel', 'Abbrechen', 'Cancelar', 'Annulla'],
  acceptConfirm: ['Accepter l’offre de {p} pour « {n} » ?', 'Accept the offer of {p} for “{n}”?', 'Das Angebot von {p} für „{n}“ annehmen?', '¿Aceptar la oferta de {p} por «{n}»?', 'Accettare l’offerta di {p} per «{n}»?'],
  thisCard: ['cette carte', 'this card', 'diese Karte', 'esta carta', 'questa carta'],
  acceptBtn: ['Accepter', 'Accept', 'Annehmen', 'Aceptar', 'Accetta'],
  offerAccepted: ['Offre acceptée : l’acheteur est prévenu.', 'Offer accepted: the buyer has been notified.', 'Angebot angenommen: Der Käufer wurde benachrichtigt.', 'Oferta aceptada: se ha avisado al comprador.', 'Offerta accettata: l’acquirente è stato avvisato.'],
  counterOffer: ['Contre-offre', 'Counter-offer', 'Gegenangebot', 'Contraoferta', 'Controfferta'],
  offerRefused: ['Offre refusée.', 'Offer declined.', 'Angebot abgelehnt.', 'Oferta rechazada.', 'Offerta rifiutata.'],
  refuseBtn: ['Refuser', 'Decline', 'Ablehnen', 'Rechazar', 'Rifiuta'],
  doneMsg: ['Fait.', 'Done.', 'Erledigt.', 'Hecho.', 'Fatto.'],
  invalidAmount: ['Montant invalide.', 'Invalid amount.', 'Ungültiger Betrag.', 'Importe no válido.', 'Importo non valido.'],
  platformFees: ['Frais de la plateforme (€)', 'Platform fees (€)', 'Plattformgebühren (€)', 'Gastos de la plataforma (€)', 'Spese della piattaforma (€)'],
  commissionPh: ['Commission + paiement', 'Commission + payment', 'Provision + Zahlung', 'Comisión + pago', 'Commissione + pagamento'],
  shipPaidByMe: ['Port payé par moi (€)', 'Shipping paid by me (€)', 'Von mir bezahlter Versand (€)', 'Envío pagado por mí (€)', 'Spedizione pagata da me (€)'],
  realShipCost: ['Coût réel d’envoi', 'Actual shipping cost', 'Tatsächliche Versandkosten', 'Coste real del envío', 'Costo reale di spedizione'],
  purchaseCost: ['Coût d’achat (€)', 'Purchase cost (€)', 'Einkaufskosten (€)', 'Coste de compra (€)', 'Costo d’acquisto (€)'],
  cardCostPh: ['Ce que la carte m’avait coûté', 'What the card cost me', 'Was die Karte mich gekostet hat', 'Lo que me costó la carta', 'Quanto mi era costata la carta'],
  linkToPurchase: ['Relier à un achat de « Mes achats »', 'Link to a purchase from “My purchases”', 'Mit einem Kauf aus „Meine Käufe“ verknüpfen', 'Vincular a una compra de «Mis compras»', 'Collega a un acquisto di «I miei acquisti»'],
  noneOpt: ['Aucun', 'None', 'Keiner', 'Ninguno', 'Nessuno'],
  purchaseWord: ['Achat', 'Purchase', 'Kauf', 'Compra', 'Acquisto'],
  noteLabel: ['Note', 'Note', 'Notiz', 'Nota', 'Nota'],
  savingDots: ['Enregistrement…', 'Saving…', 'Wird gespeichert…', 'Guardando…', 'Salvataggio…'],
  saveBtn: ['Enregistrer', 'Save', 'Speichern', 'Guardar', 'Salva'],
  addSaleTitle: ['Ajouter une vente', 'Add a sale', 'Verkauf hinzufügen', 'Añadir una venta', 'Aggiungi una vendita'],
  soldCard: ['Carte vendue', 'Card sold', 'Verkaufte Karte', 'Carta vendida', 'Carta venduta'],
  exCard: ['Ex. Luka Doncic Prizm RC', 'E.g. Luka Doncic Prizm RC', 'z. B. Luka Doncic Prizm RC', 'Ej. Luka Doncic Prizm RC', 'Es. Luka Doncic Prizm RC'],
  salePrice: ['Prix de vente (€)', 'Sale price (€)', 'Verkaufspreis (€)', 'Precio de venta (€)', 'Prezzo di vendita (€)'],
  shipBilled: ['Port facturé (€)', 'Shipping billed (€)', 'Berechneter Versand (€)', 'Envío facturado (€)', 'Spedizione fatturata (€)'],
  platformFees2: ['Frais plateforme (€)', 'Platform fees (€)', 'Plattformgebühren (€)', 'Gastos de plataforma (€)', 'Spese piattaforma (€)'],
  platformLabel: ['Plateforme', 'Platform', 'Plattform', 'Plataforma', 'Piattaforma'],
  otherOpt: ['Autre (salon, échange…)', 'Other (card show, trade…)', 'Andere (Kartenbörse, Tausch…)', 'Otro (salón, intercambio…)', 'Altro (fiera, scambio…)'],
  saleDate: ['Date de vente', 'Sale date', 'Verkaufsdatum', 'Fecha de venta', 'Data di vendita'],
  buyerLabel: ['Acheteur', 'Buyer', 'Käufer', 'Comprador', 'Acquirente'],
  linkForProfit: ['Relier à un achat (pour le profit)', 'Link to a purchase (for the profit)', 'Mit einem Kauf verknüpfen (für den Gewinn)', 'Vincular a una compra (para el beneficio)', 'Collega a un acquisto (per il profitto)'],
  autoFilled: ['Rempli automatiquement si relié', 'Filled in automatically if linked', 'Wird automatisch ausgefüllt, wenn verknüpft', 'Se rellena automáticamente si está vinculado', 'Compilato automaticamente se collegato'],
  saveSale: ['Enregistrer la vente', 'Save the sale', 'Verkauf speichern', 'Guardar la venta', 'Salva la vendita'],
})
type TFn = ReturnType<typeof useT>

// Affichage de « Mes ventes » (sans logique réseau) : ventes eBay importées + ventes saisies à la main, net encaissé, profit
// réalisé et rendement (vente moins coût d'achat, relié automatiquement à « Mes achats » quand les titres se ressemblent).
const eur = (v: number | null, d = 2) => (v === null ? '—' : v.toLocaleString(currentLocale(), { style: 'currency', currency: 'EUR', maximumFractionDigits: d }))
const signed = (v: number) => `${v >= 0 ? '+' : '−'}${eur(Math.abs(v))}`
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(currentLocale(), { day: 'numeric', month: 'short' }) : '')

export type VenteForm = { titre: string; prix: string; port_facture: string; frais: string; cout_port: string; cout_achat: string; acheteur: string; vendu_at: string; source: 'vinted' | 'autre'; notes: string; achat_id: string | null }
const EMPTY: VenteForm = { titre: '', prix: '', port_facture: '', frais: '', cout_port: '', cout_achat: '', acheteur: '', vendu_at: new Date().toISOString().slice(0, 10), source: 'vinted', notes: '', achat_id: null }

type Period = 'mois' | 'annee' | 'tout'

export default function MesVentesView({
  ventes, achats, rates, connected, ebayStatut, busy, msg, now, onSync, onAdd, onPatch, onDelete, loading = false, offers = [], onOfferAct, annonces = [], ended = [], prefs, onSavePrefs,
}: {
  offers?: Array<Offer & { buyer_name: string | null }>
  annonces?: EbayAnnonce[]
  ended?: AnnonceTerminee[]
  prefs?: AlertPrefs; onSavePrefs?: (p: AlertPrefs) => void
  onOfferAct?: (id: string, action: 'accept' | 'refuse' | 'counter', price?: number) => Promise<string | null>
  ventes: Vente[]; achats: Row[]; rates: Rates; connected: boolean; ebayStatut?: string | null
  busy: boolean; msg: string | null; now: number; loading?: boolean
  onSync: () => void
  onAdd: (f: VenteForm) => Promise<string | null>
  onPatch: (id: string, patch: Record<string, unknown>) => Promise<string | null>
  onDelete: (id: string) => Promise<void>
}) {
  const T = useT()
  const [period, setPeriod] = useState<Period>('annee')
  const [view, setView] = useState<'cartes' | 'tableau'>('cartes')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [note, setNote] = useState<{ text: string; ko?: boolean } | null>(null)

  const d = new Date(now)
  const ym = d.toISOString().slice(0, 7), y = String(d.getFullYear())
  const inPeriod = (v: Vente) => period === 'tout' || (period === 'mois' ? (v.vendu_at || '').startsWith(ym) : (v.vendu_at || '').startsWith(y))
  const sorted = useMemo(() => [...ventes].sort((a, b) => (b.vendu_at || '').localeCompare(a.vendu_at || '')), [ventes])
  const list = sorted.filter(inPeriod)
  const shown = list.filter(v => matchesQuery({ titre: v.titre, vendeur: v.acheteur, tags: [], notes: v.notes } as unknown as Row, q))
  const st = statsOf(list, rates)

  const sum = (rows: Vente[], f: (v: Vente) => number | null) => rows.reduce((a, v) => a + (f(v) ?? 0), 0)
  const ventesCols: Col<Vente>[] = [
    { key: 'date', label: T('colDate'), sort: v => v.vendu_at || null, render: v => day(v.vendu_at) || '—' },
    { key: 'titre', label: T('colItem'), sort: v => (v.titre || '').toLowerCase(), render: v => <span>{v.titre || '—'} <small style={{ opacity: .7 }}>· {v.source === 'ebay' ? 'eBay' : v.source === 'vinted' ? 'Vinted' : T('other')}</small></span> },
    { key: 'acheteur', label: T('colBuyer'), sort: v => (v.acheteur || '').toLowerCase() || null, render: v => v.acheteur || '—' },
    { key: 'enc', label: T('colCollected'), align: 'right', sort: v => encaisse(v, rates), render: v => eur(encaisse(v, rates)), total: rows => eur(sum(rows, v => encaisse(v, rates))) },
    { key: 'net', label: T('colNet'), align: 'right', sort: v => netOf(v, rates), render: v => eur(netOf(v, rates)), total: rows => eur(sum(rows, v => netOf(v, rates))) },
    { key: 'profit', label: T('colProfit'), align: 'right', sort: v => profitOf(v, rates), render: v => { const p = profitOf(v, rates); return p === null ? '—' : <span className={p >= 0 ? 'up' : 'down'}>{signed(p)}</span> }, total: rows => signed(sum(rows, v => profitOf(v, rates))) },
  ]
  const costs = useMemo(() => achatCosts(achats, rates), [achats, rates])
  const taken = new Set(ventes.map(v => v.achat_id).filter((x): x is string => !!x))
  const achatsSorted = useMemo(() => achats.filter(a => a.type === 'achat').sort((a, b) => (b.achete_at || '').localeCompare(a.achete_at || '')).slice(0, 300), [achats])

  const link = async (v: Vente, achatId: string | null) => {
    const cost = achatId ? costs.get(achatId) ?? null : null
    const err = await onPatch(v.id, { achat_id: achatId, ...(achatId && cost !== null ? { cout_achat: cost } : {}) })
    setNote(err ? { text: err, ko: true } : { text: achatId ? T('linkedNote') : T('unlinkedNote') })
  }

  if (loading) {
    return (
      <div className="ma-wrap"><style>{MA_CSS}</style><style>{EXTRA_CSS}</style>
        <h1 style={{ margin: '0 0 20px', fontSize: 38 }}>{T('mySales')}</h1>
        <div className="ma-stats">{[0, 1, 2].map(k => <div key={k}><span className="ma-sk" style={{ height: 28, width: '55%' }} /><span className="ma-sk" style={{ height: 12, width: '80%', marginTop: 6 }} /></div>)}</div>
      </div>
    )
  }

  return (
    <div className="ma-wrap">
      <style>{MA_CSS}</style><style>{EXTRA_CSS}</style><style>{CSS}</style>
      <div className="ma-head">
        <div>
          <h1 style={{ margin: 0, fontSize: 38 }}>{T('mySales')}</h1>
          <div className="ma-sub">{connected ? T('ebayAuto') : ''}{T('manualHint')}</div>
        </div>
        <div className="ma-actions">
          <button className="ma-btn" onClick={() => setAdding(true)}>{T('addSale')}</button>
          {connected && <button className="ma-btn" disabled={busy} onClick={onSync}>{busy ? T('refreshing') : T('refreshEbay')}</button>}
        </div>
      </div>

      {msg && <div className="ma-alert">{msg}</div>}
      {note && <div className={`ma-alert${note.ko ? '' : ' ok'}`} role="status">{note.text}</div>}
      {!connected && (
        <div className="ma-alert" style={{ borderLeftColor: '#2f6bff' }}>
          {ebayStatut === 'expire' ? T('ebayExpired') : ''}{T('importHint')}<Link href="/mes-achats" style={{ color: '#2f6bff', fontWeight: 700 }}>{T('myPurchases')}</Link>.
        </div>
      )}

      {offers.length > 0 && onOfferAct && <OffersBox offers={offers} onAct={onOfferAct} onNote={setNote} />}
      {connected && <ShipBox ventes={ventes} now={now} />}
      {(annonces.length > 0 || ended.length > 0) && <ActiveBox annonces={annonces} ended={ended} now={now} prefs={prefs} onSavePrefs={onSavePrefs} />}

      <div className="mv-bar">
        <div className="st-tabs" role="tablist" style={{ display: 'inline-flex', border: '3px solid var(--border)' }}>
          {([['mois', T('thisMonth')], ['annee', T('thisYear')], ['tout', T('all')]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={period === k} className={`mv-tab${period === k ? ' on' : ''}`} onClick={() => setPeriod(k)}>{l}</button>
          ))}
        </div>
        <div className="ma-seg" role="group" aria-label={T('displayAria')} style={{ marginLeft: 12 }}>
          <button type="button" className={view === 'cartes' ? 'on' : ''} aria-pressed={view === 'cartes'} onClick={() => setView('cartes')}>{T('viewCards')}</button>
          <button type="button" className={view === 'tableau' ? 'on' : ''} aria-pressed={view === 'tableau'} onClick={() => setView('tableau')}>{T('viewTable')}</button>
        </div>
      </div>

      <div className="ma-stats mv-stats">
        <div><span className="da-num">{st.n}</span><small>{T('statSales', { n: st.n, e: eur(st.encaisse, 0) })}</small></div>
        <div><span className="da-num">{eur(st.net, 0)}</span><small>{T('netLine', { f: eur(st.frais, 0) })}</small></div>
        <div><span className={`da-num${st.avecCout ? (st.profit >= 0 ? ' mv-up' : ' mv-down') : ''}`}>{st.avecCout ? signed(st.profit) : '—'}</span><small>{T('profitDone')}{st.roi !== null ? T('roiLine', { s: st.roi >= 0 ? '+' : '−', n: Math.abs(Math.round(st.roi * 100)) }) : ''}{st.sansCout > 0 ? T('noCost', { n: st.sansCout }) : ''}</small></div>
      </div>

      {sorted.length === 0 ? (
        <div className="ma-empty ma-empty-rich">
          <div className="ma-empty-ico" aria-hidden="true">💰</div>
          <b>{T('noSales')}</b>
          <p>{connected ? T('salesConnected') : T('salesNotConnected')}</p>
          <div className="ma-actions" style={{ justifyContent: 'center' }}>
            {connected && <button className="ma-btn" disabled={busy} onClick={onSync}>{T('refreshEbay')}</button>}
            <button className="ma-btn primary" onClick={() => setAdding(true)}>{T('addSale')}</button>
          </div>
        </div>
      ) : (
        <>
          <input className="ma-search" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={T('searchPh')} aria-label={T('searchAria')} />
          {shown.length === 0 && <div className="ma-empty">{q.trim() ? T('noMatchQ', { q }) : T('noMatchPeriod')}</div>}
          {view === 'tableau' && shown.length > 0 && (
            <DataTable<Vente> caption={T('mySales')} rows={shown} rowKey={v => v.id} defaultSort={{ key: 'date', dir: 'desc' }} cols={ventesCols} />
          )}
          <div className="ma-list" style={view === 'tableau' ? { display: 'none' } : undefined}>
            {shown.map(v => {
              const net = netOf(v, rates), prof = profitOf(v, rates), enc = encaisse(v, rates)
              const sug = v.cout_achat === null ? suggestAchat(v, achats, taken) : null
              const linked = v.achat_id ? achats.find(a => a.id === v.achat_id) : null
              const isOpen = open === v.id
              return (
                <article key={v.id} className={`ma-card mv-card src-${v.source === 'ebay' ? 'eb' : v.source === 'vinted' ? 'vi' : 'ot'}`}>
                  {v.photo_url ? <img className="ma-photo" src={v.photo_url} alt={v.titre || ''} loading="lazy" /> : <div className="ma-photo ma-nophoto" aria-hidden="true">🃏</div>}
                  <div className="ma-body">
                    <div className="ma-title"><span className={`ma-src ${v.source === 'ebay' ? 'eb' : v.source === 'vinted' ? 'vi' : 'ot'}`}>{v.source === 'ebay' ? 'eBay' : v.source === 'vinted' ? 'Vinted' : T('other')}</span>{v.titre || T('saleWord')}</div>
                    <div className="ma-line">
                      <span className="da-num ma-price">{eur(enc)}</span>
                      {net !== null && <span className="ma-meta">{T('netShort', { v: eur(net) })}</span>}
                      {prof !== null && <span className={`ma-gain ${prof >= 0 ? 'up' : 'down'}`}>{prof >= 0 ? '▲' : '▼'} {T('profitWord')} {signed(prof)}{v.cout_achat ? ` (${prof >= 0 ? '+' : '−'}${Math.abs(Math.round((prof / (v.cout_achat || 1)) * 100))} %)` : ''}</span>}
                    </div>
                    <div className="ma-meta">
                      {v.acheteur ? T('buyerColon', { v: v.acheteur }) : ''}{v.vendu_at ? T('soldOn', { d: day(v.vendu_at) }) : ''}
                      {v.frais !== null ? T('feesX', { v: eur(v.frais) }) : v.source === 'ebay' ? T('ebayFeesMissing') : ''}
                      {v.cout_port ? T('shipPaid', { v: eur(v.cout_port) }) : ''}
                    </div>
                    {linked && <div className="ma-note wish" style={{ borderLeftColor: '#1e9e57' }}>{T('linkedTo', { t: (linked.titre || '').slice(0, 60), c: eur(v.cout_achat) })}</div>}
                    {!linked && v.cout_achat !== null && <div className="ma-meta">{T('costEntered', { c: eur(v.cout_achat) })}</div>}
                    {sug && (
                      <div className="ma-note dup">
                        {T('looksLike', { t: (sug.achat.titre || '').slice(0, 60), c: eur(costs.get(sug.achat.id) ?? null) })}{' '}
                        <button type="button" className="ma-linkbtn" onClick={() => link(v, sug.achat.id)}>{T('linkBtn')}</button>
                      </div>
                    )}
                    {v.notes && <div className="ma-meta ma-notetxt">📝 {v.notes}</div>}
                    <div className="ma-steps">
                      <div className={`ma-step${v.vendu_at ? ' done' : ''}`}><i /><span>{T('stepSold')} <em>{day(v.vendu_at)}</em></span></div>
                      <div className={`ma-step${v.paye_at ? ' done' : ''}`}><i /><span>{T('stepPaid2')} <em>{day(v.paye_at)}</em></span></div>
                      <div className={`ma-step${v.expedie_at ? ' done' : ''}`}><i /><span>{v.expedie_at ? T('stepShipped') : T('toShip')} <em>{day(v.expedie_at)}</em></span></div>
                    </div>
                    <div className="ma-links">
                      {v.lien && <a href={v.lien} target="_blank" rel="noopener noreferrer">{T('viewListing')}</a>}
                      {v.lien_commande && <a href={v.lien_commande} target="_blank" rel="noopener noreferrer">{T('viewOrder')}</a>}
                      <button type="button" className="ma-linkbtn" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : v.id)}>{isOpen ? T('closeBtn') : T('detailsBtn')}</button>
                      {v.source !== 'ebay' && <button type="button" className="ma-del" onClick={async () => { if (await askConfirm(T('deleteSaleQ'), { danger: true, confirmLabel: T('deleteBtn') })) onDelete(v.id) }}>{T('deleteBtn')}</button>}
                    </div>
                  </div>
                  {isOpen && <VenteDetails v={v} achats={achatsSorted} costs={costs} taken={taken} onPatch={onPatch} onLink={link} onClose={() => setOpen(null)} />}
                </article>
              )
            })}
          </div>
        </>
      )}

      {adding && <AddModal achats={achatsSorted} costs={costs} taken={taken} onClose={() => setAdding(false)} onAdd={async f => { const e = await onAdd(f); if (!e) { setAdding(false); setNote({ text: T('saleAdded') }) } return e }} />}
    </div>
  )
}

// Temps restant avant la fin d'une annonce (« 2 j 5 h », « 3 h 20 min », « 45 min »)
const timeLeft = (iso: string | null, now: number, T: TFn): string => {
  if (!iso) return ''
  const ms = new Date(iso).getTime() - now
  if (!Number.isFinite(ms)) return ''
  if (ms <= 0) return T('tlEnded')
  const min = Math.floor(ms / 60000), h = Math.floor(min / 60), d = Math.floor(h / 24)
  if (d >= 1) return T('tlDays', { d, h: h % 24 })
  if (h >= 1) return `${h} h ${min % 60} min`
  return `${Math.max(1, min)} min`
}

// Annonces eBay en cours (enchères et prix fixe) : mise actuelle, nombre d'enchères, personnes qui suivent, temps restant. Lecture seule.
function ActiveBox({ annonces, ended, now, prefs, onSavePrefs }: { annonces: EbayAnnonce[]; ended: AnnonceTerminee[]; now: number; prefs?: AlertPrefs; onSavePrefs?: (p: AlertPrefs) => void }) {
  const T = useT()
  const encheres = annonces.filter(a => a.enchere).length
  const [alertsOpen, setAlertsOpen] = useState(false)
  return (
    <section className="mv-offers mv-act" aria-label={T('ebayListingsAria')}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <h2 className="ma-h2">{annonces.length > 0 ? `${T('ongoingEbay', { n: annonces.length })}${encheres ? T(encheres > 1 ? 'auctionsSfx' : 'auctionSfx', { e: encheres }) : ''}` : T('endedListings')}</h2>
        {prefs && onSavePrefs && <button type="button" className="ma-btn ghost" onClick={() => setAlertsOpen(true)}>{T('alertsBtn')}</button>}
      </div>
      {alertsOpen && prefs && onSavePrefs && <PrefsModal group="vente" prefs={prefs} onSave={onSavePrefs} onClose={() => setAlertsOpen(false)} />}
      <div className="mv-off-list">
        {annonces.map(a => {
          const fin = timeLeft(a.fin_at, now, T)
          const suivis = a.nb_suivis // null : eBay ne l'a pas indiqué, on n'affiche rien plutôt qu'un faux « 0 »
          return (
            <div key={a.item_id} className="mv-off">
              {a.photo_url ? <img className="mv-off-ph" src={a.photo_url} alt="" loading="lazy" /> : <div className="mv-off-ph mv-off-no" aria-hidden="true">🃏</div>}
              <div className="mv-off-b">
                <div className="ma-title"><a href={a.lien} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>{a.titre || T('ebayListing')}</a></div>
                <div className="ma-line">
                  <span className="da-num ma-price">{eur(a.prix_actuel)}</span>
                  <span className="ma-meta">{a.enchere ? (a.nb_encheres ? T(a.nb_encheres > 1 ? 'bidsN' : 'bids1', { n: a.nb_encheres }) : T('noBids')) : T('fixedPrice')}</span>
                </div>
                <div className="ma-meta">
                  {suivis !== null ? T(suivis > 1 ? 'watchersN' : 'watchers1', { n: suivis }) : ''}{fin ? `${suivis !== null ? ' · ' : ''}${T('endsIn', { t: fin })}` : ''}
                  {a.enchere && a.meilleur_encherisseur ? T('leadingBy', { x: a.meilleur_encherisseur }) : ''}
                </div>
              </div>
            </div>
          )
        })}
        {ended.length > 0 && <div className="ma-meta" style={{ margin: annonces.length ? '10px 0 0' : 0 }}>{T('endedWeek')}</div>}
        {ended.map(e => (
          <div key={e.item_id} className="mv-off" style={{ borderLeftColor: e.statut === 'vendue' ? '#1e9e57' : '#8a6cf0' }}>
            {e.photo_url ? <img className="mv-off-ph" src={e.photo_url} alt="" loading="lazy" /> : <div className="mv-off-ph mv-off-no" aria-hidden="true">🃏</div>}
            <div className="mv-off-b">
              <div className="ma-title">{e.titre || T('ebayListing')}</div>
              {e.statut === 'vendue'
                ? <div className="ma-line"><span className="da-num ma-price mv-up">{eur(e.prix_final)}</span><span className="ma-meta">{T('soldF')}{e.acheteur ? T('soldTo', { x: e.acheteur }) : ''}</span></div>
                : <div className="ma-meta">{T('endedNoBuyer')}<a href="https://www.ebay.fr/sh/lst/ended" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'underline' }}>{T('relist')}</a></div>}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

// Colis à expédier : ventes eBay payées et pas encore expédiées (eBay est la référence : le colis disparaît d'ici dès qu'il est marqué expédié sur eBay)
function ShipBox({ ventes, now }: { ventes: Vente[]; now: number }) {
  const T = useT()
  const list = ventes
    .filter(v => v.source === 'ebay' && v.paye_at && !v.expedie_at && now - new Date(v.paye_at).getTime() < 30 * 86400000)
    .sort((a, b) => new Date(a.paye_at as string).getTime() - new Date(b.paye_at as string).getTime())
  if (list.length === 0) return null
  const days = (v: Vente) => Math.floor((now - new Date(v.paye_at as string).getTime()) / 86400000)
  const late = list.filter(v => days(v) >= 2).length
  return (
    <section className="mv-offers mv-ship" aria-label={T('parcelsAria')}>
      <h2 className="ma-h2">{T('shipTitle', { n: list.length })}{late ? T('lateSfx', { n: late }) : ''}</h2>
      <div className="mv-off-list">
        {list.map(v => {
          const d = days(v)
          return (
            <div key={v.id} className="mv-off" style={{ borderLeftColor: d >= 2 ? '#d6293e' : '#c98a12' }}>
              {v.photo_url ? <img className="mv-off-ph" src={v.photo_url} alt="" loading="lazy" /> : <div className="mv-off-ph mv-off-no" aria-hidden="true">📦</div>}
              <div className="mv-off-b">
                <div className="ma-title">{v.titre || T('ebaySale')}</div>
                <div className="ma-meta">{v.acheteur ? T('forBuyer', { x: v.acheteur }) : ''}{d <= 0 ? T('paidToday') : d === 1 ? T('paidYesterday') : T('paidDaysAgo', { d })}{d >= 2 ? T('hurry') : ''}</div>
                {v.lien_commande && <div className="mv-off-act"><a className="ma-btn primary" href={v.lien_commande} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>{T('shipOnEbay')}</a></div>}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

// Offres de prix reçues sur mes cartes à vendre (entre membres de Memorabilius) : accepter, refuser ou contre-proposer sans ouvrir les messages.
// Les offres « Meilleure offre » faites sur une annonce eBay ne passent pas ici : elles se traitent sur eBay.
function OffersBox({ offers, onAct, onNote }: {
  offers: Array<Offer & { buyer_name: string | null }>
  onAct: (id: string, action: 'accept' | 'refuse' | 'counter', price?: number) => Promise<string | null>
  onNote: (n: { text: string; ko?: boolean }) => void
}) {
  const T = useT()
  const offerName = useOfferName()
  const [busy, setBusy] = useState<string | null>(null)
  const [counter, setCounter] = useState<string | null>(null) // offre dont la contre-proposition est ouverte
  const [price, setPrice] = useState('')
  const run = async (id: string, action: 'accept' | 'refuse' | 'counter', p?: number, ok?: string) => {
    setBusy(id)
    const err = await onAct(id, action, p)
    setBusy(null)
    if (err) onNote({ text: err, ko: true })
    else { onNote({ text: ok || T('doneMsg') }); setCounter(null); setPrice('') }
  }
  return (
    <section className="mv-offers" aria-label={T('offersAria')}>
      <h2 className="ma-h2">{T('offersTitle', { n: offers.length })}</h2>
      <div className="mv-off-list">
        {offers.map(o => {
          const asking = o.card?.prix != null ? Number(o.card.prix) : null
          const left = hoursLeft(o.expires_at)
          const cp = parsePrice(price)
          return (
            <div key={o.id} className="mv-off">
              {o.card?.image ? <img className="mv-off-ph" src={o.card.image} alt="" loading="lazy" /> : <div className="mv-off-ph mv-off-no" aria-hidden="true">🃏</div>}
              <div className="mv-off-b">
                <div className="ma-title">{offerName(o.card, T('cardWord'))}</div>
                <div className="ma-line"><span className="da-num ma-price">{eur(Number(o.price))}</span>{asking !== null && <span className="ma-meta">{T('asking')} <s>{eur(asking)}</s></span>}</div>
                <div className="ma-meta">{T('offerFrom', { x: o.buyer_name || T('aMember'), h: left })}{o.message ? ` · « ${o.message} »` : ''}</div>
                <LotCards cards={o.card?.lot} />
                {counter === o.id ? (
                  <div className="mv-off-act">
                    <input className="ma-det-in" style={{ width: 110 }} inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} placeholder={T('yourPrice')} aria-label={T('counterAria')} />
                    <button type="button" className="ma-btn primary" disabled={busy === o.id || cp === null} onClick={() => run(o.id, 'counter', cp ?? undefined, T('counterSent'))}>{T('sendBtn')}</button>
                    <button type="button" className="ma-btn ghost" onClick={() => { setCounter(null); setPrice('') }}>{T('cancelBtn')}</button>
                  </div>
                ) : (
                  <div className="mv-off-act">
                    <button type="button" className="ma-btn primary" disabled={busy === o.id} onClick={async () => { if (await askConfirm(T('acceptConfirm', { p: eur(Number(o.price)), n: offerName(o.card, T('thisCard')).slice(0, 50) }), { confirmLabel: T('acceptBtn') })) run(o.id, 'accept', undefined, T('offerAccepted')) }}>{T('acceptBtn')}</button>
                    <button type="button" className="ma-btn" disabled={busy === o.id} onClick={() => { setCounter(o.id); setPrice('') }}>{T('counterOffer')}</button>
                    <button type="button" className="ma-btn ghost" disabled={busy === o.id} onClick={() => run(o.id, 'refuse', undefined, T('offerRefused'))}>{T('refuseBtn')}</button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function VenteDetails({ v, achats, costs, taken, onPatch, onLink, onClose }: {
  v: Vente; achats: Row[]; costs: Map<string, number>; taken: Set<string>
  onPatch: (id: string, patch: Record<string, unknown>) => Promise<string | null>
  onLink: (v: Vente, achatId: string | null) => Promise<void>
  onClose: () => void
}) {
  const T = useT()
  const s = (n: number | null) => (n === null ? '' : String(n))
  const [frais, setFrais] = useState(s(v.frais)), [port, setPort] = useState(s(v.cout_port)), [cout, setCout] = useState(s(v.cout_achat)), [notes, setNotes] = useState(v.notes || '')
  const [msg, setMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const n = (x: string) => (x.trim() === '' ? null : Number(x.replace(',', '.')))
  const bad = [frais, port, cout].some(x => { const m = n(x); return m !== null && (!Number.isFinite(m) || m < 0) })
  const save = async () => {
    if (bad) { setMsg(T('invalidAmount')); return }
    setSaving(true); setMsg(null)
    const err = await onPatch(v.id, { frais: n(frais), cout_port: n(port), cout_achat: n(cout), notes })
    setSaving(false)
    if (err) setMsg(err); else onClose()
  }
  return (
    <div className="ma-det">
      <div className="ma-det-grid">
        <div className="ma-det-row"><label htmlFor={`f-${v.id}`}>{T('platformFees')}</label><input id={`f-${v.id}`} className="ma-det-in" inputMode="decimal" value={frais} onChange={e => setFrais(e.target.value)} placeholder={T('commissionPh')} /></div>
        <div className="ma-det-row"><label htmlFor={`p-${v.id}`}>{T('shipPaidByMe')}</label><input id={`p-${v.id}`} className="ma-det-in" inputMode="decimal" value={port} onChange={e => setPort(e.target.value)} placeholder={T('realShipCost')} /></div>
        <div className="ma-det-row"><label htmlFor={`c-${v.id}`}>{T('purchaseCost')}</label><input id={`c-${v.id}`} className="ma-det-in" inputMode="decimal" value={cout} onChange={e => setCout(e.target.value)} placeholder={T('cardCostPh')} /></div>
      </div>
      <div className="ma-det-row">
        <label htmlFor={`a-${v.id}`}>{T('linkToPurchase')}</label>
        <select id={`a-${v.id}`} className="ma-det-in" value={v.achat_id || ''} onChange={e => onLink(v, e.target.value || null)}>
          <option value="">{T('noneOpt')}</option>
          {achats.filter(a => !taken.has(a.id) || a.id === v.achat_id).map(a => <option key={a.id} value={a.id}>{(a.titre || T('purchaseWord')).slice(0, 60)} · {eur(costs.get(a.id) ?? null)}</option>)}
        </select>
      </div>
      <div className="ma-det-row"><label htmlFor={`n-${v.id}`}>{T('noteLabel')}</label><textarea id={`n-${v.id}`} className="ma-det-in" rows={2} maxLength={500} value={notes} onChange={e => setNotes(e.target.value)} /></div>
      {msg && <div className="ma-alert" style={{ margin: 0 }}>{msg}</div>}
      <div className="ma-det-actions">
        <button type="button" className="ma-btn primary" style={{ padding: '9px 18px' }} disabled={saving} onClick={save}>{saving ? T('savingDots') : T('saveBtn')}</button>
        <button type="button" className="ma-btn ghost" onClick={onClose}>{T('closeBtn')}</button>
      </div>
    </div>
  )
}

function AddModal({ achats, costs, taken, onClose, onAdd }: { achats: Row[]; costs: Map<string, number>; taken: Set<string>; onClose: () => void; onAdd: (f: VenteForm) => Promise<string | null> }) {
  const T = useT()
  const [f, setF] = useState<VenteForm>(EMPTY)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof VenteForm, v: string | null) => setF(p => ({ ...p, [k]: v }))
  const submit = async () => {
    setBusy(true); setMsg(null)
    const err = await onAdd(f)
    setBusy(false)
    if (err) setMsg(err)
  }
  return (
    <div className="ma-modal" role="dialog" aria-modal="true" aria-label={T('addSaleTitle')} onClick={onClose}>
      <div className="ma-modal-box" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
        <h3 style={{ margin: '0 0 12px', fontSize: 22 }}>{T('addSaleTitle')}</h3>
        <div className="mv-form">
          <label>{T('soldCard')}<input className="ma-det-in" maxLength={200} value={f.titre} onChange={e => set('titre', e.target.value)} placeholder={T('exCard')} /></label>
          <div className="ma-det-grid">
            <label>{T('salePrice')}<input className="ma-det-in" inputMode="decimal" value={f.prix} onChange={e => set('prix', e.target.value)} /></label>
            <label>{T('shipBilled')}<input className="ma-det-in" inputMode="decimal" value={f.port_facture} onChange={e => set('port_facture', e.target.value)} /></label>
            <label>{T('platformFees2')}<input className="ma-det-in" inputMode="decimal" value={f.frais} onChange={e => set('frais', e.target.value)} /></label>
            <label>{T('shipPaidByMe')}<input className="ma-det-in" inputMode="decimal" value={f.cout_port} onChange={e => set('cout_port', e.target.value)} /></label>
          </div>
          <div className="ma-det-grid">
            <label>{T('platformLabel')}<select className="ma-det-in" value={f.source} onChange={e => set('source', e.target.value)}><option value="vinted">Vinted</option><option value="autre">{T('otherOpt')}</option></select></label>
            <label>{T('saleDate')}<input className="ma-det-in" type="date" value={f.vendu_at} onChange={e => set('vendu_at', e.target.value)} /></label>
            <label>{T('buyerLabel')}<input className="ma-det-in" maxLength={80} value={f.acheteur} onChange={e => set('acheteur', e.target.value)} /></label>
          </div>
          <label>{T('linkForProfit')}
            <select className="ma-det-in" value={f.achat_id || ''} onChange={e => { const id = e.target.value || null; setF(p => ({ ...p, achat_id: id, cout_achat: id ? String(costs.get(id) ?? '') : p.cout_achat })) }}>
              <option value="">{T('noneOpt')}</option>
              {achats.filter(a => !taken.has(a.id)).map(a => <option key={a.id} value={a.id}>{(a.titre || T('purchaseWord')).slice(0, 60)} · {eur(costs.get(a.id) ?? null)}</option>)}
            </select>
          </label>
          <label>{T('purchaseCost')}<input className="ma-det-in" inputMode="decimal" value={f.cout_achat} onChange={e => set('cout_achat', e.target.value)} placeholder={T('autoFilled')} /></label>
        </div>
        {msg && <div className="ma-alert" style={{ marginTop: 10 }}>{msg}</div>}
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          <button className="ma-btn primary" style={{ padding: '10px 18px' }} disabled={busy} onClick={submit}>{busy ? T('savingDots') : T('saveSale')}</button>
          <button className="ma-btn ghost" onClick={onClose}>{T('cancelBtn')}</button>
        </div>
      </div>
    </div>
  )
}

const CSS = `
.mv-bar { margin-bottom: 14px; }
.mv-tab { background: transparent; border: 0; color: var(--text2); font: 800 12px system-ui, sans-serif; letter-spacing: .06em; text-transform: uppercase; padding: 8px 16px; cursor: pointer; }
.mv-tab.on { background: #2f6bff; color: #fff; }
.mv-stats .da-num { font-size: 26px; } .mv-up { color: #1e9e57 !important; } .mv-down { color: #d6293e !important; }
.mv-card.src-ot { border-left: 6px solid #8a6cf0; } .ma-src.ot { background: #8a6cf0; }
.mv-form { display: flex; flex-direction: column; gap: 10px; } .mv-form label { font: 700 12px system-ui, sans-serif; color: var(--text2); display: block; } .mv-form .ma-det-in { margin-top: 4px; }
.mv-card .ma-det { flex-basis: 100%; }
.mv-offers { margin: 0 0 18px; } .mv-off-list { display: grid; gap: 10px; }
.mv-act .mv-off { border-left-color: #2f6bff; }
.mv-off { display: flex; gap: 12px; padding: 10px; border: 3px solid var(--border); background: var(--bg2); border-left: 6px solid #c98a12; }
.mv-off-ph { width: 56px; aspect-ratio: 5 / 7; object-fit: cover; flex: none; align-self: flex-start; } .mv-off-no { display: grid; place-items: center; background: var(--bg3); font-size: 22px; }
.mv-off-b { flex: 1; min-width: 0; } .mv-off-act { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 8px; }
`
