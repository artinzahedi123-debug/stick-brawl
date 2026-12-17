// Animation-frame driver, fixed timestep, hit-stop and screen shake.
'use strict';

function sampleFrameRate(now){
 if(frameRateWindowStart===null)frameRateWindowStart=now;
 frameRateFrames++;
 const elapsedMs=now-frameRateWindowStart;
 if(elapsedMs>=500){
  frameRateValue=Math.round(frameRateFrames*1000/elapsedMs);
  frameRateFrames=0;frameRateWindowStart=now;
 }
}

// Fixed 60 Hz simulation keeps constraints and springs stable across screens.
function frame(now){sampleFrameRate(now);const elapsed=lastTime?Math.min(.05,(now-lastTime)/1000):STEP;lastTime=now;
 if(!paused){
  if(hitStop>0){hitStop=Math.max(0,hitStop-elapsed);accumulator=0}else{
   let timeScale=1;if(slowTimer>0){timeScale=TUNE.killSlowMotion;slowTimer=Math.max(0,slowTimer-elapsed)}
   accumulator+=elapsed*timeScale;let steps=0;while(accumulator>=STEP&&steps<4){update(STEP);accumulator-=STEP;steps++;if(hitStop>0)break}
  }
 }else{accumulator=0;hitStop=0}
 // Decay shake on wall-clock frame time, not simulation time, so hit-stop cannot pin the camera.
 if(screenShake>.001){screenShake=Math.max(0,screenShake-elapsed*30);screenShakePhase+=elapsed*(48+screenShake*2.5)}
 else{screenShake=0;screenShakePhase=0}
 draw();pressed.clear();pressedCodes.clear();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
