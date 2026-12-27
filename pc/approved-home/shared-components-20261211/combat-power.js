/* Read-only display estimate. Does not mutate fighters, RNG, saves or combat. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GSCombatPower=api})(globalThis,()=>{'use strict';
function create(config,bases){
 const finite=(v,label)=>{if(!Number.isFinite(v)||v<0)throw Error('Invalid power input: '+label);return v};
 function fighter(f){if(!bases[f.key])throw Error('Unknown power unit: '+f.key);if(f.injury)return{id:f.id,value:0,available:false};const b=bases[f.key],s=f.stats,K=config.armorConstant;
  for(const key of ['hp','attack','armor','attackRate','rageRate'])finite(s[key],key);
  const endurance=s.hp/b.hp*(K+s.armor)/(K+b.armor),output=s.attack/b.attack*s.attackRate/b.attackRate,skill=(1+finite(s.skillBonus||0,'skillBonus'))*(s.rageRate/b.rageRate)*(1+config.skillRankStep*finite(f.upgradeRanks||0,'upgradeRanks'));
  const raw=config.basePoints*Math.pow(endurance,config.weights.endurance)*Math.pow(output,config.weights.output)*Math.pow(skill,config.weights.skill);
  return{id:f.id,value:Math.max(0,Math.round(raw)),available:true,raw,factors:{endurance,output,skill}};
 }
 function team(fighters){const ids=new Set();for(const f of fighters){if(!f.id||ids.has(f.id))throw Error('Duplicate/missing power fighter ID');ids.add(f.id)}const members=fighters.map(fighter);return{value:members.reduce((sum,f)=>sum+f.value,0),members,count:members.filter(f=>f.available).length}}
 function compare(own,enemy){finite(own,'own');finite(enemy,'enemy');return{own,enemy,share:own+enemy?own/(own+enemy):.5}}
 return{fighter,team,compare,version:config.version};
}
return{create};
});
