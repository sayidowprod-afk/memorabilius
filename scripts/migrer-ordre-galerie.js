#!/usr/bin/env node
/**
 * Reprend les ordres personnalisés de galerie (profiles.gallery_order, jusqu'à 400 Ko par profil) dans cartes_manuelles.position.
 *   node scripts/migrer-ordre-galerie.js              SIMULATION : compte et vérifie, n'écrit rien
 *   node scripts/migrer-ordre-galerie.js --ecrire     écrit les positions, vérifie en relisant, puis remplace gallery_order par le marqueur ['_pos']
 *   options : --membre <id>   (un seul membre)
 * Avant d'écrire : l'ancien ordre de chaque membre est sauvegardé dans scripts/.ordre-galerie-sauvegarde.json (retour en arrière possible).
 * À lancer APRÈS avoir appliqué supabase/migrations/20261207_gallery_positions.sql, et AVANT de mettre en ligne le nouveau code.
 * Les cartes classées à la main reçoivent des positions négatives (-N … -1) ; les cartes ajoutées depuis restent à 0, donc en fin de galerie, comme avant.
 */
const fs = require('fs')
const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') })
const { createClient } = require('@supabase/supabase-js')
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
const ECRIRE = process.argv.includes('--ecrire')
const mi = process.argv.indexOf('--membre'); const MEMBRE = mi >= 0 ? process.argv[mi + 1] : ''
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SAUVE = path.join(__dirname, '.ordre-galerie-sauvegarde.json')

async function cartesDe(uid) {
  const out = []
  for (let o = 0; ; o += 1000) {
    const { data, error } = await sb.from('cartes_manuelles').select('id, position, created_at').eq('user_id', uid).order('created_at', { ascending: true }).order('id').range(o, o + 999)
    if (error) throw new Error(error.message)
    out.push(...(data || []))
    if (!data || data.length < 1000) break
  }
  return out
}

;(async () => {
  let q = sb.from('profiles').select('id, display_name, lien_csv, gallery_order').not('gallery_order', 'is', null)
  if (MEMBRE) q = q.eq('id', MEMBRE)
  const { data: profils, error } = await q
  if (error) { console.error('❌ ' + error.message); process.exit(1) }
  const aFaire = profils.filter(p => Array.isArray(p.gallery_order) && p.gallery_order.length && !(p.gallery_order.length === 1 && p.gallery_order[0] === '_pos'))
  console.log(`${aFaire.length} membre(s) avec un ordre personnalisé à reprendre${ECRIRE ? '' : ' (SIMULATION : rien n’est écrit)'}.\n`)
  let sauvegarde = {}
  try { sauvegarde = JSON.parse(fs.readFileSync(SAUVE, 'utf8')) } catch { /* première fois */ }
  let ok = 0, sautes = 0, problemes = 0
  for (const p of aFaire) {
    const nom = p.display_name || p.id
    if (p.lien_csv) { console.log(`⏭  ${nom} : galerie CSV, ordre laissé tel quel.`); sautes++; continue }
    const cartes = await cartesDe(p.id)
    const existantes = new Set(cartes.map(c => c.id))
    const vues = new Set()
    const listees = p.gallery_order.filter(id => typeof id === 'string' && UUID.test(id) && existantes.has(id) && !vues.has(id) && vues.add(id))
    const obsoletes = p.gallery_order.length - listees.length
    const nonClassees = cartes.length - listees.length
    // ordre attendu (celui que voit le visiteur aujourd'hui) : cartes classées dans l'ordre de la liste, puis les autres par date d'ajout
    const attendu = [...listees, ...cartes.filter(c => !vues.has(c.id)).map(c => c.id)]
    console.log(`${ECRIRE ? '→' : '·'} ${nom} : ${listees.length} classée(s), ${nonClassees} non classée(s) (fin de galerie), ${obsoletes} entrée(s) périmée(s) ignorée(s)`)
    if (!ECRIRE) { ok++; continue }
    sauvegarde[p.id] = { nom, gallery_order: p.gallery_order, sauvegarde_le: new Date().toISOString() }
    fs.writeFileSync(SAUVE, JSON.stringify(sauvegarde))
    const { error: e1 } = await sb.rpc('set_gallery_order', { p_user: p.id, p_ids: listees })
    if (e1) { console.error(`   ❌ ${e1.message}`); problemes++; continue }
    // vérification : on relit les positions et on recalcule l'ordre (position croissante, puis date d'ajout) : il doit être identique à l'ordre attendu
    const apres = await cartesDe(p.id)
    const calcule = apres.map((c, i) => ({ id: c.id, pos: c.position ?? 0, i })).sort((a, b) => a.pos - b.pos || a.i - b.i).map(x => x.id)
    const identique = calcule.length === attendu.length && calcule.every((id, i) => id === attendu[i])
    if (!identique) { console.error('   ❌ ordre différent après écriture : ancien ordre conservé dans le profil.'); problemes++; continue }
    const { error: e2 } = await sb.from('profiles').update({ gallery_order: ['_pos'] }).eq('id', p.id)
    if (e2) { console.error(`   ❌ ${e2.message}`); problemes++; continue }
    ok++
  }
  console.log(`\nTerminé : ${ok} ${ECRIRE ? 'migré(s)' : 'à migrer'}, ${sautes} ignoré(s), ${problemes} problème(s).`)
  if (ECRIRE && ok) console.log('Ancien ordre sauvegardé dans ' + SAUVE)
  process.exit(problemes ? 1 : 0)
})()
