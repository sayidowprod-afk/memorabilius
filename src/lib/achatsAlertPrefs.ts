// Préférences d'alertes de « Mes achats » : quelles alertes recevoir et plage « ne pas déranger » (le push est coupé,
// la cloche reste). Partagé entre la page (réglages) et le serveur (envoi des alertes).
import type { Tr } from '@/lib/i18nFeature'

export type AlertKind = 'surenchere' | 'fin1h' | 'fin5min' | 'resultat' | 'seuil' | 'limite'
  | 'vente_enchere' | 'vente_suivi' | 'vente_fin' | 'vente_resultat' | 'vente_expedition' // « Mes ventes » : mes annonces eBay

export type AlertPrefs = Record<AlertKind, boolean> & { nuit: boolean; nuitDebut: number; nuitFin: number }

export const DEFAULT_PREFS: AlertPrefs = {
  surenchere: true, fin1h: true, fin5min: true, resultat: true, seuil: true, limite: true,
  vente_enchere: true, vente_suivi: true, vente_fin: true, vente_resultat: true, vente_expedition: true,
  nuit: false, nuitDebut: 23, nuitFin: 8,
}

export const ALERT_LABELS: Array<{ kind: AlertKind; label: Tr; sub: Tr; group?: 'achat' | 'vente' }> = [
  { kind: 'surenchere', label: ['Surenchère', 'Outbid', 'Überboten', 'Superada', 'Offerta superata'], sub: ['Quelqu’un dépasse ton enchère', 'Someone outbids you', 'Jemand überbietet dich', 'Alguien supera tu puja', 'Qualcuno supera la tua offerta'] },
  { kind: 'fin1h', label: ['Fin dans 1 h', 'Ends in 1 h', 'Endet in 1 Std.', 'Termina en 1 h', 'Termina tra 1 h'], sub: ['Une enchère ou un article suivi se termine bientôt', 'An auction or a followed item ends soon', 'Eine Auktion oder ein beobachteter Artikel endet bald', 'Una subasta o un artículo seguido termina pronto', 'Un’asta o un articolo seguito sta per terminare'] },
  { kind: 'fin5min', label: ['Dernière minute', 'Last minute', 'Letzte Minute', 'Último minuto', 'Ultimo minuto'], sub: ['Rappel environ 5 min avant la fin de tes enchères', 'Reminder about 5 min before your auctions end', 'Erinnerung etwa 5 Min. vor dem Ende deiner Auktionen', 'Recordatorio unos 5 min antes del final de tus subastas', 'Promemoria circa 5 min prima della fine delle tue aste'] },
  { kind: 'resultat', label: ['Résultat', 'Result', 'Ergebnis', 'Resultado', 'Risultato'], sub: ['Enchère gagnée ou perdue', 'Auction won or lost', 'Auktion gewonnen oder verloren', 'Subasta ganada o perdida', 'Asta vinta o persa'] },
  { kind: 'seuil', label: ['Prix sous ton seuil', 'Price below your threshold', 'Preis unter deiner Schwelle', 'Precio por debajo de tu umbral', 'Prezzo sotto la tua soglia'], sub: ['Un article suivi passe sous le prix que tu as fixé', 'A followed item drops below the price you set', 'Ein beobachteter Artikel fällt unter den von dir festgelegten Preis', 'Un artículo seguido baja del precio que fijaste', 'Un articolo seguito scende sotto il prezzo che hai fissato'] },
  { kind: 'limite', label: ['Limite approchée', 'Limit approaching', 'Limit nähert sich', 'Límite cercano', 'Limite vicino'], sub: ['Une enchère atteint 90 % de ta limite perso', 'A bid reaches 90% of your personal limit', 'Ein Gebot erreicht 90 % deines persönlichen Limits', 'Una puja alcanza el 90 % de tu límite personal', 'Un’offerta raggiunge il 90% del tuo limite personale'] },
  { kind: 'vente_enchere', label: ['Nouvelle enchère sur mon annonce', 'New bid on my listing', 'Neues Gebot auf meine Anzeige', 'Nueva puja en mi anuncio', 'Nuova offerta sul mio annuncio'], sub: ['Quelqu’un enchérit sur une de tes annonces eBay', 'Someone bids on one of your eBay listings', 'Jemand bietet auf eine deiner eBay-Anzeigen', 'Alguien puja por uno de tus anuncios de eBay', 'Qualcuno fa un’offerta su uno dei tuoi annunci eBay'], group: 'vente' },
  { kind: 'vente_suivi', label: ['Nouveaux suiveurs', 'New watchers', 'Neue Beobachter', 'Nuevos seguidores', 'Nuovi osservatori'], sub: ['Des personnes se mettent à suivre une de tes annonces', 'People start watching one of your listings', 'Personen beobachten eine deiner Anzeigen', 'Hay personas que empiezan a seguir uno de tus anuncios', 'Alcune persone iniziano a seguire un tuo annuncio'], group: 'vente' },
  { kind: 'vente_fin', label: ['Fin dans 1 h', 'Ends in 1 h', 'Endet in 1 Std.', 'Termina en 1 h', 'Termina tra 1 h'], sub: ['Une de tes annonces se termine bientôt', 'One of your listings ends soon', 'Eine deiner Anzeigen endet bald', 'Uno de tus anuncios termina pronto', 'Uno dei tuoi annunci sta per terminare'], group: 'vente' },
  { kind: 'vente_resultat', label: ['Résultat d’une annonce', 'Listing result', 'Ergebnis einer Anzeige', 'Resultado de un anuncio', 'Risultato di un annuncio'], sub: ['Vendue (à qui, à quel prix) ou terminée sans acheteur', 'Sold (to whom, at what price) or ended without a buyer', 'Verkauft (an wen, zu welchem Preis) oder ohne Käufer beendet', 'Vendida (a quién, a qué precio) o terminada sin comprador', 'Venduta (a chi, a che prezzo) o terminata senza acquirente'], group: 'vente' },
  { kind: 'vente_expedition', label: ['Colis à expédier', 'Parcel to ship', 'Paket zu versenden', 'Paquete por enviar', 'Pacco da spedire'], sub: ['Une vente payée depuis plus de 2 jours n’est pas expédiée', 'A sale paid for more than 2 days ago has not been shipped', 'Ein seit mehr als 2 Tagen bezahlter Verkauf wurde nicht versendet', 'Una venta pagada hace más de 2 días no se ha enviado', 'Una vendita pagata da più di 2 giorni non è stata spedita'], group: 'vente' },
]

