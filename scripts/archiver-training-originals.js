#!/usr/bin/env node
/**
 * Archive le bucket Supabase « training-originals » (photos d'origine de l'entraînement de l'IA des coins) vers Cloudflare R2, puis permet de le vider.
 *   node scripts/archiver-training-originals.js --limite 200      essai sur 200 fichiers
 *   node scripts/archiver-training-originals.js                   archive tout (reprise possible : les fichiers déjà archivés, de même taille, sont sautés)
 *   node scripts/archiver-training-originals.js --verifier        compare Supabase et R2 (nombre ET taille de chaque fichier), n'écrit rien
 *   node scripts/archiver-training-originals.js --supprimer      vide le bucket Supabase, UNIQUEMENT si la vérification est parfaite
 *   node scripts/archiver-training-originals.js --supprimer-sans-archive   vide le bucket Supabase SANS vérifier l'archive (suppression définitive)
 * Passage direct Supabase → R2 (rien n'est écrit sur le disque). Clé R2 : archives/training-originals/<chemin d'origine>.
 */
const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') })
const { createClient } = require('@supabase/supabase-js')
const { S3Client, PutObjectCommand, ListObjectsV2Command } = require('@aws-sdk/client-s3')

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d }
const flag = n => process.argv.includes('--' + n)
const LIMITE = parseInt(arg('limite', '0')) || Infinity
const PAR = Math.max(1, Math.min(16, parseInt(arg('parallele', '8')) || 8))
const BUCKET = 'training-originals'
const PREFIX = 'archives/training-originals/'
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.CF_R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: process.env.CF_R2_ACCESS_KEY_ID, secretAccessKey: process.env.CF_R2_SECRET_ACCESS_KEY },
})
const R2B = process.env.CF_R2_BUCKET || 'memorabilius-backup'

async function lister(prefix) {
  const out = []
  for (let o = 0; ; o += 1000) {
    const { data, error } = await sb.storage.from(BUCKET).list(prefix, { limit: 1000, offset: o })
    if (error) throw new Error('liste Supabase : ' + error.message)
    if (!data?.length) break
    out.push(...data)
    if (data.length < 1000) break
  }
  return out
}
// tous les fichiers du bucket : { name (chemin complet), size }
async function manifeste() {
  const files = []
  const racine = await lister('')
  let i = 0
  const stack = racine.filter(x => !x.id).map(x => x.name)
  for (const f of racine.filter(x => x.id)) files.push({ name: f.name, size: f.metadata?.size || 0 })
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (true) {
      const d = stack[i++]; if (!d) return
      const sub = [d]
      while (sub.length) {
        const p = sub.pop()
        for (const it of await lister(p)) { if (!it.id) sub.push(p + '/' + it.name); else files.push({ name: p + '/' + it.name, size: it.metadata?.size || 0 }) }
      }
    }
  }))
  return files
}
async function listerR2() {
  const m = new Map(); let token
  do {
    const r = await r2.send(new ListObjectsV2Command({ Bucket: R2B, Prefix: PREFIX, ContinuationToken: token }))
    for (const o of r.Contents || []) m.set(o.Key.slice(PREFIX.length), o.Size)
    token = r.IsTruncated ? r.NextContinuationToken : undefined
  } while (token)
  return m
}
async function verifier(files) {
  const a = await listerR2()
  const manquants = files.filter(f => a.get(f.name) !== f.size)
  return { manquants, archives: a.size }
}

;(async () => {
  const t0 = Date.now()
  console.log('Liste des fichiers Supabase...')
  const files = await manifeste()
  const total = files.reduce((s, f) => s + f.size, 0)
  console.log(`${files.length} fichier(s), ${(total / 1e9).toFixed(2)} Go dans « ${BUCKET} » (${Math.round((Date.now() - t0) / 1000)} s).`)

  if (flag('verifier') || flag('supprimer') || flag('supprimer-sans-archive')) {
    if (!flag('supprimer-sans-archive')) {
    const v = await verifier(files)
    console.log(`R2 : ${v.archives} fichier(s) archivé(s) ; ${v.manquants.length} manquant(s) ou de taille différente.`)
    if (v.manquants.length) { console.log('Exemples :', v.manquants.slice(0, 5).map(f => f.name).join(', ')); process.exit(1) }
    console.log('✅ Archive complète et identique (nombre et taille de chaque fichier).')
    }
    if (!flag('supprimer') && !flag('supprimer-sans-archive')) return
    console.log('Suppression du bucket Supabase...')
    let supprimes = 0
    for (let i = 0; i < files.length; i += 100) {
      const lot = files.slice(i, i + 100).map(f => f.name)
      const { error } = await sb.storage.from(BUCKET).remove(lot)
      if (error) { console.error('❌ ' + error.message); process.exit(1) }
      supprimes += lot.length
      if (supprimes % 5000 < 100) console.log(`  ${supprimes} / ${files.length} supprimés`)
    }
    console.log(`✅ ${supprimes} fichier(s) supprimé(s) de Supabase.`)
    return
  }

  console.log('Liste des fichiers déjà archivés dans R2...')
  const deja = await listerR2()
  const aFaire = files.filter(f => deja.get(f.name) !== f.size).slice(0, LIMITE)
  console.log(`${deja.size} déjà archivés ; ${aFaire.length} à archiver.`)
  let ok = 0, echec = 0, octets = 0, i = 0
  const erreurs = {}
  await Promise.all(Array.from({ length: PAR }, async () => {
    while (true) {
      const f = aFaire[i++]; if (!f) return
      try {
        const { data, error } = await sb.storage.from(BUCKET).download(f.name)
        if (error || !data) throw new Error(error?.message || 'lecture vide')
        const buf = Buffer.from(await data.arrayBuffer())
        if (buf.length !== f.size) throw new Error(`taille lue ${buf.length} ≠ ${f.size}`)
        await r2.send(new PutObjectCommand({ Bucket: R2B, Key: PREFIX + f.name, Body: buf, ContentType: 'image/jpeg' }))
        ok++; octets += buf.length
      } catch (e) { echec++; const k = String(e.message).slice(0, 60); erreurs[k] = (erreurs[k] || 0) + 1 }
      if ((ok + echec) % 500 === 0) {
        const s = (Date.now() - t0) / 1000
        console.log(`  ${ok + echec} / ${aFaire.length} · ${ok} archivés · ${echec} en échec · ${(octets / 1e9).toFixed(2)} Go · ${(ok / s).toFixed(1)}/s`)
      }
    }
  }))
  console.log(`\nTerminé : ${ok} archivé(s), ${echec} en échec, ${(octets / 1e9).toFixed(2)} Go en ${Math.round((Date.now() - t0) / 60000)} min.`)
  for (const [k, n] of Object.entries(erreurs)) console.log(`  • ${n} × ${k}`)
  console.log('Étape suivante : node scripts/archiver-training-originals.js --verifier')
})()
