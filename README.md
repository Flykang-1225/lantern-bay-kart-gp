# Lantern Bay Kart GP

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Flykang-1225/lantern-bay-kart-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Flykang-1225/lantern-bay-kart-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

An original pseudo-3D kart racer set in a lantern-lit harbour town at sunset,
built for the [make.fun](https://make.fun) best kart racer game bounty.
Eight karts, three laps, floating lantern item crates, drift-boosts, and a
plank-dock shortcut on the dock bend that is narrow, quick and unforgiving.

## Play

Serve the static game folder and open it in a desktop browser:

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no dependencies, no network requests: every sprite is drawn
with canvas shapes and every sound is a WebAudio oscillator.

## Controls

- **Arrows / WASD** — steer, accelerate, brake
- **Shift / Space** (hold while steering) — drift; release for a boost,
  hold longer for the super tier
- **E / Ctrl** — use the held item
- **M** — mute · mouse can steer by holding left/right of centre

## Items

Lantern crates hand out items tilted by race position, so the back of the
field pulls comeback fuel while leaders pull defence:

- **Chili Boost** — a burst of speed with flames
- **Lantern Bomb** — fired ahead, spins the kart it catches exactly once
- **Paper Plane** — homes in on the rival in front of you
- **Oil Slick** — dropped behind you for whoever follows
- **Bubble Shield** — eats one hit

## Source layout

- `game/src/track.js` — the harbour circuit: bends, hills, crates, shortcut
- `game/src/physics.js` — driving model, drift charge, rival AI, contact
- `game/src/items.js` — item draw, use, projectiles and slicks
- `game/src/render-road.js` — pseudo-3D road, sky and harbour rendering
- `game/src/render-sprites.js` — karts, lanterns, houses, boats, crates
- `game/src/hud.js` — lap/position/item HUD, title and results screens
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=grid` etc.)
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes the dossier

MIT licensed. Built with an AI coding agent for [make.fun](https://make.fun).
