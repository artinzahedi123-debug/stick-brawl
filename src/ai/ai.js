// AI target tactics, weapon evaluation and arena-specific planners.
'use strict';

function aiWeaponQuality(name,range){
 if(name==='Lava Sprayer')return range<155?1.56:range<260?1.18:.36;
 if(name==='Sawed-Off Shotgun')return range<150?1.62:range<225?1.08:.28;
 if(name==='Katana')return range<125?1.55:range<205?1.02:.48;
 if(name==='Lightsaber')return range<145?1.72:range<225?1.10:.46;
 if(name==='Assault Rifle')return range>175?1.48:range>95?1.12:.76;
 if(name==='RPG')return range>175&&range<590?1.58:range>105&&range<650?1.12:.42;
 if(name==='Pistol')return range>85&&range<380?1.27:.88;
 if(name==='Snake Launcher')return range>145&&range<470?1.38:.82;
 if(name==='Sniper')return range>230&&range<1080?1.82:range>140&&range<1120?1.12:.38;
 return 0;
}
function aiPickupLandingY(q){
 if(!q.falling)return q.y;
 let surface=groundY(q.x);
 for(const p of platforms){
  if(q.x>=p.x-7&&q.x<=p.x+p.w+7&&p.y>q.y&&p.y<surface)surface=p.y;
 }
 if(activeMap===MAP_CRATEPILLARS)for(const solid of cratePillarSolids())if(q.x>=solid.x-7&&q.x<=solid.x+solid.w+7&&solid.y>q.y&&solid.y<surface)surface=solid.y;
 return surface-7;
}
function aiChoosePickup(f,o,range){
 if(f.pickupCooldown>0)return null;
 let best=null,bestScore=0;
 for(const q of pickups){
  if(q.life<=0)continue;
  if(activeMap===MAP_SPIKEY){const z=spikeyAIZones();if(q.x>=z.redLeft&&q.x<=z.redRight)continue;}
  if(q.type==='weapon'&&(q.grace>0||(q.ownerLock===f.id&&q.ownerLockTimer>0)))continue;
  const landingY=aiPickupLandingY(q);
  const targetRootY=landingY-50;
  const dx=q.x-f.x,dy=targetRootY-f.y;
  const distance=Math.hypot(dx,dy*.86);
  const opponentDistance=Math.hypot(q.x-o.x,(landingY-(o.y+50))*.72);
  let interest;
  if(!f.weapon)interest=2.0;
  else{
   const candidate=aiWeaponQuality(q.weapon,range);
   const current=aiWeaponQuality(f.weapon,range);
   const upgrade=candidate-current;
   if(upgrade<(f.aiBrain.personality==='aggressive'?.04:f.aiBrain.personality==='chaotic'?.02:.14))continue;
   const pickupBias=f.aiBrain.personality==='aggressive'?1.28:f.aiBrain.personality==='conservative'?.84:f.aiBrain.personality==='chaotic'?1.34:1;
   interest=(.62+upgrade*.9)*pickupBias;
  }
  // A nearby human may win the race, but the AI still contests pickups
  // it can reach quickly rather than abandoning every contested crate.
  const contest=opponentDistance+25<distance?.78:1.08;
  const landingPenalty=q.falling?.90:1.0;
  const stableBonus=q===f.aiBrain.targetPickup?1.12:1;
  const score=interest*contest*landingPenalty*stableBonus/(.78+distance/245);
  if(score>bestScore){
   bestScore=score;
   best={item:q,x:q.x,y:targetRootY,dx,dy,distance,landingY,score};
  }
 }
 return best;
}
function aiProjectileThreat(f){
 let best=null;
 for(const b of bullets){
  if(b.owner===f.id||Math.abs(b.vx)<.1)continue;
  const frames=(f.x-b.x)/b.vx;
  if(frames<0||frames>19)continue;
  const predictedY=b.y+b.vy*frames+.006*frames*frames;
  const vertical=Math.abs(predictedY-(f.y-23));
  if(vertical<47&&(!best||frames<best.frames))best={frames,vertical,from:Math.sign(b.x-f.x)};
 }
 return best;
}
function arenaSolidRects(){
 if(activeMap===MAP_CRATEPILLARS)return platforms.concat(cratePillarSolids());
 if(activeMap===MAP_LASER)return platforms.concat([arenaCrate],boxes);
 if(activeMap===MAP_SPIKEY)return spikeyPlatforms;
 return platforms.concat(boxes);
}
function aiObstacleAhead(f,dir){
 if(!dir)return false;
 const footY=f.y+48;
 return arenaSolidRects().some(obstacle=>{
  const gap=dir>0?obstacle.x-(f.x+14):(f.x-14)-(obstacle.x+obstacle.w);
  return gap>=-5&&gap<78&&footY>obstacle.y-18&&f.y<obstacle.y+obstacle.h+30;
 });
}
function aiHasLineOfSight(f,o){
 if(!o||!o.alive)return false;
 const ax=f.nodes.chest.x+f.dir*8,ay=f.nodes.chest.y-2;
 const bx=o.nodes.chest.x,by=o.nodes.chest.y-2;
 for(const rect of arenaSolidRects()){
  const t=segmentRectTime(ax,ay,bx,by,rect,6);
  if(t>.025&&t<.975)return false;
 }
 return true;
}
function aiLaserRouteRisk(f,targetX,targetY,horizon=1.25){
 const dx=targetX-f.x,dy=targetY-f.y;
 const travel=clamp(Math.max(Math.abs(dx)/235,Math.max(0,-dy)/145),.28,.95);
 const offsets=[[0,-49],[0,-29],[0,-5],[-12,17],[12,17],[0,39]];
 let risk=0,firstHit=Infinity;
 for(let t=0;t<=horizon+.001;t+=.15){
  const progress=clamp(t/travel,0,1);
  const x=lerp(f.x,targetX,progress),y=lerp(f.y,targetY,progress);
  const ray=laserRayAtAngle(arenaLaser.angle+arenaLaser.speed*t);
  const weight=t<.5?1.12:.72;
  for(const [ox,oy] of offsets){
   const d=Math.sqrt(pointSegmentDistanceSq(x+ox,y+oy,ray.x1,ray.y1,ray.x2,ray.y2));
   if(d<38){
    const hit=(38-d)/38;
    risk+=hit*hit*weight;
    if(d<25&&t<firstHit)firstHit=t;
   }
  }
 }
 return{risk,firstHit,travel};
}
function aiLaserEscapePlan(f,b){
 if(activeMap!==MAP_LASER||!f.alive)return null;
 const current=aiLaserRouteRisk(f,f.x,f.y,1.25);
 if(current.risk<1.05)return null;
 const candidates=[];
 const left=ARENA_WALL+42,right=WORLD-ARENA_WALL-42;
 for(const dir of [-1,1]){
  for(const offset of [95,165,235]){
   const x=clamp(f.x+dir*offset,left,right);
   candidates.push({x,y:ARENA_FLOOR-57,platform:false});
  }
 }
 for(const p of platforms){
  const x=clamp(f.x,p.x+28,p.x+p.w-28),y=p.y-57;
  if(Math.abs(x-f.x)<285&&y>=f.y-205&&y<=f.y+105)candidates.push({x,y,platform:true});
 }
 for(const rect of [arenaCrate,...boxes]){
  const x=clamp(f.x,rect.x+18,rect.x+rect.w-18),y=rect.y-57;
  if(Math.abs(x-f.x)<240&&y>=f.y-185&&y<=f.y+90)candidates.push({x,y,platform:true});
 }
 let best=null,bestScore=Infinity;
 for(const candidate of candidates){
  const route=aiLaserRouteRisk(f,candidate.x,candidate.y,1.25);
  const travelCost=Math.abs(candidate.x-f.x)*.0035+Math.abs(candidate.y-f.y)*.0022;
  const platformBonus=candidate.platform?.10:0;
  const score=route.risk+travelCost-platformBonus;
  if(score<bestScore){bestScore=score;best={...candidate,route}}
 }
 if(!best)return null;
 if(bestScore>current.risk*.94&&current.firstHit>.48)return null;
 const dx=best.x-f.x;
 let jump=false,dash=false;
 if(best.y<f.y-24){
  if(f.grounded&&f.jumpCount===0&&b.jumpLock<=0){
   jump=true;b.jumpLock=12;b.doubleJumpWanted=true;b.framesSinceJump=0;
  }else if(!f.grounded&&f.jumpCount===1&&b.doubleJumpWanted&&b.framesSinceJump>=8&&f.y>best.y+16&&b.jumpLock<=0){
   jump=true;b.doubleJumpWanted=false;b.jumpLock=12;
  }
 }
 if(current.firstHit<.34&&f.dashCooldown<=0&&Math.abs(dx)>62)dash=true;
 b.mode='evade laser';b.laserEscapeX=best.x;b.laserEscapeY=best.y;b.laserEscapeTimer=rand(16,27);
 return{left:dx<-18,right:dx>18,jump,dash,block:false,punch:false,kick:false,use:false};
}
function aiCoverPoint(f,o){
 if(!o||!o.weapon||o.weapon==='Katana'||o.weapon==='Lightsaber')return null;
 const low=Math.min(f.x,o.x),high=Math.max(f.x,o.x),lineY=(f.nodes.chest.y+o.nodes.chest.y)*.5;
 let best=null,bestDistance=Infinity;
 for(const rect of arenaSolidRects()){
  if(rect.x+rect.w<low+12||rect.x>high-12)continue;
  if(lineY<rect.y-10||lineY>rect.y+rect.h+10)continue;
  const safeX=o.x>f.x?rect.x-25:rect.x+rect.w+25;
  const distance=Math.abs(safeX-f.x);
  if(distance<bestDistance){bestDistance=distance;best=safeX}
 }
 return bestDistance<230?best:null;
}
function spikeyAIZones(){
 const pair=spikeyActivePair(),safeDir=spikeyArena.activePair===0?1:-1;
 const redLeft=pair[0].x-38,redRight=pair[1].x+pair[1].w+38;
 const safeMin=safeDir>0?redRight+48:ARENA_WALL+40;
 const safeMax=safeDir>0?WORLD-ARENA_WALL-40:redLeft-48;
 const safeTargetX=(safeMin+safeMax)*.5;
 const greenDepth=240;
 const deepGreenBoundary=safeDir>0?redRight+greenDepth:redLeft-greenDepth;
 return{redLeft,redRight,safeDir,safeTargetX,deepGreenBoundary,phase:spikeyArena.phase};
}
function spikeyAIPlan(f,o){
 if(activeMap!==MAP_SPIKEY||!f.aiBrain||spikeyPlatforms.length!==4)return null;
 const b=f.aiBrain,zones=spikeyAIZones(),pair=spikeyActivePair();
 const onGreenSide=zones.safeDir>0?f.x>zones.deepGreenBoundary:f.x<zones.deepGreenBoundary;
 b.spikeyHazardZone={redLeft:zones.redLeft,redRight:zones.redRight,greenSide:zones.safeDir>0?'right':'left',safeTargetX:zones.safeTargetX,phase:zones.phase};
 if(!onGreenSide){
  // First priority is surviving: leave the red drop zone for the green side.
  const dx=zones.safeTargetX-f.x,dir=Math.sign(dx)||zones.safeDir,remaining=Math.abs(dx);
  const standingOnCrusher=f.grounded&&pair.some(p=>f.x>=p.x-22&&f.x<=p.x+p.w+22&&f.y<p.y+14&&f.y>p.y-130);
  const groundJump=standingOnCrusher&&b.jumpLock<=0;
  const airJump=!f.grounded&&f.jumpCount===1&&b.doubleJumpWanted&&b.framesSinceJump>=8&&b.jumpLock<=0;
  const jump=groundJump||airJump;
  if(jump){b.jumpLock=16;if(f.grounded){b.doubleJumpWanted=true;b.framesSinceJump=0}else b.doubleJumpWanted=false}
  const dash=remaining>120&&f.dashCooldown<=0&&(f.grounded||!f.airDashUsed);
  b.spikeyPushTargetId=null;b.spikeyZoneIntent='EVACUATE RED → GREEN SAFE ZONE';
  b.spikeySafeTargetX=zones.safeTargetX;b.targetPickup=null;b.mode='evacuating crusher danger zone';
  return{left:dir<0,right:dir>0,jump,dash,block:false,punch:false,kick:false,use:false};
 }
 // In Classic, bots can deliberately attack other bots from the green side.
 // Stage on the safe side of the opponent, then shove them toward the red zone.
 let pushTarget=null,bestScore=Infinity;
 if(mode==='classic'){
  for(const candidate of players){
   if(!candidate.alive||!candidate.ai||candidate.id===f.id)continue;
   const targetSafeDistance=zones.safeDir>0?candidate.x-zones.redRight:zones.redLeft-candidate.x;
   const selfSafeDistance=zones.safeDir>0?f.x-zones.redRight:zones.redLeft-f.x;
   // Only pursue bots closer to red than this attacker. This gives the
   // push order a clear direction and prevents two bots chasing each other.
   if(targetSafeDistance< -24||targetSafeDistance>780||targetSafeDistance>=selfSafeDistance-18||Math.abs(candidate.y-f.y)>160)continue;
   const stagingX=clamp(candidate.x+zones.safeDir*52,ARENA_WALL+42,WORLD-ARENA_WALL-42);
   const routeDistance=Math.abs(stagingX-f.x);
   const alreadyTargeted=players.filter(p=>p.ai&&p.id!==f.id&&p.alive&&p.aiBrain?.spikeyPushTargetId===candidate.id).length;
   const score=routeDistance+targetSafeDistance*.07+alreadyTargeted*175;
   if(score<bestScore){bestScore=score;pushTarget=candidate}
  }
 }
 if(pushTarget){
  b.spikeyPushTargetId=pushTarget.id;
  b.spikeyZoneIntent='PUSH AI TOWARD RED ZONE';
  b.spikeySafeTargetX=zones.safeTargetX;
  b.targetPickup=null;b.mode='crusher push hunt';
  const pushDirection=-zones.safeDir;
  const stagingX=clamp(pushTarget.x+zones.safeDir*52,ARENA_WALL+42,WORLD-ARENA_WALL-42);
  const approach=stagingX-f.x,gap=Math.abs(pushTarget.x-f.x),verticalGap=Math.abs(pushTarget.y-f.y);
  const moveDir=Math.abs(approach)>13?Math.sign(approach):0;
  if(gap<108&&verticalGap<112){
   if(f.cool.kick<=0&&b.attackPause<=0){
    b.attackPause=15;
    return{left:false,right:false,jump:false,dash:false,block:false,punch:false,kick:true,use:false};
   }
   if(f.cool.punch<=0&&b.attackPause<=0){
    b.attackPause=12;
    return{left:false,right:false,jump:false,dash:false,block:false,punch:true,kick:false,use:false};
   }
   // Keep pressing into the opponent while the melee cooldown recovers.
   return{left:pushDirection<0,right:pushDirection>0,jump:false,dash:false,block:false,punch:false,kick:false,use:false};
  }
  const dash=Math.abs(approach)>105&&f.dashCooldown<=0&&f.grounded;
  return{left:moveDir<0,right:moveDir>0,jump:false,dash,block:false,punch:false,kick:false,use:false};
 }
 b.spikeyPushTargetId=null;
 b.spikeyZoneIntent='GREEN SAFE ZONE';
 return null;
}
function spikeyKeepAIInGreenZone(f,action){
 if(activeMap!==MAP_SPIKEY||!f.aiBrain||spikeyPlatforms.length!==4||!action)return action;
 const zones=spikeyAIZones();
 const moveDir=(action.right?1:0)-(action.left?1:0);
 const tryingToEnterRed=zones.safeDir>0?moveDir<0:moveDir>0;
 const distanceFromRed=zones.safeDir>0?f.x-zones.redRight:zones.redLeft-f.x;
 // This is an AI steering rule, not a solid wall: it redirects decisions
 // back toward green whenever a bot approaches the red-zone boundary.
 if(tryingToEnterRed&&distanceFromRed<330){
  action={...action,left:zones.safeDir<0,right:zones.safeDir>0};
  f.aiBrain.spikeyZoneIntent='HOLD GREEN SAFE ZONE';
 }
 return action;
}
function middleBallAIPlan(f,o){
 if(activeMap!==MAP_MIDDLEBALL||!f.aiBrain)return null;
 const b=f.aiBrain,ball=middleBallPose();
 const leftPit=f.x<MIDDLEBALL_GROUND_START,rightPit=f.x>MIDDLEBALL_GROUND_END;
 if(leftPit||rightPit){
  const side=leftPit?-1:1,wall=fighterWallSide(f);
  let moveDir=side,jump=false,dash=false;
  if(wall===side&&f.wallJumpCooldown<=0&&b.jumpLock<=0){
   // Press into the boundary while jumping so the existing wall-jump fires.
   moveDir=side;jump=true;b.jumpLock=17;
  }else if(wall===side&&f.wallJumpCooldown>0){
   moveDir=-side;
  }else if(!f.grounded&&!f.airDashUsed&&f.dashCooldown<=0&&wall!==side){
   dash=true;
  }
  b.targetPickup=null;b.mode='recovering from arena drop';
  b.middleBallIntent='REACH WALL → WALL JUMP → RETURN';
  return{left:moveDir<0,right:moveDir>0,jump,dash,block:false,punch:false,kick:false,use:false};
 }
 // The ledges are hazards even before a fighter actually falls off them.
 if(f.x<MIDDLEBALL_GROUND_START+92||f.x>MIDDLEBALL_GROUND_END-92){
  const moveDir=f.x<MIDDLEBALL_GROUND_START+92?1:-1;
  b.middleBallIntent='AVOID THE DROP';
  return{left:moveDir<0,right:moveDir>0,jump:false,dash:false,block:false,punch:false,kick:false,use:false};
 }
 const opponent=o&&o.alive;
 const across=opponent&&(f.x-ball.x)*(o.x-ball.x)<0;
 const distance=Math.hypot(f.x-ball.x,(f.y-18)-ball.y);
 const ballSpeed=Math.hypot(ball.vx,ball.vy);
 const danger=distance<MIDDLEBALL_OUTER+142||(ballSpeed>1.7&&distance<MIDDLEBALL_OUTER+185);
 const crossing=across&&Math.abs(f.x-ball.x)<330;
 if(!danger&&!crossing)return null;
 let moveDir=across?(Math.sign(o.x-f.x)||f.dir):Math.sign(f.x-ball.x);
 if(!moveDir)moveDir=f.dir||1;
 if(danger&&!across){
  if(moveDir<0&&f.x<MIDDLEBALL_GROUND_START+135)moveDir=1;
  if(moveDir>0&&f.x>MIDDLEBALL_GROUND_END-135)moveDir=-1;
 }
 let jump=false,dash=false;
 if(f.grounded&&f.jumpCount===0&&b.jumpLock<=0){
  jump=true;b.jumpLock=14;b.doubleJumpWanted=true;b.framesSinceJump=0;
 }else if(!f.grounded&&f.jumpCount===1&&b.doubleJumpWanted&&b.framesSinceJump>=8&&
          Math.abs(f.x-ball.x)<188&&b.jumpLock<=0){
  jump=true;b.doubleJumpWanted=false;b.jumpLock=14;
 }
 if(!f.grounded&&!f.airDashUsed&&f.dashCooldown<=0&&Math.abs(f.x-ball.x)<132)dash=true;
 b.targetPickup=null;
 b.mode=across?'vaulting over central spike ball':'evading swinging spike ball';
 b.middleBallIntent=across?'DOUBLE JUMP + DASH OVER ORB':'KEEP CLEAR OF SPIKES';
 return{left:moveDir<0,right:moveDir>0,jump,dash,block:false,punch:false,kick:false,use:false};
}




