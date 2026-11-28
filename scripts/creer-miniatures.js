#!/usr/bin/env node
/**
 * Crée les miniatures manquantes des cartes de TOUS les membres (la galerie charge ~45 Ko au lieu de ~600 Ko par carte).
 *   node scripts/creer-miniatures.js --limite 20        (essai sur 20 cartes)
 *   node scripts/creer-miniatures.js                    (toutes)
 *   options : --parallele 4   --membre <id>   --simuler (ne télécharge ni n'écrit rien : compte seulement)
 * Pour chaque carte sans miniature (image_recto_thumb vide) hébergée sur Supabase : la photo est lue, réduite à 520 px (comme l'outil du site),
 * enregistrée à côté sous un nom unique (cache d'un an possible), puis la fiche est mise à jour. Rien n'est modifié ni supprimé sur les photos d'origine.
 * On peut l'arrêter (Ctrl+C) et le relancer : seules les cartes encore sans miniature sont traitées. Retour en arrière : remettre image_recto_thumb à null.
 */
const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') })
const { createClient } = require('@supabase/supabase-js')
const sharp = require('sharp')

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d }
const LIMITE = parseInt(arg('limite', '0')) || Infinity
const PAR = Math.max(1, Math.min(8, parseInt(arg('parallele', '4')) || 4))
const MEMBRE = arg('membre', '')
const SIMULER = process.argv.includes('--simuler')
const THUMB_MAX = 520, QUALITY = 80
const BUCKET = 'avatars'
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

const stats = { ok: 0, echec: 0, ignorees: 0, telecharge: 0, envoye: 0 }
const raisons = {}
const why = m => { raisons[m] = (raisons[m] || 0) + 1; stats.echec++ }
let stop = false
process.on('SIGINT', () => { if (stop) process.exit(1); stop = true; console.log('\nArrêt demandé : on termine les cartes en cours...') })

async function traiter(c) {
  const m = (c.image_recto || '').match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/)
  if (!m) { stats.ignorees++; return }   // photo hébergée ailleurs : pas touchée
  let buf
  try {
    let res
    try { res = await fetch(c.image_recto) } catch { await new Promise(r => setTimeout(r, 600)); res = await fetch(c.image_recto) }
    if (!res.ok) return why('photo introuvable (' + res.status + ')')
    buf = Buffer.from(await res.arrayBuffer())
    stats.telecharge += buf.length
  } catch { return why('photo illisible (réseau)') }
  let out
  try {
    out = await sharp(buf, { failOn: 'none' }).rotate().resize({ width: THUMB_MAX, height: THUMB_MAX, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: QUALITY }).toBuffer()
  } catch { return why('format de photo non lisible') }
  // nom unique (jamais réécrit) : le cache d'un an est donc sans risque
  const dest = `cartes/${c.user_id}/thumbs/${c.id}-${Date.now().toString(36)}.jpg`
  const { error: up } = await sb.storage.from(BUCKET).upload(dest, out, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
  if (up) return why('envoi refusé : ' + up.message.slice(0, 60))
  stats.envoye += out.length
  const url = sb.storage.from(BUCKET).getPublicUrl(dest).data.publicUrl
  const { error } = await sb.from('cartes_manuelles').update({ image_recto_thumb: url }).eq('id', c.id).is('image_recto_thumb', null)
  if (error) return why('fiche non mise à jour : ' + error.message.slice(0, 60))
  stats.ok++
}

;(async () => {
  const t0 = Date.now()
  let q = sb.from('cartes_manuelles').select('id', { count: 'exact', head: true }).not('image_recto', 'is', null).is('image_recto_thumb', null)
  if (MEMBRE) q = q.eq('user_id', MEMBRE)
  const { count } = await q
  console.log(`${count} carte(s) sans miniature${MEMBRE ? ' (membre ' + MEMBRE + ')' : ''}.${SIMULER ? ' (simulation : rien n’est écrit)' : ''}`)
  if (SIMULER) return
  let last = '00000000-0000-0000-0000-000000000000'
  let faites = 0
  while (!stop && faites < LIMITE) {
    let page = sb.from('cartes_manuelles').select('id,user_id,image_recto').not('image_recto', 'is', null).is('image_recto_thumb', null).gt('id', last).order('id').limit(Math.min(200, LIMITE - faites))
    if (MEMBRE) page = page.eq('user_id', MEMBRE)
    const { data, error } = await page
    if (error) { console.error('❌ ' + error.message); break }
    if (!data?.length) break
    last = data[data.length - 1].id
    let i = 0
    await Promise.all(Array.from({ length: PAR }, async () => {
      while (!stop) { const c = data[i++]; if (!c) return; await traiter(c); faites++ }
    }))
    const s = (Date.now() - t0) / 1000
    console.log(`  ${stats.ok} créées · ${stats.echec} en échec · ${stats.ignorees} ignorées · ${(stats.telecharge / 1048576).toFixed(0)} Mo lus · ${(stats.envoye / 1048576).toFixed(0)} Mo écrits · ${(stats.ok / s).toFixed(1)}/s`)
  }
  console.log(`\nTerminé en ${Math.round((Date.now() - t0) / 1000)} s : ${stats.ok} miniature(s) créée(s), ${stats.echec} en échec, ${stats.ignorees} ignorée(s) (photo hébergée ailleurs).`)
  if (stats.ok) console.log(`Poids moyen : ${(stats.telecharge / Math.max(1, stats.ok) / 1024).toFixed(0)} Ko lus → ${(stats.envoye / stats.ok / 1024).toFixed(0)} Ko de miniature.`)
  for (const [k, n] of Object.entries(raisons)) console.log(`  • ${n} × ${k}`)
  process.exit(0)
})()
