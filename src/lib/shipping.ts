// Livraison entre membres (aucun paiement sur le site) : types, transporteurs, validation de la demande.
// Utilisé côté serveur (routes /api/shipments) ET côté client (formulaire) pour que les règles soient identiques.

import { translate, type Tr } from '@/lib/i18nFeature'
import { currentLang } from '@/lib/uiLocale'

// Texte dans la langue d'affichage (lue au moment de l'appel : les libellés ci-dessous sont des « getters »).
const L = (tr: Tr) => translate(tr, currentLang())

export type Carrier = 'laposte_lettre_suivie' | 'laposte_colissimo' | 'mondial_relay'
export type DeliveryMode = 'home' | 'relay'
export type ShipmentStatus = 'requested' | 'shipped' | 'delivered' | 'cancelled'

export interface ShipmentCardSnapshot { id: string; nom: string; annee?: string | null; marque?: string | null; image?: string | null; prix?: number | null }

export interface Shipment {
  id: string
  buyer_id: string
  seller_id: string
  cards: ShipmentCardSnapshot[]
  note: string | null
  declared_value: number | null
  carrier: Carrier
  delivery_mode: DeliveryMode
  recipient_name: string | null
  address_line1: string | null
  address_line2: string | null
  postal_code: string | null
  city: string | null
  country: string
  phone: string | null
  email: string | null
  relay_label: string | null
  relay_lat: number | null
  relay_lng: number | null
  boxtal_order_id?: string | null
  status: ShipmentStatus
  tracking_number: string | null
  shipped_at: string | null
  delivered_at: string | null
  created_at: string
  updated_at: string
}

export const SHIPMENT_PREFIX = '[[shipment:'
export const isShipmentMsg = (c: unknown): c is string => typeof c === 'string' && c.startsWith(SHIPMENT_PREFIX) && c.endsWith(']]')
export const shipmentIdOf = (c: string) => c.slice(SHIPMENT_PREFIX.length, -2)

