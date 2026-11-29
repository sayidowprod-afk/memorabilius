'use client'
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { EXTRA_CSS } from '@/components/AchatExtras'
import { MA_CSS } from '@/components/MesAchatsView'
import { askConfirm } from '@/components/ConfirmHost'
import { makeUseT, translate, type Tr } from '@/lib/i18nFeature'
import { currentLocale } from '@/lib/uiLocale'
import { useLang } from '@/lib/LangContext'

const useT = makeUseT({
  ongoingSub1: ['envoi en cours · {n} carte', 'submission in progress · {n} card', 'laufende Einsendung · {n} Karte', 'envío en curso · {n} carta', 'invio in corso · {n} carta'],
  ongoingSubN: ['envois en cours · {n} cartes', 'submissions in progress · {n} cards', 'laufende Einsendungen · {n} Karten', 'envíos en curso · {n} cartas', 'invii in corso · {n} carte'],
  cardsCount1: ['{n} carte', '{n} card', '{n} Karte', '{n} carta', '{n} carta'],
  cardsCountN: ['{n} cartes', '{n} cards', '{n} Karten', '{n} cartas', '{n} carte'],
  lateOne: ['retard sur le retour estimé', 'late against the estimated return', 'verspätet gegenüber der geschätzten Rückkehr', 'con retraso sobre el regreso estimado', 'in ritardo sul ritorno stimato'],
  lateMany: ['retards sur le retour estimé', 'late against the estimated return', 'verspätet gegenüber der geschätzten Rückkehr', 'con retraso sobre el regreso estimado', 'in ritardo sul ritorno stimato'],
  stPrepare: ['Préparé', 'Prepared', 'Vorbereitet', 'Preparado', 'Preparato'],
  stSent: ['Envoyé', 'Sent', 'Gesendet', 'Enviado', 'Inviato'],
  stRecu: ['Reçu par la société', 'Received by the company', 'Von der Firma erhalten', 'Recibido por la empresa', 'Ricevuto dalla società'],
  stGrading: ['En gradation', 'Being graded', 'Im Grading', 'En gradación', 'In gradazione'],
  stReturned: ['Retourné', 'Returned', 'Zurückgesendet', 'Devuelto', 'Restituito'],
  stDone: ['Terminé', 'Done', 'Abgeschlossen', 'Terminado', 'Terminato'],
  fOngoing: ['En cours', 'In progress', 'Laufend', 'En curso', 'In corso'],
  fileRef: ['Dossier {r}', 'File {r}', 'Vorgang {r}', 'Expediente {r}', 'Pratica {r}'],
  gradedOne: [' · {n} note reçue', ' · {n} grade received', ' · {n} Note erhalten', ' · {n} nota recibida', ' · {n} voto ricevuto'],
  gradedMany: [' · {n} notes reçues', ' · {n} grades received', ' · {n} Noten erhalten', ' · {n} notas recibidas', ' · {n} voti ricevuti'],
  returnToday: ['Retour estimé aujourd’hui', 'Estimated return today', 'Geschätzte Rückkehr heute', 'Regreso estimado hoy', 'Ritorno stimato oggi'],
  markAs: ['→ Marquer « {s} »', '→ Mark as “{s}”', '→ Als „{s}“ markieren', '→ Marcar como «{s}»', '→ Segna come «{s}»'],
  suiviGradation: ['Suivi gradation', 'Grading tracking', 'Grading-Verfolgung', 'Seguimiento de gradación', 'Tracciamento gradazione'],
  tesEnvoisChezPsa: ['Tes envois chez PSA, BGS, CGC… et leur retour.', 'Your submissions to PSA, BGS, CGC… and their return.', 'Deine Einsendungen bei PSA, BGS, CGC… und ihre Rückkehr.', 'Tus envíos a PSA, BGS, CGC… y su regreso.', 'I tuoi invii a PSA, BGS, CGC… e il loro ritorno.'],
  estimerLEtatD: ['Estimer l’état d’une carte avant l’envoi', 'Estimate a card’s condition before sending', 'Zustand einer Karte vor dem Einsenden schätzen', 'Estimar el estado de una carta antes del envío', 'Stima lo stato di una carta prima dell’invio'],
  nouvelEnvoi: ['+ Nouvel envoi', '+ New submission', '+ Neue Einsendung', '+ Nuevo envío', '+ Nuovo invio'],
  deFraisDeGradation: ['de frais de gradation en {v0}', 'in grading fees in {v0}', 'an Grading-Kosten in {v0}', 'de gastos de gradación en {v0}', 'di spese di gradazione nel {v0}'],
  termines: ['Terminés', 'Done', 'Abgeschlossen', 'Terminados', 'Terminati'],
  tous: ['Tous', 'All', 'Alle', 'Todos', 'Tutti'],
  aucunEnvoiPourL: ['Aucun envoi pour l’instant', 'No submission yet', 'Noch keine Einsendung', 'Aún no hay envíos', 'Ancora nessun invio'],
  noteIciLesCartes: ['Note ici les cartes que tu envoies en gradation : dates, n° de dossier, coût et retour estimé. À leur retour, la note se reporte sur tes fiches.', 'Note here the cards you send for grading: dates, file number, cost and estimated return. When they come back, the grade is carried over to your cards.', 'Notiere hier die Karten, die du zum Grading einsendest: Daten, Vorgangsnummer, Kosten und geschätzte Rückkehr. Bei der Rückkehr wird die Note auf deine Karten übertragen.', 'Anota aquí las cartas que envías a gradación: fechas, n.º de expediente, coste y regreso estimado. Cuando vuelvan, la nota pasa a tus fichas.', 'Annota qui le carte che invii in gradazione: date, n. di pratica, costo e ritorno stimato. Al loro ritorno, il voto passa alle tue schede.'],
  aucunEnvoiDansCette: ['Aucun envoi dans cette catégorie.', 'No submission in this category.', 'Keine Einsendung in dieser Kategorie.', 'Ningún envío en esta categoría.', 'Nessun invio in questa categoria.'],
  sansNDeDossier: ['Sans n° de dossier', 'No file number', 'Ohne Vorgangsnummer', 'Sin n.º de expediente', 'Senza n. di pratica'],
  envoyeLe: [' · envoyé le {v0}', ' · sent on {v0}', ' · gesendet am {v0}', ' · enviado el {v0}', ' · inviato il {v0}'],
  enRetardDeJ: ['En retard de {v0} j', '{v0} d late', '{v0} T. überfällig', '{v0} d de retraso', '{v0} g di ritardo'],
  retourEstimeDansJ: ['Retour estimé dans {v0} j', 'Estimated return in {v0} d', 'Geschätzte Rückkehr in {v0} T.', 'Regreso estimado en {v0} d', 'Ritorno stimato tra {v0} g'],
  statut: ['Statut : {v0}.', 'Status: {v0}.', 'Status: {v0}.', 'Estado: {v0}.', 'Stato: {v0}.'],
  notesReporteesSurTes: ['Notes reportées sur tes fiches.', 'Grades carried over to your cards.', 'Noten auf deine Karten übertragen.', 'Notas pasadas a tus fichas.', 'Voti riportati sulle tue schede.'],
  reporterLesNotesSur: ['Reporter les notes sur mes fiches', 'Carry the grades over to my cards', 'Noten auf meine Karten übertragen', 'Pasar las notas a mis fichas', 'Riporta i voti sulle mie schede'],
  modifier: ['Modifier', 'Edit', 'Bearbeiten', 'Modificar', 'Modifica'],
  supprimerCetEnvoi: ['Supprimer cet envoi ?', 'Delete this submission?', 'Diese Einsendung löschen?', '¿Eliminar este envío?', 'Eliminare questo invio?'],
  supprimer: ['Supprimer', 'Delete', 'Löschen', 'Eliminar', 'Elimina'],
  envoiEnregistre: ['Envoi enregistré.', 'Submission saved.', 'Einsendung gespeichert.', 'Envío guardado.', 'Invio salvato.'],
  coutInvalide: ['Coût invalide.', 'Invalid cost.', 'Ungültige Kosten.', 'Coste no válido.', 'Costo non valido.'],
  valeurDeclareeInvalide: ['Valeur déclarée invalide : {v0}', 'Invalid declared value: {v0}', 'Ungültiger angegebener Wert: {v0}', 'Valor declarado no válido: {v0}', 'Valore dichiarato non valido: {v0}'],
  chaqueCarteDoitAvoir: ['Chaque carte doit avoir un titre.', 'Each card must have a title.', 'Jede Karte braucht einen Titel.', 'Cada carta debe tener un título.', 'Ogni carta deve avere un titolo.'],
  modifierLEnvoi: ['Modifier l’envoi', 'Edit the submission', 'Einsendung bearbeiten', 'Modificar el envío', 'Modifica l’invio'],
  nouvelEnvoi2: ['Nouvel envoi', 'New submission', 'Neue Einsendung', 'Nuevo envío', 'Nuovo invio'],
  nouvelEnvoiEnGradation: ['Nouvel envoi en gradation', 'New grading submission', 'Neue Grading-Einsendung', 'Nuevo envío a gradación', 'Nuovo invio in gradazione'],
  societe: ['Société', 'Company', 'Firma', 'Empresa', 'Società'],
  nDeDossier: ['N° de dossier', 'File number', 'Vorgangsnummer', 'N.º de expediente', 'N. di pratica'],
  statut2: ['Statut', 'Status', 'Status', 'Estado', 'Stato'],
  coutTotal: ['Coût total (€)', 'Total cost (€)', 'Gesamtkosten (€)', 'Coste total (€)', 'Costo totale (€)'],
  gradationPortAssurance: ['Gradation + port + assurance', 'Grading + shipping + insurance', 'Grading + Versand + Versicherung', 'Gradación + envío + seguro', 'Gradazione + spedizione + assicurazione'],
  dateDEnvoi: ['Date d’envoi', 'Date sent', 'Versanddatum', 'Fecha de envío', 'Data di invio'],
  recuParLaSociete: ['Reçu par la société', 'Received by the company', 'Von der Firma erhalten', 'Recibido por la empresa', 'Ricevuto dalla società'],
  retourEstime: ['Retour estimé', 'Estimated return', 'Geschätzte Rückkehr', 'Regreso estimado', 'Ritorno stimato'],
  retourChezMoi: ['Retour chez moi', 'Back with me', 'Zurück bei mir', 'De vuelta conmigo', 'Di ritorno da me'],
  suiviDuColisAller: ['Suivi du colis aller', 'Outbound parcel tracking', 'Verfolgung des Hinpakets', 'Seguimiento del paquete de ida', 'Tracciamento del pacco di andata'],
  suiviDuColisRetour: ['Suivi du colis retour', 'Return parcel tracking', 'Verfolgung des Rückpakets', 'Seguimiento del paquete de vuelta', 'Tracciamento del pacco di ritorno'],
  cartesDeLEnvoi: ['Cartes de l’envoi ({v0})', 'Cards in the submission ({v0})', 'Karten der Einsendung ({v0})', 'Cartas del envío ({v0})', 'Carte dell’invio ({v0})'],
  titreDeLaCarte: ['Titre de la carte', 'Card title', 'Kartentitel', 'Título de la carta', 'Titolo della carta'],
  valeurDeclaree: ['Valeur déclarée €', 'Declared value €', 'Angegebener Wert €', 'Valor declarado €', 'Valore dichiarato €'],
  valeurDeclaree2: ['Valeur déclarée', 'Declared value', 'Angegebener Wert', 'Valor declarado', 'Valore dichiarato'],
  nDeCertificat: ['N° de certificat', 'Cert. no.', 'Zertifikat-Nr.', 'N.º de certificado', 'N. di certificato'],
  numeroDeCertificat: ['Numéro de certificat', 'Certificate number', 'Zertifikatsnummer', 'Número de certificado', 'Numero di certificato'],
  retirerLaCarte: ['Retirer la carte', 'Remove the card', 'Karte entfernen', 'Quitar la carta', 'Rimuovi la carta'],
  chercherDansMaCollection: ['Chercher dans ma collection (nom du joueur…)', 'Search my collection (player name…)', 'In meiner Sammlung suchen (Spielername…)', 'Buscar en mi colección (nombre del jugador…)', 'Cerca nella mia collezione (nome del giocatore…)'],
  chercherUneCarteDe: ['Chercher une carte de ma collection', 'Search a card from my collection', 'Eine Karte aus meiner Sammlung suchen', 'Buscar una carta de mi colección', 'Cerca una carta della mia collezione'],
  carte: ['Carte', 'Card', 'Karte', 'Carta', 'Carta'],
  ouUneCarteHors: ['… ou une carte hors collection (titre)', '… or a card outside the collection (title)', '… oder eine Karte außerhalb der Sammlung (Titel)', '… o una carta fuera de la colección (título)', '… oppure una carta fuori collezione (titolo)'],
  titreDUneCarte: ['Titre d’une carte hors collection', 'Title of a card outside the collection', 'Titel einer Karte außerhalb der Sammlung', 'Título de una carta fuera de la colección', 'Titolo di una carta fuori collezione'],
  ajouter: ['Ajouter', 'Add', 'Hinzufügen', 'Añadir', 'Aggiungi'],
  enregistrer: ['Enregistrer', 'Save', 'Speichern', 'Guardar', 'Salva'],
  annuler: ['Annuler', 'Cancel', 'Abbrechen', 'Cancelar', 'Annulla'],
})
type TFn = ReturnType<typeof useT>

