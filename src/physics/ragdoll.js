// Joint skeleton, pose targets, muscle springs and terrain contacts.
'use strict';

// ================================================================
// Active ragdoll skeleton. Each joint is a Verlet point with its own
// velocity, gravity, spring-muscle target, and distance constraints.
// ================================================================
const NODE_NAMES=['head','neck','chest','pelvis','shoulderL','elbowL','handL','shoulderR','elbowR','handR','hipL','kneeL','footL','hipR','kneeR','footR'];
const REST={
 head:[0,-62],neck:[0,-44],chest:[0,-25],pelvis:[0,0],
 shoulderL:[-12,-30],elbowL:[-23,-15],handL:[-28,1],
 shoulderR:[12,-30],elbowR:[23,-15],handR:[28,1],
 hipL:[-9,3],kneeL:[-11,28],footL:[-13,53],
 hipR:[9,3],kneeR:[11,28],footR:[13,53]
};
const BONDS=[
 ['head','neck',18],['neck','chest',19],['chest','pelvis',25],
 ['shoulderL','shoulderR',24],['chest','shoulderL',13],['chest','shoulderR',13],
 ['shoulderL','elbowL',19],['elbowL','handL',17],['shoulderR','elbowR',19],['elbowR','handR',17],
 ['pelvis','hipL',10],['hipL','hipR',18],['hipL','kneeL',26],['kneeL','footL',25],
 ['pelvis','hipR',10],['hipR','kneeR',26],['kneeR','footR',25],
 ['shoulderL','hipR',39],['shoulderR','hipL',39]
];
// Capsule geometry is shared by fighter contact and attack hurtbox tests.
const HURTBOXES=[
 {a:'head',b:'head',r:9.5,part:'head'},
 {a:'neck',b:'chest',r:4.8,part:'torso'},
 {a:'chest',b:'pelvis',r:5.8,part:'torso'},
 {a:'pelvis',b:'hipL',r:4.1,part:'torso'},
 {a:'pelvis',b:'hipR',r:4.1,part:'torso'},
 {a:'shoulderL',b:'elbowL',r:4.0,part:'arm'},
 {a:'elbowL',b:'handL',r:3.8,part:'arm'},
 {a:'shoulderR',b:'elbowR',r:4.0,part:'arm'},
 {a:'elbowR',b:'handR',r:3.8,part:'arm'},
 {a:'hipL',b:'kneeL',r:4.8,part:'leg'},
 {a:'kneeL',b:'footL',r:4.7,part:'leg'},
 {a:'hipR',b:'kneeR',r:4.8,part:'leg'},
 {a:'kneeR',b:'footR',r:4.7,part:'leg'}
];
const NODE_INV_MASS={head:.82,neck:.78,chest:.58,pelvis:.42,shoulderL:.86,elbowL:1,handL:1,shoulderR:.86,elbowR:1,handR:1,hipL:.82,kneeL:.92,footL:.88,hipR:.82,kneeR:.92,footR:.88};
const RADII={head:8,neck:3,chest:5,pelvis:5,shoulderL:4,elbowL:3,handL:3,shoulderR:4,elbowR:3,handR:3,hipL:3,kneeL:3,footL:4,hipR:3,kneeR:3,footR:4};
const MUSCLE_K={head:.105,neck:.145,chest:.17,shoulderL:.12,elbowL:.105,handL:.08,shoulderR:.12,elbowR:.105,handR:.08,hipL:.15,kneeL:.13,footL:.075,hipR:.15,kneeR:.13,footR:.075};
function makeNode(x,y,name){return{x,y,px:x,py:y,name,r:RADII[name]||3,contact:false,surfaceY:Infinity,support:null}}
function makeFighter(x,color,id,ai=false,displayName='',personality='balanced'){
 const maxHealth=mode==='classic'?280:MAX_HEALTH;
 const spawnSurface=activeMap===MAP_GREENERY?GREENERY_PLATFORMS.find(p=>x>=p.x&&x<=p.x+p.w)?.y:groundY(x);
 const y=spawnSurface-57,nodes={},dir=id===0?1:-1;
 for(const name of NODE_NAMES){const [ox,oy]=REST[name];nodes[name]=makeNode(x+ox*dir,y+oy,name)}
 return{id,color,x,y,dir,nodes,ai,lastSafeX:x,lastSafeY:y,middleBallLostTimer:0,displayName:displayName||(id===0?'YOU':id===1?'BLUE':'FIGHTER '+(id+1)),health:maxHealth,maxHealth,alive:true,grounded:true,block:false,guardTimer:0,guardCooldown:0,parryTimer:0,moveInput:0,gaitPhase:0,footPlant:{L:{active:false,x:0,y:0},R:{active:false,x:0,y:0}},muscleShock:0,landing:0,squash:0,
  attack:{punch:0,kick:0,katana:0,lightsaber:0},attackDone:{punch:false,kick:false,katana:false,lightsaber:false},cool:{punch:0,kick:0,weapon:0},weapon:null,weaponAmmo:0,pickupCooldown:0,burn:null,lavaBurn:null,parryDamageBonusFrames:0,flash:0,respawn:0,jumpBuffer:0,runDustTimer:0,
  impactMeter:0,stunTimer:0,lightsaberStunCooldown:0,knockdownTimer:0,recoverPending:false,getUpTimer:0,knockdownCount:0,
  jumpCount:0,jumpInputConsumed:false,doubleJumpFlash:0,dashTimer:0,dashBuffer:0,dashCooldown:0,dashDir:dir,airDashUsed:false,
  wallJumpCooldown:0,fastFallTimer:0,fastFallDustTimer:0,jumpStartedThisFrame:false,airPunchChainCount:0,wallBounceFlash:0,meleeMomentumTimer:0,shotgunRecoilFrames:0,weaponRecoilFrames:0,weaponRecoilAngle:0,weaponRecoilSpeed:22,
   sniperAimSlope:0,
   regenDelay:0,regenRecovered:0,
  aiBrain:ai?{mode:'assess',personality,targetId:null,targetSwapTimer:0,age:0,strafeSign:Math.random()<.5?-1:1,strafeTimer:rand(55,100),repositionTimer:0,repositionDir:0,blockTimer:0,guardCooldown:0,jumpLock:0,framesSinceJump:0,doubleJumpWanted:false,attackPause:0,combatChainCooldown:rand(35,70),airPunchCooldown:0,wallChainCooldown:0,lastX:x,stuckFrames:0,targetPickup:null,modeTimer:0,mood:'scramble',moodTimer:0,hopTimer:rand(65,135),laserEscapeTimer:0,laserEscapeX:null,laserEscapeY:null,retaliateId:null,retaliateTimer:0}:null};
}

