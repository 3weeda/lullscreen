# Cozy scene

A calm screen for a spare monitor: a real clock with the date, a hot cup and rain on the window.

## Run

```bash
cd web && pnpm install && pnpm dev
```

It opens on http://localhost:5194. `pnpm build` writes the static site to `web/dist`.

Keys: `S` rain sound, `H` 12 or 24 hours, `C` show or hide the clock, `N` notes, `V` filming mode, `F` or a double click for full screen. The controls hide after 3.5 seconds.

The date stands beside the time, and AM or PM under the two dots in the 12 hour style. Both leave with the clock.

## Name and notes

The first visit asks for a name, which can be skipped. A click on the greeting changes it, and an empty name removes it. The notes are one list with checkboxes, hidden until `N` or the list button opens it. Both stay in the browser's local storage and are never sent anywhere. The site and the extension each keep their own. Filming mode hides both.

## Filming

The camera button (or `V`) removes every control and the pointer, and goes to full screen. `Esc`, `V` or a double tap leaves. Hide the clock with `C` before or during filming, so that cuts do not show the time jumping.

For a browser source in OBS, use the address: `?film` hides the controls, `?film&clock=off` hides the clock too.

## Chrome extension

`pnpm build:extension` writes `web/dist-extension`. To try it: open `chrome://extensions`, turn on Developer mode, choose Load unpacked and pick that folder. After a new build, press the reload arrow on the extension's card.

A new tab shows a picture with the real time at once, then the scene fades in over it. Sound always starts off. The display is only kept awake in full screen.

## Screen saver for the Mac

`saver/build.sh install` builds `Rainy Night.saver` and copies it to `~/Library/Screen Savers`. Then pick it in System Settings, under Screen Saver. It is native (Swift and Metal), has no sound, and follows the Mac's 12 or 24 hour setting.

This build is signed for this Mac only. To give it to others, build with `SIGN="Developer ID Application: ..."` and have Apple notarize it.

It uses the site's own pictures and `scene.json`, but `Shaders.swift`, `Rain.swift` and `Plate.swift` in `saver/Sources` are copies of the site's shaders, rain rules and date in other languages: change both together. `saver/test/still.swift` draws a picture without a screen, and `saver/test/host.swift` loads the built saver and measures it.

## How it works

Blender renders the room, the clock and the cup as separate pictures. The site lays each one over a grid with its real depth, so the light is the one from the render and the camera can still move a little. The digits, rain, mist and steam are drawn live.

- `blender/rainy_night.py`: the scene and the still
- `blender/plates.py`: the pictures and depths for the site (`-- 128`; `-- 16 city` for the city alone, `-- 128 bare` for the desk without the clock, `-- 128 clock` for the clock and its light on the desk)
- `web/src/main.ts`: the order of loading; `web/src/stage.ts`: the 3D scene
- `web/src/first.ts`: the picture that shows first, with the time drawn over it
- `web/src/own.ts`: the name and the notes
- `web/src/options.ts`: filming, and whether the clock shows
- `web/extension`: the extension's manifest and icons
- `web/src/layers.ts`: the pictures, the lit segments and their reflection on the desk
- `web/src/clock.ts`: the time and the segments
- `web/src/date.ts`: the date and AM or PM; `web/src/plate.ts` draws them for the shader
- `web/letters.mjs`: the shapes of the letters; `node letters.mjs` writes `web/src/letters.json`, which the screen saver reads too
- `web/src/rain.ts`: resting drops, running drops and the mist that they wipe
- `web/src/steam.ts`: the steam
- `web/src/sound.ts`: the rain sound, made from noise, no recordings
- `web/src/controls.ts`: buttons, keys, hiding, keeping the display awake

`http://localhost:5194/?hold` (development only) stands still at 11:47 PM on 26 December, to compare with `stills/rainy-night-v2.png`.

`?poster` (development only) draws the first picture with dark digits. After a change to the scene, capture it at 2496x1620 without the controls as `web/public/scene/first.webp`, and `?poster&clock=off` as `first-bare.webp`.
