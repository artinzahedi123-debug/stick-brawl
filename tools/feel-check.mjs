// Headless movement-feel check. Usage: npm i playwright && node tools/feel-check.mjs
// Prints measured value, target and PASS/FAIL. The crates are removed from the test lane because
// the first crate on the Original map blocks a full-speed run and ruins the slide measurement.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';

const port = Number(process.env.PORT || 4173);
const server = spawn(process.execPath, ['-e', `const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),root=process.cwd();http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);p=p==='/'?'/index.html':p;const file=path.join(root,p);fs.readFile(file,(e,b)=>{if(e){r.writeHead(404);r.end(String(e));return}r.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');r.end(b)})}).listen(${port})`], { stdio: 'ignore' });
await wait(400);
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error' && !/viewBox/.test(m.text())) errors.push(m.text()); });
await page.goto(`http://127.0.0.1:${port}/index.html`);
await page.waitForFunction(() => typeof update === 'function' && typeof STEP === 'number');

const m = await page.evaluate(() => {
  const TH = {
    step(n, fn) { for (let i = 0; i < n; i++) { if (fn) fn(i); update(STEP); pressed.clear(); pressedCodes.clear(); } },
    setup(map = 'original', mode = 'two') { startGame(mode, map); if (map === 'original') boxes.splice(0); paused = true; hitStop = 0; slowTimer = 0; crateTimer = 1e9; for (const f of players) f.regenDelay = 999; },
    shift(f, dx) { for (const n of NODE_NAMES) { const j = f.nodes[n]; j.x += dx; j.px += dx; } f.x += dx; },
  };
  const P = f => f.nodes.pelvis.x;
  const fresh = () => { TH.setup(); const f = players[0]; TH.shift(f, -520); TH.step(120); keys.clear(); return f; };
  const slide = n => { const f = fresh(); keys.add('d'); TH.step(n); const x = P(f); keys.delete('d'); let prev = P(f), stop = -1; for (let i = 1; i <= 100; i++) { TH.step(1); const now = P(f); if (stop < 0 && Math.abs(now - prev) < .3) stop = i; prev = now; } return { px: +(P(f) - x).toFixed(1), stop }; };
  const out = {};
  out.full = slide(60); out.walk8 = slide(8);
  { const f = fresh(), x = P(f); keys.add('d'); TH.step(3); keys.delete('d'); TH.step(60); out.tap = +(P(f) - x).toFixed(1); }
  { const f = fresh(); keys.add('d'); TH.step(60); keys.delete('d'); keys.add('a'); const x = P(f); let prev = x, back = -1, past = 0; for (let i = 1; i <= 40; i++) { TH.step(1); const now = P(f); if (back < 0 && now - prev < -.3) back = i; past = Math.max(past, now - x); prev = now; } keys.clear(); out.reverse = { frames: back, past: +past.toFixed(1) }; }
  { const f = fresh(), x = P(f); TH.step(300); out.idle = +(P(f) - x).toFixed(2); }
  const stumble = faceLeft => { TH.setup(); const a = players[0], v = players[1]; TH.step(90); if (faceLeft) { TH.shift(v, (a.x + 62) - v.x); v.dir = -1; } else { TH.shift(a, (v.x + 62) - a.x); a.dir = -1; v.dir = 1; } TH.step(40); const hp = v.health, x0 = v.x; keys.add('f'); let hit = -1, chest = 0, head = 0, settle = -1; for (let i = 0; i < 150; i++) { if (i === 2) keys.delete('f'); TH.step(1); if (hit < 0 && v.health < hp) hit = i; if (hit >= 0) { const c = Math.abs(v.nodes.chest.x - v.nodes.pelvis.x); chest = Math.max(chest, c); head = Math.max(head, Math.abs(v.nodes.head.x - v.nodes.pelvis.x)); if (chest > 12 && settle < 0 && c < 4) settle = i - hit; } } keys.clear(); return { hit: hit >= 0, chest: +chest.toFixed(1), head: +head.toFixed(1), settle, push: +(v.x - x0).toFixed(1) }; };
  out.stumbleL = stumble(true); out.stumbleR = stumble(false);
  // regressions
  const landing = () => { TH.setup(); const f = players[0]; TH.step(60); for (const n of NODE_NAMES) { const j = f.nodes[n]; j.y -= 420; j.py = j.y; } f.grounded = false; f.jumpCount = 0; f.coyoteTimer = 0; return f; };
  { let f = landing(), T = -1; for (let i = 0; i < 200; i++) { TH.step(1); if (f.grounded) { T = i; break; } } let best = -1; for (let N = 0; N <= 16; N++) { f = landing(); let ok = false; for (let i = 0; i < T + 6; i++) { if (i === T - N) pressed.add('w'); TH.step(1); if (i >= T - 1 && f.jumpCount === 1) { ok = true; break; } } if (ok) best = N; } out.jumpBuffer = best; }
  { TH.setup(); const f = players[0]; TH.step(90); f.dashCooldown = 5; let fired = false; TH.step(8, i => { if (i === 0) pressedCodes.add('ShiftLeft'); if (f.dashTimer > 0) fired = true; }); out.dashDuringCooldown = fired; }
  { const f = landing(); f.airDashUsed = true; let T = -1; for (let i = 0; i < 200; i++) { TH.step(1); if (f.grounded) { T = i; break; } } const g = landing(); g.airDashUsed = true; let early = false, fired = false; for (let i = 0; i < T + 10; i++) { if (i === T - 3) pressedCodes.add('ShiftLeft'); TH.step(1); if (i < T - 1 && g.dashTimer > 0) early = true; if (i >= T - 1 && g.dashTimer > 0) fired = true; } out.airDashBuffer = fired && !early; }
  { TH.setup(); const f = players[1]; TH.step(90); f.stunTimer = 40; f.muscleShock = .6; TH.step(3, () => pressed.add('arrowup')); out.jumpWhileStunned = f.jumpCount > 0; }
  out.stress = {};
  for (const map of ['original', 'laser', 'greenery']) { TH.setup(map, 'one'); crateTimer = 3; let worst = 1, nan = 0; const ks = ['a', 'd', 'w', 'f', 'g', ' ', 's']; for (let i = 0; i < 2400; i++) { if (i % 7 === 0) for (const k of ks) { if (Math.random() < .5) keys.add(k); else keys.delete(k); } update(STEP); pressed.clear(); pressedCodes.clear(); if (mode === 'menu' || mode === 'finished') TH.setup(map, 'one'); for (const f of players) { if (!f.alive) continue; for (const [a, b, len] of BONDS) { const d = Math.hypot(f.nodes[a].x - f.nodes[b].x, f.nodes[a].y - f.nodes[b].y); if (!Number.isFinite(d)) nan++; else worst = Math.max(worst, d / len); } } } keys.clear(); out.stress[map] = { stretch: +worst.toFixed(2), nan }; }
  return out;
});

