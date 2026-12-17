# Version 30 Melee Drive - Acceptance Tests

This is a manual gameplay checklist for the combat and movement overhaul. Run it in a browser build served over HTTP, not by opening `index.html` as a local file.

## Core combat momentum

- [ ] On a flat arena, a grounded punch visibly drives the attacking fighter forward.
- [ ] A clean punch hit carries the attacker through the contact rather than recoiling them backwards.
- [ ] A blocked punch produces a much smaller attacker recoil and does not launch the defender like a clean hit.
- [ ] A parried punch clearly recoils the attacker and interrupts the attack.
- [ ] A grounded kick has a stronger forward commitment than a punch.
- [ ] A clean kick moves the defender farther than a punch and produces a more visible body rotation.
- [ ] Head, torso and leg contacts produce distinguishable reactions without stretching or destabilising the ragdoll.
- [ ] Punch and kick attacks can be held to repeat at their tuned cooldowns, without restarting every rendered frame.

## Movement chains

- [ ] Jumping and punching on the same input sequence produces a forward/upward punch-jump boost.
- [ ] Mid-air punches preserve horizontal travel; repeated aerial jabs have diminishing added acceleration.
- [ ] Air kicks carry forward and add a small downward commitment rather than acting as another jump.
- [ ] Holding S (Player 1) or Down Arrow (Player 2) while airborne fast-falls.
- [ ] Fast-fall produces a distinct compact diving pose and short trail, then returns to the normal pose after release.
- [ ] Jumping while pressing into a wall produces a stronger wall-bounce away from that wall.
- [ ] Existing ground dash and one-air-dash-per-airtime rules still work.
- [ ] Movement inputs remain disabled during knockdown and get-up recovery.

## Combat presentation

- [ ] Punch startup has a short cyan/white fist trail.
- [ ] Kick startup has a longer warm-coloured leg arc.
- [ ] Confirmed punch and kick contacts show a compact flash at the actual contact point.
- [ ] Punch and kick hit-stop remain short enough that repeated exchanges still feel fast.
- [ ] Screen shake is stronger for a kick than a punch, but does not obscure the fighters.
- [ ] Block, parry, lightsaber and katana effects remain distinct.

## AI adaptation

- [ ] Aggressive and chaotic unarmed AI sometimes uses a punch-jump when closing distance.
- [ ] Unarmed AI can use a mid-air jab to maintain pressure while airborne.
- [ ] AI fast-falls when an opponent is significantly below and within close pursuit range.
- [ ] AI attempts wall-bounces when already airborne and moving into a wall, where the map permits it.
- [ ] AI still respects its existing personality, spacing, defensive reaction and arena-hazard planners.
- [ ] AI does not repeatedly spam movement chains or become trapped in wall-jump loops.

## Regression sweep

- [ ] 1 Player, 2 Players local and Classic modes start and finish rounds.
- [ ] All six existing arenas remain playable.
- [ ] All eight existing weapons still fire, swing, collide, drop and pick up correctly.
- [ ] Weapon spawn limit, health regeneration, parry, guarding, knockdown and get-up still work.
- [ ] No JavaScript errors appear in the browser console.
- [ ] FPS remains stable during a four-fighter match with several active effects.

## Measurements to record

For a repeatable comparison, record attack hit rate, average defender displacement after punch/kick, attacker displacement during the first 10 frames after a clean hit, time spent unable to control a fighter, and average FPS. Compare on the same arena, mode, browser and machine before and after tuning. Change one major value group at a time.

## Version 29 forward-momentum tuning

- [ ] Punch and kick startup lunges are clearly stronger than Version 28.
- [ ] Active punches allow forward speeds up to the dedicated punch limit.
- [ ] Active kicks allow forward speeds up to the dedicated kick limit.
- [ ] Ground friction does not immediately erase a melee lunge when the movement key is released.
- [ ] A confirmed clean hit carries the attacker forward for a short window.
- [ ] Momentum settles back to the normal movement speed cap after the carry window ends.
- [ ] Backward movement, weapon recoil and dash speed remain correctly limited.

The checklist is not a claim that these gameplay tests have already been performed. Syntax and structural checks are separate from a real browser playthrough.


## Version 30 significant melee-drive changes

- [ ] A grounded punch visibly carries the pelvis, chest and stepping legs forward, even with no movement key held.
- [ ] A grounded kick produces a clearly stronger forward step and follow-through than a punch.
- [ ] The feet are not held in place by stance planting during the melee-drive window.
- [ ] Ground contact friction does not cancel the lunge across repeated skeleton collision passes.
- [ ] The attacker continues moving forward after a clean hit, then settles back to ordinary movement.
- [ ] Normal standing and running regain their usual planted-foot grip as soon as the melee carry window ends.
- [ ] Air punches and kicks remain controlled and do not become uncontrolled launches.
- [ ] Dash, wall-jump, weapon recoil, knockdown, and recovery retain their existing behaviour.

The Version 30 lunge values are intentionally a substantial step up from Version 29. Verify the subjective feel in a browser before making further balance adjustments.


## Version 31 background music

- [ ] Gravel Groove Engine loads as the only background music track.
- [ ] Background music remains at the existing low volume setting (16%).
- [ ] Music loops during gameplay and remains muted when SOUND is OFF.
- [ ] Punches, kicks, weapons and other sound effects remain independently audible.
- [ ] Music playback starts after the player's first interaction if browser autoplay restrictions apply.


## Version 32 weapon audio

- [ ] Assault rifle uses the Sovetsky Rastov72 sample and restarts on every bullet while automatic fire is held.
- [ ] Rifle playback restarts cleanly without stacking a new full-length audio layer for every round.
- [ ] Pistol uses the MrFriends sample and restarts once per bullet.
- [ ] RPG plays the supplied `1218.MP3` sample once per launch.
- [ ] RPG impact/explosion remains separate from the launch sample.
- [ ] SOUND OFF immediately pauses/mutes weapon samples; SOUND ON restores them.
- [ ] Shotgun, sniper, katana, lightsaber, pickup and other existing sounds remain unchanged.
- [ ] Gravel Groove Engine background music remains at 16% volume and continues to loop.


## Version 33 weapon audio timing

- [ ] Rifle shot begins immediately on every automatic-fire bullet event.
- [ ] Pistol shot begins immediately on every pistol bullet event, without the source clip's leading silence.
- [ ] The automatic-fire samples restart cleanly at the weapon's existing firing cadence.
- [ ] RPG retains the full `1218.MP3` sample for each launch.
