# Why Birds Don't Get Electrocuted on Power Lines — 3D Cel-Shaded Engineering Reel

A full-bleed **3D cel-shaded Three.js vertical engineering explainer reel** (`1080×1920`, `30 fps`, `102.0 s`) built with **HyperFrames**, **Three.js**, **GSAP**, **Edge TTS**, and **Whisper** word-synced captions.

> **Independent Full Video + Audio Judge QA:** **9.5 / 10 Overall (`PASS`)** — every category `9.4–9.6 / 10`, zero major visual or audio glitches.

## Watch / Download

- Download the shareable `1080×1920` H.264 MP4 (`30.33 MB`, AAC `48 kHz` stereo, `+faststart`) from the **[v1.0.0 GitHub Release](../../releases/tag/v1.0.0)** or open `reel.mp4` directly from this repository.

## Narrative Beats (`102.0 s`)

1. **0:00–0:09 · The 400 kV Puzzle (Hook):** Calm cel-shaded bluebird perched on a humming 400,000 V transmission line high above a sunlit valley (`400,000 VOLTS. ZERO DEATHS.`).
2. **0:09–0:30 · Voltage Difference & Equipotential:** Both feet grip the exact same wire (`400,000 V − 400,000 V = 0 V`), uniform golden equipotential aura, golden power arrows bypassing underneath (`ΔV = 0 V | 0.0 A`), live 3D voltage monitor plaque synced 1:1 with HUD.
3. **0:30–0:43 · Bridging to Ground (RED Danger):** An eagle perches near Tower C and sweeps its articulated feathered wing up to touch the grounded `0 V` steel cross-arm above the ceramic insulators — `400,000 V → 0 V` starburst flash, jagged lightning bolts, and live red surge telemetry.
4. **0:43–0:54 · Why Humans Die (`PATH TO GROUND`):** Grounded worker standing on glowing cyan `0 V` earth rings raises an aluminum ladder to a sagging 400 kV line, turning the body into a bridge to earth.
5. **0:54–1:21 · Helicopter Live-Line Linemen (`FARADAY SUIT` & `LIVE-LINE BONDING`):** Utility helicopter hovers beside the live 400 kV span; lineman in a silver metallic Faraday suit extends a metal bonding wand → crackling blue charging arcs bring the helicopter live 3D meter from `0 V → 400,000 V` → clamp locks, sparks vanish (`ΔV = 0 V`), safe live-line work!
6. **1:21–1:32 · Wall Outlet Cheeky Tie-In (`DON'T TRY IT!`):** Modern sunlit indoor desk studio with oversized `120V / 0V` wall outlet, desk-resting USB phone charger cube, insulated test probe touching a single `120V` pin, and hidden ground-path warning flash.
7. **1:32–1:42 · Sunset Finale Zoom-Out (`IT'S THE DIFFERENCE`):** Dynamic daytime-to-golden-amber sunset sky, lighting, fog, and glowing city skyline over our calm hero bluebird on the 400 kV line.

## Technical Architecture

- **100% Deterministic WebGL Rendering:** Zero `Math.random()`, `Date.now()`, or `requestAnimationFrame()` — driven purely by HyperFrames' paused GSAP root timeline (`window.__timelines["main"]`).
- **Cel-Shaded 3D Engine (`assets/cel_world_base.js` + `assets/world3d.js`):** 3-band stepped toon gradient, inverted `BackSide` ink hulls (`#141B2D`) + `EdgesGeometry` crease lines, calibrated daylight-to-sunset lighting rig, dynamic 3D canvas telemetry screens, and C1 Catmull-Rom + quintic camera choreography.
- **Audio & Captions:** Edge TTS (`en-US-AndrewNeural`, `-8%` pace, `-14 LUFS`), Whisper (`base.en`) word-level top-center captions (`assets/captions.js`), original 116 BPM marimba/bass/shaker music bed (`assets/music.mp3`), and 39 frame-synced soft-limited diegetic SFX cues (`assets/sfx.mp3`).

## Preview & Render Locally

```bash
hyperframes preview
hyperframes render --fps 30 -o reel.mp4
```
