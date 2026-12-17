// Fighter-to-fighter capsule collision solving.
'use strict';

function closestSegmentPair(p1,q1,p2,q2){
 const d1={x:q1.x-p1.x,y:q1.y-p1.y},d2={x:q2.x-p2.x,y:q2.y-p2.y},r={x:p1.x-p2.x,y:p1.y-p2.y};
 const dot=(a,b)=>a.x*b.x+a.y*b.y;
 const a=dot(d1,d1),e=dot(d2,d2),f=dot(d2,r),eps=1e-8;
 let s=0,t=0;
 if(a<=eps&&e<=eps){s=0;t=0}
 else if(a<=eps){s=0;t=clamp(f/e,0,1)}
 else{
  const c=dot(d1,r);
  if(e<=eps){t=0;s=clamp(-c/a,0,1)}
  else{
   const b=dot(d1,d2),denom=a*e-b*b;
   s=denom!==0?clamp((b*f-c*e)/denom,0,1):0;
   t=(b*s+f)/e;
   if(t<0){t=0;s=clamp(-c/a,0,1)}
   else if(t>1){t=1;s=clamp((b-c)/a,0,1)}
  }
 }
 const pointA={x:p1.x+d1.x*s,y:p1.y+d1.y*s};
 const pointB={x:p2.x+d2.x*t,y:p2.y+d2.y*t};
 return{a:pointA,b:pointB,s,t,distance:Math.hypot(pointB.x-pointA.x,pointB.y-pointA.y)};
}
function capsuleInverseMass(f,c,t){
 const ia=NODE_INV_MASS[c.a]??1,ib=NODE_INV_MASS[c.b]??1;
 if(c.a===c.b)return ia;
 const wa=1-t,wb=t;
 return ia*wa*wa+ib*wb*wb;
}
function moveNodeWithoutVelocity(node,dx,dy){
 node.x+=dx;node.y+=dy;node.px+=dx;node.py+=dy;
}
function applyNodeVelocityDelta(node,dvx,dvy){
 node.px-=dvx;node.py-=dvy;
}
function moveCapsulePoint(f,c,t,dx,dy){
 const a=f.nodes[c.a],b=f.nodes[c.b];
 if(c.a===c.b){moveNodeWithoutVelocity(a,dx,dy);return}
 const wa=1-t,wb=t,ia=NODE_INV_MASS[c.a]??1,ib=NODE_INV_MASS[c.b]??1;
 const denom=ia*wa*wa+ib*wb*wb||1;
 moveNodeWithoutVelocity(a,dx*(ia*wa/denom),dy*(ia*wa/denom));
 moveNodeWithoutVelocity(b,dx*(ib*wb/denom),dy*(ib*wb/denom));
}
function applyCapsuleVelocityImpulse(f,c,t,ix,iy){
 const a=f.nodes[c.a],b=f.nodes[c.b];
 if(c.a===c.b){const im=NODE_INV_MASS[c.a]??1;applyNodeVelocityDelta(a,ix*im,iy*im);return}
 const wa=1-t,wb=t,ia=NODE_INV_MASS[c.a]??1,ib=NODE_INV_MASS[c.b]??1;
 applyNodeVelocityDelta(a,ix*ia*wa,iy*ia*wa);
 applyNodeVelocityDelta(b,ix*ib*wb,iy*ib*wb);
}
function capsuleVelocity(f,c,t){
 const a=f.nodes[c.a],b=f.nodes[c.b],va={x:a.x-a.px,y:a.y-a.py};
 if(c.a===c.b)return va;
 const vb={x:b.x-b.px,y:b.y-b.py};
 return{x:va.x+(vb.x-va.x)*t,y:va.y+(vb.y-va.y)*t};
}
function capsuleBounds(f,c){
 const a=f.nodes[c.a],b=f.nodes[c.b],r=c.r;
 return{left:Math.min(a.x,b.x)-r,right:Math.max(a.x,b.x)+r,top:Math.min(a.y,b.y)-r,bottom:Math.max(a.y,b.y)+r};
}
function registerBodyImpact(f,dir,relativeSpeed){
 if(relativeSpeed<7.5||!f.alive||f.knockdownTimer>0||f.recoverPending||f.getUpTimer>0)return;
 f.impactMeter=Math.min(6,f.impactMeter+(relativeSpeed-7.5)*.14);
 if(f.impactMeter>=TUNE.knockdownImpactThreshold)triggerKnockdown(f,dir,clamp(relativeSpeed*.12,1.4,3.3));
}
function collideFighters(){
 for(let pass=0;pass<TUNE.contactSolverPasses;pass++){
  let anyContact=false;
  for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){
   const a=players[i],b=players[j];if(!a.alive||!b.alive)continue;
   let spikeyRamApplied=false;
   if(Math.abs(a.x-b.x)>150||Math.abs(a.y-b.y)>145)continue;
   const contacts=[];
   // Cache each hurtbox once while gathering this pair's contacts.
   const boundsA=HURTBOXES.map(c=>capsuleBounds(a,c));
   const boundsB=HURTBOXES.map(c=>capsuleBounds(b,c));
   for(let ai=0;ai<HURTBOXES.length;ai++){
    const ca=HURTBOXES[ai],ba=boundsA[ai];
    for(let bi=0;bi<HURTBOXES.length;bi++){
     const cb=HURTBOXES[bi],bb=boundsB[bi];
     if(ba.right<bb.left||bb.right<ba.left||ba.bottom<bb.top||bb.bottom<ba.top)continue;
     const hit=closestSegmentPair(a.nodes[ca.a],a.nodes[ca.b],b.nodes[cb.a],b.nodes[cb.b]);
     const penetration=ca.r+cb.r-hit.distance;
     if(penetration>TUNE.contactSlop)contacts.push({ca,cb,hit,penetration});
    }
   }
   contacts.sort((x,y)=>y.penetration-x.penetration);
   for(const contact of contacts.slice(0,7)){
    const {ca,cb,hit,penetration}=contact;
    const nx=hit.distance>.0001?(hit.b.x-hit.a.x)/hit.distance:(Math.sign(b.x-a.x)||1);
    const ny=hit.distance>.0001?(hit.b.y-hit.a.y)/hit.distance:0;
    const invA=capsuleInverseMass(a,ca,hit.s),invB=capsuleInverseMass(b,cb,hit.t),invSum=invA+invB||1;
    const correction=Math.min(penetration-TUNE.contactSlop,TUNE.maxContactCorrection)*.72;
    moveCapsulePoint(a,ca,hit.s,-nx*correction*invA/invSum,-ny*correction*invA/invSum);
    moveCapsulePoint(b,cb,hit.t,nx*correction*invB/invSum,ny*correction*invB/invSum);
    anyContact=true;
    if(pass===0){
     const va=capsuleVelocity(a,ca,hit.s),vb=capsuleVelocity(b,cb,hit.t);
     const rvx=vb.x-va.x,rvy=vb.y-va.y,vn=rvx*nx+rvy*ny;
     if(vn<0){
      const impulse=-(1+TUNE.fighterContactRestitution)*vn/invSum;
      applyCapsuleVelocityImpulse(a,ca,hit.s,-nx*impulse,-ny*impulse);
      applyCapsuleVelocityImpulse(b,cb,hit.t,nx*impulse,ny*impulse);
      const tx=-ny,ty=nx,vt=rvx*tx+rvy*ty;
      const jt=clamp(-vt/invSum,-TUNE.fighterContactFriction*impulse,TUNE.fighterContactFriction*impulse);
      applyCapsuleVelocityImpulse(a,ca,hit.s,-tx*jt,-ty*jt);
      applyCapsuleVelocityImpulse(b,cb,hit.t,tx*jt,ty*jt);
      if(!spikeyRamApplied&&activeMap===MAP_SPIKEY&&(ca.part==='head'||ca.part==='torso'||cb.part==='head'||cb.part==='torso')){
       const redDirection=-spikeyAIZones().safeDir;
       const aRams=b.ai&&a.ai&&a.aiBrain?.spikeyPushTargetId===b.id&&Math.sign(a.moveInput)===redDirection&&Math.sign(b.x-a.x)===redDirection;
       const bRams=a.ai&&b.ai&&b.aiBrain?.spikeyPushTargetId===a.id&&Math.sign(b.moveInput)===redDirection&&Math.sign(a.x-b.x)===redDirection;
       if(aRams){impulseMany(b,NODE_NAMES,redDirection*.82,-.045);spikeyRamApplied=true}
       else if(bRams){impulseMany(a,NODE_NAMES,redDirection*.82,-.045);spikeyRamApplied=true}
      }
      if(ca.part==='head'||ca.part==='torso')registerBodyImpact(a,-nx,Math.abs(vn));
      if(cb.part==='head'||cb.part==='torso')registerBodyImpact(b,nx,Math.abs(vn));
     }
    }
   }
  }
  if(anyContact){
   for(const f of players){
    if(!f.alive)continue;
    solveSkeleton(f);
    for(const name of NODE_NAMES)collideJoint(f.nodes[name],f);
    solveSkeleton(f);
    for(const name of NODE_NAMES)collideJoint(f.nodes[name],f);
    f.grounded=f.nodes.footL.contact||f.nodes.footR.contact;
    f.x=root(f).x;f.y=root(f).y;
   }
  }else break;
 }
}
