// Headless perfect-hit damage-rate check. Usage: npm i playwright && node tools/damage-check.mjs
// Evaluates the live DAMAGE/TUNE globals in a browser. Distances model close melee/shotgun
// and 260 px firearms; the results assume every pellet/projectile connects and ignore travel time.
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
  const H=220,shots=n=>({damage:n,frames:1,range:'close'});
  const defs=[
   {name:'Punch',damage:DAMAGE.punch,frames:TUNE.punchCooldown,range:'close'},
   {name:'Kick',damage:DAMAGE.kick,frames:TUNE.kickCooldown,range:'close'},
   {name:'Katana',damage:DAMAGE.katana,frames:34,range:'close'},
   {name:'Lightsaber direct',damage:DAMAGE.lightsaber,frames:40,range:'close'},
   {name:'Lightsaber burn (per hit)',damage:DAMAGE.lightsaberBurnTickDamage*4,frames:60,range:'close'},
   {name:'Pistol bullet',damage:DAMAGE.pistolBullet,frames:8,range:'260 px'},
   {name:'Assault Rifle bullet',damage:DAMAGE.assaultRifleBullet,frames:5,range:'260 px'},
   {name:'Sawed-Off volley (5 pellets)',damage:DAMAGE.sawedOffPellet*5,frames:60,range:'close'},
   {name:'Lava Sprayer droplet',damage:DAMAGE.lavaDroplet,frames:7,range:'260 px'},
   {name:'Lava burn (3 s total)',damage:5.5*3,frames:180,range:'260 px'},
   {name:'Snake bite',damage:DAMAGE.snakeBite,frames:24,range:'close after latch'},
   {name:'RPG direct',damage:Math.round(H*DAMAGE.rpgDirectHealthFraction),frames:84,range:'260 px'},
   {name:'RPG explosion centre',damage:Math.round(H*DAMAGE.rpgExplosionCenterHealthFraction),frames:84,range:'260 px'},
   {name:'RPG explosion edge',damage:Math.round(H*DAMAGE.rpgExplosionEdgeHealthFraction),frames:84,range:'260 px'},
   {name:'Sniper body',damage:Math.round(H*DAMAGE.sniperBodyHealthFraction),frames:TUNE.sniperFireCooldown,range:'260 px'},
   {name:'Sniper head',damage:Math.round(H*DAMAGE.sniperHeadHealthFraction),frames:TUNE.sniperFireCooldown,range:'260 px'},
   {name:'Normal guard pass-through (punch)',damage:Math.ceil(DAMAGE.punch*DAMAGE.guardPassThrough),frames:TUNE.punchCooldown,range:'close'},
   {name:'Guard-break pass-through (Katana)',damage:Math.ceil(DAMAGE.katana*DAMAGE.guardBreakPassThrough),frames:34,range:'close'},
   {name:'Parry bonus (next punch)',damage:Math.ceil(DAMAGE.punch*(1+DAMAGE.parryBonus)),frames:TUNE.punchCooldown,range:'close'}
  ];
  return defs.map(d=>{const dps=d.damage*60/d.frames,hits=Math.ceil(H/d.damage);return{name:d.name,damagePerHit:+d.damage.toFixed(2),cadenceFrames:d.frames,damagePerSecond:+dps.toFixed(2),ttkSeconds:+(Math.max(0,hits-1)*d.frames/60).toFixed(2),range:d.range,targetHP:H}});
 });
 if(errors.length)throw new Error('Page errors: '+errors.join(' | '));
 console.table(rows);
 console.log('Perfect-hit DPS / TTK from configured damage and cadence. TTK is from first hit to lethal hit; misses and projectile travel time are excluded.');
}catch(error){console.error(error);process.exitCode=1}
finally{if(browser)await browser.close();server.kill()}