function cratePillarSupportSurfaces(){
 const surfaces=[];
 for(const pillar of cratePillars){
  for(const block of pillar.blocks)if(!block.broken)surfaces.push({x:block.x,y:block.y,w:block.w,h:block.h,pillarId:pillar.id,kind:'crate'});
  surfaces.push({x:pillar.base.x,y:pillar.base.y,w:pillar.base.w,h:pillar.base.h,pillarId:pillar.id,kind:'base'});
 }
 return surfaces;
}
function cratePillarCurrentSupport(f){
 const surfaces=cratePillarSupportSurfaces();
 const feet=[f.nodes.footL,f.nodes.footR].filter(foot=>foot.contact&&Number.isFinite(foot.surfaceY));
 for(const foot of feet){
  const match=surfaces.find(surface=>Math.abs(surface.y-foot.surfaceY)<3&&foot.x>=surface.x+4&&foot.x<=surface.x+surface.w-4);
  if(match)return match;
 }
 const expectedY=f.y+57;
 return surfaces.filter(surface=>f.x>=surface.x+12&&f.x<=surface.x+surface.w-12)
  .sort((a,b)=>Math.abs(a.y-expectedY)-Math.abs(b.y-expectedY))
  .find(surface=>Math.abs(surface.y-expectedY)<42)||null;
}
function cratePillarTopSurface(pillar){
 if(!pillar)return null;
 const blocks=pillar.blocks.filter(block=>!block.broken).sort((a,b)=>a.y-b.y);
 return blocks[0]||pillar.base;
}
function cratePillarRouteIsReasonable(f,targetPillar){
 const source=cratePillarCurrentSupport(f)||cratePillarTopSurface(cratePillars.find(p=>p.id===f.pillarId));
 const target=cratePillarTopSurface(targetPillar);
 if(!source||!target)return false;
 if(source.pillarId===targetPillar.id)return true;
 const dir=Math.sign((target.x+target.w*.5)-f.x)||1;
 const gap=dir>0?Math.max(0,target.x-(source.x+source.w)):Math.max(0,source.x-(target.x+target.w));
 let reach=f.dashCooldown<=0&&(f.grounded||!f.airDashUsed)?620:(f.airDashUsed?340:430);
 const heightDelta=target.y-source.y;
 if(heightDelta< -90)reach-=clamp(Math.abs(heightDelta)*.42,35,150);
 else if(heightDelta>130)reach+=clamp(heightDelta*.18,20,85);
 const personality=f.aiBrain?.personality||'balanced';
 const riskFactor=personality==='aggressive'?1.12:personality==='chaotic'?1.18:personality==='conservative'?.78:1;
 f.aiBrain.voidRouteRisk=clamp(gap/Math.max(1,reach*riskFactor),0,2);
 return gap<=reach*riskFactor;
}

