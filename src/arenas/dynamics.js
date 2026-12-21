// Moving crates, laser, Mad Ball, shelter checks and camera movement.
'use strict';

function updateOriginalBoxes(){
 if(activeMap!==MAP_ORIGINAL&&activeMap!==MAP_LASER)return;
 for(const box of boxes){
  box.prevX=box.x;box.prevY=box.y;
  box.pushFxCooldown=Math.max(0,(box.pushFxCooldown||0)-1);
  const oldBottom=box.y+box.h;
  // Pushes transfer momentum to a free crate. A dash creates a stronger shove.
  for(const f of players){
   if(!f.alive||!f.moveInput)continue;
   const bodyTop=f.y-58,bodyBottom=f.y+54;
   if(bodyBottom<box.y+3||bodyTop>box.y+box.h-3)continue;
   const playerLeft=f.x-15,playerRight=f.x+15;
   if(f.moveInput>0&&playerRight>=box.x-7&&playerLeft<box.x+box.w*.55){box.vx+=f.dashTimer>0?.78:.24;if(box.pushFxCooldown<=0){spawnDustPuff(box.x+2,box.y+box.h-2,4);spawnActionSparks(box.x+2,box.y+box.h*.55,'#d8efff',3);box.pushFxCooldown=7}}
   else if(f.moveInput<0&&playerLeft<=box.x+box.w+7&&playerRight>box.x+box.w*.45){box.vx-=f.dashTimer>0?.78:.24;if(box.pushFxCooldown<=0){spawnDustPuff(box.x+box.w-2,box.y+box.h-2,4);spawnActionSparks(box.x+box.w-2,box.y+box.h*.55,'#d8efff',3);box.pushFxCooldown=7}}
  }
  box.vx=clamp(box.vx,-6.4,6.4);
  box.x+=box.vx;box.vy=Math.min(11,(box.vy||0)+TUNE.gravity);box.y+=box.vy;
  let support=groundY(box.x+box.w*.5);
  for(const p of platforms){
   if(box.x+box.w<=p.x+3||box.x>=p.x+p.w-3)continue;
   if(oldBottom<=p.y+10&&box.y+box.h>=p.y&&box.vy>=0)support=Math.min(support,p.y);
  }
  if(box.y+box.h>=support){box.y=support-box.h;box.vy=0;box.vx*=.84}
  else box.vx*=.995;
  if(Math.abs(box.vx)<.035)box.vx=0;
  if(box.x<5){box.x=5;box.vx=0}
  if(box.x+box.w>WORLD-5){box.x=WORLD-5-box.w;box.vx=0}
 }
 if(activeMap===MAP_LASER)for(const box of boxes){
  const ox=Math.min(box.x+box.w,arenaCrate.x+arenaCrate.w)-Math.max(box.x,arenaCrate.x);
  const oy=Math.min(box.y+box.h,arenaCrate.y+arenaCrate.h)-Math.max(box.y,arenaCrate.y);
  if(ox>0&&oy>0){
   if(box.x+box.w*.5<arenaCrate.x+arenaCrate.w*.5){box.x=arenaCrate.x-box.w-.5;box.vx=Math.min(0,box.vx)}
   else{box.x=arenaCrate.x+arenaCrate.w+.5;box.vx=Math.max(0,box.vx)}
  }
 }
 for(let i=0;i<boxes.length;i++)for(let k=i+1;k<boxes.length;k++){
  const a=boxes[i],b=boxes[k];
  const ox=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
  const oy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
  if(ox<=0||oy<=0)continue;
  if(ox<oy){
   const dir=(a.x+a.w*.5)<(b.x+b.w*.5)?-1:1,shift=ox*.5+.1;
   a.x+=dir*shift;b.x-=dir*shift;
   const av=a.vx,bv=b.vx;a.vx=bv*.35;b.vx=av*.35;
  }else{
   const dir=(a.y+a.h*.5)<(b.y+b.h*.5)?-1:1,shift=oy*.5+.1;
   a.y+=dir*shift;b.y-=dir*shift;
   const av=a.vy,bv=b.vy;a.vy=bv*.25;b.vy=av*.25;
  }
 }
}
function updateArenaCrate(){
 if(activeMap!==MAP_LASER)return;
 const c=arenaCrate;c.prevX=c.x;c.prevY=c.y;c.pushFxCooldown=Math.max(0,(c.pushFxCooldown||0)-1);
 // Fighters can shove the crate by running into either side. Dashes give it
 // a stronger nudge, but its speed and room bounds remain controlled.
 for(const f of players){
  if(!f.alive||!f.moveInput)continue;
  const verticalOverlap=f.y+58>c.y&&f.y-76<c.y+c.h;
  if(!verticalOverlap)continue;
  if(f.x<c.x&&c.x-f.x<82&&f.moveInput>0){
   c.vx+=f.dashTimer>0?.72:.25;if(c.pushFxCooldown<=0){spawnDustPuff(c.x+2,c.y+c.h-2,4);spawnActionSparks(c.x+2,c.y+c.h*.55,'#d8efff',3);c.pushFxCooldown=7}
  }else if(f.x>c.x+c.w&&f.x-(c.x+c.w)<82&&f.moveInput<0){
   c.vx-=f.dashTimer>0?.72:.25;if(c.pushFxCooldown<=0){spawnDustPuff(c.x+c.w-2,c.y+c.h-2,4);spawnActionSparks(c.x+c.w-2,c.y+c.h*.55,'#d8efff',3);c.pushFxCooldown=7}
  }
 }
 c.vx=clamp(c.vx,-6.2,6.2);
 c.x+=c.vx;c.y+=c.vy;c.vy=Math.min(12,c.vy+TUNE.gravity);
 c.vx*=.94;
 if(Math.abs(c.vx)<.025)c.vx=0;
 if(c.y+c.h>ARENA_FLOOR){c.y=ARENA_FLOOR-c.h;c.vy=0}
 if(c.x<ARENA_WALL){c.x=ARENA_WALL;c.vx=0}
 if(c.x+c.w>WORLD-ARENA_WALL){c.x=WORLD-ARENA_WALL-c.w;c.vx=0}
}
function carryFightersWithMovingSupports(){
 const dynamicSolids=activeMap===MAP_CRATEPILLARS?cratePillarSolids():activeMap===MAP_LASER?[arenaCrate,...boxes]:activeMap===MAP_SPIKEY?spikeyPlatforms:boxes;
 if(!dynamicSolids.length)return;
 for(const f of players){
  if(!f.alive)continue;
  const pelvis=f.nodes.pelvis,rootVy=pelvis.y-pelvis.py;
  if(rootVy< -2.2)continue;
  let best=null;
  for(const solid of dynamicSolids){
   const oldX=solid.prevX??solid.x,oldY=solid.prevY??solid.y;
   const dx=solid.x-oldX,dy=solid.y-oldY;
   if(Math.abs(dx)+Math.abs(dy)<.001)continue;
   const bodyAboveSupport=pelvis.y<oldY+12&&pelvis.y>oldY-150;
   const sides=[];
   for(const side of ['L','R']){
    const foot=f.nodes['foot'+side];
    const overlaps=foot.x+foot.r>oldX+2&&foot.x-foot.r<oldX+solid.w-2;
    const gap=foot.y+foot.r-oldY,footVy=foot.y-foot.py;
    const storedContact=foot.contact&&foot.support===solid;
    // The broader recovery band catches a leg that has begun sinking into
    // the crate, while the pelvis-height check rejects side-wall collisions.
    const restingOnTop=bodyAboveSupport&&overlaps&&gap>=-12&&gap<=58&&footVy>=-2.5&&footVy<=9;
    if(storedContact||restingOnTop)sides.push({side,foot,gap});
   }
   if(!sides.length)continue;
   const score=sides.length*100+Math.hypot(dx,dy);
   if(!best||score>best.score)best={solid,dx,dy,sides,score};
  }
  if(!best)continue;
  const {solid,dx,dy,sides}=best;
  for(const name of NODE_NAMES){
   const n=f.nodes[name];n.x+=dx;n.px+=dx;n.y+=dy;n.py+=dy;
  }
  f.x+=dx;f.y+=dy;
  for(const rider of sides){
   const foot=f.nodes['foot'+rider.side];
   // Keep the foot attached to the support top instead of letting the leg
   // stretch downward through the moving object's collision surface.
   foot.y=solid.y-foot.r;foot.py=foot.y;
   foot.contact=true;foot.surfaceY=solid.y;foot.support=solid;
   const plant=f.footPlant[rider.side];
   if(plant.active){
    plant.x=foot.x;plant.y=foot.y;
    plant.support=solid;plant.supportX=solid.x;plant.supportY=solid.y;
   }
  }
  f.grounded=true;
 }
}
function rayRectEntry(ox,oy,dx,dy,rect,maxDistance){
 let near=0,far=maxDistance;
 for(const axis of ['x','y']){
  const origin=axis==='x'?ox:oy,dir=axis==='x'?dx:dy;
  const min=axis==='x'?rect.x:rect.y,max=axis==='x'?rect.x+rect.w:rect.y+rect.h;
  if(Math.abs(dir)<1e-8){if(origin<min||origin>max)return Infinity;continue}
  let a=(min-origin)/dir,b=(max-origin)/dir;
  if(a>b){const t=a;a=b;b=t}
  near=Math.max(near,a);far=Math.min(far,b);
  if(far<near)return Infinity;
 }
 return near>1?near:Infinity;
}
function laserRayAtAngle(angle){
 const dx=Math.cos(angle),dy=Math.sin(angle);
 let distance=Infinity;
 if(dx>1e-7)distance=Math.min(distance,(WORLD-ARENA_WALL-arenaLaser.x)/dx);
 if(dx< -1e-7)distance=Math.min(distance,(ARENA_WALL-arenaLaser.x)/dx);
 if(dy>1e-7)distance=Math.min(distance,(ARENA_FLOOR-arenaLaser.y)/dy);
 if(dy< -1e-7)distance=Math.min(distance,(ARENA_CEILING-arenaLaser.y)/dy);
 distance=Math.max(0,distance);
 const obstacles=platforms.concat([arenaCrate],boxes);
 for(const obstacle of obstacles)distance=Math.min(distance,rayRectEntry(arenaLaser.x,arenaLaser.y,dx,dy,obstacle,distance));
 return{x1:arenaLaser.x,y1:arenaLaser.y,x2:arenaLaser.x+dx*distance,y2:arenaLaser.y+dy*distance};
}
function laserRay(){return laserRayAtAngle(arenaLaser.angle)}
function laserHitsFighter(f,ray){
 const n=f.nodes,limit=13;
 for(const name of NODE_NAMES){
  const j=n[name],r=limit+(j.r||4)*.45;
  if(pointSegmentDistanceSq(j.x,j.y,ray.x1,ray.y1,ray.x2,ray.y2)<=r*r)return true;
 }
 // Sample the middle of every bone too, so the beam cannot slip between joints.
 for(const [aName,bName] of BONDS){
  const a=n[aName],b=n[bName],mx=(a.x+b.x)*.5,my=(a.y+b.y)*.5;
  if(pointSegmentDistanceSq(mx,my,ray.x1,ray.y1,ray.x2,ray.y2)<=limit*limit)return true;
 }
 return false;
}
function updateArenaLaser(dt){
 if(activeMap!==MAP_LASER)return;
 arenaLaser.angle=(arenaLaser.angle+arenaLaser.speed*dt)%(Math.PI*2);
 const ray=laserRay();
 for(const f of players){
  if(!f.alive)continue;
  if(!laserHitsFighter(f,ray))continue;
  // Half of maximum HP per second while inside the beam (110 HP/sec).
  f.health=Math.max(0,f.health-arenaLaser.damagePerSecond*dt);
  f.flash=Math.max(f.flash,1);
  f.laserFxTimer=(f.laserFxTimer||0)-dt;
  if(f.laserFxTimer<=0){spawnBurst(f.x,f.y-24,'#ffe36a',3);f.laserFxTimer=.16}
  if(f.health<=0)killFighter(f,true,Math.sign(f.x-arenaLaser.x)||1,'laser');
 }
}
function madBallShelterOccupant(center){
 const candidates=players.filter(p=>p.alive&&Math.abs(p.x-center)<=MADBALL_DIP_HALF+7&&p.y>=MADBALL_FLOOR+MADBALL_DIP_DEPTH-110);
 candidates.sort((a,b)=>Math.abs(a.x-center)-Math.abs(b.x-center)||a.id-b.id);
 return candidates[0]||null;
}
function madBallIsSafe(f){return MADBALL_DIPS.some(center=>madBallShelterOccupant(center)===f);}
function madBallNearestDip(x,dips=MADBALL_DIPS){
 let best=dips[0]??MADBALL_DIPS[0],distance=Infinity;
 for(const center of dips){const d=Math.abs(center-x);if(d<distance){distance=d;best=center}}
 return best;
}
function madBallShelterFor(f){
 // AI simply heads for the nearest physical hole. If another fighter is in
 // the way, joint-vs-terrain and fighter collisions decide whether it fits.
 return madBallNearestDip(f.x);
}
function madBallAIPlan(f,o){
 if(activeMap!==MAP_MADBALL||!f.aiBrain||madBallHazard.passed)return null;
 const b=f.aiBrain,t=madBallHazard.elapsed;
 if(madBallHazard.active&&madBallIsSafe(f)){
  const dx=o&&o.alive?o.x-f.x:0,dist=Math.abs(dx),toward=Math.sign(dx)||f.dir;
  f.dir=toward;
  const nearby=o&&o.alive&&dist<126;
  const enemyAttacking=nearby&&(o.attack.punch>0||o.attack.kick>0||o.attack.katana>0||o.attack.lightsaber>0);
  const block=nearby&&enemyAttacking&&f.guardCooldown<=0&&b.personality==='conservative';
  let punch=false,kick=false,use=false;
  if(nearby&&!block&&f.weapon&&f.cool.weapon<=0&&dist<122)use=true;
  else if(nearby&&!block&&dist<112&&f.cool.kick<=0&&b.attackPause<=0&&
          (b.personality==='aggressive'||!madBallIsSafe(o)||o.block||f.health<o.health||Math.random()<.18)){
   kick=true;b.attackPause=12;
  }else if(nearby&&!block&&dist<100&&f.cool.punch<=0&&b.attackPause<=0){
   punch=true;b.attackPause=9;
  }
  return{left:false,right:false,jump:false,dash:false,block,punch,kick,use};
 }
 const start=b.personality==='conservative'?6.9:b.personality==='aggressive'?7.75:8.15;
 if(t<start)return null;
 if(!b.madBallDecision){
  if(b.personality==='balanced'&&Math.random()<.38)b.madBallDecision='late';
  else b.madBallDecision='shelter';
 }
 if(b.personality==='aggressive'&&t<9.05&&o&&o.alive&&!madBallIsSafe(o)){
  const dx=o.x-f.x,dist=Math.abs(dx),toward=Math.sign(dx)||f.dir;
  if(dist<115&&Math.abs(o.y-f.y)<85&&f.cool.kick<=1&&b.attackPause<=0){
   f.dir=toward;b.attackPause=44;
   return{left:false,right:false,jump:false,dash:false,block:false,punch:false,kick:true,use:false};
  }
  if(dist<155){f.dir=toward;return{left:dx<0,right:dx>0,jump:false,dash:false,block:false,punch:false,kick:false,use:false}}
 }
 if(b.madBallDecision==='late'&&t<9.55&&madBallHazard.elapsed<10&&o&&o.alive){
  const dx=o.x-f.x,dist=Math.abs(dx),toward=Math.sign(dx)||f.dir;f.dir=toward;
  if(dist<88&&f.cool.kick<=1&&b.attackPause<=0){b.attackPause=55;return{left:false,right:false,jump:false,dash:false,block:false,punch:false,kick:true,use:false}}
  if(dist<140)return{left:dx<0,right:dx>0,jump:false,dash:false,block:false,punch:false,kick:false,use:false};
 }
 if(t>=9.55)b.madBallDecision='shelter';
 const goal=madBallShelterFor(f),dx=goal-f.x,dist=Math.abs(dx);
 if(dist<16&&madBallHazard.active)return{left:false,right:false,jump:false,dash:false,block:true,punch:false,kick:false,use:false};
 const moveDir=dist>13?Math.sign(dx):0;
 const dash=dist>78&&f.grounded&&f.dashCooldown<=0&&t>8.2&&(b.personality!=='conservative'||dist>125);
 const threatened=o&&o.alive&&Math.abs(o.x-f.x)<84;
 return{left:moveDir<0,right:moveDir>0,jump:false,dash,block:!!threatened,punch:false,kick:false,use:false};
}
function advanceMadBall(dt){
 if(activeMap!==MAP_MADBALL)return;
 const h=madBallHazard;h.elapsed+=dt;
 if(!h.active&&!h.passed&&h.elapsed>=MADBALL_START_TIME){
  h.active=true;h.x=WORLD+MADBALL_OUTER+12;h.y=MADBALL_FLOOR-MADBALL_RADIUS;h.rotation=0;
  screenShake=Math.max(screenShake,2.5);
 }
 if(h.active){
  h.x-=MADBALL_SPEED*dt;h.rotation-=dt*1.45;
  if(h.x<-MADBALL_OUTER-12){h.active=false;h.passed=true;}
 }
}
function madBallTouchesFighter(f){
 const h=madBallHazard;if(!h.active||!f.alive)return false;
 const radius=MADBALL_OUTER+7,r2=radius*radius;
 for(const name of NODE_NAMES){const n=f.nodes[name],dx=n.x-h.x,dy=n.y-h.y;if(dx*dx+dy*dy<=r2)return true}
 for(const [a,b] of BONDS){
  const p=f.nodes[a],q=f.nodes[b],mx=(p.x+q.x)*.5,my=(p.y+q.y)*.5,dx=mx-h.x,dy=my-h.y;
  if(dx*dx+dy*dy<=r2)return true;
 }
 return false;
}
function resolveMadBallHits(){
 if(activeMap!==MAP_MADBALL||!madBallHazard.active)return;
 for(const f of players)if(f.alive&&!madBallIsSafe(f)&&madBallTouchesFighter(f))killFighter(f,true,Math.sign(f.x-madBallHazard.x)||-1,'madball');
}
function updateCamera(dt=STEP){
 const active=players.filter(f=>f.alive);
 if(!active.length)return;
 let minX=Infinity,maxX=-Infinity;
 for(const f of active){minX=Math.min(minX,f.x);maxX=Math.max(maxX,f.x)}
 const desiredView=clamp(Math.max(VIEW_WORLD,maxX-minX+260),VIEW_WORLD,WORLD);
 const desiredZoom=W/desiredView;
 const blend=dt>=1?1:1-Math.exp(-dt*8);
 cameraZoom=lerp(cameraZoom,desiredZoom,blend);
 const currentView=W/cameraZoom;
 const target=clamp((minX+maxX-currentView)*.5,0,WORLD-currentView);
 cameraX=lerp(cameraX,target,blend);
}

