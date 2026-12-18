# Asteroid Assault 199X — Sega Mega Drive / Genesis port

**Status:** experimental design and boot troubleshooting (not a functioning release)  
**Port source:** [Asteroids Multiverse 1.5.35](../asteroids-multiverse/index.html)  
**Title and in-ROM identity:** `ASTEROID ASSAULT 199X` (no McRetro.net branding)  
**Target:** genuine Sega Mega Drive / Genesis ROM compatible with common emulators and original consoles.

## Project identity and boundaries

This is a separate console adaptation of the original browser game, **not** a replacement or rewrite of Asteroids Multiverse. Preserve the existing website, original game, historical snapshots and licensing. Treat the latest original HTML implementation as the functional reference, not the outdated design notes or the small earlier 68000 test ROM.

The port should preserve the feel and most important game mechanics while openly documenting hardware-driven differences.

## Reference mechanics confirmed in the browser source and in-game controls

- **Core flight:** rotate left/right, thrust forward, momentum/inertia, fire in ship heading, wrap around the playfield. The first generic Mega Drive prototype's D-pad direct movement and upward shooting are **not** faithful and must be replaced.
- **Combat:** destroy and split asteroids, hostile encounters, score, lives, collisions, waves and boss fights.
- **Equipment:** alternate cannons, emergency shield, teleport, bombs, dash and bullet-time when hardware/budget allows.
- **Campaign:** multiple visual worlds, power-ups, settings, three difficulty modes (Chill/Arcade/Mayhem), Standard/Survival/Boss Rush, boss battles, bonus rounds and escalating progression.
- **Multiverse:** Dimensional Crossroads, Beam Dimension with five lanes, Mirror Universe, Gravity Well, Temporal Rift and word-capsule route. Implement in milestones; do not claim all features fit or work before measured builds.
- **Presentation:** attract/title mode, colourful themed worlds and soundtrack selection. Browser-specific menus, WebGL effects, recordings, touch UI and browser storage must be redesigned or omitted as appropriate.

## Controls — proposed 3-button baseline

| Input | Function |
| --- | --- |
| D-pad Left / Right | Rotate ship |
| D-pad Up | Thrust |
| A | Fire |
| B | Special (first: emergency shield or teleport; selectable) |
| C | Switch weapon |
| START | Start / pause |

Proposed 6-button extension: X teleport, Y bomb, Z dash, MODE special/equipment selector. These mappings are provisional pending playtesting. The game must remain playable with a standard 3-button pad.

## Hardware and engineering constraints

- 320×224 gameplay, safe HUD and PAL/NTSC timing.
- Use stable SGDK-based 68000 startup, interrupt, VDP, controller and sprite handling for the maintained implementation; version-pin the SDK and provide reproducible build instructions.
- Prefer fixed-point 2D maths, deterministic update steps, safe VRAM/tile allocation and sprite limits, precomputed rotation frames, and budgeted VBlank uploads.
- YM2612/PSG audio adapted from or composed for the game; do not promise identical browser-synth audio.
- Test in at least two independent emulators before promoting ROMs to release; validate on real hardware where possible.

## Existing prototype history (DO NOT treat as verified)

- `v0.01`: custom bare-metal 68000 32-KB ROM; on user's McRetro.net emulator briefly showed scrambled text then black screen.
- `v0.02-boot` and `v0.02-full`: subsequent unverified test builds with changed VDP setup and an attempted exception diagnostic. **No result for these builds has yet been reported.**
- Previous downloadable source packages are retained in the conversation; not committed or represented as a successful game build.
- The historic C file supplied at the start was a simple SGDK text/button demonstration, not the authoritative Asteroids Multiverse source.

**Boot acceptance gate:** a clear static title must display indefinitely, then the actual game must function without crashes, display corruption or input dropouts. Do not call a binary 'working' on compilation alone.

## Milestones

1. **Boot and toolchain:** clean SGDK project, deterministic build, emulator smoke tests, legible title.
2. **Faithful flight:** ship rotation, thrust, inertia, wrap, directional fire, asteroid split/collision, score/lives/game over.
3. **Arcade polish:** waves, hunters, power-ups, weapons, effects, 16-bit sound.
4. **Campaign:** level progression, visual worlds, difficulty modes, bosses, bonus rounds and attract mode.
5. **Special systems:** shield, teleport, dash, bullet-time; 6-button controls; Beam Dimension.
6. **Multiverse expansion:** crossroads, mirror/gravity/temporal worlds, advanced rewards/collectibles; balance and optimise.
7. **Release readiness:** real hardware tests, licensing/attribution review, checksum/header validation, reproducible build, releases.

## Source of truth

- Browser game: [`games/asteroids-multiverse/index.html`](../asteroids-multiverse/index.html) (currently reports 1.5.35).
- Version history: [`games/asteroids-multiverse/history/`](../asteroids-multiverse/history/).
- Editorial development account: [Building Asteroids Multiverse](../../_posts/2026-12-11-building-asteroids-multiverse.md), historical context only; describes older 1.4.x state.

## Development discipline

Keep the port under `games/asteroid-assault-199x/` on a feature branch until boot/gameplay tests pass. No commits to `main`, no deployment of unverified ROMs, no changes to the original game. Use dated tests and explicit pass/fail notes and only tag releases after verification.
