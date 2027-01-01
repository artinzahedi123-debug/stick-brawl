# Stick Brawl — Game Design and Project Brief

This document records the established direction and accumulated design decisions for Stick Brawl. It is intended to help future work continue consistently without asking the owner to repeat the project's history.

**Source of truth:** current source code determines what is implemented today. This document records design intent and owner requirements. Some ideas below are requests or established targets, not a guarantee that every detail is currently implemented. Check the code and relevant tests before claiming a feature is complete.

## 1. Game identity

**Name:** Stick Brawl  
**Format:** single-screen/browser-based 2D arena fighting game with a physics-driven stick-figure ragdoll system.  
**Technology:** HTML5 Canvas, CSS and plain JavaScript. GitHub Pages hosts the static game. No game engine or build step is required.

### Main inspiration

The game's design inspiration is **Stick Fight: The Game**: simple stick-figure readability, fast chaotic fights, weapon pickups, physics-driven movement and arena hazards.

Stick Brawl should remain its own game. Use the inspiration as a guide to the feel and clarity of play, not as a reason to copy another game's code, art, branding, sounds, maps or proprietary assets.

### Core fantasy

A fighter should feel like a little physical body trying to stay upright while throwing themselves into chaotic combat. The player should be able to recover from awkward situations, chain movement and attacks, exploit weapons and arena geometry, and win through timing, positioning and momentum.

## 2. Visual direction

- Clean, simple stick figures with a readable head, torso and smooth limbs.
- The intended silhouette should not have a prominent visible neck. Keep the head and torso visually clear and connected in a simple stick-fighter style.
- The physics skeleton may retain a neck joint/node for stability and hit detection. Do not delete physics joints merely to match a simplified visual silhouette.
- Preserve distinct fighter colours and clear hit/hazard colours.
- Use readable trails, sparks, muzzle flashes, impact flashes, particles and screen shake to make actions understandable.
- Keep the arena and HUD legible during four-fighter combat. Effects should not cover the action.
- Do not replace the active ragdoll with fixed character animations or pre-rendered sprite poses.

## 3. Active ragdoll and physical character system

This is one of the project's defining features and must be preserved.

### Structure and simulation

- Each fighter is represented by connected physics points/joints for the head, neck, chest, pelvis, shoulders, elbows, hands, hips, knees and feet.
- Distance constraints keep bones and the skeleton connected.
- Spring/muscle forces pull the body toward pose targets while allowing the body to react dynamically.
- The system uses physical position/velocity state and collision solving rather than a fixed animation playing over a rigid body.
- Feet have ground contact/planting behaviour and support the body during movement.
- Body orientation, lean, limb position and recovery should react to speed, collisions and combat.

### Required feel

- Fighters should look alive and slightly imperfect, but controllable.
- Hits and weapon recoil should move the whole body, not only the hand holding a weapon.
- Collisions should not make limbs stretch uncontrollably or cause the skeleton to destabilise.
- Ground contact should support running and standing without pinning a fighter in place during an attack lunge.
- Knockdown and get-up should remain physical transitions, not a hard switch to a static animation.
- Do not remove, bypass or replace spring-driven joints and constraints during a visual cleanup.

## 4. Movement system

Movement is a combination of player input and active-ragdoll response.

### Core movement

- Ground movement and running with a bent-knee gait and foot planting.
- Jumping and a mid-air double jump.
- Ground dash and one air dash per airtime, with cooldown.
- Wall-jump/wall-bounce when pressing jump while contacting a wall.
- Airborne fast-fall when holding the down input.
- Physical momentum and friction/damping so the fighter retains some travel without becoming uncontrollable.

### Attack-driven movement

- Punches and kicks commit the fighter's body forward.
- Ground kicks have a stronger body-drive than punches.
- Air punches preserve travel and can add a controlled forward/upward boost, especially when chained immediately after a jump.
- Repeated aerial jabs should have diminishing added acceleration so the player cannot build unlimited speed.
- Air kicks have their own forward/downward commitment rather than acting like another jump.
- A short follow-through/momentum-carry window preserves the feeling of a committed hit.
- A clean hit should carry the attacker through contact. A block should reduce the defender's reaction; a parry should interrupt/reverse the attacker.

