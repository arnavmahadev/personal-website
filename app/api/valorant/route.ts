import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const NAME = 'MiniMessi4310'
const TAG = '4311'
const REGION = 'na'

const RANK_KEY = 'valorant:rank' // last-known-good value, only overwritten on a successful fetch
const CHECK_KEY = 'valorant:checked' // presence acts as "refreshed recently, skip upstream"
const HISTORY_KEY = 'valorant:history' // one rating per day, appended on each successful refresh

const PERSIST_TTL = 60 * 60 * 24 * 30 // keep the last-known-good rank for 30 days
const REFRESH_TTL = 60 * 60 * 24 // only re-hit the upstream API once a day
const RETRY_TTL = 60 * 30 // after a failed refresh, back off for 30 min before retrying
const HISTORY_TTL = 60 * 60 * 24 * 365
const HISTORY_DAYS = 30
const UPSTREAM_TIMEOUT_MS = 5000 // the rank API can hang instead of failing, so give up and serve cache

// Next 14 caches GET fetches by default even with force-dynamic, which froze the Redis
// reads and swallowed the "writes" (Upstash's /set is a GET). Every Redis call opts out.

interface ValorantRank {
  rank: string
  rr: number
  icon: string | null
}

// `rating` puts every rank on one scale (100 per tier) so the trend survives rank-ups.
interface HistoryPoint {
  date: string
  rating: number
}

async function redisGet(key: string): Promise<string | null> {
  const url = `${process.env.UPSTASH_REDIS_REST_URL}/get/${key}`
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}` },
    cache: 'no-store',
  })
  const data = await res.json()
  return data.result ?? null
}

async function redisSet(key: string, value: string, ttl: number) {
  const url = `${process.env.UPSTASH_REDIS_REST_URL}/set/${key}/${encodeURIComponent(value)}?EX=${ttl}`
  await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}` },
    cache: 'no-store',
  })
}

// Pull the live rank from the upstream API. Returns null if it's unreachable
// or the response can't be parsed into a rank.
async function fetchRank(): Promise<(ValorantRank & { rating: number | null }) | null> {
  const [mmrRes, tiersRes] = await Promise.all([
    fetch(`https://api.kyroskoh.xyz/valorant/v1/mmr/${REGION}/${NAME}/${TAG}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    }),
    fetch('https://valorant-api.com/v1/competitivetiers', { next: { revalidate: 86400 } }),
  ])

  const text = await mmrRes.text()
  const match = text.trim().match(/^(.+?)\s*-\s*(\d+)RR$/)
  if (!match) return null

  const rank = match[1].trim()
  const rr = parseInt(match[2])

  const tiersData = await tiersRes.json()
  const latestTiers: Array<{ tier: number; tierName: string; largeIcon: string }> =
    tiersData.data?.at(-1)?.tiers ?? []
  const tierEntry = latestTiers.find(
    t => t.tierName.toLowerCase() === rank.toLowerCase()
  )

  return {
    rank,
    rr,
    icon: tierEntry?.largeIcon ?? null,
    rating: tierEntry ? tierEntry.tier * 100 + rr : null,
  }
}

function parseHistory(raw: string | null): HistoryPoint[] {
  try {
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

// Only the day-to-day movement leaves the server, relative to the first point.
function respond(rank: ValorantRank | null, history: HistoryPoint[]) {
  if (!rank) return NextResponse.json(null)
  return NextResponse.json({ ...rank, trend: history.map(h => h.rating - history[0].rating) })
}

export async function GET() {
  let cached: ValorantRank | null = null
  let history: HistoryPoint[] = []
  let checkedRecently = false

  try {
    const [rankRaw, checkRaw, historyRaw] = await Promise.all([
      redisGet(RANK_KEY),
      redisGet(CHECK_KEY),
      redisGet(HISTORY_KEY),
    ])
    if (rankRaw) cached = JSON.parse(rankRaw)
    checkedRecently = checkRaw !== null
    history = parseHistory(historyRaw)
  } catch {}

  // Already refreshed within the freshness window — serve cache, leave upstream alone.
  if (checkedRecently) {
    return respond(cached, history)
  }

  // Freshness window elapsed (or nothing cached yet) — try to refresh.
  try {
    const fresh = await fetchRank()
    if (fresh) {
      const { rating, ...rank } = fresh
      if (rating !== null) {
        const date = new Date().toISOString().slice(0, 10)
        history = [...history.filter(h => h.date !== date), { date, rating }].slice(-HISTORY_DAYS)
        await redisSet(HISTORY_KEY, JSON.stringify(history), HISTORY_TTL)
      }
      await redisSet(RANK_KEY, JSON.stringify(rank), PERSIST_TTL)
      await redisSet(CHECK_KEY, '1', REFRESH_TTL)
      return respond(rank, history)
    }
  } catch {}

  // Upstream is down or unparseable. Back off so we don't retry on every request,
  // and keep serving the last-known-good rank (which survives for 30 days).
  try {
    await redisSet(CHECK_KEY, '1', RETRY_TTL)
  } catch {}
  return respond(cached, history)
}