const rows = [];
const check = (name, value, target, pass) => rows.push({ check: name, measured: value, target, result: pass ? 'PASS' : 'FAIL' });
check('slide at full speed (px)', m.full.px, '35 to 50', m.full.px >= 35 && m.full.px <= 50);
check('frames to stop at full speed', m.full.stop, '20 to 45', m.full.stop >= 20 && m.full.stop <= 45);
check('slide after 8-frame walk (px)', m.walk8.px, '< 20 and < half of full', m.walk8.px < 20 && m.walk8.px < m.full.px / 2);
check('3-frame tap travel (px)', m.tap, '<= 16', m.tap <= 16);
check('idle drift over 300 frames (px)', m.idle, '< 1', Math.abs(m.idle) < 1);
check('reverse: frames until moving backwards', m.reverse.frames, '1 to 6', m.reverse.frames >= 1 && m.reverse.frames <= 6);
check('reverse: px past release point', m.reverse.past, '<= 15', m.reverse.past <= 15);
for (const [k, s] of [['stumbleL', 'victim facing left'], ['stumbleR', 'victim facing right']]) {
  check(`stumble chest lean, ${s} (px)`, m[k].chest, '18 to 28', m[k].hit && m[k].chest >= 18 && m[k].chest <= 28);
  check(`stumble head offset, ${s} (px)`, m[k].head, '>= 20', m[k].head >= 20);
  check(`lean back under 4px, ${s} (frames)`, m[k].settle, '<= 60', m[k].settle >= 0 && m[k].settle <= 60);
  check(`punch push, ${s} (px)`, m[k].push, '<= 40', Math.abs(m[k].push) <= 40);
}
check('jump buffer (frames before landing)', m.jumpBuffer, '>= 8', m.jumpBuffer >= 8);
check('dash pressed during cooldown fires', m.dashDuringCooldown, 'true', m.dashDuringCooldown);
check('air-dash buffer fires on landing, never early', m.airDashBuffer, 'true', m.airDashBuffer);
check('jump while stunned', m.jumpWhileStunned, 'true', m.jumpWhileStunned);
for (const [map, r] of Object.entries(m.stress)) check(`stress ${map}: worst bone stretch / NaN`, `${r.stretch}x / ${r.nan}`, '<= 4x / 0', r.stretch <= 4 && r.nan === 0);
check('page errors', errors.length, '0', errors.length === 0);
console.table(rows);
console.log(rows.every(r => r.result === 'PASS') ? 'ALL PASS' : 'SOME FAILED');
if (errors.length) console.log(errors.slice(0, 5));
await browser.close(); server.kill();
process.exit(rows.every(r => r.result === 'PASS') ? 0 : 1);

