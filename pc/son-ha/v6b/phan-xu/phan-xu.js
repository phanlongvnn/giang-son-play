'use strict'
// Phủ chủ phân xử, đóng triện, khế ước Vân Du và thư từ biệt (docs/THIET_KE_PHU_CHU.md). Luật ở game60.js (Q.PX), lời ở phan-xu/loi.js.
window.GSPhuChu=(()=>{
 const L=window.GSLoiPhuChu
 let hop
 const calm=()=>settings?.motion===false||matchMedia('(prefers-reduced-motion:reduce)').matches
 const dau=()=>'phan-xu/dau-'+(BQCrest.byId(settings.crest)?settings.crest:'art-dragon').replace('art-','')+'.webp'
 const chan=(f,c='')=>'<img class="px-chan '+c+'" src="'+portraitURL(f,512)+'" alt="">'
 const nghe=f=>Q.D.units[f.key].displayName
 const o=()=>'<div class="px-o"><img class="px-dau" src="'+dau()+'" alt=""><i class="px-uot"></i><i class="px-bong"></i><img class="px-an" src="phan-xu/an.webp" alt=""></div>'
 const kep=x=>Math.max(0,Math.min(1,x)),ra=x=>1-(1-x)**3
 // Mốc giây: hiện 0,3 · hạ 0,6 · chạm 0,88 · nhấc 1,10–1,45 · khô mực 2,6.
 function seek(t){
  const el=c=>hop.querySelector(c),an=el('.px-an'),d=el('.px-dau'),uot=el('.px-uot'),bong=el('.px-bong')
  const hien=ra(kep((t-.3)/.3)),nhac=ra(kep((t-1.1)/.35)),cao=t<1.1?1-kep((t-.6)/.28)**3:nhac
  const ep=t>=.88&&t<1.1?Math.sin(kep((t-.88)/.22)*Math.PI):0,r=t-.88
  an.style.opacity=t<1.1?hien:1-kep((t-1.18)/.27)
  an.style.transform='translateY('+-62*cao+'%) rotate('+(-3+7*cao)+'deg) scale('+(1+.1*cao+.02*ep)+','+(1+.1*cao-.045*ep)+')'
  bong.style.opacity=(t<1.1?hien:1-nhac)*(.18+.4*(1-cao))
  bong.style.transform='translate('+cao*9+'%,'+cao*12+'%) scale('+(1+.16*cao)+')'
  d.style.opacity=t>=1.1?.94:0
  d.style.clipPath='inset('+100*(1-kep(nhac*1.2))+'% 0 0 0)'
  uot.style.opacity=t>=1.3?.75*(1-kep((t-1.3)/1.3)):0
  el('.px-giay').style.transform=r>0&&r<.2?'translateY('+Math.sin(r*62)*(1-r/.2)*.22+'em)':''
 }
 // Xong khi dấu đã hiện hẳn. Bấm bất kỳ đâu để tới ngay lúc đó.
 function dong(){
  return new Promise(xong=>{
   const h=hop
   h.focus({preventScroll:true}) // nút vừa bấm sắp bị gỡ hoặc khóa
   if(calm()){seek(9);return xong()}
   const bat=performance.now()
   let hen,het=false
   const dut=()=>{if(het)return;het=true;h.removeEventListener('pointerdown',bo,true);h.removeEventListener('keydown',bo,true);xong()}
   const bo=e=>{e.preventDefault();e.stopPropagation();cancelAnimationFrame(hen);cardSound.stop();seek(9);dut()}
   h.addEventListener('pointerdown',bo,true);h.addEventListener('keydown',bo,true)
   cardSound.play('dau',{at:.793})
   const f=now=>{
    if(h!==hop)return dut()
    const t=Math.max(0,(now-bat)/1000)
    seek(t);if(t>=1.45)dut()
    if(t<2.7)hen=requestAnimationFrame(f)
   }
   hen=requestAnimationFrame(f)
  })
 }
 const don=tru=>document.querySelectorAll('.px-hop').forEach(d=>{if(d!==tru){d.close();d.remove()}})
 function dong_hop(){hop=null;don()}
 async function mo(nen,than,ten){
  const h=hop=document.createElement('dialog')
  h.tabIndex=-1;h.className='px-hop';h.setAttribute('aria-label',ten)
  const bg=nen==='tu-biet'?'phan-xu/tu-biet-small.webp':'van-du/a/'+nen+'.webp'
  h.innerHTML='<img class="px-nen" src="'+bg+'" alt="">'+than
  h.oncancel=e=>e.preventDefault()
  document.body.append(h)
  await Promise.all([...h.querySelectorAll('img')].map(i=>
   nen==='tu-biet'&&i.classList.contains('px-nen')?retirementArt(i,nen):i.decode().catch(()=>{})))
  if(h!==hop)return false
  don(h);seek(0);h.showModal() // hộp trước chỉ đóng khi hộp này đã sẵn ảnh
  return true
 }
 const loi=(c,hai)=>[
  c.bac?signed(c.bac)+' bạc':'',c.xp?(hai?'Mỗi người ':'')+'+'+fmt(c.xp)+' XP':'',c.som?'Khỏi sớm '+c.som+' tuần':'',
  c.form?(hai&&!c.xp?'Mỗi người ':'')+signed(c.form)+'% phong độ':c.day?'Phong độ đã đầy':'',
  c.nghe?'Mở lời hỏi mua':'',c.khoa?'Không đủ bạc':''].filter(Boolean).join(' · ')
 function tiepKhach(){
  const v=Q.PX.xem(game)
  if(!v)return
  const [f,g]=v.ids.map(id=>game.roster.find(p=>p.id===id)),t=L.viec[v.k],tuan=v.k+':'+game.season+':'+game.week
  const phu=game.aiMarket.offers.find(x=>x.fighterId===f.id)?.clubName||''
  const hoi=t.hoi[L.giong[f.key]].replace('{b}',()=>g?.name||'').replace('{c}',()=>phu)
  const nut=v.cach.map((c,i)=>'<button type="button" data-cach="'+i+'" '+(c.khoa?'disabled':'')+'><b>'+t.chon[i]+'</b><small>'+
   (c.hua?(v.k==='di'?'Cử đi':'Cho ra sân')+' chậm nhất tuần '+c.hua:loi(c,!!g))+'</small></button>').join('')
  mo('lang',chan(f,'px-trai')+(g?chan(g,'px-hai'):'')+'<img class="px-chan px-chu" src="tieu-an/phu-chu.webp" alt="">'+
   '<button type="button" class="px-sau" data-sau>Để sau</button><section class="px-giay px-lenh"><h2>'+attr(f.name)+' · '+nghe(f)+'</h2><p aria-live="polite">'+attr(khongCham(hoi))+'</p><div class="px-chon">'+nut+'</div>'+o()+'</section>','Phân xử')
  const h=hop
  h.classList.toggle('px-ba',!!g)
  h.oncancel=e=>{e.preventDefault();if(h.querySelector('[data-sau]'))dong_hop()}
  h.onclick=async e=>{
   const b=e.target.closest('button')
   if(!b||b.disabled)return
   if('sau' in b.dataset)return dong_hop()
   if('xong' in b.dataset){dong_hop();if(v.cach[+b.dataset.xong].nghe&&game.aiMarket.offers.length)offers();return}
   const i=+b.dataset.cach
   if(!dispatch({type:'phan-xu',cach:i,id:'phan-xu:'+tuan,expectedRevision:game.revision},'home'))return dong_hop()
   h.querySelector('[data-sau]').remove()
   h.querySelectorAll('[data-cach]').forEach((x,j)=>{x.disabled=true;x.className=i===j?'on':'off'})
   h.querySelector('p').textContent=khongCham(t.dap[i])
   await dong()
   if(h!==hop)return
   h.querySelector('.px-chon').insertAdjacentHTML('beforeend','<button type="button" class="px-xong" data-xong="'+i+'">Xong</button>')
   h.querySelector('.px-xong').focus({preventScroll:true})
  }
 }
 async function kheUoc(f,gia){
  const luong=Q.wage(game,game.roster.find(p=>p.id===f.id)||f)
  if(!await mo('duong','<section class="px-giay px-khe"><h2>Khế ước</h2><img class="px-mat" src="'+portraitURL(f,512)+'" alt=""><dl><dt>Đấu sĩ</dt><dd>'+attr(f.name)+'</dd><dt>Nghề</dt><dd>'+nghe(f)+'</dd><dt>Phí ký</dt><dd>'+(gia?money(gia):'Không lấy')+'</dd><dt>Lương</dt><dd>'+money(luong)+'/tuần</dd></dl><p>Từ nay về dưới cờ phủ '+attr(game.name)+', vui buồn có nhau.</p>'+o()+'</section>','Khế ước'))return
  const h=hop
  await dong()
  if(h!==hop)return
  h.querySelector('.px-khe').insertAdjacentHTML('beforeend','<button type="button" class="px-xong">Xong</button>')
  const b=h.querySelector('.px-xong');b.onclick=dong_hop;b.focus({preventScroll:true})
 }
 // Câu trong thư cho một kỷ niệm. Thứ tự ưu tiên: phân xử, đường xa, được tin dùng, trận đầu.
 function cauThu(x){
  const T=L.thu
  if(x.k==='phanxu')return [0,L.viec[x.viec].thu[x.cach]]
  if(x.k==='hua')return [0,x.giu?T.giu:T.that]
  if(x.k==='duong')return [1,T.duong[['cat','duoc'].includes(x.kq)?'tot':'xau'].replace('{v}',GSVanDuData.VUNG[x.vung].ten)]
  if(x.k==='tin')return [2,x.ck?T.chungket:T.tin]
  return [3,T.tran[x.kq]]
 }
 function thu(f){
  const ds=(f.kyNiem||[]).map((x,i)=>({i,c:cauThu(x)})).filter(x=>x.c[1])
  const chon=ds.sort((a,b)=>a.c[0]-b.c[0]||b.i-a.i).filter((x,i,a)=>a.findIndex(y=>y.c[1]===x.c[1])===i).slice(0,2).sort((a,b)=>a.i-b.i)
  const v=f.service||{},ket=L.quan[f.key]?.ket||['Chúc Phủ chủ cùng mọi người bình an.'],so=Number(String(f.id).replace(/\D/g,''))||0
  return [f.foundingVeteran?'Từ đời Phủ chủ trước, tôi đã quen tiếng mở cổng mỗi sớm. Đến lượt người cầm quân, tôi lại được đứng trên sân này.':!v.joined||v.joined<=1&&v.week<=1?L.thu.dau[0]:L.thu.dau[1].replace('{m}',Math.max(1,v.joined)),...chon.map(x=>x.c[1]),ket[so%ket.length]]
 }
 const replies=['Đa tạ ngươi vì những năm qua.','Phủ này mãi là nhà của ngươi.','Thượng lộ bình an.']
 // Lần lượt từng thư của người giải nghệ rồi mới gọi xong().
 function farewell(f){
  const lines=thu(f),plan=game.summary.legacies.find(l=>l.teacherId===f.id)?.plan
  const heir=plan&&Q.projection(game).roster.find(g=>g.id===plan.recipientId)
  if(heir)lines.splice(-1,0,'Tôi đã gửi lại chút sở học cho '+heir.name+'. Mong Phủ chủ cho người ấy một dịp thử sức.')
  return lines
 }
 async function tuBiet(ds,xong,letters=[]){
  if(!ds.length){dong_hop();return xong(letters)}
  const [f,...con]=ds,mua=Q.serviceYears(game,f),lines=farewell(f)
  if(!await mo('tu-biet','<section class="px-giay px-thu nh-letter"><h2>Thư từ biệt</h2><p>Kính gửi Phủ chủ,</p>'+lines.map(c=>'<p>'+attr(c).replace('\n','<br>')+'</p>').join('')+'<div class="px-ky"><b>'+attr(f.name)+'</b> · '+nghe(f)+(mua?'<br>'+mua+' mùa ở phủ':'')+'</div>'+o()+
   '<div class="px-nut">'+replies.map((t,i)=>'<button type="button" data-nhan="'+i+'">'+t+'</button>').join('')+(con.length?'<button type="button" data-het>Bỏ qua '+(con.length+1)+' thư</button>':'')+'</div></section>','Thư từ biệt'))return
  const h=hop,ready=calm()?null:GSTienNguoi.prepare(f)
  h.querySelector('[data-nhan]').focus({preventScroll:true})
  h.onclick=async e=>{
   const b=e.target.closest('button')
   if(!b)return
   if('het' in b.dataset){
    h.onclick=null;dong_hop()
    return xong(letters.concat(ds.map(t=>({fid:t.id,lines:farewell(t)}))))
   }
   if(!('nhan' in b.dataset))return
   h.onclick=null;h.querySelector('.px-nut').innerHTML='<em>“'+replies[b.dataset.nhan]+'”</em>'
   await dong()
   if(h!==hop)return
   letters.push({fid:f.id,lines,reply:replies[b.dataset.nhan]})
   h.onclick=async e=>{
    if(!e.target.closest('[data-tiep]'))return
    h.onclick=null
    if(ready&&!calm())await GSTienNguoi.play(h,f,ready)
    if(h===hop)tuBiet(con,xong,letters)
   }
   h.querySelector('.px-nut').innerHTML+='<button type="button" class="px-xong" data-tiep>'+(calm()?(con.length?'Thư tiếp':'Sang mùa'):'Tiễn người')+'</button>'
   h.querySelector('[data-tiep]').focus({preventScroll:true})
  }
 }
 function loiHua(id){
  const h=game.phanXu.hua.find(h=>h.id===id)
  return h?note('Phủ chủ đã hứa '+(h.loai==='di'?'cho đi Vân Du':'cho ra sân')+', chậm nhất tuần '+h.han):''
 }
 const coKhach=()=>!!game.phanXu.viec&&!(game.series&&!game.series.settled)
 return {tiepKhach,kheUoc,tuBiet,thu,loiHua,coKhach}
})()
