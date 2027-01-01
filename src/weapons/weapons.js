// Weapon behaviour, recoil, drops, rarity and pickups.
'use strict';

function applyGunRecoil(f,kind,hand){
 const profiles={
  pistol:{body:3.1,chest:1.55,arm:3.8,lift:1.05,angle:.19,frames:11,speed:26,shake:1.7,color:'#fff1a1',sparks:11},
  rifle:{body:1.85,chest:1.05,arm:2.5,lift:.62,angle:.105,frames:9,speed:22,shake:1.25,color:'#fff1a1',sparks:8},
  snake:{body:7.2,chest:4.0,arm:5.6,lift:2.15,angle:.34,frames:20,speed:36,shake:3.6,color:'#8dff9f',sparks:20},
  rpg:{body:10.5,chest:5.0,arm:7.2,lift:2.35,angle:.29,frames:25,speed:40,shake:4.4,color:'#ffad63',sparks:18},
  sniper:{body:13.5,chest:6.8,arm:10.5,lift:3.2,angle:.52,frames:30,speed:38,shake:4.8,color:'#ff526e',sparks:22}
 };
 const profile=profiles[kind];if(!profile)return;
 const dir=f.dir||1,side=dir>0?'R':'L',back=side==='R'?'L':'R',scale=rand(.84,1.2);
 const lateral=rand(-.42,.42);
 impulseNode(root(f),-dir*profile.body*scale,-profile.lift*scale);
 impulseNode(f.nodes.chest,-dir*profile.chest*scale,-profile.lift*.62*scale);
 impulseNode(f.nodes.neck,-dir*profile.chest*.38*scale,-profile.lift*.22*scale);
 impulseNode(f.nodes['shoulder'+side],-dir*profile.arm*.42*scale,-profile.lift*.30*scale);
 impulseNode(f.nodes['elbow'+side],-dir*profile.arm*.78*scale,-profile.lift*.72*scale);
 impulseNode(f.nodes['hand'+side],-dir*profile.arm*1.08*scale,-profile.lift*scale);
 impulseNode(f.nodes['elbow'+back],dir*profile.arm*.12*scale,-profile.lift*.15*scale);
 impulseNode(f.nodes['hand'+back],dir*profile.arm*.16*scale,-profile.lift*.12*scale);
 impulseNode(f.nodes.chest,lateral,0);
 f.weaponRecoilFrames=Math.max(f.weaponRecoilFrames||0,profile.frames);
 f.weaponRecoilSpeed=Math.max(f.weaponRecoilSpeed||0,profile.speed);
 f.weaponRecoilAngle=clamp((f.weaponRecoilAngle||0)-profile.angle*rand(.82,1.18),-.9,.12);
 const sniperMuzzlePoint=kind==='sniper'?sniperMuzzle(f):null;
 const muzzleX=sniperMuzzlePoint?sniperMuzzlePoint.x:hand.x+dir*17,muzzleY=sniperMuzzlePoint?sniperMuzzlePoint.y:hand.y-3;
 spawnBurst(muzzleX,muzzleY,profile.color,profile.sparks);
 spawnActionSparks(muzzleX,muzzleY,kind==='snake'?'#9dffad':kind==='sniper'?'#fff0e8':'#fff8c2',kind==='snake'?12:kind==='sniper'?14:6);
 screenShake=Math.max(screenShake,profile.shake*rand(.82,1.18));
}
function sniperMuzzle(f){
 const hand=f.nodes[f.dir>0?'handR':'handL'];
 return{x:hand.x+f.dir*76,y:hand.y-22};
}
function setSniperAimAtPoint(f,targetX,targetY){
 const muzzle=sniperMuzzle(f),dx=Math.max(1,Math.abs(targetX-muzzle.x));
 f.sniperAimSlope=clamp((targetY-muzzle.y)/dx,-.42,.42);
}
function setSniperAimAtTarget(f,target){
 if(!target||!target.alive){f.sniperAimSlope=0;return}
 const muzzle=sniperMuzzle(f),head=target.nodes.head;
 const headVx=head.x-head.px,headVy=head.y-head.py;
 let travel=clamp(Math.abs(head.x-muzzle.x)/TUNE.sniperBulletSpeed,1,38),predictedX=head.x,predictedY=head.y;
 for(let i=0;i<2;i++){
  predictedX=head.x+headVx*travel;
  predictedY=head.y+headVy*travel*.68;
  travel=clamp(Math.abs(predictedX-muzzle.x)/TUNE.sniperBulletSpeed,1,38);
 }
 let error=0;
 if(f.aiBrain){
  if((f.aiBrain.sniperAimTimer||0)<=0){f.aiBrain.sniperAimError=rand(-6.5,6.5);f.aiBrain.sniperAimTimer=rand(8,15)}
  else f.aiBrain.sniperAimTimer--;
  error=f.aiBrain.sniperAimError||0;
 }
 const dx=Math.max(1,Math.abs(predictedX-muzzle.x));
 f.sniperAimSlope=clamp((predictedY+error-muzzle.y)/dx,-.42,.42);
}
function useWeapon(f,other){
 if(f.weapon==='Lava Sprayer'){
  if((f.weaponAmmo||0)<=0){f.weapon=null;return}
  const hand=f.nodes[f.dir>0?'handR':'handL'];
  bullets.push({x:hand.x+f.dir*15,y:hand.y-4,vx:f.dir*9.5+rand(-.35,.35),vy:rand(-2.1,-.9),gravity:.34,owner:f.id,damage:DAMAGE.lavaDroplet,knockback:1.65,weapon:'Lava Sprayer',lavaSprayer:true,life:28,color:'#ff6b22',size:5.6});
  spawnBurst(hand.x+f.dir*15,hand.y-4,'#ff8b35',4);spawnActionSparks(hand.x+f.dir*14,hand.y-4,'#ffd16a',3);
  applyGunRecoil(f,'pistol',hand);
  f.weaponAmmo=Math.max(0,f.weaponAmmo-1);f.cool.weapon=7;
  if(f.weaponAmmo===0){f.weapon=null;f.weaponAmmo=0}
  sfx('lavaSprayer');return;
 }
 if(f.weapon==='Sniper'){
  if((f.weaponAmmo||0)<=0)return;
  const muzzle=sniperMuzzle(f),slope=f.ai&&other&&other.alive?(f.sniperAimSlope||0):0;
  f.sniperAimSlope=slope;
  bullets.push({x:muzzle.x,y:muzzle.y,vx:f.dir*TUNE.sniperBulletSpeed,vy:slope*TUNE.sniperBulletSpeed,owner:f.id,damage:DAMAGE.sniperBodyHealthFraction,headDamage:DAMAGE.sniperHeadHealthFraction,knockback:8.5,weapon:'Sniper',life:34,color:'#ff365d',size:3.2});
  applyGunRecoil(f,'sniper',f.nodes[f.dir>0?'handR':'handL']);
  f.weaponAmmo=Math.max(0,(f.weaponAmmo||0)-1);f.cool.weapon=TUNE.sniperFireCooldown;
  if(f.weaponAmmo===0){f.weapon=null;f.weaponAmmo=0}
  sfx('sniper');screenShake=Math.max(screenShake,2.7);return;
 }
 if(f.weapon==='RPG'){
  const hand=f.nodes[f.dir>0?'handR':'handL'];
  spawnRocket(f,other,hand.x+f.dir*17,hand.y-4);
  f.cool.weapon=mode==='classic'?100:84;
  // The heavy launcher kicks the full ragdoll backward and visibly jolts the arms.
  applyGunRecoil(f,'rpg',hand);
  spawnBurst(hand.x+f.dir*20,hand.y-4,'#ffad63',9);
  f.weaponAmmo=Math.max(0,(f.weaponAmmo||3)-1);
  if(f.weaponAmmo===0){f.weapon=null;f.weaponAmmo=0;}
  sfx('rpgLaunch');screenShake=Math.max(screenShake,1.5);return;
 }
 if(f.weapon==='Sawed-Off Shotgun'){
  const hand=f.nodes[f.dir>0?'handR':'handL'];
  // Five pellets in a short, widening fan. Each pellet can contribute damage,
  // but the damage and knockback stay moderate when several connect together.
  for(const spread of [-.19,-.095,0,.095,.19]){
   bullets.push({x:hand.x+f.dir*13,y:hand.y-3,vx:f.dir*13,vy:spread*13+rand(-.08,.08),owner:f.id,damage:DAMAGE.sawedOffPellet,knockback:1.7,snakeDamage:4,shotgunPellet:true,life:24,color:'#fff000',size:2.8});
  }
  // Maximum-power recoil: the blast throws the shooter hard backward and up.
  // A longer, very high temporary speed cap preserves the full launch impulse.
  f.shotgunRecoilFrames=26;
  impulseNode(root(f),-f.dir*46,-7.5);
  impulseNode(f.nodes.chest,-f.dir*18,-2.2);
  spawnBurst(hand.x+f.dir*13,hand.y,'#ffd58d',18);
  casings.push({x:hand.x,y:hand.y,vx:-f.dir*rand(2.3,3.1),vy:rand(-2.5,-1.3),angle:rand(0,6),spin:rand(-.24,.24),life:110});
  f.cool.weapon=60;sfx('shotgun');screenShake=Math.max(screenShake,4.2);return;
 }
 if(f.weapon==='Lightsaber'){f.attack.lightsaber=25;f.attackDone.lightsaber=false;f.cool.weapon=40;f.attack.punch=0;f.attack.kick=0;f.attack.katana=0;sfx('lightsaberSwing');return}
 if(f.weapon==='Katana'){f.attack.katana=24;f.attackDone.katana=false;f.cool.weapon=mode==='classic'?46:34;f.attack.punch=0;f.attack.kick=0;sfx('katana');slashes.push({x:f.x+f.dir*25,y:f.y-25,dir:f.dir,life:18,kind:'katana'});return}
 if(f.weapon==='Snake Launcher'){
  const hand=f.nodes[f.dir>0?'handR':'handL'];
  if(snakes.length<=24){const spread=[[-6,-.28],[-2,-.09],[2,.09],[6,.28]];for(const [vertical,curve] of spread)spawnSnake(f,other,hand.x+f.dir*15,hand.y+vertical+rand(-1.5,1.5),curve+rand(-.07,.07))}
  applyGunRecoil(f,'snake',hand);
  f.cool.weapon=mode==='classic'?118:88;sfx('snake');return;
 }
 const rifle=f.weapon==='Assault Rifle',fullAuto=rifle||f.weapon==='Pistol',hand=f.nodes[f.dir>0?'handR':'handL'];
 let shotVy=rand(-.24,.24);
 if(f.ai&&other&&other.alive){
  const travel=clamp(Math.abs(other.nodes.chest.x-hand.x)/(rifle?13:15),5,36);
  const targetVy=other.nodes.chest.y-other.nodes.chest.py;
  const predictedY=other.nodes.chest.y+targetVy*travel*.62+rand(-11,11);
  shotVy=clamp((predictedY-(hand.y-3))/travel,-4.2,4.2)+rand(-.08,.08);
 }
 const recoilDrift=f.ai?0:clamp(f.weaponRecoilAngle||0,-.9,0)*(rifle?3.2:4.8);
 bullets.push({x:hand.x+f.dir*13,y:hand.y-3,vx:f.dir*(rifle?13:15),vy:f.ai?shotVy:rand(-.24,.24)+recoilDrift,owner:f.id,damage:rifle?DAMAGE.assaultRifleBullet:DAMAGE.pistolBullet,knockback:rifle ? .18 : undefined,automaticRifle:rifle,life:rifle?60:55,color:'#fff000',size:rifle?2.4:3.4});
 spawnBurst(hand.x+f.dir*13,hand.y,'#fff000',rifle?10:13);spawnActionSparks(hand.x+f.dir*13,hand.y,'#fff9bd',rifle?6:9);
 applyGunRecoil(f,rifle?'rifle':'pistol',hand);
 const casingSide=-f.dir;casings.push({x:hand.x,y:hand.y,vx:casingSide*rand(1.5,2.7),vy:rand(-2.2,-.8),angle:rand(0,6),spin:rand(-.2,.2),life:100});
 f.cool.weapon=rifle?5:(f.weapon==='Pistol'?8:(mode==='classic'?38:27));sfx(rifle?'rifleShot':'pistolShot');screenShake=Math.max(screenShake,.9);
}
function weaponMapCount(){
 let count=0;for(const q of pickups)if(q.type==='weapon')count++;
 return count;
}
function dropWeapon(f,vx=0,vy=-1.8){
 if(!f.weapon)return;
 if(f.weapon==='Lightsaber')sfx('lightsaberOff');
 // Keep the map-wide cap strict. A held weapon is not a map pickup until dropped.
 if(weaponMapCount()>=TUNE.maxMapWeapons){f.weapon=null;f.weaponAmmo=0;return}
 pickups.push({type:'weapon',weapon:f.weapon,ammo:f.weapon==='Lava Sprayer'||f.weapon==='RPG'||f.weapon==='Sniper'?f.weaponAmmo:0,x:f.x,y:f.y-28,vx:vx+(f.dir*.8),vy,angle:rand(-.3,.3),spin:rand(-.22,.22),life:2100,falling:true,grace:5,ownerLock:f.id,ownerLockTimer:38});
 f.weapon=null;f.weaponAmmo=0;
}

