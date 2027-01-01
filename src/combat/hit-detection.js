// Melee hit detection, impact distribution, knockdowns and regeneration.
'use strict';

function pointSegmentDistance(px,py,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy;
 const t=len2>0?clamp(((px-a.x)*dx+(py-a.y)*dy)/len2,0,1):0;
 return Math.hypot(px-(a.x+dx*t),py-(a.y+dy*t));
}
function lightsaberAngle(f){
 if(!f.attack||f.attack.lightsaber<=0)return -.12;
 const progress=1-f.attack.lightsaber/25;return -.78+progress*1.42;
}
function lightsaberBladeSegment(f,previous=false){
 const hand=f.nodes[f.dir>0?'handR':'handL'],hx=previous?hand.px:hand.x,hy=previous?hand.py:hand.y,angle=lightsaberAngle(f),dx=f.dir*Math.cos(angle),dy=Math.sin(angle);
 return{a:{x:hx+dx*7,y:hy+dy*7},b:{x:hx+dx*LIGHTSABER_BLADE_LENGTH,y:hy+dy*LIGHTSABER_BLADE_LENGTH}};
}
function meleeContact(attacker,target,kind){
 const n=attacker.nodes,side=attacker.dir>0?'R':'L',attacks=[];
 const addAttack=(aName,bName,radius)=>{
  const a=n[aName],b=n[bName];
  attacks.push({a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},r:radius});
  attacks.push({a:{x:a.px,y:a.py},b:{x:b.px,y:b.py},r:radius});
  if(bName!==aName)attacks.push({a:{x:b.px,y:b.py},b:{x:b.x,y:b.y},r:radius+1});
 };
 if(kind==='kick'){
  addAttack('hip'+side,'knee'+side,6.0);
  addAttack('knee'+side,'foot'+side,7.0);
 }else{
  addAttack('shoulder'+side,'elbow'+side,5.3);
  addAttack('elbow'+side,'hand'+side,6.2);
  if(kind==='katana'){
   const hand=n['hand'+side],tip={x:hand.x+attacker.dir*43,y:hand.y-8};
   const oldTip={x:hand.px+attacker.dir*43,y:hand.py-8};
   attacks.push({a:{x:hand.x,y:hand.y},b:tip,r:4.8});
   attacks.push({a:{x:hand.px,y:hand.py},b:oldTip,r:4.8});
   attacks.push({a:oldTip,b:tip,r:5.4});
  }else if(kind==='lightsaber'){
   const current=lightsaberBladeSegment(attacker,false),previous=lightsaberBladeSegment(attacker,true);
   attacks.push({a:current.a,b:current.b,r:5.8});attacks.push({a:previous.a,b:previous.b,r:5.8});attacks.push({a:previous.b,b:current.b,r:6.4});
  }
 }
 let best=null;
 for(const attack of attacks)for(const hurt of HURTBOXES){
  const ha=target.nodes[hurt.a],hb=target.nodes[hurt.b];
  const positions=[
   {a:{x:ha.x,y:ha.y},b:{x:hb.x,y:hb.y}},
   {a:{x:ha.px,y:ha.py},b:{x:hb.px,y:hb.py}}
  ];
  for(const hp of positions){
   const hit=closestSegmentPair(attack.a,attack.b,hp.a,hp.b),reach=attack.r+hurt.r;
   if(hit.distance>reach)continue;
   if(!best||hit.distance/reach<best.distance/best.reach){
    best={point:{x:(hit.a.x+hit.b.x)*.5,y:(hit.a.y+hit.b.y)*.5},
     part:hurt.part,nodes:{a:hurt.a,b:hurt.b,t:hit.t},distance:hit.distance,reach};
   }
  }
 }
 return best;
}
function applyLocalizedImpact(target,dir,knockback,hitInfo,heavy){
 const point=hitInfo?.point||{x:target.x,y:target.nodes.chest.y},weights=new Map();
 const add=(name,value)=>{if(name&&value>0)weights.set(name,(weights.get(name)||0)+value)};
 if(hitInfo?.nodes){
  const {a,b,t}=hitInfo.nodes;
  if(a===b)add(a,1);else{add(a,1-t);add(b,t)}
 }else{
  let nearest='chest',nearestDistance=Infinity;
  for(const name of NODE_NAMES){
   const node=target.nodes[name],distance=Math.hypot(node.x-point.x,node.y-point.y);
   if(distance<nearestDistance){nearestDistance=distance;nearest=name}
  }
  add(nearest,1);
 }
 add('chest',.16);add('pelvis',.10);
 let total=0;for(const value of weights.values())total+=value;
 if(total<=0)return;
 const upperHit=clamp((target.nodes.chest.y-point.y)/95,-.25,.55);
 const lift=clamp(.20+upperHit*.22+(heavy?.10:0),.10,.52);
 for(const [name,weight] of weights){
  const share=weight/total;
  impulseNode(target.nodes[name],dir*knockback*.82*share,-knockback*lift*share);
 }
 target.stumbleLean=clamp((target.stumbleLean||0)*.5+dir*knockback*TUNE.stumbleLeanGain,-TUNE.stumbleLeanMax,TUNE.stumbleLeanMax);
 const snap=clamp(knockback*.12,.12,.72);
 impulseNode(target.nodes.neck,dir*snap*.72,-snap*.14);
 impulseNode(target.nodes.head,dir*snap,-snap*.20);
 impulseNode(target.nodes.chest,dir*snap*.38,-snap*.06);
}
function applyMeleePush(target,dir,kind,scale=1){
 if(kind!=='punch'&&kind!=='kick')return;
 // Preserve a readable centre-of-mass shove, while a separate contact response
 // adds rotation instead of translating every node by the same amount.
 const strength=(kind==='kick'?TUNE.kickBodyPush:TUNE.punchBodyPush)*scale;
 const lift=(kind==='kick'?.24:.08)*scale;
 impulseMany(target,NODE_NAMES,dir*strength,-lift);
}
function applyMeleeRotation(target,dir,kind,hitInfo=null,scale=1){
 if(kind!=='punch'&&kind!=='kick')return;
 const pointY=hitInfo?.point?.y??target.nodes.chest.y;
 const height=clamp((target.nodes.pelvis.y-pointY)/66,-1,1);
 const partScale=hitInfo?.part==='head'?1.22:hitInfo?.part==='leg'?.82:1;
 const spin=(kind==='kick'?TUNE.kickImpactSpin:TUNE.punchImpactSpin)*partScale*scale;
 const upper=spin*(.32+Math.max(0,height)*.68);
 const lower=spin*(.18+Math.max(0,-height)*.42);
 // Differential impulses approximate the torque of a strike away from the
 // body's centre: the torso and legs do not all travel as one rigid plank.
 impulseMany(target,['head','neck','chest'],dir*upper,-spin*.10*Math.max(0,height));
 impulseMany(target,['hipL','kneeL','footL','hipR','kneeR','footR'],-dir*lower,spin*.025*Math.max(0,-height));
}
function applyMeleeFollowThrough(attacker,kind){
 const dir=attacker.dir||1,amount=kind==='kick'?TUNE.kickFollowThrough:TUNE.punchFollowThrough;
 attacker.meleeMomentumTimer=TUNE.meleeMomentumCarryFrames;
 impulseNode(root(attacker),dir*amount,kind==='kick'?.04:-.015);
 impulseNode(attacker.nodes.chest,dir*amount*.62,kind==='kick'?.08:-.02);
 if(kind==='kick'){
  const front=dir>0?'R':'L';
  impulseNode(attacker.nodes['hip'+front],dir*amount*.24,.05);
 }
}
function triggerKnockdown(f,dir,force=2){
 if(!f.alive||f.knockdownTimer>0||f.recoverPending||f.getUpTimer>0)return false;
 f.knockdownTimer=TUNE.knockdownFrames;f.recoverPending=true;f.getUpTimer=0;
 f.knockdownCount++;f.impactMeter=0;f.stunTimer=0;f.muscleShock=1;
 f.block=false;f.guardTimer=0;f.parryTimer=0;f.guardCooldown=Math.max(f.guardCooldown,24);
 f.dashTimer=0;f.attack.punch=0;f.attack.kick=0;f.attack.katana=0;f.attack.lightsaber=0;
 f.attackDone.punch=true;f.attackDone.kick=true;f.attackDone.katana=true;f.attackDone.lightsaber=true;
 impulseNode(f.nodes.pelvis,dir*force*.22,-force*.16);
 impulseNode(f.nodes.chest,dir*force*.16,-force*.24);
 spawnBurst(f.x,f.y-24,'#eaf5ff',12);
 screenShake=Math.max(screenShake,3.2);hitStop=Math.max(hitStop,2/60);sfx('hit');
 return true;
}