let paused=false;
let mode='menu',gameMode='two',players=[],bullets=[],rockets=[],explosions=[],pickups=[],snakes=[],poisonEffects=[],particles=[],casings=[],slashes=[],saberTrails=[],score=[0,0],round=1,callout='',calloutType='none',calloutTimer=0,calloutAge=0,crateTimer=0,cameraX=0,cameraZoom=W/VIEW_WORLD,matchWinner=-1,roundEnding=false,roundTimer=0,hitStop=0,screenShake=0,screenShakePhase=0,slowTimer=0,accumulator=0,lastTime=0,aiFrame=0;
const MAX_PARTICLES=240;
let particleReplaceCursor=0;
function addParticle(p){
 if(particles.length<MAX_PARTICLES){particles.push(p);return}
 if(p.kind==='smoke')return;
 for(let tries=0;tries<12;tries++){
  const index=particleReplaceCursor++%MAX_PARTICLES;
  if(particles[index].kind==='smoke'){particles[index]=p;return}
 }
}
function root(f){return f.nodes.pelvis}
function nodeVelocity(n){return{x:n.x-n.px,y:n.y-n.py}}
function impulseNode(n,ix,iy){n.px-=ix;n.py-=iy}
function impulseMany(f,names,ix,iy){for(const name of names)impulseNode(f.nodes[name],ix,iy)}
function worldTarget(f,localX,localY){return{x:f.x+localX*f.dir,y:f.y+localY}}
function madBallInsideDip(f){
 // Begin tucking as soon as the body starts descending into a dip, not only
 // after the pelvis reaches the bottom. This prevents the outside arm from
 // being dragged through the dirt lip during entry and exit.
 return activeMap===MAP_MADBALL&&MADBALL_DIPS.some(center=>
  Math.abs(f.x-center)<=MADBALL_DIP_HALF+MADBALL_DIP_RAMP+34&&
  f.y>MADBALL_FLOOR-57+6
 );
}
function poseTargets(f){
 const speed=nodeVelocity(root(f)).x*f.dir;
 const insideMadBallDip=madBallInsideDip(f);
 const run=f.grounded&&!insideMadBallDip&&Math.abs(f.moveInput)>.05&&f.dashTimer<=0;
 const meleeDrive=f.meleeMomentumTimer>0||f.attack.punch>0||f.attack.kick>0;
 const rootSpeed=Math.abs(nodeVelocity(root(f)).x),coasting=f.grounded&&!f.moveInput&&f.dashTimer<=0&&rootSpeed>1.1;
 if(run)f.gaitPhase+=.155+Math.min(.09,Math.abs(speed)*.008);
 const phase=f.gaitPhase,lean=clamp(nodeVelocity(root(f)).x*1.5*f.dir,-10,10);
 const p={};for(const name of NODE_NAMES)p[name]=REST[name].slice();
 p.chest[0]+=lean*.52;p.neck[0]+=lean*.28;p.head[0]+=lean*.17;
 p.chest[1]+=f.squash*5;p.neck[1]+=f.squash*2;p.head[1]-=f.squash*1.5;
 // Alternating, bent-knee gait. The foot in its stance half-cycle stays planted.
 for(const side of [-1,1]){
  const suffix=side<0?'L':'R',ph=phase+(side<0?0:Math.PI),s=Math.sin(ph),c=Math.cos(ph);
  const lift=Math.max(0,c)*17,step=s*10;
  p['hip'+suffix]=[side*9,3];
  p['knee'+suffix]=[side*11+step*.48,28-lift*.42+(f.block?3:0)];
  p['foot'+suffix]=[side*13+step,53-lift];
  p['elbow'+suffix]=[side*23,-15-s*4];p['hand'+suffix]=[side*28,1-s*7];
  const foot=f.nodes['foot'+suffix],plant=f.footPlant[suffix];
  const swing=run&&c>.15;
  if(plant.active&&plant.support){
   const sx=plant.support.x??plant.supportX,sy=plant.support.y??plant.supportY;
   plant.x+=sx-plant.supportX;plant.y+=sy-plant.supportY;
   plant.supportX=sx;plant.supportY=sy;
  }
  if(insideMadBallDip||!f.grounded||f.muscleShock>.42||meleeDrive||coasting||Math.abs(f.stumbleLean||0)>4)plant.active=false;
  else if(swing)plant.active=false;
  else if(foot.contact){
   if(!plant.active){plant.active=true;plant.x=foot.x;plant.y=foot.surfaceY-foot.r;plant.support=foot.support||null;
    plant.supportX=plant.support?plant.support.x:0;plant.supportY=plant.support?plant.support.y:0}
  }
  if(plant.active&&f.grounded){
   p['foot'+suffix][0]=(plant.x-f.x)*f.dir;
   p['foot'+suffix][1]=plant.y-f.y;
  }
 }
 // Airborne tuck and squash/stretch are still spring targets, not fixed poses.
 if(!f.grounded){const vy=nodeVelocity(root(f)).y;p.kneeL[1]-=7;p.kneeR[1]-=7;p.footL[1]-=8;p.footR[1]-=8;p.handL[1]-=2;p.handR[1]-=2;p.chest[1]+=clamp(vy*.35,-3,5)}
 const front=f.dir>0?'R':'L',back=front==='R'?'L':'R';
 if(f.block){p.chest[1]+=5;p.neck[1]+=3;p.head[1]+=2;p['elbow'+front]=[15,-30];p['hand'+front]=[25,-38];p['elbow'+back]=[7,-26];p['hand'+back]=[16,-34];p.kneeL[1]+=3;p.kneeR[1]+=3}
 const punchT=f.attack.punch>0?1-f.attack.punch/22:-1;
 if(punchT>=0){const t=punchT,wind=t<.28?1-t/.28:0,extend=t>=.28&&t<.62?(t-.28)/.34:t>=.62?1-(t-.62)/.38:0;
  // Drive the trunk and pelvis into the strike so the arm is not acting alone.
  p.chest[0]+=-5*wind+12*extend;p.neck[0]+=-2*wind+6*extend;p.head[0]+=-1+4*extend;
  p.pelvis[0]+=3*extend;
  p['shoulder'+front]=[15+8*extend,-31];p['elbow'+front]=[25+19*extend,-25-4*extend];p['hand'+front]=[31+32*extend,-20-7*extend];
  p['shoulder'+back]=[-14,-29];p['elbow'+back]=[-28,-12];p['hand'+back]=[-34,-4];
  p.hipL[0]+=2*extend;p.hipR[0]+=2*extend;p['foot'+back][0]-=7*extend;
 }
 const kickT=f.attack.kick>0?1-f.attack.kick/25:-1;
 if(kickT>=0){const t=kickT,wind=t<.34?1-t/.34:0,whip=t>=.34&&t<.68?(t-.34)/.34:t>=.68?1-(t-.68)/.32:0;
  p.chest[0]+=-7*wind+5*whip;p.chest[1]-=3*whip;p.pelvis[0]+=4*whip;p.neck[0]-=4*whip;
  p.shoulderL=[-20,-33-5*whip];p.handL=[-34,-12-9*whip];p.shoulderR=[20,-33-5*whip];p.handR=[34,-12-9*whip];
  p['knee'+front]=[17+14*whip,20-7*whip];p['foot'+front]=[24+36*whip,39-26*whip];p['knee'+back]=[-13,25];p['foot'+back]=[-15,52];
 }
 const katT=f.attack.katana>0?1-f.attack.katana/24:-1;
 if(katT>=0){const swing=Math.sin(katT*Math.PI);p.chest[0]+=8*swing;p.neck[0]+=4*swing;p['shoulder'+front]=[20,-32];p['elbow'+front]=[36+10*swing,-12];p['hand'+front]=[44+15*swing,4];p['shoulder'+back]=[-17,-28];p['hand'+back]=[-38,-2]}
 const saberT=f.attack.lightsaber>0?1-f.attack.lightsaber/25:-1;
 if(saberT>=0){const sweep=Math.sin(saberT*Math.PI);p.chest[0]+=7*sweep;p.neck[0]+=3*sweep;p['shoulder'+front]=[19,-31];p['elbow'+front]=[35+13*sweep,-17-5*sweep];p['hand'+front]=[45+15*sweep,2+5*sweep];p['shoulder'+back]=[-17,-29];p['hand'+back]=[-37,-3]}
 // Dash posture: chest and head pitch into the burst, legs trail and arms counterbalance.
 if(f.dashTimer>0){p.chest[0]+=9;p.chest[1]+=2;p.neck[0]+=12;p.head[0]+=16;p.shoulderL=[-20,-30];p.handL=[-35,-16];p.shoulderR=[-16,-27];p.handR=[-33,-10];p.kneeL[0]-=5;p.kneeR[0]-=5;p.footL[0]-=8;p.footR[0]-=8}
 if(f.fastFallTimer>0){
  p.chest[1]+=5;p.head[1]+=3;
  p.handL[0]-=5;p.handR[0]+=5;
  p.handL[1]+=5;p.handR[1]+=5;
  p.kneeL[1]-=3;p.kneeR[1]-=3;
 }
 if(f.wallBounceFlash>0){p.chest[0]-=3;p.head[0]-=4;p.handL[0]-=4;p.handR[0]+=4}
 if(f.doubleJumpFlash>0){p.chest[0]+=Math.sin(f.doubleJumpFlash*.7)*5;p.handL[0]-=9;p.handR[0]+=9;p.kneeL[1]-=5;p.kneeR[1]-=5}
 if(insideMadBallDip){
  // Keep every limb inside the shelter, but retain compact combat poses so
  // two fighters can visibly punch, kick and guard while contesting it.
  p.chest[0]=0;p.neck[0]=0;p.head[0]=0;
  p.shoulderL=[-12,-30];p.elbowL=[-16,-48];p.handL=[-17,-31];
  p.shoulderR=[12,-30];p.elbowR=[16,-48];p.handR=[17,-31];
  p.hipL=[-9,3];p.kneeL=[-11,28];p.footL=[-13,53];
  p.hipR=[9,3];p.kneeR=[11,28];p.footR=[13,53];
  if(f.block){
   p['elbow'+front]=[15,-42];p['hand'+front]=[18,-36];
   p['elbow'+back]=[-15,-42];p['hand'+back]=[-18,-36];
  }
  if(f.attack.punch>0){
   p['shoulder'+front]=[12,-30];p['elbow'+front]=[19,-35];p['hand'+front]=[25,-31];
  }
  if(f.attack.kick>0){
   p['knee'+front]=[13,25];p['foot'+front]=[18,49];
  }
  if(f.attack.katana>0){
   p['shoulder'+front]=[13,-30];p['elbow'+front]=[19,-32];p['hand'+front]=[24,-25];
  }
  if(f.attack.lightsaber>0){p['shoulder'+front]=[13,-30];p['elbow'+front]=[20,-34];p['hand'+front]=[27,-28]}
 }
 const recoil=clamp(f.weaponRecoilFrames/12,0,1);
 if(recoil>.015&&(f.weapon==='Pistol'||f.weapon==='Assault Rifle'||f.weapon==='Snake Launcher'||f.weapon==='Sniper')){
  const gunSide=f.dir>0?'R':'L',supportSide=gunSide==='R'?'L':'R';
  p.chest[0]-=5.5*recoil;p.chest[1]-=2.0*recoil;
  p.neck[0]-=7*recoil;p.head[0]-=4*recoil;
  p['shoulder'+gunSide]=[13-5*recoil,-31-3*recoil];
  p['elbow'+gunSide]=[23-10*recoil,-20-7*recoil];
  p['hand'+gunSide]=[31-17*recoil,-7-12*recoil];
  p['elbow'+supportSide]=[-25,-17-2*recoil];
  p['hand'+supportSide]=[-32,-2-3*recoil];
 }
 // Hit stumble: the upper body is thrown toward the push (stumbleLean is a world-space
 // direction, pose targets are in facing space) and the lead foot steps out to catch it.
 if(f.stumbleLean){
  const sl=f.stumbleLean*f.dir;
  p.chest[0]+=sl;p.neck[0]+=sl*.8;p.head[0]+=sl;
  if(Math.abs(f.stumbleLean)>4){
   const push=Math.sign(f.stumbleLean),lead=push*f.dir<0?'L':'R';
   const stepAmount=Math.min(1,Math.abs(f.stumbleLean)/14)*TUNE.stumbleStepPx;
   p['foot'+lead][0]+=push*f.dir*stepAmount;p['foot'+lead][1]-=3;
  }
 }
 return p;
}
function muscleStrength(f){
 if(!f.alive)return 0;
 if(f.knockdownTimer>0||f.recoverPending)return .025;
 if(f.getUpTimer>0)return lerp(.12,.9,1-f.getUpTimer/TUNE.getUpFrames);
 return clamp(1-f.muscleShock,.08,1);
}
function integrateSkeleton(f){
 const strength=muscleStrength(f),pose=poseTargets(f),n=f.nodes;
 for(const name of NODE_NAMES){const j=n[name],vx=(j.x-j.px)*TUNE.damping,vy=(j.y-j.py)*TUNE.verticalDamping;j.px=j.x;j.py=j.y;j.x+=vx;j.y+=vy+TUNE.gravity;
  if(name!=='pelvis'&&strength>0){
   const target=worldTarget(f,pose[name][0],pose[name][1]);
   let k=TUNE.muscleSpring*(MUSCLE_K[name]||.1)/.135*strength;
   if(name==='footL'||name==='footR'){
    const side=name.endsWith('L')?'L':'R',plant=f.footPlant[side];
    if(plant.active)k=Math.max(k,TUNE.footPlantSpring*strength);
    else if(f.grounded&&Math.abs(f.moveInput)>.05&&!madBallInsideDip(f))k=Math.max(k,TUNE.footSwingSpring*strength);
   }
   j.x+=(target.x-j.x)*k;j.y+=(target.y-j.y)*k;
  }
 }
 // Hit stumble: pull the upper body straight toward the lean target so it is visible even
 // while the muscles are weak from the hit (the springs alone cannot follow it).
 if(f.stumbleLean){
  for(const [name,mul] of [['chest',1],['neck',.9],['head',1.05]]){
   const j=n[name],base=worldTarget(f,REST[name][0],REST[name][1]);
   j.x+=(base.x+f.stumbleLean*mul-j.x)*.32;
  }
 }
 // Leg extensor muscles keep the pelvis supported only while a foot is actually planted.
 const feet=[n.footL,n.footR].filter(j=>j.contact&&Number.isFinite(j.surfaceY));if(feet.length&&strength>0){const support=Math.min(...feet.map(j=>j.surfaceY));const pelvis=n.pelvis,targetY=support-57;const vy=pelvis.y-pelvis.py;const accel=(targetY-pelvis.y)*TUNE.legSupportSpring*strength-vy*.11*strength;pelvis.y+=accel}
 solveSkeleton(f);
 for(const name of NODE_NAMES)collideJoint(n[name],f);
 solveSkeleton(f);
 for(const name of NODE_NAMES)collideJoint(n[name],f);
 // The final constraint solve can push joints back into sloped ground.
 // Reapply contacts once more so no body point ends a frame embedded in terrain.
 for(const name of NODE_NAMES)collideJoint(n[name],f);
 // Grounded feet already receive strong tangential friction in collideJoint().
 const grounded=n.footL.contact||n.footR.contact;const was=f.grounded;f.grounded=grounded;
 if(grounded){const rootN=n.pelvis;const vy=rootN.y-rootN.py;if(vy>0){rootN.py=rootN.y-Math.min(vy,.4)} }
 if(!grounded){f.footPlant.L.active=false;f.footPlant.R.active=false}
 if(!was&&grounded){f.landing=1;f.squash=1;f.jumpCount=0;f.airDashUsed=false;f.airPunchChainCount=0;f.fastFallTimer=0;f.dashTimer=0;sfx('land');const landingFeet=[n.footL,n.footR].filter(foot=>foot.contact);for(const foot of landingFeet){spawnDustPuff(foot.x,foot.surfaceY||foot.y,5);spawnActionSparks(foot.x,foot.surfaceY||foot.y,'#d9efff',2)}}
 f.x=n.pelvis.x;f.y=n.pelvis.y;
}
function solveSkeleton(f){
 const n=f.nodes;
 for(let pass=0;pass<TUNE.constraintIterations;pass++){
  for(const [aName,bName,length] of BONDS){
   const a=n[aName],b=n[bName],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.001,diff=(d-length)/d*TUNE.constraintStiffness;
   // Position projection is also applied to previous positions, so constraint
   // corrections do not manufacture sideways velocity or ground skating.
   const wa=aName==='pelvis'?.28:1,wb=bName==='pelvis'?.28:1,total=wa+wb;
   const ax=aName==='pelvis'?0:dx*diff*(wa/total),ay=dy*diff*(wa/total),bx=bName==='pelvis'?0:dx*diff*(wb/total),by=dy*diff*(wb/total);
   a.x+=ax;a.y+=ay;a.px+=ax;a.py+=ay;b.x-=bx;b.y-=by;b.px-=bx;b.py-=by;
  }
 }
}
function resolvePlatformContact(j,p,prevX,prevY){
 if(j.x+j.r<p.x||j.x-j.r>p.x+p.w)return false;
 const oldBottom=prevY+j.r,newBottom=j.y+j.r,descending=j.y>=prevY-.5;
 if(descending&&oldBottom<=p.y+12&&newBottom>=p.y){
  j.y=p.y-j.r;j.py=j.y;j.contact=true;j.surfaceY=p.y;j.support=p;return true;
 }
 if(descending&&prevY<p.y&&newBottom>p.y&&j.y-j.r<p.y+p.h+2){
  j.y=p.y-j.r;j.py=j.y;j.contact=true;j.surfaceY=p.y;j.support=p;return true;
 }
 const oldTop=prevY-j.r,newTop=j.y-j.r;
 if(j.y<prevY&&oldTop>=p.y+p.h-8&&newTop<=p.y+p.h){
  j.y=p.y+p.h+j.r;j.py=j.y;return true;
 }
 const vertical=j.y+j.r>p.y+2&&j.y-j.r<p.y+p.h-2;
 if(vertical&&prevX+j.r<=p.x+5&&j.x+j.r>p.x){
  j.x=p.x-j.r;j.px=j.x;return true;
 }
 if(vertical&&prevX-j.r>=p.x+p.w-5&&j.x-j.r<p.x+p.w){
  j.x=p.x+p.w+j.r;j.px=j.x;return true;
 }
 return false;
}
function resolveSolidRect(j,rect,prevX,prevY){
 const overlaps=j.x+j.r>rect.x&&j.x-j.r<rect.x+rect.w&&j.y+j.r>rect.y&&j.y-j.r<rect.y+rect.h;
 if(!overlaps)return false;
 const oldBottom=prevY+j.r,oldTop=prevY-j.r,oldRight=prevX+j.r,oldLeft=prevX-j.r;
 if(oldBottom<=rect.y+10&&j.y>=prevY-.5){
  j.y=rect.y-j.r;j.py=j.y;j.contact=true;j.surfaceY=rect.y;j.support=rect;return true;
 }
 if(oldTop>=rect.y+rect.h-10&&j.y<prevY){
  j.y=rect.y+rect.h+j.r;j.py=j.y;return true;
 }
 if(oldRight<=rect.x+10&&j.x>=prevX){
  j.x=rect.x-j.r;j.px=j.x;return true;
 }
 if(oldLeft>=rect.x+rect.w-10&&j.x<=prevX){
  j.x=rect.x+rect.w+j.r;j.px=j.x;return true;
 }
 const penetration=[j.y+j.r-rect.y,rect.y+rect.h-(j.y-j.r),j.x+j.r-rect.x,rect.x+rect.w-(j.x-j.r)];
 const face=penetration.indexOf(Math.min(...penetration));
 if(face===0){j.y=rect.y-j.r;j.py=j.y;j.contact=true;j.surfaceY=rect.y;j.support=rect}
 else if(face===1){j.y=rect.y+rect.h+j.r;j.py=j.y}
 else if(face===2){j.x=rect.x-j.r;j.px=j.x}
 else{j.x=rect.x+rect.w+j.r;j.px=j.x}
 return true;
}
function collideJoint(j,f=null){
 const prevX=j.px,prevY=j.py;
 j.contact=false;j.surfaceY=Infinity;j.support=null;
 const floor=groundY(j.x);
 if(j.y+j.r>=floor){
  j.y=floor-j.r;
  if(j.py>j.y)j.py=j.y;
  j.contact=true;j.surfaceY=floor;
 }
 for(const p of platforms)resolvePlatformContact(j,p,prevX,prevY);
 const solids=activeMap===MAP_CRATEPILLARS?cratePillarSolids():activeMap===MAP_LASER?[arenaCrate,...boxes]:activeMap===MAP_SPIKEY?spikeyPlatforms:activeMap===MAP_TREADMILL?treadmillDropRects:boxes;
 for(const solid of solids)resolveSolidRect(j,solid,prevX,prevY);
 // Treat the Middle Ball as a solid, swept physical obstacle even before
 // the chain has ever been struck by a bullet.
 if(activeMap===MAP_MIDDLEBALL)resolveMiddleBallJoint(j,f);
 if(j.contact){
  const impact=j.y-prevY;
  if(j.name==='footL'||j.name==='footR'){
   const vx=j.x-prevX;
   // Normal stance grips the floor; melee drive deliberately lets the feet slide
   // through the repeated contact passes so the attack can carry the whole body.
   const meleeDrive=!!f&&(f.meleeMomentumTimer>0||f.attack.punch>0||f.attack.kick>0);
   const rootSpeed=Math.abs(f?.nodes?.pelvis?f.nodes.pelvis.x-f.nodes.pelvis.px:0);
   const reversing=!!f?.moveInput&&vx*f.moveInput<0;
   const footRetention=meleeDrive?.985:reversing?.04:!f?.moveInput?clamp(.32+rootSpeed*.05,.32,.82):TUNE.groundFriction;
   j.px=j.x-vx*footRetention;
   // Preserve a small impact response so landings still feel springy.
   j.py=impact>5?j.y+Math.min(impact*.08,1.1):j.y;
  }else j.py=j.y;
 }
 if(activeMap===MAP_LASER||activeMap===MAP_SPIKEY||activeMap===MAP_TREADMILL){
  if(j.y-j.r<ARENA_CEILING){j.y=ARENA_CEILING+j.r;j.py=j.y}
  if(j.x-j.r<ARENA_WALL){j.x=ARENA_WALL+j.r;j.px=j.x}
  if(j.x+j.r>WORLD-ARENA_WALL){j.x=WORLD-ARENA_WALL-j.r;j.px=j.x}
 }else{
  if(j.x-j.r<5){j.x=5+j.r;j.px=j.x}
  if(j.x+j.r>WORLD-5){j.x=WORLD-5-j.r;j.px=j.x}
 }
}

