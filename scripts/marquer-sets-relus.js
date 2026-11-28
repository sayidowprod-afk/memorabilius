#!/usr/bin/env node
/**
 * Marque comme « relus sur TCDB » les sets déjà relancés (liste locale scripts/.relancer-faits.json), pour que l'audit
 * « sets avec un trou » de l'admin ne les remontre plus. À lancer UNE fois, après avoir appliqué la migration
 * supabase/migrations/20261205_sets_tcdb_checked.sql. Ensuite, chaque relance (import-tcdb.js) note la date toute seule.
 *   node scripts/marquer-sets-relus.js
 */
const fs = require('fs')
const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') })
const { createClient } = require('@supabase/supabase-js')
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

;(async () => {
  const faits = [...new Set(JSON.parse(fs.readFileSync(path.join(__dirname, '.relancer-faits.json'), 'utf8')).map(Number).filter(Boolean))]
  const probe = await sb.from('card_sets').select('tcdb_checked_at').limit(1)
  if (probe.error) { console.error('❌ La colonne tcdb_checked_at n’existe pas encore : applique d’abord la migration 20261205_sets_tcdb_checked.sql dans Supabase (éditeur SQL).'); process.exit(1) }
  const now = new Date().toISOString()
  let n = 0
  for (let i = 0; i < faits.length; i += 100) {
    const { data, error } = await sb.from('card_sets').update({ tcdb_checked_at: now }).in('tcdb_id', faits.slice(i, i + 100)).select('id')
    if (error) { console.error('❌ ' + error.message); process.exit(1) }
    n += (data || []).length
  }
  console.log('✅ ' + n + ' set(s) marqués comme relus sur TCDB (' + faits.length + ' dans la liste locale).')
})()
