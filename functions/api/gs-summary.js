import {day, midnight} from '../../lib-metrics/d1.js'

const headers = {
  'Cache-Control':'no-store',
  'Access-Control-Allow-Origin':'https://phanlongvnn.github.io',
  'X-Content-Type-Options':'nosniff'
}

export async function onRequestGet({env}) {
  try {
    const now=Date.now(), today=midnight(now), from=today-29*day
    const db=env.GS_STATS
    const q=(sql,...args)=>args.length ? db.prepare(sql).bind(...args) : db.prepare(sql)
    // The archive contains cumulative public figures, not extra plays. Use just its latest snapshot.
    const result=await db.batch([
      q('SELECT payload FROM history ORDER BY captured DESC LIMIT 1'),
      q('SELECT count(*) n FROM plays'),
      q('SELECT count(DISTINCT id) n FROM plays WHERE active=1 AND last>?',now-90000),
      q(`SELECT count(DISTINCT id) n,
                count(DISTINCT CASE WHEN prior=1 THEN id END) AS prior,
                count(DISTINCT CASE WHEN kind=1 THEN id END) AS returning_count
           FROM plays WHERE started>=?`,today),
      q('SELECT count(*) n FROM plays WHERE milestone IS NOT NULL'),
      q('SELECT CAST((started-?)/86400000 AS INTEGER) d,count(*) n FROM plays WHERE started>=? GROUP BY d',from,from),
      q('SELECT kind,count(*) n FROM progress GROUP BY kind'),
      q(`SELECT kind,t FROM (
          SELECT kind,started AS t FROM plays UNION ALL
          SELECT 2,milestone FROM plays WHERE milestone IS NOT NULL UNION ALL
          SELECT kind,at FROM progress) ORDER BY t DESC LIMIT 5`)
    ])
    const [archive,totals,active,people,long,daily,progress,events]=result.map(r=>r.results)
    const old=JSON.parse(archive[0].payload)
    const shift=(today-midnight(old.now))/day
    const days=Array.from({length:30},(_,i)=>old.days[i+shift]??0)
    for(const row of daily)if(row.d>=0&&row.d<30)days[row.d]+=row.n
    const counts=Object.fromEntries(progress.map(p=>[p.kind,p.n]))
    const users=people[0]
    // The old service exposes no user IDs. Count a pre-existing browser only once
    // on cutover day, as far as the aggregate allows. Reset at midnight, UTC+7.
    const unique=shift===0 ? users.n+Math.max(0,old.k[1]-users.prior) : users.n
    const returning=shift===0 ? old.k[2] : users.returning_count
    const recent=old.events.map(([kind,age])=>({kind,t:old.now-age*1000})).concat(events)
    recent.sort((a,b)=>b.t-a.t)
    return Response.json({
      now,days,total:old.total+totals[0].n,
      k:[active[0].n,unique,returning,old.k[3]+long[0].n,old.k[4]+(counts[4]||0),old.k[5]+(counts[5]||0)],
      events:recent.slice(0,5).map(({kind,t})=>[kind,Math.max(0,Math.floor((now-t)/1000))])
    },{headers})
  } catch(error) {
    console.error('D1 summary unavailable',error.name)
    return Response.json({unavailable:true},{status:503,headers})
  }
}
