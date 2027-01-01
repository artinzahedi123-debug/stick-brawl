// Core tuning, shared state, constants and arena definitions.
'use strict';

'use strict';

// ================================================================
// TUNING PANEL — the main game-feel values are grouped here.
// ================================================================
const TUNE={
  gravity:.39,                    // gravity applied to every physical joint
  jumpVelocity:11.8,              // stronger first jump
  doubleJumpVelocity:9.2,         // stronger second jump
  dashSpeed:17.5,                 // fast arena-crossing burst
  dashDuration:13,                // longer dash window
  dashBrakeSpeed:8,               // preserve more dash momentum
  dashCooldown:54,                // 0.9 second cooldown
  firstWeaponSpawnMin:1.8,         // first weapon falls soon after a round starts
  firstWeaponSpawnMax:3.0,
  weaponSpawnMin:4.8,              // subsequent weapon drops arrive every few seconds
  weaponSpawnMax:6.8,
  maxMapWeapons:4,                 // total weapon pickups allowed on the map, falling or grounded
  weaponPickupRadius:29,
  weaponPickupCooldown:180,        // 3 seconds at the fixed 60 Hz simulation rate
  rpgSpeed:10.8,
  rpgGravity:.035,
  rpgBlastRadius:148,
  sniperBulletSpeed:48,
  sniperMaxRange:1120,
  sniperFireCooldown:90,
  sniperLaserLength:1020,
  guardDuration:28,                // timed guard window in 60 Hz frames
  parryWindow:8,                   // early frames of a guard can perfectly parry
  guardCooldown:84,                // cooldown between guard attempts
  damping:.94,                    // horizontal velocity retention; lower = heavier damping, higher = more wobble
  verticalDamping:.99,              // keeps jumps buoyant without removing horizontal control
  muscleSpring:.135,               // normal pose spring strength
  constraintIterations:5,          // skeleton distance-constraint passes
  constraintStiffness:.76,         // how strongly bones preserve their length
  legSupportSpring:.085,           // active leg extension supporting pelvis height
  footPlantSpring:.34,              // spring strength for a planted foot
  footSwingSpring:.18,              // spring strength for a swinging foot
  groundFriction:.10,              // planted feet retain very little sideways drift
  groundedControl:.62,             // responsive acceleration while retaining body momentum
  airControl:.30,                  // enough midair steering without cancelling launch momentum
  jumpBufferFrames:10,              // queue a jump for a short, forgiving window
  coyoteFrames:6,                  // brief ledge forgiveness after leaving a platform
  dashBufferFrames:6,             // queue a dash through cooldown or airtime
  coastRetention:.75,             // preserves a speed-scaled grounded release slide
  reverseBrakeBase:.60,           // extra braking impulse when the move key is reversed on the ground
  reverseBrakePerSpeed:.45,       // extra braking per px/frame of speed, so fast reversals still turn quickly
  reverseBrakeAirBase:.18,        // same, in the air
  reverseBrakeAirPerSpeed:.08,
  stumbleLeanGain:52,             // hit knockback -> upper-body lean (px)
  stumbleLeanMax:36,              // largest upper-body lean (px)
  stumbleLeanDecay:.945,          // per-frame decay of the lean after a hit
  stumbleStepPx:12,               // how far the lead foot steps toward the push
  // Fast combat movement: attacks drive the body, not only the striking limb.
  punchCooldown:23,
  kickCooldown:34,
  // Committed melee drive is intentionally strong enough to move the whole fighter.
  punchGroundLunge:8.2,
  kickGroundLunge:10.5,
  punchAirLunge:5.8,
  kickAirLunge:5.0,
  punchJumpLift:.82,
  punchFollowThrough:4.0,
  kickFollowThrough:5.5,
  punchMomentumSpeedLimit:36,
  kickMomentumSpeedLimit:40,
  meleeMomentumCarrySpeedLimit:36,
  meleeMomentumCarryFrames:26,
  meleeGroundMomentumRetention:.985,
  meleeAirMomentumRetention:.99,
  punchBodyPush:1.22,
  kickBodyPush:1.94,
  punchImpactSpin:.36,
  kickImpactSpin:.58,
  fastFallAcceleration:.62,
  fastFallBoostCeiling:56,
  knockback:2.15,                  // standard melee impulse scale
  heavyKnockback:3.0,              // kick/katana impulse scale
  hitStopFrames:3,                 // default hit-stop; strong hits may use 4
  killSlowMotion:.42,
  fighterContactRestitution:.07,
  fighterContactFriction:.16,
  contactSlop:.55,
  maxContactCorrection:5.5,
  contactSolverPasses:2,
  knockdownImpactThreshold:4.2,
  impactMeterDecay:.010,
  knockdownFrames:24,
  getUpFrames:18
};

