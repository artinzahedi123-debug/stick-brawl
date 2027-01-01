// Damage, blocking, parrying, death and victory handling.
'use strict';

function applyHit(target,source,damage,knockback,heavy,kind,hitInfo=null){
 if(!target.alive)return;
 const lightRifleBullet=kind==='bullet'&&hitInfo?.automaticRifle===true;
 if(target.aiBrain&&source&&source.alive){
  target.aiBrain.retaliateId=source.id;
  target.aiBrain.retaliateTimer=rand(95,165);
  if(target.aiBrain.personality==='chaotic'){target.aiBrain.mood='rush';target.aiBrain.moodTimer=rand(35,70)}
 }
 const facingBlock=target.block&&target.dir===-source.dir;
 if(facingBlock&&target.parryTimer>0){
  target.parryTimer=0;target.parryDamageBonusFrames=DAMAGE.parryBonusFrames;target.flash=0;source.stunTimer=Math.max(source.stunTimer,DAMAGE.parryStunFrames);source.muscleShock=Math.max(source.muscleShock,.48);
  impulseMany(source,['pelvis','chest','neck','head'],-source.dir*2.6,-.35);
  source.attack.punch=0;source.attack.kick=0;source.attack.katana=0;source.attack.lightsaber=0;
  source.cool.punch=Math.max(source.cool.punch,18);source.cool.kick=Math.max(source.cool.kick,22);source.cool.weapon=Math.max(source.cool.weapon,10);
  spawnBurst((target.x+source.x)*.5,(target.y+source.y)*.5,'#9ef6ff',16);sfx('parry');
  screenShake=Math.max(screenShake,2.4);hitStop=Math.max(hitStop,3/60);
  return 'parry';
 }
 const guardBreak=facingBlock&&(kind==='katana'||hitInfo?.shotgunPellet===true);
 const boostedDamage=source.parryDamageBonusFrames>0?damage*(1+DAMAGE.parryBonus):damage;
 const rawAmount=facingBlock?(guardBreak?boostedDamage*DAMAGE.guardBreakPassThrough:Math.max(1,boostedDamage*DAMAGE.guardPassThrough)):boostedDamage;
 const amount=rawAmount;
 if(source.parryDamageBonusFrames>0)source.parryDamageBonusFrames=0;
 target.health=Math.max(0,target.health-amount);target.flash=7;
  if(amount>0)registerPlayerCombatDamage(source,target);
 const dir=Math.sign(target.x-source.x)||source.dir;
 if(facingBlock){
  const guardImpulse=lightRifleBullet?knockback*.08:guardBreak?knockback*.34:knockback*.13;
  applyLocalizedImpact(target,dir,guardImpulse,hitInfo,guardBreak);
  applyMeleePush(target,dir,kind,guardBreak?.42:.16);
  applyMeleeRotation(target,dir,kind,hitInfo,guardBreak?.42:.14);
  target.muscleShock=Math.max(target.muscleShock,lightRifleBullet?.08:guardBreak?.52:.28);
  if(!lightRifleBullet)target.stunTimer=Math.max(target.stunTimer,guardBreak?8:3);
  if(guardBreak){
   target.block=false;target.guardTimer=0;target.parryTimer=0;
   if(target.aiBrain){target.aiBrain.blockTimer=0;target.aiBrain.guardCooldown=78}
   spawnBurst(target.x-source.dir*14,target.y-26,'#fff0ad',14);
  }else if(!lightRifleBullet)spawnBurst(target.x-source.dir*14,target.y-26,'#ffe7a1',9);
  if(!lightRifleBullet)sfx('block');
  screenShake=Math.max(screenShake,lightRifleBullet?.12:guardBreak?4.0:1.8);
  // A blocked jab should not freeze the whole simulation; keep a tiny impact pause for kicks.
  const blockFreezeFrames=guardBreak?3:kind==='punch'?0:kind==='kick'?1:2;
  if(!lightRifleBullet&&blockFreezeFrames>0)hitStop=Math.max(hitStop,blockFreezeFrames/60);
  if(target.health<=0)killFighter(target,true,dir);
  return;
 }
 applyLocalizedImpact(target,dir,lightRifleBullet?Math.min(knockback,.18):knockback,hitInfo,heavy);
 applyMeleePush(target,dir,kind);
 applyMeleeRotation(target,dir,kind,hitInfo);
 target.muscleShock=Math.max(target.muscleShock,lightRifleBullet?.16:heavy?.78:.58);
 if(!lightRifleBullet){
  target.stunTimer=Math.max(target.stunTimer,heavy?10:5);
  const partMultiplier=hitInfo?.part==='head'?1.25:1;
  const impactGain=(damage*.072+knockback*.32+(heavy?.35:0))*partMultiplier;
  target.impactMeter=Math.min(6,target.impactMeter+impactGain);
  if(hitInfo?.lavaSprayer&&target.weapon){target.lavaDisarmHits=(target.lavaDisarmHits||0)+1;if(target.lavaDisarmHits>=4){dropWeapon(target,dir*2.3,-2.3);target.lavaDisarmHits=0}}else if(target.weapon&&(heavy||damage>=13)&&Math.random()<(heavy?.62:.22))dropWeapon(target,dir*(heavy?2.5:1.2),-2.0);
 }
 spawnBurst(target.x-dir*5,target.y-25,lightRifleBullet?'#ffe7a8':'#b94b62',lightRifleBullet?2:7);
 if(!lightRifleBullet)spawnBurst(target.x,target.y-22,'#fff0da',4);
 if(!lightRifleBullet)sfx(kind==='sniper'?'sniperHit':kind==='lightsaber'?'lightsaberHit':kind==='kick'||kind==='katana'?'hit':'punch');
 screenShake=Math.max(screenShake,lightRifleBullet?.16:kind==='punch'?2.45:kind==='kick'?4.35:heavy?5:3.1);
 // Repeated fist hits were adding 3-4 frames of full-world freeze per contact.
 // Keep punch motion continuous, give kicks one impact frame, and preserve heavier weapon hit-stop.
 const impactFreezeFrames=kind==='punch'?1:kind==='kick'?2:heavy?TUNE.hitStopFrames+1:TUNE.hitStopFrames;
 if(!lightRifleBullet&&impactFreezeFrames>0)hitStop=Math.max(hitStop,impactFreezeFrames/60);
 if(!lightRifleBullet&&target.impactMeter>=TUNE.knockdownImpactThreshold)triggerKnockdown(target,dir,clamp(knockback,1.4,3.5));
 if(target.health<=0)killFighter(target,true,dir);
}
function showBigAnnouncement(message,type='death',duration=1.55){
 callout=message;calloutType=type;calloutTimer=duration;calloutAge=0;
}
function announceDeath(cause='combat'){
 const lines={combat:['CRUSHED!','OBLITERATED!','WIPED OUT!','DESTROYED!','SMASHED!'],void:['FELL INTO THE VOID!','SENT INTO THE VOID!'],spiked:['SPIKED!','SKEWERED!'],crushed:['CRUSHED!','FLATTENED!'],blast:['OBLITERATED!','BLOWN AWAY!'],snake:['BITTEN!','POISONED!'],poison:['POISONED!','TAKEN DOWN!'],burn:['BURNED!','MELTED!'],laser:['LASERED!','SLICED!'],madball:['FLATTENED!','CRUSHED!']};
 const choices=lines[cause]||lines.combat;
 showBigAnnouncement(choices[Math.floor(Math.random()*choices.length)],'death',1.55);
}
function announceVictory(){
 const lines=['VICTORY!','WINNER CHICKEN DINNER!'];
 showBigAnnouncement(lines[Math.floor(Math.random()*lines.length)],'victory',1.8);
}
function killFighter(f,launch=true,dir=1,cause='combat'){
 if(!f.alive)return;f.alive=false;announceDeath(cause);f.muscleShock=1;f.block=false;f.knockdownTimer=0;f.recoverPending=false;f.getUpTimer=0;f.stunTimer=0;
 if(f.weapon)dropWeapon(f,dir*2.8,-3.4);
 if(launch){for(const name of NODE_NAMES){const j=f.nodes[name],side=name.includes('L')?-1:name.includes('R')?1:0;impulseNode(j,dir*rand(1.8,3.8)+side*.45,rand(-4.8,-1.2))}}
 slowTimer=.62;screenShake=Math.max(screenShake,7);hitStop=Math.max(hitStop,4/60);spawnBurst(f.x,f.y-20,'#eaf5ff',22);
}
function spawnRocket(owner,target,x,y){
 const speed=TUNE.rpgSpeed;
 let vx=owner.dir*speed,vy=0;
 if(owner.ai&&target&&target.alive){
  const travel=clamp(Math.abs(target.nodes.chest.x-x)/speed,6,48);
  const targetVy=target.nodes.chest.y-target.nodes.chest.py;
  const predictedY=target.nodes.chest.y-2+targetVy*travel*.62;
  vy=clamp((predictedY-y-.5*TUNE.rpgGravity*travel*travel)/travel,-4.7,4.7)+rand(-.12,.12);
 }
 rockets.push({x,y,vx,vy,owner:owner.id,life:76,age:0,trail:[]});
}

// ================================================================
// Weapons are independent tumbling objects when dropped; falling drops can be caught in mid-air.
// ================================================================
