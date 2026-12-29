// Shared by the two official deployments. The GitHub document has no storage
// access requirement. It exchanges only typed metrics and public totals.
const pages = 'https://giangson.pages.dev'
const github = 'https://phanlongvnn.github.io'
const path = '/giang-son-play/pc/son-ha/v6b/gs-link.html'
const api = 'https://giang-son-thong-ke.kh-ng-gian-l-4964.chatgpt.site/api/'

function eventBody(name, v) {
  if (!v || typeof v !== 'object') return
  const {id, session, seconds, end, kind, event} = v
  const hex = s => typeof s === 'string' && /^[0-9a-f]{32}$/.test(s)
  if (!hex(id)) return
  if (name === 'play' && hex(session) && Number.isSafeInteger(seconds) &&
      seconds >= 15 && seconds <= 31536000 && typeof end === 'boolean')
    return {id, session, seconds, end}
  if (name === 'progress' && (kind === 4 && event === 'found' ||
      kind === 5 && typeof event === 'string' && /^[0-9a-f]{64}$/.test(event)))
    return {id, kind, event}
}

async function exchange(name, payload) {
  const options = {credentials:'omit', referrerPolicy:'origin', cache:'no-store'}
  if (name !== 'stats') {
    const clean = eventBody(name, payload)
    if (!clean) throw Error('Invalid metric')
    Object.assign(options, {method:'POST', keepalive:true, body:JSON.stringify(clean)})
  }
  const res = await fetch(api + name, options)
  if (!res.ok) throw Error('Metrics HTTP ' + res.status)
  return res.json()
}

if (location.origin === github && location.pathname === path && parent !== window) {
  let lastPlay
  addEventListener('message', async e => {
    if (e.source !== parent || e.origin !== pages || e.ports.length !== 1) return
    const {name, payload} = e.data || {}
    const port = e.ports[0]
    try {
      if (name === 'play') lastPlay = eventBody(name, payload) || lastPlay
      port.postMessage(await exchange(name, payload))
    } catch { port.postMessage(null) }
    finally { port.close() }
  })
  // The parent may close before its final message is delivered.
  addEventListener('pagehide', () => {
    if (lastPlay && !lastPlay.end) exchange('play', {...lastPlay, end:true}).catch(()=>{})
  })
  parent.postMessage('gs-metrics-ready-v1', pages)
}

let connecting
function connect() {
  if (!connecting) connecting = new Promise((resolve,reject) => {
    const frame = document.createElement('iframe')
    frame.hidden = true
    frame.style.display = 'none'
    frame.title = 'Thống kê Giang Sơn'
    frame.referrerPolicy = 'no-referrer'
    frame.src = github + path
    const timer = setTimeout(() => {
      removeEventListener('message', ready)
      frame.remove()
      connecting = undefined
      reject(Error('Metrics unavailable'))
    }, 12000)
    function ready(e) {
      if (e.origin !== github || e.source !== frame.contentWindow || e.data !== 'gs-metrics-ready-v1') return
      clearTimeout(timer)
      removeEventListener('message', ready)
      resolve(frame.contentWindow)
    }
    addEventListener('message', ready)
    document.body.append(frame)
  })
  return connecting
}

export async function metrics(name, payload) {
  if (location.origin === github && location.pathname.startsWith('/giang-son-play/')) return exchange(name, payload)
  if (location.origin !== pages) throw Error('Unsupported metrics origin')
  const receiver = await connect()
  return new Promise((resolve,reject) => {
    const {port1, port2} = new MessageChannel()
    const timer = setTimeout(() => { port1.close(); reject(Error('Metrics timeout')) }, 15000)
    port1.onmessage = e => {
      clearTimeout(timer)
      port1.close()
      if (e.data === null) reject(Error('Metrics unavailable'))
      else resolve(e.data)
    }
    receiver.postMessage({name, payload}, github, [port2])
  })
}
