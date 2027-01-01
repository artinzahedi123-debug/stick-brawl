// Ordered world simulation update and round progression.
'use strict';

function update(dt){
 syncLightsaberHum();
 if(mode==='menu'||mode==='finished')return;
 advanceMadBall(dt);updateTreadmillArena(dt);updateSpikeyArena(dt);updateMiddleBall(dt);updateCratePillars(dt);
 updateOriginalBoxes();updateArenaCrate();carryFightersWithMovingSupports();resolveSpikeyCrushes();
 for(const f of players)updateFighter(f,getCombatTarget(f));applyCratePillarBodyHits();updateLightsaberBurns();updateSaberTrails();collideFighters();resolveSpikeyCrushes();resolveMadBallHits();updateArenaLaser(dt);updateBullets();updateLavaSprayerBurns();resolveMiddleBallHits();updateRockets();updateSnakes();updatePoisonEffects();updatePickups();updateCasings();updateParticles();updateCombatRegeneration(dt);
 // Count every weapon pickup on the map, whether it is falling or settled.
 // Pause the spawn clock while the map is full; resume when one is collected.
 if(weaponMapCount()<TUNE.maxMapWeapons){crateTimer-=dt;if(crateTimer<=0)spawnWeaponDrop();}
 for(const f of players)if(f.alive&&f.grounded&&Math.abs(nodeVelocity(root(f)).x)>.9&&Math.random()<.12)spawnBurst(f.x+rand(-7,7),groundY(f.x)-2,'#91a9c5',1);
 const alive=players.filter(p=>p.alive);
 if(!roundEnding&&alive.length===1){
  const winner=alive[0];roundEnding=true;previousRoundWinnerId=winner.id;score[winner.id]++;
  announceVictory();
  sfx('win');roundTimer=1.8;
 }else if(!roundEnding&&alive.length===0){previousRoundWinnerId=-1;roundEnding=true;showBigAnnouncement('DOUBLE KO!','death',1.5);roundTimer=1.5;}
 if(roundEnding){
  roundTimer-=dt;
  if(roundTimer<=0){
   const targetScore=mode==='classic'?11:5;
   matchWinner=score.findIndex(value=>value>=targetScore);
   if(matchWinner>=0){
    if(mode==='classic'){
     const champion=players[matchWinner];
     mode='menu';
     showMenu('CLASSIC CHAMPION',(champion?champion.displayName:'A fighter')+' wins the four-way free-for-all with 11 points. Choose your next mode.');
    }else{
     mode='finished';showMenu((matchWinner===0?'RED':'BLUE')+' TEAM WINS','Final score  '+score[0]+'  –  '+score[1]+'. The arena has seen enough.',true);
    }
   }else{
    round++;
    // Pick the next Classic arena from the maps not in their two-round cooldown.
    // This replaces the old 50% same-map roll with an even choice among eligible maps.
    if(mode==='classic')setArenaMap(chooseClassicMapForRound(round));
    else if(randomArenaRotation)setArenaMap(chooseRandomArena(activeMap));
    resetRound();
   }
  }
 }
 if(calloutTimer>0){calloutTimer-=dt;calloutAge+=dt}
 updateCamera(dt);
}