function tryCratePillarSabotage(attacker,kind){
 if(activeMap!==MAP_CRATEPILLARS||!attacker.ai||attacker.weapon||!attacker.aiBrain)return false;
 const targetId=attacker.aiBrain.pillarRaidTargetId;
 if(targetId==null)return false;
 const pillar=cratePillars.find(p=>p.ownerId===targetId&&!p.collapsed);
 if(!pillar)return false;
 const dx=Math.abs(attacker.x-pillar.center);
 if(dx>115)return false;
 const reachable=pillar.blocks.filter(item=>!item.broken)
  .sort((a,b)=>Math.abs((a.y+a.h*.5)-(attacker.y+30))-Math.abs((b.y+b.h*.5)-(attacker.y+30)));
 const block=reachable[0];
 if(!block||Math.abs((block.y+block.h*.5)-(attacker.y+30))>112)return false;
 const direction=Math.sign(attacker.x-(block.x+block.w*.5))||attacker.dir||1;
 const kick=kind==='kick';
 damageCrateBlock(pillar,block,kick?21:13,direction,kick?14:9,
  block.x+block.w*.5,block.y+block.h*.5);
 block.vx=clamp(block.vx+direction*(kick?4.2:2.7),-8.5,8.5);
 block.vy=clamp(block.vy-(kick?1.6:.65),-8,8);
 spawnActionSparks(block.x+block.w*.5,block.y+block.h*.5,kick?'#fff0a8':'#d9f3ff',kick?12:7);
 return true;
}
function tryMelee(attacker,target,kind){
 const candidates=mode==='classic'
  ?players.filter(candidate=>candidate.alive&&candidate.id!==attacker.id)
  :(target&&target.alive?[target]:[]);
 let connected=false;
 for(const victim of candidates){
  const contact=meleeContact(attacker,victim,kind);
  if(!contact)continue;
  const isKatana=kind==='katana',isLightsaber=kind==='lightsaber',isKick=kind==='kick',isPunch=kind==='punch',heavy=isKick||isKatana||isLightsaber;
  const damage=isLightsaber?DAMAGE.lightsaber:isKatana?DAMAGE.katana:isKick?DAMAGE.kick:DAMAGE.punch;
  const scale=isLightsaber?2.7:isKatana?TUNE.heavyKnockback:isKick?TUNE.heavyKnockback:TUNE.knockback;
  const facingBlock=victim.block&&victim.dir===-attacker.dir,wasParried=facingBlock&&victim.parryTimer>0;
  applyHit(victim,attacker,damage,scale,heavy,kind,contact);
  if(isLightsaber&&!facingBlock&&!wasParried&&victim.alive&&victim.lightsaberStunCooldown<=0){
   // Stun timers use fixed 60 Hz simulation frames: 90 = 1.5 seconds,
   // while this target's 600-frame lockout prevents repeated stun chaining.
   victim.lightsaberStunCooldown=600;
   victim.stunTimer=Math.max(victim.stunTimer,90);
   victim.block=false;victim.guardTimer=0;victim.parryTimer=0;victim.dashTimer=0;victim.jumpBuffer=0;
   victim.attack.punch=0;victim.attack.kick=0;victim.attack.katana=0;victim.attack.lightsaber=0;
   victim.muscleShock=Math.max(victim.muscleShock,.94);
   spawnBurst(victim.x,victim.y-44,'#ff4765',12);
   spawnActionSparks(victim.x,victim.y-48,'#ffdce2',10);
  }
  if(isLightsaber&&!facingBlock&&victim.alive)applyLightsaberBurn(victim,attacker);
  if(isPunch||isKick){
   const guardBreak=facingBlock&&heavy&&damage>=13&&kind!=='lightsaber';
   if(!wasParried){
    if(facingBlock&&!guardBreak){
     impulseNode(root(attacker),-attacker.dir*.34,-.035);
     impulseNode(attacker.nodes.chest,-attacker.dir*.16,-.02);
    }else if(!attacker.attackFollowThroughUsed){
     applyMeleeFollowThrough(attacker,kind);
     attacker.attackFollowThroughUsed=true;
    }
   }
  }else{
   impulseNode(root(attacker),-attacker.dir*(isLightsaber?.34:.24),0);
   impulseNode(attacker.nodes.chest,-attacker.dir*((isKatana||isLightsaber)?.52:.25),-.10);
  }
  if(isLightsaber&&!wasParried){spawnSaberSparks(contact.point.x,contact.point.y,facingBlock?8:17);slashes.push({x:contact.point.x,y:contact.point.y,dir:attacker.dir,life:11,kind:'lightsaber-impact'})}
  else{
   const color=isKick?'#fff0ad':isPunch?'#bdeeff':isKatana?'#e7f4ff':'#ffd7bd';
   spawnBurst(contact.point.x,contact.point.y,color,isKick?12:isPunch?7:isKatana?14:9);
   spawnActionSparks(contact.point.x,contact.point.y,color,isKick?11:isPunch?6:6);
   if(isPunch||isKick)slashes.push({x:contact.point.x,y:contact.point.y,dir:attacker.dir,life:9,maxLife:9,kind:isKick?'kick-impact':'punch-impact'});
  }
  if(isPunch||isKick)slashes.push({x:contact.point.x,y:contact.point.y,dir:attacker.dir,life:8,maxLife:8,kind:isKick?'kick':'punch'});
  if(isKatana)slashes.push({x:contact.point.x,y:contact.point.y,dir:attacker.dir,life:15,kind:'katana'});
  connected=true;
 }
 if(hitEnemySnakeWithMelee(attacker,kind))connected=true;
 return connected;
}
function regenerationCeiling(f){return Math.max(0,(f.maxHealth||MAX_HEALTH)-REGEN_HEALTH_GAP)}
function registerPlayerCombatDamage(source,target){
 if(!source||!target||source===target||source.id===target.id)return;
 // Both sides must disengage: landing a hit also delays the attacker's recovery.
 target.regenDelay=REGEN_DELAY_SECONDS;
 source.regenDelay=REGEN_DELAY_SECONDS;
}
function updateCombatRegeneration(dt){
 if(mode==='menu'||mode==='finished'||roundEnding)return;
 for(const f of players){
  if(!f.alive)continue;
  if(f.regenDelay>0){f.regenDelay=Math.max(0,f.regenDelay-dt);continue;}
  const ceiling=regenerationCeiling(f),budgetLeft=REGEN_BUDGET-f.regenRecovered;
  if(f.health>=ceiling||budgetLeft<=.001)continue;
  const restored=Math.min(REGEN_RATE*dt,budgetLeft,ceiling-f.health);
  if(restored<=0)continue;
  f.health=Math.min(ceiling,f.health+restored);
  f.regenRecovered=Math.min(REGEN_BUDGET,f.regenRecovered+restored);
 }
}

