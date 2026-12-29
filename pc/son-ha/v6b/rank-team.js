'use strict'
// Only battle inputs. Never include currency, account identifiers, or the rest of the save.
globalThis.GSRankTeam=function(s){
 const Q=globalThis.BQGame60,own=Q.lineup(s),cells=Q.lineCells(s,own)
 const index=id=>own.findIndex(f=>f.id===id)
 const marks=globalThis.GSVanDuData.P.dauAnChon
 return {version:2,plan:s.tactics?.plan||'balanced',gift:!!s.receipts['tieu-an:gift'],
  relics:s.vd.relics,treasures:Object.fromEntries(Object.entries(s.vd.treasures).map(([k,id])=>[k,index(id)])),
  units:own.map((f,i)=>{
   const legacy=f.inherited,t=s.tactics?.personal?.[f.id]
   return {source:String(f.id),extended:!!f.retireBonus,key:f.key,row:cells[i][0],col:cells[i][1],captain:!!f.captain,heroId:f.heroId||null,
    xp:Math.min(f.xp,Q.xpAt(60)),age:f.age,growth:f.growth,baseDelta:f.baseDelta,form:f.form??0,
    kills:Math.min(f.careerKills??0,100),years:f.service?.completed??0,talent:f.talent,talent2:Q.secondTalent(f),
    upgrades:f.upgrades,extraPicks:f.extraPicks??0,
    stats:f.statCards.map(c=>({stat:c.stat,rarity:c.rarity,value:c.value})),
    legacy:legacy?{t:legacy.t,k:legacy.k,quality:legacy.lineage?.quality,rank:legacy.lineage?.rank}:null,
    marks:(f.marks||[]).map(m=>marks.findIndex(x=>Object.keys(x).length===Object.keys(m.fx).length&&Object.entries(x).every(([k,v])=>m.fx[k]===v))),
    tonics:f.tonics||[],tactic:t&&Q.behaviorOpen(f,t.behavior)?{behavior:t.behavior,attack:t.behavior==='custom'?t.attack:undefined,move:t.behavior==='custom'?t.move:undefined,guard:index(t.guardId)}:{behavior:'team',guard:-1}}
  })}
}

