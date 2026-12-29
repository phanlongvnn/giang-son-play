// Only public game telemetry. No authentication cookies, game state or raw match tokens.
const origins = new Set(['https://giangson.pages.dev', 'https://phanlongvnn.github.io'])
export const day = 86400000
export const midnight = ms => Math.floor((ms + 25200000) / day) * day - 25200000
const hex = s => typeof s === 'string' && /^[0-9a-f]{32}$/.test(s)

function statement(db, sql, ...params) {
  const query = db.prepare(sql)
  return params.length ? query.bind(...params) : query
}

async function play(db, v, now) {
  const {id, session, seconds, end, prior = false} = v
  if (!hex(session) || !Number.isSafeInteger(seconds) || seconds < 15 || seconds > 31536000 ||
      typeof end !== 'boolean' || typeof prior !== 'boolean') return 400
  const queries = []
  if (seconds <= 60) {
    queries.push(statement(db, `INSERT OR IGNORE INTO plays
      (s,id,started,last,active,seconds,milestone,kind,prior)
      SELECT ?,?,?,?,?,?,NULL,
        CASE WHEN min(started) IS NULL THEN CASE WHEN ?=1 THEN 1 ELSE 0 END
             WHEN min(started)<? THEN 1 ELSE 3 END, ?
      FROM plays WHERE id=?`, session,id,now,now,+!end,seconds,+prior,midnight(now),+prior,id))
  }
  // A retry is still the same session. Delayed heartbeats cannot rewind its duration.
  queries.push(statement(db, `UPDATE plays SET last=?, active=?, seconds=?,
    milestone=coalesce(milestone,?) WHERE s=? AND id=? AND seconds<=? AND started<=?`,
    now,+!end,seconds,seconds>=300?now:null,session,id,seconds,now-(seconds-65)*1000))
  const results = await db.batch(queries)
  return results[results.length-1].meta.changes ? 200 : 409
}

async function progress(db, v, now) {
  const {kind, id, event} = v
  if (typeof event !== 'string' || !((kind===4 && event==='found') ||
      (kind===5 && /^[0-9a-f]{64}$/.test(event)))) return 400
  await statement(db, 'INSERT OR IGNORE INTO progress(kind,who,event,at) VALUES(?,?,?,?)',
    kind,id,event,now).run()
  return 200
}

export async function record({request, env}, route) {
  const origin = request.headers.get('Origin')
  const headers = {'Cache-Control':'no-store', 'Vary':'Origin', 'X-Content-Type-Options':'nosniff'}
  const reply = status => Response.json(status === 200, {status,headers})
  if (!origins.has(origin)) return reply(403)
  headers['Access-Control-Allow-Origin'] = origin
  headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS'
  headers['Access-Control-Allow-Headers'] = 'Content-Type'
  if (request.method === 'OPTIONS') return new Response(null,{status:204,headers})
  if (request.method !== 'POST') return reply(405)
  if (+request.headers.get('Content-Length') > 500) return reply(413)
  const body = await request.text()
  if (body.length > 500) return reply(413)
  let v
  try { v = JSON.parse(body) } catch { return reply(400) }
  if (!hex(v?.id)) return reply(400)
  try {
    return reply(await (route === 'play' ? play : progress)(env.GS_STATS,v,Date.now()))
  } catch (error) {
    console.error('D1 write failed',route,error.name)
    return reply(503)
  }
}
