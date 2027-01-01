// Fighter actions, jumping, guarding, dashing and per-fighter updates.
'use strict';

function applyAttackLunge(f,kind){
 const dir=f.dir||1,airborne=!f.grounded,justJumped=!!f.jumpStartedThisFrame;
 let forward=kind==='kick'
  ?(airborne?TUNE.kickAirLunge:TUNE.kickGroundLunge)
  :(airborne?TUNE.punchAirLunge:TUNE.punchGroundLunge);
 let vertical=0;
 if(kind==='punch'&&airborne){
  f.airPunchChainCount=Math.min(4,(f.airPunchChainCount||0)+1);
  // Later jabs retain glide momentum but add progressively less speed.
  forward*=Math.max(.62,1-(f.airPunchChainCount-1)*.13);
  if(justJumped)vertical=-TUNE.punchJumpLift;
 }else if(kind==='kick'&&airborne){
  vertical=.14;
 }
 f.meleeMomentumTimer=TUNE.meleeMomentumCarryFrames;
 // Release the planted feet so the ground-contact solver cannot pin the body in place.
 if(f.footPlant?.L)f.footPlant.L.active=false;
 if(f.footPlant?.R)f.footPlant.R.active=false;
 impulseNode(f.nodes.pelvis,dir*forward,vertical*.32);
 impulseNode(f.nodes.chest,dir*forward*.78,vertical);
 const front=dir>0?'R':'L';
 if(kind==='punch'){
  impulseNode(f.nodes['shoulder'+front],dir*forward*.34,vertical*.25);
  impulseNode(f.nodes['hip'+front],dir*forward*.30,vertical*.14);
 }else{
  impulseNode(f.nodes['hip'+front],dir*forward*.48,vertical*.15);
  impulseNode(f.nodes['knee'+front],dir*forward*.28,vertical*.12);
 }
}
function startAttack(f,kind){
 f.attackFollowThroughUsed=false;
 if(kind==='punch'){
  f.attack.punch=22;f.attackDone.punch=false;f.cool.punch=TUNE.punchCooldown;
  applyAttackLunge(f,'punch');
  const hand=f.nodes[f.dir>0?'handR':'handL'];
  slashes.push({x:hand.x,y:hand.y,dir:f.dir,life:10,maxLife:10,kind:'punch'});
  spawnStreak(hand.x,hand.y,'#e5f6ff',f.dir,17,4.2);
  spawnStreak(hand.x-f.dir*7,hand.y+4,'#a8eaff',f.dir,13,3.4);
  sfx('punch');
 }
 if(kind==='kick'){
  f.attack.kick=25;f.attackDone.kick=false;f.cool.kick=TUNE.kickCooldown;
  applyAttackLunge(f,'kick');
  const foot=f.nodes[f.dir>0?'footR':'footL'];
  slashes.push({x:foot.x,y:foot.y,dir:f.dir,life:12,maxLife:12,kind:'kick'});
  spawnStreak(foot.x,foot.y,'#fff0b0',f.dir,22,5.2);
  spawnActionSparks(foot.x,foot.y,'#fff0b0',6);
  sfx('kick');
 }
}
function spawnStreak(x,y,color,dir,length=14,speed=3){
 addParticle({x,y,vx:-dir*rand(speed*.65,speed),vy:rand(-.8,.8),life:rand(8,15),max:15,color,size:rand(1.5,2.7),kind:'streak',length});
}
function doJump(f,isDouble=false){
 const rootVelocity=f.nodes.pelvis.y-f.nodes.pelvis.py;
 // The mid-air jump adds lift to the current velocity, but caps the combined launch
 // so pressing it immediately is useful without sending the fighter into orbit.
 const launchVelocity=isDouble?clamp(rootVelocity-TUNE.doubleJumpVelocity,-13.6,-7.8):-TUNE.jumpVelocity;
 for(const name of NODE_NAMES){const j=f.nodes[name];j.py=j.y-launchVelocity;if(isDouble){const side=name.endsWith('L')?-1:name.endsWith('R')?1:0;if(name.startsWith('hand'))j.px=j.x-side*1.8}}
 const takeoffFeet=[f.nodes.footL,f.nodes.footR].filter(foot=>foot.contact);if(!isDouble)for(const foot of takeoffFeet)spawnDustPuff(foot.x,foot.surfaceY||foot.y,5);
 f.grounded=false;f.jumpCount=isDouble?2:1;if(activeMap===MAP_TREADMILL&&!isDouble)f.treadmillJumpGrace=8;f.jumpStartedThisFrame=true;f.nodes.footL.contact=false;f.nodes.footR.contact=false;
 f.squash=isDouble?.38:.28;f.doubleJumpFlash=isDouble?16:0;
 if(isDouble){sfx('doublejump');spawnBurst(f.x,f.y+8,'#a8eaff',13);for(let i=0;i<18;i++){const a=i*Math.PI*2/18;spawnStreak(f.x+Math.cos(a)*12,f.y+Math.sin(a)*12,'#c5f4ff',Math.sign(Math.cos(a))||1,10,2.6)}spawnActionSparks(f.x,f.y+8,'#e6f8ff',9)}
 else{sfx('jump');spawnBurst(f.x,f.y+48,'#c8eaff',7);spawnActionSparks(f.x,f.y+42,'#e7f5ff',4)}
}
function fighterWallSide(f){
 const enclosed=activeMap===MAP_LASER||activeMap===MAP_SPIKEY;
 const left=enclosed?ARENA_WALL:5;
 const right=enclosed?WORLD-ARENA_WALL:WORLD-5;
 const body=['head','neck','chest','pelvis','shoulderL','shoulderR','elbowL','elbowR','handL','handR','hipL','hipR','kneeL','kneeR'];
 let touchingLeft=false,touchingRight=false;
 for(const name of body){
  const j=f.nodes[name];if(!j||Math.abs(j.y-f.y)>76)continue;
  if(j.x-j.r<=left+2)touchingLeft=true;
  if(j.x+j.r>=right-2)touchingRight=true;
 }
 if(activeMap===MAP_GREENERY){
  for(const p of platforms){
   if(f.y>=p.y-82&&f.y<=p.y+p.h+82){
    if(body.some(name=>{const j=f.nodes[name];return Math.abs(j.x+j.r-p.x)<=5&&Math.abs(j.y-f.y)<=76}))touchingLeft=true;
    if(body.some(name=>{const j=f.nodes[name];return Math.abs(j.x-j.r-(p.x+p.w))<=5&&Math.abs(j.y-f.y)<=76}))touchingRight=true;
   }
  }
 }
 if(touchingLeft&&!touchingRight)return -1;
 if(touchingRight&&!touchingLeft)return 1;
 return 0;
}
function doWallJump(f,side){
 // A repeated jump input while pressing into a wall launches upward and
 // slightly away from it. The next press can wall-jump again after contact.
 for(const name of NODE_NAMES){const j=f.nodes[name];j.py=j.y+10.8}
 // Rebound away from the wall with enough horizontal carry to chain into a dash or punch.
 impulseNode(f.nodes.pelvis,-side*2.55,-.30);
 impulseNode(f.nodes.chest,-side*1.18,-.18);
 impulseNode(f.nodes.head,-side*.34,-.06);
 f.grounded=false;f.jumpCount=2;f.wallJumpCooldown=7;
 f.nodes.footL.contact=false;f.nodes.footR.contact=false;
 f.footPlant.L.active=false;f.footPlant.R.active=false;
 f.squash=.34;f.doubleJumpFlash=9;f.wallBounceFlash=12;
 for(let i=0;i<8;i++)spawnStreak(f.x+side*rand(6,20),f.y+rand(-30,32),'#c8f0ff',-side,rand(10,18),rand(2.4,4.2));
 screenShake=Math.max(screenShake,1.1);
 const enclosed=activeMap===MAP_LASER||activeMap===MAP_SPIKEY;
 const wallX=side<0?(enclosed?ARENA_WALL:5):(enclosed?WORLD-ARENA_WALL:WORLD-5);
 spawnBurst(wallX,f.y-25,'#a8eaff',8);sfx('doublejump');
}
function startGuard(f){
 if(!f.alive||f.guardCooldown>0)return false;
 f.guardTimer=TUNE.guardDuration;f.parryTimer=TUNE.parryWindow;f.guardCooldown=TUNE.guardCooldown;f.block=true;
 sfx('guard');spawnBurst(f.x-f.dir*13,f.y-26,'#9eeaff',5);return true;
}
function startDash(f){
 if(f.dashCooldown>0||f.block)return;
 if(!f.grounded){if(f.airDashUsed)return;f.airDashUsed=true;}
 f.dashDir=f.moveInput||f.dir||1;f.dashTimer=TUNE.dashDuration;f.dashCooldown=TUNE.dashCooldown;
 const pelvis=f.nodes.pelvis,current=pelvis.x-pelvis.px;
 pelvis.px=pelvis.x-(f.dashDir*TUNE.dashSpeed+current*.18);
 impulseNode(f.nodes.chest,f.dashDir*3.1,-.18);
 impulseNode(f.nodes.neck,f.dashDir*1.8,-.08);
 impulseNode(f.nodes.footL,-f.dashDir*1.1,-.25);impulseNode(f.nodes.footR,-f.dashDir*1.1,-.25);
 f.gaitPhase+=.7;screenShake=Math.max(screenShake,1.4);sfx('dash');
 if(f.grounded){const foot=f.nodes[f.dashDir>0?'footL':'footR'];spawnDustPuff(foot.x,foot.y+3,8)}
 for(let i=0;i<22;i++)spawnStreak(f.x-f.dashDir*rand(10,66),f.y+rand(4,52),i%3===0?'#fff0a8':i%2===0?'#bcecff':'#83d8ff',f.dashDir,rand(12,26),rand(3,7));spawnActionSparks(f.x-f.dashDir*12,f.y-19,'#d8f4ff',5);
}
function updateDash(f){
 if(f.dashCooldown>0)f.dashCooldown--;
 if(f.doubleJumpFlash>0)f.doubleJumpFlash--;
 if(f.dashTimer>0){
  const pelvis=f.nodes.pelvis,current=pelvis.x-pelvis.px,target=f.dashDir*TUNE.dashSpeed;
  pelvis.px=pelvis.x-lerp(current,target,.82);
  f.nodes.chest.px=f.nodes.chest.x-(f.nodes.chest.x-f.nodes.chest.px)*.55-f.dashDir*1.2;
  if(Math.random()<.95){spawnStreak(f.x-f.dashDir*rand(17,58),f.y+rand(8,52),f.color,f.dashDir,rand(12,24),rand(3,6));}
  f.dashTimer--;
  if(f.dashTimer===0){const v=pelvis.x-pelvis.px;pelvis.px=pelvis.x-f.dashDir*Math.min(Math.abs(v),TUNE.dashBrakeSpeed)}
 }
}
function middleBallFellIntoEndPit(f){
 const p=f.nodes.pelvis;
 if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return false;
 const outsideIsland=p.x<MIDDLEBALL_GROUND_START||p.x>MIDDLEBALL_GROUND_END;
 // The empty space beside either island edge is lethal once the fighter
 // has fallen clearly below the grass line.
 return outsideIsland&&p.y>MIDDLEBALL_FLOOR+48;
}
function middleBallFighterIsLost(f){
 const p=f.nodes.pelvis;
 if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return true;
 // The Middle Ball map has no ceiling; high launches could stay alive above the camera.
 if(p.x< -140||p.x>WORLD+140||p.y< -210||p.y>H+105)return true;
 let farthest=0;
 for(const name of NODE_NAMES){
  const n=f.nodes[name];
  if(!Number.isFinite(n.x)||!Number.isFinite(n.y)||!Number.isFinite(n.px)||!Number.isFinite(n.py))return true;
  if(n.x< -220||n.x>WORLD+220||n.y< -300||n.y>H+230)return true;
  farthest=Math.max(farthest,Math.hypot(n.x-p.x,n.y-p.y));
 }
 return farthest>285;
}
function recoverMiddleBallFighter(f){
 const reference=Number.isFinite(f.lastSafeX)?f.lastSafeX:(Number.isFinite(f.x)?f.x:WORLD/2);
 const side=reference<WORLD/2?-1:1,choices=side<0?[300,520,760,930]:[1370,1540,1780,2000];
 const ball=middleBallPose();let bestX=choices[0],bestScore=-Infinity;
 for(const x of choices){
  const y=middleBallGroundY(x)-57,ballClearance=Math.hypot(x-ball.x,y-ball.y);
  let opponentClearance=Infinity;
  for(const other of players){if(other===f||!other.alive)continue;opponentClearance=Math.min(opponentClearance,Math.hypot(x-other.x,y-other.y))}
  const candidateScore=Math.min(ballClearance,440)*.85+Math.min(opponentClearance,320)*.55-Math.abs(x-reference)*.13;
  if(candidateScore>bestScore){bestScore=candidateScore;bestX=x}
 }
 const ground=middleBallGroundY(bestX),y=ground-57,dir=f.dir||side;
 f.x=bestX;f.y=y;
 // Restore every physics node so a torn or non-finite ragdoll can recover too.
 for(const name of NODE_NAMES){
  const [ox,oy]=REST[name],n=f.nodes[name];
  n.x=bestX+ox*dir;n.y=y+oy;n.px=n.x;n.py=n.y;
  n.contact=false;n.surfaceY=Infinity;n.support=null;
 }
 f.grounded=true;f.lastSafeX=bestX;f.lastSafeY=y;f.middleBallLostTimer=0;
 f.footPlant.L.active=false;f.footPlant.L.support=null;f.footPlant.R.active=false;f.footPlant.R.support=null;
 f.moveInput=0;f.jumpBuffer=0;f.jumpCount=0;f.jumpInputConsumed=false;
 f.dashTimer=0;f.airDashUsed=false;f.dashCooldown=Math.max(f.dashCooldown||0,24);
 f.wallJumpCooldown=0;f.knockdownTimer=0;f.recoverPending=false;f.getUpTimer=0;
 f.stunTimer=0;f.muscleShock=.22;f.block=false;f.guardTimer=0;f.parryTimer=0;f.flash=10;
 spawnBurst(bestX,y-24,'#bfe8ff',14);
 
}
function updateFighter(f,other){
 f.jumpStartedThisFrame=false;
 if(f.wallBounceFlash>0)f.wallBounceFlash--;
 if(f.fastFallDustTimer>0)f.fastFallDustTimer--;
 if(!f.alive){integrateDeadFighter(f);return}
 if(f.knockdownTimer>0){
  f.knockdownTimer--;
  if(f.knockdownTimer===0&&NODE_NAMES.some(name=>f.nodes[name].contact)){f.recoverPending=false;f.getUpTimer=TUNE.getUpFrames}
 }
 if(f.recoverPending&&f.knockdownTimer<=0&&NODE_NAMES.some(name=>f.nodes[name].contact)){
  f.recoverPending=false;f.getUpTimer=TUNE.getUpFrames;
 }
 if(f.getUpTimer>0){
  f.getUpTimer--;
  if(f.getUpTimer===0){f.muscleShock=.18;f.impactMeter=0}
 }
 if(f.stunTimer>0)f.stunTimer--;
 if(f.lightsaberStunCooldown>0)f.lightsaberStunCooldown--;if(f.parryDamageBonusFrames>0)f.parryDamageBonusFrames--;
 f.impactMeter=Math.max(0,f.impactMeter-TUNE.impactMeterDecay);
 const c=getControls(f,other),pelvis=root(f);
 if(f.ai&&activeMap===MAP_CRATEPILLARS)cratePillarHazardAwareness(f,c);
 if(f.ai&&activeMap===MAP_GREENERY)greeneryGapHazardAwareness(f,c);
 if(f.ai&&activeMap===MAP_TREADMILL)treadmillAIControls(f,c,other);
 const downed=f.knockdownTimer>0||f.recoverPending,recovering=f.getUpTimer>0;
 if(downed||recovering){c.jump=false;c.dash=false;c.block=false;c.punch=false;c.kick=false;c.use=false;c.useTap=false;c.fastFall=false;c.left=false;c.right=false}
 // Brief hit stun suppresses attacks and guarding, while movement and jumps remain available.
 if(f.stunTimer>0){c.block=false;c.punch=false;c.kick=false;c.use=false;c.useTap=false}
 f.guardTimer=Math.max(0,f.guardTimer-1);f.guardCooldown=Math.max(0,f.guardCooldown-1);f.parryTimer=Math.max(0,f.parryTimer-1);
 if(c.block&&f.guardCooldown<=0)startGuard(f);
 f.block=f.guardTimer>0;
 if(f.grounded){f.airDashUsed=false;f.airPunchChainCount=0;}
 f.cool.punch=Math.max(0,f.cool.punch-1);f.cool.kick=Math.max(0,f.cool.kick-1);f.cool.weapon=Math.max(0,f.cool.weapon-1);f.pickupCooldown=Math.max(0,f.pickupCooldown-1);
 if(f.meleeMomentumTimer>0)f.meleeMomentumTimer--;
 if(f.wallJumpCooldown>0)f.wallJumpCooldown--;
 f.attack.punch=Math.max(0,f.attack.punch-1);f.attack.kick=Math.max(0,f.attack.kick-1);f.attack.katana=Math.max(0,f.attack.katana-1);f.attack.lightsaber=Math.max(0,f.attack.lightsaber-1);
 f.moveInput=(c.right?1:0)-(c.left?1:0);
 if(f.ai){
  // Retreating/spacing must not make the AI turn its back on the player.
  // During a weapon hunt it faces the pickup; otherwise it keeps tracking you.
  const pickupTarget=f.aiBrain&&f.aiBrain.mode==='weapon hunt'?f.aiBrain.targetPickup:null;
  const spikeyPushTarget=activeMap===MAP_SPIKEY&&f.aiBrain?.spikeyPushTargetId!=null?players.find(candidate=>candidate.id===f.aiBrain.spikeyPushTargetId&&candidate.alive):null;
  const pillarAimX=activeMap===MAP_CRATEPILLARS&&Number.isFinite(f.aiBrain?.pillarAimX)?f.aiBrain.pillarAimX:null;
  const facingX=pickupTarget?pickupTarget.x:spikeyPushTarget?spikeyPushTarget.x:pillarAimX!==null?pillarAimX:(other?other.x:f.x+f.dir);
  f.dir=Math.sign(facingX-f.x)||f.dir;
  if(f.weapon==='Sniper'&&f.aiBrain?.mode==='sabotaging enemy crates'&&Number.isFinite(f.aiBrain.pillarAimX))setSniperAimAtPoint(f,f.aiBrain.pillarAimX,f.aiBrain.pillarAimY);
 }else if(f.moveInput)f.dir=f.moveInput;
 // Ground dash is initiated before normal movement is applied.
 if(c.dash)f.dashBuffer=TUNE.dashBufferFrames;else if(f.dashBuffer>0)f.dashBuffer--;
 if(f.dashBuffer>0&&f.dashCooldown<=0&&!f.block&&(!f.airDashUsed||f.grounded)){startDash(f);f.dashBuffer=0}
 if(f.moveInput&&f.dashTimer<=0){
  const currentVx=pelvis.x-pelvis.px,reversing=currentVx*f.moveInput<-.2;
  const spd=Math.abs(currentVx),nearGround=f.grounded||f.coyoteTimer>2,brake=reversing?(nearGround?Math.min(4.8,TUNE.reverseBrakeBase+TUNE.reverseBrakePerSpeed*spd):Math.min(1.2,TUNE.reverseBrakeAirBase+TUNE.reverseBrakeAirPerSpeed*spd)):0;
  impulseNode(pelvis,f.moveInput*((f.grounded?TUNE.groundedControl:TUNE.airControl)+brake),0);
  impulseNode(f.nodes.chest,f.moveInput*(f.grounded?.035:.018),0);
  // Reversal braking also acts on the upper body, otherwise the trunk keeps dragging the pelvis forward.
  if(brake>0)for(const name of ['chest','neck','head'])impulseNode(f.nodes[name],f.moveInput*brake*.8,0);
 }
 else if(!f.moveInput&&f.dashTimer<=0){
  const vx=pelvis.x-pelvis.px;
  const meleeCarry=f.meleeMomentumTimer>0||f.attack.punch>0||f.attack.kick>0;
  const retention=meleeCarry?(f.grounded?TUNE.meleeGroundMomentumRetention:TUNE.meleeAirMomentumRetention):(f.grounded?TUNE.coastRetention:.988);
  pelvis.px=pelvis.x-vx*retention;
 }
 if(f.shotgunRecoilFrames>0)f.shotgunRecoilFrames--;
 if(f.weaponRecoilFrames>0)f.weaponRecoilFrames--;
 f.weaponRecoilAngle=(f.weaponRecoilAngle||0)*.84;
 const rootSpeed=pelvis.x-pelvis.px;
 // Preserve strong weapon kickback for a short window instead of flattening
 // it with the normal running speed cap.
 const meleeSpeedLimit=f.attack.kick>0?TUNE.kickMomentumSpeedLimit:
  f.attack.punch>0?TUNE.punchMomentumSpeedLimit:
  f.meleeMomentumTimer>0?TUNE.meleeMomentumCarrySpeedLimit:13.2;
 const speedLimit=f.shotgunRecoilFrames>0?52:f.weaponRecoilFrames>0?Math.max(18,f.weaponRecoilSpeed||22):Math.max(13.2,meleeSpeedLimit);
 if(Math.abs(rootSpeed)>speedLimit&&f.dashTimer<=0)pelvis.px=pelvis.x-Math.sign(rootSpeed)*speedLimit;
 if(f.grounded)f.coyoteTimer=TUNE.coyoteFrames;else if(f.coyoteTimer>0)f.coyoteTimer--;
 if(c.jump)f.jumpBuffer=TUNE.jumpBufferFrames;else if(f.jumpBuffer>0)f.jumpBuffer--;
 if(!c.jump)f.jumpInputConsumed=false;
 if(f.treadmillJumpGrace>0)f.treadmillJumpGrace--;
 if(f.jumpBuffer>0&&!f.jumpInputConsumed){
  const wallSide=fighterWallSide(f);let jumped=false;
  if(!f.grounded&&wallSide!==0&&f.moveInput===wallSide&&f.wallJumpCooldown<=0){doWallJump(f,wallSide);jumped=true}
  else if((f.grounded||f.coyoteTimer>0)&&f.jumpCount===0){doJump(f,false);f.coyoteTimer=0;jumped=true}
  else if(f.jumpCount===1&&(!f.grounded||(activeMap===MAP_TREADMILL&&f.treadmillJumpGrace>0))){doJump(f,true);jumped=true}
  if(jumped){f.jumpInputConsumed=true;f.jumpBuffer=0}
 }
 updateDash(f);
 if(c.fastFall&&!f.grounded&&!downed&&!recovering&&f.stunTimer<=0&&f.dashTimer<=0){
  const fallSpeed=pelvis.y-pelvis.py;
  if(fallSpeed<TUNE.fastFallBoostCeiling){
   const boost=Math.min(TUNE.fastFallAcceleration,TUNE.fastFallBoostCeiling-fallSpeed);
   impulseNode(pelvis,0,boost);
   impulseNode(f.nodes.chest,0,boost*.24);
  }
  f.fastFallTimer=6;
  if(f.fastFallDustTimer<=0){
   spawnStreak(pelvis.x+rand(-7,7),pelvis.y-16,'#d7f3ff',f.dir,11,2.3);
   f.fastFallDustTimer=3;
  }
 }else if(f.fastFallTimer>0)f.fastFallTimer--;
 if(f.cool.punch<=0&&c.punch)startAttack(f,'punch');
 if(c.kick&&f.cool.kick<=0)startAttack(f,'kick');
 const weaponTrigger=f.ai?c.use:((f.weapon==='Assault Rifle'||f.weapon==='Pistol'||f.weapon==='Lava Sprayer')?c.use:c.useTap);
 let weaponTarget=other;
 if(f.ai&&activeMap===MAP_CRATEPILLARS&&f.aiBrain?.pillarAimId!=null){
  const aimPillar=cratePillars.find(p=>p.id===f.aiBrain.pillarAimId&&!p.collapsed);
  const aimBlock=aimPillar?.blocks.find(block=>!block.broken);
   if(aimPillar&&aimBlock){const aimX=Number.isFinite(f.aiBrain.pillarAimX)?f.aiBrain.pillarAimX:aimBlock.x+aimBlock.w*.5;const aimY=Number.isFinite(f.aiBrain.pillarAimY)?f.aiBrain.pillarAimY:aimBlock.y+aimBlock.h*.5;weaponTarget={id:aimPillar.ownerId??(other?other.id:-1),alive:true,nodes:{chest:{x:aimX,y:aimY,py:aimY}}}}
 }
 if(weaponTrigger&&f.cool.weapon<=0&&f.weapon&&weaponTarget)useWeapon(f,weaponTarget);
 // Multi-frame active windows: a moving opponent should not make a single
 // frame decide whether the whole punch or kick connects. Mark the attack
 // consumed only after contact (including a successful block).
 if(f.attack.punch>0&&f.attack.punch<=15&&f.attack.punch>=7&&!f.attackDone.punch){
  const fighterHit=tryMelee(f,other,'punch'),crateHit=tryCratePillarSabotage(f,'punch');f.attackDone.punch=fighterHit||crateHit;
 }
 if(f.attack.kick>0&&f.attack.kick<=17&&f.attack.kick>=8&&!f.attackDone.kick){
  const fighterHit=tryMelee(f,other,'kick'),crateHit=tryCratePillarSabotage(f,'kick');f.attackDone.kick=fighterHit||crateHit;
 }
 if(f.attack.katana>0&&f.attack.katana<=16&&f.attack.katana>=8&&!f.attackDone.katana){f.attackDone.katana=tryMelee(f,other,'katana')}
 if(f.attack.lightsaber>0&&f.attack.lightsaber<=17&&f.attack.lightsaber>=7&&!f.attackDone.lightsaber){f.attackDone.lightsaber=tryMelee(f,other,'lightsaber')}
 if(f.knockdownTimer>0||f.recoverPending)f.muscleShock=1;
 else if(f.getUpTimer<=0&&f.muscleShock>0)f.muscleShock=Math.max(0,f.muscleShock-.011);
 if(f.stumbleLean){f.stumbleLean*=TUNE.stumbleLeanDecay;if(Math.abs(f.stumbleLean)<.4)f.stumbleLean=0}
 if(f.landing>0)f.landing=Math.max(0,f.landing-.065);if(f.squash>0)f.squash=Math.max(0,f.squash-.065);
 if(f.flash>0)f.flash--;
 if(f.runDustTimer>0)f.runDustTimer--;
 if(f.grounded&&Math.abs(f.moveInput)>.05&&f.dashTimer<=0&&f.runDustTimer<=0){const foot=f.nodes[f.gaitPhase%2<1?'footL':'footR'];spawnDustPuff(foot.x,foot.y+3,3);spawnStreak(foot.x,foot.y+1,'#c5d9e9',-f.moveInput,7,1.7);f.runDustTimer=7}
 integrateSkeleton(f);
 if(activeMap===MAP_TREADMILL&&f.grounded){for(const name of NODE_NAMES){const j=f.nodes[name];j.x-=TREADMILL_PUSH;j.px-=TREADMILL_PUSH}}
 if(activeMap===MAP_TREADMILL){f.x=root(f).x;f.y=root(f).y;resolveTreadmillBodyCollision(f)}
 f.x=root(f).x;f.y=root(f).y;
 if(activeMap===MAP_MIDDLEBALL){
  if(f.grounded&&f.x>MIDDLEBALL_GROUND_START+35&&f.x<MIDDLEBALL_GROUND_END-35&&Number.isFinite(groundY(f.x))&&Number.isFinite(f.y)){
   f.lastSafeX=f.x;f.lastSafeY=f.y;
  }
  // The open end pits are lethal. Check them before off-screen recovery so
  // falling through either gap never respawns a fighter on the island.
  if(middleBallFellIntoEndPit(f)){
   f.middleBallLostTimer=0;
   killFighter(f,false,1,'void');
  }else if(middleBallFighterIsLost(f)){
   f.middleBallLostTimer=(f.middleBallLostTimer||0)+STEP;
   // Allow launches and genuinely broken ragdolls to settle before recovery.
   if(f.middleBallLostTimer>=.85)recoverMiddleBallFighter(f);
  }else f.middleBallLostTimer=0;
 }else if(f.y>(activeMap===MAP_CRATEPILLARS?H+70:activeMap===MAP_GREENERY?H+55:activeMap===MAP_TREADMILL?H+90:H+280)||f.x< -50||f.x>WORLD+50){
  killFighter(f,false,1,'void');
 }
}
function integrateDeadFighter(f){
 const n=f.nodes;for(const name of NODE_NAMES){const j=n[name],vx=(j.x-j.px)*.985,vy=(j.y-j.py)*.99;j.px=j.x;j.py=j.y;j.x+=vx;j.y+=vy+TUNE.gravity*1.05}
 solveSkeleton(f);for(const name of NODE_NAMES)collideJoint(n[name]);solveSkeleton(f);for(const name of NODE_NAMES)collideJoint(n[name]);f.x=n.pelvis.x;f.y=n.pelvis.y;
}

// ================================================================
// Combat: all impacts perturb the actual joint velocities.
// ================================================================


function resolveTreadmillBodyCollision(f){
 const pelvis=f.nodes.pelvis,halfW=23,currentX=pelvis.x,currentY=pelvis.y,top=currentY-70,bottom=currentY+44;
 for(const h of treadmillDrops){
  const left=h.x-h.w/2,right=h.x+h.w/2,topH=h.y-h.h/2,bottomH=h.y+h.h/2;
  if(currentX+halfW<=left||currentX-halfW>=right||bottom<=topH||top>=bottomH)continue;
  const previousX=pelvis.px;
  let targetX;
  if(previousX+halfW<=left)targetX=left-halfW;
  else if(previousX-halfW>=right)targetX=right+halfW;
  else targetX=currentX<h.x?left-halfW:right+halfW;
  const dx=targetX-currentX;
  for(const name of NODE_NAMES){const n=f.nodes[name];n.x+=dx;n.px+=dx}
 }
}