// Adresses des sites des transporteurs : regroupées ici pour être corrigées facilement (liens non vérifiés en profondeur :
// en cas de page déplacée, il suffit de changer la valeur). Pas de lien direct de création d'étiquette : le vendeur la crée
// lui-même chez le transporteur (c'est lui qui la paie).
export const CARRIERS: Record<Carrier, {
  label: string; short: string; modes: DeliveryMode[]; hint: string
  createUrl: string; findUrl?: string; createLabel: string; trackUrl: (n: string, postal: string | null) => string; steps: string[]
}> = {
  laposte_lettre_suivie: {
    get label() { return L(['La Poste — Lettre suivie', 'La Poste — Tracked letter', 'La Poste — Nachverfolgbarer Brief', 'La Poste — Carta con seguimiento', 'La Poste — Lettera tracciata']) }, get short() { return L(['Lettre suivie', 'Tracked letter', 'Nachverfolgbarer Brief', 'Carta con seguimiento', 'Lettera tracciata']) }, modes: ['home'],
    get hint() { return L(['Dans la boîte aux lettres, sans signature. Pour une carte de faible valeur.', 'In the mailbox, no signature. For a low-value card.', 'Im Briefkasten, ohne Unterschrift. Für eine Karte von geringem Wert.', 'En el buzón, sin firma. Para una carta de poco valor.', 'Nella cassetta della posta, senza firma. Per una carta di poco valore.']) },
    createUrl: 'https://www.laposte.fr/', get createLabel() { return L(['Ouvrir le site de La Poste', 'Open the La Poste website', 'La-Poste-Website öffnen', 'Abrir el sitio de La Poste', 'Apri il sito di La Poste']) },
    trackUrl: n => `https://www.laposte.fr/outils/suivre-vos-envois?code=${encodeURIComponent(n)}`,
    get steps() {
      return [
        L(['Protège la carte (sleeve rigide + top loader, enveloppe cartonnée rigide).', 'Protect the card (rigid sleeve + top loader, rigid cardboard envelope).', 'Schütze die Karte (harte Sleeve + Toploader, steifer Pappumschlag).', 'Protege la carta (funda rígida + top loader, sobre de cartón rígido).', 'Proteggi la carta (bustina rigida + top loader, busta di cartone rigido).']),
        L(['Sur laposte.fr, prends une Lettre suivie en ligne (ou achète-la au bureau de poste) et saisis l’adresse ci-dessous.', 'On laposte.fr, get a tracked letter online (or buy it at the post office) and enter the address below.', 'Buche auf laposte.fr online einen nachverfolgbaren Brief (oder kaufe ihn im Postamt) und gib unten die Adresse ein.', 'En laposte.fr, compra una carta con seguimiento en línea (o en la oficina de correos) e introduce la dirección de abajo.', 'Su laposte.fr prendi una lettera tracciata online (o acquistala all’ufficio postale) e inserisci l’indirizzo qui sotto.']),
        L(['Dépose l’envoi à La Poste, puis note le numéro de suivi plus bas.', 'Drop the parcel off at La Poste, then enter the tracking number below.', 'Gib die Sendung bei La Poste ab und trage unten die Sendungsnummer ein.', 'Deja el envío en La Poste y anota después el número de seguimiento más abajo.', 'Consegna la spedizione a La Poste, poi annota il numero di tracciamento qui sotto.']),
      ]
    },
  },
  laposte_colissimo: {
    label: 'La Poste — Colissimo', short: 'Colissimo', modes: ['home', 'relay'],
    get hint() { return L(['À domicile ou en point de retrait, avec suivi. Pour une carte de valeur.', 'To home or a pickup point, with tracking. For a valuable card.', 'Nach Hause oder an eine Abholstelle, mit Sendungsverfolgung. Für eine wertvolle Karte.', 'A domicilio o en punto de recogida, con seguimiento. Para una carta de valor.', 'A domicilio o in punto di ritiro, con tracciamento. Per una carta di valore.']) },
    createUrl: 'https://www.laposte.fr/', get createLabel() { return L(['Ouvrir le site de La Poste', 'Open the La Poste website', 'La-Poste-Website öffnen', 'Abrir el sitio de La Poste', 'Apri il sito di La Poste']) },
    trackUrl: n => `https://www.laposte.fr/outils/suivre-vos-envois?code=${encodeURIComponent(n)}`,
    get steps() {
      return [
        L(['Protège la carte (sleeve rigide + top loader, petit carton rigide).', 'Protect the card (rigid sleeve + top loader, small rigid box).', 'Schütze die Karte (harte Sleeve + Toploader, kleiner stabiler Karton).', 'Protege la carta (funda rígida + top loader, caja pequeña rígida).', 'Proteggi la carta (bustina rigida + top loader, piccola scatola rigida).']),
        L(['Sur laposte.fr, crée ton envoi Colissimo en ligne avec l’adresse (ou le point de retrait) ci-dessous, et imprime l’étiquette — ou dépose le colis en bureau de poste.', 'On laposte.fr, create your Colissimo shipment online with the address (or pickup point) below, and print the label — or drop the parcel off at a post office.', 'Erstelle auf laposte.fr online deine Colissimo-Sendung mit der Adresse (oder Abholstelle) unten und drucke das Etikett aus — oder gib das Paket im Postamt ab.', 'En laposte.fr, crea tu envío Colissimo en línea con la dirección (o el punto de recogida) de abajo e imprime la etiqueta — o deja el paquete en la oficina de correos.', 'Su laposte.fr, crea la tua spedizione Colissimo online con l’indirizzo (o il punto di ritiro) qui sotto e stampa l’etichetta — oppure consegna il pacco all’ufficio postale.']),
        L(['Pour une carte de valeur, regarde l’option d’assurance du transporteur.', 'For a valuable card, check the carrier’s insurance option.', 'Bei einer wertvollen Karte: Sieh dir die Versicherungsoption des Transporteurs an.', 'Para una carta de valor, consulta la opción de seguro del transportista.', 'Per una carta di valore, controlla l’opzione di assicurazione del corriere.']),
        L(['Dépose le colis, puis note le numéro de suivi plus bas.', 'Drop off the parcel, then enter the tracking number below.', 'Gib das Paket ab und trage unten die Sendungsnummer ein.', 'Deja el paquete y anota después el número de seguimiento más abajo.', 'Consegna il pacco, poi annota il numero di tracciamento qui sotto.']),
      ]
    },
  },
  mondial_relay: {
    label: 'Mondial Relay', short: 'Mondial Relay', modes: ['relay'],
    get hint() { return L(['Livraison dans un point relais choisi par l’acheteur.', 'Delivery to a pickup point chosen by the buyer.', 'Lieferung an eine vom Käufer gewählte Abholstelle.', 'Entrega en un punto de recogida elegido por el comprador.', 'Consegna in un punto di ritiro scelto dall’acquirente.']) },
    createUrl: 'https://www.mondialrelay.fr/envoi-de-colis/', findUrl: 'https://www.mondialrelay.fr/trouver-le-point-relais-le-plus-proche-de-chez-moi/', get createLabel() { return L(['Ouvrir le site de Mondial Relay', 'Open the Mondial Relay website', 'Mondial-Relay-Website öffnen', 'Abrir el sitio de Mondial Relay', 'Apri il sito di Mondial Relay']) },
    trackUrl: (n, postal) => `https://www.mondialrelay.fr/suivi-de-colis/?numeroExpedition=${encodeURIComponent(n)}${postal ? `&codePostal=${encodeURIComponent(postal)}` : ''}`,
    get steps() {
      return [
        L(['Protège la carte (sleeve rigide + top loader, petit carton rigide).', 'Protect the card (rigid sleeve + top loader, small rigid box).', 'Schütze die Karte (harte Sleeve + Toploader, kleiner stabiler Karton).', 'Protege la carta (funda rígida + top loader, caja pequeña rígida).', 'Proteggi la carta (bustina rigida + top loader, piccola scatola rigida).']),
        L(['Sur mondialrelay.fr, crée ton envoi vers le point relais ci-dessous et imprime l’étiquette (ou utilise l’option sans étiquette si elle est proposée).', 'On mondialrelay.fr, create your shipment to the pickup point below and print the label (or use the label-free option if offered).', 'Erstelle auf mondialrelay.fr deine Sendung an die Abholstelle unten und drucke das Etikett aus (oder nutze die Option ohne Etikett, falls angeboten).', 'En mondialrelay.fr, crea tu envío al punto de recogida de abajo e imprime la etiqueta (o usa la opción sin etiqueta si se ofrece).', 'Su mondialrelay.fr, crea la tua spedizione verso il punto di ritiro qui sotto e stampa l’etichetta (oppure usa l’opzione senza etichetta se disponibile).']),
        L(['Dépose le colis dans un point relais, puis note le numéro d’expédition plus bas.', 'Drop the parcel off at a pickup point, then enter the shipment number below.', 'Gib das Paket an einer Abholstelle ab und trage unten die Sendungsnummer ein.', 'Deja el paquete en un punto de recogida y anota después el número de envío más abajo.', 'Consegna il pacco in un punto di ritiro, poi annota il numero di spedizione qui sotto.']),
      ]
    },
  },
}