function cratePillarPredictLanding(f,controls,options={}){
 const surfaces=cratePillarSupportSurfaces();
 if(!surfaces.length)return null;
 const pelvis=f.nodes.pelvis,brain=f.aiBrain||{};
 let x=f.x,y=f.y,vx=pelvis.x-pelvis.px,vy=pelvis.y-pelvis.py;
 const targetX=Number.isFinite(options.targetX)?options.targetX:null;
 const initialDir=(controls.right?1:0)-(controls.left?1:0);
 const dashReady=f.dashCooldown<=0&&(f.grounded||!f.airDashUsed);
 const useDash=f.dashTimer>0||(controls.dash&&dashReady)||(options.tryDash&&dashReady);
 const dashDir=targetX!==null?Math.sign(targetX-f.x)||f.dir||1:initialDir||f.dir||Math.sign(vx)||1;
 const dashFrames=f.dashTimer>0?f.dashTimer:useDash?TUNE.dashDuration:0;
 const startsDash=f.dashTimer<=0&&useDash&&(controls.dash||options.tryDash);
 if(startsDash)vx=dashDir*TUNE.dashSpeed;
 const firstJump=f.grounded&&controls.jump;
 const canDouble=f.jumpCount===1&&brain.doubleJumpWanted;
 const useDouble=(controls.jump&&!f.grounded&&canDouble)||(options.tryDoubleJump&&canDouble)||(firstJump&&options.tryDoubleJump);
 const doubleFrame=useDouble?(firstJump?Math.max(0,brain.jumpLock||17):controls.jump?0:Math.max(0,brain.jumpLock||0)):Infinity;
 if(firstJump)vy=-TUNE.jumpVelocity;
 for(let frame=0;frame<112;frame++){
  let moveDir=initialDir;
  if(targetX!==null&&frame>=dashFrames){
   const dx=targetX-x;
   const desiredSpeed=clamp(dx*.065,-4.4,4.4);
   const steering=desiredSpeed-vx;
   moveDir=Math.abs(steering)>.38?Math.sign(steering):0;
  }
  if(frame===doubleFrame)vy=clamp(vy-TUNE.doubleJumpVelocity,-13.6,-7.8);
  if(frame<dashFrames){
   vx=lerp(vx,dashDir*TUNE.dashSpeed,.82)*TUNE.damping;
   if(frame===dashFrames-1)vx=Math.sign(vx)*Math.min(Math.abs(vx),TUNE.dashBrakeSpeed)*TUNE.damping;
  }else{
   if(moveDir)vx+=moveDir*TUNE.airControl;
   else vx*=.985;
   vx=clamp(vx,-13.2,13.2)*TUNE.damping;
  }
  const previousY=y;
  vy=vy*TUNE.verticalDamping+TUNE.gravity;
  x+=vx;y+=vy;
  if(frame<2||vy<0)continue;
  for(const surface of surfaces){
   const landingRootY=surface.y-57;
   if(previousY<=landingRootY+2&&y>=landingRootY&&
      x>=surface.x+20&&x<=surface.x+surface.w-20){
    return{surface,x,y,frames:frame+1,usedDouble:useDouble,usedDash:useDash};
   }
  }
 }
 return null;
}
function cratePillarNearestLanding(f,direction=0){
 const surfaces=cratePillarSupportSurfaces();
 let best=null,bestScore=Infinity;
 const vx=f.nodes.pelvis.x-f.nodes.pelvis.px;
 const projectedX=f.x+clamp(vx*16,-280,280);
 for(const surface of surfaces){
  const center=surface.x+surface.w*.5,dx=center-projectedX;
  if(direction&&Math.sign(dx)!==direction&&Math.abs(dx)>55)continue;
  const vertical=Math.max(0,surface.y-57-f.y);
  const score=Math.abs(dx)+vertical*.62+(surface.kind==='base'?0:14);
  if(score<bestScore){bestScore=score;best=surface}
 }
 return best;
}


