// Bullet, rocket, snake, poison, particle and projectile collision updates.
'use strict';

function segmentRectTime(x1,y1,x2,y2,rect,pad=0){
 const left=rect.x-pad,right=rect.x+rect.w+pad,top=rect.y-pad,bottom=rect.y+rect.h+pad;
 const dx=x2-x1,dy=y2-y1;let tMin=0,tMax=1;
 for(const axis of [{start:x1,delta:dx,min:left,max:right},{start:y1,delta:dy,min:top,max:bottom}]){
  if(Math.abs(axis.delta)<1e-8){if(axis.start<axis.min||axis.start>axis.max)return Infinity;continue}
  let a=(axis.min-axis.start)/axis.delta,b=(axis.max-axis.start)/axis.delta;
  if(a>b){const swap=a;a=b;b=swap}
  tMin=Math.max(tMin,a);tMax=Math.min(tMax,b);
  if(tMin>tMax)return Infinity;
 }
 return tMin>=0&&tMin<=1?tMin:Infinity;
}
function segmentPointHit(x1,y1,x2,y2,point,radius){
 const dx=x2-x1,dy=y2-y1,len2=dx*dx+dy*dy;
 const t=len2>1e-8?clamp(((point.x-x1)*dx+(point.y-y1)*dy)/len2,0,1):0;
 const x=x1+dx*t,y=y1+dy*t,ox=point.x-x,oy=point.y-y;
 return ox*ox+oy*oy<=radius*radius?t:Infinity;
}
function segmentTerrainTime(x1,y1,x2,y2,pad=2){
 const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy),steps=Math.max(4,Math.ceil(length/2));
 for(let i=0;i<=steps;i++){
  const t=i/steps,x=x1+dx*t,y=y1+dy*t;
  if(y+pad>=groundY(x))return t;
 }
 return Infinity;
}
function bulletWorldBlockTime(x1,y1,x2,y2,radius){
 let earliest=segmentTerrainTime(x1,y1,x2,y2,radius);
 for(const obstacle of arenaSolidRects()){
  const t=segmentRectTime(x1,y1,x2,y2,obstacle,radius);
  if(t<earliest)earliest=t;
 }
 if(activeMap===MAP_LASER||activeMap===MAP_SPIKEY){
  const ceiling={x:0,y:ARENA_CEILING-12,w:WORLD,h:12};
  const leftWall={x:0,y:ARENA_CEILING,w:ARENA_WALL,h:ARENA_FLOOR-ARENA_CEILING};
  const rightWall={x:WORLD-ARENA_WALL,y:ARENA_CEILING,w:ARENA_WALL,h:ARENA_FLOOR-ARENA_CEILING};
  for(const wall of [ceiling,leftWall,rightWall]){
   const t=segmentRectTime(x1,y1,x2,y2,wall,radius);
   if(t<earliest)earliest=t;
  }
 }
 return earliest;
}
function updateBullets(){
 // Build hurtbox bounds once per tick so distant fighters can be skipped.
 const targetBounds=players.map(candidate=>{
  if(!candidate.alive)return null;
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const hurt of HURTBOXES){
   const a=candidate.nodes[hurt.a],b=candidate.nodes[hurt.b],r=hurt.r;
   left=Math.min(left,a.x,b.x)-r;right=Math.max(right,a.x,b.x)+r;
   top=Math.min(top,a.y,b.y)-r;bottom=Math.max(bottom,a.y,b.y)+r;
  }
  return{left,right,top,bottom};
 });
 for(let i=bullets.length-1;i>=0;i--){
  const b=bullets[i],x1=b.x,y1=b.y,x2=x1+b.vx,y2=y1+b.vy;
  b.x=x2;b.y=y2;if(b.weapon!=='Sniper')b.vy+=(b.gravity??.012);b.life--;
  const blockerT=bulletWorldBlockTime(x1,y1,x2,y2,Math.max(1,b.size*.5));
  const middleBallHitT=activeMap===MAP_MIDDLEBALL?segmentPointHit(x1,y1,x2,y2,middleBallPose(),MIDDLEBALL_OUTER+Math.max(1,b.size*.5)):Infinity;
  let pillarHit=null,pillarHitT=Infinity;
  if(activeMap===MAP_CRATEPILLARS)for(const pillar of cratePillars)for(const block of pillar.blocks){
   if(block.broken)continue;
   const t=segmentRectTime(x1,y1,x2,y2,block,Math.max(1,b.size*.5));
   if(t<pillarHitT){pillarHitT=t;pillarHit=block}
  }
  let snakeHit=null,snakeT=Infinity;
  for(const snake of snakes){
   if(snake.owner===b.owner)continue;
   const t=segmentPointHit(x1,y1,x2,y2,snake,13);
   if(t<snakeT){snakeT=t;snakeHit=snake}
  }
  let target=null,targetBox=null,targetContact=null,targetT=Infinity;
  const bulletRadius=Math.max(1,b.size*.5);
  const sweptLeft=Math.min(x1,x2)-bulletRadius,sweptRight=Math.max(x1,x2)+bulletRadius;
  const sweptTop=Math.min(y1,y2)-bulletRadius,sweptBottom=Math.max(y1,y2)+bulletRadius;
  for(let candidateIndex=0;candidateIndex<players.length;candidateIndex++){
   const candidate=players[candidateIndex],bounds=targetBounds[candidateIndex];
   if(!candidate.alive||candidate.id===b.owner||!bounds)continue;
   if(sweptRight<bounds.left||sweptLeft>bounds.right||sweptBottom<bounds.top||sweptTop>bounds.bottom)continue;
   for(const hurt of HURTBOXES){
    const hit=closestSegmentPair({x:x1,y:y1},{x:x2,y:y2},candidate.nodes[hurt.a],candidate.nodes[hurt.b]);
    if(hit.distance<=bulletRadius+hurt.r&&hit.s<targetT){
     targetT=hit.s;target=candidate;targetBox=hurt;
     targetContact={x:(hit.a.x+hit.b.x)*.5,y:(hit.a.y+hit.b.y)*.5,t:hit.t};
    }
   }
  }
  let didHit=false;
  if(pillarHit&&pillarHitT<=blockerT+.001&&pillarHitT<snakeT&&pillarHitT<targetT){
   const hitX=x1+(x2-x1)*pillarHitT,hitY=y1+(y2-y1)*pillarHitT;
   const hitPillar=cratePillars[pillarHit.pillarId];
   damageCrateBlock(hitPillar,pillarHit,Math.max(2,(b.damage||4)*.75),Math.sign(b.vx)||1,Math.abs(b.vx),hitX,hitY);
   spawnBurst(hitX,hitY,'#ffe28a',5);didHit=true;
  }else if(middleBallHitT<blockerT&&middleBallHitT<=snakeT&&middleBallHitT<=targetT){
   const hitX=x1+(x2-x1)*middleBallHitT,hitY=y1+(y2-y1)*middleBallHitT;
   strikeMiddleBall(b,hitX,hitY);didHit=true;
  }else if(snakeHit&&snakeT<blockerT&&snakeT<=targetT){
   snakeHit.health-=b.snakeDamage??(b.damage>=10?13:7);
   spawnBurst(snakeHit.x,snakeHit.y,'#79ed83',5);didHit=true;
   if(snakeHit.health<=0){spawnBurst(snakeHit.x,snakeHit.y,'#a5ff9d',12);const idx=snakes.indexOf(snakeHit);if(idx>=0)removeSnakeAt(idx,true)}
  }else if(target&&targetT<blockerT){
   const source=players[b.owner],hitX=targetContact.x,hitY=targetContact.y;
   const hitInfo={point:{x:hitX,y:hitY},part:targetBox.part,nodes:{a:targetBox.a,b:targetBox.b,t:targetContact.t},automaticRifle:b.automaticRifle===true,lavaSprayer:b.lavaSprayer===true,shotgunPellet:b.shotgunPellet===true};
   const sniperHit=b.weapon==='Sniper';
   const hitDamage=sniperHit?target.maxHealth*(targetBox.part==='head'?b.headDamage:b.damage):b.damage;
   const result=applyHit(target,source,hitDamage,sniperHit?(b.knockback||8.5):(b.knockback??(b.damage>10?2.2:1.35)),sniperHit,sniperHit?'sniper':'bullet',hitInfo);
   if(result==='parry'){
    b.owner=target.id;b.vx=-b.vx*1.06;b.vy=-b.vy*.72;b.x=hitX+Math.sign(b.vx)*13;b.y=hitY;
    b.color='#9ef6ff';b.life=Math.min(b.life,48);spawnBurst(hitX,hitY,'#9ef6ff',7);
   }else{
    if(b.lavaSprayer)applyLavaSprayerBurn(target,source);
    if(sniperHit){spawnBurst(hitX,hitY,'#ff3d62',16);spawnActionSparks(hitX,hitY,'#fff0e8',13)}
    else spawnBurst(hitX,hitY,'#fff4bd',9);
    didHit=true;
   }
  }else if(blockerT<Infinity){
   const hitX=x1+(x2-x1)*blockerT,hitY=y1+(y2-y1)*blockerT;
   if(b.lavaSprayer){spawnBurst(hitX,hitY,'#ff6b22',9);spawnActionSparks(hitX,hitY,'#ffc247',5);const existing=[];for(let n=0;n<slashes.length;n++)if(slashes[n].kind==='lava-ground')existing.push(n);if(existing.length>=12)slashes.splice(existing[0],1);slashes.push({kind:'lava-ground',x:hitX,y:hitY,life:180,maxLife:180,radius:16})}
   else spawnBurst(hitX,hitY,activeMap===MAP_MADBALL?'#be3150':'#ffd88a',5);didHit=true;
  }
  if(b.x<0||b.x>WORLD||b.y>H+90||b.life<=0)didHit=true;
  if(didHit)bullets.splice(i,1);
 }
}
function rocketFighterHitTime(x1,y1,x2,y2,rocket){
 let best=null;
 for(const candidate of players){
  if(!candidate.alive||candidate.id===rocket.owner)continue;
  for(const hurt of HURTBOXES){
   const hit=closestSegmentPair({x:x1,y:y1},{x:x2,y:y2},candidate.nodes[hurt.a],candidate.nodes[hurt.b]);
   if(hit.distance<=7.5+hurt.r&&(!best||hit.s<best.t))best={t:hit.s,target:candidate};
  }
 }
 return best;
}
function explodeRocket(rocket,x,y,directTarget=null){
 const radius=TUNE.rpgBlastRadius,owner=players[rocket.owner];
 explosions.push({x,y,life:42,maxLife:42,radius,kind:'rpg'});
 // Thick charcoal smoke forms the main silhouette; bright yellow sparks punch through it.
 for(let i=0;i<22;i++){const angle=rand(0,Math.PI*2),speed=rand(.45,2.2),offset=rand(2,22);addParticle({x:x+Math.cos(angle)*offset,y:y+Math.sin(angle)*offset,vx:Math.cos(angle)*speed+rand(-.45,.45),vy:Math.sin(angle)*speed-rand(1.0,2.8),life:rand(38,70),max:70,color:['#080b10','#111720','#202630','#303640'][Math.floor(Math.random()*4)],size:rand(9,20),growth:rand(.10,.24),opacity:.9,kind:'smoke'})}
 for(let i=0;i<20;i++){const angle=rand(0,Math.PI*2),speed=rand(2.0,7.2);addParticle({x:x+rand(-5,5),y:y+rand(-5,5),vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-rand(.3,2),life:rand(12,25),max:25,color:Math.random()<.7?'#fff000':'#fff7aa',size:rand(1.8,3.6),kind:'streak',length:rand(3,9)})}
 spawnActionSparks(x,y,'#ffe45c',12);
 const blastCrate=rect=>{
  const cx=clamp(x,rect.x,rect.x+rect.w),cy=clamp(y,rect.y,rect.y+rect.h),dx=cx-x,dy=cy-y,d=Math.hypot(dx,dy);
  if(d>=radius)return;
  const falloff=1-d/radius,dirX=d>1?dx/d:(owner?owner.dir:1);
  rect.vx=clamp((rect.vx||0)+dirX*(1.4+3.8*falloff),-8,8);
  rect.vy=Math.max(-8,(rect.vy||0)-(1.2+3.0*falloff));
 };
 for(const box of boxes)blastCrate(box);
 if(activeMap===MAP_LASER)blastCrate(arenaCrate);
 if(activeMap===MAP_CRATEPILLARS)for(const pillar of cratePillars)for(const block of pillar.blocks){
  if(block.broken)continue;
  const cx=clamp(x,block.x,block.x+block.w),cy=clamp(y,block.y,block.y+block.h),distance=Math.hypot(cx-x,cy-y);
  if(distance<radius){
   const falloff=1-distance/radius,dx=cx-x,dy=cy-y,d=Math.hypot(dx,dy)||1;
   damageCrateBlock(pillar,block,88*falloff,Math.sign(dx)||1,5+5*falloff,cx,cy);
   block.vx=clamp(block.vx+dx/d*(1.5+2.8*falloff),-7,7);
   block.vy=clamp(block.vy+dy/d*(1.2+2.4*falloff)-1,-8,9);
  }
 }
 for(const f of players){
  if(!f.alive)continue;
  let nearestSq=Infinity;
  for(const hurt of HURTBOXES){const a=f.nodes[hurt.a],b=f.nodes[hurt.b];nearestSq=Math.min(nearestSq,pointSegmentDistanceSq(x,y,a.x,a.y,b.x,b.y));}
  const distance=Math.sqrt(nearestSq);if(distance>=radius)continue;
  const falloff=1-distance/radius,self=!!owner&&f.id===owner.id;
  const bodyX=f.x-x,bodyY=(f.y-24)-y,bodyLength=Math.hypot(bodyX,bodyY)||1;
  const dirX=bodyX/bodyLength,dirY=bodyY/bodyLength,horizontalDir=Math.sign(bodyX)||owner?.dir||1;
  const guarded=!self&&f.block&&f.dir===-horizontalDir,directHit=f===directTarget;
  // Direct rocket impacts hit much harder; nearby fighters still take
  // distance-scaled blast damage, all from the same explosion.
  const damageFraction=directHit?DAMAGE.rpgDirectHealthFraction:DAMAGE.rpgExplosionEdgeHealthFraction+(DAMAGE.rpgExplosionCenterHealthFraction-DAMAGE.rpgExplosionEdgeHealthFraction)*falloff;
  const baseDamage=Math.round(f.maxHealth*damageFraction);
  const damage=self?0:Math.max(1,Math.round(baseDamage*(guarded?DAMAGE.guardPassThrough:1)));
  if(damage>0){
   f.health=Math.max(0,f.health-damage);if(owner)registerPlayerCombatDamage(owner,f);f.flash=8;f.stunTimer=Math.max(f.stunTimer,directHit?10:5+Math.round(falloff*4));f.muscleShock=Math.max(f.muscleShock,.82);f.impactMeter=Math.min(6,f.impactMeter+(directHit?3.5:2.65)*falloff);
   if(f.aiBrain&&owner&&owner.alive){f.aiBrain.retaliateId=owner.id;f.aiBrain.retaliateTimer=rand(75,130)}
   if(f.weapon&&falloff>.55&&Math.random()<.20*falloff)dropWeapon(f,horizontalDir*(1.5+falloff),-2.2);
  }
  let impulse=self?2.0+3.9*falloff:1.3+4.9*falloff;if(guarded)impulse*=.62;
  for(const name of NODE_NAMES){
   const node=f.nodes[name],nx=node.x-x,ny=node.y-y,nLen=Math.hypot(nx,ny)||1;
   const facingWeight=.82+.18*Math.max(0,(nx*dirX+ny*dirY)/nLen);
   impulseNode(node,dirX*impulse*facingWeight,dirY*impulse*facingWeight-impulse*.20);
  }
  if(!self&&f.impactMeter>=TUNE.knockdownImpactThreshold)triggerKnockdown(f,horizontalDir,2.0+falloff*1.7);
  if(!self&&f.health<=0)killFighter(f,true,horizontalDir,'blast');
 }
 sfx('rpgBoom');screenShake=Math.max(screenShake,5.8);
}
function updateRockets(){
 for(let i=rockets.length-1;i>=0;i--){
  const rocket=rockets[i],x1=rocket.x,y1=rocket.y,x2=x1+rocket.vx,y2=y1+rocket.vy;
  const targetHit=rocketFighterHitTime(x1,y1,x2,y2,rocket),blockerT=bulletWorldBlockTime(x1,y1,x2,y2,7);
  if(targetHit&&targetHit.t<=blockerT){
   const hitX=x1+(x2-x1)*targetHit.t,hitY=y1+(y2-y1)*targetHit.t;
   explodeRocket(rocket,hitX,hitY,targetHit.target);rockets.splice(i,1);continue;
  }
  if(blockerT<Infinity){explodeRocket(rocket,x1+(x2-x1)*blockerT,y1+(y2-y1)*blockerT,null);rockets.splice(i,1);continue;}
  rocket.x=x2;rocket.y=y2;rocket.vy+=TUNE.rpgGravity;rocket.age++;rocket.life--;
  rocket.trail.unshift({x:rocket.x,y:rocket.y});if(rocket.trail.length>12)rocket.trail.pop();
  if(rocket.age%2===0)addParticle({x:rocket.x-rocket.vx*.7,y:rocket.y-rocket.vy*.7,vx:rand(-.45,.45),vy:rand(-.25,.45),life:rand(12,20),max:20,color:'#707985',size:rand(3,5),kind:'smoke'});
  if(rocket.life<=0||rocket.x<0||rocket.x>WORLD||rocket.y>H+70||rocket.y< -40){spawnBurst(rocket.x,rocket.y,'#929ca8',4);rockets.splice(i,1);}
 }
}
function startSnakePoison(target,ownerId){
 if(!target||!target.alive)return;
 // Poison remains visible for five seconds after a snake detaches.
 // It deals one 5 HP tick three seconds into that window.
 poisonEffects.push({targetId:target.id,ownerId,life:300,timer:180,didDamage:false,fxTimer:0});
 spawnBurst(target.nodes.chest.x,target.nodes.chest.y,'#8bff63',7);
}
function removeSnakeAt(index,leavePoison=true){
 const snake=snakes[index];if(!snake)return;
 if(leavePoison&&snake.latchedTo!==null&&snake.latchedTo!==undefined){
  startSnakePoison(players[snake.latchedTo],snake.owner);
 }
 snakes.splice(index,1);
}
function spawnSnake(owner,target,x,y,angleOffset=0){
 const aimY=(target&&target.nodes.chest?target.nodes.chest.y:target.y-24);const dx=(target?target.x:x+owner.dir*100)-x,dy=aimY-y;const d=Math.hypot(dx,dy)||1;
 const speed=3.15;snakes.push({owner:owner.id,targetId:target.id,x,y,vx:dx/d*speed,vy:dy/d*speed+angleOffset,life:540,health:22,biteCooldown:24,phase:rand(0,Math.PI*2),trail:[],latchedTo:null,latchTimer:0,latchOffsetX:0,latchOffsetY:0,incomingDir:owner.dir});
}
function snakeBite(s,target,incoming){
 const guarded=target.block&&target.dir===-incoming;
 if(guarded){spawnBurst(s.x,s.y,'#a7f1ff',5);s.biteCooldown=180;sfx('block');return false}
 target.health=Math.max(0,target.health-DAMAGE.snakeBite);
 target.flash=6;spawnBurst(s.x,s.y,'#7eea83',6);spawnActionSparks(s.x,s.y,'#a7ff79',4);
 s.biteCooldown=180;sfx('snakeHit');
 if(target.health<=0)killFighter(target,true,-incoming,'snake');
 return true;
}
function hitEnemySnakeWithMelee(attacker,kind){
 const damage=kind==='lightsaber'?15:kind==='katana'?11:kind==='kick'?9:6,reach=kind==='lightsaber'?138:kind==='katana'?132:kind==='kick'?108:94;let best=-1,bestD=Infinity;
 for(let i=0;i<snakes.length;i++){const snake=snakes[i];if(snake.owner===attacker.id)continue;const dx=(snake.x-attacker.x)*attacker.dir,dy=snake.y-(attacker.y-25);if(dx< -10||dx>reach||Math.abs(dy)>58)continue;const d=Math.hypot(dx-48,dy);if(d<bestD&&d<53){bestD=d;best=i}}
 if(best<0)return false;const snake=snakes[best];snake.health-=damage;spawnBurst(snake.x,snake.y,'#8bf18a',7);if(snake.health<=0){spawnBurst(snake.x,snake.y,'#b5ffa8',13);removeSnakeAt(best,true)}sfx('block');return true;
}
function updateSnakes(){
 for(let i=snakes.length-1;i>=0;i--){
  const s=snakes[i];
  if(s.latchedTo!==null&&s.latchedTo!==undefined){
   const latchedTarget=players[s.latchedTo];
   if(!latchedTarget||!latchedTarget.alive){removeSnakeAt(i,false);continue}
   s.latchTimer--;
   if(s.latchTimer<=0){removeSnakeAt(i,true);continue}
   s.phase+=.17;
   const anchor=latchedTarget.nodes.chest;
   s.x=anchor.x+s.latchOffsetX;s.y=anchor.y+s.latchOffsetY;s.vx=anchor.x-anchor.px;s.vy=anchor.y-anchor.py;
   s.trail.unshift({x:s.x,y:s.y});if(s.trail.length>9)s.trail.pop();
   if(s.biteCooldown>0)s.biteCooldown--;
   if(s.biteCooldown<=0){
    const incoming=s.incomingDir||1;
    if(!snakeBite(s,latchedTarget,incoming)){
     startSnakePoison(latchedTarget,s.owner);
     s.latchedTo=null;s.latchTimer=0;s.vx=-incoming*3.25;s.vy=rand(-1.8,1.8);s.latchOffsetX=0;s.latchOffsetY=0;
    }
   }
   continue;
  }
  const owner=players[s.owner];
  let target=players[s.targetId];
  if(!target||!target.alive){
   target=owner?nearestLivingOpponent(owner):null;
   if(!target){removeSnakeAt(i,false);continue}
   s.targetId=target.id;
  }
  s.life--;s.phase+=.17;if(s.biteCooldown>0)s.biteCooldown--;
  const aimX=target.x,aimY=target.nodes.chest.y-2,dx=aimX-s.x,dy=aimY-s.y,d=Math.hypot(dx,dy)||1;
  const speed=3.65,curve=Math.sin(s.phase)*.43,desiredVX=dx/d*speed-dy/d*curve,desiredVY=dy/d*speed+dx/d*curve;
  s.vx=lerp(s.vx,desiredVX,.105);s.vy=lerp(s.vy,desiredVY,.105);
  if(activeMap===MAP_TREADMILL)s.vy=Math.min(7,s.vy+.16);
  const oldX=s.x,oldY=s.y,nextX=clamp(s.x+s.vx,8,WORLD-8),nextY=clamp(s.y+s.vy,24,H-18);
  const obstacleT=bulletWorldBlockTime(oldX,oldY,nextX,nextY,5);
  if(obstacleT<Infinity){
   s.x=oldX+(nextX-oldX)*obstacleT;s.y=oldY+(nextY-oldY)*obstacleT;
   spawnBurst(s.x,s.y,activeMap===MAP_MADBALL?'#be3150':'#a5c4df',5);removeSnakeAt(i,false);continue;
  }
  s.x=nextX;s.y=nextY;
  s.trail.unshift({x:s.x,y:s.y});if(s.trail.length>9)s.trail.pop();
  if(d<22&&s.biteCooldown<=0){
   const incoming=Math.sign(s.vx)||Math.sign(dx)||1;
   s.latchedTo=target.id;s.incomingDir=incoming;s.latchTimer=600;s.biteCooldown=180;
   s.latchOffsetX=clamp(s.x-target.nodes.chest.x,-13,13);
   s.latchOffsetY=clamp(s.y-target.nodes.chest.y,-13,13);
   s.vx=0;s.vy=0;
   continue;
  }
  if(s.life<=0)removeSnakeAt(i,false);
 }
}
function updatePoisonEffects(){
 for(let i=poisonEffects.length-1;i>=0;i--){
  const poison=poisonEffects[i],target=players[poison.targetId];
  if(!target||!target.alive){poisonEffects.splice(i,1);continue}
  poison.life--;poison.timer--;poison.fxTimer--;
  const chest=target.nodes.chest;
  if(poison.fxTimer<=0){spawnActionSparks(chest.x+rand(-8,8),chest.y+rand(-8,8),'#8bff63',3);poison.fxTimer=12}
  if(poison.timer<=0&&!poison.didDamage){
   target.health=Math.max(0,target.health-DAMAGE.poisonDamage);target.flash=Math.max(target.flash,7);
   spawnBurst(chest.x,chest.y,'#8bff63',9);spawnActionSparks(chest.x,chest.y,'#c6ff83',7);
   const source=players[poison.ownerId];
   poison.didDamage=true;
   if(target.health<=0){killFighter(target,true,Math.sign(target.x-(source?source.x:target.x-1))||1,'poison');poisonEffects.splice(i,1);continue}
  }
  if(poison.life<=0)poisonEffects.splice(i,1);
 }
}
function updateCasings(){for(let i=casings.length-1;i>=0;i--){const c=casings[i];c.vy+=.22;c.x+=c.vx;c.y+=c.vy;c.angle+=c.spin;const floor=groundY(c.x)-2;if(c.y>floor){c.y=floor;c.vy*=-.32;c.vx*=.72;c.spin*=.5}c.life--;if(c.life<=0)casings.splice(i,1)}}
function spawnBurst(x,y,color,count=8){for(let i=0;i<count;i++)addParticle({x,y,vx:rand(-3.8,3.8),vy:rand(-4.2,2),life:rand(13,31),max:31,color,size:rand(1.4,3.4)})}
function spawnDustPuff(x,y,count=5){for(let i=0;i<count;i++)addParticle({x:x+rand(-5,5),y:y+rand(-2,2),vx:rand(-1.5,1.5),vy:rand(-1.8,-.35),life:rand(16,27),max:27,color:Math.random()<.5?'#8392a2':'#b2c0cc',size:rand(3,6),growth:.055,opacity:.26,kind:'smoke'})}
function spawnActionSparks(x,y,color='#eaf6ff',count=7){for(let i=0;i<count;i++){const angle=rand(0,Math.PI*2),speed=rand(1.2,4.6);addParticle({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:rand(9,19),max:19,color,size:rand(1.1,2.5),kind:'streak',length:rand(3,8)})}}
function spawnSaberSparks(x,y,count=14){const colors=['#ff263f','#ff7180','#ffc3ca','#fff4f5'];for(let i=0;i<count;i++){const angle=rand(0,Math.PI*2),speed=rand(1.4,5.2);addParticle({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:rand(10,23),max:23,color:colors[Math.floor(Math.random()*colors.length)],size:rand(1.2,2.8),kind:'streak',length:rand(2,7)})}}
function applyLavaSprayerBurn(target,source){
 if(!target.alive)return;
 target.lavaBurn={frames:180,sourceId:source?.id??-1,fxTimer:0};
}
function updateLavaSprayerBurns(){
 for(const fighter of players){
  const burn=fighter.lavaBurn;if(!burn)continue;
  if(!fighter.alive){fighter.lavaBurn=null;continue}
  burn.frames--;burn.fxTimer--;
  if(burn.fxTimer<=0){
   const node=fighter.nodes[Math.random()<.7?'chest':'shoulder'+(Math.random()<.5?'L':'R')];
   addParticle({x:node.x+rand(-7,7),y:node.y+rand(-6,6),vx:rand(-.8,.8),vy:rand(-2.1,-.5),life:rand(10,18),max:18,color:['#ff5a12','#ff9c24','#ffd45a'][Math.floor(Math.random()*3)],size:rand(1.8,3.2),kind:'streak',length:rand(3,7)});
   burn.fxTimer=4;
  }
  const source=players.find(candidate=>candidate.id===burn.sourceId);
  fighter.health=Math.max(0,fighter.health-5.5/60);fighter.flash=Math.max(fighter.flash,1);
  if(source)registerPlayerCombatDamage(source,fighter);
  if(fighter.health<=0){killFighter(fighter,true,Math.sign(fighter.x-(source?source.x:fighter.x-1))||-1,'burn');fighter.lavaBurn=null;continue}
  if(burn.frames<=0)fighter.lavaBurn=null;
 }
}
function applyLightsaberBurn(target,source){if(!target.alive||(target.burn&&target.burn.ticksLeft>0))return;target.burn={ticksLeft:4,timer:15,fxTimer:0,sourceId:source.id}}
function updateLightsaberBurns(){
 for(const f of players){if(!f.burn)continue;if(!f.alive){f.burn=null;continue}
  const burn=f.burn;burn.timer--;burn.fxTimer--;
  if(burn.fxTimer<=0){const node=f.nodes[Math.random()<.5?'chest':'shoulder'+(Math.random()<.5?'L':'R')];addParticle({x:node.x+rand(-4,4),y:node.y+rand(-5,5),vx:rand(-.7,.7),vy:rand(-1.8,-.4),life:rand(8,14),max:14,color:Math.random()<.5?'#ff3c4f':'#ffad62',size:rand(1.5,2.8),kind:'streak',length:rand(2,5)});burn.fxTimer=5}
  if(burn.timer>0)continue;f.health=Math.max(0,f.health-DAMAGE.lightsaberBurnTickDamage);registerPlayerCombatDamage(players.find(p=>p.id===burn.sourceId),f);f.flash=Math.max(f.flash,2);spawnSaberSparks(f.nodes.chest.x,f.nodes.chest.y,3);burn.ticksLeft--;
  if(f.health<=0){const source=players.find(p=>p.id===burn.sourceId);killFighter(f,true,Math.sign(f.x-(source?source.x:f.x-1))||-1,'burn');f.burn=null;continue}
  if(burn.ticksLeft<=0)f.burn=null;else burn.timer=15;
 }
}
function updateSaberTrails(){
 for(let i=saberTrails.length-1;i>=0;i--){saberTrails[i].life--;if(saberTrails[i].life<=0)saberTrails.splice(i,1)}
 for(const f of players){if(!f.alive||f.weapon!=='Lightsaber'||f.attack.lightsaber<=0)continue;const blade=lightsaberBladeSegment(f,false);saberTrails.push({x1:blade.a.x,y1:blade.a.y,x2:blade.b.x,y2:blade.b.y,life:9,maxLife:9})}
 if(saberTrails.length>90)saberTrails.splice(0,saberTrails.length-90);
}
function updateParticles(){
 let write=0;
 for(let i=0;i<particles.length;i++){
  const p=particles[i];p.x+=p.vx;p.y+=p.vy;
  if(p.kind==='smoke'){p.vy-=.012;p.vx*=.965;p.vy*=.986;p.size+=p.growth||.035}
  else{p.vy+=.12;p.vx*=.985}
  p.life--;if(p.life>0)particles[write++]=p;
 }
 particles.length=write;
 for(let i=slashes.length-1;i>=0;i--){slashes[i].life--;if(slashes[i].life<=0)slashes.splice(i,1)}
 if(slashes.length>150)slashes.splice(0,slashes.length-150);
 for(let i=explosions.length-1;i>=0;i--){explosions[i].life--;if(explosions[i].life<=0)explosions.splice(i,1)}
}
