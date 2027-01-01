// Canvas rendering, arena drawing, fighters, HUD and visual effects.
'use strict';

// ================================================================
// Rendering and atmosphere: parallax silhouettes, drifting haze,
// vignette, trails, muzzle flashes, casings, sparks and dust.
// ================================================================
let ambience=[];for(let i=0;i<34;i++)ambience.push({x:rand(0,WORLD),y:rand(50,490),r:rand(1,3),speed:rand(.12,.45),alpha:rand(.04,.15)});
const backgroundFogCache=new Map(),backgroundOverlayCache=new Map();
function getBackgroundFog(color){
 let canvas=backgroundFogCache.get(color);if(canvas)return canvas;
 canvas=document.createElement('canvas');canvas.width=96;canvas.height=96;
 const c=canvas.getContext('2d'),g=c.createRadialGradient(48,48,2,48,48,48);
 g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,96,96);
 backgroundFogCache.set(color,canvas);return canvas;
}
function getBackgroundLightOverlay(color){
 let canvas=backgroundOverlayCache.get(color);if(canvas)return canvas;
 canvas=document.createElement('canvas');canvas.width=W/2;canvas.height=H/2;
 const c=canvas.getContext('2d'),cx=canvas.width/2,cy=canvas.height/2;
 const glow=c.createRadialGradient(cx,cy,12,cx,cy,260);glow.addColorStop(0,color);glow.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=glow;c.fillRect(0,0,canvas.width,canvas.height);
 const vignette=c.createRadialGradient(cx,cy,72,cx,cy,310);vignette.addColorStop(.45,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(0,0,0,.48)');c.fillStyle=vignette;c.fillRect(0,0,canvas.width,canvas.height);
 backgroundOverlayCache.set(color,canvas);return canvas;
}
function drawBackground(){
 const theme=activeMap===MAP_GREENERY
  ?{top:'#10272b',mid:'#18383a',bottom:'#071316',far:'#1d3834',near:'#132b29',glow:'rgba(71,195,204,.12)',dust:'rgba(177,206,157,.10)'}
  :activeMap===MAP_ORIGINAL
  ?{top:'#263a35',mid:'#786044',bottom:'#17221e',far:'#354a3e',near:'#26372e',glow:'rgba(226,170,91,.14)',dust:'rgba(255,208,139,.16)'}
  :activeMap===MAP_MADBALL
  ?{top:'#260f25',mid:'#4a1427',bottom:'#100d1c',far:'#4a1b31',near:'#2d1528',glow:'rgba(234,32,73,.18)',dust:'rgba(255,85,105,.16)'}
  :activeMap===MAP_MIDDLEBALL
  ?{top:'#252e30',mid:'#524b42',bottom:'#10151b',far:'#45504a',near:'#303c36',glow:'rgba(255,64,86,.17)',dust:'rgba(255,99,112,.15)'}
  :activeMap===MAP_SPIKEY
  ?{top:'#172331',mid:'#36404a',bottom:'#0b1119',far:'#293743',near:'#1c2a35',glow:'rgba(215,237,255,.13)',dust:'rgba(211,230,242,.11)'}
  :activeMap===MAP_CRATEPILLARS
  ?{top:'#101722',mid:'#1c2832',bottom:'#070b12',far:'#26303a',near:'#141e28',glow:'rgba(238,190,67,.17)',dust:'rgba(255,218,116,.13)'}
  :{top:'#101b38',mid:'#182c4b',bottom:'#080e1d',far:'#1b3150',near:'#122641',glow:'rgba(75,202,255,.16)',dust:'rgba(112,226,255,.14)'};
 const g=ctx.createLinearGradient(0,0,0,H);
 g.addColorStop(0,theme.top);g.addColorStop(.58,theme.mid);g.addColorStop(1,theme.bottom);
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 for(let layer=0;layer<3;layer++){
  ctx.fillStyle=layer===0?theme.far:layer===1?theme.near:theme.bottom;
  const parallax=.08+layer*.07;ctx.beginPath();ctx.moveTo(0,H);
  for(let x=0;x<=W+30;x+=24){
   const wx=x+cameraX*parallax,top=355-layer*36+Math.sin(wx*.009+layer)*18+Math.sin(wx*.023)*10;
   ctx.lineTo(x,top);
  }
  ctx.lineTo(W,H);ctx.closePath();ctx.fill();
 }
 if(activeMap===MAP_ORIGINAL){
  for(let x=45;x<W;x+=125){
   const h=34+(x*7%48);ctx.fillStyle='rgba(12,20,22,.32)';
   ctx.fillRect(x,344-h,38,h);ctx.fillRect(x+42,350-h*.65,24,h*.65);
   ctx.strokeStyle='rgba(230,191,131,.16)';ctx.lineWidth=3;ctx.strokeRect(x+3,347-h,32,h-5);
  }
 }else if(activeMap===MAP_SPIKEY){
  ctx.strokeStyle='rgba(230,244,255,.075)';ctx.lineWidth=1;
  for(let x=30;x<W;x+=70){ctx.beginPath();ctx.moveTo(x,90);ctx.lineTo(x,470);ctx.stroke()}
  for(let y=135;y<470;y+=58){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
  for(let x=65;x<W;x+=145){ctx.fillStyle='rgba(231,243,255,.22)';ctx.fillRect(x,170+(x%4)*13,2,24)}
 }else if(activeMap===MAP_LASER){
  ctx.strokeStyle='rgba(102,214,255,.12)';ctx.lineWidth=1;
  for(let x=40;x<W;x+=80){ctx.beginPath();ctx.moveTo(x,120);ctx.lineTo(x,455);ctx.stroke()}
  for(let y=160;y<470;y+=62){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
  for(let x=90;x<W;x+=180){ctx.fillStyle='rgba(79,211,255,.26)';ctx.beginPath();ctx.arc(x,180+(x%3)*22,3,0,Math.PI*2);ctx.fill()}
 }else{
  const moon=ctx.createRadialGradient(W*.78,210,8,W*.78,210,92);
  moon.addColorStop(0,'rgba(255,75,99,.42)');moon.addColorStop(1,'rgba(255,75,99,0)');
  ctx.fillStyle=moon;ctx.fillRect(W*.78-100,110,200,200);
  ctx.fillStyle='rgba(9,6,18,.38)';ctx.beginPath();ctx.moveTo(0,355);
  for(let x=0;x<=W;x+=42)ctx.lineTo(x,310+Math.sin(x*.013)*26+(x%5)*3);
  ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
 }
 for(let i=0;i<4;i++){
  const x=((i*310-cameraX*.12+performance.now()*.006)%1350)-150;
  ctx.drawImage(getBackgroundFog(theme.glow),x-230,180,460,340);
 }
 for(const p of ambience){
  p.x+=p.speed;if(p.x>WORLD)p.x=0;const x=p.x-cameraX*.35;
  if(x>-5&&x<W+5){
   ctx.fillStyle=theme.dust;ctx.globalAlpha=p.alpha*5;ctx.beginPath();ctx.arc(x,p.y,p.r,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  }
 }
 ctx.drawImage(getBackgroundLightOverlay(theme.glow),0,0,W,H);
}
function drawOriginalTerrain(){
 ctx.save();ctx.translate(-cameraX,0);
 ctx.beginPath();ctx.moveTo(0,groundY(0));
 for(let x=0;x<=WORLD;x+=10)ctx.lineTo(x,groundY(x));
 ctx.lineTo(WORLD,H+100);ctx.lineTo(0,H+100);ctx.closePath();
 const dirt=ctx.createLinearGradient(0,430,0,H);dirt.addColorStop(0,'#26334a');dirt.addColorStop(1,'#101a2a');
 ctx.fillStyle=dirt;ctx.fill();
 ctx.strokeStyle='#d4b984';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,groundY(0));
 for(let x=0;x<=WORLD;x+=10)ctx.lineTo(x,groundY(x));ctx.stroke();
 for(const p of platforms){
  ctx.fillStyle='#182d48';ctx.fillRect(p.x,p.y,p.w,p.h);
  ctx.fillStyle='#d9c18a';ctx.fillRect(p.x,p.y,p.w,4);
  ctx.fillStyle='#080f1b';ctx.fillRect(p.x,p.y+p.h-3,p.w,4);
  ctx.fillStyle='rgba(255,255,255,.06)';ctx.fillRect(p.x+7,p.y+6,p.w-14,2);
 }
 for(const b of boxes){
  ctx.fillStyle='#896742';ctx.fillRect(b.x,b.y,b.w,b.h);
  ctx.strokeStyle='#d1aa72';ctx.lineWidth=2;ctx.strokeRect(b.x+1,b.y+1,b.w-2,b.h-2);
  ctx.beginPath();ctx.moveTo(b.x+5,b.y+5);ctx.lineTo(b.x+b.w-5,b.y+b.h-5);
  ctx.moveTo(b.x+b.w-5,b.y+5);ctx.lineTo(b.x+5,b.y+b.h-5);ctx.stroke();
 }
 ctx.restore();
}
function drawMadBallTerrain(){
 ctx.save();ctx.translate(-cameraX,0);
 ctx.fillStyle='#222735';ctx.beginPath();ctx.moveTo(0,MADBALL_FLOOR-10);
 for(let x=0;x<=WORLD;x+=55){const y=235+Math.sin(x*.006)*36+Math.sin(x*.017)*24;ctx.lineTo(x,y)}
 ctx.lineTo(WORLD,MADBALL_FLOOR);ctx.lineTo(0,MADBALL_FLOOR);ctx.closePath();ctx.fill();
 ctx.fillStyle='#30303a';ctx.beginPath();ctx.moveTo(0,MADBALL_FLOOR-22);
 for(let x=0;x<=WORLD;x+=70){const y=300+Math.sin(x*.009+1.3)*26+Math.sin(x*.021)*12;ctx.lineTo(x,y)}
 ctx.lineTo(WORLD,MADBALL_FLOOR);ctx.lineTo(0,MADBALL_FLOOR);ctx.closePath();ctx.fill();
 // Decorative dead trees and crimson bushes. These are not physical objects.
 const tree=(x,scale=1)=>{
  const y=madBallGroundY(x);ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.strokeStyle='#28121f';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();
  ctx.moveTo(0,0);ctx.lineTo(-2,-29);ctx.lineTo(-9,-42);ctx.moveTo(-2,-27);ctx.lineTo(9,-37);ctx.lineTo(14,-53);ctx.moveTo(2,-31);ctx.lineTo(1,-48);ctx.stroke();
  ctx.strokeStyle='#c51b45';ctx.lineWidth=2.4;ctx.beginPath();
  ctx.moveTo(-9,-42);ctx.lineTo(-14,-51);ctx.moveTo(9,-37);ctx.lineTo(16,-43);ctx.moveTo(14,-53);ctx.lineTo(19,-60);ctx.moveTo(1,-48);ctx.lineTo(-3,-57);ctx.stroke();
  for(const [bx,by] of [[-14,-51],[16,-43],[19,-60],[-3,-57]]){ctx.fillStyle='#ed2853';ctx.beginPath();ctx.arc(bx,by,2.7,0,Math.PI*2);ctx.fill()}
  ctx.restore();
 };
 const bush=(x,scale=1)=>{
  const y=madBallGroundY(x);ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.fillStyle='#4a102b';ctx.beginPath();ctx.ellipse(0,-7,24,9,0,0,Math.PI*2);ctx.ellipse(-13,-5,13,7,-.2,0,Math.PI*2);ctx.ellipse(14,-6,15,8,.15,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#d21c48';ctx.beginPath();ctx.moveTo(-23,-5);ctx.lineTo(-13,-12);ctx.lineTo(-5,-8);ctx.lineTo(4,-14);ctx.lineTo(15,-8);ctx.lineTo(24,-5);ctx.closePath();ctx.fill();ctx.restore();
 };
 tree(175,.95);tree(920,.72);tree(1460,.9);tree(1780,.65);
 bush(60,1.15);bush(540,.9);bush(1040,1.05);bush(1350,.82);bush(1850,1.1);
 ctx.beginPath();ctx.moveTo(0,madBallGroundY(0));
 for(let x=0;x<=WORLD;x+=5)ctx.lineTo(x,madBallGroundY(x));
 ctx.lineTo(WORLD,H+120);ctx.lineTo(0,H+120);ctx.closePath();
 const dirt=ctx.createLinearGradient(0,MADBALL_FLOOR,0,H+100);dirt.addColorStop(0,'#140b1c');dirt.addColorStop(.5,'#0d0b19');dirt.addColorStop(1,'#070b16');ctx.fillStyle=dirt;ctx.fill();
 ctx.strokeStyle='#c3143e';ctx.lineWidth=7;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(0,madBallGroundY(0));
 for(let x=0;x<=WORLD;x+=5)ctx.lineTo(x,madBallGroundY(x));ctx.stroke();
 for(let x=10;x<WORLD;x+=26){
  const y=madBallGroundY(x);if(y>MADBALL_FLOOR+16)continue;
  ctx.strokeStyle=x%3===0?'#ef234d':'#aa163b';ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(x,y-2);ctx.lineTo(x-3,y-9-(x%4));ctx.moveTo(x+2,y-2);ctx.lineTo(x+5,y-7-(x%3));ctx.stroke();
 }
 for(const center of MADBALL_DIPS){
  ctx.strokeStyle='rgba(235,34,77,.95)';ctx.lineWidth=3;ctx.beginPath();
  ctx.moveTo(center-MADBALL_DIP_HALF-MADBALL_DIP_RAMP,MADBALL_FLOOR);
  ctx.lineTo(center-MADBALL_DIP_HALF,MADBALL_FLOOR+MADBALL_DIP_DEPTH);
  ctx.lineTo(center+MADBALL_DIP_HALF,MADBALL_FLOOR+MADBALL_DIP_DEPTH);
  ctx.lineTo(center+MADBALL_DIP_HALF+MADBALL_DIP_RAMP,MADBALL_FLOOR);ctx.stroke();
 }
 ctx.restore();
}
function drawMiddleBallTerrain(){
 ctx.save();ctx.translate(-cameraX,0);
 const groundStart=MIDDLEBALL_GROUND_START,groundEnd=MIDDLEBALL_GROUND_END;
 // The island is missing its far ends, leaving open pits beside climbable walls.
 ctx.fillStyle='#111924';
 ctx.fillRect(0,MIDDLEBALL_FLOOR-24,groundStart,H+160-MIDDLEBALL_FLOOR+24);
 ctx.fillRect(groundEnd,MIDDLEBALL_FLOOR-24,WORLD-groundEnd,H+160-MIDDLEBALL_FLOOR+24);
 ctx.fillStyle='#202a2c';ctx.beginPath();ctx.moveTo(groundStart,286);
 for(let x=groundStart;x<=groundEnd;x+=48)ctx.lineTo(x,245+Math.sin(x*.005)*25+Math.sin(x*.014)*16);
 ctx.lineTo(groundEnd,MIDDLEBALL_FLOOR);ctx.lineTo(groundStart,MIDDLEBALL_FLOOR);ctx.closePath();ctx.fill();
 ctx.fillStyle='#303a36';ctx.beginPath();ctx.moveTo(groundStart,330);
 for(let x=groundStart;x<=groundEnd;x+=62)ctx.lineTo(x,312+Math.sin(x*.008+1.2)*18);
 ctx.lineTo(groundEnd,MIDDLEBALL_FLOOR);ctx.lineTo(groundStart,MIDDLEBALL_FLOOR);ctx.closePath();ctx.fill();
 const tree=(x,scale=1)=>{
  const y=middleBallGroundY(x);ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.strokeStyle='#341827';ctx.lineWidth=12;ctx.lineCap='round';ctx.beginPath();
  ctx.moveTo(0,0);ctx.lineTo(1,-38);ctx.lineTo(-8,-65);ctx.lineTo(-2,-90);
  ctx.moveTo(0,-40);ctx.lineTo(20,-66);ctx.lineTo(28,-91);
  ctx.moveTo(-7,-62);ctx.lineTo(-27,-83);ctx.lineTo(-34,-102);ctx.stroke();
  ctx.strokeStyle='#672039';ctx.lineWidth=5;ctx.beginPath();
  ctx.moveTo(0,-36);ctx.lineTo(-1,-71);ctx.moveTo(12,-55);ctx.lineTo(31,-82);
  ctx.moveTo(-13,-70);ctx.lineTo(-35,-91);ctx.stroke();
  const crowns=[[0,-111,31],[-25,-104,25],[24,-108,27],[-8,-134,25],[31,-127,21],[-35,-128,18],[6,-92,22]];
  for(let i=0;i<crowns.length;i++){
   const [cx,cy,r]=crowns[i];
   ctx.fillStyle=i%3===0?'#f13b55':i%3===1?'#d92749':'#b91b3c';
   ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='rgba(255,137,145,.35)';
  for(const [lx,ly] of [[-20,-119],[9,-140],[34,-125],[-38,-132],[23,-94]]){
   ctx.beginPath();ctx.arc(lx,ly,4,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 };
 const bush=(x,scale=1)=>{
  const y=middleBallGroundY(x);ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.fillStyle='#4e1730';ctx.beginPath();
  ctx.ellipse(0,-7,27,9,0,0,Math.PI*2);ctx.ellipse(-13,-6,15,8,-.2,0,Math.PI*2);
  ctx.ellipse(16,-6,17,8,.2,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#dc244a';ctx.beginPath();ctx.moveTo(-27,-5);ctx.lineTo(-16,-15);
  ctx.lineTo(-5,-9);ctx.lineTo(4,-16);ctx.lineTo(17,-9);ctx.lineTo(28,-5);
  ctx.closePath();ctx.fill();ctx.restore();
 };
 tree(305,1.05);tree(755,.72);tree(1700,.9);tree(2000,.66);
 bush(185,1);bush(650,.85);bush(950,.9);bush(1460,1.05);bush(2070,.9);
 // Soil island with a subtle bump along its grass line.
 ctx.beginPath();ctx.moveTo(groundStart,middleBallGroundY(groundStart));
 for(let x=groundStart;x<=groundEnd;x+=5)ctx.lineTo(x,middleBallGroundY(x));
 ctx.lineTo(groundEnd,H+140);ctx.lineTo(groundStart,H+140);ctx.closePath();
 const dirt=ctx.createLinearGradient(0,MIDDLEBALL_FLOOR,0,H+140);
 dirt.addColorStop(0,'#2a1b2a');dirt.addColorStop(.44,'#171825');dirt.addColorStop(1,'#090f18');
 ctx.fillStyle=dirt;ctx.fill();
 ctx.strokeStyle='#e1284d';ctx.lineWidth=7;ctx.lineJoin='round';ctx.beginPath();
 ctx.moveTo(groundStart,middleBallGroundY(groundStart));
 for(let x=groundStart;x<=groundEnd;x+=5)ctx.lineTo(x,middleBallGroundY(x));
 ctx.stroke();
 for(let x=groundStart+5;x<groundEnd;x+=22){
  const y=middleBallGroundY(x);ctx.strokeStyle=x%3===0?'#f14860':'#b91b40';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x,y-1);ctx.lineTo(x-3,y-8-(x%4));
  ctx.moveTo(x+2,y-1);ctx.lineTo(x+5,y-6-(x%3));ctx.stroke();
 }
 for(const x of [groundStart,groundEnd]){
  ctx.fillStyle='#111824';ctx.fillRect(x-5,MIDDLEBALL_FLOOR,10,150);
  ctx.strokeStyle='#a91d3d';ctx.lineWidth=3;ctx.beginPath();
  ctx.moveTo(x-5,MIDDLEBALL_FLOOR);ctx.lineTo(x-5,MIDDLEBALL_FLOOR+150);ctx.stroke();
 }
 // These visible world-edge walls match the existing wall-jump collision bounds.
 const wallGrad=ctx.createLinearGradient(0,180,18,180);
 wallGrad.addColorStop(0,'#090f18');wallGrad.addColorStop(1,'#34403a');
 ctx.fillStyle=wallGrad;ctx.fillRect(0,130,15,H+100-130);
 ctx.fillRect(WORLD-15,130,15,H+100-130);
 ctx.strokeStyle='rgba(226,42,75,.7)';ctx.lineWidth=3;ctx.beginPath();
 ctx.moveTo(15,130);ctx.lineTo(15,H+100);ctx.moveTo(WORLD-15,130);ctx.lineTo(WORLD-15,H+100);ctx.stroke();
 ctx.restore();
}
function drawMiddleBall(){
 if(activeMap!==MAP_MIDDLEBALL)return;
 const pose=middleBallPose(),angle=middleBall.angle;
 ctx.save();ctx.translate(-cameraX,0);
 // Ceiling eye, fixed-pivot chain, then the ball attached to its lower end.
 ctx.fillStyle='#0b1028';ctx.strokeStyle='#263b68';ctx.lineWidth=4;
 ctx.beginPath();ctx.arc(MIDDLEBALL_ANCHOR_X,MIDDLEBALL_ANCHOR_Y,12,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.fillStyle='#e64b72';ctx.beginPath();ctx.arc(MIDDLEBALL_ANCHOR_X,MIDDLEBALL_ANCHOR_Y,5,0,Math.PI*2);ctx.fill();
 const unitX=Math.sin(angle),unitY=Math.cos(angle);
 const chainAngle=-angle;
 for(let i=0;i<MIDDLEBALL_LINKS;i++){
  const along=(i+.5)*MIDDLEBALL_LINK_LENGTH;
  const x=MIDDLEBALL_ANCHOR_X+unitX*along,y=MIDDLEBALL_ANCHOR_Y+unitY*along;
  ctx.save();ctx.translate(x,y);ctx.rotate(chainAngle+(i%2===0?-.035:.035));
  ctx.fillStyle='#11172e';ctx.strokeStyle='#07102a';ctx.lineWidth=2.5;
  ctx.fillRect(-6,-12,12,24);ctx.strokeRect(-6,-12,12,24);
  ctx.strokeStyle='#324777';ctx.lineWidth=1.7;ctx.strokeRect(-3.5,-9,7,18);
  ctx.restore();
 }
 // Reinforced shackle visibly connects the chain to the spiked wrecking ball.
 const attachX=pose.x-unitX*MIDDLEBALL_RADIUS*.83,attachY=pose.y-unitY*MIDDLEBALL_RADIUS*.83;
 ctx.save();ctx.translate(attachX,attachY);ctx.rotate(chainAngle);
 ctx.fillStyle='#171d36';ctx.strokeStyle='#52668a';ctx.lineWidth=3;
 ctx.fillRect(-8,-8,16,16);ctx.strokeRect(-8,-8,16,16);ctx.restore();
 ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(middleBall.rotation);
 for(let i=0;i<MIDDLEBALL_SPIKES;i++){
  const a=i*Math.PI*2/MIDDLEBALL_SPIKES,half=Math.PI/MIDDLEBALL_SPIKES*.72;
  ctx.fillStyle='#03051b';ctx.beginPath();
  ctx.moveTo(Math.cos(a-half)*(MIDDLEBALL_RADIUS-3),Math.sin(a-half)*(MIDDLEBALL_RADIUS-3));
  ctx.lineTo(Math.cos(a)*MIDDLEBALL_OUTER,Math.sin(a)*MIDDLEBALL_OUTER);
  ctx.lineTo(Math.cos(a+half)*(MIDDLEBALL_RADIUS-3),Math.sin(a+half)*(MIDDLEBALL_RADIUS-3));
  ctx.closePath();ctx.fill();
 }
 const g=ctx.createRadialGradient(-MIDDLEBALL_RADIUS*.32,-MIDDLEBALL_RADIUS*.34,5,0,0,MIDDLEBALL_RADIUS);
 g.addColorStop(0,'#151a3c');g.addColorStop(.5,'#070b28');g.addColorStop(1,'#010313');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,MIDDLEBALL_RADIUS,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#182044';ctx.lineWidth=3;ctx.stroke();
 ctx.restore();ctx.restore();
}
function drawMiddleBallStatus(){
 if(activeMap!==MAP_MIDDLEBALL||mode==='menu')return;
 ctx.save();ctx.textAlign='center';ctx.font='900 11px system-ui';ctx.fillStyle='#ff8295';
 ctx.shadowColor='#210b18';ctx.shadowBlur=5;
 ctx.fillText('MIDDLE BALL · SHOOT TO SWING · SPIKES DRAIN 50% HP / SECOND',W/2,101);
 ctx.restore();
}
function drawMadBall(){
 // The ball must never render outside its own arena, even if stale state exists.
 if(activeMap!==MAP_MADBALL)return;
 const h=madBallHazard;if(!h.active)return;
 ctx.save();ctx.translate(h.x-cameraX,h.y);ctx.rotate(h.rotation);
 const spikeCount=32;
 for(let i=0;i<spikeCount;i++){
  const a=i*Math.PI*2/spikeCount,half=Math.PI/spikeCount*.72;
  ctx.fillStyle='#03051b';ctx.beginPath();
  ctx.moveTo(Math.cos(a-half)*(MADBALL_RADIUS-4),Math.sin(a-half)*(MADBALL_RADIUS-4));
  ctx.lineTo(Math.cos(a)*MADBALL_OUTER,Math.sin(a)*MADBALL_OUTER);
  ctx.lineTo(Math.cos(a+half)*(MADBALL_RADIUS-4),Math.sin(a+half)*(MADBALL_RADIUS-4));
  ctx.closePath();ctx.fill();
 }
 const g=ctx.createRadialGradient(-MADBALL_RADIUS*.3,-MADBALL_RADIUS*.35,8,0,0,MADBALL_RADIUS);
 g.addColorStop(0,'#10122f');g.addColorStop(.48,'#05071e');g.addColorStop(1,'#010210');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,MADBALL_RADIUS,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#11142f';ctx.lineWidth=3;ctx.stroke();ctx.restore();
}
function drawMadBallStatus(){
 if(activeMap!==MAP_MADBALL||mode==='menu')return;
 let message,color;
 if(madBallHazard.passed){message='MAD BALL CLEARED · RESET AND FIGHT AGAIN';color='#b9d5c5'}
 else if(madBallHazard.active){message='MAD BALL! ONE FIGHTER PER DIP · HOLD YOUR SPOT';color='#ff5276'}
 else if(madBallHazard.elapsed>7.2){message='MAD BALL IN '+Math.max(0,MADBALL_START_TIME-madBallHazard.elapsed).toFixed(1)+'s · CLAIM A DIP';color='#ff9b9b'}
 else{message='MAD BALL IN '+Math.max(0,MADBALL_START_TIME-madBallHazard.elapsed).toFixed(1)+'s · ONE LESS SHELTER THAN FIGHTERS';color='#e7a6b4'}
 ctx.save();ctx.textAlign='center';ctx.font='900 13px system-ui';ctx.fillStyle=color;ctx.shadowColor='#090610';ctx.shadowBlur=6;ctx.fillText(message,W/2,105);ctx.restore();
}
function drawSpikeyTerrain(){
 ctx.save();ctx.translate(-cameraX,0);
 const wallGrad=ctx.createLinearGradient(0,ARENA_CEILING,0,ARENA_FLOOR);
 wallGrad.addColorStop(0,'#1a2432');wallGrad.addColorStop(1,'#111720');
 ctx.fillStyle=wallGrad;ctx.fillRect(0,ARENA_CEILING,WORLD,ARENA_FLOOR-ARENA_CEILING);
 ctx.fillStyle='#070b20';ctx.fillRect(0,ARENA_CEILING-12,WORLD,20);
 ctx.fillStyle='#29394b';ctx.fillRect(0,ARENA_CEILING,WORLD,4);
 ctx.fillStyle='#090d20';ctx.fillRect(0,ARENA_CEILING,ARENA_WALL,ARENA_FLOOR-ARENA_CEILING);
 ctx.fillRect(WORLD-ARENA_WALL,ARENA_CEILING,ARENA_WALL,ARENA_FLOOR-ARENA_CEILING);
 ctx.fillStyle='#344355';ctx.fillRect(ARENA_WALL,ARENA_CEILING,3,ARENA_FLOOR-ARENA_CEILING);
 ctx.fillRect(WORLD-ARENA_WALL-3,ARENA_CEILING,3,ARENA_FLOOR-ARENA_CEILING);
 const floorGrad=ctx.createLinearGradient(0,ARENA_FLOOR,0,H+100);
 floorGrad.addColorStop(0,'#34404b');floorGrad.addColorStop(1,'#111923');
 ctx.fillStyle=floorGrad;ctx.fillRect(0,ARENA_FLOOR,WORLD,H+100-ARENA_FLOOR);
 ctx.fillStyle='#dce8f1';ctx.shadowColor='#f5fbff';ctx.shadowBlur=12;
 ctx.fillRect(ARENA_WALL,ARENA_FLOOR-3,WORLD-ARENA_WALL*2,4);ctx.shadowBlur=0;
 const railX=72,railY=-155,railW=WORLD-144,railH=48;
 ctx.fillStyle='#080a2a';ctx.fillRect(railX,railY,railW,railH);
 ctx.fillStyle='#11143a';ctx.fillRect(railX,railY+railH-5,railW,5);
 for(let x=railX+14;x<railX+railW-8;x+=35){
  ctx.fillStyle='#080a2a';ctx.beginPath();ctx.moveTo(x,railY+railH-1);ctx.lineTo(x+12,railY+railH+27);ctx.lineTo(x+25,railY+railH-1);ctx.closePath();ctx.fill();
 }
 for(const p of spikeyPlatforms){ctx.fillStyle='rgba(225,239,250,.045)';ctx.fillRect(p.x,ARENA_CEILING+62,p.w,ARENA_FLOOR-ARENA_CEILING-62)}
 ctx.restore();
}
function drawSpikeyPlatforms(){
 if(activeMap!==MAP_SPIKEY)return;
 ctx.save();ctx.translate(-cameraX,0);
 const activePair=spikeyActivePair();
 for(const p of spikeyPlatforms){
  const active=activePair.includes(p);
  ctx.save();ctx.shadowColor=active?'#cfeeff':'#8294ad';ctx.shadowBlur=active?9:5;
  ctx.fillStyle='#070a24';
  const teeth=Math.floor(p.w/31),step=p.w/teeth;
  for(let i=0;i<teeth;i++){
   const x=p.x+i*step+step*0.08;
   ctx.beginPath();ctx.moveTo(x,p.y+p.h-1);ctx.lineTo(x+step*0.48,p.y+p.h+p.spikeDepth);ctx.lineTo(x+step*0.92,p.y+p.h-1);ctx.closePath();ctx.fill();
   ctx.strokeStyle='rgba(43,54,91,0.8)';ctx.lineWidth=1;ctx.stroke();
  }
  const body=ctx.createLinearGradient(p.x,p.y,p.x,p.y+p.h);
  body.addColorStop(0,'#11152f');body.addColorStop(0.58,'#080c28');body.addColorStop(1,'#030718');
  ctx.fillStyle=body;ctx.fillRect(p.x,p.y,p.w,p.h);
  ctx.strokeStyle=active?'#202744':'#171d35';ctx.lineWidth=2;ctx.strokeRect(p.x+1,p.y+1,p.w-2,p.h-2);
  ctx.fillStyle='#f2f8ff';ctx.shadowColor='#cfeeff';ctx.shadowBlur=active?14:7;
  ctx.fillRect(p.x,p.y-2,p.w,8);ctx.shadowBlur=0;
  ctx.fillStyle='rgba(255,255,255,0.12)';ctx.fillRect(p.x+12,p.y+12,p.w-24,2);
  ctx.restore();
 }
 ctx.restore();
}


function drawCratePillarTerrain(){
 ctx.save();ctx.translate(-cameraX,0);
 const g=ctx.createLinearGradient(0,0,0,H+100);
 g.addColorStop(0,'#111c29');g.addColorStop(.58,'#0b121c');g.addColorStop(1,'#050910');
 ctx.fillStyle=g;ctx.fillRect(0,0,WORLD,H+120);
 for(let x=35;x<WORLD;x+=190){
  ctx.fillStyle='rgba(193,158,75,.055)';ctx.fillRect(x,115,3,280);
  ctx.fillStyle='rgba(230,203,113,.10)';ctx.fillRect(x+7,185,2,95);
 }
 ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(0,ARENA_FLOOR,WORLD,H+120-ARENA_FLOOR);
 ctx.restore();
}

function drawCratePillars(){
 if(activeMap!==MAP_CRATEPILLARS)return;
 ctx.save();ctx.translate(-cameraX,0);
 for(const pillar of cratePillars){
  const base=pillar.base;
  const baseGrad=ctx.createLinearGradient(base.x,base.y,base.x+base.w,base.y+base.h);
  baseGrad.addColorStop(0,'#e0c64a');baseGrad.addColorStop(.48,'#ad8d28');baseGrad.addColorStop(1,'#69521b');
  ctx.fillStyle=baseGrad;ctx.fillRect(base.x,base.y,base.w,base.h);
  ctx.fillStyle='#f7e95b';ctx.fillRect(base.x-3,base.y-4,base.w+6,7);
  ctx.fillStyle='rgba(255,249,169,.38)';ctx.fillRect(base.x+10,base.y+10,4,base.h-18);
  ctx.fillStyle='rgba(53,42,15,.52)';ctx.fillRect(base.x+base.w-12,base.y+8,5,base.h-8);
  ctx.strokeStyle='rgba(255,239,119,.78)';ctx.lineWidth=2;ctx.strokeRect(base.x+1,base.y+1,base.w-2,base.h-2);
  for(let rib=18;rib<base.h-8;rib+=24){ctx.fillStyle='rgba(71,55,16,.19)';ctx.fillRect(base.x+17,base.y+rib,base.w-34,2)}
  for(const block of pillar.blocks){
   if(block.broken){
    if(block.debrisLife>0){
     ctx.save();ctx.globalAlpha=clamp(block.debrisLife/.58,0,1);
     ctx.translate(block.debrisX,block.debrisY);ctx.rotate(block.debrisAngle);
     ctx.fillStyle='#ad842e';ctx.strokeStyle='#f0c755';ctx.lineWidth=3;
     ctx.fillRect(-block.w*.5,-block.h*.38,block.w,block.h*.76);
     ctx.strokeRect(-block.w*.5,-block.h*.38,block.w,block.h*.76);
     ctx.restore();
    }
    continue;
   }
   const g=ctx.createLinearGradient(block.x,block.y,block.x+block.w,block.y+block.h);
   g.addColorStop(0,'#d1aa43');g.addColorStop(.46,'#aa812c');g.addColorStop(1,'#6d501d');
   ctx.fillStyle=g;ctx.fillRect(block.x,block.y,block.w,block.h);
   ctx.strokeStyle='#efce69';ctx.lineWidth=3;ctx.strokeRect(block.x+1.5,block.y+1.5,block.w-3,block.h-3);
   ctx.strokeStyle='rgba(62,43,13,.82)';ctx.lineWidth=2;ctx.strokeRect(block.x+7,block.y+7,block.w-14,block.h-14);
   ctx.beginPath();ctx.moveTo(block.x+8,block.y+block.h-9);ctx.lineTo(block.x+block.w-8,block.y+9);
   ctx.moveTo(block.x+8,block.y+9);ctx.lineTo(block.x+block.w-8,block.y+block.h-9);ctx.stroke();
   ctx.strokeStyle='rgba(249,220,133,.48)';ctx.lineWidth=1.5;
   ctx.beginPath();ctx.moveTo(block.x+block.w*.5,block.y+5);ctx.lineTo(block.x+block.w*.5,block.y+block.h-5);ctx.stroke();
   const integrity=block.integrity/block.maxIntegrity;
   if(integrity<.72){
    ctx.strokeStyle='rgba(39,27,9,.95)';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(block.x+block.w*.25,block.y+block.h*.25);
    ctx.lineTo(block.x+block.w*.48,block.y+block.h*.45);
    ctx.lineTo(block.x+block.w*.38,block.y+block.h*.68);
    ctx.lineTo(block.x+block.w*.73,block.y+block.h*.8);ctx.stroke();
   }
   if(integrity<.999){
    ctx.fillStyle='rgba(0,0,0,.52)';ctx.fillRect(block.x+11,block.y+block.h-8,block.w-22,3);
    ctx.fillStyle=integrity>.55?'#f3d65b':integrity>.25?'#e9a13b':'#e65b45';
    ctx.fillRect(block.x+11,block.y+block.h-8,(block.w-22)*integrity,3);
   }
   if(block.damageFlash>0){ctx.globalAlpha=block.damageFlash*.25;ctx.fillStyle='#fff4b1';ctx.fillRect(block.x,block.y,block.w,block.h);ctx.globalAlpha=1}
  }
 }
 ctx.restore();
}
function drawGreeneryTerrain(){
 ctx.save();ctx.translate(-cameraX,0);
 const tower=(p,bottom)=>{
  ctx.fillStyle='#050708';ctx.fillRect(p.x+8,p.y+p.h,p.w-16,bottom-(p.y+p.h));
  ctx.fillStyle='#090c0d';ctx.fillRect(p.x+14,p.y+p.h,p.w-28,bottom-(p.y+p.h));
  ctx.fillStyle='rgba(114,139,96,.12)';ctx.fillRect(p.x+18,p.y+p.h,4,bottom-(p.y+p.h));
 };
 for(let i=0;i<platforms.length;i++){const p=platforms[i];if(i===2||i===3)tower(p,platforms[6].y+6)}
 const soil=p=>{
  ctx.fillStyle='#050607';ctx.fillRect(p.x,p.y+7,p.w,p.h+12);
  ctx.fillStyle='#090b0b';ctx.fillRect(p.x,p.y+4,p.w,p.h);
  ctx.fillStyle='#f2e7c2';ctx.beginPath();ctx.moveTo(p.x,p.y+4);for(let x=p.x;x<=p.x+p.w;x+=10)ctx.lineTo(x,p.y+Math.sin(x*.039)*2.5+Math.sin(x*.083)*1.6);ctx.lineTo(p.x+p.w,p.y+8);ctx.lineTo(p.x,p.y+8);ctx.closePath();ctx.fill();
  ctx.fillStyle='#fff6dd';ctx.fillRect(p.x+5,p.y+1,p.w-10,2);
  ctx.fillStyle='rgba(7,15,17,.58)';ctx.fillRect(p.x,p.y+p.h-3,p.w,5);
  for(let x=p.x+5;x<p.x+p.w-3;x+=11){const h=3+Math.abs(Math.sin(x*.13))*5;ctx.strokeStyle=x%3?'#e9dfbd':'#fff4d6';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,p.y+3);ctx.lineTo(x-2,p.y-h);ctx.moveTo(x,p.y+3);ctx.lineTo(x+2,p.y-h*.7);ctx.stroke()}
 };
 for(const p of platforms)soil(p);
 const bush=(x,y,s=1)=>{
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='#e9dfbd';ctx.beginPath();
  ctx.ellipse(0,-10,33,15,0,0,Math.PI*2);ctx.ellipse(-21,-8,21,13,-.15,0,Math.PI*2);ctx.ellipse(21,-8,23,13,.16,0,Math.PI*2);ctx.ellipse(-5,-18,20,13,-.08,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#fff4d6';ctx.beginPath();ctx.ellipse(-18,-13,13,9,-.2,0,Math.PI*2);ctx.ellipse(4,-22,16,11,.05,0,Math.PI*2);ctx.ellipse(23,-15,13,9,.2,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(255,255,239,.75)';ctx.fillRect(-12,-23,9,3);ctx.fillRect(12,-19,8,3);ctx.restore();
 };
 const tree=(x,y,s=1)=>{
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='#182320';ctx.beginPath();
  ctx.moveTo(-9,0);ctx.lineTo(-7,-48);ctx.lineTo(-17,-78);ctx.lineTo(-13,-112);ctx.lineTo(-4,-87);ctx.lineTo(1,-142);ctx.lineTo(9,-91);ctx.lineTo(20,-119);ctx.lineTo(14,-76);ctx.lineTo(10,-45);ctx.lineTo(13,0);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#393326';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-6,-45);ctx.lineTo(-30,-76);ctx.moveTo(4,-62);ctx.lineTo(32,-92);ctx.moveTo(-11,-82);ctx.lineTo(-25,-111);ctx.moveTo(8,-90);ctx.lineTo(26,-120);ctx.stroke();
  for(const [cx,cy,r] of [[-7,-112,23],[10,-103,25],[-23,-91,18],[25,-91,19],[1,-130,20],[-28,-119,15],[31,-119,16],[-2,-151,16],[-15,-139,15],[17,-141,16],[0,-92,18]]){ctx.fillStyle=cy%2?'#e5d9b5':'#f5eacb';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill()}
  ctx.restore();
 };
 const lamp=(x,y)=>{
  ctx.save();ctx.fillStyle='#11191d';ctx.fillRect(x-5,y-73,10,73);ctx.fillRect(x-10,y-5,20,6);
  ctx.fillStyle='#263438';ctx.fillRect(x-3,y-68,3,61);ctx.fillStyle='rgba(47,198,239,.17)';ctx.beginPath();ctx.arc(x,y-70,17,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#55d9ff';ctx.fillRect(x-4,y-78,8,11);ctx.fillStyle='#d2f8ff';ctx.fillRect(x-2,y-77,3,7);ctx.restore();
 };
 const at=rawX=>rawX*MAP_LAYOUT_SCALE;
 tower(platforms[0],H+120);tower(platforms[5],H+120);tower(platforms[6],H+80);lamp(at(74),300);lamp(at(1824),300);bush(at(46),300,.36);bush(at(1865),300,.36);
 bush(at(338),280,.70);bush(at(410),280,.60);bush(at(493),280,.72);
 bush(at(656),255,.70);bush(at(735),255,.58);bush(at(1064),255,.70);bush(at(990),255,.58);
 bush(at(1408),280,.72);bush(at(1480),280,.60);bush(at(1532),280,.70);
 for(const [x,y,scale] of [[455,420,.58],[500,420,.68],[575,420,.62],[650,420,.70],[760,420,.58],[905,420,.65],[1040,420,.60],[1160,420,.68],[1275,420,.58],[1385,420,.70],[1432,420,.58]])bush(at(x),y,scale);
 tree(at(690),420,.56);tree(at(820),420,.90);tree(at(980),420,.63);tree(at(1110),420,.86);tree(at(1270),420,.60);
 ctx.restore();
}
function drawTreadmillTerrain(){
 ctx.save();ctx.translate(-cameraX,0);
 const floor=TREADMILL_FLOOR;
 ctx.fillStyle='#101725';ctx.fillRect(0,ARENA_CEILING-16,WORLD,H+180-ARENA_CEILING+16);
 ctx.fillStyle='#09101b';ctx.fillRect(0,ARENA_CEILING-12,WORLD,22);
 ctx.fillStyle='#263b55';ctx.fillRect(0,ARENA_CEILING,WORLD,4);
 ctx.fillStyle='#0a1425';ctx.fillRect(0,ARENA_CEILING,ARENA_WALL,floor-ARENA_CEILING);ctx.fillRect(WORLD-ARENA_WALL,ARENA_CEILING,ARENA_WALL,floor-ARENA_CEILING);
 const floorGrad=ctx.createLinearGradient(0,floor,0,H+170);floorGrad.addColorStop(0,'#34404b');floorGrad.addColorStop(1,'#111722');
 ctx.fillStyle=floorGrad;ctx.fillRect(TREADMILL_PIT_WIDTH,floor,WORLD-TREADMILL_PIT_WIDTH,H+170-floor);
 ctx.fillStyle='#080b10';ctx.fillRect(0,floor,TREADMILL_PIT_WIDTH,H+170-floor);
 ctx.fillStyle='#d75147';ctx.fillRect(TREADMILL_PIT_WIDTH-4,floor,8,6);
 // A continuous rubber track loops over powered rollers and returns underneath.
 const beltLeft=TREADMILL_PIT_WIDTH+40,beltRight=WORLD-ARENA_WALL-40,rollerY=floor+43,rollerR=38;
 ctx.fillStyle='#111820';ctx.beginPath();ctx.moveTo(beltLeft,floor+2);ctx.lineTo(beltRight,floor+2);ctx.arc(beltRight,rollerY,rollerR,-Math.PI/2,Math.PI/2);ctx.lineTo(beltLeft,floor+86);ctx.arc(beltLeft,rollerY,rollerR,Math.PI/2,Math.PI*1.5);ctx.closePath();ctx.fill();
 for(const rx of [beltLeft,beltRight]){
  ctx.fillStyle='#26333d';ctx.beginPath();ctx.arc(rx,rollerY,30,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#778691';ctx.lineWidth=4;ctx.beginPath();ctx.arc(rx,rollerY,25,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='#45545e';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(rx-17,rollerY);ctx.lineTo(rx+17,rollerY);ctx.moveTo(rx,rollerY-17);ctx.lineTo(rx,rollerY+17);ctx.stroke();
  ctx.fillStyle='#a0abb0';ctx.beginPath();ctx.arc(rx,rollerY,5,0,Math.PI*2);ctx.fill();
 }
 ctx.fillStyle='#61707a';ctx.fillRect(beltLeft,floor-2,beltRight-beltLeft,4);
 const phase=treadmillBeltOffset%58,returnPhase=(58-phase)%58;
 for(let x=beltLeft+phase-58;x<beltRight;x+=58){
  ctx.fillStyle='#252e35';ctx.fillRect(x,floor+3,43,10);ctx.fillStyle='#687680';ctx.fillRect(x+3,floor+4,36,2);
  ctx.fillStyle='#05070b';ctx.beginPath();ctx.moveTo(x+5,floor+8);ctx.lineTo(x+16,floor+4);ctx.lineTo(x+16,floor+12);ctx.closePath();ctx.fill();
 }
 for(let x=beltLeft+returnPhase-58;x<beltRight;x+=58){
  ctx.fillStyle='#1b242b';ctx.fillRect(x,floor+73,43,10);ctx.fillStyle='#586771';ctx.fillRect(x+3,floor+80,36,2);
  ctx.fillStyle='#05070b';ctx.beginPath();ctx.moveTo(x+38,floor+78);ctx.lineTo(x+27,floor+74);ctx.lineTo(x+27,floor+82);ctx.closePath();ctx.fill();
 }
 ctx.strokeStyle='#53626c';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(beltLeft-6,floor+5);ctx.lineTo(beltLeft-6,floor+80);ctx.moveTo(beltRight+6,floor+5);ctx.lineTo(beltRight+6,floor+80);ctx.stroke();

 for(let x=410;x<WORLD-170;x+=430){
  ctx.fillStyle='#202b36';ctx.fillRect(x-28,ARENA_CEILING-34,56,28);ctx.fillStyle='#51616c';ctx.fillRect(x-34,ARENA_CEILING-39,68,7);
  ctx.fillStyle='#f3bc57';ctx.fillRect(x-13,ARENA_CEILING-28,26,4);ctx.fillStyle='#121820';ctx.fillRect(x-7,ARENA_CEILING-21,14,12);
 }
 // Riveted rear-wall panels and cable runs make the arena read as a working machine.
 ctx.fillStyle='#080e18';ctx.fillRect(0,ARENA_CEILING-17,WORLD,25);
 ctx.fillStyle='#34485a';ctx.fillRect(0,ARENA_CEILING+5,WORLD,4);
 for(let x=ARENA_WALL+30;x<WORLD-ARENA_WALL;x+=180){
  ctx.fillStyle='rgba(135,165,187,.055)';ctx.fillRect(x,ARENA_CEILING+24,166,floor-ARENA_CEILING-42);
  ctx.fillStyle='#41566a';ctx.fillRect(x,ARENA_CEILING+20,2,floor-ARENA_CEILING-35);
  ctx.fillStyle='#718597';ctx.beginPath();ctx.arc(x+9,ARENA_CEILING+33,2,0,Math.PI*2);ctx.arc(x+9,floor-24,2,0,Math.PI*2);ctx.fill();
 }
 for(let x=120;x<WORLD;x+=260){
  ctx.fillStyle='#1b2938';ctx.fillRect(x,ARENA_CEILING+9,8,floor-ARENA_CEILING-20);
  ctx.fillStyle='#7690a1';ctx.fillRect(x-5,ARENA_CEILING+10,18,5);
  ctx.fillStyle='rgba(93,183,218,.19)';ctx.fillRect(x+2,ARENA_CEILING+20,3,78);
  ctx.fillStyle='#a8d9e9';ctx.fillRect(x-16,ARENA_CEILING+17,38,4);
 }
 // Low wall vents, service lights and stripe-marked pit lip.
 for(let x=120;x<WORLD-120;x+=400){
  ctx.fillStyle='#080d15';ctx.fillRect(x,floor-92,84,28);
  ctx.fillStyle='#2a3a4b';ctx.fillRect(x+4,floor-88,76,20);
  for(let k=0;k<6;k++){ctx.fillStyle='#697e8f';ctx.fillRect(x+10+k*10,floor-84,3,12)}
  ctx.fillStyle='#d6a346';ctx.fillRect(x+91,floor-84,17,4);
 }
 for(let x=TREADMILL_PIT_WIDTH-72;x<TREADMILL_PIT_WIDTH-8;x+=22){
  ctx.fillStyle='#e1b64e';ctx.beginPath();ctx.moveTo(x,floor-3);ctx.lineTo(x+11,floor-3);ctx.lineTo(x+18,floor+4);ctx.lineTo(x+7,floor+4);ctx.closePath();ctx.fill();
 }
 // Beefier launcher housings with piston braces and red status lamps.
 for(let x=410;x<WORLD-170;x+=430){
  ctx.fillStyle='#17222e';ctx.fillRect(x-24,ARENA_CEILING-55,48,20);
  ctx.fillStyle='#526779';ctx.fillRect(x-38,ARENA_CEILING-46,76,9);
  ctx.fillStyle='#263746';ctx.fillRect(x-20,ARENA_CEILING-36,40,22);
  ctx.fillStyle='#d8a449';ctx.fillRect(x-12,ARENA_CEILING-31,24,4);
  ctx.strokeStyle='#718697';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-20,ARENA_CEILING-19);ctx.lineTo(x-29,ARENA_CEILING-7);ctx.moveTo(x+20,ARENA_CEILING-19);ctx.lineTo(x+29,ARENA_CEILING-7);ctx.stroke();
  ctx.fillStyle='#ec6250';ctx.beginPath();ctx.arc(x+27,ARENA_CEILING-35,3,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
function drawTreadmillDrops(){
 ctx.save();ctx.translate(-cameraX,0);
 for(const h of treadmillDrops){
  if(h.type==='crate'){
   const x=h.x-75,y=h.y-75;
   const g=ctx.createLinearGradient(x,y,x+150,y+150);g.addColorStop(0,'#bd8a4d');g.addColorStop(.45,'#79512e');g.addColorStop(1,'#3d3028');
   ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(x+5,y+8,150,150);
   ctx.fillStyle=g;ctx.fillRect(x,y,150,150);
   ctx.fillStyle='#202b34';ctx.fillRect(x+8,y+8,134,134);
   ctx.fillStyle='#8d653c';ctx.fillRect(x+15,y+15,120,120);
   ctx.strokeStyle='#d3a66c';ctx.lineWidth=4;ctx.strokeRect(x+3,y+3,144,144);
   ctx.strokeStyle='#3b2b20';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x+19,y+19);ctx.lineTo(x+131,y+131);ctx.moveTo(x+131,y+19);ctx.lineTo(x+19,y+131);ctx.stroke();
   ctx.strokeStyle='#e1bd83';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x+24,y+18);ctx.lineTo(x+132,y+126);ctx.moveTo(x+132,y+18);ctx.lineTo(x+24,y+126);ctx.stroke();
   ctx.fillStyle='#dfb84e';for(let k=0;k<5;k++){ctx.fillRect(x+18+k*24,y+68,15,7);ctx.fillRect(x+18+k*24,y+78,15,4)}
   for(const [bx,by] of [[12,12],[138,12],[12,138],[138,138]]){ctx.fillStyle='#d6c09a';ctx.beginPath();ctx.arc(x+bx,y+by,4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#3d4447';ctx.beginPath();ctx.arc(x+bx,y+by,1.4,0,Math.PI*2);ctx.fill()}
   ctx.fillStyle='#161c22';ctx.fillRect(x+58,y+58,34,34);ctx.fillStyle='#d5a94f';ctx.fillRect(x+66,y+65,18,4);ctx.fillRect(x+66,y+74,18,4);ctx.fillRect(x+66,y+83,18,4);
  }else{
   ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.rotation||0);ctx.translate(-h.x,-h.y);
   // Compact, low-contrast steel spike ball in the game's hand-drawn arena style.
   for(let a=0;a<Math.PI*2;a+=Math.PI/4){
    const base=62,tip=94,spread=.12;
    ctx.beginPath();ctx.moveTo(h.x+Math.cos(a-spread)*base,h.y+Math.sin(a-spread)*base);ctx.lineTo(h.x+Math.cos(a)*tip,h.y+Math.sin(a)*tip);ctx.lineTo(h.x+Math.cos(a+spread)*base,h.y+Math.sin(a+spread)*base);ctx.closePath();
    ctx.fillStyle='#68757d';ctx.fill();ctx.strokeStyle='#313a40';ctx.lineWidth=3;ctx.stroke();
    ctx.strokeStyle='rgba(211,220,222,.32)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(h.x+Math.cos(a)*base,h.y+Math.sin(a)*base);ctx.lineTo(h.x+Math.cos(a)*tip,h.y+Math.sin(a)*tip);ctx.stroke();
   }
   ctx.fillStyle='#454f56';ctx.beginPath();ctx.arc(h.x,h.y,68,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#77848a';ctx.lineWidth=4;ctx.beginPath();ctx.arc(h.x,h.y,64,0,Math.PI*2);ctx.stroke();
   ctx.strokeStyle='#303940';ctx.lineWidth=7;ctx.beginPath();ctx.arc(h.x,h.y,42,.35,Math.PI*1.65);ctx.stroke();
   ctx.strokeStyle='rgba(190,201,204,.32)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(h.x,h.y,42,Math.PI*1.65,Math.PI*2+.35);ctx.stroke();
   ctx.fillStyle='#353f45';ctx.beginPath();ctx.arc(h.x,h.y,13,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#829096';ctx.lineWidth=2;ctx.stroke();
   ctx.restore();
  }
 }
 ctx.restore();
}
function drawTerrain(){
 if(activeMap===MAP_TREADMILL){drawTreadmillTerrain();return}
 if(activeMap===MAP_GREENERY){drawGreeneryTerrain();return}
 if(activeMap===MAP_CRATEPILLARS){drawCratePillarTerrain();return}
 if(activeMap===MAP_SPIKEY){drawSpikeyTerrain();return}
 if(activeMap===MAP_MADBALL){drawMadBallTerrain();return}
 if(activeMap===MAP_MIDDLEBALL){drawMiddleBallTerrain();return}
 if(activeMap===MAP_ORIGINAL){drawOriginalTerrain();return}
 ctx.save();ctx.translate(-cameraX,0);
 // Enclosed, clean rectangular arena walls and ceiling.
 const wallGrad=ctx.createLinearGradient(0,ARENA_CEILING,0,ARENA_FLOOR);
 wallGrad.addColorStop(0,'#1a2940');wallGrad.addColorStop(1,'#111d30');
 ctx.fillStyle=wallGrad;ctx.fillRect(0,ARENA_CEILING,WORLD,ARENA_FLOOR-ARENA_CEILING);
 ctx.fillStyle='#0a1425';ctx.fillRect(0,ARENA_CEILING-12,WORLD,20);
 ctx.fillStyle='#263b55';ctx.fillRect(0,ARENA_CEILING,WORLD,4);
 ctx.fillStyle='#0a1425';ctx.fillRect(0,ARENA_CEILING,ARENA_WALL,ARENA_FLOOR-ARENA_CEILING);
 ctx.fillRect(WORLD-ARENA_WALL,ARENA_CEILING,ARENA_WALL,ARENA_FLOOR-ARENA_CEILING);
 ctx.fillStyle='#314760';ctx.fillRect(ARENA_WALL,ARENA_CEILING,3,ARENA_FLOOR-ARENA_CEILING);
 ctx.fillRect(WORLD-ARENA_WALL-3,ARENA_CEILING,3,ARENA_FLOOR-ARENA_CEILING);
 const floorGrad=ctx.createLinearGradient(0,ARENA_FLOOR,0,H+100);
 floorGrad.addColorStop(0,'#293b52');floorGrad.addColorStop(1,'#0c1728');
 ctx.fillStyle=floorGrad;ctx.fillRect(0,ARENA_FLOOR,WORLD,H+100-ARENA_FLOOR);
 ctx.fillStyle='#9cb4cc';ctx.fillRect(ARENA_WALL,ARENA_FLOOR-2,WORLD-ARENA_WALL*2,4);
 ctx.fillStyle='rgba(255,255,255,.05)';
 for(let x=ARENA_WALL+20;x<WORLD-ARENA_WALL;x+=80)ctx.fillRect(x,ARENA_FLOOR+18,2,35);
 for(const p of platforms){
  ctx.fillStyle='#0b1526';ctx.fillRect(p.x+3,p.y+8,p.w,p.h);
  ctx.fillStyle='#172c46';ctx.fillRect(p.x,p.y,p.w,p.h);
  ctx.fillStyle='#a7d8ef';ctx.fillRect(p.x,p.y,p.w,3);
  ctx.fillStyle='#07111f';ctx.fillRect(p.x,p.y+p.h-3,p.w,3);
  ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(p.x+8,p.y+6,p.w-16,2);
  ctx.fillStyle='rgba(92,205,255,.12)';ctx.fillRect(p.x+12,p.y+p.h+2,p.w-24,5);
 }
 ctx.restore();
}
function drawArenaCrate(c=arenaCrate){
 ctx.save();ctx.translate(-cameraX,0);
 const g=ctx.createLinearGradient(c.x,c.y,c.x+c.w,c.y+c.h);
 g.addColorStop(0,'#98764c');g.addColorStop(.55,'#725437');g.addColorStop(1,'#4a392b');
 ctx.fillStyle=g;ctx.fillRect(c.x,c.y,c.w,c.h);
 ctx.strokeStyle='#d8b77e';ctx.lineWidth=4;ctx.strokeRect(c.x+2,c.y+2,c.w-4,c.h-4);
 ctx.strokeStyle='rgba(30,22,16,.65)';ctx.lineWidth=5;
 ctx.beginPath();ctx.moveTo(c.x+12,c.y+12);ctx.lineTo(c.x+c.w-12,c.y+c.h-12);
 ctx.moveTo(c.x+c.w-12,c.y+12);ctx.lineTo(c.x+12,c.y+c.h-12);ctx.stroke();
 ctx.strokeStyle='rgba(242,211,158,.55)';ctx.lineWidth=2;
 ctx.strokeRect(c.x+12,c.y+12,c.w-24,c.h-24);
 for(const [bx,by] of [[10,10],[c.w-10,10],[10,c.h-10],[c.w-10,c.h-10]]){
  ctx.fillStyle='#e4c18a';ctx.beginPath();ctx.arc(c.x+bx,c.y+by,3,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
function drawArenaPlatformCaps(){
 ctx.save();ctx.translate(-cameraX,0);
 for(const p of platforms){
  ctx.fillStyle='#0b1526';ctx.fillRect(p.x+3,p.y+8,p.w,p.h);
  ctx.fillStyle='#172c46';ctx.fillRect(p.x,p.y,p.w,p.h);
  ctx.fillStyle='#a7d8ef';ctx.fillRect(p.x,p.y,p.w,3);
  ctx.fillStyle='#07111f';ctx.fillRect(p.x,p.y+p.h-3,p.w,3);
  ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(p.x+8,p.y+6,p.w-16,2);
 }
 ctx.restore();
}
function drawArenaLaser(){
 const ray=laserRay();ctx.save();ctx.translate(-cameraX,0);
 ctx.lineCap='round';ctx.shadowColor='#ffd34f';ctx.shadowBlur=26;
 ctx.globalAlpha=.28;ctx.strokeStyle='#ffc83e';ctx.lineWidth=19;
 ctx.beginPath();ctx.moveTo(ray.x1,ray.y1);ctx.lineTo(ray.x2,ray.y2);ctx.stroke();
 ctx.globalAlpha=.92;ctx.shadowBlur=18;ctx.strokeStyle='#ffcf4b';ctx.lineWidth=7;
 ctx.beginPath();ctx.moveTo(ray.x1,ray.y1);ctx.lineTo(ray.x2,ray.y2);ctx.stroke();
 ctx.globalAlpha=1;ctx.shadowBlur=9;ctx.strokeStyle='#fff2a1';ctx.lineWidth=2.2;
 ctx.beginPath();ctx.moveTo(ray.x1,ray.y1);ctx.lineTo(ray.x2,ray.y2);ctx.stroke();
 // Fixed ceiling mount and rotating emitter head.
 ctx.shadowBlur=12;ctx.fillStyle='#263951';ctx.strokeStyle='#92abc2';ctx.lineWidth=2;
 ctx.fillRect(arenaLaser.x-19,ARENA_CEILING+3,38,22);
 ctx.strokeRect(arenaLaser.x-19,ARENA_CEILING+3,38,22);
 ctx.translate(arenaLaser.x,arenaLaser.y);ctx.rotate(arenaLaser.angle);
 ctx.fillStyle='#263951';ctx.strokeStyle='#d0dfeb';ctx.lineWidth=2;
 ctx.fillRect(-13,-11,29,22);ctx.strokeRect(-13,-11,29,22);
 ctx.fillStyle='#ffcf4b';ctx.shadowColor='#ffcf4b';ctx.shadowBlur=20;
 ctx.fillRect(8,-6,24,12);
 ctx.fillStyle='#fff6b8';ctx.beginPath();ctx.arc(31,0,5,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function drawWeaponSprite(weapon){
 ctx.save();
 ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=1.5;
 const black='#111820',body='#222b35',edge='#657486',light='#94a5b5',grip='#141b23';
 const path=(fill,stroke=edge,width=1.4)=>{ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=width};
 const line=(x1,y1,x2,y2,color=edge,width=1)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()};
 if(weapon==='Lava Sprayer'){
  path('#20272b','#69757a',1.3);ctx.beginPath();ctx.moveTo(-22,-7);ctx.lineTo(-12,-11);ctx.lineTo(12,-10);ctx.lineTo(19,-6);ctx.lineTo(26,-5);ctx.lineTo(28,2);ctx.lineTo(17,5);ctx.lineTo(-12,6);ctx.lineTo(-23,2);ctx.closePath();ctx.fill();ctx.stroke();
  path('#3b4140','#8b8170',1);ctx.fillRect(-11,-7,24,10);line(-9,-4,11,-4,'#d77b31',2);line(-6,1,8,1,'#a84f28',1.6);
  path('#161d21','#7f8b8c',1);ctx.beginPath();ctx.moveTo(-7,4);ctx.lineTo(5,4);ctx.lineTo(2,16);ctx.lineTo(-4,17);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#ff7827';ctx.shadowColor='#ff6b22';ctx.shadowBlur=7;ctx.beginPath();ctx.arc(27,-1.5,3.5,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
  line(-19,-9,-14,-9,'#d1a052',1.5);path('#98652c','#e0a548',.8);ctx.fillRect(7,-8,5,3);
 }else if(weapon==='Pistol'){
  // Compact, matte-black striker pistol silhouette. Decorative game art only.
  path(black,'#8593a1',1.2);ctx.beginPath();ctx.moveTo(-10,-7);ctx.lineTo(20,-7);ctx.lineTo(25,-4);ctx.lineTo(25,1);ctx.lineTo(18,3);ctx.lineTo(-9,2);ctx.closePath();ctx.fill();ctx.stroke();
  path(body,'#0b1016',.8);ctx.beginPath();ctx.moveTo(-7,-8);ctx.lineTo(18,-8);ctx.lineTo(22,-6);ctx.lineTo(23,-2);ctx.lineTo(-7,-2);ctx.closePath();ctx.fill();ctx.stroke();
  path('#303b47','#8998a7',.8);ctx.fillRect(18,-5,9,3);path('#080d12','#657383',.8);ctx.fillRect(26,-5,3,3);
  line(-5,-6,16,-6,'#9aa7b4',.85);for(let x=-3;x<8;x+=3)line(x,-7,x+1,-3,'#758391',.65);
  path(grip,'#758391',1);ctx.beginPath();ctx.moveTo(-5,1);ctx.lineTo(7,1);ctx.lineTo(5,14);ctx.lineTo(1,17);ctx.lineTo(-5,15);ctx.lineTo(-9,4);ctx.closePath();ctx.fill();ctx.stroke();
  path('#202a34','#8191a0',.8);ctx.beginPath();ctx.moveTo(0,3);ctx.lineTo(4,3);ctx.lineTo(2,13);ctx.lineTo(-2,13);ctx.closePath();ctx.fill();ctx.stroke();
  line(-7,5,-3,14,'#556475',.8);line(-4,7,0,16,'#556475',.8);line(0,5,3,13,'#556475',.8);
  ctx.strokeStyle='#a1aebb';ctx.lineWidth=1.25;ctx.beginPath();ctx.moveTo(5,2);ctx.lineTo(12,3);ctx.quadraticCurveTo(16,8,10,8);ctx.stroke();
  path('#070b10','#7b8a99',.7);ctx.fillRect(15,-9,2,2);ctx.fillRect(-8,-9,2,2);
 }else if(weapon==='Assault Rifle'){
  // Full-length black arcade rifle with stock, handguard, sights and magazine.
  path('#111820','#8593a1',1.3);ctx.beginPath();ctx.moveTo(-29,-5);ctx.lineTo(-20,-7);ctx.lineTo(-13,-6);ctx.lineTo(-13,-3);ctx.lineTo(21,-3);ctx.lineTo(21,-1);ctx.lineTo(-13,1);ctx.lineTo(-14,6);ctx.lineTo(-24,7);ctx.lineTo(-29,3);ctx.closePath();ctx.fill();ctx.stroke();
  path('#252f39','#758697',1);ctx.beginPath();ctx.moveTo(-14,-7);ctx.lineTo(16,-7);ctx.lineTo(22,-4);ctx.lineTo(22,3);ctx.lineTo(-13,3);ctx.closePath();ctx.fill();ctx.stroke();
  path('#151d26','#8292a2',.9);ctx.fillRect(17,-5,25,4);path('#080d12','#657486',1);ctx.fillRect(39,-6,5,6);
  path('#202a34','#657789',.9);ctx.fillRect(-7,-10,22,3);ctx.fillRect(-1,-13,7,4);ctx.fillRect(-21,-9,5,3);
  line(-12,-8,18,-8,'#a0adba',.9);line(-10,-5,13,-5,'#596b7d',.8);
  for(let x=2;x<17;x+=4){line(x,-4,x,0,'#657789',.8)}
  path('#111820','#8292a2',1);ctx.beginPath();ctx.moveTo(-1,2);ctx.lineTo(8,2);ctx.lineTo(7,16);ctx.lineTo(1,17);ctx.lineTo(-4,5);ctx.closePath();ctx.fill();ctx.stroke();
  path('#1c2731','#81909e',1);ctx.beginPath();ctx.moveTo(10,2);ctx.lineTo(16,2);ctx.lineTo(15,8);ctx.lineTo(9,7);ctx.closePath();ctx.fill();ctx.stroke();
  path('#171f28','#81909e',1);ctx.beginPath();ctx.moveTo(-8,1);ctx.lineTo(1,2);ctx.lineTo(0,12);ctx.lineTo(-5,15);ctx.lineTo(-10,12);ctx.closePath();ctx.fill();ctx.stroke();
  line(-5,3,-3,11,'#586b7d',.9);line(-1,4,0,10,'#586b7d',.9);
  line(-27,-3,-16,-3,'#9ba9b7',1.1);line(21,-3,40,-3,'#9eabb9',.75);
 }else if(weapon==='Snake Launcher'){
  // Chunky mini rotary launcher with four visible barrels and green energy trim.
  path('#101c1d','#5cff82',1.8);ctx.beginPath();ctx.moveTo(-18,-8);ctx.lineTo(-10,-12);ctx.lineTo(12,-11);ctx.lineTo(19,-6);ctx.lineTo(17,7);ctx.lineTo(8,11);ctx.lineTo(-14,9);ctx.lineTo(-19,4);ctx.closePath();ctx.fill();ctx.stroke();
  path('#20382d','#80ff9b',1.15);ctx.fillRect(-7,-8,18,16);ctx.strokeRect(-7,-8,18,16);
  ctx.strokeStyle='#a0ffae';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-13,-7);ctx.lineTo(-5,-10);ctx.lineTo(11,-9);ctx.stroke();
  for(let i=0;i<4;i++){const y=-5+i*3.3;path('#0a1113','#76ff93',1.2);ctx.beginPath();ctx.ellipse(22,y,4.5,2.25,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#b0ffbc';ctx.beginPath();ctx.arc(24,y,1,0,Math.PI*2);ctx.fill()}
  path('#15251e','#5cff82',1.1);ctx.beginPath();ctx.moveTo(-3,7);ctx.lineTo(5,7);ctx.lineTo(3,17);ctx.lineTo(-2,17);ctx.closePath();ctx.fill();ctx.stroke();
  path('#122019','#5cff82',1);ctx.fillRect(-13,-15,12,3);ctx.fillRect(-16,11,15,2);
  ctx.shadowColor='#38ff75';ctx.shadowBlur=8;line(-10,0,11,0,'#83ff9d',1.2);ctx.shadowBlur=0;
 }else if(weapon==='Sniper'){
  // Long-barrel precision rifle with a raised optic, heavy receiver and front laser module.
  path('#10151e','#9aa6b3',1.3);ctx.beginPath();ctx.moveTo(-40,-5);ctx.lineTo(-31,-8);ctx.lineTo(-20,-7);ctx.lineTo(-16,-5);ctx.lineTo(28,-5);ctx.lineTo(35,-3);ctx.lineTo(35,3);ctx.lineTo(25,5);ctx.lineTo(-18,4);ctx.lineTo(-25,8);ctx.lineTo(-38,6);ctx.closePath();ctx.fill();ctx.stroke();
  path('#26313d','#7f8d9c',1);ctx.fillRect(-10,-8,47,8);path('#111820','#a1adba',.8);ctx.fillRect(32,-5,42,3);ctx.fillRect(72,-6,5,5);
  path('#080d15','#8393a3',1);ctx.fillRect(-4,-18,25,9);ctx.fillRect(1,-21,14,4);ctx.fillStyle='#d5e1e9';ctx.fillRect(4,-17,8,2);
  path('#202a35','#778797',.9);ctx.beginPath();ctx.moveTo(-5,3);ctx.lineTo(8,3);ctx.lineTo(4,19);ctx.lineTo(-2,19);ctx.closePath();ctx.fill();ctx.stroke();
  path('#141b25','#8998a7',1);ctx.beginPath();ctx.moveTo(42,-5);ctx.lineTo(52,-5);ctx.lineTo(49,-13);ctx.lineTo(44,-13);ctx.closePath();ctx.fill();ctx.stroke();
  line(-34,-2,-20,-2,'#b0bdc7',1);line(38,-3,68,-3,'#9aa9b7',.8);line(64,2,64,9,'#8d9aa9',1.2);
  path('#252d37','#ff536d',1);ctx.fillRect(62,-10,10,4);ctx.fillStyle='#ff536d';ctx.beginPath();ctx.arc(72,-8,2,0,Math.PI*2);ctx.fill();
 }else if(weapon==='RPG'){
  // Classic shoulder-fired rocket tube silhouette with separate warhead nose and fins.
  path('#303b35','#a9b99b',1.3);ctx.beginPath();ctx.moveTo(-26,-6);ctx.lineTo(-20,-9);ctx.lineTo(17,-9);ctx.lineTo(24,-6);ctx.lineTo(29,-3);ctx.lineTo(29,3);ctx.lineTo(24,6);ctx.lineTo(-20,6);ctx.lineTo(-26,3);ctx.closePath();ctx.fill();ctx.stroke();
  path('#475344','#c0cba9',.9);ctx.fillRect(-18,-7,33,14);line(-17,-4,14,-4,'#d0d9c3',.8);line(-17,4,14,4,'#202b25',1);
  path('#222a25','#87977f',1);ctx.fillRect(-28,-8,5,16);ctx.fillRect(-31,-6,3,12);
  path('#b4bd9d','#ebd9a1',1);ctx.beginPath();ctx.moveTo(15,-7);ctx.lineTo(23,-5);ctx.lineTo(30,0);ctx.lineTo(23,5);ctx.lineTo(15,7);ctx.closePath();ctx.fill();ctx.stroke();
  path('#9c493b','#e2a18a',.8);ctx.beginPath();ctx.moveTo(28,-3);ctx.lineTo(35,0);ctx.lineTo(28,3);ctx.closePath();ctx.fill();ctx.stroke();
  path('#202a24','#9eae91',1);ctx.beginPath();ctx.moveTo(-17,5);ctx.lineTo(-8,5);ctx.lineTo(-12,13);ctx.lineTo(-19,13);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(7,5);ctx.lineTo(15,5);ctx.lineTo(18,12);ctx.lineTo(11,12);ctx.closePath();ctx.fill();ctx.stroke();
  path('#161e1b','#85937d',.9);ctx.beginPath();ctx.moveTo(-4,6);ctx.lineTo(4,6);ctx.lineTo(3,16);ctx.lineTo(-3,16);ctx.closePath();ctx.fill();ctx.stroke();
 }else if(weapon==='Sawed-Off Shotgun'){
  path('#70472f','#bd986a',.8);ctx.fillRect(-15,-2,9,7);path('#394758','#8494a4',1);ctx.fillRect(-7,-6,25,10);
  path('#e1ba77','#e6d1a4',.7);ctx.fillRect(13,-7,12,3);ctx.fillRect(13,-1,12,3);
  line(25,-7,25,2,'#172333',1.3);
 }else if(weapon==='Lightsaber'){
  const flicker=.94+Math.sin(performance.now()*.031)*.035+Math.sin(performance.now()*.079)*.018;
  ctx.save();ctx.globalAlpha=flicker;ctx.lineCap='round';ctx.shadowColor='#ff1a38';ctx.shadowBlur=23;line(7,-2,88,-10,'#e91d39',15);ctx.shadowBlur=15;line(8,-2,87,-10,'#ff4057',9);ctx.shadowBlur=7;line(9,-2,86,-10,'#fff0f2',3.2);
  ctx.globalAlpha=.5+Math.sin(performance.now()*.047)*.18;ctx.shadowBlur=10;line(28,-4,34,-9,'#ff8c9b',1.4);line(55,-7,61,-12,'#ff8c9b',1.2);ctx.globalAlpha=1;ctx.shadowBlur=6;
  path('#171c25','#8995a4',1.1);ctx.beginPath();ctx.moveTo(-15,-4);ctx.lineTo(5,-6);ctx.lineTo(11,-4);ctx.lineTo(11,3);ctx.lineTo(5,5);ctx.lineTo(-15,3);ctx.closePath();ctx.fill();ctx.stroke();path('#313b49','#d0d7e0',.85);ctx.fillRect(-5,-5,4,9);ctx.fillRect(2,-5,3,9);path('#8a2738','#ed7786',.8);ctx.fillRect(-13,-2,6,3);path('#252a34','#9aa6b3',1);ctx.fillRect(8,-6,4,11);ctx.restore();
 }else if(weapon==='Katana'){
  line(-11,1,20,-4,'#eaf8ff',3.5);line(-11,-5,-8,7,'#b88958',4);
 }else{
  path('#202b36','#8796a6',1);ctx.fillRect(-12,-3,24,6);ctx.fillRect(-5,2,6,8);
 }
 ctx.restore();
}
function drawFighter(f){
 const n=f.nodes;if(!f.alive&&f.y>H+180)return;
 ctx.save();ctx.translate(-cameraX,0);
 const color=f.flash?'#fff':f.color;
 ctx.strokeStyle=color;ctx.fillStyle=color;
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.shadowColor=f.color;ctx.shadowBlur=f.alive?3:1;

 // Render a simple Stick Fight-style silhouette. The invisible neck and
 // joint nodes remain in the physical skeleton; they are not drawn as anatomy.
 // The visual head follows both head and neck motion, but sits lower so it
 // joins directly to the torso without a visible neck.
 const headX=n.head.x*.25+n.neck.x*.75;
 const headY=n.head.y*.20+n.neck.y*.80+1;
 const headR=10;
 const bone=(a,b,w=6)=>{ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(n[a].x,n[a].y);ctx.lineTo(n[b].x,n[b].y);ctx.stroke()};
 const limb=(names,w=5.8)=>{
  ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(n[names[0]].x,n[names[0]].y);
  for(let i=1;i<names.length;i++)ctx.lineTo(n[names[i]].x,n[names[i]].y);
  ctx.stroke();
 };

 const runSpeed=n.pelvis.x-n.pelvis.px;
 if(f.grounded&&Math.abs(runSpeed)>2.1){
  const strength=clamp((Math.abs(runSpeed)-1.8)/4.2,0,.62),rear=f.nodes[runSpeed>0?'footL':'footR'];
  ctx.save();ctx.globalAlpha=strength;ctx.lineCap='round';ctx.strokeStyle=f.color;ctx.shadowColor=f.color;ctx.shadowBlur=7;
  for(let i=0;i<3;i++){const y=rear.y-3-i*5,x=rear.x-Math.sign(runSpeed)*(12+i*8);ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Math.sign(runSpeed)*(8+i*3),y);ctx.stroke()}
  ctx.restore();ctx.globalAlpha=1;
 }
 // One uninterrupted spine, emerging from the bottom of the round head.
 ctx.lineWidth=6.4;ctx.beginPath();
 ctx.moveTo(headX,headY+headR*.82);
 ctx.lineTo(n.chest.x,n.chest.y);
 ctx.lineTo(n.pelvis.x,n.pelvis.y);
 ctx.stroke();

 // Minimal shoulder and hip joins. No drawn neck, exposed joints or circles.
 bone('shoulderL','shoulderR',5.8);
 limb(['shoulderL','elbowL','handL'],5.8);
 limb(['shoulderR','elbowR','handR'],5.8);
 limb(['pelvis','hipL','kneeL','footL'],6);
 limb(['pelvis','hipR','kneeR','footR'],6);

 // Flat, clean circular head, sized to read clearly at normal gameplay scale.
 ctx.beginPath();ctx.arc(headX,headY,headR,0,Math.PI*2);ctx.fill();

 if(f.weapon){const h=n[f.dir>0?'handR':'handL'];ctx.save();ctx.translate(h.x,h.y-(f.weapon==='Sniper'?22:0));ctx.scale(f.dir,1);if(f.weapon==='Lightsaber')ctx.rotate(lightsaberAngle(f));else if(f.weapon==='Pistol'||f.weapon==='Assault Rifle'||f.weapon==='Snake Launcher'||f.weapon==='RPG'||f.weapon==='Sniper')ctx.rotate(f.weaponRecoilAngle||0);ctx.shadowBlur=f.weapon==='Lightsaber'?22:12;drawWeaponSprite(f.weapon);ctx.restore()}
 if(f.block){ctx.globalAlpha=.32;ctx.strokeStyle=f.parryTimer>0?'#9ef6ff':'#dff5ff';ctx.lineWidth=f.parryTimer>0?3:2;ctx.beginPath();ctx.arc(f.x,f.y-24,34,-1.15,1.15);ctx.stroke()}
 ctx.restore();
}
function drawWeaponShape(q){
 ctx.save();ctx.translate(q.x-cameraX,q.y);ctx.rotate(q.angle||0);
 const rarity=weaponRarityInfo(q.weapon);ctx.shadowColor=rarity.color;
 ctx.shadowBlur=rarity.glow;
 drawWeaponSprite(q.weapon);
 ctx.restore();
}
function drawPickups(){
 for(const q of pickups){
  const rarity=weaponRarityInfo(q.weapon);
  const label=q.weapon==='Assault Rifle'?'RIFLE':q.weapon==='Snake Launcher'?'SNAKE LAUNCHER':q.weapon.toUpperCase();
  const x=q.x-cameraX,tag=rarity.label+' · '+label,y=q.y-18;
  if(q.falling){
   ctx.save();ctx.globalAlpha=rarity.rarity==='Common'?.42:.72;ctx.strokeStyle=rarity.color;
   ctx.lineWidth=rarity.rarity==='Exotic'?3.5:rarity.rarity==='Epic'?2.8:2;
   ctx.shadowColor=rarity.color;ctx.shadowBlur=rarity.glow;
   ctx.beginPath();ctx.moveTo(x,q.y-8);ctx.lineTo(x-q.vx*2,q.y-25);ctx.stroke();ctx.restore();
  }
  ctx.save();ctx.font='1000 8px system-ui';ctx.textAlign='center';
  const width=ctx.measureText(tag).width+12,left=x-width*.5,top=y-8;
  ctx.beginPath();ctx.moveTo(left+4,top);ctx.lineTo(left+width-3,top+1);ctx.lineTo(left+width,top+5);ctx.lineTo(left+width-2,top+16);ctx.lineTo(left+2,top+15);ctx.closePath();
  ctx.fillStyle='rgba(8,10,29,.91)';ctx.strokeStyle=rarity.color;ctx.lineWidth=1;
  ctx.shadowColor=rarity.color;ctx.shadowBlur=rarity.glow*.55;ctx.fill();ctx.stroke();
  ctx.shadowBlur=0;ctx.fillStyle=rarity.color;ctx.fillText(tag,x,y+3);ctx.restore();
  drawWeaponShape(q);
 }
}
function drawSniperSights(){
 ctx.save();ctx.translate(-cameraX,0);ctx.lineCap='round';ctx.shadowBlur=0;
 for(const f of players){
  if(!f.alive||f.weapon!=='Sniper')continue;
  const muzzle=sniperMuzzle(f),slope=clamp(f.sniperAimSlope||0,-.42,.42);
  const endX=muzzle.x+f.dir*TUNE.sniperLaserLength,endY=muzzle.y+slope*TUNE.sniperLaserLength;
  ctx.globalAlpha=.28;ctx.strokeStyle='#ff234f';ctx.lineWidth=4.5;ctx.beginPath();ctx.moveTo(muzzle.x,muzzle.y);ctx.lineTo(endX,endY);ctx.stroke();
  ctx.globalAlpha=.82;ctx.strokeStyle='#ff536d';ctx.lineWidth=1.25;ctx.beginPath();ctx.moveTo(muzzle.x,muzzle.y);ctx.lineTo(endX,endY);ctx.stroke();
  ctx.globalAlpha=.92;ctx.fillStyle='#ff465f';ctx.beginPath();ctx.arc(muzzle.x,muzzle.y,2.5,0,Math.PI*2);ctx.fill();
 }
 ctx.globalAlpha=1;ctx.restore();
}
function drawBullets(){
 ctx.save();ctx.translate(-cameraX,0);ctx.lineCap='round';ctx.shadowBlur=0;
 for(const b of bullets){
  const tx=b.x-b.vx*(b.weapon==='Sniper'?1.65:1.45),ty=b.y-b.vy*(b.weapon==='Sniper'?1.65:1.45);
  if(b.lavaSprayer){
   const angle=Math.atan2(b.vy,b.vx),length=10.5;
   ctx.save();ctx.translate(b.x,b.y);ctx.rotate(angle);
   ctx.globalAlpha=.55;ctx.strokeStyle='#e9360b';ctx.lineWidth=9;ctx.shadowColor='#ff4b0b';ctx.shadowBlur=12;ctx.beginPath();ctx.moveTo(-length,0);ctx.lineTo(3,0);ctx.stroke();
   ctx.globalAlpha=1;ctx.fillStyle='#5d180e';ctx.strokeStyle='#ff8a24';ctx.lineWidth=1.1;ctx.shadowBlur=7;
   ctx.beginPath();ctx.moveTo(8,0);ctx.bezierCurveTo(5,-5.8,-1,-7.2,-5,-4.6);ctx.bezierCurveTo(-9,-2.5,-8,3.6,-4,5.4);ctx.bezierCurveTo(0,7,6,4.2,8,0);ctx.fill();ctx.stroke();
   ctx.fillStyle='#ff4d0d';ctx.beginPath();ctx.ellipse(-1,0,5.2,3.7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffd34f';ctx.beginPath();ctx.ellipse(1,-.5,2.8,1.7,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }else if(b.weapon==='Sniper'){
   ctx.globalAlpha=.42;ctx.strokeStyle='#ff3158';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(b.x,b.y);ctx.stroke();
   ctx.globalAlpha=.98;ctx.strokeStyle='#fff0e8';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(b.x,b.y);ctx.stroke();
  }else{
   const trail=b.automaticRifle?'#59d9ff':b.weapon==='Pistol'?'#ffbd52':'#d5e9ff',core=b.automaticRifle?'#f0fcff':'#fff4ca';
   ctx.globalAlpha=.32;ctx.strokeStyle=trail;ctx.shadowColor=trail;ctx.shadowBlur=5;ctx.lineWidth=b.size*2.5;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(b.x,b.y);ctx.stroke();
   ctx.globalAlpha=.96;ctx.shadowBlur=0;ctx.strokeStyle=core;ctx.lineWidth=Math.max(1,b.size*.58);ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
 }
 ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.restore();
}
function drawRockets(){
 ctx.save();ctx.translate(-cameraX,0);
 for(const r of rockets){
  if(r.trail.length>1){ctx.lineCap='round';ctx.strokeStyle='rgba(255,157,83,.45)';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(r.trail[r.trail.length-1].x,r.trail[r.trail.length-1].y);for(let i=r.trail.length-2;i>=0;i--)ctx.lineTo(r.trail[i].x,r.trail[i].y);ctx.stroke()}
  ctx.save();ctx.translate(r.x,r.y);ctx.rotate(Math.atan2(r.vy,r.vx));ctx.shadowColor='#ff9c55';ctx.shadowBlur=11;
  ctx.fillStyle='#ffb45e';ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(-24,-4);ctx.lineTo(-20,0);ctx.lineTo(-24,4);ctx.closePath();ctx.fill();
  ctx.fillStyle='#414b36';ctx.strokeStyle='#c5d19d';ctx.lineWidth=1.4;ctx.fillRect(-12,-4,22,8);ctx.strokeRect(-12,-4,22,8);
  ctx.fillStyle='#b74a36';ctx.beginPath();ctx.moveTo(8,-4);ctx.lineTo(16,0);ctx.lineTo(8,4);ctx.closePath();ctx.fill();
  ctx.fillStyle='#aab78c';ctx.fillRect(-8,-7,5,3);ctx.fillRect(-8,4,5,3);ctx.restore();
 }
 ctx.restore();
}
function drawCasings(){ctx.save();ctx.translate(-cameraX,0);for(const c of casings){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.angle);ctx.fillStyle='#e7bb70';ctx.fillRect(-3,-1.5,6,3);ctx.restore()}ctx.restore()}
function drawSnakes(){
 ctx.save();ctx.translate(-cameraX,0);
 for(const s of snakes){const pts=s.trail.length?s.trail:[{x:s.x-s.vx*7,y:s.y-s.vy*7},{x:s.x,y:s.y}];ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor='#57f56f';ctx.shadowBlur=9;ctx.strokeStyle='#2fa94d';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(pts[pts.length-1].x,pts[pts.length-1].y);for(let i=pts.length-2;i>=0;i--)ctx.lineTo(pts[i].x,pts[i].y);ctx.lineTo(s.x,s.y);ctx.stroke();ctx.shadowBlur=3;ctx.strokeStyle='#a2ff91';ctx.lineWidth=2.2;ctx.stroke();
  const angle=Math.atan2(s.vy,s.vx);ctx.save();ctx.translate(s.x,s.y);ctx.rotate(angle);ctx.fillStyle='#65ec72';ctx.beginPath();ctx.ellipse(0,0,8,5,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#dcff9d';ctx.lineWidth=1.2;ctx.stroke();ctx.strokeStyle='#ff4e63';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(20,0);ctx.moveTo(17,0);ctx.lineTo(22,-3);ctx.moveTo(17,0);ctx.lineTo(22,3);ctx.stroke();ctx.restore();
 }ctx.restore();
}
function drawRpgExplosionEffect(e){
 const progress=1-e.life/e.maxLife,fade=clamp(e.life/e.maxLife,0,1),ringRadius=12+progress*Math.min(e.radius*.72,104);
 ctx.save();ctx.globalAlpha=(1-progress)*.82;ctx.strokeStyle='#ffe500';ctx.shadowColor='#ffe500';ctx.shadowBlur=25;ctx.lineWidth=8*(1-progress)+1.2;ctx.beginPath();ctx.arc(e.x,e.y,ringRadius,0,Math.PI*2);ctx.stroke();
 const flash=clamp((.34-progress)/.34,0,1);if(flash>0){const r=12+flash*40,g=ctx.createRadialGradient(e.x,e.y,1,e.x,e.y,r);g.addColorStop(0,'rgba(255,255,225,.98)');g.addColorStop(.22,'rgba(255,245,105,.96)');g.addColorStop(.56,'rgba(255,214,0,.68)');g.addColorStop(1,'rgba(255,214,0,0)');ctx.globalAlpha=flash*.92;ctx.fillStyle=g;ctx.beginPath();ctx.arc(e.x,e.y,r,0,Math.PI*2);ctx.fill()}
 ctx.globalAlpha=fade*.16;ctx.strokeStyle='#fff4a0';ctx.lineWidth=2;ctx.shadowBlur=8;ctx.beginPath();ctx.arc(e.x,e.y,Math.max(7,ringRadius*.74),0,Math.PI*2);ctx.stroke();ctx.restore();
}
function drawLavaFlame(x,y,width,height,phase,opacity=1){
 const sway=Math.sin(phase)*width*.58;
 ctx.globalAlpha=opacity;ctx.fillStyle='#f04408';ctx.beginPath();ctx.moveTo(x-width,y);ctx.quadraticCurveTo(x-width*.9,y-height*.45,x+sway,y-height);ctx.quadraticCurveTo(x+width*1.25,y-height*.54,x+width,y);ctx.closePath();ctx.fill();
 ctx.globalAlpha=opacity*.9;ctx.fillStyle='#ff9220';ctx.beginPath();ctx.moveTo(x-width*.56,y);ctx.quadraticCurveTo(x-width*.32,y-height*.38,x+sway*.55,y-height*.76);ctx.quadraticCurveTo(x+width*.72,y-height*.4,x+width*.56,y);ctx.closePath();ctx.fill();
 ctx.globalAlpha=opacity*.92;ctx.fillStyle='#ffe06a';ctx.beginPath();ctx.moveTo(x-width*.22,y);ctx.quadraticCurveTo(x-width*.1,y-height*.24,x+sway*.3,y-height*.48);ctx.quadraticCurveTo(x+width*.3,y-height*.25,x+width*.22,y);ctx.closePath();ctx.fill();
}
function drawLavaBurningFighter(fighter){
 const burn=fighter.lavaBurn;if(!burn||!fighter.alive)return;
 const phase=(180-burn.frames)*.31,points=['pelvis','chest','neck','head'].map(name=>fighter.nodes[name]);
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=0;i<9;i++){
  const t=i/8,pos=t<1/3?lerpNode(points[0],points[1],t*3):t<2/3?lerpNode(points[1],points[2],(t-1/3)*3):lerpNode(points[2],points[3],(t-2/3)*3);
  const side=i%2===0?-1:1,offset=7+Math.sin(phase+i*2.2)*3;
  drawLavaFlame(pos.x+side*offset,pos.y+5,3.8,12+((i*5)%8),phase+i*1.7,.8);
 }
 ctx.restore();ctx.globalAlpha=1;
}
function lerpNode(a,b,t){return{x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)}}
function drawEffects(){
 ctx.save();ctx.translate(-cameraX,0);
 for(const t of saberTrails){const alpha=clamp(t.life/t.maxLife,0,1);ctx.lineCap='round';ctx.globalAlpha=alpha*.22;ctx.strokeStyle='#ff1537';ctx.shadowColor='#ff1738';ctx.shadowBlur=22;ctx.lineWidth=19;ctx.beginPath();ctx.moveTo(t.x1,t.y1);ctx.lineTo(t.x2,t.y2);ctx.stroke();ctx.globalAlpha=alpha*.62;ctx.shadowBlur=12;ctx.lineWidth=8;ctx.strokeStyle='#ff4059';ctx.beginPath();ctx.moveTo(t.x1,t.y1);ctx.lineTo(t.x2,t.y2);ctx.stroke();ctx.globalAlpha=alpha*.88;ctx.shadowBlur=7;ctx.lineWidth=2.4;ctx.strokeStyle='#ffe7ea';ctx.beginPath();ctx.moveTo(t.x1,t.y1);ctx.lineTo(t.x2,t.y2);ctx.stroke()}
 for(const s of slashes){
  const alpha=clamp(s.life/(s.maxLife||(s.kind==='lightsaber-impact'?11:18)),0,1);
  ctx.globalAlpha=alpha;
  if(s.kind==='lava-ground'){
   const fade=alpha,phase=(s.maxLife-s.life)*.34,spread=s.radius*(.82+.18*Math.sin(phase));
   ctx.fillStyle='rgba(54,16,8,'+(fade*.94)+')';ctx.beginPath();ctx.ellipse(s.x,s.y+2,spread*1.45,5.2,0,0,Math.PI*2);ctx.fill();
   ctx.shadowColor='#ff4b08';ctx.shadowBlur=20;ctx.fillStyle='rgba(255,74,8,'+(fade*.8)+')';ctx.beginPath();ctx.ellipse(s.x,s.y,spread*1.22,4.4,0,0,Math.PI*2);ctx.fill();
   for(let flame=0;flame<7;flame++){
    const offset=(flame-3)*spread*.32,x=s.x+offset+Math.sin(phase*1.4+flame*2.1)*2.2;
    const h=(13+((flame*7)%6)+Math.sin(phase+flame*1.8)*5)*fade,w=(3.2+(flame%3)*.55)*fade;
    drawLavaFlame(x,s.y,w,h,phase+flame*1.9,fade*(.78+(flame%2)*.18));
   }
   ctx.shadowBlur=0;ctx.globalAlpha=1;continue;
  }
  if(s.kind==='punch'||s.kind==='kick'){
   const kick=s.kind==='kick',dir=s.dir||1,radius=kick?38:23;
   ctx.strokeStyle=kick?'#ffc95f':'#a9eaff';ctx.shadowColor=kick?'#ffad35':'#72d8ff';
   ctx.shadowBlur=kick?17:13;ctx.lineWidth=kick?8:6;ctx.lineCap='round';
   ctx.beginPath();ctx.arc(s.x,s.y,radius,dir>0?-.78:Math.PI-.78,dir>0?.78:Math.PI+.78);ctx.stroke();
   ctx.globalAlpha=alpha*.82;ctx.strokeStyle='#ffffff';ctx.shadowBlur=kick?9:7;ctx.lineWidth=kick?2.4:2;
   ctx.beginPath();ctx.arc(s.x,s.y,radius,dir>0?-.68:Math.PI-.68,dir>0?.68:Math.PI+.68);ctx.stroke();
   ctx.globalAlpha=1;continue;
  }
  if(s.kind==='punch-impact'||s.kind==='kick-impact'){
   const kick=s.kind==='kick-impact',radius=kick?19:13;
   const glow=ctx.createRadialGradient(s.x,s.y,1,s.x,s.y,radius);
   glow.addColorStop(0,'rgba(255,255,255,.98)');
   glow.addColorStop(.3,kick?'rgba(255,190,78,.82)':'rgba(126,220,255,.82)');
   glow.addColorStop(1,kick?'rgba(255,164,50,0)':'rgba(90,204,255,0)');
   ctx.fillStyle=glow;ctx.shadowColor=kick?'#ffae3e':'#8ce2ff';ctx.shadowBlur=kick?18:13;
   ctx.beginPath();ctx.arc(s.x,s.y,radius*(1.2-alpha*.2),0,Math.PI*2);ctx.fill();
   ctx.globalAlpha=alpha*.9;ctx.strokeStyle='#fff';ctx.lineWidth=kick?2.4:1.8;
   ctx.beginPath();ctx.arc(s.x,s.y,radius*(.65+(.35-alpha*.2)),0,Math.PI*2);ctx.stroke();
   ctx.globalAlpha=1;continue;
  }
  if(s.kind==='lightsaber-impact'){const glow=ctx.createRadialGradient(s.x,s.y,1,s.x,s.y,19);glow.addColorStop(0,'rgba(255,247,248,.95)');glow.addColorStop(.22,'rgba(255,95,114,.86)');glow.addColorStop(1,'rgba(255,28,55,0)');ctx.fillStyle=glow;ctx.shadowColor='#ff203e';ctx.shadowBlur=20;ctx.beginPath();ctx.arc(s.x,s.y,19*(1.12-alpha*.12),0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;continue}if(s.kind==='lightsaber'){ctx.strokeStyle='#ff2545';ctx.shadowColor='#ff1b3d';ctx.shadowBlur=22;ctx.lineWidth=13;ctx.beginPath();const start=s.dir>0?-1.02:Math.PI-1.02,end=s.dir>0?1.02:Math.PI+1.02;ctx.arc(s.x,s.y,55,start,end);ctx.stroke();ctx.globalAlpha=alpha*.8;ctx.strokeStyle='#ffe5e8';ctx.shadowBlur=10;ctx.lineWidth=3;ctx.beginPath();ctx.arc(s.x,s.y,55,start,end);ctx.stroke()}else{ctx.strokeStyle='#eaf8ff';ctx.shadowColor='#9ee9ff';ctx.shadowBlur=18;ctx.lineWidth=5;ctx.beginPath();const start=s.dir>0?-.9:Math.PI-.9,end=s.dir>0?.9:Math.PI+.9;ctx.arc(s.x,s.y,43,start,end);ctx.stroke()}ctx.globalAlpha=1}
 // Avoid a shadow filter and a fresh radial gradient for every particle.
 ctx.shadowBlur=0;
 for(const p of particles){
  const life=clamp(p.life/p.max,0,1);
  if(p.kind==='smoke'){
   const radius=p.size*(.72+(1-life)*.65);
   ctx.globalAlpha=life*(p.opacity??.38);ctx.fillStyle=p.color;
   ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.fill();
  }else if(p.kind==='streak'){
   ctx.globalAlpha=life;ctx.strokeStyle=p.color;ctx.lineWidth=p.size;
   ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*(p.length||12),p.y-p.vy*(p.length||12));ctx.stroke();
  }else{
   ctx.globalAlpha=life;ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size);
  }
 }
 for(const fighter of players)drawLavaBurningFighter(fighter);
 for(const e of explosions)drawRpgExplosionEffect(e);
 ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.restore();
}
function drawCrown(x,y){
 ctx.save();ctx.translate(x-cameraX,y);
 const glow=ctx.createRadialGradient(0,-8,1,0,-8,30);glow.addColorStop(0,'rgba(255,219,101,.34)');glow.addColorStop(1,'rgba(255,207,75,0)');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,-8,30,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#ffe17e';ctx.strokeStyle='#fff8c4';ctx.lineWidth=1.7;ctx.shadowColor='#ffd44f';ctx.shadowBlur=10;
 ctx.beginPath();ctx.moveTo(-15,0);ctx.lineTo(-13,-17);ctx.lineTo(-5,-8);ctx.lineTo(0,-22);ctx.lineTo(5,-8);ctx.lineTo(13,-17);ctx.lineTo(15,0);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.shadowBlur=0;ctx.fillStyle='#fff7be';ctx.fillRect(-9,-2,18,2);ctx.restore();
}
function fighterWeaponLabel(f){return f.weapon==='RPG'?'RPG × '+(f.weaponAmmo||0):f.weapon==='Sniper'?'SNIPER × '+(f.weaponAmmo||0):(f.weapon||'FISTS').toUpperCase()}
function drawFighterWeaponLabel(f,x,y,align='left'){
 const label=fighterWeaponLabel(f);
 ctx.save();ctx.font='900 8px system-ui';ctx.textAlign=align;
 ctx.fillStyle=f.weapon?weaponRarityInfo(f.weapon).color:'#d6cbd1';
 ctx.fillText(f.weapon?weaponRarityInfo(f.weapon).label+' · '+label:label,x,y);
 ctx.restore();
}
function fighterRegenStatus(f){
 if(!f||!f.alive||f.regenRecovered>=REGEN_BUDGET-.001||f.health>=regenerationCeiling(f)-.001)return '';
 return f.regenDelay>0?'REGEN IN '+f.regenDelay.toFixed(1)+'s':'REGENERATING +4 HP/s';
}
function drawRegenStatus(f,x,y,align='left'){
 const label=fighterRegenStatus(f);if(!label)return;
 ctx.save();ctx.textAlign=align;ctx.font='900 7px system-ui';
 ctx.fillStyle=f.regenDelay>0?'#f1d27a':'#a8ec65';ctx.fillText(label,x,y);ctx.restore();
}
function drawHUD(){
 const panel=(x,y,w,h,color)=>{
  ctx.fillStyle='rgba(7,12,24,.84)';ctx.beginPath();ctx.roundRect(x,y,w,h,6);ctx.fill();
  ctx.strokeStyle='rgba(175,205,232,.22)';ctx.lineWidth=1;ctx.stroke();
  ctx.fillStyle=color;ctx.globalAlpha=.85;ctx.fillRect(x+7,y+4,Math.min(34,w-14),2);ctx.globalAlpha=1;
 };
 const bar=(x,y,w,h,value,color)=>{
  ctx.fillStyle='rgba(3,7,16,.94)';ctx.fillRect(x,y,w,h);
  const filled=Math.max(0,(w-4)*clamp(value,0,1));
  if(filled>0){ctx.fillStyle=color;ctx.fillRect(x+2,y+2,filled,h-4);ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(x+2,y+2,filled,1)}
  ctx.strokeStyle='rgba(227,239,255,.72)';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1);
 };
 const player=(f,i,x,y,w,compact=false)=>{
  const color=f.color||['#ff586b','#58caff','#9be36d','#ffc66d'][i];
  panel(x-6,y-6,w+12,compact?30:39,color);
  ctx.textAlign='left';ctx.font=compact?'1000 13px system-ui':'1000 15px system-ui';ctx.fillStyle=color;ctx.fillText(String(score[i]||0),x,y+(compact?12:14));
  ctx.font='900 9px system-ui';ctx.fillStyle='#fff2db';ctx.fillText(i===0?'YOU':'PLAYER '+(i+1),x+32,y+(compact?11:13));
  bar(x,y+(compact?15:19),w,compact?8:9,f.health/(f.maxHealth||MAX_HEALTH),color);
 };
 ctx.save();
 if(mode==='classic'){
  const rows=[[14,8],[14,36],[756,8],[756,36]];
  for(let i=0;i<players.length;i++)player(players[i],i,rows[i][0],rows[i][1],230,true);
  ctx.textAlign='center';ctx.font='1000 10px system-ui';ctx.fillStyle='#f5d65a';ctx.fillText('ROUND '+round+' · FIRST TO 11',W/2,20);
 }else{
  player(players[0],0,16,12,365);player(players[1],1,619,12,365);
  ctx.textAlign='center';ctx.font='1000 12px system-ui';ctx.fillStyle='#f5d65a';ctx.fillText('ROUND '+round,W/2,24);
 }
 ctx.restore();
}
function drawCallout(){
 if(calloutTimer<=0||calloutType==='none')return;
 const duration=calloutType==='victory'?1.8:1.55;
 const t=1-calloutTimer/duration,punchIn=1+Math.sin(Math.min(1,t*5)*Math.PI)*.16;
 const color=calloutType==='victory'?'#ffe16b':'#ff6577';
 ctx.save();ctx.globalAlpha=clamp(calloutTimer*2,0,1);ctx.translate(W/2,H*.34);ctx.scale(punchIn,punchIn);
 ctx.textAlign='center';ctx.font='1000 40px system-ui';ctx.fillStyle=color;
 ctx.strokeStyle=calloutType==='victory'?'#60411d':'#6c1839';ctx.lineWidth=6;ctx.shadowColor=color;ctx.shadowBlur=calloutType==='victory'?22:18;
 ctx.strokeText(callout,0,0);ctx.fillText(callout,0,0);ctx.restore();
}
function drawFPSCounter(){
 const label=frameRateValue>0?'FPS '+frameRateValue:'FPS --';
 ctx.save();ctx.font='900 10px system-ui';const width=ctx.measureText(label).width+18,x=W-width-13,y=H-29;
 ctx.beginPath();ctx.moveTo(x+4,y);ctx.lineTo(x+width,y+1);ctx.lineTo(x+width-2,y+18);ctx.lineTo(x,y+17);ctx.closePath();
 ctx.fillStyle='rgba(8,10,29,.82)';ctx.fill();ctx.strokeStyle='rgba(246,211,91,.55)';ctx.lineWidth=1;ctx.stroke();
 ctx.fillStyle='#f6e6c9';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(label,x+8,y+9);ctx.restore();
}
function draw(){
 ctx.clearRect(0,0,W,H);
 // Keep the atmospheric backdrop and HUD anchored. Only the arena layer receives impact shake.
 ctx.save();drawBackground();ctx.restore();
 ctx.save();
 if(screenShake>.001){
  const amount=screenShake,phase=screenShakePhase;
  const shakeX=(Math.sin(phase)+.22*Math.sin(phase*1.83))*amount*.62;
  const shakeY=(Math.cos(phase*1.27)+.18*Math.sin(phase*2.17))*amount*.48;
  ctx.translate(shakeX,shakeY);
 }
 const zoom=cameraZoom,top=88+(H-88-H*zoom)*.5;
 ctx.save();ctx.translate(0,top);ctx.scale(zoom,zoom);
 drawTerrain();
 if(activeMap===MAP_CRATEPILLARS)drawCratePillars();
 if(activeMap===MAP_SPIKEY)drawSpikeyPlatforms();
 if(activeMap===MAP_LASER){drawArenaLaser();drawArenaCrate();for(const crate of boxes)drawArenaCrate(crate);}
 if(activeMap===MAP_TREADMILL)drawTreadmillDrops();
 drawPickups();drawBullets();drawRockets();drawSnakes();drawCasings();
 drawSniperSights();
 for(const f of players){drawFighter(f);if(f.alive&&f.id===previousRoundWinnerId)drawCrown(f.nodes.head.x,f.nodes.head.y-19)}
 drawEffects();drawMadBall();drawMiddleBall();
 ctx.restore();ctx.restore();
 // Impact callouts, health bars and FPS stay steady instead of shaking with the arena.
 if(mode!=='menu'){drawHUD();drawCallout();drawMadBallStatus();drawMiddleBallStatus();if(mode==='one'||mode==='two'||mode==='classic')drawFPSCounter()}
 else{
  ctx.fillStyle='#eaf5ff';ctx.textAlign='center';ctx.font='900 36px system-ui';
  ctx.fillText('STICK BRAWL',W/2,H/2-85);ctx.font='15px system-ui';
  ctx.fillStyle='#aebfd7';ctx.fillText('Choose a mode to start',W/2,H/2-56);
 }
}

let frameRateValue=0,frameRateFrames=0,frameRateWindowStart=null;