export function normPrefs(raw: unknown): AlertPrefs {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const hour = (v: unknown, d: number) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 23 ? v : d)
  const out = { ...DEFAULT_PREFS }
  for (const k of ['surenchere', 'fin1h', 'fin5min', 'resultat', 'seuil', 'limite', 'vente_enchere', 'vente_suivi', 'vente_fin', 'vente_resultat', 'vente_expedition', 'nuit'] as const) if (typeof o[k] === 'boolean') out[k] = o[k] as boolean
  out.nuitDebut = hour(o.nuitDebut, DEFAULT_PREFS.nuitDebut)
  out.nuitFin = hour(o.nuitFin, DEFAULT_PREFS.nuitFin)
  return out
}

// Heure de Paris (les membres sont en France pour l'essentiel)
export function parisHour(d = new Date()): number {
  return Number(new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', hour12: false, timeZone: 'Europe/Paris' }).format(d)) % 24
}

export function inQuietHours(p: AlertPrefs, d = new Date()): boolean {
  if (!p.nuit) return false
  const h = parisHour(d)
  return p.nuitDebut === p.nuitFin ? false : p.nuitDebut < p.nuitFin ? h >= p.nuitDebut && h < p.nuitFin : h >= p.nuitDebut || h < p.nuitFin
}