// Suivi des envois en gradation : chaque envoi (PSA, BGS, CGC…) avec ses cartes, ses dates, son coût et son retour estimé.
// Quand les cartes reviennent, la note et le n° de certificat peuvent être reportés sur les fiches de la collection.
export type Statut = 'prepare' | 'envoye' | 'recu' | 'en_grading' | 'retourne' | 'termine'
export type EnvoiCarte = { id: string; carte_id: string | null; titre: string; photo_url: string | null; valeur_declaree: number | null; note_obtenue: string | null; numero_cert: string | null }
export type Envoi = {
  id: string; societe: string; reference: string | null; service: string | null; statut: Statut
  date_envoi: string | null; date_reception: string | null; date_retour_estimee: string | null; date_retour: string | null
  cout_total: number | null; suivi_aller: string | null; suivi_retour: string | null; notes: string | null; cartes: EnvoiCarte[]
}
export type CarteChoix = { id: string; nom: string | null; annee: string | null; collection: string | null; image_recto: string | null }

export const STATUTS: Array<{ k: Statut; label: Tr; color: string; date?: keyof Envoi }> = [
  { k: 'prepare', label: ['Préparé', 'Prepared', 'Vorbereitet', 'Preparado', 'Preparato'], color: '#3a4577' },
  { k: 'envoye', label: ['Envoyé', 'Sent', 'Gesendet', 'Enviado', 'Inviato'], color: '#2f6bff', date: 'date_envoi' },
  { k: 'recu', label: ['Reçu par la société', 'Received by the company', 'Von der Firma erhalten', 'Recibido por la empresa', 'Ricevuto dalla società'], color: '#09b1ba', date: 'date_reception' },
  { k: 'en_grading', label: ['En gradation', 'Being graded', 'Im Grading', 'En gradación', 'In gradazione'], color: '#c98a12' },
  { k: 'retourne', label: ['Retourné', 'Returned', 'Zurückgesendet', 'Devuelto', 'Restituito'], color: '#8a6cf0', date: 'date_retour' },
  { k: 'termine', label: ['Terminé', 'Done', 'Abgeschlossen', 'Terminado', 'Terminato'], color: '#1e9e57' },
]
const SOCIETES = ['PSA', 'BGS', 'CGC', 'SGC', 'PCA', 'Autre']
const DAY = 86400000
const eur = (v: number | null) => (v === null ? '—' : v.toLocaleString(currentLocale(), { style: 'currency', currency: 'EUR' }))
const dfmt = (s: string | null) => (s ? new Date(s + 'T12:00:00').toLocaleDateString(currentLocale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const idx = (s: Statut) => STATUTS.findIndex(x => x.k === s)

export type EnvoiDraft = Omit<Envoi, 'id'> & { id?: string }
export const NEW_ENVOI = (): EnvoiDraft => ({ societe: 'PSA', reference: null, service: null, statut: 'prepare', date_envoi: null, date_reception: null, date_retour_estimee: null, date_retour: null, cout_total: null, suivi_aller: null, suivi_retour: null, notes: null, cartes: [] })

// Retour attendu : jours restants (négatif = en retard). null si pas de date ou envoi déjà revenu.
function retour(e: Envoi, now: number): { jours: number; retard: boolean } | null {
  if (!e.date_retour_estimee || e.statut === 'retourne' || e.statut === 'termine') return null
  const j = Math.ceil((new Date(e.date_retour_estimee + 'T12:00:00').getTime() - now) / DAY)
  return { jours: j, retard: j < 0 }
}

export default function EnvoisGradationView({
  envois, now, loading = false, msg, onSave, onDelete, onStatus, onApply, onSearch,
}: {
  envois: Envoi[]; now: number; loading?: boolean; msg: string | null
  onSave: (d: EnvoiDraft) => Promise<string | null>
  onDelete: (id: string) => Promise<void>
  onStatus: (e: Envoi, s: Statut) => Promise<string | null>
  onApply: (e: Envoi) => Promise<string | null>
  onSearch: (q: string) => Promise<CarteChoix[]>
}) {
  const T = useT()
  const { lang } = useLang()
  const [editing, setEditing] = useState<EnvoiDraft | null>(null)
  const [note, setNote] = useState<{ text: string; ko?: boolean } | null>(null)
  const [filtre, setFiltre] = useState<'cours' | 'termines' | 'tous'>('cours')
  const flash = (err: string | null, ok: string) => setNote(err ? { text: err, ko: true } : { text: ok })
  useEffect(() => { if (!note) return; const id = setTimeout(() => setNote(null), 6000); return () => clearTimeout(id) }, [note])

  const enCours = envois.filter(e => e.statut !== 'termine')
  const cartesEnCours = enCours.reduce((a, e) => a + e.cartes.length, 0)
  const annee = new Date(now).getFullYear()
  const coutAnnee = envois.filter(e => (e.date_envoi || '').startsWith(String(annee))).reduce((a, e) => a + (e.cout_total || 0), 0)
  const retards = enCours.filter(e => retour(e, now)?.retard).length
  const shown = envois.filter(e => filtre === 'tous' || (filtre === 'cours' ? e.statut !== 'termine' : e.statut === 'termine'))

  if (loading) return (
    <div className="ma-wrap"><style>{MA_CSS}</style><style>{EXTRA_CSS}</style>
      <h1 style={{ margin: '0 0 20px', fontSize: 38 }}>{T('suiviGradation')}</h1>
      <div className="ma-stats">{[0, 1, 2].map(k => <div key={k}><span className="ma-sk" style={{ height: 28, width: '55%' }} /><span className="ma-sk" style={{ height: 12, width: '80%', marginTop: 6 }} /></div>)}</div>
    </div>
  )

  return (
    <div className="ma-wrap">
      <style>{MA_CSS}</style><style>{EXTRA_CSS}</style><style>{CSS}</style>
      <div className="ma-head">
        <div>
          <h1 style={{ margin: 0, fontSize: 38 }}>{T('suiviGradation')}</h1>
          <div className="ma-sub">{T('tesEnvoisChezPsa')} <Link href="/gradation" style={{ color: '#2f6bff', fontWeight: 700 }}>{T('estimerLEtatD')}</Link></div>
        </div>
        <div className="ma-actions"><button className="ma-btn primary" onClick={() => setEditing(NEW_ENVOI())}>{T('nouvelEnvoi')}</button></div>
      </div>

      {msg && <div className="ma-alert">{msg}</div>}
      {note && <div className={`ma-alert${note.ko ? '' : ' ok'}`} role="status">{note.text}</div>}

      <div className="ma-stats">
        <div><span className="da-num">{enCours.length}</span><small>{enCours.length > 1 ? T('ongoingSubN', { n: cartesEnCours }) : T('ongoingSub1', { n: cartesEnCours })}</small></div>
        <div><span className="da-num" style={retards ? { color: '#d6293e' } : undefined}>{retards}</span><small>{T(retards > 1 ? 'lateMany' : 'lateOne')}</small></div>
        <div><span className="da-num">{eur(coutAnnee || null)}</span><small>{T('deFraisDeGradation', { v0: annee })}</small></div>
      </div>

      {envois.length > 0 && (
        <div className="ma-filters">
          {([['cours', T('fOngoing')], ['termines', T('termines')], ['tous', T('tous')]] as const).map(([k, l]) => <button key={k} type="button" className={`ma-fchip${filtre === k ? ' on' : ''}`} aria-pressed={filtre === k} onClick={() => setFiltre(k)}>{l}</button>)}
        </div>
      )}

      {envois.length === 0 ? (
        <div className="ma-empty ma-empty-rich">
          <div className="ma-empty-ico" aria-hidden="true">📮</div>
          <b>{T('aucunEnvoiPourL')}</b>
          <p>{T('noteIciLesCartes')}</p>
          <button className="ma-btn primary" onClick={() => setEditing(NEW_ENVOI())}>{T('nouvelEnvoi')}</button>
        </div>
      ) : shown.length === 0 ? <div className="ma-empty">{T('aucunEnvoiDansCette')}</div> : (
        <div className="ma-list">
          {shown.map(e => {
            const si = idx(e.statut), next = STATUTS[si + 1], r = retour(e, now)
            const graded = e.cartes.filter(c => c.note_obtenue)
            const canApply = (e.statut === 'retourne' || e.statut === 'termine') && e.cartes.some(c => c.carte_id && c.note_obtenue)
            return (
              <article key={e.id} className="ma-card eg-card">
                <div className="ma-body">
                  <div className="ma-line">
                    <span className="ma-src" style={{ background: '#3a4577', marginRight: 0 }}>{e.societe}</span>
                    <b className="eg-ref">{e.reference ? T('fileRef', { r: e.reference }) : T('sansNDeDossier')}</b>
                    <span className="ma-tag" style={{ background: STATUTS[si].color }}>{translate(STATUTS[si].label, lang)}</span>
                    {e.service && <span className="ma-meta">{e.service}</span>}
                  </div>
                  <div className="ma-meta">
                    {T(e.cartes.length > 1 ? 'cardsCountN' : 'cardsCount1', { n: e.cartes.length })}{e.cout_total !== null ? ` · ${eur(e.cout_total)}` : ''}
                    {e.date_envoi ? T('envoyeLe', { v0: dfmt(e.date_envoi) }) : ''}
                    {graded.length ? T(graded.length > 1 ? 'gradedMany' : 'gradedOne', { n: graded.length }) : ''}
                  </div>
                  {r && <div className={`ma-clock${r.retard ? ' urgent' : ''}`}>⏱ {r.retard ? T('enRetardDeJ', { v0: Math.abs(r.jours) }) : r.jours === 0 ? T('returnToday') : T('retourEstimeDansJ', { v0: r.jours })} ({dfmt(e.date_retour_estimee)})</div>}
                  <div className="eg-steps" aria-label="Avancement">
                    {STATUTS.map((s, i) => <div key={s.k} className={`eg-step${i <= si ? ' done' : ''}${i === si ? ' now' : ''}`}><i /><span>{translate(s.label, lang)}</span></div>)}
                  </div>
                  {e.cartes.length > 0 && (
                    <div className="eg-cartes">
                      {e.cartes.slice(0, 8).map(c => (
                        <div key={c.id} className="eg-mini" title={c.titre}>
                          {c.photo_url ? <img src={c.photo_url} alt="" /> : <span aria-hidden="true">🃏</span>}
                          {c.note_obtenue && <b className="eg-note">{c.note_obtenue}</b>}
                        </div>
                      ))}
                      {e.cartes.length > 8 && <span className="ma-meta">+{e.cartes.length - 8}</span>}
                    </div>
                  )}
                  {e.notes && <div className="ma-meta ma-notetxt">📝 {e.notes}</div>}
                  <div className="ma-links">
                    {next && e.statut !== 'termine' && <button type="button" className="ma-linkbtn" onClick={async () => flash(await onStatus(e, next.k), T('statut', { v0: translate(next.label, lang) }))}>{T('markAs', { s: translate(next.label, lang) })}</button>}
                    {canApply && <button type="button" className="ma-linkbtn" onClick={async () => flash(await onApply(e), T('notesReporteesSurTes'))}>{T('reporterLesNotesSur')}</button>}
                    <button type="button" className="ma-linkbtn" onClick={() => setEditing({ ...e })}>{T('modifier')}</button>
                    <button type="button" className="ma-del" onClick={async () => { if (await askConfirm(T('supprimerCetEnvoi'), { danger: true, confirmLabel: T('supprimer') })) onDelete(e.id) }}>{T('supprimer')}</button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {editing && <EnvoiModal draft={editing} onClose={() => setEditing(null)} onSearch={onSearch}
        onSave={async d => { const err = await onSave(d); if (!err) { setEditing(null); setNote({ text: T('envoiEnregistre') }) } return err }} />}
    </div>
  )
}

const numOrNull = (s: string): number | null | undefined => {
  if (s.trim() === '') return null
  const n = Number(s.replace(',', '.'))
  return Number.isFinite(n) && n >= 0 && n < 1000000 ? Math.round(n * 100) / 100 : undefined
}
const tmpId = () => 'new-' + Math.random().toString(36).slice(2, 10)

function EnvoiModal({ draft, onClose, onSave, onSearch }: { draft: EnvoiDraft; onClose: () => void; onSave: (d: EnvoiDraft) => Promise<string | null>; onSearch: (q: string) => Promise<CarteChoix[]> }) {
  const T = useT()
  const { lang } = useLang()
  const [d, setD] = useState<EnvoiDraft>(draft)
  const [cout, setCout] = useState(draft.cout_total === null ? '' : String(draft.cout_total))
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(draft.cartes.map(c => [c.id, c.valeur_declaree === null ? '' : String(c.valeur_declaree)])))
  const [q, setQ] = useState('')
  const [found, setFound] = useState<CarteChoix[]>([])
  const [free, setFree] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const set = <K extends keyof EnvoiDraft>(k: K, v: EnvoiDraft[K]) => setD(p => ({ ...p, [k]: v }))
  const str = (v: string) => (v.trim() === '' ? null : v.trim())
  const dateStr = (v: string | null) => v || ''

  const search = (v: string) => {
    setQ(v)
    if (timer.current) clearTimeout(timer.current)
    if (v.trim().length < 2) { setFound([]); return }
    timer.current = setTimeout(async () => setFound(await onSearch(v.trim())), 300)
  }
  const addCarte = (c: Partial<EnvoiCarte> & { titre: string }) => {
    const id = tmpId()
    setD(p => ({ ...p, cartes: [...p.cartes, { id, carte_id: null, photo_url: null, valeur_declaree: null, note_obtenue: null, numero_cert: null, ...c }] }))
  }
  const patchCarte = (id: string, patch: Partial<EnvoiCarte>) => setD(p => ({ ...p, cartes: p.cartes.map(c => (c.id === id ? { ...c, ...patch } : c)) }))

  const submit = async () => {
    const c = numOrNull(cout)
    if (c === undefined) { setMsg(T('coutInvalide')); return }
    const cartes: EnvoiCarte[] = []
    for (const k of d.cartes) {
      const v = numOrNull(vals[k.id] ?? '')
      if (v === undefined) { setMsg(T('valeurDeclareeInvalide', { v0: k.titre })); return }
      if (!k.titre.trim()) { setMsg(T('chaqueCarteDoitAvoir')); return }
      cartes.push({ ...k, valeur_declaree: v })
    }
    setBusy(true); setMsg(null)
    const err = await onSave({ ...d, cout_total: c, cartes })
    setBusy(false)
    if (err) setMsg(err)
  }

  return (
    <div className="ma-modal" role="dialog" aria-modal="true" aria-label={d.id ? T('modifierLEnvoi') : T('nouvelEnvoi2')} onClick={onClose}>
      <div className="ma-modal-box" style={{ maxWidth: 640 }} onClick={e => e.stopPropagation()}>
        <h3 style={{ margin: '0 0 12px', fontSize: 22 }}>{d.id ? T('modifierLEnvoi') : T('nouvelEnvoiEnGradation')}</h3>
        <div className="eg-form">
          <div className="ma-det-grid">
            <label>{T('societe')}<select className="ma-det-in" value={d.societe} onChange={e => set('societe', e.target.value)}>{SOCIETES.map(s => <option key={s}>{s}</option>)}</select></label>
            <label>{T('nDeDossier')}<input className="ma-det-in" maxLength={60} value={d.reference || ''} onChange={e => set('reference', str(e.target.value))} /></label>
            <label>Service<input className="ma-det-in" maxLength={60} value={d.service || ''} onChange={e => set('service', str(e.target.value))} placeholder="Value, Regular, Express…" /></label>
          </div>
          <div className="ma-det-grid">
            <label>{T('statut2')}<select className="ma-det-in" value={d.statut} onChange={e => set('statut', e.target.value as Statut)}>{STATUTS.map(s => <option key={s.k} value={s.k}>{translate(s.label, lang)}</option>)}</select></label>
            <label>{T('coutTotal')}<input className="ma-det-in" inputMode="decimal" value={cout} onChange={e => setCout(e.target.value)} placeholder={T('gradationPortAssurance')} /></label>
          </div>
          <div className="ma-det-grid">
            <label>{T('dateDEnvoi')}<input className="ma-det-in" type="date" value={dateStr(d.date_envoi)} onChange={e => set('date_envoi', e.target.value || null)} /></label>
            <label>{T('recuParLaSociete')}<input className="ma-det-in" type="date" value={dateStr(d.date_reception)} onChange={e => set('date_reception', e.target.value || null)} /></label>
            <label>{T('retourEstime')}<input className="ma-det-in" type="date" value={dateStr(d.date_retour_estimee)} onChange={e => set('date_retour_estimee', e.target.value || null)} /></label>
            <label>{T('retourChezMoi')}<input className="ma-det-in" type="date" value={dateStr(d.date_retour)} onChange={e => set('date_retour', e.target.value || null)} /></label>
          </div>
          <div className="ma-det-grid">
            <label>{T('suiviDuColisAller')}<input className="ma-det-in" maxLength={80} value={d.suivi_aller || ''} onChange={e => set('suivi_aller', str(e.target.value))} /></label>
            <label>{T('suiviDuColisRetour')}<input className="ma-det-in" maxLength={80} value={d.suivi_retour || ''} onChange={e => set('suivi_retour', str(e.target.value))} /></label>
          </div>
          <label>Note<textarea className="ma-det-in" rows={2} maxLength={500} value={d.notes || ''} onChange={e => set('notes', str(e.target.value))} /></label>

          <div className="eg-sec">{T('cartesDeLEnvoi', { v0: d.cartes.length })}</div>
          {d.cartes.map(c => (
            <div key={c.id} className="eg-row">
              {c.photo_url ? <img className="eg-thumb" src={c.photo_url} alt="" /> : <span className="eg-thumb eg-nothumb" aria-hidden="true">🃏</span>}
              <div className="eg-fields">
                <input className="ma-det-in" maxLength={200} value={c.titre} onChange={e => patchCarte(c.id, { titre: e.target.value })} aria-label={T('titreDeLaCarte')} />
                <div className="eg-inline">
                  <input className="ma-det-in" inputMode="decimal" value={vals[c.id] ?? ''} onChange={e => setVals(v => ({ ...v, [c.id]: e.target.value }))} placeholder={T('valeurDeclaree')} aria-label={T('valeurDeclaree2')} />
                  <input className="ma-det-in" maxLength={20} value={c.note_obtenue || ''} onChange={e => patchCarte(c.id, { note_obtenue: str(e.target.value) })} placeholder="Note obtenue (9, 9.5…)" aria-label="Note obtenue" />
                  <input className="ma-det-in" maxLength={30} value={c.numero_cert || ''} onChange={e => patchCarte(c.id, { numero_cert: str(e.target.value) })} placeholder={T('nDeCertificat')} aria-label={T('numeroDeCertificat')} />
                </div>
              </div>
              <button type="button" className="ma-del" aria-label={T('retirerLaCarte')} onClick={() => setD(p => ({ ...p, cartes: p.cartes.filter(x => x.id !== c.id) }))}>×</button>
            </div>
          ))}
          <div className="eg-add">
            <input className="ma-det-in" value={q} onChange={e => search(e.target.value)} placeholder={T('chercherDansMaCollection')} aria-label={T('chercherUneCarteDe')} />
            {found.length > 0 && (
              <div className="eg-found">
                {found.map(c => (
                  <button key={c.id} type="button" className="eg-pick" onClick={() => { addCarte({ carte_id: c.id, titre: [c.nom, c.annee, c.collection].filter(Boolean).join(' · ') || T('carte'), photo_url: c.image_recto }); setQ(''); setFound([]) }}>
                    {c.image_recto ? <img src={c.image_recto} alt="" /> : <span aria-hidden="true">🃏</span>}<span>{[c.nom, c.annee, c.collection].filter(Boolean).join(' · ')}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="eg-inline" style={{ marginTop: 6 }}>
              <input className="ma-det-in" maxLength={200} value={free} onChange={e => setFree(e.target.value)} placeholder={T('ouUneCarteHors')} aria-label={T('titreDUneCarte')} />
              <button type="button" className="ma-btn" disabled={!free.trim()} onClick={() => { addCarte({ titre: free.trim() }); setFree('') }}>{T('ajouter')}</button>
            </div>
          </div>
        </div>
        {msg && <div className="ma-alert" style={{ marginTop: 10 }}>{msg}</div>}
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          <button className="ma-btn primary" style={{ padding: '10px 18px' }} disabled={busy} onClick={submit}>{busy ? 'Enregistrement…' : T('enregistrer')}</button>
          <button className="ma-btn ghost" onClick={onClose}>{T('annuler')}</button>
        </div>
      </div>
    </div>
  )
}

const CSS = `
.eg-ref { font-size: 15px; }
.eg-steps { display: flex; margin: 6px 0 2px; }
.eg-step { flex: 1; text-align: center; position: relative; font: 700 9.5px system-ui, sans-serif; color: var(--text3); letter-spacing: .02em; padding: 0 2px; }
.eg-step i { display: block; width: 14px; height: 14px; border: 2px solid var(--text3); background: var(--bg2); margin: 0 auto 4px; position: relative; z-index: 1; }
.eg-step::before { content: ''; position: absolute; top: 6px; left: -50%; right: 50%; height: 3px; background: var(--border); }
.eg-step:first-child::before { display: none; }
.eg-step.done { color: var(--text); } .eg-step.done i { background: #1e9e57; border-color: #1e9e57; } .eg-step.done::before { background: #1e9e57; }
.eg-step.now i { box-shadow: 0 0 0 4px rgba(47,107,255,.35); border-color: #2f6bff; background: #2f6bff; }
.eg-cartes { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-top: 4px; }
.eg-mini { position: relative; width: 44px; height: 44px; background: var(--bg3); display: grid; place-items: center; font-size: 18px; }
.eg-mini img { width: 100%; height: 100%; object-fit: contain; background: none !important; }
.eg-note { position: absolute; right: -4px; bottom: -4px; background: #1e9e57; color: #fff; font: 800 10px system-ui, sans-serif; padding: 1px 4px; }
.eg-form { display: flex; flex-direction: column; gap: 10px; } .eg-form label { font: 700 12px system-ui, sans-serif; color: var(--text2); display: block; } .eg-form .ma-det-in { margin-top: 4px; }
.eg-sec { font: 800 11px system-ui, sans-serif; letter-spacing: .08em; text-transform: uppercase; color: var(--text2); margin-top: 6px; border-top: 3px solid var(--border); padding-top: 10px; }
.eg-row { display: flex; gap: 8px; align-items: flex-start; border: 3px solid var(--border); padding: 8px; background: var(--bg3); }
.eg-thumb { width: 52px; height: 52px; object-fit: contain; background: var(--bg2); flex-shrink: 0; } .eg-nothumb { display: grid; place-items: center; font-size: 20px; }
.eg-fields { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.eg-inline { display: flex; gap: 6px; flex-wrap: wrap; } .eg-inline .ma-det-in { flex: 1 1 110px; margin-top: 0; width: auto; }
.eg-found { border: 3px solid var(--border); background: var(--bg2); max-height: 220px; overflow-y: auto; margin-top: 4px; }
.eg-pick { display: flex; align-items: center; gap: 8px; width: 100%; text-align: left; background: transparent; border: 0; border-bottom: 1px solid var(--border); color: var(--text); padding: 6px 8px; cursor: pointer; font: 600 13px system-ui, sans-serif; }
.eg-pick:hover { background: var(--bg3); } .eg-pick img { width: 30px; height: 30px; object-fit: contain; background: none !important; }
@media (max-width: 520px) { .eg-step { font-size: 8.5px; } }
`