// Weapon rarity and spawn weights live in one catalogue. When adding a weapon,
// register its rarity and integer drop weight here after reviewing damage, range,
// crowd control and any unique mechanics. All weights below total 100.
const WEAPON_RARITY_TIERS=Object.freeze({
 Common:{label:'COMMON',color:'#aab1bb',glow:2},
 Uncommon:{label:'UNCOMMON',color:'#70d894',glow:6},
 Rare:{label:'RARE',color:'#63d8ef',glow:9},
 Epic:{label:'EPIC',color:'#c18bff',glow:13},
 Exotic:{label:'EXOTIC',color:'#ffd45a',glow:19}
});
const WEAPON_CATALOG=Object.freeze({
 'Pistol':{rarity:'Common',weight:27},
 'Assault Rifle':{rarity:'Uncommon',weight:15},
 'Katana':{rarity:'Uncommon',weight:13},
 'Sawed-Off Shotgun':{rarity:'Rare',weight:10},
 'Lava Sprayer':{rarity:'Rare',weight:5},
 'Snake Launcher':{rarity:'Rare',weight:11},
 'RPG':{rarity:'Epic',weight:9},
 'Sniper':{rarity:'Epic',weight:8},
 'Lightsaber':{rarity:'Exotic',weight:2}
});
function weaponRarityInfo(weapon){
 const definition=WEAPON_CATALOG[weapon];
 const tier=WEAPON_RARITY_TIERS[definition?.rarity||'Common'];
 return{rarity:definition?.rarity||'Common',weight:definition?.weight||0,...tier};
}

const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const overlay=document.getElementById('overlay'),overlayTitle=document.getElementById('overlayTitle'),overlayText=document.getElementById('overlayText'),overlayActions=document.getElementById('overlayActions');
const menuHome=document.getElementById('menuHome'),menuBrowser=document.getElementById('menuBrowser'),menuShell=document.querySelector('.shell');menuShell.classList.add('menu-active');
let selectedMenuMode='one',selectedMenuArena='random';
const soundBtn=document.getElementById('soundBtn');
const fullscreenBtn=document.getElementById('fullscreenBtn');
const pauseMenu=document.getElementById('pauseMenu');
const pauseResumeBtn=document.getElementById('pauseResume');
const W=1000,H=650,WORLD=2300,VIEW_WORLD=1900,MAP_LAYOUT_SCALE=WORLD/1900,STEP=1/60,MAX_HEALTH=220,LIGHTSABER_BLADE_LENGTH=84;
const REGEN_DELAY_SECONDS=5,REGEN_RATE=4,REGEN_BUDGET=35,REGEN_HEALTH_GAP=20;
const DAMAGE=Object.freeze({
 punch:15,kick:18,katana:28,lightsaber:34,
 pistolBullet:19,assaultRifleBullet:6,sawedOffPellet:10,lavaDroplet:7,snakeBite:9,
 rpgDirectHealthFraction:.60,rpgExplosionCenterHealthFraction:.45,rpgExplosionEdgeHealthFraction:.15,
 sniperBodyHealthFraction:.45,sniperHeadHealthFraction:.80,
 guardPassThrough:.24,guardBreakPassThrough:.40,parryBonus:.25,
 parryStunFrames:35,parryBonusFrames:60,lightsaberStunFrames:90,lightsaberStunLockoutFrames:600,
 lightsaberBurnTickDamage:1,poisonDamage:5,laserMaxHealthFractionPerSecond:.5
});
const keys=new Set(),pressed=new Set(),codes=new Set(),pressedCodes=new Set();
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;

