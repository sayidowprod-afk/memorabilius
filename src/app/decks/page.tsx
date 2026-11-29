'use client'
// Mes decks : on colle la liste d'un deck, le site la compare avec la galerie et indique les cartes manquantes.
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/AuthContext'
import { TCG_GAMES } from '@/lib/tcgGames'
import { parseDeck, compareDeck } from '@/lib/tcgDeck'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  deckComplete: ['Deck complet ✓', 'Deck complete ✓', 'Deck komplett ✓', 'Mazo completo ✓', 'Mazzo completo ✓'],
  deckMissing: ['Cartes manquantes : {n} ({d} différentes)', 'Missing cards: {n} ({d} different)', 'Fehlende Karten: {n} ({d} verschiedene)', 'Cartas que faltan: {n} ({d} distintas)', 'Carte mancanti: {n} ({d} diverse)'],
  cetteFonctionNEst: ['Cette fonction n’est pas encore disponible (la mise à jour de la base n’est pas appliquée).', 'This feature is not available yet (the database update has not been applied).', 'Diese Funktion ist noch nicht verfügbar (das Datenbank-Update wurde nicht eingespielt).', 'Esta función aún no está disponible (la actualización de la base de datos no se ha aplicado).', 'Questa funzione non è ancora disponibile (l’aggiornamento del database non è stato applicato).'],
  supprimerCeDeck: ['Supprimer ce deck ?', 'Delete this deck?', 'Dieses Deck löschen?', '¿Eliminar este mazo?', 'Eliminare questo mazzo?'],
  connecteToiPourGerer: ['Connecte-toi pour gérer tes decks.', 'Sign in to manage your decks.', 'Melde dich an, um deine Decks zu verwalten.', 'Inicia sesión para gestionar tus mazos.', 'Accedi per gestire i tuoi mazzi.'],
  mesDecks: ['🃏 Mes decks', '🃏 My decks', '🃏 Meine Decks', '🃏 Mis mazos', '🃏 I miei mazzi'],
  colleLaListeD: ['Colle la liste d’un deck (une carte par ligne : « 4 Dracaufeu ex »). Le site la compare avec les cartes à jouer de ta galerie et te dit ce qu’il te manque.', 'Paste a deck list (one card per line: “4 Charizard ex”). The site compares it with the trading cards in your gallery and tells you what you are missing.', 'Füge eine Deckliste ein (eine Karte pro Zeile: „4 Glurak ex“). Die Seite vergleicht sie mit den Sammelkarten in deiner Galerie und zeigt dir, was dir fehlt.', 'Pega la lista de un mazo (una carta por línea: «4 Charizard ex»). El sitio la compara con las cartas coleccionables de tu galería y te dice lo que te falta.', 'Incolla la lista di un mazzo (una carta per riga: «4 Charizard ex»). Il sito la confronta con le carte da gioco della tua galleria e ti dice cosa ti manca.'],
  nomDuDeck: ['Nom du deck', 'Deck name', 'Deckname', 'Nombre del mazo', 'Nome del mazzo'],
  jeuFacultatif: ['Jeu (facultatif)', 'Game (optional)', 'Spiel (optional)', 'Juego (opcional)', 'Gioco (facoltativo)'],
  enregistrerLeDeck: ['Enregistrer le deck', 'Save the deck', 'Deck speichern', 'Guardar el mazo', 'Salva il mazzo'],
  chargement: ['Chargement…', 'Loading…', 'Wird geladen…', 'Cargando…', 'Caricamento…'],
  manque: ['manque {v0}', 'missing {v0}', '{v0} fehlen', 'faltan {v0}', 'mancano {v0}'],
  copierLaListeDes: ['Copier la liste des manquantes', 'Copy the list of missing cards', 'Liste der fehlenden Karten kopieren', 'Copiar la lista de las que faltan', 'Copia la lista delle carte mancanti'],
  supprimer: ['Supprimer', 'Delete', 'Löschen', 'Eliminar', 'Elimina'],
})
type TFn = ReturnType<typeof useT>

interface Deck { id: string; nom: string; jeu: string | null; liste: string }
interface Owned { nom: string; quantite: number | null }