### Guard, parry and recovery

- Guard is a timed defensive action with a cooldown.
- The early portion of a guard can act as a perfect-parry window.
- Impact and damage can build toward a knockdown.
- Knockdown removes normal movement control during the stun/recovery period.
- Fighters should visibly recover and get back up rather than remain stuck.

## 5. Game modes

The current game has three intended modes:

| Mode | Match format | Description |
|---|---|---|
| 1 Player | 1 human vs 1 AI | Adaptive computer opponent. |
| 2 Players | 2 local humans | Same-keyboard local versus. |
| Classic | 1 human vs 3 AI | Four-way free-for-all; current menu says first to 11. |

- There is no agreed request for online/network multiplayer. The owner explicitly chose not to pursue online multiplayer because of its added complexity. Do not add it without a direct request.
- Classic AI opponents should compete with each other and the player, not behave like one shared team.
- AI personalities and tactical decisions should remain varied enough that all opponents do not simply stand in the middle.

## 6. Controls

Current control mapping from the game code:

### 1 Player and Classic (human player)

- Move: A / D or Left / Right Arrow.
- Jump: W or Up Arrow.
- Dash: Left Shift or Right Shift.
- Guard: S or Down Arrow.
- Fast-fall: hold S or Down Arrow while airborne.
- Punch: F or comma.
- Kick: G or period.
- Use/fire weapon: Space or slash.
- Pause: Escape.
- Toggle sound: M.

### 2 Players (same keyboard)

**Player 1**
- Move: A / D.
- Jump: W.
- Dash: Left Shift.
- Guard / fast-fall: S.
- Punch: F.
- Kick: G.
- Use weapon: Space.

**Player 2**
- Move: Left / Right Arrow.
- Jump: Up Arrow.
- Dash: Right Shift.
- Guard / fast-fall: Down Arrow.
- Punch: comma.
- Kick: period.
- Use weapon: slash.

Controls are documented from the current input mapping. If controls are changed by an owner-authorized update, update this section too.

## 7. Weapons

The current code catalogue contains eight weapons:

| Weapon | Current role / established behaviour |
|---|---|
| Pistol | Conventional projectile firearm; uses the supplied MrFriends shot recording. |
| Assault Rifle | Automatic projectile firearm; uses the supplied Sovetsky Rastov72 recording on each bullet event. |
| RPG | Rocket launcher with projectile and area explosion; uses the supplied 1218 recording once per rocket launch. |
| Sawed-Off Shotgun | Close-range spread weapon. Fires five pellets in a short fan and has intentionally very strong recoil. |
| Snake Launcher | Fires a group of controllable/curving snake projectiles that can latch on and apply damage/poison effects. |
| Sniper | Long-range, high-impact precision shot with distinct aiming, recoil and hit effects. |
| Katana | Melee weapon with committed swing, slash arc and hit effects. |
| Lightsaber | Exotic melee weapon with its own swing effects and looping hum while active. |

### Weapon balance principles

- Weapons have rarity tiers and drop weights. The current catalogue is in `src/core/config.js`; treat code as the live balance source.
- Preserve each weapon's identity. Do not flatten recoil, damage, spread, range or fire cadence into one generic weapon behaviour.
- The RPG and sniper should feel powerful and consequential, with substantial recoil and clear effects.
- The sawed-off's recoil is intentionally aggressive; do not quietly tone it down.
- The snake launcher is a distinctive crowd/control weapon, not just another bullet gun.
- Melee weapons should remain visually and mechanically distinct from each other and from unarmed punches/kicks.

### Weapon pickups

- Current tuning caps total map weapon pickups at **four**.
- Picking up a weapon has a **three-second cooldown** before another pickup can be collected.
- Weapon spawning is paced over the round rather than dumping every weapon onto the map at once.
- Preserve weapon drop rarity/weight logic unless the owner requests a rebalance.


### Current damage table

All direct values below are the live balance settings in `src/core/config.js`. Health is 220 normally and 280 in Classic.

