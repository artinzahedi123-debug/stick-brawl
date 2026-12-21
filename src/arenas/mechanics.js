// Arena geometry, hazards, map selection and ground queries.
'use strict';

function resetSpikeyArena(){
 spikeyPlatforms=[0,1,2,3].map(index=>({index,x:70+index*560,y:-40,prevX:70+index*560,prevY:-40,homeY:-40,w:510,h:46,spikeDepth:46}));
 spikeyArena={activePair:0,activeIndex:0,phase:'interval',timer:0,dropDuration:.52,holdDuration:5,riseDuration:1.55,intervalDuration:rand(1.4,5.2)};
}
function resetMiddleBall(){
 // A single fixed-pivot pendulum is more stable than a chain of free Verlet
 // points: the chain length cannot stretch, sag into the grass or lose its hinge.
 middleBall={activated:false,angle:0,previousAngle:0,angularVelocity:0,rotation:0,contactKickThisFrame:0};
}
function middleBallGroundY(x){
 if(x<MIDDLEBALL_GROUND_START||x>MIDDLEBALL_GROUND_END)return Infinity;
 const mound=11*Math.exp(-Math.pow((x-850)/74,2));
 return MIDDLEBALL_FLOOR-mound+Math.sin(x*.019)*.9+Math.sin(x*.041)*.45;
}
function middleBallPose(previous=false){
 const angle=previous?middleBall.previousAngle:middleBall.angle;
 const x=MIDDLEBALL_ANCHOR_X+Math.sin(angle)*MIDDLEBALL_PENDULUM_LENGTH;
 const y=MIDDLEBALL_ANCHOR_Y+Math.cos(angle)*MIDDLEBALL_PENDULUM_LENGTH;
 if(previous)return{x,y};
 const old=middleBallPose(true);
 return{x,y,vx:x-old.x,vy:y-old.y};
}
function applyMiddleBallBodyImpulse(ball,nx,ny,impactSpeed){
 if(impactSpeed<=.08)return;
 // A run gives the ball a light nudge; a dash or full-speed body-check
 // produces a larger shove. The impulse is applied at the point of contact,
 // so the lever arm naturally determines which direction the ball swings.
 const impulse=clamp(impactSpeed*.18,.04,2.8);
 const contactX=ball.x+nx*MIDDLEBALL_OUTER,contactY=ball.y+ny*MIDDLEBALL_OUTER;
 const leverX=contactX-MIDDLEBALL_ANCHOR_X,leverY=contactY-MIDDLEBALL_ANCHOR_Y;
 const forceX=-nx*impulse,forceY=-ny*impulse;
 const torque=leverX*forceY-leverY*forceX;
 const requestedKick=torque/(MIDDLEBALL_PENDULUM_LENGTH*MIDDLEBALL_PENDULUM_LENGTH)*8.5;
 // Several ragdoll joints can touch the ball on the same frame. Accumulate
 // their impacts, but cap the total so one contact cannot create an absurd jump.
 const previous=middleBall.contactKickThisFrame||0;
 const limited=clamp(previous+requestedKick,-.045,.045);
 const acceptedKick=limited-previous;
 if(Math.abs(acceptedKick)<.00001)return;
 middleBall.contactKickThisFrame=limited;
 middleBall.activated=true;
 middleBall.angularVelocity=clamp(middleBall.angularVelocity+acceptedKick,-.19,.19);
}
function resolveMiddleBallJoint(j,f=null){
 if(activeMap!==MAP_MIDDLEBALL)return false;
 const oldBall=middleBallPose(true),ball=middleBallPose();
 // Sweep each Verlet joint through the ball's previous-to-current position.
 // This catches a dash that crosses the entire hazard between physics frames.
 const x1=j.px-oldBall.x,y1=j.py-oldBall.y;
 const x2=j.x-ball.x,y2=j.y-ball.y,dx=x2-x1,dy=y2-y1;
 const len2=dx*dx+dy*dy;
 const t=len2>1e-8?clamp(-(x1*dx+y1*dy)/len2,0,1):0;
 const cx=x1+dx*t,cy=y1+dy*t,d=Math.hypot(cx,cy);
 const radius=MIDDLEBALL_OUTER+j.r;
 if(d>=radius)return false;
 let nx,ny;
 if(d>.001){nx=cx/d;ny=cy/d}
 else{
  const previousDistance=Math.hypot(x1,y1);
  if(previousDistance>.001){nx=x1/previousDistance;ny=y1/previousDistance}
  else{
   const speed=Math.hypot(dx,dy)||1;nx=-dx/speed;ny=-dy/speed;
  }
 }
 const relativeVx=(j.x-j.px)-(ball.x-oldBall.x);
 const relativeVy=(j.y-j.py)-(ball.y-oldBall.y);
 const normalSpeed=relativeVx*nx+relativeVy*ny;
 // Only an incoming, living fighter transfers momentum to the ball.
 if(f&&f.alive&&normalSpeed<-.08)applyMiddleBallBodyImpulse(ball,nx,ny,-normalSpeed);
 // A little restitution gives the ragdoll a physical rebound, while the
 // small overlap epsilon lets the damage/contact detector see sustained touch.
 const surfaceDistance=radius+.2;
 j.x=ball.x+nx*surfaceDistance;
 j.y=ball.y+ny*surfaceDistance;
 const bounce=normalSpeed<0?normalSpeed*1.18:0;
 const finalRelativeVx=relativeVx-bounce*nx;
 const finalRelativeVy=relativeVy-bounce*ny;
 j.px=j.x-(finalRelativeVx+(ball.x-oldBall.x));
 j.py=j.y-(finalRelativeVy+(ball.y-oldBall.y));
 return true;
}
function updateMiddleBall(dt){
 // Reset the small per-frame impact budget before fighters are integrated.
 middleBall.contactKickThisFrame=0;
 // The ball is still until hit, then behaves as a fixed-length pendulum.
 // Semi-implicit integration keeps the return arc stable and prevents sag.
 if(activeMap!==MAP_MIDDLEBALL||!middleBall.activated)return;
 const frameScale=dt*60;
 middleBall.previousAngle=middleBall.angle;
 const angularAcceleration=-(TUNE.gravity/MIDDLEBALL_PENDULUM_LENGTH)*Math.sin(middleBall.angle);
 middleBall.angularVelocity=(middleBall.angularVelocity+angularAcceleration*frameScale)*Math.pow(.9992,frameScale);
 const nextAngle=middleBall.angle+middleBall.angularVelocity*frameScale;
 const clampedAngle=clamp(nextAngle,-1.48,1.48);
 if(clampedAngle!==nextAngle)middleBall.angularVelocity*=-.72;
 middleBall.angle=clampedAngle;
 middleBall.rotation+=middleBall.angularVelocity*1.15*frameScale;
}
function strikeMiddleBall(bullet,hitX,hitY){
 middleBall.activated=true;
 const pose=middleBallPose();
 const speed=Math.hypot(bullet.vx,bullet.vy)||1;
 const dirX=bullet.vx/speed,dirY=bullet.vy/speed;
 // Transfer the bullet's impulse as torque about the fixed ceiling hinge.
 // A hit farther from the pivot has a longer lever arm and swings harder.
 const gunScale=bullet.automaticRifle?2.0:bullet.damage>=10?2.7:bullet.knockback!==undefined?2.35:2.0;
 const impulse=clamp((.9+speed*.09+(bullet.damage||4)*.055+(bullet.size||2)*.08)*gunScale,2.2,10.5);
 const leverX=hitX-MIDDLEBALL_ANCHOR_X,leverY=hitY-MIDDLEBALL_ANCHOR_Y;
 const torque=leverX*dirY-leverY*dirX;
 middleBall.angularVelocity+=torque*impulse/(MIDDLEBALL_PENDULUM_LENGTH*MIDDLEBALL_PENDULUM_LENGTH)*3.2;
 middleBall.angularVelocity=clamp(middleBall.angularVelocity,-.19,.19);
 spawnActionSparks(hitX,hitY,'#ff405d',10);
 spawnBurst(hitX,hitY,'#ffb0bc',7);
 screenShake=Math.max(screenShake,1.2+impulse*.42);
}
function middleBallFighterContact(f){
 const ball=middleBallPose();
 let best=null;
 for(const name of NODE_NAMES){
  const node=f.nodes[name],dx=node.x-ball.x,dy=node.y-ball.y,d=Math.hypot(dx,dy)||.001;
  const overlap=MIDDLEBALL_OUTER+node.r-d;
  if(overlap>-1.5&&(!best||overlap>best.overlap))best={overlap,nx:dx/d,ny:dy/d,node};
 }
 for(const [aName,bName] of BONDS){
  const a=f.nodes[aName],b=f.nodes[bName],dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
  const t=len>1e-8?clamp(((ball.x-a.x)*dx+(ball.y-a.y)*dy)/len,0,1):0;
  const px=a.x+dx*t,py=a.y+dy*t,ox=px-ball.x,oy=py-ball.y,d=Math.hypot(ox,oy)||.001;
  const overlap=MIDDLEBALL_OUTER+4-d;
  if(overlap>-1.5&&(!best||overlap>best.overlap))best={overlap,nx:ox/d,ny:oy/d,a,b,t};
 }
 return best?{...best,ball}:null;
}
function resolveMiddleBallHits(){
 if(activeMap!==MAP_MIDDLEBALL)return;
 const pose=middleBallPose(),speed=Math.hypot(pose.vx,pose.vy);
 // Kinetic knockback rises with velocity squared rather than a fixed shove.
 const impulse=clamp(speed*speed*.055+speed*.18,0,7.5);
 for(const f of players){
  if(!f.alive)continue;
  const hit=middleBallFighterContact(f);if(!hit)continue;
  const correction=Math.max(0,Math.min(hit.overlap+1,22));
  const move=(node,share)=>{
   node.x+=hit.nx*correction*share;node.y+=hit.ny*correction*share;
   node.px+=hit.nx*correction*share;node.py+=hit.ny*correction*share;
   if(impulse>0)impulseNode(node,hit.nx*impulse*share,hit.ny*impulse*share);
  };
  if(hit.node)move(hit.node,1);else{move(hit.a,1-hit.t);move(hit.b,hit.t)}
  if(impulse>.08){
   impulseNode(f.nodes.pelvis,hit.nx*impulse*.30,hit.ny*impulse*.30);
   impulseNode(f.nodes.chest,hit.nx*impulse*.18,hit.ny*impulse*.18);
   f.muscleShock=Math.max(f.muscleShock,clamp(impulse*.12,.12,.78));
   f.stunTimer=Math.max(f.stunTimer,Math.min(9,Math.ceil(impulse*.8)));
   screenShake=Math.max(screenShake,Math.min(5,1+impulse*.42));
  }
  // 50% of maximum health each second: sustained two-second contact is lethal.
  f.health=Math.max(0,f.health-f.maxHealth*.5*STEP);
  f.flash=Math.max(f.flash,2);
  if(f.health<=0)killFighter(f,true,Math.sign(hit.nx)||1,'crushed');
 }
}
function spikeyActivePair(){return spikeyPlatforms.slice(spikeyArena.activePair*2,spikeyArena.activePair*2+2)}
function updateSpikeyArena(dt){
 if(activeMap!==MAP_SPIKEY||spikeyPlatforms.length!==4)return;
 for(const p of spikeyPlatforms){p.prevX=p.x;p.prevY=p.y;}
 const state=spikeyArena,pair=spikeyActivePair();state.timer+=dt;
 const downY=ARENA_FLOOR-pair[0].h-pair[0].spikeDepth;
 const movePair=(from,to,t)=>{for(const p of pair)p.y=from+(to-from)*t};
 if(state.phase==='interval'){
  // The next drop is scheduled privately; there is no warning or countdown.
  if(state.timer>=state.intervalDuration){state.phase='drop';state.timer=0}
 }else if(state.phase==='drop'){
  const t=clamp(state.timer/state.dropDuration,0,1),ease=t*t;movePair(pair[0].homeY,downY,ease);
  if(t>=1){state.phase='hold';state.timer=0;movePair(downY,downY,0);screenShake=Math.max(screenShake,3.2);sfx('land')}
 }else if(state.phase==='hold'){
  movePair(downY,downY,0);
  if(state.timer>=state.holdDuration){state.phase='rise';state.timer=0}
 }else if(state.phase==='rise'){
  const t=clamp(state.timer/state.riseDuration,0,1),ease=t*t*(3-2*t);movePair(downY,pair[0].homeY,ease);
  if(t>=1){
   movePair(pair[0].homeY,pair[0].homeY,0);
   state.activePair=1-state.activePair;state.activeIndex=state.activePair*2;
   state.phase='interval';state.timer=0;state.intervalDuration=rand(1.2,5.0);
  }
 }
}
function triangleContainsPoint(px,py,ax,ay,bx,by,cx,cy){
 const cross=(x1,y1,x2,y2,x3,y3)=>(x1-x3)*(y2-y3)-(x2-x3)*(y1-y3);
 const d1=cross(px,py,ax,ay,bx,by),d2=cross(px,py,bx,by,cx,cy),d3=cross(px,py,cx,cy,ax,ay);
 return !((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0));
}
function spikeTriangleTouchesFighter(f,ax,ay,bx,by,cx,cy){
 const edges=[[ax,ay,bx,by],[bx,by,cx,cy],[cx,cy,ax,ay]];
 for(const name of NODE_NAMES){
  const n=f.nodes[name];
  if(triangleContainsPoint(n.x,n.y,ax,ay,bx,by,cx,cy))return true;
  for(const e of edges)if(pointSegmentDistanceSq(n.x,n.y,e[0],e[1],e[2],e[3])<=n.r*n.r)return true;
 }
 for(const [a,b] of BONDS){
  const p=f.nodes[a],q=f.nodes[b];
  for(const e of edges)if(closestSegmentPair(p,q,{x:e[0],y:e[1]},{x:e[2],y:e[3]}).distance<=3.8)return true;
 }
 return false;
}
function resolveSpikeyCrushes(){
 if(activeMap!==MAP_SPIKEY||spikeyPlatforms.length!==4)return;
 const roofY=-108,roofTip=-80,roofStart=72,roofEnd=WORLD-72;
 for(const f of players){
  if(!f.alive)continue;
  let hit=false,hitX=f.x,hitY=roofTip;
  for(let x=roofStart+14;x<roofEnd-8&&!hit;x+=35){
   if(spikeTriangleTouchesFighter(f,x,roofY,x+12,roofTip,x+25,roofY)){hit=true;hitX=x+12.5}
  }
  for(const p of spikeyPlatforms){
   if(hit)break;
   const teeth=Math.floor(p.w/31),step=p.w/teeth;
   const travel=Math.abs(p.y-p.prevY),samples=Math.max(1,Math.ceil(travel/5));
   for(let sample=0;sample<=samples&&!hit;sample++){
    const py=p.prevY+(p.y-p.prevY)*(sample/samples),baseY=py+p.h-1,tipY=py+p.h+p.spikeDepth;
    for(let tooth=0;tooth<teeth;tooth++){
     const x=p.x+tooth*step+step*.08;
     if(spikeTriangleTouchesFighter(f,x,baseY,x+step*.48,tipY,x+step*.92,baseY)){hit=true;hitX=x+step*.48;hitY=tipY;break}
    }
   }
   if(!hit&&spikeyArena.phase==='drop')for(const name of NODE_NAMES){
    const n=f.nodes[name];
    if(n.x+n.r>p.x&&n.x-n.r<p.x+p.w&&n.y+n.r>p.y+p.h-3&&n.y-n.r<p.y+p.h){hit=true;hitX=n.x;hitY=n.y;break}
   }
  }
  if(hit){
   spawnBurst(hitX,hitY,'#e9f4ff',16);spawnActionSparks(hitX,hitY,'#ff4258',14);
   killFighter(f,true,Math.sign(f.x-hitX)||((f.id%2)?1:-1),'spiked');
   screenShake=Math.max(screenShake,6);
  }
 }
}


