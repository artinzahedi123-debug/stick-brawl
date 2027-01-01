# Test checklist

There is not yet a committed automated gameplay test suite. After code changes, use this checklist in a browser:

- Start 1 Player, 2 Players and Classic.
- Visit all six arenas: Original, Laser Crate, Mad Ball, Spikey Platforms, Crate Pillars and Middle Ball.
- Check movement, double jump, wall jump, dash, guard, parry and ragdoll recovery.
- Check all eight weapons: Pistol, Assault Rifle, Katana, Snake Launcher, Sawed-Off Shotgun, RPG, Sniper and Lightsaber.
- Check weapon rarity visuals, spawn weights, ammunition, drops and the four-pickup map cap.
- Check AI target choice, weapon hunting, projectile dodging and the distinct personality behaviours.
- Check arena-specific AI survival in the Laser, Mad Ball, Spikey Platforms, Crate Pillars and Middle Ball maps.
- Check Mad Ball shelters, Spikey crusher collisions, moving crate contacts, laser damage and Middle Ball pendulum collisions.
- Check damage, health regeneration, knockdowns, death announcements, victory announcements, score and round resets.
- Check Classic map rotation and its two-round map cooldown.
- Check the browser console for errors and test the GitHub Pages deployment.

For a syntax-only check, run `node --check path/to/changed-file.js` for each modified JavaScript file. Syntax checks do not replace gameplay testing.

## Damage balance check

Run the configured perfect-hit DPS and time-to-kill table with:

```sh
node tools/damage-check.mjs
```

The script loads the game headless with Playwright and reads the central `DAMAGE` table and firing cadence. It assumes all five shotgun pellets and every projectile connect, uses close range for melee/shotgun and 260 px for firearms, and excludes projectile travel time, misses, guard timing and movement. RPG centre/edge and sniper body/head are listed separately.
