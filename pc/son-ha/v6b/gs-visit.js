// Giang Sơn • đếm phiên đang hiển thị, không đọc dữ liệu nhân vật.
;(() => {
  if (location.origin !== 'https://phanlongvnn.github.io' ||
      !location.pathname.startsWith('/giang-son-play/') || window.__gsVisit) return
  window.__gsVisit = true
  const random = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('')
  const session = random()
  let id = random()
  try {
    const saved = localStorage.getItem('gs-visitor-v1')
    if (/^[a-f0-9]{32}$/.test(saved)) id = saved
    else localStorage.setItem('gs-visitor-v1', id)
  } catch {}
  // Only publish a digest. The saved game, name and team never leave the device.
  const prefix='gs-pending-v2:'+id+':'
  const pending=new Map()
  async function send(key,body){
    if(pending.has(key))return
    pending.set(key,true)
    try {
      const response=await fetch('https://giang-son-thong-ke.kh-ng-gian-l-4964.chatgpt.site/api/progress',{
        method:'POST',credentials:'omit',keepalive:true,referrerPolicy:'origin',body
      })
      if(response.ok && await response.json()===true)localStorage.removeItem(key)
    } catch {} finally {pending.delete(key)}
  }
  async function notify(kind,token){
    try{
      let event='found'
      if(kind===5){
        const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))
        event=Array.from(new Uint8Array(raw),x=>x.toString(16).padStart(2,'0')).join('')
      }
      const key=prefix+event,body=JSON.stringify({id,kind,event})
      try{localStorage.setItem(key,body)}catch{}
      send(key,body)
    }catch{}
  }
  window.gsProgress=notify
  function retry(){
    try{for(const k of Object.keys(localStorage).filter(k=>k.startsWith(prefix)).slice(0,10)){
      const event=k.slice(prefix.length)
      if(event==='found'||/^[0-9a-f]{64}$/.test(event))send(k,JSON.stringify({id,kind:event==='found'?4:5,event}))
    }}catch{}
  }
  retry()
  addEventListener('online',retry)
  setInterval(()=>{if(!document.hidden)retry()},60000)
  let elapsed = 0, last = performance.now(), sent = 0, visible = !document.hidden
  function tick(next = !document.hidden, force = false) {
    const now = performance.now()
    if (visible) elapsed += Math.min(now - last, 2000)
    last = now
    visible = next
    if (elapsed < 15000 || (!force && sent && elapsed - sent < 60000)) return
    sent = elapsed
    fetch('https://giang-son-thong-ke.kh-ng-gian-l-4964.chatgpt.site/api/play', {
      method:'POST', credentials:'omit', keepalive:true, referrerPolicy:'origin',
      body:JSON.stringify({session,id,seconds:Math.floor(elapsed/1000),end:!visible})
    }).catch(()=>{})
  }
  setInterval(()=>{ if(visible) tick() },500)
  document.addEventListener('visibilitychange',()=>tick(!document.hidden,true))
  addEventListener('pagehide',()=>tick(false,true))
  addEventListener('pageshow',()=>tick(!document.hidden,true))
})()
