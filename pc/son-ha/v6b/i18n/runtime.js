(() => {
'use strict'
const key='gs.v6b.lang'
let lang
try{lang=localStorage.getItem(key)}catch{}
const packs=window.gsPacks
const languages={vi:'Tiếng Việt',...Object.fromEntries(Object.entries(packs).map(([code,p])=>[code,p.name]))}
if(!Object.hasOwn(languages,lang))lang='vi'
let translated=lang!=='vi',active,patterns,houses,missing=new Set()
const messages=new Map(),additional=new Map(),travel=new Map(),travelInside=new Map(),slots=[]
const escapePattern=s=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&')
function compile([source,target]){
 const keys=[]
 const parts=source.split(/(\{\w+\})/g).map(part=>{
  if(!part.startsWith('{'))return escapePattern(part)
  const k=part.slice(1,-1);keys.push(k)
  if(/^unit[12]$/.test(k))return '([^·.!?\\n]+?)'
  return k==='money'?'([\\d.,]+)':k==='name'||k==='house'||k==='unit'?'([^·\\n]+?)':'(\\d+)'
 })
 return {re:new RegExp('^'+parts.join('')+'$','iu'),keys,target}
}
function fmt(template,...values){return template.replace(/\{(\d+)\}/g,(_,i)=>values[i])}
function prepare(){
 const override=packs[lang]||{}
 active={}
 for(const k of Object.keys(packs.en))if(k!=='name')active[k]={...packs.en[k],...override[k]}
 for(const map of [messages,additional,travel,travelInside])map.clear()
 slots.length=0;missing.clear()
 houses=new Map(Object.entries(active.houses).map(([k,v])=>[k.toLowerCase(),v]))
 patterns=Object.entries(active.templates).sort(([a],[b])=>Number(a.includes('{'))-Number(b.includes('{'))).map(compile)
 for(const scope of ['additional','primary','reviewed','labels','houses']){
  const map=scope==='additional'?additional:messages
  for(const [vi,value] of Object.entries(active[scope])){
   map.set(vi.toLowerCase(),value)
   if((scope==='primary'?/[.!?]$/:/\.$/).test(vi))map.set(vi.slice(0,-1).toLowerCase(),value.replace(/[.!?]$/,''))
  }
 }
 for(const [vi,value] of messages){
  if(vi.startsWith('{a}'))travel.set(vi,value)
  else if(vi.includes('{a}')){
   const first=vi.split(' ')[0]
   if(!travelInside.has(first))travelInside.set(first,[])
   travelInside.get(first).push({head:vi.split('{a}')[0],vi,value})
  }
  const slot=vi.match(/\{[bcvm]\}/)?.[0]
  if(slot){
   const [head,tail]=vi.split(slot)
   slots.push({head,tail,slot,value})
  }
 }
}
prepare()
function interpolate(t){
 if(t.length>500)return null
 for(const {re,keys,target} of patterns){
  const m=re.exec(t)
  if(!m)continue
  const params={}
  keys.forEach((key,i)=>{
   const val=m[i+1]
   params[key]=key==='money'?val.replaceAll('.',','):key==='house'?houses.get(val.toLowerCase())||val:/^unit[12]?$/.test(key)?lookup(val)||val:val
  })
  return target.replace(/\{(\w+)\}/g,(_,k)=>params[k])
 }
 return null
}
function hud(key,team){
 const label=translated?active.hud[key]||key:key
 return team==null?label:label.replace('{team}',()=>team)
}

const pieces=/([\n]+|\s*[·›→]\s*|(?<=[.!?;])\s+|:\s+)/
function extended(t){
 const label=additional.get(t.toLowerCase())
 if(label)return label
 if(t.length>1600)return null
 const parts=t.includes(' · ')?t.split(/( · )/):t.split(pieces)
 if(parts.length>1){
  const result=parts.map((part,i)=>i%2||!part.trim()?part:lookup(part)||part).join('')
  if(result!==t)return result
 }
 const name=t.match(/^(.+?)\s+\(([\d.,]+)\s*(nộ|giây|s)\)$/i)
 if(name)return (lookup(name[1])||name[1])+' ('+name[2].replace(',','.')+(name[3]==='nộ'?' '+active.formats.rage:active.formats.seconds)+')'
 const prefix=t.match(/^([AB] · |[+−-]?\d+(?:[.,]\d+)?%?\s+)(.+)$/)
 if(prefix)return prefix[1]+(lookup(prefix[2])||prefix[2])
 return null
}

function lookup(s){

 const t=s.trim(), m=messages.get(t.toLowerCase())
 if(m)return t===t.toUpperCase()?m.toUpperCase():m
 const lower=t.toLowerCase()
 const exact=additional.get(lower)
 if(exact)return exact
 // Calendar and form tooltips combine two House names around a score.
 const pair=t.match(/^(◆ )?(.+?)(\s+(?:vs|\d+\s*–\s*\d+)\s+)(.+)$/)
 if(pair&&!t.includes(' · ')&&!t.includes('\n')){
  const team=name=>houses.get(name.toLowerCase())||(name==='Chờ chốt'?lookup(name):name)
  return (pair[1]||'')+team(pair[2])+pair[3]+team(pair[4])
 }
 // Travel renders these decorations outside the translated story titles.
 if(t.startsWith('↳ '))return '↳ '+(lookup(t.slice(2))||t.slice(2))
 if(t.startsWith('(')&&t.endsWith(')')){
  const source=messages.get(lower.slice(1,-1))||additional.get(lower.slice(1,-1))
  if(source)return '('+source+')'
 }
 if(t.startsWith('Còn chuyện dở: '))return lookup('Còn chuyện dở')+': '+t.slice('Còn chuyện dở: '.length).split(', ').map(x=>lookup(x)||x).join(', ')
 const risk=t.match(/^([0-9.,]+)% bị thương$/)
 if(risk)return active.rules['^([0-9.,]+)% bị thương$'].replace('$1',risk[1].replace(',','.'))
 const stat=t.match(/^([^·]+?) ([+−-]?[\d.,]+%?)$/)
 if(stat&&Object.hasOwn(active.stats,stat[1]))return active.stats[stat[1]]+' '+stat[2].replace(',','.')
 const rendered=interpolate(t)
 if(rendered)return rendered
 // Fighter profile. Skill cooldowns and rage costs are separate highlighted nodes.

 const heading=t.match(/^(Nội tại|Chủ động|Tuyệt chiêu) · (.+?) \($/)
 if(heading)return lookup(heading[1])+' · '+(lookup(heading[2])||heading[2])+' ('
 const quantity=(n,k)=>fmt(active.formats[k+(n==='1'?'.one':'.other')],n)
 for(const [pattern,render] of [
  [/^Cần đủ (\d+) mùa trọn tại phủ để truyền nghề và để lại XP\.$/,(_,n)=>fmt(active.formats["mentorRequirement"],quantity(n,'full season'))],
  [/^Truyền nghề · (\d+)\/(\d+) mùa$/,(_,n,total)=>fmt(active.formats["mentorship"],n,quantity(total,'season'))],
  [/^Cần giữ ít nhất (\d+) đấu sĩ\.$/,(_,n)=>fmt(active.formats["minimumRoster"],quantity(n,'fighter'))],
  [/^Bán được sau (\d+) tuần$/,(_,n)=>fmt(active.formats["sellAfter"],quantity(n,'week'))],
  [/^(\d+) ván tuần này$/,(_,n)=>fmt(active.formats["roundsThisWeek"],quantity(n,'round'))],
  [/^Mốc thẻ cấp (\d+)$/,active.rules["^Mốc thẻ cấp (\\d+)$"]],
  [/^Luyện \+([\d.,]+) XP ≤ tuần (\d+)$/,active.rules["^Luyện \\+([\\d.,]+) XP ≤ tuần (\\d+)$"]],
  [/^(\d+) trận · (\d+) ván · (\d+) Công đầu$/,(_,m,r,n)=>quantity(m,'match')+' · '+quantity(r,'round')+' · '+quantity(n,'MVP award')],
  [/^(\d+) mùa · (\d+) lần lên hạng · (\d+) cúp(.*)$/,(_,s,p,c,rest)=>quantity(s,'season')+' · '+quantity(p,'promotion')+' · '+quantity(c,'cup')+rest.split(' · ').map(x=>x?(lookup(x)||x):'').join(' · ')],
  [/^Kế tục · (.+)$/,active.rules["^Kế tục · (.+)$"]]
 ])if(pattern.test(t))return t.replace(pattern,render)
 const lineup=t.match(/^Đội hình (\d+\s*\/\s*\d+)$/i)
 if(lineup)return fmt(active.formats["lineup"],lineup[1])
 const match=t.match(/^Trận( tập)? (\d+(?:\s*\/\s*\d+)?)$/i)
 if(match)return fmt(match[1]?active.formats["practice"]:active.formats["match"],match[2])
 const unit=name=>lookup(name)||name

 const hits=t.match(/^(.+?) đã đánh được (\d+) đòn trước lần đầu bị đánh\.$/)
 if(hits)return fmt(hits[2]==='1'?active.formats["hits.one"]:active.formats["hits.other"],unit(hits[1]),hits[2])
 const swap=t.match(/^Đổi (.+?) với (.+?)\.(?: Hai người sẽ đổi chỗ\.)?$/)
 if(swap)return fmt(active.formats["swap"],unit(swap[1]),unit(swap[2]))

 const next=t.match(/^(.+?) cũng cần đứng sau\. Chọn một ô (trống )?ở hàng sau\.( Hai người sẽ đổi chỗ\.)?$/)
 if(next)return fmt(next[2]?active.formats["emptyRow"]:active.formats["backRow"],unit(next[1]))+(next[3]?' '+active.formats["switch"]:'')

 const outcome=travel.get(lower.replace(/^\S+/, '{a}'))
 if(outcome)return outcome.replaceAll('{a}',()=>t.split(' ')[0])
 const candidates=travelInside.get(lower.split(' ')[0])
 if(candidates)for(const {head,vi,value} of candidates){
  if(!lower.startsWith(head))continue
  const name=t.slice(head.length).match(/^[\p{L}\p{M}-]+/u)?.[0]
  if(name&&vi.replaceAll('{a}',name.toLowerCase())===lower)return value.replaceAll('{a}',()=>name)
 }
 const quoted=t.match(/^“(.+)”$/)
 if(quoted)return '“'+(lookup(quoted[1])||quoted[1])+'”'
 // Keep complete card and talent descriptions intact before splitting sentences.
 if(!t.includes('\n')){
  const card=t.match(/^(\d+\/\d+) (.+)$/)
  if(card)return card[1]+' '+(lookup(card[2])||card[2])
  const detail=t.match(/^([^·:]+?) · (\d+\/\d+) (.+)$/)
  if(detail)return (lookup(detail[1])||detail[1])+' · '+detail[2]+' '+(lookup(detail[3])||detail[3])
  const skill=t.match(/^([^·:]+ · [^:]+): (.+)$/)
  if(skill)return (lookup(skill[1])||skill[1])+': '+(lookup(skill[2])||skill[2])
  if(t.includes('. ')&&!t.includes(' · ')){
   const ends=[...t.matchAll(/\. /g)]
   for(const {index} of ends){
    const head=t.slice(0,index+1).toLowerCase()
    const intro=travel.get(head.replace(/^\S+/, '{a}'))
    const value=messages.get(head)||additional.get(head)||intro?.replaceAll('{a}',()=>t.split(' ')[0])
    if(value){
     const tail=t.slice(index+2)
     return value+' '+(lookup(tail)||tail)
    }
   }
   const split=t.match(/^(\p{Lu}\p{L}*(?: \p{Lu}\p{L}*){0,4}) (\p{Lu}\p{L}* .+)$/u)
   if(split&&messages.has(split[1].toLowerCase())){
    const body=lookup(split[2])
    if(body)return lookup(split[1])+' · '+body
   }
  }
 }

 // Preserve whole skill descriptions, including any semicolons.
 const lines=t.includes('\n')?t.split(/(\n+)/):t.split(/(:\s+)/)
 if(lines.length>1)return lines.map((s,i)=>i%2?s:lookup(s)||s).join('')
 for(const {head,tail,slot,value} of slots){
  if(lower.startsWith(head)&&lower.endsWith(tail)&&lower.length>head.length+tail.length)
   return value.replace(slot,()=>t.slice(head.length,t.length-tail.length))
 }

 for(const [pattern,replacement] of [
  [/^(\d+) bậc$/,active.rules["^(\\d+) bậc$"]],[/^Bậc (\d+)$/,active.rules["^Bậc (\\d+)$"]],
  [/^(\d+) nhát$/,active.rules["^(\\d+) nhát$"]],[/^(\d+) tầng$/,active.rules["^(\\d+) tầng$"]],
  [/^(\d+) mũi$/,active.rules["^(\\d+) mũi$"]],[/^(\d+) địch$/,active.rules["^(\\d+) địch$"]],
  [/^([+−-]?[\d.,]+%?) (Công|công)$/,active.rules["^([+−-]?[\\d.,]+%?) (Công|công)$"]],
  [/^([+−-]?[\d.,]+%?) giáp$/,active.rules["^([+−-]?[\\d.,]+%?) giáp$"]],
  [/^([+−-]?[\d.,]+%?) nộ$/,active.rules["^([+−-]?[\\d.,]+%?) nộ$"]],
  [/^(\d+) điểm$/,active.rules["^(\\d+) điểm$"]],[/^([\d.]+) người$/,active.rules["^([\\d.]+) người$"]]
 ])if(pattern.test(t))return t.replace(pattern,replacement)

 const timed=t.match(/^(.+) (\([\d.,]+s\))$/)
 if(timed&&messages.has(timed[1].toLowerCase()))return messages.get(timed[1].toLowerCase())+' '+timed[2]
 const ranked=t.match(/^([^·\n]+) ([IVX]+)$/)
 if(ranked&&!ranked[1].includes(' + '))return (lookup(ranked[1])||ranked[1])+' '+ranked[2]
 const overwrite=t.match(/^Tiến độ của (.+) sẽ được thay bằng phủ (.+)\.$/)
 if(overwrite)return fmt(active.formats["overwrite"],overwrite[1],overwrite[2])
 for(const [re,repl] of [
 // Season summaries, objectives, market quotes and ranked matches.
 [/^Tổng kết mùa (\d+)$/i,active.rules["^Tổng kết mùa (\\d+)$"]],
 [/^Bắt đầu mùa (\d+)$/i,active.rules["^Bắt đầu mùa (\\d+)$"]],
 [/^Sang mùa (\d+)\?$/,active.rules["^Sang mùa (\\d+)\\?$"]],
 [/^Còn (\d+) quyết định$/i,(_,n)=>fmt(n==='1'?active.formats["Còn (\\d+) quyết định [1]"]:active.formats["Còn (\\d+) quyết định [n]"],n)],
 [/^Người trong phủ ([\d /]+)$/i,active.rules["^Người trong phủ ([\\d /]+)$"]],
 [/^([\d /]+) người trong phủ$/,active.rules["^([\\d /]+) người trong phủ$"]],
 [/^(\d+)\s*\/\s*(\d+) người$/,active.rules["^(\\d+)\\s*\\/\\s*(\\d+) người$"]],
 [/^(\d+) tuổi$/,active.rules["^(\\d+) tuổi$"]],[/^Tới (\d+) tuổi$/,active.rules["^Tới (\\d+) tuổi$"]],
 [/^(\d+) đấu sĩ$/,(_,n)=>fmt(n==='1'?active.formats["(\\d+) đấu sĩ [1]"]:active.formats["(\\d+) đấu sĩ [n]"],n)],
 [/^(\d+) ứng viên$/,active.rules["^(\\d+) ứng viên$"]],
 [/^(\d+) đề nghị hỏi mua tại Chợ$/,(_,n)=>fmt(n==='1'?active.formats["(\\d+) đề nghị hỏi mua tại Chợ [1]"]:active.formats["(\\d+) đề nghị hỏi mua tại Chợ [n]"],n)],
 [/^Chọn (\d+) người$/i,active.rules["^Chọn (\\d+) người$"]],
 [/^([\d.]+) bạc phí$/,active.rules["^([\\d.]+) bạc phí$"]],
 [/^Phí ký ([\d.]+) bạc$/,active.rules["^Phí ký ([\\d.]+) bạc$"]],
 [/^Thiếu ([\d.]+) bạc$/,active.rules["^Thiếu ([\\d.]+) bạc$"]],
 [/^Hạng (\d+) \/ (\d+)$/,active.rules["^Hạng (\\d+) \\/ (\\d+)$"]],
 [/^Kém đầu bảng (\d+) điểm$/,(_,n)=>fmt(n==='1'?active.formats["Kém đầu bảng (\\d+) điểm [1]"]:active.formats["Kém đầu bảng (\\d+) điểm [n]"],n)],
 [/^Kết thúc giải trong top (\d+)$/,active.rules["^Kết thúc giải trong top (\\d+)$"]],
 [/^Dự bị đầu mùa chơi (\d+) cuộc mỗi người$/,active.rules["^Dự bị đầu mùa chơi (\\d+) cuộc mỗi người$"]],
 [/^Tuần đủ tiền trả (\d+) kỳ lương$/,active.rules["^Tuần đủ tiền trả (\\d+) kỳ lương$"]],
 [/^(Thắng|Hòa|Thua) (\d+ – \d+)$/,(_,k,n)=>lookup(k)+' '+n],
 [/^(.+) lên cấp (\d+)$/,active.rules["^(.+) lên cấp (\\d+)$"]],
 [/^(.+) gia nhập phủ$/,active.rules["^(.+) gia nhập phủ$"]],
 [/^(.+) đã hồi phục$/,active.rules["^(.+) đã hồi phục$"]],
 [/^(.+) bị thương$/,active.rules["^(.+) bị thương$"]],
 [/^Giải nghệ cuối mùa (\d+)$/,active.rules["^Giải nghệ cuối mùa (\\d+)$"]],
 [/^Nghỉ (\d+) tuần hoặc nâng Y Quán để hồi$/,(_,n)=>fmt(n==='1'?active.formats["Nghỉ (\\d+) tuần hoặc nâng Y Quán để hồi [1]"]:active.formats["Nghỉ (\\d+) tuần hoặc nâng Y Quán để hồi [n]"],n)],
 [/^Cách hồi nhanh: Cho dự bị nghỉ (\d+) tuần hoặc nâng Y Quán\.$/,active.rules["^Cách hồi nhanh: Cho dự bị nghỉ (\\d+) tuần hoặc nâng Y Quán\\.$"]],
 [/^(\d+) mạng$/,active.rules["^(\\d+) mạng$"]],[/^([+−-]\d+%) tổng chỉ số$/,active.rules["^([+−-]\\d+%) tổng chỉ số$"]],
 [/^(Máu|Công|Giáp|Tốc đánh|Chí mạng|Phản đòn|Nguy cơ chấn thương|Vé sân nhà|Giá trị) ([+−-]?[\d.,]+%?)$/,(_,k,n)=>lookup(k)+' '+n.replace(',','.')],
 [/^Tăng (\d+) XP cho một đấu sĩ, tối đa cấp 60$/,active.rules["^Tăng (\\d+) XP cho một đấu sĩ, tối đa cấp 60$"]],
 [/^(\d+) nhiệm vụ$/,active.rules["^(\\d+) nhiệm vụ$"]],
 [/^Sách XP ([IVX]+) \+ Bình Tiềm Năng ([IVX]+)$/,active.rules["^Sách XP ([IVX]+) \\+ Bình Tiềm Năng ([IVX]+)$"]],
 [/^Túi bạc ([IVX]+) \+ Lệnh Thám Báo$/,active.rules["^Túi bạc ([IVX]+) \\+ Lệnh Thám Báo$"]],
 [/^([+−-][\d.]+) bạc$/,(_,n)=>fmt(active.formats["silver"],n.replaceAll('.',','))],
 [/^Ô (\d+)$/,active.rules["^Ô (\\d+)$"]],
 [/^(\d+) phủ$/,active.rules["^(\\d+) phủ$"]],
 [/^(\d+) lượt$/,(_,n)=>fmt(n==='1'?active.formats["(\\d+) lượt [1]"]:active.formats["(\\d+) lượt [n]"],n)],
 [/^Còn (\d+) \/ (\d+) lượt$/,active.rules["^Còn (\\d+) \\/ (\\d+) lượt$"]],
 [/^Dùng 1 lượt\s*·\s*Còn (\d+) \/ (\d+)$/,active.rules["^Dùng 1 lượt\\s*·\\s*Còn (\\d+) \\/ (\\d+)$"]],
 [/^Cấp TB ([\d.,]+)$/,(_,n)=>fmt(active.formats["avgLevel"],n.replace(',','.'))],
 [/^Còn (\d+) điểm lên (.+)$/,(_,n,tier)=>fmt(n==='1'?active.formats["toRank.one"]:active.formats["toRank.other"],n,tier==='Bạc'?active.formats["silverRank"]:lookup(tier)||tier)],
 [/^(Chưa xếp hạng|Hạng \d+|TRẬN XẾP HẠNG)\s*\/\s*(\d+v\d+)$/i,(_,k,n)=>lookup(k)+' / '+n],
 [/^Ta (\d+–\d+)$/,active.rules["^Ta (\\d+–\\d+)$"]],
 [/^Cho dự bị nghỉ (\d+) tuần hoặc nâng Y Quán\.$/,(_,n)=>fmt(n==='1'?active.formats["Cho dự bị nghỉ (\\d+) tuần hoặc nâng Y Quán\\. [1]"]:active.formats["Cho dự bị nghỉ (\\d+) tuần hoặc nâng Y Quán\\. [n]"],n)],
 [/^(\d+) đề nghị hỏi mua$/,(_,n)=>fmt(n==='1'?active.formats["(\\d+) đề nghị hỏi mua [1]"]:active.formats["(\\d+) đề nghị hỏi mua [n]"],n)],
 [/^(\d+%) Công\.$/i,active.rules["^(\\d+%) Công\\.$"]],
 [/^(\d+) thẻ cần chọn$/,(_,n)=>fmt(n==='1'?active.formats["(\\d+) thẻ cần chọn [1]"]:active.formats["(\\d+) thẻ cần chọn [n]"],n)],
 [/^Khoảng ([DCBAS]) – ([DCBAS])$/,active.rules["^Khoảng ([DCBAS]) – ([DCBAS])$"]],
 [/^Rương hạng ([\d.]+)$/i,active.rules["^Rương hạng ([\\d.]+)$"]],
 [/^Gia nhập (.+)$/,active.rules["^Gia nhập (.+)$"]],
 [/^(\d+) món$/,active.rules["^(\\d+) món$"]],

 [/^Lại là phủ (.+)\. Năm ngoái uống hết chưa\?$/,active.rules["^Lại là phủ (.+)\\. Năm ngoái uống hết chưa\\?$"]],
 [/^([\d.]+) bạc\/tuần$/,(_,n)=>fmt(active.formats["weeklySilver"],n.replaceAll('.',','))],
 [/^(\d+) lực$/,active.rules["^(\\d+) lực$"]],
 [/^Vòng (\d+)$/,active.rules["^Vòng (\\d+)$"]],
 [/^(\d+) đấu (\d+)$/,active.rules["^(\\d+) đấu (\\d+)$"]],
 [/^Phí ([\d.]+) bạc$/,active.rules["^Phí ([\\d.]+) bạc$"]],
 [/^Thưởng vô địch ([\d.]+) bạc$/,active.rules["^Thưởng vô địch ([\\d.]+) bạc$"]],
 [/^Thưởng mỗi trận thắng ([\d.]+) bạc$/,active.rules["^Thưởng mỗi trận thắng ([\\d.]+) bạc$"]],
 [/^XP thắng \/ thua (.+)$/,active.rules["^XP thắng \\/ thua (.+)$"]],
 [/^Chỉ số ([-+−\d.,]+%)$/,active.rules["^Chỉ số ([-+−\\d.,]+%)$"]],
 [/^Điều chỉnh ([-+−\d.,]+%)$/,active.rules["^Điều chỉnh ([-+−\\d.,]+%)$"]],
 [/^Hồi ([\d.,]+) điểm % chỉ số, tối đa về mức gốc$/,(_,n)=>fmt(active.formats["recover"],n.replace(',','.'))],
 [/^Tâm lý (\d\/5)$/,active.rules["^Tâm lý (\\d\\/5)$"]],[/^Thể trạng (\d\/5)$/,active.rules["^Thể trạng (\\d\\/5)$"]],
 [/^Mất ([-+−\d.,]+%)$/,active.rules["^Mất ([-+−\\d.,]+%)$"]],[/^Hồi ([-+−\d.,]+%)$/,active.rules["^Hồi ([-+−\\d.,]+%)$"]],
 [/^(Máu|Công|Giáp|Tốc đánh|Tốc chạy) ([-+−\d.,]+%)$/,(_,k,n)=>lookup(k)+' '+n.replace(',','.')],
 [/^Cho ngồi dự bị nghỉ 1 tuần .* Nhà kho \[(.+?)\], hoặc chọn phương án hồi phong độ khi Phán xử\.$/,active.rules["^Cho ngồi dự bị nghỉ 1 tuần .* Nhà kho \\[(.+?)\\], hoặc chọn phương án hồi phong độ khi Phán xử\\.$"]],
 [/^Đấu sĩ tự tăng chỉ số mỗi lần lên cấp; mốc gần nhất còn ([\d.,]+) XP tới thẻ cấp (\d+)\. Xen kẽ thẻ Kỹ năng và thẻ Chỉ số .+$/,active.rules["^Đấu sĩ tự tăng chỉ số mỗi lần lên cấp; mốc gần nhất còn ([\\d.,]+) XP tới thẻ cấp (\\d+)\\. Xen kẽ thẻ Kỹ năng và thẻ Chỉ số .+$"]],
 [/^Mỗi mốc thẻ thường được đổi cả bộ 1 lần với ([\d.,]+) bạc .*Thuốc Lú từ Chợ Gò\.$/,active.rules["^Mỗi mốc thẻ thường được đổi cả bộ 1 lần với ([\\d.,]+) bạc .*Thuốc Lú từ Chợ Gò\\.$"]],
 [/^Nếu ngân khố xuống âm bạc, bấm chân dung Quân sư góc dưới trái Phủ để nhận ([\d.,]+) bạc tiền tích góp .+$/,active.rules["^Nếu ngân khố xuống âm bạc, bấm chân dung Quân sư góc dưới trái Phủ để nhận ([\\d.,]+) bạc tiền tích góp .+$"]],
 [/^Vô địch được đón miễn phí 1 người trong 5 đấu sĩ vừa thi đấu về phủ; Á quân có quyền mua 1 người với ([\d.,]+) bạc\.$/,active.rules["^Vô địch được đón miễn phí 1 người trong 5 đấu sĩ vừa thi đấu về phủ; Á quân có quyền mua 1 người với ([\\d.,]+) bạc\\.$"]],
 [/^Nhà kho \[(.+?)\] · Thuốc, Kỷ vật & Bảo vật$/,active.rules["^Nhà kho \\[(.+?)\\] · Thuốc, Kỷ vật & Bảo vật$"]],
 [/^Bấm biểu tượng Nhà kho ở góc dưới trái \(phím (.+?)\) để kéo thả vật phẩm trực tiếp lên chân dung đấu sĩ\.$/,active.rules["^Bấm biểu tượng Nhà kho ở góc dưới trái \\(phím (.+?)\\) để kéo thả vật phẩm trực tiếp lên chân dung đấu sĩ\\.$"]],
 [/^Bấm để nhận ([\d.,]+) bạc tiền tích góp của quân sư\.$/,active.rules["^Bấm để nhận ([\\d.,]+) bạc tiền tích góp của quân sư\\.$"]],

 [/^Xếp đội ([\d/]+)\s*·\s*(\d+) lực$/,active.rules["^Xếp đội ([\\d/]+)\\s*·\\s*(\\d+) lực$"]],
 [/^Chiến thuật đội · (.+?)\s*›$/,(_,name)=>fmt(active.formats["teamTactics"],lookup(name)||name)],
 [/^Nhanh · Ván (\d+)$/,active.rules["^Nhanh · Ván (\\d+)$"]],
 [/^Lực trên sân · (\d+)$/,active.rules["^Lực trên sân · (\\d+)$"]],
 [/^Nhiệm vụ ([\d/]+)$/,active.rules["^Nhiệm vụ ([\\d/]+)$"]],
 [/^([+−-][\d.]+) bạc$/,active.rules["^([+−-][\\d.]+) bạc$"]],
 [/^Phủ ([\p{L}0-9][\p{L}\p{M}0-9 -]*)$/u,active.rules["^Phủ ([\\p{L}0-9][\\p{L}\\p{M}0-9 -]*)$"]],
 [/^Kỳ nhân Vân Du · (.+)$/,active.rules["^Kỳ nhân Vân Du · (.+)$"]],
 [/^Hạng (.+) · (\d+) vòng · Bằng điểm đầu bảng$/,active.rules["^Hạng (.+) · (\\d+) vòng · Bằng điểm đầu bảng$"]],
 [/^XP dự bị ngoài Tĩnh Thất · (.+)$/,active.rules["^XP dự bị ngoài Tĩnh Thất · (.+)$"]],
 [/^Sức chứa · (.+) người$/,active.rules["^Sức chứa · (.+) người$"]],
 [/^Nâng cấp · (.+) bạc$/,active.rules["^Nâng cấp · (.+) bạc$"]],
 [/^Do thám · Phủ (.+)$/,active.rules["^Do thám · Phủ (.+)$"]],
 [/^([\d /]+) · (\d+) điểm$/,active.rules["^([\\d /]+) · (\\d+) điểm$"]],
 [/^Xem công trình · Nâng (.+) bạc$/,active.rules["^Xem công trình · Nâng (.+) bạc$"]],
 [/^([\d/]+)\s*·\s*(\d+) lực$/,active.rules["^([\\d/]+)\\s*·\\s*(\\d+) lực$"]],
 [/^Thiếu (\d+) Nộ$/,active.rules["^Thiếu (\\d+) Nộ$"]],
 [/^Cần (\d+) Nộ để dùng tuyệt kỹ này\.$/,active.rules["^Cần (\\d+) Nộ để dùng tuyệt kỹ này\\.$"]],
 [/^Cần Thám Báo cấp (\d+)$/,active.rules["^Cần Thám Báo cấp (\\d+)$"]],
 [/^Mùa (\d+) · Tuần ([\d/]+)$/,active.rules["^Mùa (\\d+) · Tuần ([\\d/]+)$"]],
 [/^Hạng (\d+) · (\d+) điểm$/,active.rules["^Hạng (\\d+) · (\\d+) điểm$"]],
 [/^Lực tham khảo · (.+)$/,active.rules["^Lực tham khảo · (.+)$"]],
 [/^Phong độ (\d+%)$/,active.rules["^Phong độ (\\d+%)$"]],
 [/^Chọn thẻ · (\d+)$/,active.rules["^Chọn thẻ · (\\d+)$"]],
 [/^([\d.]+) bạc$/,(_,n)=>fmt(active.formats["silver"],n.replaceAll('.',','))],
 [/^Không tải được ảnh (.+)$/,active.rules["^Không tải được ảnh (.+)$"]],
 [/^Không tải được phông chữ (.+)$/,active.rules["^Không tải được phông chữ (.+)$"]],
 [/^Mạnh thêm (\d+%)$/,active.rules["^Mạnh thêm (\\d+%)$"]],
 [/^Giảm (\d+%) thời gian hồi$/,active.rules["^Giảm (\\d+%) thời gian hồi$"]],
 [/^Hoàn (\d+) nộ$/,active.rules["^Hoàn (\\d+) nộ$"]],
 [/^(\d+%) HP tối đa$/,active.rules["^(\\d+%) HP tối đa$"]],
 [/^Làn (\d+)$/,active.rules["^Làn (\\d+)$"]],
 [/^Còn thiếu (\d+) người\. Chọn đủ ba người\.$/,active.rules["^Còn thiếu (\\d+) người\\. Chọn đủ ba người\\.$"]],
 [/^(\d+%) công$/i,active.rules["^(\\d+%) công$"]],
 [/^(\d+) nộ$/,active.rules["^(\\d+) nộ$"]],
 [/^(\d+) bạc$/,active.rules["^(\\d+) bạc$"]],
 [/^(\d+) địch phụ$/,active.rules["^(\\d+) địch phụ$"]],
 [/^(\d+(?:,\d+)?) giây$/,active.rules["^(\\d+(?:,\\d+)?) giây$"]]
 ])if(re.test(t))return t.replace(re,repl).replace(/^(\d+),(\d+) s$/,'$1.$2 s')
 if(t.startsWith('Tuyệt kỹ · '))return active.formats.ultimate+' · '+(lookup(t.slice('Tuyệt kỹ · '.length))||t.slice('Tuyệt kỹ · '.length))
 const level=t.match(/^(.+) · Cấp (\d+)$/)
 if(level&&messages.has(level[1].toLowerCase()))return messages.get(level[1].toLowerCase())+' · '+active.formats.level+' '+level[2]
 const prefix=t.match(/^(Bán nhanh|Ký với|Trao cho|Thám Báo cấp|Dự toán tuần|Sổ tuần|Sang mùa|Vinh danh · Tuần|Lịch mùa|Chọn thẻ|Chiến thuật ·|Luyện tập ·|Đấu sĩ ·|Truyền nghề ·) (.+)$/)
 if(prefix&&!prefix[2].includes(' · '))return (messages.get(prefix[1].toLowerCase())||prefix[1])+' '+(lookup(prefix[2])||prefix[2])
 const numbered=t.match(/^(Tuần|Mùa|Cấp|Hạng|Ván) (\d+)$/i)
 return numbered?messages.get(numbered[1].toLowerCase())+' '+numbered[2]:extended(t)
}
const attrs=['data-drop','data-metric-tip','data-tip','title','aria-label','alt','placeholder','aria-description']
const originals=new WeakMap(), frames=new WeakSet(), observers=new WeakMap()
function change(node,a){
 const current=a?node.getAttribute(a):node.nodeValue
 const saved=originals.get(node)?.get(a)
 if(saved&&current===saved.result){
  if(translated)return
  originals.get(node).delete(a)
  if(a)node.setAttribute(a,saved.source)
  else node.nodeValue=saved.source
  return
 }
 if(saved)originals.get(node).delete(a)
 if(!translated||!current?.trim())return
 const word=current.trim()
 const resultMark=!a&&/^[THB]$/.test(word)&&node.parentElement?.matches('.recentForm > i')
 let translation=resultMark?active.formats['league.'+word]:lookup(word)
 // Card labels join the title, effects and trade-offs before highlighting.
 if(a==='aria-label'&&node.matches('.offer')&&/^\d+\. /.test(word)){
  translation=word.split(/\.+ /).map(part=>{
   const trade=part.match(/^(Được|Mất) (.+)$/)
   return trade?(lookup(trade[1])||trade[1])+' '+(lookup(trade[2])||trade[2]):lookup(part)||lookup(part+'.')||part
  }).join('. ')
 }
 if(lang==='en'&&/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/iu.test(translation||word)&&missing.size<3000)missing.add(word)
 // The ranked board uses Vietnamese thousands separators even in English.
 if(!a&&node.parentElement?.closest('.pvpV2,.gsRankLog,.tradeStats')&&!node.parentElement.closest('.nameP,.bigName,.teamP')){
  translation=(translation||word).replace(/\b\d{1,3}(?:\.\d{3})+\b/g,n=>n.replaceAll('.',',')).replace(/^(Avg\. Lv\. )?(\d+),(\d{1,2})$/,(_,label,n,d)=>(label||'')+n+'.'+d)
 }
 if(!translation||word===translation)return
 const result=current.replace(word,()=>translation)
 if(!originals.has(node))originals.set(node,new Map())
 originals.get(node).set(a,{source:current,result})
 if(!a&&node.parentElement?.tagName==='OPTION'&&!node.parentElement.hasAttribute('value'))node.parentElement.value=node.parentElement.value
 if(a)node.setAttribute(a,result)
 else node.nodeValue=result
}
const skip='script,style,textarea,[contenteditable],[translate=no]'
function walk(n){
 if(n.nodeType===3){change(n,null);return}
 if(n.nodeType!==1||n.matches(skip))return
 for(const a of attrs)if(n.hasAttribute(a))change(n,a)
 if(n.tagName==='IFRAME'){
  const attach=()=>{try{observe(n.contentDocument)}catch{}}
  if(!frames.has(n)){frames.add(n);n.addEventListener('load',attach)}
  attach()
 }
 for(const child of n.childNodes)walk(child)
}
function controls(){
 return '<div class="pair gsLanguage" role="group" aria-label="Ngôn ngữ"><span class="caption">Ngôn ngữ</span><div class="line" translate="no">'+
 Object.keys(languages).map(code=>'<button type="button" data-gs-lang="'+code+'" lang="'+code+'" aria-pressed="'+(lang===code)+'">'+languages[code]+'</button>').join('')+'</div></div>'
}
// The opening movie contains burnt-in titles. Anchor the replacement to
// the contained 1920×1080 picture, including on ultrawide displays.
function captionFilm(doc){
 const film=doc.getElementById('intro-film')
 if(!film||doc.getElementById('gs-caption'))return
 const cues=[[0.46,3.85,"line1"],[4.1,6.55,"line2"],[7.48,11.85,"line3"],[12.8,15.72,"line4"],[16.12,19.98,"line5"],[20.21,22.15,"line6"],[22.15,24.18,"line7"],[24.55,26.92,"line8"],[27.48,31.15,"line9"],[31.52,33.76,"line10"],[33.92,36.64,"line11"]]
 const layer=doc.createElement('div')
 layer.id='gs-caption'
 layer.setAttribute('translate','no')
 layer.innerHTML='<div></div><span></span>'
 film.after(layer)
 const line=layer.firstElementChild,seal=layer.lastElementChild
 function paint(t){
  seal.textContent=active.film.title
  const cue=cues.find(([start,end])=>start<=t&&t<end)
  const subtitle=cue?active.film[cue[2]]:''
  if(line.textContent!==subtitle)line.textContent=subtitle
  line.hidden=t>=36.75
  seal.hidden=t<36.75
 }
 function sync(){paint(film.currentTime)}
 for(const event of ['seeked','loadeddata','timeupdate','play','pause'])film.addEventListener(event,sync)
 if(film.requestVideoFrameCallback){
  function frame(_,meta){
   paint(meta.mediaTime)
   if(film.isConnected)film.requestVideoFrameCallback(frame)
  }
  film.requestVideoFrameCallback(frame)
 }
 sync()
}

function observe(doc){
 if(!doc?.documentElement)return
 if(!observers.has(doc)){
  captionFilm(doc)
  const style=doc.createElement("style");style.textContent=`#gs-caption{display:none;position:absolute;inset:0;margin:auto;width:min(100vw,177.777778vh);height:min(56.25vw,100vh);pointer-events:none;text-align:center;color:#163e33;font:700 min(2.55vw,4.53vh)/1.2 "Noto Serif",Georgia,serif}
html:not([lang=vi]) #gs-caption{display:block}
#gs-caption>div{position:absolute;inset:82% 0 0;padding-top:4.6%;background:linear-gradient(transparent,#fcf9f1 37%,#fcf9f1 78%,#faf8f0)}
#gs-caption>span{position:absolute;left:2.3%;width:41%;top:39.5%;padding:1.4% 0;color:#795334;font-size:51%;letter-spacing:.1em;background:linear-gradient(90deg,transparent,#f6f7fb 9% 91%,transparent)}
html:not([lang=vi]) #story-screen .story-controls{bottom:1%;z-index:2}
html:root:not([lang=vi]) #game.manor .qs-home::after{content:var(--advisor-name)}
.gsLanguage{display:flex;align-items:center;justify-content:space-between;gap:.5em}
.gsLanguage .line{display:flex;gap:0;flex-wrap:wrap}
.gsLanguage button[data-gs-lang]{font:600 1em/1.25 sans-serif;background:#f5ebd6;color:#303329;border:1px solid #c4ab7d;min-width:6.8em;padding:.45em .75em;cursor:pointer;border-radius:0}
.gsLanguage button[data-gs-lang][aria-pressed=true]{background:#154f43;color:#fff6dd;border-color:#154f43;box-shadow:inset 0 0 0 2px #154f43,inset 0 0 0 3px #cfb886}
.gsLanguage button[data-gs-lang]:hover{border-color:#963b23}
#settings-dialog .gsLanguage{margin:1em 0}
#settings-dialog .gsLanguage .caption{font-weight:600}
dialog.preferences:has(.gsLanguage) .body.stack{gap:min(.38em,.6vh)}
@media(max-height:740px){dialog.preferences:has(.gsLanguage){font-size:min(2.05vh,16px)}}
`; (doc.head||doc.documentElement).append(style)
  doc.addEventListener('click',e=>{
   const code=e.target.closest?.('[data-gs-lang]')?.dataset.gsLang
   if(!Object.hasOwn(languages,code)||lang===code)return
   if(translated){translated=false;observe(document)}
   lang=code;translated=lang!=='vi';prepare()
   try{localStorage.setItem(key,code)}catch{}
   observe(document)
  })
  const observer=new MutationObserver(records=>{
   for(const r of records){
    if(!r.target.isConnected)continue
    if(!translated){
     for(const n of r.addedNodes)if(n.nodeType===1){
      if(n.tagName==='IFRAME')walk(n)
      else n.querySelectorAll('iframe').forEach(walk)
     }
     continue
    }
    const el=r.target.nodeType===1?r.target:r.target.parentElement
    if(el?.closest(skip))continue
    if(r.type==='attributes')change(r.target,r.attributeName)
    else if(r.type==='characterData')walk(r.target)
    else for(const n of r.addedNodes)if(n.isConnected)walk(n)
   }
  })
  observers.set(doc,observer)
 }
 const observer=observers.get(doc)
 observer.disconnect()
 doc.documentElement.lang=lang
 doc.documentElement.style.setProperty('--advisor-name',JSON.stringify(active.labels['Quân sư']))
 const intro=doc.querySelector('#settings-dialog .audio-note')
 if(intro&&!doc.querySelector('.gsLanguage'))intro.insertAdjacentHTML('beforebegin',controls())
 for(const button of doc.querySelectorAll('[data-gs-lang]'))button.setAttribute('aria-pressed',lang===button.dataset.gsLang)
 walk(doc.documentElement)
 observer.observe(doc,translated?{subtree:true,childList:true,characterData:true,attributeFilter:attrs}:{subtree:true,childList:true})
}
window.gsLocale={controls,hud,get language(){return lang},unmatched:()=>[...missing],text:s=>translated&&typeof s==='string'?lookup(s)||s:s}
observe(document)
})()
