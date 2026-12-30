// 40 x 25 names. A single club identity fields either five or seven fighters.
// Recreate only the requested team, never allocate 1,000 accounts in D1.
const prefixes='An Bình Cao Đại Đông Hải Hoàng Hồng Kim Lam Long Minh Nam Ngọc Phong Phú Quang Sơn Tân Tây Thanh Thiên Thuận Tiên Trường Vân Vĩnh Xuân Bắc Cẩm Chiêu Duy Gia Hà Khánh Lạc Mộc Nhật Phúc Thái'.split(' ')
const suffixes='Châu Giang Hà Hải Long Lâm Sơn Phong Thành An Bình Dương Hưng Lộc Minh Vân Khê Đài Thủy Hòa Kiếm Vực Uy Phủ Trấn'.split(' ')
export const count=prefixes.length*suffixes.length
const front=['khienmay','phuthuyen','tangnhan','dovat'],melee=['giaodai','songkiem','nguoinhai','nongbinh']
const range=['cungthu','lienchau'],magic=['codong','hoaho','thanco'],support=['trongtran','thaythuoc','thanhdong']
const limit=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
// Player stat offers contain three distinct stats with independent rarity rolls.
// The highest rarity has CDF F(x)^3. One roll preserves the club's other draws.
function bestRarity(config,roll){
 let cumulative=0
 for(const [i,key] of config.rarities.entries()){
  cumulative+=config.rarityProbabilities[key]
  if(roll<cumulative**3)return i
 }
 return config.rarities.length-1
}
export function opponent(index,n){
 if(!Number.isInteger(index)||index<0||index>=count||![5,7].includes(n))throw RangeError('Invalid opponent')
 const Q=globalThis.BQGame60,D=Q.D,P=globalThis.GSVanDuData.P
 let seed=Math.imul(index+11,2654435761)>>>0
 const roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const int=max=>Math.floor(roll()*max)
 const pick=xs=>xs[int(xs.length)]
 const difficulty=index/(count-1),level=1+Math.round(difficulty*59)
 // Keep early opponents' spread. At the top, roll around +6% with ±4 points.
 const baseline=Math.min(6,Math.round(difficulty*28)-14)
 const spread=baseline===6?4:6
 const nameId=index*317%count,prefix=prefixes[Math.floor(nameId/25)],suffix=suffixes[nameId%25]
 const name=prefix+' '+(suffix===prefix?'Quan':suffix)
 const pools=n===5?[front,melee,range,support,magic]:[front,melee,front,range,support,magic,melee]
 const cells=Q.foeCells(n),captain=int(n)
 const used=new Set()
 const units=pools.map((pool,i)=>{
  const key=pick(pool.filter(k=>!used.has(k)));used.add(key)
  const [row,col]=cells[i],lv=limit(level+int(5)-2,1,60)
  const growth=Object.fromEntries(['THE','LUC','THU','TOC'].map(k=>[k,D.rankNames[limit(Math.round(difficulty*4)+(int(4)===0?int(3)-1:0),0,4)]]))
  const baseDelta=Object.fromEntries(Object.keys(D.units[key].baseStats).map(k=>[k,baseline+Math.round((int(13)-6)*spread/6)]))
  const tier=1+Math.floor(difficulty*2.99)
  const talent=pick(['gan_cot','ben_bi','nhiet_huyet','phong_than','quat_cuong'])+tier
  const talent2=pick(['tp85_','tp86_','tp87_','tp88_','tp89_'])+tier
  const stats=[],upgrades={},branches={},catalog=Q.unitCards({key})
  for(const [l,kind] of Object.entries(D.config.proposed.cards.milestones)){
   if(+l>lv)continue
   if(kind==='stat'){
    const [stat,code]=pick([['hp','THE'],['luc','LUC'],['armor','THU'],['attackRate','TOC']])
    const rarity=bestRarity(D.config.approved.statCards,roll())
    stats.push({stat,rarity,value:D.config.proposed.statCards.values[code][rarity]})
    continue
   }
   const slot=kind.split('_')[0].toUpperCase(),branch=branches[slot]
   const card=pick(catalog.filter(c=>c.slot===slot&&!c.retired&&(upgrades[c.id]||0)<c.maxRank&&
    (branch?!c.th&&(!c.fits||c.fits.includes(branch)):c.th)))
   if(!card)continue
   if(card.th)branches[slot]=card.th
   upgrades[card.id]=(upgrades[card.id]||0)+1
  }
  return {source:'cpu'+index+'-'+i,key,row,col,captain:i===captain,heroId:null,extended:false,age:targetAge(lv),xp:Q.xpAt(lv),growth,baseDelta,
   form:0,kills:Math.floor(difficulty*100),years:Math.floor(difficulty*4),talent,talent2,upgrades,extraPicks:0,stats,legacy:null,
   marks:Array.from({length:Math.floor(difficulty*3.5)},()=>int(P.dauAnChon.length)),
   tonics:Array.from({length:Math.floor(difficulty*4.5)},()=>pick(Object.keys(P.thuoc.binhChiSo))),
   tactic:{behavior:'team',guard:-1}}
 })
 return {pid:'cpu-'+index,name,team:{version:2,plan:pick(Q.TACTIC_PLANS),gift:false,
  relics:Object.keys(P.kyVatMon).slice(0,Math.floor(48*difficulty**3)),treasures:{},units}}
}
function targetAge(level){return 18+Math.floor(level/4)}
export function force(units){
 return Math.round(units.reduce((sum,u)=>sum+Math.sqrt(u.max*(1+u.armor/100)*u.attack*u.attackRate)*
  (1+u.skillBonus*.3+.04*Object.values(u.skills).reduce((s,c)=>s+c.rank,0)),0)/units.length)
}