function resetCratePillars(){
 cratePillars=CRATE_PILLAR_CENTERS.map((center,id)=>{
  const base={x:center-90,y:ARENA_FLOOR-100,w:180,h:100,prevX:center-90,prevY:ARENA_FLOOR-100};
  const blocks=Array.from({length:4},(_,level)=>({
   id:level,pillarId:id,level,x:center-39,y:base.y-(level+1)*72,w:78,h:72,
   prevX:center-39,prevY:base.y-(level+1)*72,vx:0,vy:0,
   integrity:78,maxIntegrity:78,damageFlash:0,effectCooldown:0,
   broken:false,debrisLife:0,debrisX:center,debrisY:base.y-(level+.5)*72,debrisVX:0,debrisVY:0,debrisAngle:0
  }));
  return{id,ownerId:null,anchorX:center,center,base,blocks,collapsed:false,bodyHitCooldown:0};
 });
}
function cratePillarSolids(){
 const solids=[];
 for(const pillar of cratePillars){
  for(const block of pillar.blocks)if(!block.broken)solids.push(block);
  solids.push(pillar.base);
 }
 return solids;
}
function collapseCratePillar(pillar,direction=1){
 if(!pillar||pillar.collapsed)return;
 pillar.collapsed=true;
 
 spawnActionSparks(pillar.center,pillar.base.y-38,'#ffe45b',20);
 spawnBurst(pillar.center,pillar.base.y-28,'#d49a32',14);
 screenShake=Math.max(screenShake,4.2);sfx('land');
}
function damageCrateBlock(pillar,block,amount,direction=1,impact=1,hitX=null,hitY=null){
 if(!pillar||!block||block.broken||amount<=0)return;
 block.integrity=Math.max(0,block.integrity-amount);block.damageFlash=1;
 const dir=Math.sign(direction)||1;
 block.vx=clamp((block.vx||0)+dir*clamp(impact*.12,.08,1.8),-6.5,6.5);
 block.vy=clamp((block.vy||0)-clamp(impact*.009,.025,.32),-5,8);
 if(block.effectCooldown<=0){
  spawnActionSparks(hitX??(block.x+block.w*.5),hitY??(block.y+block.h*.5),'#ffd05a',4);
  block.effectCooldown=.075;
 }
 if(block.integrity<=0){
  block.broken=true;block.debrisLife=.58;
  block.debrisX=block.x+block.w*.5;block.debrisY=block.y+block.h*.5;
  block.debrisVX=dir*(1.2+Math.min(impact*.12,3.2));block.debrisVY=-2.4;block.debrisAngle=0;
  spawnBurst(block.debrisX,block.debrisY,'#d9ae48',10);spawnActionSparks(block.debrisX,block.debrisY,'#ffe58c',9);
  pillar.collapsed=pillar.blocks.every(item=>item.broken);
  if(pillar.collapsed)collapseCratePillar(pillar,dir);
  
  sfx('land');
 }
}
function updateCratePillars(dt){
 if(activeMap!==MAP_CRATEPILLARS)return;
 const frameScale=dt*60;
 for(const pillar of cratePillars){
  pillar.bodyHitCooldown=Math.max(0,pillar.bodyHitCooldown-dt);
  for(const block of pillar.blocks){
   block.damageFlash=Math.max(0,block.damageFlash-dt*8);
   block.effectCooldown=Math.max(0,block.effectCooldown-dt);
   if(block.broken){
    if(block.debrisLife>0){
     block.debrisLife=Math.max(0,block.debrisLife-dt);
     block.debrisVY+=.34*frameScale;
     block.debrisX+=block.debrisVX*frameScale;block.debrisY+=block.debrisVY*frameScale;
     block.debrisAngle+=block.debrisVX*.012*frameScale;block.debrisVX*=Math.pow(.985,frameScale);
    }
    continue;
   }
   block.prevX=block.x;block.prevY=block.y;
   block.vy=Math.min(13,(block.vy||0)+TUNE.gravity*frameScale);
   block.x+=(block.vx||0)*frameScale;block.y+=block.vy*frameScale;
   block.vx=(block.vx||0)*Math.pow(.982,frameScale);
   const oldBottom=block.prevY+block.h,newBottom=block.y+block.h;
   const supports=[pillar.base,...pillar.blocks.filter(other=>other!==block&&!other.broken&&other.y>=oldBottom-10)]
    .filter(support=>block.x+block.w>support.x+3&&block.x<support.x+support.w-3)
    .sort((a,b)=>a.y-b.y);
   let landed=false;
   if(block.vy>=0)for(const support of supports){
    if(oldBottom<=support.y+10&&newBottom>=support.y){
     block.y=support.y-block.h;block.vy=0;block.vx*=.78;landed=true;break;
    }
   }
   if(!landed&&block.y>H+100){
    block.broken=true;block.debrisLife=0;
    pillar.collapsed=pillar.blocks.every(item=>item.broken);
    if(pillar.collapsed)collapseCratePillar(pillar,Math.sign(block.vx)||1);
   }
  }
 }
}
function applyCratePillarBodyHits(){
 if(activeMap!==MAP_CRATEPILLARS)return;
 for(const fighter of players){
  if(!fighter.alive)continue;
  const bodyLeft=fighter.x-16,bodyRight=fighter.x+16,bodyTop=fighter.y-58,bodyBottom=fighter.y+42;
  const speed=Math.abs(nodeVelocity(root(fighter)).x);
  const direction=Math.sign(fighter.moveInput||nodeVelocity(root(fighter)).x);
  if(!direction)continue;
  for(const pillar of cratePillars){
   if(pillar.bodyHitCooldown>0)continue;
   const hitBlock=pillar.blocks.find(block=>!block.broken&&bodyRight>block.x&&bodyLeft<block.x+block.w&&bodyBottom>block.y+4&&bodyTop<block.y+block.h-3);
   if(!hitBlock)continue;
   if((direction>0&&fighter.x>=hitBlock.x+hitBlock.w*.5)||(direction<0&&fighter.x<=hitBlock.x+hitBlock.w*.5))continue;
   const dashing=fighter.dashTimer>0;
   if(!dashing&&speed<.85)continue;
   const impact=dashing?7:Math.max(1.0,speed);
   const damage=dashing?7.5:clamp(speed*.30,.65,1.45);
   damageCrateBlock(pillar,hitBlock,damage,direction,impact,direction>0?hitBlock.x:hitBlock.x+hitBlock.w,fighter.y-15);
   pillar.bodyHitCooldown=dashing?.15:.30;
  }
 }
}
function resetMadBallHazard(){
 madBallHazard={elapsed:0,active:false,passed:false,x:WORLD+MADBALL_OUTER+12,y:MADBALL_FLOOR-MADBALL_RADIUS,rotation:0};
}
function setArenaMap(mapId){
 const nextMap=[MAP_ORIGINAL,MAP_LASER,MAP_MADBALL,MAP_SPIKEY,MAP_CRATEPILLARS,MAP_MIDDLEBALL,MAP_GREENERY,MAP_TREADMILL].includes(mapId)?mapId:MAP_LASER;
 const changed=nextMap!==activeMap;
 // One shared shelter in 1 Player and 2 Players; three shelters in Classic.
 MADBALL_DIPS=mode==='classic'?[575,1150,1725]:[1150];
 activeMap=nextMap;
 platforms=(activeMap===MAP_ORIGINAL?ORIGINAL_PLATFORMS:activeMap===MAP_LASER?LASER_PLATFORMS:activeMap===MAP_GREENERY?GREENERY_PLATFORMS:[]).map(p=>({...p}));
 boxes=(activeMap===MAP_ORIGINAL?ORIGINAL_BOXES:activeMap===MAP_LASER?LASER_BOXES:[]).map(b=>({...b,vx:0,vy:0}));
 if(activeMap===MAP_SPIKEY)resetSpikeyArena();else spikeyPlatforms=[];
 if(activeMap===MAP_MIDDLEBALL)resetMiddleBall();
 if(activeMap===MAP_CRATEPILLARS)resetCratePillars();else cratePillars=[];
 if(activeMap===MAP_TREADMILL){treadmillDrops=[];treadmillDropTimer=.7;treadmillBeltOffset=0}else treadmillDrops=[];
 if(changed)resetMadBallHazard();
}
const CLASSIC_MAPS=[MAP_ORIGINAL,MAP_LASER,MAP_MADBALL,MAP_SPIKEY,MAP_CRATEPILLARS,MAP_MIDDLEBALL,MAP_GREENERY,MAP_TREADMILL];
let classicMapVisits=Object.create(null),classicMapLockedThrough=Object.create(null);
function resetClassicMapRotation(){
 classicMapVisits=Object.create(null);
 classicMapLockedThrough=Object.create(null);
 for(const map of CLASSIC_MAPS){classicMapVisits[map]=0;classicMapLockedThrough[map]=0}
}
function chooseClassicMapForRound(targetRound){
 // Uniformly choose among arenas whose two-round cooldown has expired.
 const available=CLASSIC_MAPS.filter(map=>targetRound>classicMapLockedThrough[map]);
 if(!available.length)throw new Error('Classic map rotation has no eligible arena.');
 const map=available[Math.floor(Math.random()*available.length)];
 classicMapVisits[map]++;
 // After the second appearance, block this map for the next two full rounds.
 // Its appearance counter then resets so it can earn another cooldown later.
 if(classicMapVisits[map]>=2){
  classicMapVisits[map]=0;
  classicMapLockedThrough[map]=targetRound+2;
 }
 return map;
}
function madBallGroundY(x){
 let y=MADBALL_FLOOR;
 for(const center of MADBALL_DIPS){
  const ad=Math.abs(x-center);
  if(ad<=MADBALL_DIP_HALF)return MADBALL_FLOOR+MADBALL_DIP_DEPTH;
  if(ad<MADBALL_DIP_HALF+MADBALL_DIP_RAMP){
   const t=clamp((MADBALL_DIP_HALF+MADBALL_DIP_RAMP-ad)/MADBALL_DIP_RAMP,0,1);
   const smooth=t*t*(3-2*t);
   y=Math.max(y,MADBALL_FLOOR+MADBALL_DIP_DEPTH*smooth);
  }
 }
 return y;
}
function groundY(x){
 if(activeMap===MAP_CRATEPILLARS){
  let surface=H+180;
  for(const pillar of cratePillars){
   for(const block of pillar.blocks)if(!block.broken&&x>=block.x-1&&x<=block.x+block.w+1)surface=Math.min(surface,block.y);
   if(x>=pillar.base.x-1&&x<=pillar.base.x+pillar.base.w+1)surface=Math.min(surface,pillar.base.y);
  }
  return surface;
 }
 if(activeMap===MAP_LASER||activeMap===MAP_SPIKEY)return ARENA_FLOOR;
 if(activeMap===MAP_TREADMILL)return x<TREADMILL_PIT_WIDTH?Infinity:TREADMILL_FLOOR;
 if(activeMap===MAP_GREENERY)return H+145;
 if(activeMap===MAP_MADBALL)return madBallGroundY(x);
 if(activeMap===MAP_MIDDLEBALL)return middleBallGroundY(x);
 x=clamp(x,0,WORLD);
 const mapX=x/MAP_LAYOUT_SCALE;
 const spans=[[0,265,512,512],[265,450,512,448],[450,700,448,448],[700,910,448,502],[910,1210,502,502],[1210,1390,502,444],[1390,1650,444,444],[1650,1900,444,512]];
 for(const span of spans)if(mapX>=span[0]&&mapX<=span[1]){const t=(mapX-span[0])/(span[1]-span[0]);return span[2]+(span[3]-span[2])*t}
 return 512;
}
