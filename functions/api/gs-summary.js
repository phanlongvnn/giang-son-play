// Only expose the existing public totals. Never send browser headers or credentials upstream.
const source = 'https://giang-son-thong-ke.kh-ng-gian-l-4964.chatgpt.site/api/stats'
const headers = {
  'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': 'https://phanlongvnn.github.io',
  'X-Content-Type-Options': 'nosniff'
}
const count = n => Number.isSafeInteger(n) && n >= 0
const counts = (v, length) => Array.isArray(v) && v.length === length && v.every(count)
export async function onRequestGet() {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 6000)
  try {
    const r = await fetch(source, {
      headers: {Accept: 'application/json'}, redirect: 'error', signal: controller.signal
    })
    if (!r.ok) throw Error('Summary unavailable')
    const {now, days, total, k, events} = await r.json()
    if (!count(now) || !count(total) || !counts(days, 30) || !counts(k, 6) ||
        !Array.isArray(events) || events.length > 5 ||
        !events.every(e => counts(e, 2) && e[0] <= 5)) throw Error('Invalid summary')
    return Response.json({now, days, total, k, events}, {headers})
  } catch {
    return Response.json({unavailable: true}, {status: 502, headers})
  } finally {
    clearTimeout(timer)
  }
}
