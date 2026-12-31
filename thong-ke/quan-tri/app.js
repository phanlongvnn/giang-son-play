const $=id=>document.getElementById(id)
const tabs=['Tổng quan','Hành trình','Độ khó','Đấu sĩ','Thẻ & thiên phú','Kinh tế','Phát triển','Hiệu năng','Bản lưu']
$('report').onclick=e=>{
 const h=e.target.closest('th');if(!h)return
 const body=h.closest('table').tBodies[0],asc=h.dataset.sort!=='asc'
 const value=r=>r.cells[h.cellIndex].textContent
 const numeric=v=>Number(v.replaceAll('.','').replace(',','.').replace('%',''))
 const sorted=[...body.rows].sort((a,b)=>{const x=value(a),y=value(b);return (asc?1:-1)*(Number.isFinite(numeric(x)-numeric(y))?numeric(x)-numeric(y):x.localeCompare(y,'vi',{numeric:true}))})
 sorted.forEach(r=>body.append(r));h.dataset.sort=asc?'asc':'desc'
}
$('report').onkeydown=e=>{if(e.target.tagName==='TH'&&e.key==='Enter')e.target.click()}
let epoch=0
const filters={days:'7'}
const tabId=()=>location.hash==='#save'?8:/^#[0-7]$/.test(location.hash)?Number(location.hash.slice(1)):0
$('nav').innerHTML=tabs.map((t,i)=>'<button data-i="'+i+'">'+t+'</button>').join('')
$('filters').onchange=e=>{filters[e.target.dataset.k]=e.target.value;load()}
$('nav').onclick=e=>{if(e.target.dataset.i!=null)location.hash=e.target.dataset.i==='8'?'save':e.target.dataset.i}
addEventListener('hashchange',load)
async function load(){
 const job=++epoch,tab=tabId()
 $('title').textContent=tabs[tab]
 for(const btn of $('nav').children){
   const selected=Number(btn.dataset.i)===tab
   btn.classList.toggle('on',selected)
   if(selected){btn.setAttribute('aria-current','page');$('nav').scrollLeft=Math.max(0,btn.offsetLeft-100)}
   else btn.removeAttribute('aria-current')
 }
 $('reload').disabled=true
 $('note').textContent='Đang tổng hợp số liệu…'
 $('report').replaceChildren()
 try{
   const params=new URLSearchParams({tab,...filters})
   const r=await fetch('/api/gs-insights?'+params,{cache:'no-store',credentials:'omit',redirect:'error'})
   const data=await r.json()
   if(job!==epoch)return
   if(!r.ok||typeof data.html!=='string'){
    if(data.error==='narrow'){$('note').textContent='Quá nhiều dữ liệu. Hãy chọn khoảng thời gian ngắn hơn.';return}
    throw Error()
   }
   $('time').textContent='Cập nhật '+new Date(data.now).toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})
   $('filters').innerHTML=data.controls
   for(const field of $('filters').querySelectorAll('select'))filters[field.dataset.k]=field.value
   $('report').innerHTML=data.html
   $('note').textContent=''
 }catch{if(job===epoch)$('note').textContent='Không đọc được dữ liệu. Vui lòng thử lại.'}
 finally{if(job===epoch)$('reload').disabled=false}
}
$('reload').onclick=load
load()
