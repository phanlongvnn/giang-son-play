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
  let elapsed = 0, last = performance.now(), sent = 0, visible = !document.hidden
  function tick(next = !document.hidden, force = false) {
    const now = performance.now()
    if (visible) elapsed += Math.min(now - last, 2000)
    last = now
    visible = next
    if (elapsed < 15000 || (!force && elapsed - sent < 15000)) return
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