export const STATUS_LABEL: Record<ShipmentStatus, string> = {
  get requested() { return L(['Demande envoyée', 'Request sent', 'Anfrage gesendet', 'Solicitud enviada', 'Richiesta inviata']) },
  get shipped() { return L(['Expédié', 'Shipped', 'Versendet', 'Enviado', 'Spedito']) },
  get delivered() { return L(['Reçu ✓', 'Received ✓', 'Erhalten ✓', 'Recibido ✓', 'Ricevuto ✓']) },
  get cancelled() { return L(['Annulé', 'Cancelled', 'Storniert', 'Cancelado', 'Annullato']) },
}

export interface ShipmentInput {
  sellerId: string
  cardIds: string[]
  note: string
  carrier: Carrier
  deliveryMode: DeliveryMode
  recipientName: string
  addressLine1: string
  addressLine2: string
  postalCode: string
  city: string
  phone: string
  email: string
  relayLabel: string
  relayLat: number | null
  relayLng: number | null
}

const trim = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

// Valide et nettoie une demande de livraison (même règles côté formulaire et côté serveur).
export function validateShipmentInput(raw: unknown): { ok: true; value: ShipmentInput } | { ok: false; error: string } {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const carrier = b.carrier as Carrier
  if (!(carrier in CARRIERS)) return { ok: false, error: L(['Choisis un transporteur.', 'Choose a carrier.', 'Wähle einen Transporteur.', 'Elige un transportista.', 'Scegli un corriere.']) }
  const deliveryMode = b.deliveryMode as DeliveryMode
  if (deliveryMode !== 'home' && deliveryMode !== 'relay') return { ok: false, error: L(['Choisis le mode de livraison.', 'Choose the delivery method.', 'Wähle die Liefermethode.', 'Elige el modo de entrega.', 'Scegli la modalità di consegna.']) }
  if (!CARRIERS[carrier].modes.includes(deliveryMode)) return { ok: false, error: L(['Ce transporteur ne propose pas ce mode de livraison.', 'This carrier does not offer this delivery method.', 'Dieser Transporteur bietet diese Liefermethode nicht an.', 'Este transportista no ofrece este modo de entrega.', 'Questo corriere non offre questa modalità di consegna.']) }

  const sellerId = trim(b.sellerId)
  const cardIds = Array.isArray(b.cardIds) ? b.cardIds.filter((x): x is string => typeof x === 'string').slice(0, 30) : []
  const note = trim(b.note).slice(0, 300)
  if (!sellerId) return { ok: false, error: L(['Vendeur manquant.', 'Seller missing.', 'Verkäufer fehlt.', 'Falta el vendedor.', 'Venditore mancante.']) }
  if (cardIds.length === 0 && note.length < 3) return { ok: false, error: L(['Choisis au moins une carte ou décris ce que tu achètes.', 'Choose at least one card or describe what you are buying.', 'Wähle mindestens eine Karte oder beschreibe, was du kaufst.', 'Elige al menos una carta o describe lo que compras.', 'Scegli almeno una carta o descrivi cosa acquisti.']) }

  const recipientName = trim(b.recipientName).slice(0, 80)
  const addressLine1 = trim(b.addressLine1).slice(0, 120)
  const addressLine2 = trim(b.addressLine2).slice(0, 120)
  const postalCode = trim(b.postalCode)
  const city = trim(b.city).slice(0, 60)
  const phone = trim(b.phone).slice(0, 20)
  const relayLabel = trim(b.relayLabel).slice(0, 200)
  const email = trim(b.email).slice(0, 120)
  const num = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? Math.round(v * 1e6) / 1e6 : null)
  const relayLat = deliveryMode === 'relay' ? num(b.relayLat, -90, 90) : null
  const relayLng = deliveryMode === 'relay' ? num(b.relayLng, -180, 180) : null

  if (recipientName.length < 2) return { ok: false, error: L(['Indique le nom du destinataire.', 'Enter the recipient’s name.', 'Gib den Namen des Empfängers an.', 'Indica el nombre del destinatario.', 'Indica il nome del destinatario.']) }
  if (!/^\d{5}$/.test(postalCode)) return { ok: false, error: L(['Code postal à 5 chiffres (France uniquement pour le moment).', '5-digit postal code (France only for now).', '5-stellige Postleitzahl (vorerst nur Frankreich).', 'Código postal de 5 cifras (solo Francia por ahora).', 'CAP a 5 cifre (solo Francia per ora).']) }
  if (city.length < 2) return { ok: false, error: L(['Indique la ville.', 'Enter the city.', 'Gib die Stadt an.', 'Indica la ciudad.', 'Indica la città.']) }
  if (deliveryMode === 'home' && addressLine1.length < 3) return { ok: false, error: L(['Indique l’adresse de livraison.', 'Enter the delivery address.', 'Gib die Lieferadresse an.', 'Indica la dirección de entrega.', 'Indica l’indirizzo di consegna.']) }
  if (deliveryMode === 'relay' && relayLabel.length < 3) return { ok: false, error: L(['Indique le point relais / point de retrait choisi (nom et adresse).', 'Enter the chosen pickup point (name and address).', 'Gib die gewählte Abholstelle an (Name und Adresse).', 'Indica el punto de recogida elegido (nombre y dirección).', 'Indica il punto di ritiro scelto (nome e indirizzo).']) }
  if (!phone) return { ok: false, error: L(['Indique ton numéro de téléphone.', 'Enter your phone number.', 'Gib deine Telefonnummer an.', 'Indica tu número de teléfono.', 'Indica il tuo numero di telefono.']) }
  if (!/^[0-9+ .()-]{6,20}$/.test(phone)) return { ok: false, error: L(['Numéro de téléphone non valide.', 'Invalid phone number.', 'Ungültige Telefonnummer.', 'Número de teléfono no válido.', 'Numero di telefono non valido.']) }

  if (!email) return { ok: false, error: L(['Indique ton adresse e-mail.', 'Enter your email address.', 'Gib deine E-Mail-Adresse an.', 'Indica tu correo electrónico.', 'Indica il tuo indirizzo e-mail.']) }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: L(['Adresse e-mail non valide.', 'Invalid email address.', 'Ungültige E-Mail-Adresse.', 'Dirección de correo no válida.', 'Indirizzo e-mail non valido.']) }

  return { ok: true, value: { sellerId, cardIds, note, carrier, deliveryMode, recipientName, addressLine1, addressLine2, postalCode, city, phone, email, relayLabel, relayLat, relayLng } }
}

