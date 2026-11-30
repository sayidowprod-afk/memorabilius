import { NextResponse } from 'next/server'

export const maxDuration = 20

// Jeton temporaire pour la carte des points relais de Boxtal. Les clés de l'application (BOXTAL_MAP_ACCESS_KEY / BOXTAL_MAP_SECRET_KEY) restent
// côté serveur : le navigateur ne reçoit que le jeton, valable peu de temps. Sans clés (ou si Boxtal refuse), la route répond « non configuré »
// et la page de livraison retombe sur sa carte de secours.
const AUTH_URL = 'https://api.boxtal.com/iam/account-app/token'

let cached: { token: string; exp: number } | null = null

export async function GET() {
  const key = process.env.BOXTAL_MAP_ACCESS_KEY, secret = process.env.BOXTAL_MAP_SECRET_KEY
  if (!key || !secret) return NextResponse.json({ error: 'not_configured' }, { status: 503 })

  const now = Date.now()
  if (cached && cached.exp - 60000 > now) return NextResponse.json({ accessToken: cached.token })

  try {
    const res = await fetch(AUTH_URL, {
      method: 'POST',
      headers: { Authorization: 'Basic ' + Buffer.from(`${key}:${secret}`).toString('base64'), Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    })
    const text = await res.text()
    if (!res.ok) {
      console.error('[boxtal-token] refus', res.status, text.slice(0, 200))
      return NextResponse.json({ error: 'auth_failed' }, { status: 502 })
    }
    const json = JSON.parse(text) as Record<string, unknown>
    const token = String(json.accessToken ?? json.access_token ?? '')
    const ttl = Number(json.expiresIn ?? json.expires_in ?? 600) // secondes
    if (!token) { console.error('[boxtal-token] réponse sans jeton'); return NextResponse.json({ error: 'bad_response' }, { status: 502 }) }
    cached = { token, exp: now + (Number.isFinite(ttl) && ttl > 0 ? ttl : 600) * 1000 }
    return NextResponse.json({ accessToken: token })
  } catch (e) {
    console.error('[boxtal-token] erreur', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: 'unreachable' }, { status: 502 })
  }
}
