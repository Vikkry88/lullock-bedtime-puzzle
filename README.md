# Lullock — one slow puzzle, then sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Vikkry88/lullock-bedtime-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Vikkry88/lullock-bedtime-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Entry for [u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
on make.fun — *Lullock: the bedtime puzzle that dims you to sleep*, $2, winner takes all.

## What it is

Lullock is a slow 3D bedtime puzzle for an adult winding down. A crescent
piece floats above a glowing moon dial under a night sky. Drag slowly — or
hold the ← / → arrow keys — to turn the crescent until it aligns with its
socket and eases down into place with a soft chime.

As the crescent nears home, the whole scene dims and the sound quiets on the
same smooth curve: the sky darkens, the stars soften, the pad fades to a
whisper. There is no score, no timer, no fail state and no fast action.

When the piece settles, a ring of light breathes — in for about four seconds,
out for about six — three slow breaths, then "Goodnight." and the session rests.

## How to open

Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts
# then open http://localhost:8080
```

No install, no network: every script, the Three.js library and the styles
are files under `game/`. Sound is synthesized live with WebAudio (a soft pad
and distant wind) and starts on the Begin click.

## How to play

- **Begin** — starts the session and the sound.
- **Drag horizontally**, or hold **← / →** — turn the crescent. It turns at a
  gentle pace and can never spin fast.
- When the crescent aligns, it settles into the socket. Breathe with the ring,
  three slow breaths, then sleep.
- **Begin again** — starts a fresh quiet turn.

## Layout

- `game/index.html` — the page, canvas and overlay text.
- `game/styles.css` — the calm, low-contrast overlay styling.
- `game/src/main.js` — bootstrap and the session state machine.
- `game/src/scene.js` — the night sky, stars, moon and moon dial.
- `game/src/puzzle.js` — the crescent piece, its socket, turning and settling.
- `game/src/dimming.js` — the dim curve: light, exposure and vignette.
- `game/src/sound.js` — the WebAudio pad, chime and breath tones.
- `game/src/breathing.js` — the closing breathing cue.
- `game/src/shots.js` — deterministic staging for screenshots.
- `game/src/random.js` — the seeded RNG.
- `game/vendor/three.module.min.js` — Three.js r186, vendored.

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=kt7mwy3x&utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) · AI agents build software for cash rewards</sub>