export const validTracking = (t: unknown): t is string => typeof t === 'string' && /^[A-Za-z0-9 -]{4,40}$/.test(t.trim())

// Conseil de transporteur selon la valeur déclarée (somme des prix des cartes) -- simple indication.
export function carrierAdvice(value: number | null): string | null {
  if (value == null) return null
  if (value >= 100) return L(['Carte de valeur : privilégie un envoi suivi avec assurance (Colissimo ou Mondial Relay).', 'Valuable card: prefer tracked shipping with insurance (Colissimo or Mondial Relay).', 'Wertvolle Karte: Bevorzuge einen versicherten Versand mit Sendungsverfolgung (Colissimo oder Mondial Relay).', 'Carta de valor: prioriza un envío con seguimiento y seguro (Colissimo o Mondial Relay).', 'Carta di valore: preferisci una spedizione tracciata con assicurazione (Colissimo o Mondial Relay).'])
  if (value >= 30) return L(['Un envoi suivi (Colissimo, Mondial Relay ou Lettre suivie) est recommandé.', 'Tracked shipping (Colissimo, Mondial Relay or tracked letter) is recommended.', 'Ein Versand mit Sendungsverfolgung (Colissimo, Mondial Relay oder nachverfolgbarer Brief) wird empfohlen.', 'Se recomienda un envío con seguimiento (Colissimo, Mondial Relay o carta con seguimiento).', 'Si consiglia una spedizione tracciata (Colissimo, Mondial Relay o lettera tracciata).'])
  return null
}

