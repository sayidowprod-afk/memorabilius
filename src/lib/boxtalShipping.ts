// Bordereaux automatiques Boxtal (API v3) : création de l'envoi, bordereau PDF et suivi. Serveur uniquement.
// Variables : BOXTAL_V3_ACCESS_KEY / BOXTAL_V3_SECRET_KEY (application « API v3 » du portail développeur), BOXTAL_V3_BASE (par défaut le serveur de TEST
// https://api.boxtal.build : commandes fictives, jamais facturées ; en production https://api.boxtal.com), BOXTAL_V3_OFFER (offre, par défaut Mondial Relay),
// BOXTAL_V3_CONTENT_ID (catégorie de contenu, sinon cherchée automatiquement).

const SANDBOX = 'https://api.boxtal.build'
export const boxtalBase = () => (process.env.BOXTAL_V3_BASE || SANDBOX).replace(/\/$/, '')
export const boxtalIsSandbox = () => boxtalBase().includes('boxtal.build')
export const labelsEnabled = () => !!(process.env.BOXTAL_V3_ACCESS_KEY && process.env.BOXTAL_V3_SECRET_KEY)
const offerCode = () => process.env.BOXTAL_V3_OFFER || 'MONR-CpourToi'

async function call(path: string, init: RequestInit = {}): Promise<{ status: number; json: Record<string, unknown> | null }> {
  const auth = 'Basic ' + Buffer.from(`${process.env.BOXTAL_V3_ACCESS_KEY}:${process.env.BOXTAL_V3_SECRET_KEY}`).toString('base64')
  const res = await fetch(boxtalBase() + path, {
    ...init,
    headers: { Authorization: auth, Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(init.headers || {}) },
    signal: AbortSignal.timeout(20000),
  })
  const text = await res.text()
  let json: Record<string, unknown> | null = null
  try { json = text ? JSON.parse(text) : null } catch { json = null }
  if (!res.ok) console.error('[boxtal-v3]', init.method || 'GET', path, res.status, text.slice(0, 300))
  return { status: res.status, json }
}

// Numéro de mobile au format international sans « + » (33612345678). Renvoie null si ce n'est pas un mobile français.
export function frenchMobile(raw: string): string | null {
  let d = raw.replace(/[^\d+]/g, '')
  if (d.startsWith('+')) d = d.slice(1)
  if (d.startsWith('00')) d = d.slice(2)
  if (d.startsWith('0')) d = '33' + d.slice(1)
  return /^33[67]\d{8}$/.test(d) ? d : null
}

let contentCache: string | null = null
async function contentCategoryId(): Promise<string | null> {
  if (process.env.BOXTAL_V3_CONTENT_ID) return process.env.BOXTAL_V3_CONTENT_ID
  if (contentCache) return contentCache
  const { json } = await call('/shipping/v3.1/content-category')
  const list = (json?.content ?? json?.contents ?? []) as Array<Record<string, unknown>>
  if (!Array.isArray(list) || !list.length) return null
  // « Produits culturels : livres, jeux, CD, DVD » convient aux cartes à jouer et à collectionner ; à défaut, une catégorie de collection.
  const pick = list.find(c => /jeux/i.test(String(c.label))) ?? list.find(c => /collection/i.test(String(c.label))) ?? list[0]
  const id = typeof pick.id === 'string' ? pick.id : null
  if (id) contentCache = id
  return id
}

export interface LabelParty { firstName: string; lastName: string; email: string; phone: string }
export interface LabelOrderInput {
  from: LabelParty & { street: string; postalCode: string; city: string }
  to: LabelParty & { street: string; postalCode: string; city: string }
  relayCode: string // point relais d'arrivée choisi par l'acheteur
  dropoffCode?: string // point relais où le vendeur dépose le colis (facultatif)
  value: number // valeur déclarée des cartes (€)
}

export async function createOrder(i: LabelOrderInput): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const contentId = await contentCategoryId()
  if (!contentId) return { ok: false, error: 'Catégorie de contenu Boxtal introuvable.' }
  const party = (p: LabelOrderInput['from']) => ({
    type: 'RESIDENTIAL',
    contact: { firstName: p.firstName, lastName: p.lastName, email: p.email, phone: p.phone },
    location: { street: p.street, city: p.city, postalCode: p.postalCode, countryIsoCode: 'FR' },
  })
  const body = {
    shippingOfferCode: offerCode(),
    labelType: 'PDF_A4',
    insured: false,
    shipment: {
      fromAddress: party(i.from),
      toAddress: party(i.to),
      pickupPointCode: i.relayCode,
      ...(i.dropoffCode ? { dropoffPointCode: i.dropoffCode } : {}),
      packages: [{ type: 'PARCEL', value: { value: Math.max(1, Math.round(i.value * 100) / 100), currency: 'EUR' }, length: 22, width: 16, height: 2, weight: 0.2 }],
      content: { id: contentId, description: 'Cartes de collection' },
    },
  }
  const { status, json } = await call('/shipping/v3.1/shipping-order', { method: 'POST', body: JSON.stringify(body) })
  const content = (json?.content ?? null) as Record<string, unknown> | null
  const id = content && typeof content.id === 'string' ? content.id : ''
  if (status >= 200 && status < 300 && id) return { ok: true, id }
  const msg = json && (json.message || (json.error as string) || (Array.isArray(json.errors) ? JSON.stringify(json.errors).slice(0, 200) : '')) || `Boxtal a refusé la commande (code ${status}).`
  return { ok: false, error: String(msg) }
}

export async function getLabel(orderId: string): Promise<{ url: string; format: string } | null> {
  const { status, json } = await call(`/shipping/v3.1/shipping-order/${encodeURIComponent(orderId)}/shipping-document`)
  if (status !== 200) return null
  const docs = (json?.content ?? json?.documents ?? []) as Array<{ url?: string; type?: string; format?: string }>
  const label = Array.isArray(docs) ? docs.find(d => d.type === 'LABEL' && d.url) : null
  return label?.url ? { url: label.url, format: label.format || 'PDF_A4' } : null
}

export async function getTracking(orderId: string): Promise<{ trackingNumber: string | null; message: string | null; isFinal: boolean; url: string | null } | null> {
  const { status, json } = await call(`/shipping/v3.1/shipping-order/${encodeURIComponent(orderId)}/tracking`)
  if (status !== 200) return null
  const list = (json?.content ?? []) as Array<Record<string, unknown>>
  const t = Array.isArray(list) ? list[0] : null
  if (!t) return null
  return { trackingNumber: (t.trackingNumber as string) || null, message: (t.message as string) || null, isFinal: !!t.isFinal, url: (t.packageTrackingUrl as string) || null }
}
