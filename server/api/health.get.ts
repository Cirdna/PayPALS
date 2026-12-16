// Smoke test + keep-alive: GET /api/health → { ok, db, ... }. Safe to keep; never returns secrets or rows.
// The database ping keeps the free-tier Supabase project active so it is not paused for inactivity.
import { db } from '../lib/db'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')

  let dbStatus = 'not configured'
  if (process.env.SUPABASE_URL) {
    try {
      // Head-only count: touches the database, returns no rows.
      const { error } = await db().from('profiles').select('id', { head: true, count: 'exact' }).limit(1)
      dbStatus = error ? `error: ${error.message}` : 'reachable'
    } catch (err) {
      dbStatus = `unreachable: ${err instanceof Error ? err.message : 'unknown error'}`
    }
  }

  const dbOk = dbStatus === 'reachable'
  if (process.env.SUPABASE_URL && !dbOk) setResponseStatus(event, 503)

  return {
    ok: dbOk || !process.env.SUPABASE_URL,
    db: dbStatus,
    time: new Date().toISOString(),
    configured: {
      supabase: !!process.env.SUPABASE_URL,
      aiProvider: process.env.AI_PROVIDER || 'groq',
      ai: (process.env.AI_PROVIDER || 'groq') === 'google' ? !!process.env.GOOGLE_GENERATIVE_AI_API_KEY : !!process.env.GROQ_API_KEY,
      paypal: !!process.env.PAYPAL_CLIENT_ID,
      channel3: !!process.env.CHANNEL3_API_KEY,
      telegram: !!process.env.TELEGRAM_BOT_TOKEN,
    },
  }
})