function greeneryGapHazardAwareness(f,controls){
 if(!f.ai||!f.aiBrain||activeMap!==MAP_GREENERY)return;
 const brain=f.aiBrain,direction=(controls.right?1:0)-(controls.left?1:0);
 const support=platforms.find(p=>f.x>=p.x-12&&f.x<=p.x+p.w+12&&Math.abs((f.y+56)-p.y)<30);
 if(support&&direction){
  const edge=direction>0?support.x+support.w-f.x:f.x-support.x;brain.voidEdgeDistance=Math.max(0,edge);
  if(edge<38){
   if(!controls.jump&&f.jumpCount===0&&brain.jumpLock<=0){controls.jump=true;brain.jumpLock=16;brain.doubleJumpWanted=true;brain.framesSinceJump=0}
   if(edge<21&&f.dashCooldown<=0&&!f.airDashUsed)controls.dash=true;
   brain.voidAwareness='jumping across gap';
  }
 }
 if(f.grounded)return;
 const fallSpeed=f.y-(f.nodes.pelvis.py||f.y);let target=null,targetScore=Infinity;
 for(const p of platforms){
  const dx=direction>0?Math.max(0,p.x-f.x):direction<0?Math.max(0,f.x-(p.x+p.w)):Math.max(0,Math.abs((p.x+p.w/2)-f.x)-p.w/2);
  const above=Math.max(0,f.y-p.y);if(above>245)continue;const score=dx+above*.8;if(score<targetScore){target=p;targetScore=score}
 }
 if(target&&(!support||fallSpeed>0.4||f.y>target.y-35)){
  const landingX=clamp(f.x,target.x+38,target.x+target.w-38);
  if(Math.abs(landingX-f.x)>12){controls.left=landingX<f.x;controls.right=landingX>f.x}
  brain.voidAwareness='steering to island';
 }
 const wallSide=typeof fighterWallSide==='function'?fighterWallSide(f):0;
 if(wallSide&&fallSpeed>-.5&&f.wallJumpCooldown<=0){controls.left=wallSide<0;controls.right=wallSide>0;controls.jump=true;brain.jumpLock=16;brain.voidAwareness='wall-jumping to safety'}
 else if(f.y>H-4&&target&&f.jumpCount===1&&!controls.jump&&brain.jumpLock<=0){controls.jump=true;brain.jumpLock=16;brain.voidAwareness='midair recovery'}
}
function cratePillarHazardAwareness(f,controls){
 if(!f.ai||!f.aiBrain||activeMap!==MAP_CRATEPILLARS)return;
 const brain=f.aiBrain,personality=brain.personality||'balanced';
 const direction=(controls.right?1:0)-(controls.left?1:0);
 const committed=['weapon hunt','starting pillar raid','raiding enemy pillar','sabotaging enemy pillar'].includes(brain.mode);
 const support=f.grounded?cratePillarCurrentSupport(f):null;
 if(support&&direction){
  const pillar=cratePillars.find(item=>item.id===support.pillarId);
  let safeLeft=pillar?pillar.base.x:support.x,safeRight=pillar?pillar.base.x+pillar.base.w:support.x+support.w;
  if(pillar)for(const block of pillar.blocks)if(!block.broken){
   safeLeft=Math.min(safeLeft,block.x);safeRight=Math.max(safeRight,block.x+block.w);
  }
  const edge=direction>0?safeRight-f.x:f.x-safeLeft;
  brain.voidEdgeDistance=Math.max(0,edge);
  if(edge<22){
   if(committed||personality==='aggressive'||personality==='chaotic'){
    if(!controls.jump&&f.jumpCount===0&&brain.jumpLock<=0){
     controls.jump=true;brain.jumpLock=17;brain.doubleJumpWanted=true;brain.framesSinceJump=0;
    }
    if(edge<14&&f.dashCooldown<=0&&!f.airDashUsed)controls.dash=true;
    brain.voidAwareness='void edge: jump';
   }else{
    if(direction>0)controls.right=false;else controls.left=false;
    brain.voidAwareness='void edge: holding position';brain.mode='avoiding void';
   }
  }else brain.voidAwareness='safe platform';
 }
 if(f.grounded)return;

 const targetX=Number.isFinite(brain.pillarRouteTargetX)?brain.pillarRouteTargetX:undefined;
 const landing=cratePillarPredictLanding(f,controls,{targetX});
 if(landing){
  brain.voidAwareness='landing predicted';brain.voidLandingPillarId=landing.surface.pillarId;
  return;
 }
 const rescue=cratePillarPredictLanding(f,controls,{tryDoubleJump:true,tryDash:true,targetX});
 if(rescue){
  if(rescue.usedDouble&&!controls.jump&&f.jumpCount===1&&brain.doubleJumpWanted&&brain.jumpLock<=0){
   controls.jump=true;brain.jumpLock=18;brain.doubleJumpWanted=false;
  }
  if(rescue.usedDash&&!controls.dash&&f.dashCooldown<=0&&!f.airDashUsed)controls.dash=true;
  brain.voidAwareness='midair recovery';brain.voidLandingPillarId=rescue.surface.pillarId;
  return;
 }
 const horizontal=Math.sign(direction||f.nodes.pelvis.x-f.nodes.pelvis.px||f.dir);
 const fallback=cratePillarNearestLanding(f,horizontal);
 if(fallback){
  const fallbackX=fallback.x+fallback.w*.5,dx=fallbackX-f.x;
  controls.left=dx< -16;controls.right=dx>16;
  if(f.jumpCount===1&&brain.doubleJumpWanted&&brain.jumpLock<=0){controls.jump=true;brain.jumpLock=18;brain.doubleJumpWanted=false}
  else if(f.dashCooldown<=0&&!f.airDashUsed)controls.dash=true;
  brain.voidLandingPillarId=fallback.pillarId;brain.voidAwareness='recovering toward platform';
 }else{
  brain.voidAwareness='no safe landing';controls.punch=false;controls.kick=false;
  if(f.jumpCount===1&&brain.doubleJumpWanted&&brain.jumpLock<=0){controls.jump=true;brain.jumpLock=18;brain.doubleJumpWanted=false}
  if(f.dashCooldown<=0&&!f.airDashUsed)controls.dash=true;
 }
}
function cratePillarTravel(f,b,targetX,targetY=f.y){
 const dx=targetX-f.x,gap=Math.abs(dx);
 b.pillarRouteTargetX=targetX;
 const vx=f.nodes.pelvis.x-f.nodes.pelvis.px;
 const maxSpeed=f.grounded?8.2:4.4;
 const desiredSpeed=clamp(dx*.065,-maxSpeed,maxSpeed);
 const steering=desiredSpeed-vx;
 const moveDir=Math.abs(steering)>.38?Math.sign(steering):0;
 let jump=false,dash=false;
 if(gap>112&&f.grounded&&b.jumpLock<=0){
  jump=true;b.jumpLock=17;b.doubleJumpWanted=true;b.framesSinceJump=0;
 }else if(!f.grounded&&f.jumpCount===1&&b.doubleJumpWanted&&b.framesSinceJump>=9&&b.jumpLock<=0&&gap>82){
  jump=true;b.doubleJumpWanted=false;b.jumpLock=16;
 }
 if(gap>170&&f.dashCooldown<=0&&(f.grounded||!f.airDashUsed))dash=true;
 return{left:moveDir<0,right:moveDir>0,jump,dash};
}
function cratePillarAIPlan(f,o){
 if(activeMap!==MAP_CRATEPILLARS||!f.aiBrain||!o||!o.alive)return null;
 const b=f.aiBrain,personality=b.personality||'balanced';
 b.pillarRouteTargetX=null;
 const own=cratePillars.find(p=>p.id===f.pillarId)||cratePillars.reduce((best,p)=>!best||Math.abs(p.center-f.x)<Math.abs(best.center-f.x)?p:best,null);
 if(!own)return null;
 const opponents=players.filter(p=>p.alive&&p.id!==f.id);
 const targetP=cratePillars.find(p=>p.ownerId===o.id&&!p.collapsed)||cratePillars
  .filter(p=>p.ownerId!==f.id&&!p.collapsed)
  .sort((a,b)=>Math.abs(a.center-f.x)-Math.abs(b.center-f.x))[0]||null;
 const firearm=['Pistol','Assault Rifle','Snake Launcher','RPG','Sawed-Off Shotgun','Sniper'].includes(f.weapon);
 const threat=aiProjectileThreat(f),threatened=!!threat&&threat.frames<10;
 if(b.pillarRaidCooldown==null)b.pillarRaidCooldown=rand(25,75);
 b.pillarRaidCooldown=Math.max(0,b.pillarRaidCooldown-1);

 // Pickups are the first priority whenever a bot is unarmed. Armed bots still
 // pursue upgrades through the normal weapon-quality selector.
 const rangeToTarget=Math.abs(o.x-f.x);
 const pickup=aiChoosePickup(f,o,rangeToTarget);
 const pickupLimit=personality==='aggressive'?WORLD:personality==='chaotic'?WORLD:personality==='conservative'?WORLD*.78:WORLD*.9;
 const pickupPillar=pickup?cratePillars.find(p=>pickup.item.x>=p.base.x-8&&pickup.item.x<=p.base.x+p.base.w+8):null;
 const pickupRouteSafe=!!pickupPillar&&cratePillarRouteIsReasonable(f,pickupPillar);
 const wantsPickup=!!pickup&&pickupRouteSafe&&(!f.weapon||pickup.distance<pickupLimit);
 if(wantsPickup){
  b.targetPickup=pickup.item;b.pillarAimId=null;b.pillarAimX=null;b.pillarAimY=null;
  b.pillarRaidTargetId=null;b.pillarRaidTimer=0;
  b.mode='weapon hunt';
  const travel=cratePillarTravel(f,b,pickup.x,pickup.y);
  return{...travel,block:threatened&&threat.frames<7,punch:false,kick:false,use:false};
 }
 b.targetPickup=null;

 // Stop raids when the target is gone, the target tower falls, or the raid timer expires.
 if(b.pillarRaidTargetId!=null){
  b.pillarRaidTimer=Math.max(0,(b.pillarRaidTimer||0)-1);
  const raidTarget=players.find(p=>p.id===b.pillarRaidTargetId&&p.alive);
  const raidPillar=raidTarget?cratePillars.find(p=>p.ownerId===raidTarget.id&&!p.collapsed):null;
  if(!raidTarget||!raidPillar||b.pillarRaidTimer<=0||!cratePillarRouteIsReasonable(f,raidPillar)){
   b.pillarRaidTargetId=null;b.pillarRaidTimer=0;b.pillarRaidCooldown=rand(190,330);
  }else{
   b.pillarAimId=null;b.pillarAimX=null;b.pillarAimY=null;
   const gap=raidPillar.center-f.x,remaining=Math.abs(gap);
   if(remaining>118){
    const travel=cratePillarTravel(f,b,raidPillar.center,raidPillar.base.y-245);
    b.mode='raiding enemy pillar';
    return{...travel,block:threatened&&threat.frames<7,punch:false,kick:false,use:false};
   }
   b.mode='sabotaging enemy pillar';
   const close=Math.abs(raidTarget.x-f.x),vertical=Math.abs(raidTarget.y-f.y);
   return{
    left:close>62&&raidTarget.x<f.x,right:close>62&&raidTarget.x>f.x,
    jump:vertical>45&&!f.grounded&&f.jumpCount===1&&b.doubleJumpWanted&&b.framesSinceJump>10,
    dash:false,block:threatened,
    punch:f.cool.punch<=1&&(close<112||Math.abs(f.x-raidPillar.center)<72),
    kick:f.cool.kick<=1&&(close<132||Math.abs(f.x-raidPillar.center)<72)&&Math.random()<.52,
    use:!!f.weapon&&f.cool.weapon<=1&&close<190
   };
  }
 }

 // Aggressive bots actively raid unarmed; chaotic bots do so fairly often.
 // Conservative bots usually hold their tower, with balanced bots in between.
 const raidChance=personality==='aggressive'?.0105:personality==='chaotic'?.0075:personality==='conservative'?.00015:.0018;
 if(!firearm&&targetP&&cratePillarRouteIsReasonable(f,targetP)&&b.pillarRaidCooldown<=0&&b.pillarRaidTargetId==null&&opponents.length&&Math.random()<raidChance){
  b.pillarRaidTargetId=o.id;b.pillarRaidTimer=rand(540,780);
  b.pillarAimId=null;b.pillarAimX=null;b.pillarAimY=null;
  const travel=cratePillarTravel(f,b,targetP.center,targetP.base.y-245);
  b.mode='starting pillar raid';
  return{...travel,block:threatened,punch:false,kick:false,use:false};
 }

 // Armed bots fire at the weakest surviving enemy crate from their own tower.
 if(firearm&&targetP){
  const targets=targetP.blocks.filter(block=>!block.broken);
  const aimBlock=targets.reduce((best,block)=>!best||block.integrity<best.integrity?block:best,null);
  if(aimBlock){
   b.pillarAimId=targetP.id;b.pillarAimX=aimBlock.x+aimBlock.w*.5;b.pillarAimY=aimBlock.y+aimBlock.h*.52;
   if(f.weapon==='Sniper')setSniperAimAtPoint(f,b.pillarAimX,b.pillarAimY);
   b.mode='sabotaging enemy crates';
   const range=Math.abs(b.pillarAimX-f.x);
   const maxRange=f.weapon==='Sniper'?TUNE.sniperMaxRange:f.weapon==='RPG'?720:f.weapon==='Assault Rifle'?720:f.weapon==='Snake Launcher'?650:f.weapon==='Sawed-Off Shotgun'?265:760;
   const edgeMove=range>maxRange-35?Math.sign(b.pillarAimX-f.x):0;
   return{left:edgeMove<0,right:edgeMove>0,jump:false,dash:false,block:threatened&&threat.frames<7,
    punch:false,kick:false,use:range<maxRange&&f.cool.weapon<=1&&Math.random()<.92};
  }
 }
 b.pillarAimId=null;b.pillarAimX=null;b.pillarAimY=null;

 // Conservative personalities defend their own pillar. If an enemy lands
 // beside them they fight; otherwise they keep their footing and watch.
 const homeX=own.collapsed?own.base.x+own.base.w*.5:own.center;
 const moveDir=Math.abs(homeX-f.x)>25?Math.sign(homeX-f.x):0;
 const range=Math.abs(o.x-f.x),vertical=Math.abs(o.y-f.y),close=range<190&&vertical<155;
 if(close){
  b.mode='defending own pillar';
  const approach=personality==='conservative'&&range>100?0:(range>76?Math.sign(o.x-f.x):0);
  return{left:approach<0,right:approach>0,jump:vertical>45&&f.grounded&&b.jumpLock<=0,
   dash:range>145&&f.dashCooldown<=0,block:threatened,
   punch:range<112&&vertical<115&&f.cool.punch<=1,
   kick:range<138&&vertical<120&&f.cool.kick<=1&&Math.random()<.45,
   use:!!f.weapon&&f.cool.weapon<=1&&range<190};
 }
 b.mode='defending own crates';
 return{left:personality==='conservative'?false:moveDir<0,right:personality==='conservative'?false:moveDir>0,
  jump:false,dash:false,block:threatened&&threat.frames<7,punch:false,kick:false,use:false};
}
function aiThink(f,o){
 const b=f.aiBrain, idle={left:false,right:false,jump:false,dash:false,block:false,punch:false,kick:false,use:false,fastFall:false};
 if(!b||!o||!o.alive)return idle;
 b.age++;
 if(b.strafeTimer>0)b.strafeTimer--;
 if(b.repositionTimer>0)b.repositionTimer--;
 if(b.blockTimer>0)b.blockTimer--;
 if(b.guardCooldown>0)b.guardCooldown--;
 if(b.jumpLock>0)b.jumpLock--;
 if(b.attackPause>0)b.attackPause--;
 if(b.combatChainCooldown>0)b.combatChainCooldown--;
 if(b.airPunchCooldown>0)b.airPunchCooldown--;
 if(b.wallChainCooldown>0)b.wallChainCooldown--;
 if(b.hopTimer>0)b.hopTimer--;
 if(b.retaliateTimer>0)b.retaliateTimer--;else b.retaliateId=null;
 if(!f.grounded)b.framesSinceJump++;else{b.framesSinceJump=0;b.doubleJumpWanted=false}
 if(b.strafeTimer<=0){b.strafeSign=Math.random()<.5?-1:1;b.strafeTimer=b.personality==='chaotic'?rand(24,58):rand(42,105)}
 if(b.moodTimer<=0){
  const roll=Math.random();
  if(b.personality==='chaotic'){
   b.mood=roll<.28?'rush':roll<.49?'flank':roll<.66?'scavenge':roll<.82?'retreat':'scramble';b.moodTimer=rand(48,118);
  }else if(b.personality==='aggressive'){
   b.mood=roll<.72?'hunt':roll<.9?'flank':'scavenge';b.moodTimer=rand(85,160);
  }else if(b.personality==='conservative'){
   b.mood=roll<.48?'kite':roll<.82?'cover':'counter';b.moodTimer=rand(105,190);
  }else{
   b.mood=roll<.45?'hunt':roll<.72?'flank':'scavenge';b.moodTimer=rand(75,145);
  }
 }else b.moodTimer--;
 const madPlan=madBallAIPlan(f,o);if(madPlan)return madPlan;
 const middlePlan=middleBallAIPlan(f,o);if(middlePlan)return middlePlan;
 const laserPlan=aiLaserEscapePlan(f,b);if(laserPlan)return laserPlan;
 const spikeyPlan=spikeyAIPlan(f,o);if(spikeyPlan)return spikeyPlan;
 const pillarPlan=cratePillarAIPlan(f,o);if(pillarPlan)return pillarPlan;

 const dx=o.x-f.x,dist=Math.abs(dx),toward=Math.sign(dx)||f.dir||1,dy=o.y-f.y;
 const isRanged=f.weapon==='Pistol'||f.weapon==='Assault Rifle'||f.weapon==='Snake Launcher'||f.weapon==='Sawed-Off Shotgun'||f.weapon==='RPG'||f.weapon==='Sniper';
 const katana=f.weapon==='Katana',lightsaber=f.weapon==='Lightsaber',aggressive=b.personality==='aggressive',calm=b.personality==='conservative',chaotic=b.personality==='chaotic';
 const minRange=!f.weapon?42:f.weapon==='Sniper'?190:f.weapon==='Sawed-Off Shotgun'?38:f.weapon==='Assault Rifle'?100:f.weapon==='Snake Launcher'?125:f.weapon==='RPG'?145:f.weapon==='Pistol'?90:lightsaber?34:38;
 const maxRange=!f.weapon?100:f.weapon==='Sniper'?TUNE.sniperMaxRange:f.weapon==='Sawed-Off Shotgun'?205:f.weapon==='Assault Rifle'?520:f.weapon==='Snake Launcher'?455:f.weapon==='RPG'?640:f.weapon==='Pistol'?390:lightsaber?132:112;
 const enemyAttacking=o.attack.punch>0||o.attack.kick>0||o.attack.katana>0||o.attack.lightsaber>0;
 const projectile=aiProjectileThreat(f);
 const incomingMelee=enemyAttacking&&dist<125&&Math.abs(dy)<82;
 const imminentMelee=incomingMelee&&((o.attack.punch>=8&&o.attack.punch<=19)||(o.attack.kick>=9&&o.attack.kick<=20)||(o.attack.katana>=8&&o.attack.katana<=18)||(o.attack.lightsaber>=7&&o.attack.lightsaber<=17));
 if(imminentMelee&&dist<112&&b.blockTimer<=0&&b.guardCooldown<=0){
  const readChance=calm?.68:aggressive?.30:chaotic?.22:(f.health<o.health?.58:.43);
  if(Math.random()<readChance)b.blockTimer=rand(3,6);
  b.guardCooldown=calm?rand(36,52):rand(42,64);
 }
 if(projectile&&projectile.frames>=9&&projectile.frames<14&&projectile.from===f.dir&&b.blockTimer<=0&&Math.random()<(calm?.55:.23))b.blockTimer=3;

 const pickup=aiChoosePickup(f,o,dist);
 const danger=dist<110&&(o.weapon==='Katana'||o.weapon==='Lightsaber'||enemyAttacking||o.health>f.health+35);
 const lootLimit=aggressive?250:calm?150:chaotic?275:205;
 const lootCommit=!!pickup&&(!f.weapon||pickup.distance<lootLimit||(chaotic&&b.mood==='scavenge'))&&!danger;
 let moveDir=0,jump=false,dash=false,block=b.blockTimer>0,punch=false,kick=false,use=false,fastFall=false,desiredJumpY=null;
 if(projectile&&projectile.frames<11&&!incomingMelee){
  b.blockTimer=0;block=false;moveDir=-(projectile.from||toward);
  if(f.grounded&&f.dashCooldown<=0&&projectile.frames<6)dash=true;
  else if(f.grounded&&b.jumpLock<=0){jump=true;b.jumpLock=15}
  b.mode='dodge projectile';
 }else if(lootCommit){
  b.mode='weapon hunt';b.targetPickup=pickup.item;
  const gap=pickup.x-f.x;moveDir=Math.abs(gap)>15?Math.sign(gap):0;desiredJumpY=pickup.y;
  const needsHeight=pickup.y<f.y-43;
  if(needsHeight&&Math.abs(gap)<250){
   if(f.grounded&&f.jumpCount===0&&b.jumpLock<=0){jump=true;b.jumpLock=12;b.doubleJumpWanted=true;b.framesSinceJump=0}
   else if(!f.grounded&&f.jumpCount===1&&b.doubleJumpWanted&&b.framesSinceJump>=8&&f.y>pickup.y+16&&b.jumpLock<=0){jump=true;b.doubleJumpWanted=false;b.jumpLock=12}
  }
  if(Math.abs(gap)>130&&Math.abs(gap)<430&&f.grounded&&f.dashCooldown<=0&&Math.abs(pickup.dy)<190)dash=true;
 }else{
  b.targetPickup=null;b.mode='combat';f.dir=toward;
  if(f.weapon==='Sniper')setSniperAimAtTarget(f,o);
  const idealRange=f.weapon==='Sniper'?(aggressive?390:calm?610:chaotic?360:490):f.weapon==='RPG'?(aggressive?285:calm?355:chaotic?260:315):f.weapon==='Assault Rifle'?(aggressive?190:calm?285:chaotic?225:245):
   f.weapon==='Pistol'?(aggressive?145:calm?245:190):
   f.weapon==='Snake Launcher'?(aggressive?180:calm?255:205):f.weapon==='Sawed-Off Shotgun'?105:lightsaber?76:katana?62:57;
  if(aggressive){
   if(!f.weapon)moveDir=dist>36?toward:0;
   else if(dist>idealRange+95)moveDir=toward;
   else if(dist<70&&f.weapon!=='Sawed-Off Shotgun')moveDir=toward;
   else if(dist<idealRange-110&&dist>95)moveDir=-toward;
   else if(b.mood==='flank'&&b.repositionTimer<=0){moveDir=b.strafeSign;b.repositionTimer=rand(14,28)}
  }else if(calm){
   if(dist<idealRange-40)moveDir=-toward;
   else if(dist>idealRange+65)moveDir=toward;
   else if(b.mood==='cover')moveDir=0;
   else if(b.strafeTimer%65<16)moveDir=b.strafeSign;
  }else if(chaotic){
   if(b.mood==='rush')moveDir=dist>32?toward:0;
   else if(b.mood==='flank')moveDir=dist>180?toward:b.strafeSign;
   else if(b.mood==='retreat')moveDir=-toward;
   else if(b.mood==='scramble')moveDir=Math.random()<.58?toward:b.strafeSign;
   else if(b.mood==='scavenge')moveDir=pickup&&pickup.distance<320?Math.sign(pickup.x-f.x):dist>idealRange+45?toward:b.strafeSign;
  }else{
   if(dist<minRange+12)moveDir=-toward;
   else if(dist>idealRange+75)moveDir=toward;
   else if(b.repositionTimer>0)moveDir=b.repositionDir;
   else if(b.strafeTimer%80<14)moveDir=b.strafeSign;
  }

  const lineOfSight=aiHasLineOfSight(f,o);
  if(o.block&&dist<128){
   if(!isRanged&&!katana&&!lightsaber&&dist<104&&f.cool.kick<=1&&b.attackPause<=0&&Math.random()<(aggressive?.78:calm?.62:.88)){
    kick=true;b.attackPause=chaotic?rand(14,25):rand(22,38);
   }else if(dist<90&&(!isRanged||!lineOfSight))moveDir=chaotic&&Math.random()<.4?b.strafeSign:-toward;
  }else if(!f.weapon){
   if(dist>=30&&dist<=96&&f.cool.punch<=1&&b.attackPause<=0&&(!calm||dist<75)){
    punch=true;b.attackPause=aggressive?rand(10,19):calm?rand(34,52):chaotic?rand(8,25):rand(18,32);
   }else if(dist>43&&dist<=112&&f.cool.kick<=1&&b.attackPause<=0&&(aggressive||chaotic||f.health<58||o.attack.punch>0||Math.random()<.035)){
    kick=true;b.attackPause=aggressive?rand(18,30):chaotic?rand(14,34):rand(30,48);
   }
  }else if(katana||lightsaber){
   const bladeRange=lightsaber?132:115;
   if(dist>=30&&dist<=bladeRange&&f.cool.weapon<=1&&(!o.block||Math.random()<.18))use=true;
  }else if(isRanged){
   const maxShot=f.weapon==='Sniper'?TUNE.sniperMaxRange:f.weapon==='Sawed-Off Shotgun'?220:f.weapon==='Assault Rifle'?570:f.weapon==='Snake Launcher'?510:f.weapon==='RPG'?640:440;
   const minShot=f.weapon==='Sniper'?180:f.weapon==='Sawed-Off Shotgun'?24:f.weapon==='RPG'?125:42,sameLevel=Math.abs(dy)<(f.weapon==='Sniper'?250:f.weapon==='RPG'?220:155);
   if(dist>minShot&&dist<maxShot&&sameLevel&&lineOfSight){
    if(f.weapon==='Assault Rifle')use=true;
    else if(f.cool.weapon<=1)use=true;
   }else if(Math.abs(dy)>72&&f.grounded&&b.jumpLock<=0&&dist<300&&Math.random()<(calm?.24:.42)){
    jump=true;b.jumpLock=16;b.doubleJumpWanted=dy< -55;
   }else if(!lineOfSight&&dist<360&&b.mood!=='cover'){
    const coverX=aiCoverPoint(f,o);
    if(coverX!==null)moveDir=Math.abs(coverX-f.x)>18?Math.sign(coverX-f.x):b.strafeSign;
    else if(f.grounded&&b.jumpLock<=0&&Math.random()<.16){jump=true;b.jumpLock=16}
   }
  }
  if(imminentMelee&&dist<112){
   if(calm||f.health<o.health+25||dist<64)block=true;
   else if(f.grounded&&b.jumpLock<=0&&Math.random()<(chaotic?.52:.32)){jump=true;b.jumpLock=15}
  }
  if(incomingMelee&&dist<54&&f.grounded&&f.dashCooldown<=0&&!block&&Math.random()<(aggressive?.35:calm?.72:.64)){
   moveDir=chaotic&&Math.random()<.5?b.strafeSign:-toward;dash=true;
  }
  if(calm&&o.weapon&&o.weapon!=='Katana'&&o.weapon!=='Lightsaber'){
   const coverX=aiCoverPoint(f,o);
   if(coverX!==null&&dist>105){moveDir=Math.abs(coverX-f.x)>20?Math.sign(coverX-f.x):0;b.mode='use cover'}
  }
  if(dy< -58&&dist<260&&f.grounded&&b.jumpLock<=0){
   const chance=aggressive?.48:calm?.26:chaotic?.72:.4;
   if(Math.random()<chance){jump=true;b.jumpLock=14;b.doubleJumpWanted=true;b.framesSinceJump=0}
  }
 }
 // Movement chains: aggressive and chaotic fighters sometimes launch into a punch-jump,
 // then use a mid-air jab to preserve forward travel. This is a deliberate approach
 // choice with a cooldown, not a random punch every frame.
 if(!f.weapon&&!lootCommit&&f.grounded&&f.jumpCount===0&&f.cool.punch<=1&&b.combatChainCooldown<=0&&moveDir===toward&&dist>108&&dist<245&&b.jumpLock<=0){
  const chainChance=aggressive?.085:chaotic?.12:calm?.018:.05;
  if(Math.random()<chainChance){
   jump=true;punch=true;moveDir=toward;b.jumpLock=17;b.doubleJumpWanted=true;b.framesSinceJump=0;
   b.combatChainCooldown=rand(85,130);b.attackPause=rand(10,18);b.mode='punch-jump approach';
  }
 }
 if(!f.weapon&&!lootCommit&&!f.grounded&&dist<166&&f.cool.punch<=1&&b.airPunchCooldown<=0&&(aggressive||chaotic)&&Math.random()<(chaotic?.16:.10)){
  punch=true;b.airPunchCooldown=rand(26,40);
 }
 // Chase an opponent below with a controlled fast-fall rather than drifting past.
 if(!f.grounded&&dy>58&&dist<210)fastFall=true;
 // The existing wall-jump input is now used as a deliberate wall-bounce route.
 if(!f.grounded&&typeof fighterWallSide==='function'&&b.wallChainCooldown<=0&&f.wallJumpCooldown<=0){
  const wallSide=fighterWallSide(f);
  if(wallSide&&moveDir===wallSide&&dist>80&&(aggressive||chaotic||Math.random()<.22)){
   jump=true;moveDir=wallSide;b.jumpLock=17;b.wallChainCooldown=rand(55,85);b.mode='wall-bounce';
  }
 }
 if(!jump&&f.grounded&&b.hopTimer<=0&&dist>65){
  const hopChance=aggressive?.48:calm?.18:chaotic?.82:.42;
  if(Math.random()<hopChance&&b.jumpLock<=0){jump=true;b.jumpLock=14;b.doubleJumpWanted=false}
  b.hopTimer=rand(72,165);
 }
 if(b.doubleJumpWanted&&!f.grounded&&f.jumpCount===1&&b.framesSinceJump>=9&&b.jumpLock<=0&&
    (desiredJumpY!==null?f.y>desiredJumpY+16:dy< -72)){jump=true;b.doubleJumpWanted=false;b.jumpLock=13}
 const obstacle=aiObstacleAhead(f,moveDir);
 if(obstacle&&b.mode!=='use cover'&&f.grounded&&b.jumpLock<=0){jump=true;b.jumpLock=13;b.doubleJumpWanted=false}
 if(Math.abs(f.x-b.lastX)<.35&&moveDir!==0)b.stuckFrames++;else b.stuckFrames=0;
 b.lastX=f.x;
 if(b.stuckFrames>24&&f.grounded){
  if(b.jumpLock<=0){jump=true;b.jumpLock=14}
  if(f.dashCooldown<=0&&Math.abs(dx)>65)dash=true;
  b.stuckFrames=0;
 }
 if(!dash&&f.grounded&&f.dashCooldown<=0){
  const chaseChance=aggressive?.085:calm?.012:chaotic?.14:.055;
  if(moveDir===toward&&dist>135&&Math.random()<chaseChance)dash=true;
  if(moveDir===-toward&&dist<94&&incomingMelee)dash=true;
  if(chaotic&&b.mood==='scramble'&&moveDir!==0&&Math.random()<.035)dash=true;
 }
 if(b.mode==='combat'&&b.repositionTimer<=0&&dist>=minRange&&dist<=maxRange&&!punch&&!kick&&!use&&Math.random()<(chaotic?.06:.018)){
  b.repositionDir=chaotic?(Math.random()<.5?-toward:b.strafeSign):-toward;b.repositionTimer=rand(10,24);
 }
 if(activeMap===MAP_SPIKEY){b.doubleJumpWanted=false;if(!f.grounded)jump=false}
 return spikeyKeepAIInGreenZone(f,{left:moveDir<0,right:moveDir>0,jump,dash,block,punch,kick,use,fastFall});
}
