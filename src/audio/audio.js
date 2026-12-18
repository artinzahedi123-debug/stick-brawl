// Music, synthesized sound effects and audio controls.
'use strict';

// ================================================================
// Web Audio: synthesized hits, weapons, ambience and round stings.
// ================================================================
let audioCtx=null,masterGain=null,soundOn=true,bgMusic=null,saberHumOsc=null,saberHumGain=null,saberHumEnabled=false;
const BG_MUSIC_URL='https://wsos.app/media/music/gravel-groove-engine.m4a';
// Gravel Groove Engine by WSOS, dedicated to the public domain under CC0 1.0.

const WEAPON_AUDIO_CONFIG={
 rifle:{url:'./assets/audio/sovetsky-rastov72-assault-rifle.mp3',volume:1},
 pistol:{url:'./assets/audio/mrfriends-pistol.mp3',volume:.82},
 rpg:{url:'./assets/audio/1218-rpg-launch.mp3',volume:.9}
};
const weaponAudioPlayers={};
const weaponAudioBuffers={};
const weaponAudioLoads={};
const weaponAudioStartTimes={};
const weaponAudioSources={};
const weaponAudioGains={};
function findWeaponAudioStart(buffer){
 const sampleRate=buffer.sampleRate,windowSize=Math.max(1,Math.floor(sampleRate*.005)),threshold=.001;
 for(let start=0;start<buffer.length;start+=windowSize){
  const end=Math.min(buffer.length,start+windowSize);let sum=0,count=0;
  for(let channel=0;channel<buffer.numberOfChannels;channel++){
   const samples=buffer.getChannelData(channel);
   for(let i=start;i<end;i++){sum+=samples[i]*samples[i];count++}
  }
  if(count&&Math.sqrt(sum/count)>=threshold)return Math.max(0,start/sampleRate-.01);
 }
 return 0;
}
function preloadWeaponAudio(){
 if(typeof Audio==='undefined')return;
 for(const [name,config] of Object.entries(WEAPON_AUDIO_CONFIG)){
  if(!weaponAudioPlayers[name])weaponAudioPlayers[name]=[];
  if(weaponAudioPlayers[name].length===0){
   try{const player=new Audio(config.url);player.preload='auto';player.volume=soundOn?config.volume:0;player.load();player._weaponAudioBusy=false;weaponAudioPlayers[name].push(player)}catch(e){}
  }
  if(!audioCtx||weaponAudioBuffers[name]||weaponAudioLoads[name])continue;
  const context=audioCtx;
  weaponAudioLoads[name]=fetch(config.url).then(response=>{
   if(!response.ok)throw new Error('Weapon audio could not be loaded');
   return response.arrayBuffer();
  }).then(data=>context.decodeAudioData(data)).then(buffer=>{
   if(audioCtx!==context)return;
   weaponAudioStartTimes[name]=findWeaponAudioStart(buffer);
   weaponAudioBuffers[name]=buffer;
  }).catch(()=>{}).finally(()=>{delete weaponAudioLoads[name]});
 }
}
function playWeaponBuffer(name,config){
 const context=audioCtx,buffer=weaponAudioBuffers[name];
 if(!context||!buffer)return false;
 try{
  if(context.state==='suspended'){const resumed=context.resume();if(resumed&&typeof resumed.catch==='function')resumed.catch(()=>{})}
  let gain=weaponAudioGains[name];
  if(!gain){gain=context.createGain();gain.connect(context.destination);weaponAudioGains[name]=gain}
  gain.gain.setValueAtTime(soundOn?config.volume:0,context.currentTime);
  const source=context.createBufferSource();source.buffer=buffer;source.connect(gain);
  const sources=weaponAudioSources[name]||(weaponAudioSources[name]=new Set());sources.add(source);
  source.onended=()=>{sources.delete(source);try{source.disconnect()}catch(e){}};
  source.start(0,weaponAudioStartTimes[name]||0);
  return true;
 }catch(e){return false}
}
function playWeaponAudio(name){
 if(!soundOn)return;
 const config=WEAPON_AUDIO_CONFIG[name];if(!config)return;
 try{
  preloadWeaponAudio();
  if(playWeaponBuffer(name,config))return;
  const voices=weaponAudioPlayers[name]||[];
  let player=voices.find(voice=>!voice._weaponAudioBusy||voice.ended);
  if(!player){
   player=new Audio(config.url);player.preload='auto';player.volume=config.volume;player._weaponAudioBusy=false;player.load();
   voices.push(player);weaponAudioPlayers[name]=voices;
  }
  player.pause();
  try{player.currentTime=weaponAudioStartTimes[name]||0}catch(e){}
  player.volume=config.volume;player._weaponAudioBusy=true;
  player.onended=()=>{player._weaponAudioBusy=false};
  const attempt=player.play();if(attempt&&typeof attempt.catch==='function')attempt.catch(()=>{player._weaponAudioBusy=false});
 }catch(e){}
}
function syncWeaponAudio(){
 for(const [name,config] of Object.entries(WEAPON_AUDIO_CONFIG)){
  const gain=weaponAudioGains[name];
  if(gain&&audioCtx)gain.gain.setValueAtTime(soundOn?config.volume:0,audioCtx.currentTime);
  const sources=weaponAudioSources[name];
  if(!soundOn&&sources){for(const source of sources){try{source.stop()}catch(e){}try{source.disconnect()}catch(e){}}sources.clear()}
  const voices=weaponAudioPlayers[name]||[];
  for(const player of voices){
   player.volume=soundOn?config.volume:0;
   if(!soundOn){player._weaponAudioBusy=false;player.pause();try{player.currentTime=0}catch(e){}}
  }
 }
}
function syncBackgroundMusic(){
 try{
  if(!bgMusic){bgMusic=new Audio(BG_MUSIC_URL);bgMusic.loop=true;bgMusic.preload='auto';}
  bgMusic.volume=soundOn?.16:0;
  if(soundOn&&bgMusic.paused){const attempt=bgMusic.play();if(attempt&&typeof attempt.catch==='function')attempt.catch(()=>{});}
 }catch(e){/* Music is optional if the browser or remote host cannot play it. */}
}
function initAudio(){
 syncBackgroundMusic();
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!audioCtx){
   audioCtx=new AC();masterGain=audioCtx.createGain();masterGain.gain.value=soundOn ? .43 : 0;masterGain.connect(audioCtx.destination);
   const droneA=audioCtx.createOscillator(),droneB=audioCtx.createOscillator(),a=audioCtx.createGain(),b=audioCtx.createGain();
   droneA.type='sine';droneA.frequency.value= fiftyFour();droneB.type='triangle';droneB.frequency.value=81;
   a.gain.value=.022;b.gain.value=.007;droneA.connect(a);droneB.connect(b);a.connect(masterGain);b.connect(masterGain);droneA.start();droneB.start();
   const lfo=audioCtx.createOscillator(),lg=audioCtx.createGain();lfo.frequency.value=.13;lg.gain.value=.006;lfo.connect(lg);lg.connect(a.gain);lfo.start();
  }
  if(audioCtx.state==='suspended')audioCtx.resume();
  masterGain.gain.setTargetAtTime(soundOn ? .43 : 0,audioCtx.currentTime,.04);
 }catch(e){/* Audio is optional; the game remains playable if browser audio is unavailable. */}
 preloadWeaponAudio();
}
function syncLightsaberHum(){
 const active=soundOn&&!paused&&mode!=='menu'&&mode!=='finished'&&players.some(f=>f.alive&&f.weapon==='Lightsaber');
 if(!active){if(saberHumGain&&saberHumEnabled&&audioCtx)saberHumGain.gain.setTargetAtTime(.0001,audioCtx.currentTime,.09);saberHumEnabled=false;return}
 if(!audioCtx||!masterGain)initAudio();if(!audioCtx||!masterGain)return;
 if(!saberHumOsc){const osc=audioCtx.createOscillator(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain();osc.type='sawtooth';osc.frequency.value=58;filter.type='lowpass';filter.frequency.value=390;gain.gain.value=.0001;osc.connect(filter);filter.connect(gain);gain.connect(masterGain);osc.start();saberHumOsc=osc;saberHumGain=gain}
 if(!saberHumEnabled){saberHumGain.gain.setTargetAtTime(.018,audioCtx.currentTime,.12);saberHumEnabled=true}
}
function fiftyFour(){return 54}
function tone(freq,duration,wave='sine',volume=.1,endFreq=freq){
 if(!soundOn)return;initAudio();if(!audioCtx||!masterGain)return;
 try{const now=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=wave;o.frequency.setValueAtTime(freq,now);o.frequency.exponentialRampToValueAtTime(Math.max(24,endFreq),now+duration);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(volume,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+duration);o.connect(g);g.connect(masterGain);o.start(now);o.stop(now+duration+.02)}catch(e){}
}
function noise(duration=.07,volume=.07,filter=1300){
 if(!soundOn)return;initAudio();if(!audioCtx||!masterGain)return;
 try{const len=Math.max(1,Math.floor(audioCtx.sampleRate*duration)),buffer=audioCtx.createBuffer(1,len,audioCtx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*(1-i/len);const src=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();src.buffer=buffer;f.type='lowpass';f.frequency.value=filter;g.gain.setValueAtTime(volume,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+duration);src.connect(f);f.connect(g);g.connect(masterGain);src.start();src.stop(audioCtx.currentTime+duration)}catch(e){}
}
function sfx(name){
 switch(name){
  case'jump':tone(175,.14,'triangle',.085,340);break;
  case'doublejump':tone(270,.11,'sine',.11,680);noise(.075,.035,1900);break;
  case'dash':tone(210,.13,'sawtooth',.055,95);noise(.16,.055,1250);break;
  case'land':tone(104,.12,'sine',.13,48);noise(.055,.055,520);break;
  case'punch':tone(155,.08,'square',.08,76);noise(.055,.07,850);break;
  case'kick':tone(430,.16,'sawtooth',.052,85);noise(.11,.045,1850);tone(96,.14,'triangle',.075,42);break;
  case'hit':tone(82,.17,'triangle',.16,36);noise(.12,.10,950);break;
  case'block':tone(335,.10,'triangle',.11,175);noise(.055,.055,2100);break;
  case'parry':tone(760,.12,'sine',.12,1180);tone(1120,.10,'triangle',.07,1480);break;
  case'guard':tone(260,.08,'triangle',.055,420);break;
  case'snake':tone(145,.16,'sawtooth',.08,310);noise(.08,.04,850);break;
  case'snakeHit':tone(190,.07,'triangle',.035,120);break;
  case'shot':tone(420,.07,'square',.075,125);noise(.065,.075,2500);break;
  case'rifleShot':playWeaponAudio('rifle');break;
  case'pistolShot':playWeaponAudio('pistol');break;
  case'sniper':noise(.22,.19,2300);tone(118,.19,'sawtooth',.11,38);tone(680,.055,'triangle',.045,260);break;
  case'sniperHit':tone(78,.20,'triangle',.15,30);noise(.10,.09,1200);break;
  case'rpgLaunch':playWeaponAudio('rpg');break;
  case'rpgBoom':tone(92,.34,'sawtooth',.18,28);noise(.30,.18,560);tone(330,.16,'triangle',.065,74);break;
  case'katana':tone(720,.13,'sawtooth',.055,260);noise(.09,.045,3200);break;
  case'lightsaberSwing':tone(410,.14,'sawtooth',.045,145);noise(.12,.025,2300);break;
  case'lightsaberHit':tone(165,.16,'sawtooth',.12,58);tone(760,.075,'sine',.055,390);noise(.11,.075,3200);break;
  case'lightsaberIgnite':tone(115,.18,'sawtooth',.08,560);tone(690,.24,'sine',.045,245);break;
  case'lightsaberOff':tone(520,.16,'sine',.045,95);break;
  case'lightsaberBurn':tone(330,.08,'triangle',.025,165);break;
  case'pickup':tone(520,.10,'sine',.08,820);tone(760,.14,'sine',.055,1080);break;
  case'crate':tone(185,.18,'triangle',.075,82);break;
  case'win':tone(440,.16,'triangle',.11,660);setTimeout(()=>tone(660,.23,'triangle',.095,880),120);break;
 }
}
function toggleSound(){soundOn=!soundOn;syncWeaponAudio();soundBtn.textContent='SOUND: '+(soundOn?'ON':'OFF')+' (M)';soundBtn.setAttribute('aria-pressed',String(soundOn));initAudio();if(paused&&bgMusic)bgMusic.pause()}
soundBtn.addEventListener('click',toggleSound);
