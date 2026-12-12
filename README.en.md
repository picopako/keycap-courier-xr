# Keycap Courier XR

[简体中文](README.md) · [Play the original](https://kevintngo.github.io/keyboard-skies/) · [Upstream source](https://github.com/kevintngo/keyboard-skies)

![Desktop gameplay recorded in Chromium](docs/preview.webp)

An independent lightweight port for the PICO browser's Full Space. It reuses the MIT-licensed motion simulation from Keyboard Skies, with fifteen new procedural keycap courses, obstacles and geometry. Collect sparks, dodge obstacles and jump past the golden edges. A fall restarts the current stage.

- **Windowed:** arrows or WASD to move, Space to jump, Shift to slow down. On touchscreens, use the on-screen movement and jump controls.
- **PICO Full Space:** open the HTTPS page in a WebXR-capable browser and select **Enter Full Space**. Use the controller thumbstick to move and trigger to jump, or aim a browser-provided hand pointer at the floating keypad: pinch and hold an arrow to move, release to stop, and use the other hand to pinch the gold jump key. Tracking loss releases movement. Progress rails sit at the top of the panel. Leave via the headset system menu. Hand input depends on the browser's WebXR hand-tracking support. Windowed play remains available if XR is unavailable or declined.
- **Scope:** both modes use one game state and both eyes share a single simulation update. The tabletop view avoids forced first-person motion. Three coordinated palettes, engraved keycaps, a parcel drone, floating islands, and a finish arch give the port its own geometric style. Faraway keys use simpler geometry. The lightweight port does not include the original characters, artwork, music, boss art, upgrades menu or persistent saves.
- **Develop:** serve with `python3 -m http.server 8000` and open `http://localhost:8000`. Run `npm test` with Node.js. The static site requires no build or third-party CDN and works beneath a GitHub Pages project path.
- **Validation boundary:** Chromium passed windowed play, keyboard input, language switching, mobile layout and mocked stereo WebXR and tracked-hand pinch/release on a Pages-style subpath. Physical controller mapping, stereo readability and headset performance still need on-device testing.

Thanks to [Kevin Ngo (@kevintngo)](https://github.com/kevintngo) for creating and open-sourcing [Keyboard Skies](https://github.com/kevintngo/keyboard-skies). `src/simulation.js` comes from [upstream 981a227](https://github.com/kevintngo/keyboard-skies/tree/981a2278f44415071e70e7864f734fa4f415fbf2) and retains its [MIT notice](LICENSE). No upstream artwork, branding assets, 3D models, textures, fonts or audio are redistributed. This port is not affiliated with the original author or PICO.

## 90 fps on-headset verification

The target is an approximately 11.1 ms application callback cadence in PICO Full Space at 90 Hz. **No headset performance has been measured.** Static indices and packed colors reduce dynamic vertex upload from 864 to 384 bytes per box (about 56% less at equal geometry), with one upload shared by both eyes and earlier detail reduction on distant keycaps. The Chromium mocked session peaked at 825 boxes, 9,900 triangles per eye, and 316,800 uploaded bytes for the stereo frame, with no batch overflow. This measures geometry workload, not headset frame rate.

Open the game with `?xrperf=1` and enter Full Space manually after launch. Use the same firmware, refresh rate, settings, thermal state, and route. Separate first entry, steady movement, frequent pinch/jump input, and dense segments; repeat each condition at least three times. After exit the page shows mean callback FPS, P95 interval and intervals at least 50 ms; `keycapXRPerf()` in the developer console also reports peak geometry. Hidden, suspended, or windowed gaps do not bridge samples. Nothing is transmitted. Even if callback cadence is near 90 fps and P95 is near 11.1 ms, check stereo readability and headset compositor stats separately: application callbacks do not establish display cadence.