| Damage case | Value |
|---|---:|
| Punch | 15 |
| Kick | 18 |
| Katana | 28 |
| Lightsaber direct | 34 |
| Pistol bullet | 19 |
| Assault Rifle bullet | 6 |
| Sawed-Off pellet | 10 (5 pellets) |
| Lava Sprayer droplet | 7 (7-frame fire cooldown, 36 ammo) |
| Lava burn | 5.5 damage/second for 3 seconds |
| Snake bite | 9 |
| RPG direct | 60% of target max health |
| RPG explosion | 45% at centre, linearly falling to 15% at edge |
| Sniper body / head | 45% / 80% of target max health |
| Normal guard pass-through | 24% |
| Katana/shotgun guard-break pass-through | 40% |
| Parry next-hit bonus | +25% for 60 frames; parried attacker stun is 35 frames |

Lightsaber keeps its existing burn and 1.5-second stun with a 10-second stun lockout. Health regeneration and movement/hit-feel values are unchanged.

## 8. Weapon audio and music

The owner supplied three original MP3 recordings. They are important source assets and must retain their original quality.

| Weapon event | Original recording | In-game path |
|---|---|---|
| Assault rifle bullet | `sovetsky_rastov72-assault-rifle.mp3` | `assets/audio/sovetsky-rastov72-assault-rifle.mp3` |
| Pistol bullet | `mrfriends-pistol.mp3` | `assets/audio/mrfriends-pistol.mp3` |
| RPG rocket launch | `1218-rpg-launch.mp3` | `assets/audio/1218-rpg-launch.mp3` |

Original source properties recorded from the supplied files:

- Assault rifle: MP3, stereo, 44.1 kHz, 256 kbps.
- Pistol: MP3, mono, 44.1 kHz, 256 kbps.
- RPG launch: MP3, stereo, 44.1 kHz, 192 kbps.

### Exact owner requirements

1. Use the original source files, not lower-quality or re-encoded derivatives.
2. Preserve their original quality and full recordings. Do not trim leading silence, normalize, compress, denoise, resample, time-stretch or re-encode them.
3. Trigger the assault-rifle recording on each bullet event. Holding fire should produce repeated/continuous automatic-fire sound at the existing weapon cadence.
4. Trigger the pistol recording on each pistol bullet event.
5. Play the RPG recording once for each rocket launch.
6. The RPG launch clip is separate from the RPG impact/explosion sound. Keep the existing impact effect distinct.
7. Preserve the SOUND toggle.
8. Do not modify background music, melee effects, other gun sounds or unrelated SFX while doing this task.

**Newer instruction supersedes older Version 33 implementation note:** an older README entry says the rifle and pistol samples were trimmed to remove leading silence. The owner later explicitly asked to restore the original recordings and retain their original quality. The intended final state is the untouched original recordings. The older trim instruction is no longer the desired behaviour.

The game currently uses **Gravel Groove Engine** by WSOS as background music, dedicated to the public domain under CC0 1.0. Its current configured playback volume is 16%. Do not change the music or its volume as part of an unrelated weapon-audio task.

## 9. Arenas

The current game has six selectable arenas, plus a random selection option:

| Arena | Current design / hazard |
|---|---|
| Original Arena | Uneven ground, platforms and movable crates. |
| Laser Crate Arena | Movable cover, stacked platforms and a sweeping laser beam. |
| Mad Ball Arena | Rolling spiked hazard and limited shelters. The current implementation uses one central shelter in duel modes and three shelters in Classic. |
| Spikey Platforms Arena | Four spiked crusher platforms drop in sequence and hold the floor before rising again. |
| Crate Pillars Map | Four towers made from stacked, breakable crates. |
| Middle Ball Arena | A suspended spiked orb swings when struck by bullets; the arena floor drops away at the ends. |

### Arena design principles

- Every arena should have its own tactical identity.
- Hazards should be legible and avoid feeling random or unfair.
- Players should be able to use platforms, cover, safe areas, and movement routes intentionally.
- AI should understand hazard zones, choose safer routes and use shelters when appropriate.
- Do not flatten distinctive terrain or remove moving/breakable mechanics without permission.
- Classic map rotation should avoid repetitive selection; preserve its existing visit/lockout logic unless explicitly asked to change it.

## 10. AI behaviour

AI is intended to make decisions rather than press random buttons every frame.

Established goals and current design direction:

- Choose and pursue a target with persistent tactical decisions.
- Use spacing, repositioning, line of sight and weapon range.
- Assess weapon pickups and upgrade opportunities while considering whether a pickup is worth contesting.
- React to incoming projectile threats.
- Use guarding and other defensive responses when appropriate.
- Understand platforms, obstacles and arena-specific hazards.
- In Laser Crate Arena, evaluate laser risk and move toward safer routes/positions.
- Avoid red/danger zones where possible and seek safe green zones or shelters when the arena provides them.
- Do not make every AI fighter camp the centre of the map.
- Preserve distinct personalities (for example aggressive, conservative and chaotic tendencies) rather than making every opponent behave identically.
- AI should not spam dash, wall-jump or aerial movement chains until stuck.
- In Classic, AI should fight as independent opponents and adapt to the other fighters.

AI may use some advanced behaviours only in particular arenas or weapon situations. Verify the current implementation before assuming a behaviour exists everywhere.

## 11. Combat feel, effects and feedback

- Combat should be fast and readable, with distinct hit reactions for head, torso and limbs where supported.
- Punches and kicks should have different commitment, reach, forward drive and impact.
- Block and parry need unmistakably different feedback.
- Keep hit-stop short enough that repeated exchanges remain fluid.
- Use screen shake proportionally: a kick or heavy weapon can shake more than a light punch, but the camera must not obscure play.
- Weapon recoil should visibly affect the ragdoll body.
- Projectile trails, impact sparks, muzzle flashes, explosions, poison and hazard effects should communicate what happened.
- Preserve existing health regeneration, damage, respawn/round flow and knockdown mechanics unless the owner requests a change.
- Test the full four-fighter case for particle/performance regressions when changing combat or rendering.

## 12. Technical architecture and development constraints

- Root entry point is `index.html`; GitHub Pages serves the static project.
- Page styling is in `styles.css`.
- JavaScript is divided among `src/core/`, `src/physics/`, `src/ai/`, `src/combat/`, `src/weapons/`, `src/arenas/`, `src/audio/` and `src/rendering/`.
- Scripts are classic deferred scripts in a deliberate order and share lexical scope. Do not casually reorder them or introduce duplicate top-level declarations.
- No bundler, framework, external game engine or package installation is currently required.
- Run locally with:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

- Run `node --check path/to/changed-file.js` for each changed JavaScript file.
- Use `tests/COMBAT-OVERHAUL.md` and other relevant test checklists. A checklist is a test plan, not proof that the tests have been run.
- Inspect the browser console and test the relevant mode, arena, weapons and edge cases.

## 13. Project history and continuity notes

These notes explain why some requirements matter:

- The project evolved from a simple stick-fighting concept into a more involved active-ragdoll arena game.
- The owner repeatedly chose physics-driven movement over fixed animations.
- The intended visual style was clarified as simple Stick Fight-like stick figures: simple head and torso, smooth limbs, no prominent visible neck, while preserving the ragdoll skeleton.
- Movement work has focused on double jumps, dash, wall bounce, fast-fall and strong attack-driven momentum.
- Weapon work has focused on weapon pickups, a four-pickup map cap, pickup cooldown, aggressive recoil and distinctive weapons.
- Arena work has focused on hazards that AI can understand, safe spots, breakable/moving geometry and map variety.
- The owner explicitly decided against online multiplayer; local two-player and single-player/AI modes are the intended scope.
- The owner has asked for a version number on the main menu that increments with gameplay updates. Do not increment it for documentation-only edits.
- The project is in GitHub repository `artinzahedi123-debug/stick-brawl`, default branch `main`. The live GitHub Pages URL is listed in `README.md`.

## 14. Current priority and change discipline

The current documented high-priority audio requirement is to restore the three exact original MP3 recordings in place, preserving their bytes and original quality. Do not substitute processed files or alter playback behaviour outside the requested scope.

For any future request:

1. Identify the exact requested change.
2. Read `AGENTS.md` and the relevant section of this file.
3. Check what the current code actually does.
4. Make only the authorised change.
5. Test it and inspect the diff.
6. Obtain explicit permission before publishing when permission to push/deploy has not been given for that task.
7. Explain any uncompleted step honestly. Never pretend a change was committed or deployed when it was not.
