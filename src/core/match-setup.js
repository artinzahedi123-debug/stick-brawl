// Round setup, menus, keyboard input and combat target selection.
'use strict';

// ================================================================
// Game state, input, AI and rounds.
// ================================================================
function resetRound(){
 roundEnding=false;roundTimer=0;
 // Every new round gets a fresh Mad Ball run, including its 10-second warning.
 if(activeMap===MAP_MADBALL)resetMadBallHazard();
 if(activeMap===MAP_SPIKEY)resetSpikeyArena();
 if(activeMap===MAP_MIDDLEBALL)resetMiddleBall();
 if(activeMap===MAP_CRATEPILLARS)resetCratePillars();
 const center=WORLD/2;
 if(mode==='classic'){
  const spawns=activeMap===MAP_CRATEPILLARS?CRATE_PILLAR_CENTERS:activeMap===MAP_SPIKEY?[350,850,1450,1950]:activeMap===MAP_MIDDLEBALL?[350,850,1450,1950]:activeMap===MAP_GREENERY?[650,900,1350,1650]:[420,900,1400,1880];
  players=[
   makeFighter(spawns[0],'#ff586b',0,false,'YOU','human'),
   makeFighter(spawns[1],'#58caff',1,true,'PLAYER 2','aggressive'),
   makeFighter(spawns[2],'#9be36d',2,true,'PLAYER 3','conservative'),
   makeFighter(spawns[3],'#ffc66d',3,true,'PLAYER 4','chaotic')
  ];
 }else{
  const duelSpawns=activeMap===MAP_CRATEPILLARS?[CRATE_PILLAR_CENTERS[1],CRATE_PILLAR_CENTERS[2]]:activeMap===MAP_SPIKEY?[350,1950]:activeMap===MAP_MIDDLEBALL?[center-250,center+250]:activeMap===MAP_GREENERY?[center-160,center+160]:[center-160,center+160];
  players=[makeFighter(duelSpawns[0],'#ff586b',0,false,'PLAYER 1'),makeFighter(duelSpawns[1],'#58caff',1,mode==='one','PLAYER 2',mode==='one'?'chaotic':'balanced')];
 }
 if(activeMap===MAP_CRATEPILLARS){
  const assignments=mode==='classic'?[0,1,2,3]:[1,2];
  players.forEach((f,index)=>{const pillar=cratePillars[assignments[index]];if(pillar){f.pillarId=pillar.id;pillar.ownerId=f.id}});
 }
 updateCamera(1);
 boxes=(activeMap===MAP_ORIGINAL?ORIGINAL_BOXES:activeMap===MAP_LASER?LASER_BOXES:[]).map(b=>({...b,vx:0,vy:0,prevX:b.x,prevY:b.y}));
 arenaCrate={x:center-58,y:ARENA_FLOOR-108,w:116,h:108,vx:0,vy:0};
 arenaLaser.angle=Math.PI/2;
 bullets=[];rockets=[];explosions=[];pickups=[];snakes=[];poisonEffects=[];particles=[];casings=[];slashes=[];saberTrails=[];weaponSpawnBag=[];lastSpawnWeapon=null;crateTimer=rand(TUNE.firstWeaponSpawnMin,TUNE.firstWeaponSpawnMax);callout='';calloutType='none';calloutTimer=0;cameraX=0;

}
function setPaused(next){
 if(next){
  if(paused||mode==='menu'||mode==='finished'||!overlay.classList.contains('hidden'))return;
  paused=true;menuHome.classList.add('hidden');menuBrowser.classList.add('hidden');pauseMenu.classList.remove('hidden');overlay.classList.remove('hidden');
  keys.clear();pressed.clear();codes.clear();pressedCodes.clear();accumulator=0;lastTime=0;hitStop=0;slowTimer=0;
  if(bgMusic)bgMusic.pause();syncLightsaberHum();pauseResumeBtn.focus({preventScroll:true});return;
 }
 if(!paused)return;
 paused=false;pauseMenu.classList.add('hidden');overlay.classList.add('hidden');
 keys.clear();pressed.clear();codes.clear();pressedCodes.clear();accumulator=0;lastTime=0;hitStop=0;slowTimer=0;
 if(soundOn)syncBackgroundMusic();syncLightsaberHum();
}
function startGame(which,mapId=activeMap){
 if(paused)setPaused(false);pauseMenu.classList.add('hidden');menuHome.classList.add('hidden');menuBrowser.classList.add('hidden');
 initAudio();mode=which;gameMode=which;previousRoundWinnerId=-1;setArenaMap(mapId);
 if(activeMap===MAP_MADBALL)resetMadBallHazard();
 if(activeMap===MAP_MIDDLEBALL)resetMiddleBall();
 score=which==='classic'?[0,0,0,0]:[0,0];round=1;matchWinner=-1;slowTimer=0;hitStop=0;resetRound();overlay.classList.add('hidden');menuShell.classList.remove('menu-active');
}
function fighterPreview(x,y,color,flip=1){return '<g transform="translate('+x+' '+y+') scale('+flip+' 1)" stroke="'+color+'" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="0" cy="-19" r="5.5" fill="'+color+'" stroke="none"/><path d="M0 -12 L-1 5 M-1 -6 L-12 1 M-1 -6 L11 -12 M-1 5 L-10 17 M-1 5 L10 17"/></g>'}
function previewSvg(inner,view='180 90'){return '<svg viewBox="'+view+'" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+inner+'</svg>'}
function modeArt(mode){const base='<rect width="180" height="90" fill="#0d1d30"/><path d="M0 70 H180" stroke="#88a5bf" stroke-width="3"/><path d="M0 74 H180" stroke="#263f59" stroke-width="12"/>',colors=['#ff6477','#60c8ff','#a9e56f','#ffc66d'];const figs=mode==='classic'?[fighterPreview(34,58,colors[0]),fighterPreview(76,51,colors[1]),fighterPreview(119,57,colors[2]),fighterPreview(157,45,colors[3])]:[fighterPreview(54,57,colors[0]),fighterPreview(128,57,colors[1],-1)];return previewSvg(base+figs)}
function arenaArt(map){
 if(map==='debug')return arenaArt('random');
 if(map==='random')return previewSvg('<rect width="320" height="150" fill="#101d31"/><g fill="#526b7f" opacity=".85"><rect x="18" y="111" width="68" height="10"/><rect x="105" y="89" width="66" height="9"/><rect x="203" y="111" width="96" height="10"/></g><g fill="#c69b36"><rect x="44" y="56" width="10" height="55"/><rect x="139" y="35" width="10" height="54"/><rect x="247" y="45" width="10" height="66"/></g>'+fighterPreview(90,94,'#ff6477')+fighterPreview(184,94,'#60c8ff')+fighterPreview(270,94,'#a9e56f'),"0 0 320 150");
 if(map==='cratepillars')return previewSvg('<rect width="320" height="150" fill="#101b29"/><g fill="#a98325" stroke="#e5c24c" stroke-width="2"><rect x="30" y="112" width="20" height="23"/><rect x="30" y="89" width="20" height="23"/><rect x="30" y="66" width="20" height="23"/><rect x="30" y="43" width="20" height="23"/><rect x="107" y="112" width="20" height="23"/><rect x="107" y="89" width="20" height="23"/><rect x="107" y="66" width="20" height="23"/><rect x="107" y="43" width="20" height="23"/><rect x="184" y="112" width="20" height="23"/><rect x="184" y="89" width="20" height="23"/><rect x="184" y="66" width="20" height="23"/><rect x="184" y="43" width="20" height="23"/><rect x="261" y="112" width="20" height="23"/><rect x="261" y="89" width="20" height="23"/><rect x="261" y="66" width="20" height="23"/><rect x="261" y="43" width="20" height="23"/></g><g fill="#f5e550"><rect x="15" y="135" width="50" height="15"/><rect x="92" y="135" width="50" height="15"/><rect x="169" y="135" width="50" height="15"/><rect x="246" y="135" width="50" height="15"/></g>','0 0 320 150');
 if(map==='treadmill')return previewSvg('<rect width="320" height="150" fill="#101725"/><path d="M0 122H54L80 145H320V150H0Z" fill="#36424c"/><path d="M0 122H54L80 145" fill="none" stroke="#ef6154" stroke-width="5"/><g fill="#24303c" stroke="#71808a" stroke-width="2"><rect x="48" y="12" width="34" height="20"/><rect x="143" y="12" width="34" height="20"/><rect x="238" y="12" width="34" height="20"/></g><g stroke="#0b0e13" stroke-width="4"><path d="M104 133h30m20 0h30m20 0h30m20 0h30"/></g>'+fighterPreview(160,99,'#ff6477')+fighterPreview(222,99,'#58caff'),"0 0 320 150");
 if(map==='greenery')return previewSvg(
  '<rect width="320" height="150" fill="#10272b"/><g fill="#111c20"><rect x="0" y="77" width="40" height="43"/><rect x="55" y="53" width="42" height="67"/><rect x="113" y="34" width="40" height="86"/><rect x="169" y="34" width="40" height="86"/><rect x="225" y="53" width="42" height="67"/><rect x="280" y="77" width="40" height="43"/></g><path d="M61 112H262V128H61Z" fill="#26302b"/><path d="M65 111q8-15 17 0q12-16 22 0M213 111q10-16 20 0q10-14 22 0" fill="#506947"/><g fill="#182320"><path d="M11 79V55l7-14 8 15v23M290 79V54l7-14 8 15v24"/></g><g fill="#55d9ff"><circle cx="18" cy="41" r="4"/><circle cx="300" cy="40" r="4"/></g>'+fighterPreview(130,103,'#ff6477')+fighterPreview(187,103,'#60c8ff'),
  '0 0 320 150');
 if(map==='original')return previewSvg('<rect width="320" height="150" fill="#142a42"/><path d="M0 112 L46 112 L61 98 H111 L128 112 H192 L209 96 H260 L278 112 H320 V150 H0Z" fill="#2a4058" stroke="#a9c9df" stroke-width="3"/><g fill="#354e68" stroke="#bdd5e8" stroke-width="2"><rect x="23" y="61" width="60" height="8"/><rect x="127" y="42" width="62" height="8"/><rect x="230" y="59" width="62" height="8"/></g><g fill="#8b6845" stroke="#d1ab7c" stroke-width="2"><rect x="89" y="81" width="22" height="20"/><rect x="239" y="78" width="24" height="22"/></g>'+fighterPreview(155,91,'#ff6477')+fighterPreview(186,91,'#60c8ff'),"0 0 320 150");
 if(map==='laser')return previewSvg('<rect width="320" height="150" fill="#142940"/><g fill="#2e4966" stroke="#9ec0dc" stroke-width="2"><rect x="18" y="98" width="68" height="8"/><rect x="102" y="75" width="58" height="8"/><rect x="174" y="50" width="55" height="8"/><rect x="242" y="78" width="60" height="8"/></g><g fill="#765638" stroke="#d7b67e" stroke-width="3"><rect x="127" y="98" width="38" height="37"/><rect x="213" y="98" width="29" height="29"/></g><path d="M160 -5 L252 148" stroke="#ffc84b" stroke-width="15" opacity=".16"/><path d="M160 -5 L252 148" stroke="#ffcf4b" stroke-width="5"/><circle cx="160" cy="7" r="9" fill="#3e536b" stroke="#d2e4f2" stroke-width="2"/><path d="M0 137 H320" stroke="#92aec7" stroke-width="4"/>',"0 0 320 150");
 if(map==='middleball')return previewSvg('<rect width="320" height="150" fill="#3c4039"/><path d="M0 0 H320 V108 C286 103 260 112 230 108 S174 104 146 110 S80 99 0 108Z" fill="#333b38"/><path d="M0 115 L45 112 L66 103 L97 110 L131 111 L159 105 L190 110 L230 109 L264 112 L320 108 V150 H0Z" fill="#241b2a" stroke="#e02b4e" stroke-width="4"/><g fill="#ee3654"><circle cx="42" cy="52" r="17"/><circle cx="58" cy="42" r="18"/><circle cx="75" cy="53" r="16"/><circle cx="56" cy="63" r="17"/><circle cx="258" cy="34" r="26"/><circle cx="278" cy="42" r="20"/><circle cx="240" cy="45" r="22"/><circle cx="258" cy="58" r="24"/></g><g stroke="#4c1b2c" stroke-width="7" fill="none"><path d="M61 109 L62 78 L52 61 M62 85 L76 66 M259 106 L259 73 L246 52 M259 84 L275 62"/></g><g stroke="#0d1330" stroke-width="5" fill="#10142e"><path d="M150 7 L157 26 L151 45 L159 64 L152 83 L159 98 L152 111"/><path d="M145 12 L154 4 L164 12 L162 28 L148 28Z"/><path d="M144 39 L157 35 L165 44 L161 60 L147 59Z"/></g><g fill="#03051b" stroke="#182044" stroke-width="2"><circle cx="160" cy="104" r="30"/></g><g fill="#03051b"><path d="M160 67 L167 77 L175 64 L173 80 L190 82 L179 92 L193 101 L177 103 L183 119 L168 111 L159 128 L153 112 L137 121 L145 105 L128 99 L144 91 L132 78 L150 81Z"/></g>'+fighterPreview(106,100,'#ff6477')+fighterPreview(216,100,'#60c8ff'),"0 0 320 150");
 if(map==='spikey')return previewSvg('<rect width="320" height="150" fill="#1d2934"/><rect x="12" y="126" width="296" height="4" fill="#eaf5ff"/><rect x="14" y="18" width="292" height="20" fill="#080a2a"/><g fill="#080a2a"><path d="M24 38 L36 52 L48 38 M61 38 L73 52 L85 38 M98 38 L110 52 L122 38 M135 38 L147 52 L159 38 M172 38 L184 52 L196 38 M209 38 L221 52 L233 38 M246 38 L258 52 L270 38"/></g><g fill="#090c28"><rect x="26" y="55" width="58" height="17"/><rect x="97" y="55" width="58" height="17"/><rect x="168" y="55" width="58" height="17"/><rect x="239" y="55" width="58" height="17"/></g><g fill="#fff"><rect x="26" y="53" width="58" height="3"/><rect x="97" y="53" width="58" height="3"/><rect x="168" y="53" width="58" height="3"/><rect x="239" y="53" width="58" height="3"/></g><g fill="#080a2a"><path d="M31 72 L38 84 L45 72 M52 72 L59 84 L66 72 M102 72 L109 84 L116 72 M123 72 L130 84 L137 72 M173 72 L180 84 L187 72 M194 72 L201 84 L208 72 M244 72 L251 84 L258 72 M265 72 L272 84 L279 72"/></g>'+fighterPreview(65,119,'#ff6477')+fighterPreview(254,119,'#60c8ff'),"0 0 320 150");
  return previewSvg('<rect width="320" height="150" fill="#251a2e"/><path d="M0 94 H60 L78 112 H125 L143 94 H182 L202 112 H245 L265 94 H320 V150 H0Z" fill="#24162b" stroke="#d01d4a" stroke-width="4"/><circle cx="246" cy="48" r="27" fill="#080918" stroke="#a01b40" stroke-width="3"/><path d="M246 9 V20 M246 76 V87 M207 48 H219 M273 48 H285 M219 21 L228 30 M264 67 L273 76 M273 21 L264 30 M228 67 L219 76" stroke="#e72c55" stroke-width="4"/>'+fighterPreview(107,88,'#65c8ff'),"0 0 320 150");
}
const modeInfo=[['one','1 PLAYER','YOU VS AI','Fight an adaptive computer opponent.'],['two','2 PLAYERS','LOCAL VERSUS','Local head-to-head on one keyboard.'],['classic','CLASSIC','4-WAY FREE-FOR-ALL','You against three AI fighters. First to 11.']];
const arenaInfo=[['random','RANDOM ARENA','Let the game choose a battlefield.','ROTATION'],['debug','DEBUG','Random arenas with a weapon test menu.','TOOLS'],['original','ORIGINAL ARENA','Uneven ground, platforms and movable crates.','PHYSICS'],['laser','LASER CRATE ARENA','Movable cover, stacked platforms and a sweeping beam.','HAZARD'],['madball','MAD BALL ARENA','Race for limited shelters before the giant hazard rolls through.','SURVIVAL'],['spikey','SPIKEY PLATFORMS ARENA','Four spiked crushers drop in sequence and hold the floor for 10 seconds.','HAZARD'],['cratepillars','CRATE PILLARS MAP','Four towers built from stacked, breakable crates.','PHYSICS'],['middleball','MIDDLE BALL ARENA','A suspended spiked orb swings only when bullets strike it; the ends drop away.','PHYSICS'],['greenery','PALE GREENERY ARENA','Floating green islands, lamps and dangerous open gaps.','HAZARD'],['treadmill','TREADMILLS HELL ARENA','Fight the moving belt, dodge roof drops and avoid the left-side void.','HAZARD']];
function renderBrowserCards(){
 document.getElementById('modeCards').innerHTML=modeInfo.map(([id,name,tag,desc])=>'<button type="button" class="mode-card" data-mode="'+id+'" aria-pressed="false"><span class="mode-thumb">'+modeArt(id)+'</span><span class="mode-copy"><strong>'+name+'</strong><span>'+tag+'</span><small>'+desc+'</small></span></button>').join('');
 document.getElementById('arenaCards').innerHTML=arenaInfo.map(([id,name,desc,meta])=>{const index=arenaInfo.filter(item=>item[0]!=='random'&&item[0]!=='debug').findIndex(item=>item[0]===id)+1;const slot=id==='random'?'RANDOM':id==='debug'?'DEBUG':'0'+index;return '<button type="button" class="arena-card" data-arena="'+id+'" aria-pressed="false"><span class="arena-thumb">'+arenaArt(id)+'</span><span class="arena-card-copy"><strong>'+name+'</strong><small>'+desc+'</small><span class="arena-meta">'+slot+' / '+(id==='random'?'PICK':'ARENA')+' <em>'+meta+'</em></span></span></button>'}).join('');
 document.querySelectorAll('.mode-card').forEach(card=>card.addEventListener('click',()=>{selectedMenuMode=card.dataset.mode;updateMenuSelection()}));
 document.querySelectorAll('.arena-card').forEach(card=>card.addEventListener('click',()=>{selectedMenuArena=card.dataset.arena;updateMenuSelection()}));
}
function updateMenuSelection(){
 document.querySelectorAll('.mode-card').forEach(card=>{const on=card.dataset.mode===selectedMenuMode;card.classList.toggle('selected',on);card.setAttribute('aria-pressed',String(on))});
 document.querySelectorAll('.arena-card').forEach(card=>{const on=card.dataset.arena===selectedMenuArena;card.classList.toggle('selected',on);card.setAttribute('aria-pressed',String(on))});
 const modes={one:'1 PLAYER',two:'2 PLAYERS',classic:'CLASSIC'},arenas={random:'RANDOM ARENA',debug:'DEBUG ARENA',original:'ORIGINAL ARENA',laser:'LASER CRATE ARENA',madball:'MAD BALL ARENA',spikey:'SPIKEY PLATFORMS ARENA',cratepillars:'CRATE PILLARS MAP',middleball:'MIDDLE BALL ARENA',greenery:'PALE GREENERY ARENA'},hints={one:'You versus an adaptive AI opponent.',two:'Two local players sharing one keyboard.',classic:'Four-way free-for-all: you versus three AI fighters.'};
 document.getElementById('selectionSummary').textContent=modes[selectedMenuMode]+' / '+arenas[selectedMenuArena];document.getElementById('selectionHint').textContent=hints[selectedMenuMode];document.getElementById('startMatch').textContent='START '+(selectedMenuMode==='classic'?'CLASSIC':modes[selectedMenuMode])+' →';
}
function openGameBrowser(){initAudio();menuHome.classList.add('hidden');menuBrowser.classList.remove('hidden');overlay.classList.remove('hidden');menuShell.classList.add('menu-active');updateMenuSelection()}
function showMenu(title,text,final=false){
 paused=false;pauseMenu.classList.add('hidden');syncDebugTools();
 overlayTitle.textContent=title;overlayText.textContent=text;overlayActions.replaceChildren();overlayActions.className='home-actions';menuBrowser.classList.add('hidden');menuHome.classList.remove('hidden');overlay.classList.remove('hidden');menuShell.classList.add('menu-active');
 if(final){const again=document.createElement('button');again.textContent='REMATCH';again.addEventListener('click',()=>startGame(gameMode,activeMap));const browse=document.createElement('button');browse.textContent='NEW MATCH';browse.addEventListener('click',openGameBrowser);overlayActions.append(again,browse)}
 else{const play=document.createElement('button');play.textContent='PLAY ↗';play.addEventListener('click',openGameBrowser);overlayActions.appendChild(play)}
}
let randomArenaRotation=false,debugArenaMode=false;
function syncDebugTools(){const bar=document.getElementById('debugTools');if(bar)bar.hidden=!(debugArenaMode&&mode!=='menu'&&mode!=='finished');document.querySelectorAll('#debugTarget option').forEach(option=>option.disabled=Number(option.value)>=players.length)}
function equipDebugWeapon(){const index=Number(document.getElementById('debugTarget').value),fighter=players[index],weapon=document.getElementById('debugWeapon').value;if(!fighter||!WEAPON_CATALOG[weapon])return;fighter.weapon=weapon;fighter.weaponAmmo=weapon==='Lava Sprayer'?36:weapon==='RPG'?3:weapon==='Sniper'?5:0;fighter.cool.weapon=0;sfx(weapon==='Lightsaber'?'lightsaberIgnite':'pickup');syncLightsaberHum();}
function chooseRandomArena(previousMap=null){const maps=[MAP_ORIGINAL,MAP_LASER,MAP_MADBALL,MAP_SPIKEY,MAP_CRATEPILLARS,MAP_MIDDLEBALL,MAP_GREENERY,MAP_TREADMILL].filter(map=>map!==previousMap);return maps[Math.floor(Math.random()*maps.length)]}
function startClassic(mapId=null){resetClassicMapRotation();startGame('classic',mapId||chooseClassicMapForRound(1))}
renderBrowserCards();updateMenuSelection();
document.getElementById('homePlay').addEventListener('click',openGameBrowser);
document.getElementById('browserBack').addEventListener('click',()=>showMenu('STICK BRAWL','FIGHT. FALL. REPEAT.'));
document.querySelectorAll('.browser-tabs button').forEach(tab=>tab.addEventListener('click',()=>{document.querySelectorAll('.browser-tabs button').forEach(item=>item.classList.toggle('active',item===tab));const target=document.getElementById(tab.dataset.scroll);if(target)target.scrollIntoView({behavior:'smooth',block:'start'})}));
document.getElementById('startMatch').addEventListener('click',()=>{debugArenaMode=selectedMenuArena==='debug';const isRandom=selectedMenuArena==='random'||debugArenaMode,chosen=isRandom?null:selectedMenuArena;if(selectedMenuMode==='classic'){randomArenaRotation=false;startClassic(chosen)}else{randomArenaRotation=isRandom;startGame(selectedMenuMode,chosen||chooseRandomArena())}syncDebugTools()});
document.getElementById('debugWeapon').innerHTML=Object.keys(WEAPON_CATALOG).map(weapon=>'<option value="'+weapon+'">'+weapon+'</option>').join('');
document.getElementById('debugEquip').addEventListener('click',equipDebugWeapon);
document.getElementById('resetBtn').addEventListener('click',()=>{debugArenaMode=false;syncDebugTools();if(paused)setPaused(false);mode='menu';score=[0,0];round=1;showMenu('STICK BRAWL','FIGHT. FALL. REPEAT.')});
pauseResumeBtn.addEventListener('click',()=>setPaused(false));
document.getElementById('pauseRestart').addEventListener('click',()=>{startGame(gameMode,activeMap);syncDebugTools()});
document.getElementById('pauseMainMenu').addEventListener('click',()=>{if(paused)setPaused(false);mode='menu';score=[0,0];round=1;showMenu('STICK BRAWL','FIGHT. FALL. REPEAT.')});
fullscreenBtn.addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await menuShell.requestFullscreen()}catch(e){fullscreenBtn.textContent='FULLSCREEN UNAVAILABLE'}});
document.addEventListener('fullscreenchange',async()=>{const active=document.fullscreenElement===menuShell;fullscreenBtn.textContent=active?'EXIT FULLSCREEN':'FULLSCREEN';fullscreenBtn.setAttribute('aria-pressed',String(active));if(active&&navigator.keyboard&&typeof navigator.keyboard.lock==='function'){try{await navigator.keyboard.lock(['Escape']);if(document.fullscreenElement!==menuShell)navigator.keyboard.unlock()}catch(e){/* Keyboard Lock is optional; Escape still pauses before the browser exits fullscreen. */}}else if(!active&&navigator.keyboard&&typeof navigator.keyboard.unlock==='function'){navigator.keyboard.unlock()}});
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.code==='Escape'){if(!e.repeat){e.preventDefault();if(paused)setPaused(false);else if(mode!=='menu'&&mode!=='finished'&&overlay.classList.contains('hidden'))setPaused(true)}return}if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(!keys.has(k))pressed.add(k);keys.add(k);if(!codes.has(e.code))pressedCodes.add(e.code);codes.add(e.code);if(k==='m'&&!e.repeat)toggleSound()});
addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());codes.delete(e.code)});
function down(...ks){return ks.some(k=>keys.has(k))}function tapped(...ks){return ks.some(k=>pressed.has(k))}function tappedCode(...cs){return cs.some(c=>pressedCodes.has(c))}
function nearestLivingOpponent(f){
 let best=null,bestDistance=Infinity;
 for(const candidate of players){
  if(!candidate.alive||candidate.id===f.id)continue;
  const distance=Math.hypot(candidate.x-f.x,(candidate.y-f.y)*.72);
  if(distance<bestDistance){bestDistance=distance;best=candidate}
 }
 return best;
}
function getCombatTarget(f){
 const opponents=players.filter(candidate=>candidate.alive&&candidate.id!==f.id);
 if(!opponents.length)return null;
 if(!f.ai||mode!=='classic')return nearestLivingOpponent(f);
 const brain=f.aiBrain;
 const revenge=opponents.find(p=>p.id===brain.retaliateId);
 if(brain.retaliateTimer>0&&revenge&&brain.personality!=='conservative')return revenge;
 const locked=opponents.find(p=>p.id===brain.targetId);
 if(locked&&brain.targetSwapTimer>0){brain.targetSwapTimer--;return locked}
 let best=null,bestScore=Infinity;
 for(const candidate of opponents){
  const distance=Math.hypot(candidate.x-f.x,(candidate.y-f.y)*.72);
  const attacking=candidate.attack.punch>0||candidate.attack.kick>0||candidate.attack.katana>0||candidate.attack.lightsaber>0;
  const armed=candidate.weapon?1:0;
  const alreadyTargeted=players.filter(p=>p.ai&&p.id!==f.id&&p.alive&&p.aiBrain?.targetId===candidate.id).length;
  let value=distance;
  if(brain.personality==='aggressive')value=distance*.70+candidate.health*.13-armed*22-(attacking?18:0)+alreadyTargeted*38;
  else if(brain.personality==='conservative')value=distance*.92+armed*20-candidate.health*.035-(attacking?24:0)+alreadyTargeted*165;
  else if(brain.personality==='chaotic')value=distance*.77+candidate.health*.085-armed*24-(attacking?20:0)+alreadyTargeted*18+Math.random()*72;
  else value=distance*.86+candidate.health*.075-armed*10-(attacking?10:0)+alreadyTargeted*92;
  if(value<bestScore){bestScore=value;best=candidate}
 }
 brain.targetId=best?best.id:null;
 brain.targetSwapTimer=brain.personality==='aggressive'?rand(65,100):brain.personality==='conservative'?rand(150,220):brain.personality==='chaotic'?rand(38,78):rand(85,145);
 return best;
}
function getControls(f,other){
 if(f.ai)return aiThink(f,other);
 if((mode==='one'||mode==='classic')&&f.id===0)return{left:down('a','arrowleft'),right:down('d','arrowright'),jump:tapped('w','arrowup'),dash:tappedCode('ShiftLeft','ShiftRight'),block:tapped('s','arrowdown'),fastFall:down('s','arrowdown'),punch:down('f',','),kick:down('g','.'),use:down(' ','/'),useTap:tapped(' ','/')};
 if(f.id===0)return{left:down('a'),right:down('d'),jump:tapped('w'),dash:tappedCode('ShiftLeft'),block:tapped('s'),fastFall:down('s'),punch:down('f'),kick:down('g'),use:down(' '),useTap:tapped(' ')};
 return{left:down('arrowleft'),right:down('arrowright'),jump:tapped('arrowup'),dash:tappedCode('ShiftRight'),block:tapped('arrowdown'),fastFall:down('arrowdown'),punch:down(','),kick:down('.'),use:down('/'),useTap:tapped('/')};
}
// ================================================================
// Tactical single-player opponent.
// It evaluates pickups, weapon matchups, spacing, attacks, defence,
// platform height and movement obstruction. Decisions are persistent
// rather than independent random button presses every frame.
// ================================================================