export default function DecksPage() {
  const T = useT()
  const { user } = useAuth()
  const uid = user?.id
  const [decks, setDecks] = useState<Deck[] | null>(null)
  const [owned, setOwned] = useState<Owned[]>([])
  const [nom, setNom] = useState('')
  const [jeu, setJeu] = useState('')
  const [liste, setListe] = useState('')
  const [msg, setMsg] = useState('')
  const [open, setOpen] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!uid) return
    const [d, o] = await Promise.all([
      supabase.from('tcg_decks').select('id, nom, jeu, liste').eq('user_id', uid).order('created_at', { ascending: false }),
      supabase.from('cartes_manuelles').select('nom, quantite').eq('user_id', uid).not('jeu', 'is', null).limit(5000),
    ])
    if (d.error) { setMsg(T('cetteFonctionNEst')); setDecks([]) } else setDecks((d.data || []) as Deck[])
    setOwned(((o.data || []) as Owned[]))
  }, [uid])
  useEffect(() => { void load() }, [load])

  const save = async () => {
    if (!uid || !nom.trim() || !liste.trim()) return
    setMsg('')
    const { error } = await supabase.from('tcg_decks').insert({ user_id: uid, nom: nom.trim().slice(0, 80), jeu: jeu || null, liste: liste.slice(0, 8000) })
    if (error) { setMsg('Enregistrement impossible : ' + error.message); return }
    setNom(''); setListe(''); await load()
  }
  const remove = async (id: string) => {
    if (!window.confirm(T('supprimerCeDeck'))) return
    await supabase.from('tcg_decks').delete().eq('id', id)
    await load()
  }

  const rowsOf = useMemo(() => {
    const m = new Map<string, ReturnType<typeof compareDeck>>()
    for (const d of decks || []) m.set(d.id, compareDeck(parseDeck(d.liste), owned))
    return m
  }, [decks, owned])

  const box: React.CSSProperties = { border: '1px solid rgba(128,128,128,0.3)', borderRadius: 12, padding: 14, marginBottom: 14 }
  if (!user) return <main style={{ maxWidth: 760, margin: '0 auto', padding: 24 }}><p>{T('connecteToiPourGerer')} <Link href="/connexion">Connexion</Link></p></main>

  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '24px 16px 60px' }}>
      <h1 style={{ fontSize: 26, fontWeight: 900 }}>{T('mesDecks')}</h1>
      <p style={{ opacity: 0.8, fontSize: 14 }}>{T('colleLaListeD')}</p>

      <div style={box}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
          <input value={nom} onChange={e => setNom(e.target.value)} placeholder={T('nomDuDeck')} maxLength={80} style={{ flex: '1 1 200px' }} />
          <select value={jeu} onChange={e => setJeu(e.target.value)}>
            <option value="">{T('jeuFacultatif')}</option>
            {TCG_GAMES.map(g => <option key={g.id} value={g.id}>{g.emoji} {g.label}</option>)}
          </select>
        </div>
        <textarea value={liste} onChange={e => setListe(e.target.value)} rows={8} placeholder={'4 Dracaufeu ex\n3 Rare Candy\n1 Lightning Bolt'} style={{ width: '100%', boxSizing: 'border-box' }} />
        <button type="button" onClick={save} disabled={!nom.trim() || !liste.trim()} className="btn-main btn-primary" style={{ marginTop: 8 }}>{T('enregistrerLeDeck')}</button>
        {msg && <p style={{ color: '#c0392b', fontSize: 13 }}>{msg}</p>}
      </div>

      {decks === null && <p>{T('chargement')}</p>}
      {decks?.map(d => {
        const rows = rowsOf.get(d.id) || []
        const totalMissing = rows.reduce((a, r) => a + r.missing, 0)
        const diff = rows.filter(r => r.missing > 0).length
        const missingText = rows.filter(r => r.missing > 0).map(r => `${r.missing} ${r.name}`).join('\n')
        return (
          <div key={d.id} style={box}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
              <button type="button" onClick={() => setOpen(open === d.id ? null : d.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 900, fontSize: 16, color: 'inherit', textAlign: 'left' }}>
                {open === d.id ? '▾' : '▸'} {d.nom}
              </button>
              <span style={{ fontWeight: 800, fontSize: 13, color: totalMissing === 0 ? '#1e9e57' : '#c0392b', whiteSpace: 'nowrap' }}>
                {totalMissing === 0 ? T('deckComplete') : T('deckMissing', { n: totalMissing, d: diff })}
              </span>
            </div>
            {open === d.id && (
              <div style={{ marginTop: 10 }}>
                {rows.map(r => (
                  <div key={r.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '3px 0', borderBottom: '1px solid rgba(128,128,128,0.15)' }}>
                    <span>{r.need} × {r.name}</span>
                    <span style={{ fontWeight: 800, color: r.missing ? '#c0392b' : '#1e9e57' }}>{r.missing ? T('manque', { v0: r.missing }) : '✓'}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  {totalMissing > 0 && <button type="button" onClick={() => { void navigator.clipboard?.writeText(missingText).catch(() => {}) }} className="btn-main">{T('copierLaListeDes')}</button>}
                  <button type="button" onClick={() => remove(d.id)} className="btn-main">{T('supprimer')}</button>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </main>
  )
}