// A weighted 100-drop bag preserves exact percentages. Build the order by
// weighted choice while keeping enough alternatives to avoid identical drops
// next to each other, including across bag refills.
// Unregistered future weapons receive no spawn weight until added to WEAPON_CATALOG.
let weaponSpawnBag=[],lastSpawnWeapon=null;
function refillWeaponSpawnBag(){
 const remaining={};
 for(const [weapon,definition] of Object.entries(WEAPON_CATALOG))remaining[weapon]=definition.weight;
 let total=Object.values(remaining).reduce((sum,count)=>sum+count,0),previous=lastSpawnWeapon;
 const order=[];
 while(total>0){
  const nextTotal=total-1;
  // Only pick a weapon when the remaining counts can still be arranged without
  // adjacent duplicates, including the weapon chosen on this step.
  const leavesAValidRemainder=chosen=>Object.entries(remaining).every(([name,count])=>{
   const left=count-(name===chosen?1:0);
   const limit=name===chosen?Math.floor(nextTotal/2):Math.ceil(nextTotal/2);
   return left<=limit;
  });
  let candidates=Object.entries(remaining).filter(([weapon,count])=>count>0&&weapon!==previous&&leavesAValidRemainder(weapon));
  if(!candidates.length)candidates=Object.entries(remaining).filter(([weapon,count])=>count>0&&leavesAValidRemainder(weapon));
  if(!candidates.length)candidates=Object.entries(remaining).filter(([,count])=>count>0);
  const candidateWeight=candidates.reduce((sum,[,count])=>sum+count,0);
  let roll=Math.random()*candidateWeight,chosen=candidates[0]?.[0]||'Pistol';
  for(const [weapon,count] of candidates){roll-=count;if(roll<0){chosen=weapon;break}}
  order.push(chosen);remaining[chosen]--;total--;previous=chosen;
 }
 weaponSpawnBag=order.reverse();
}
function nextSpawnWeapon(){
 if(!weaponSpawnBag.length)refillWeaponSpawnBag();
 const weapon=weaponSpawnBag.pop()||'Pistol';
 lastSpawnWeapon=weapon;
 return weapon;
}
function spawnWeaponDrop(){
 if(weaponMapCount()>=TUNE.maxMapWeapons)return false;
 const x=activeMap===MAP_CRATEPILLARS?(()=>{const supports=cratePillars.filter(p=>!p.collapsed);const p=supports.length?supports[Math.floor(Math.random()*supports.length)]:cratePillars[Math.floor(Math.random()*cratePillars.length)];return p?p.center+rand(-8,8):WORLD/2})():activeMap===MAP_MIDDLEBALL?rand(Math.max(MIDDLEBALL_GROUND_START+35,cameraX+90),Math.min(MIDDLEBALL_GROUND_END-35,cameraX+W-90)):rand(cameraX+90,Math.min(WORLD-90,cameraX+W-90));
 const weapon=nextSpawnWeapon();
 pickups.push({type:'weapon',weapon,ammo:weapon==='Lava Sprayer'?36:weapon==='RPG'?3:weapon==='Sniper'?5:0,x,y:-22,vx:rand(-.35,.35),vy:0,angle:rand(-.25,.25),spin:rand(-.045,.045),life:1500,falling:true,grace:0,ownerLock:null,ownerLockTimer:0});
 crateTimer=rand(TUNE.weaponSpawnMin,TUNE.weaponSpawnMax);
 return true;
}
function pickupWeapon(f,q,index){
 if(f.pickupCooldown>0)return;
 const picked=q.weapon;
 if(f.weapon)dropWeapon(f,f.dir*.8,-1.4);
 f.weapon=picked;f.pickupCooldown=TUNE.weaponPickupCooldown;f.weaponAmmo=picked==='Lava Sprayer'?(Number.isFinite(q.ammo)&&q.ammo>0?q.ammo:36):picked==='RPG'?(Number.isFinite(q.ammo)?q.ammo:3):picked==='Sniper'?(Number.isFinite(q.ammo)?q.ammo:5):0;
 spawnBurst(q.x,q.y,picked==='Lightsaber'?'#ff334d':'#9ceeff',picked==='Lightsaber'?18:13);
 spawnBurst(q.x,q.y,picked==='Lightsaber'?'#ffe1e5':'#fff0ba',5);
 
 sfx(picked==='Lightsaber'?'lightsaberIgnite':'pickup');pickups.splice(index,1);
}
function pointSegmentDistanceSq(px,py,ax,ay,bx,by){
 const dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy;
 const t=len>0?clamp(((px-ax)*dx+(py-ay)*dy)/len,0,1):0;
 const x=ax+dx*t,y=ay+dy*t,ex=px-x,ey=py-y;
 return ex*ex+ey*ey;
}
function fighterTouchesWeapon(f,q){
 const r=TUNE.weaponPickupRadius;
 const r2=r*r;
 const n=f.nodes;
 // Test joints plus the leg/arm segments. This means stepping across a weapon
 // equips it even when the pelvis is well above the floor-level pickup.
 const joints=['footL','footR','kneeL','kneeR','hipL','hipR','pelvis','handL','handR','elbowL','elbowR'];
 for(const name of joints){
  const j=n[name];
  if((j.x-q.x)*(j.x-q.x)+(j.y-q.y)*(j.y-q.y)<r2)return true;
  // Swept joint position prevents fast dashes from skipping a narrow pickup.
  if(pointSegmentDistanceSq(q.x,q.y,j.px,j.py,j.x,j.y)<(r+4)*(r+4))return true;
 }
 const limbs=[['footL','kneeL'],['kneeL','hipL'],['footR','kneeR'],['kneeR','hipR'],['handL','elbowL'],['elbowL','shoulderL'],['handR','elbowR'],['elbowR','shoulderR']];
 for(const [a,b] of limbs){
  const A=n[a],B=n[b];
  if(pointSegmentDistanceSq(q.x,q.y,A.x,A.y,B.x,B.y)<r2)return true;
 }
 return false;
}
function findPickupLanding(x,oldY,newY,halfHeight){
 const oldBottom=oldY+halfHeight,newBottom=newY+halfHeight;
 let landing=null;
 const floor=groundY(x);
 if(oldBottom<=floor+2&&newBottom>=floor&&newY>=oldY)landing=floor;
 for(const p of platforms){
  if(x<p.x-8||x>p.x+p.w+8)continue;
  if(oldBottom<=p.y+2&&newBottom>=p.y&&newY>=oldY){
   if(landing===null||p.y<landing)landing=p.y;
  }
 }
 if(activeMap===MAP_CRATEPILLARS)for(const solid of cratePillarSolids())if(x>=solid.x-8&&x<=solid.x+solid.w+8&&oldBottom<=solid.y+2&&newBottom>=solid.y&&newY>=oldY){if(landing===null||solid.y<landing)landing=solid.y}
 if(activeMap===MAP_LASER){
  const c=arenaCrate;
  if(x>=c.x-8&&x<=c.x+c.w+8&&oldBottom<=c.y+2&&newBottom>=c.y&&newY>=oldY){
   if(landing===null||c.y<landing)landing=c.y;
  }
 }else{
  for(const box of boxes)if(x>=box.x-8&&x<=box.x+box.w+8&&oldBottom<=box.y+2&&newBottom>=box.y&&newY>=oldY){
   if(landing===null||box.y<landing)landing=box.y;
  }
 }
 return landing;
}
function updatePickups(){
 for(let i=pickups.length-1;i>=0;i--){
  const q=pickups[i];
  if(q.falling){
   const oldY=q.y;q.vy=Math.min(10,q.vy+.24);q.x+=q.vx;q.y+=q.vy;q.angle+=q.spin;q.vx*=.996;q.spin*=.992;
   const landing=findPickupLanding(q.x,oldY,q.y,7);
   if(landing!==null){q.y=landing-7;q.vy*=-.18;q.vx*=.76;q.spin*=-.35;if(Math.abs(q.vy)<.55){q.vy=0;q.falling=false}}
  }else{
   q.x+=q.vx;q.angle+=q.spin;q.vx*=.78;q.spin*=.7;
  }
  if(q.grace>0)q.grace--;
  if(q.ownerLockTimer>0)q.ownerLockTimer--;
  q.life--;
  if(q.grace<=0){
   for(const f of players){
    if(!f.alive||f.pickupCooldown>0)continue;
    if(q.ownerLock===f.id&&q.ownerLockTimer>0)continue;
    if(fighterTouchesWeapon(f,q)){pickupWeapon(f,q,i);break}
   }
  }
  if(q.life<=0)pickups.splice(i,1);
 }
}