// Enclosed laser arena. World dimensions stay unchanged.
const MAP_ORIGINAL='original',MAP_LASER='laser',MAP_MADBALL='madball',MAP_SPIKEY='spikey',MAP_CRATEPILLARS='cratepillars',MAP_MIDDLEBALL='middleball',MAP_GREENERY='greenery',MAP_TREADMILL='treadmill';
const CRATE_PILLAR_CENTERS=[280,860,1440,2020];
let cratePillars=[];
let treadmillDrops=[],treadmillDropRects=[],treadmillDropTimer=1.2,treadmillBeltOffset=0;
const TREADMILL_PIT_WIDTH=300,TREADMILL_PUSH=3.8;
const MIDDLEBALL_FLOOR=388,MIDDLEBALL_GROUND_START=165,MIDDLEBALL_GROUND_END=WORLD-165;
const MIDDLEBALL_RADIUS=46,MIDDLEBALL_SPIKES=15,MIDDLEBALL_OUTER=MIDDLEBALL_RADIUS+MIDDLEBALL_SPIKES;
const MIDDLEBALL_ANCHOR_X=WORLD/2,MIDDLEBALL_ANCHOR_Y=28,MIDDLEBALL_LINKS=8,MIDDLEBALL_LINK_LENGTH=26;
const MIDDLEBALL_CHAIN_LENGTH=MIDDLEBALL_LINKS*MIDDLEBALL_LINK_LENGTH;
const MIDDLEBALL_PENDULUM_LENGTH=MIDDLEBALL_CHAIN_LENGTH+MIDDLEBALL_RADIUS;
let middleBall={activated:false,angle:0,previousAngle:0,angularVelocity:0,rotation:0,contactKickThisFrame:0};
const MADBALL_FLOOR=385,MADBALL_DIP_DEPTH=175,MADBALL_DIP_HALF=34,MADBALL_DIP_RAMP=24;
// Duel modes have one central shelter; Classic keeps three for the four-way match.
let MADBALL_DIPS=[575,1150,1725];
const MADBALL_RADIUS=175,MADBALL_SPIKES=30,MADBALL_OUTER=MADBALL_RADIUS+MADBALL_SPIKES,MADBALL_SPEED=170,MADBALL_START_TIME=10;
let madBallHazard={elapsed:0,active:false,passed:false,x:WORLD+MADBALL_OUTER+12,y:MADBALL_FLOOR-MADBALL_RADIUS,rotation:0};
const ARENA_CEILING=72,ARENA_FLOOR=512,ARENA_WALL=26;
const TREADMILL_FLOOR=ARENA_FLOOR;
const ORIGINAL_PLATFORMS=[
 {x:130,y:385,w:175,h:16},{x:390,y:320,w:175,h:16},
 {x:660,y:370,w:160,h:16},{x:855,y:285,w:190,h:16},
 {x:1090,y:350,w:180,h:16},{x:1360,y:300,w:185,h:16},
 {x:1610,y:375,w:160,h:16}
].map(p=>({...p,x:p.x*MAP_LAYOUT_SCALE,w:p.w*MAP_LAYOUT_SCALE}));
const ORIGINAL_BOXES=[
 {x:315,y:455,w:48,h:42},{x:555,y:410,w:58,h:46},
 {x:820,y:420,w:54,h:48},{x:1080,y:455,w:70,h:52},
 {x:1400,y:388,w:58,h:50},{x:1680,y:390,w:62,h:48}
].map(b=>({...b,x:b.x*MAP_LAYOUT_SCALE,w:b.w*MAP_LAYOUT_SCALE}));
const LASER_PLATFORMS=[
 {x:230,y:390,w:190,h:16},
 {x:470,y:322,w:170,h:16},
 {x:690,y:270,w:160,h:16},
 {x:865,y:220,w:170,h:16},
 {x:1060,y:270,w:160,h:16},
 {x:1270,y:322,w:170,h:16},
 {x:1490,y:390,w:190,h:16}
].map(p=>({...p,x:p.x*MAP_LAYOUT_SCALE,w:p.w*MAP_LAYOUT_SCALE}));
const GREENERY_PLATFORMS=[
 {x:0,y:300,w:245,h:18},{x:320,y:280,w:190,h:18},
 {x:620,y:255,w:180,h:18},{x:900,y:255,w:180,h:18},
 {x:1390,y:280,w:190,h:18},{x:1655,y:300,w:245,h:18},
 {x:430,y:420,w:1020,h:20}
].map(p=>({...p,x:p.x*MAP_LAYOUT_SCALE,w:p.w*MAP_LAYOUT_SCALE}));
const LASER_BOXES=[
 {x:760,y:442,w:66,h:70},
 {x:1080,y:442,w:74,h:70}
].map(b=>({...b,x:b.x*MAP_LAYOUT_SCALE,w:b.w*MAP_LAYOUT_SCALE}));
let previousRoundWinnerId=-1;
let activeMap=MAP_LASER,pendingGameMode='two';
let platforms=LASER_PLATFORMS.map(p=>({...p})),boxes=[];
let arenaCrate={x:WORLD/2-58,y:ARENA_FLOOR-108,w:116,h:108,vx:0,vy:0};
const arenaLaser={x:WORLD/2,y:332,angle:Math.PI/2,speed:1.02,damagePerSecond:MAX_HEALTH*DAMAGE.laserMaxHealthFractionPerSecond};
let spikeyPlatforms=[];
let spikeyArena={activePair:0,activeIndex:0,phase:'interval',timer:0,dropDuration:.52,holdDuration:5,riseDuration:1.55,intervalDuration:rand(1.4,5.2)};

