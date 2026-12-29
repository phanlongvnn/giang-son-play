'use strict'
const GSCloud=(()=>{
 const local=location.origin==='http://127.0.0.1:5492'
 const available=!window.BQArtifactAssets&&(local||location.origin==='https://giangson.pages.dev')
 const active=available&&new URLSearchParams(location.search).get('online')==='1'&&!location.search.includes('demo=combat')
 const endpoint=local?'http://127.0.0.1:5493/api/phu':'/api/phu'
 const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')
 const utf8=s=>new TextEncoder().encode(s)
 const traces=new WeakMap()
 let account,queue=Promise.resolve(),pending=0,blocked=false
 const offline=()=>location.assign(location.pathname+'?opening=1')
 const open=()=>location.assign(location.pathname+'?online=1')
 async function api(payload){
  let r
  try{
   r=await fetch(endpoint,{method:'POST',credentials:'include',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(25000)})
  }catch{throw Error('Mất kết nối tới máy chủ.')}
  const v=await r.json().catch(()=>null)
  if(!r.ok||!v||v.error)throw Object.assign(Error(v?.error||'Máy chủ tạm thời không khả dụng.'),{status:r.status})
  return v
 }
 async function proof(name,password){
  const k=await crypto.subtle.importKey('raw',utf8(password),'PBKDF2',false,['deriveBits'])
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:utf8('giangson:v1:'+name)},k,256))
 }
 function screen(title,body){
  if(!active){pop('PvP','<div id="rankLogin"></div>','','rankAuth');$('#rankLogin').innerHTML='<section class="gsPaper"><h1>'+title+'</h1>'+body+'<p id="gsError" role="alert"></p></section>';return}
  root.className='gsAuth'
  root.innerHTML='<section class="gsPaper"><small>GIANG SƠN　·　PHỦ ONLINE</small><h1>'+title+'</h1>'+body+'<p id="gsError" role="alert"></p></section>'
 }
 function auth(mode='login',message=''){
  const login=mode==='login',recover=mode==='recover'
  screen(login?'Đăng nhập':recover?'Khôi phục tài khoản':'Tạo tài khoản',
   '<form id="gsForm"><label>Tên tài khoản<input name="user" autocomplete="username" autocapitalize="none" required minlength="4" maxlength="24" pattern="[a-zA-Z0-9_]{4,24}" placeholder="4–24 chữ không dấu, số hoặc _"></label>'+
   (recover?'<label>Mã khôi phục<input name="recovery" required autocomplete="off" maxlength="48"></label>':'')+
   '<label>'+(login?'Mật khẩu':recover?'Mật khẩu mới':'Mật khẩu')+'<input type="password" name="password" autocomplete="'+(login?'current-password':'new-password')+'" required minlength="12" maxlength="128" placeholder="Tối thiểu 12 ký tự"></label>'+
   (login?'':'<label>Nhập lại mật khẩu<input type="password" name="repeat" required autocomplete="new-password"></label>')+
   (active&&mode==='register'?'<p>Phủ online bắt đầu từ mùa 1. Bản lưu offline vẫn ở trên máy.</p>':'')+
   '<button type="submit" class="red">'+(login?'Đăng nhập':recover?'Đổi mật khẩu':'Tạo tài khoản')+'</button></form>'+
   '<div class="gsLinks"><button id="gsOther">'+(login?'Đăng ký':'Đăng nhập')+'</button>'+(login?'<button id="gsReset">Quên mật khẩu</button>':'')+'<button id="gsBack">Chơi offline</button></div>')
  const form=$('#gsForm'),err=$('#gsError')
  err.textContent=message
  $('#gsBack').onclick=active?offline:closeModal
  $('#gsOther').onclick=()=>auth(login?'register':'login')
  if(login)$('#gsReset').onclick=()=>auth('recover')
  form.onsubmit=async e=>{
   e.preventDefault()
   const f=form.elements,name=f.user.value.trim().toLowerCase()
   if(!login&&f.password.value!==f.repeat.value){err.textContent='Hai mật khẩu chưa khớp.';return}
   if(form.dataset.busy)return
   form.dataset.busy='1'
   form.querySelectorAll('button').forEach(x=>x.disabled=true)
   err.textContent='Đang kết nối…'
   try{
    const v=await api({op:mode,name,proof:await proof(name,f.password.value),code:f.recovery?.value})
    if(v.recovery)showKey(v);else enter(v)
   }catch(e){
    delete form.dataset.busy
    form.querySelectorAll('button').forEach(x=>x.disabled=false)
    err.textContent=e.message
   }
  }
 }
 function showKey(v){
  screen('Lưu mã khôi phục','<p>Giữ mã này ở nơi riêng tư để đặt lại mật khẩu. Mã chỉ hiện một lần.</p><code id="gsKey"></code><div class="gsLinks"><button id="gsCopy">Sao chép mã</button><button class="red" id="gsGo">Đã lưu mã</button></div>')
  const code=v.recovery.match(/.{4}/g).join('-')
  delete v.recovery
  $('#gsKey').textContent=code
  $('#gsCopy').onclick=async e=>{try{await navigator.clipboard.writeText(code);e.target.textContent='Đã sao chép'}catch{$('#gsError').textContent='Chọn và sao chép mã ở trên.'}}
  $('#gsGo').onclick=()=>enter(v)
 }
 function enter(v){
  if(!active)return GSRank.open()
  account=v
  try{
   if(!v.game){rev=0;restartMenu();plan.seed=v.seed;paintFounding();return}
   restore({game:v.game,rev:v.rev,run:v.uid,settings:{motion:true,crest:v.game.crest||BQCrest.APPROVED[0].id}})
   render()
  }catch{auth('login','Không mở được phủ online. Bản lưu offline vẫn nguyên vẹn.')}
 }
 async function start(){
  screen('Đang mở phủ…','')
  try{enter(await api({op:'load'}))}catch(e){auth('login',e.status===401?'':e.message)}
 }
 function trace(prev,next,action){
  if(active){
   const {id,expectedRevision,...data}=action
   traces.set(next,[...(prev===game?[]:traces.get(prev)||[]),structuredClone(data)])
  }
  return next
 }
 function showStatus(text){
  let el=document.getElementById('gsSync')
  if(!el){el=document.createElement('div');el.id='gsSync';el.setAttribute('role','status');document.body.append(el)}
  el.hidden=!text;el.textContent=text
 }
 function halt(message){
  blocked=true;showStatus('')
  const d=document.createElement('dialog')
  d.className='gsStop'
  d.innerHTML='<h2>Đồng bộ tạm dừng</h2><p></p><button class="red">Tải lại từ máy chủ</button>'
  d.querySelector('p').textContent=message+' Thao tác chưa xác nhận có thể chưa được lưu.'
  d.oncancel=e=>e.preventDefault()
  d.querySelector('button').onclick=()=>{blocked=false;location.reload()}
  document.body.append(d);d.showModal()
 }
 function save(next,found,journal){
  if(!account||blocked)throw Error('Chưa kết nối tài khoản.')
  if(next===game)return
  const actions=traces.get(next)
  if(!found&&!actions?.length)throw Error('Không nhận bản lưu nhập vào phủ online.')
  if(found&&account.rev!==-1)throw Error('Đã có phủ online.')
  const payload={uid:account.uid,rev:found?-1:game.revision,...(found?
   {op:'found',club:next.name,crest:next.crest,starter:starters[plan.i].id,tutorial:plan.tutorial}:
   {op:'play',actions,journal:!!journal})}
  const json=JSON.stringify(next)
  pending++;showStatus('Đang lưu online…')
  queue=queue.then(async()=>{
   if(blocked)return
   const v=await api(payload)
   if(v.rev!==next.revision||v.hash!==hex(await crypto.subtle.digest('SHA-256',utf8(json))))throw Error('Tiến độ trên máy và máy chủ chưa khớp.')
   Object.assign(account,v)
  }).catch(e=>{if(!blocked)halt(e.message)}).finally(()=>{if(!--pending)showStatus('')})
 }
 async function logout(){
  await queue
  if(blocked)return
  try{await api({op:'logout'});location.replace(location.pathname+'?online=1')}catch(e){toastInBook(e.message)}
 }
 function manage(){
  if(!active)return open()
  if(!account)return auth()
  pop('Tài khoản online',row('Tài khoản',attr(account.name))+row('Phủ',game?attr(game.name):'Chưa lập phủ')+
   note(pending?'Đang đồng bộ…':account.rev<0?'Sẵn sàng lập phủ':'Đã lưu trên máy chủ · Lần '+account.rev)+
   note('BXH PvP tính riêng với đội hình chuẩn hóa.'),
   act('Đăng xuất','GSCloud.logout()')+act('Chơi offline','GSCloud.offline()')+primary('Xong','closeModal()'),'',gameOptions)
 }
 if(active)addEventListener('beforeunload',e=>{if(pending||blocked){e.preventDefault();e.returnValue=true}})
 async function rank(payload){await queue;if(blocked)throw Error('Hãy tải lại phủ.');return api(payload)}
 return {rank,rankLogin:()=>auth(),active,available,trace,save,start,open,manage,logout,offline:async()=>{await queue;if(!blocked)offline()}}
})()