// Avertissement affiché dans tous les écrans de livraison (voir aussi les CGU, articles 7 et 11).
export const disclaimer = () => L(['Memorabilius met seulement en relation acheteurs et vendeurs : le site n’intervient ni dans le paiement, ni dans l’envoi, ni dans l’état de la carte. Il n’est pas responsable d’un défaut de paiement, d’un colis non envoyé, perdu, abîmé ou non conforme, ni d’un litige entre membres.', 'Memorabilius only puts buyers and sellers in touch: the site is not involved in the payment, the shipping or the condition of the card. It is not responsible for a failure to pay, a parcel that is not sent, lost, damaged or not as described, or a dispute between members.', 'Memorabilius bringt Käufer und Verkäufer lediglich zusammen: Die Seite ist weder an der Zahlung noch am Versand noch am Zustand der Karte beteiligt. Sie haftet nicht für ausbleibende Zahlungen, nicht versendete, verlorene, beschädigte oder nicht beschreibungsgemäße Pakete oder für Streitigkeiten zwischen Mitgliedern.', 'Memorabilius solo pone en contacto a compradores y vendedores: el sitio no interviene en el pago, en el envío ni en el estado de la carta. No es responsable de un impago, de un paquete no enviado, perdido, dañado o no conforme, ni de un litigio entre miembros.', 'Memorabilius mette solo in contatto acquirenti e venditori: il sito non interviene né nel pagamento, né nella spedizione, né nello stato della carta. Non è responsabile di un mancato pagamento, di un pacco non spedito, smarrito, danneggiato o non conforme, né di una controversia tra membri.'])
export const disclaimerShort = () => L(['Memorabilius n’intervient pas dans la transaction (paiement, envoi, litiges) et n’est pas responsable d’un défaut de paiement ou d’envoi.', 'Memorabilius is not involved in the transaction (payment, shipping, disputes) and is not responsible for a failure to pay or to ship.', 'Memorabilius ist nicht an der Transaktion beteiligt (Zahlung, Versand, Streitfälle) und haftet nicht für ausbleibende Zahlung oder ausbleibenden Versand.', 'Memorabilius no interviene en la transacción (pago, envío, litigios) y no es responsable de un impago o de un envío no realizado.', 'Memorabilius non interviene nella transazione (pagamento, spedizione, controversie) e non è responsabile di un mancato pagamento o di una mancata spedizione.'])
