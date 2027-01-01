// Headless perfect-hit damage-rate and TTK check. Usage: npm i playwright && node tools/damage-check.mjs
// Reads the game's DAMAGE/TUNE globals in Chromium. Attacks use the requested close or 260 px
// test spacing and assume all pellets/projectiles connect; misses, travel time and movement are excluded.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';

const port=Number(process.env.PORT||4174);
const server=spawn(process.execPath,['-e',`const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),root=process.cwd();http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);p=p==='/'?'/index.html':p;const file=path.join(root,p);fs.readFile(file,(e,b)=>{if(e){r.writeHead(404);r.end(String(e));return}r.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');r.end(b)})}).listen(${port})`],{stdio:'ignore'});
await wait(400);
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error'&&!/viewBox/.test(m.text()))errors.push(m.text())});
 await page.goto(`http://127.0.0.1:${port}/index.html`);
 await page.waitForFunction(()=>typeof DAMAGE==='object'&&typeof TUNE==='object'&&typeof update==='function');
 const rows=await page.evaluate(()=>{
  startGame('two','original');paused=true;hitStop=0;slowTimer=0;
  const H=220;
  const attacks=[
   {name:'Punch',damage:DAMAGE.punch,frames:TUNE.punchCooldown,range:'close'},
   {name:'Kick',damage:DAMAGE.kick,frames:TUNE.kickCooldown,range:'close'},
   {name:'Katana',damage:DAMAGE.katana,frames:34,range:'close'},
   {name:'Lightsaber direct',damage:DAMAGE.lightsaber,frames:40,range:'close'},
   {name:'Pistol bullet',damage:DAMAGE.pistolBullet,frames:8,range:'260 px'},
   {name:'Assault Rifle bullet',damage:DAMAGE.assaultRifleBullet,frames:5,range:'260 px'},
   {name:'Sawed-Off volley (5 pellets)',damage:DAMAGE.sawedOffPellet*5,frames:60,range:'close'},
   {name:'Lava droplet + refreshing burn',damage:DAMAGE.lavaDroplet,frames:7,range:'260 px',burnDps:5.5,burnFrames:180},
   {name:'Snake bite',damage:DAMAGE.snakeBite,frames:24,range:'close after latch'},
   {name:'RPG direct',damage:H*DAMAGE.rpgDirectHealthFraction,frames:84,range:'260 px'},
   {name:'RPG explosion centre',damage:H*DAMAGE.rpgExplosionCenterHealthFraction,frames:84,range:'260 px'},
   {name:'RPG explosion edge',damage:H*DAMAGE.rpgExplosionEdgeHealthFraction,frames:84,range:'260 px'},
   {name:'Sniper body',damage:H*DAMAGE.sniperBodyHealthFraction,frames:TUNE.sniperFireCooldown,range:'260 px'},
   {name:'Sniper head',damage:H*DAMAGE.sniperHeadHealthFraction,frames:TUNE.sniperFireCooldown,range:'260 px'},
   {name:'Normal guard pass-through (punch)',damage:DAMAGE.punch*DAMAGE.guardPassThrough,frames:TUNE.punchCooldown,range:'close'},
   {name:'Guard-break pass-through (Katana)',damage:DAMAGE.katana*DAMAGE.guardBreakPassThrough,frames:34,range:'close'},
   {name:'Parry-bonus punch (+25%)',damage:DAMAGE.punch*(1+DAMAGE.parryBonus),frames:TUNE.punchCooldown,range:'close'},
   {name:'Lightsaber burn status',damage:DAMAGE.lightsaberBurnTickDamage*4,frames:60,range:'close over 1 s'}
  ];
  const simulate=(attack)=>{
   let hp=H,burn=0,frames=0,guard=0;
   while(hp>0&&frames<36000){
    if(frames%attack.frames===0){hp-=attack.damage;if(attack.burnDps)burn=attack.burnFrames}
    if(burn>0){hp-=attack.burnDps/60;burn--}
    if(hp<=0)return +(frames/60).toFixed(2);
    frames++;
   }
   return Infinity;
  };
  return attacks.map(a=>({attack:a.name,damagePerHit:+a.damage.toFixed(2),cadenceFrames:a.frames,dps:+(a.damage*60/a.frames+(a.burnDps||0)).toFixed(2),ttkSeconds:simulate(a),distance:a.range,targetHP:H}));
 });
 if(errors.length)throw new Error('Page errors: '+errors.join(' | '));
 console.table(rows);
 console.log('Perfect-hit model from the configured damage table/cadence. TTK starts on the first hit; Lava burn refreshes on each glob.');
}catch(error){console.error(error);process.exitCode=1}
finally{if(browser)await browser.close();server.kill()}