function treadmillAIControls(f,c,o){
 // Pace between a safe ledge margin and the far wall; fighters still attack,
 // but never get trapped at the wall or drift into the left void.
 const safeLeft=TREADMILL_PIT_WIDTH+350,rightTurn=WORLD-ARENA_WALL-430;
 let dir=f.x<safeLeft?1:f.x>rightTurn?-1:o&&o.alive?Math.sign(o.x-f.x):1;
 if(f.x<safeLeft+105)dir=1;
 c.left=dir<0;c.right=dir>0;
 f.treadmillHopTimer=Math.max(0,(f.treadmillHopTimer||0)-STEP);
 if(f.grounded&&f.treadmillHopTimer<=0){c.jump=true;f.treadmillHopTimer=f.x<safeLeft+190?.18:.42}
 f.treadmillDashTimer=Math.max(0,(f.treadmillDashTimer||0)-STEP);
 if(f.dashCooldown<=0&&f.grounded&&(f.x<safeLeft+230||f.treadmillDashTimer<=0)){
  c.dash=true;f.treadmillDashTimer=.58;
 }
 for(const h of treadmillDrops){
  const dx=h.x-f.x,dy=h.y-(f.y-24);
  if(Math.abs(dx)<160&&dy>-155&&dy<100&&h.vy>1){
   c.jump=f.grounded||c.jump;
   if(dx*dir>0&&f.x>safeLeft+115){c.left=dir>0;c.right=dir<0}
  }
 }
 const snakeThreat=snakes.some(s=>s.latchedTo==null&&Math.abs(s.x-f.x)<125&&Math.abs(s.y-f.y)<115);
 if(snakeThreat&&f.grounded)c.jump=true;
 if(f.x<safeLeft+100){c.left=false;c.right=true}
 else if(f.x>rightTurn){c.left=true;c.right=false}
}
function updateTreadmillArena(dt){
 if(activeMap!==MAP_TREADMILL)return;
 treadmillBeltOffset=((treadmillBeltOffset-210*dt)%58+58)%58;
 treadmillDropTimer-=dt;
 if(treadmillDropTimer<=0){
  const type=['crate','spike','snake'][Math.floor(Math.random()*3)],x=rand(430,WORLD-180);
  if(type==='snake'){
   const owner=players.find(p=>p.alive),target=players.find(p=>p.alive&&p!==owner);
   if(owner){spawnSnake(owner,target||owner,x,ARENA_CEILING+30,0)}
  }else treadmillDrops.push({type,x,y:ARENA_CEILING+28,vy:0,age:0,damageClock:0,onBelt:false});
  treadmillDropTimer=rand(1.5,2.8);
 }
 const floor=TREADMILL_FLOOR;treadmillDropRects=[];
 for(let i=treadmillDrops.length-1;i>=0;i--){
  const h=treadmillDrops[i],radius=h.type==='spike'?70:0,w=h.type==='crate'?150:radius*2,hh=h.type==='crate'?150:radius*2;
  h.w=w;h.h=hh;h.age+=dt;
  // Airborne drops drift slightly left; once they land, the treadmill carries
  // them at full belt speed until they reach the open pit.
  if(h.onBelt){
   h.x-=TREADMILL_PUSH;if(h.type==='spike')h.rotation=(h.rotation||0)-TREADMILL_PUSH/70;
   h.y=floor-hh/2;h.vy=0;
   if(h.x<TREADMILL_PIT_WIDTH)h.onBelt=false;
  }else{
   h.x-=TREADMILL_PUSH*.22;
   h.vy=Math.min(14,h.vy+.58);h.y+=h.vy;
   if(h.x>=TREADMILL_PIT_WIDTH&&h.y+hh/2>=floor){h.y=floor-hh/2;h.vy=0;h.onBelt=true}
  }
  treadmillDropRects.push({x:h.x-w/2,y:h.y-hh/2,w,h:hh});
  for(const fighter of players){
   if(!fighter.alive||Math.abs(fighter.x-h.x)>w/2+17||Math.abs(fighter.y-35-h.y)>hh/2+49)continue;
   h.pushTimers=h.pushTimers||Object.create(null);
   h.pushTimers[fighter.id]=(h.pushTimers[fighter.id]||0)-dt;
   if(h.pushTimers[fighter.id]<=0){
    // Both hazards travel left with the belt, so impacts shove toward the pit.
    impulseNode(fighter.nodes.pelvis,-8.2,-3.1);impulseNode(fighter.nodes.chest,-4.6,-1.4);
    fighter.flash=Math.max(fighter.flash,4);h.pushTimers[fighter.id]=.18;
    spawnActionSparks(fighter.x-12,fighter.y-24,'#d9e8f4',4);
   }
   if(h.type==='spike'){
    h.damageClock+=dt;
    if(h.damageClock>=1){h.damageClock-=1;fighter.health=Math.max(0,fighter.health-20);fighter.flash=5;if(fighter.health<=0)killFighter(fighter,true,-1,'spike')}
   }else if(h.type==='crate'&&h.vy>2){
    fighter.health=Math.max(0,fighter.health-18);h.vy=0;
    if(fighter.health<=0)killFighter(fighter,true,-1,'crate')
   }
  }
  if(h.y>H+110||h.age>16)treadmillDrops.splice(i,1);
 }
}
