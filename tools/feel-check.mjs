import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';

const port=4173;
const server=spawn(process.execPath,['-e',`const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),root=process.cwd();http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);p=p==='/'?'/index.html':p;const file=path.join(root,p);fs.readFile(file,(e,b)=>{if(e){r.writeHead(404);r.end(String(e));return}r.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');r.end(b)})}).listen(${port})`],{stdio:'ignore'});
await wait(300);
const browser=await chromium.launch({headless:true});
const page=await browser.newPage();
const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto(`http://127.0.0.1:${port}/index.html`);
await page.waitForFunction(()=>typeof update==='function'&&typeof STEP==='number');
const result=await page.evaluate(async()=>{
 const TH={step(n,fn){for(let i=0;i<n;i++){if(fn)fn(i);update(STEP);pressed.clear();pressedCodes.clear()}},setup(){startGame('two','original');paused=true;hitStop=0;slowTimer=0;crateTimer=1e9;for(const f of players)f.regenDelay=999},shift(f,dx){for(const n of NODE_NAMES){const j=f.nodes[n];j.x+=dx;j.px+=dx}f.x+=dx}};
 const P=f=>f.nodes.pelvis.x,fresh=()=>{TH.setup();const f=players[0];TH.shift(f,-520);TH.step(120);return f};
 const slide=runFrames=>{const f=fresh();keys.add('d');TH.step(runFrames);const x=P(f);keys.delete('d');let stop=null,prev=P(f);for(let i=1;i<=80;i++){TH.step(1);const now=P(f);if(stop===null&&Math.abs(now-prev)<.3)stop=i;prev=now}return{px:Number((P(f)-x).toFixed(2)),stop}};
 const full=slide(60),short=slide(8);
 let f=fresh(),start=P(f);keys.add('d');TH.step(3);keys.delete('d');TH.step(60);const tap=Number((P(f)-start).toFixed(2));
 f=fresh();keys.add('d');TH.step(60);keys.delete('d');let prev=P(f),releaseX=prev,reverse=null,overshoot=0;keys.add('a');for(let i=1;i<=30;i++){TH.step(1);const now=P(f);if(reverse===null&&now-prev<-.3)reverse=i;overshoot=Math.max(overshoot,now-releaseX);prev=now}keys.delete('a');
 f=fresh();start=P(f);TH.step(300);const idle=Number((P(f)-start).toFixed(2));
 TH.setup();const a=players[0],v=players[1];TH.step(90);TH.shift(v,(a.x+62)-v.x);v.dir=-1;TH.step(40);const before=v.x;keys.add('f');TH.step(2);keys.delete('f');let peak=0,head=0,settled=null;for(let i=1;i<=120;i++){TH.step(1);const chest=Math.abs(v.nodes.chest.x-v.nodes.pelvis.x),hd=Math.abs(v.nodes.head.x-v.nodes.pelvis.x);peak=Math.max(peak,chest);head=Math.max(head,hd);if(settled===null&&i>1&&chest<4)settled=i}const push=Number((v.x-before).toFixed(2));
 const stress={};for(const map of ['original','laser','greenery']){startGame('classic',map);paused=true;hitStop=0;slowTimer=0;crateTimer=1e9;for(let i=0;i<2400;i++){for(const f of players){f.moveInput=Math.random()<.4?(Math.random()<.5?-1:1):0}update(STEP);pressed.clear();pressedCodes.clear()}let stretch=0,nan=0;for(const f of players)for(const [a,b,len]of BONDS){const d=Math.hypot(f.nodes[a].x-f.nodes[b].x,f.nodes[a].y-f.nodes[b].y);if(!Number.isFinite(d))nan++;else stretch=Math.max(stretch,d/len)}stress[map]={stretch:Number(stretch.toFixed(2)),nan}}
 return{full,short,tap,reverse,overshoot:Number(overshoot.toFixed(2)),idle,peak:Number(peak.toFixed(2)),head:Number(head.toFixed(2)),settled,push,stress};
});
console.log(JSON.stringify({result,errors},null,2));
await browser.close();server.kill();
