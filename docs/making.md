# How Lullscreen is made

Blender renders the things in a scene as separate pictures. The site lays each one over a grid with its real depth, so the light is the one from the render and the camera can still move a little. What changes is drawn live: the time, reflections, rain, steam, and the country outside the train. Rainy night and Night train are made this way.

The others are flat drawings, painted by an image model on this computer (FLUX.2 klein 4B). `stills/anime` cuts each one into parts and masks. Hands and hair move as whole pieces and bodies breathe, while rain, snow, steam and leaves move around them. One shader does all of that.

- `blender/common.py` and `layers.py`: what both Blender scenes share. `<scene>.py` is a scene and its still, `<scene>_layers.py` writes its pictures and depths for the site
- `stills/anime`: `pictures` has the drawings, `recipes.js` says what to repair, cut and mask in each, `things.js` draws the clocks and the neon cup into them, `node look.mjs <folder> <scene>` shows a repaired picture before it is cut, `bake.mjs` writes the pictures and `scene.json` for the site, and `first.mjs` the picture that shows first and those for the menu, the home page and shared links
- `web/src/shared/drawing.glsl`: what the drawings move with, such as breath, blinks, steam, snow and leaves. `web/src/scenes/<scene>/drawing.glsl` uses it for one drawing. `saver/Sources/Drawing` shows both on the Mac
- `stills/paint`: drafts painted in the browser
- `web/index.html` and `web/src/home`: the home page. `web/scene.html` is the page of every scene, and `web/vite.config.ts` writes one with its own address, title and picture for each line of `web/src/scenes/about.json`
- `web/site`: files that go to the root of the site as they are, such as `robots.txt` and the headers for Cloudflare Pages
- `web/src/app`: buttons, keys, the menu of scenes, the name and notes, filming
- `web/src/shared`: the stage, the first picture, the time and date, letters, steam, and the parts that sounds are made of
- `web/src/scenes/<scene>`: one scene. `index.ts` is light and loads with the page, `build.ts` brings the rest. `web/public/scenes/<scene>` has its pictures
- `web/letters.mjs`: the shapes of the letters; `node letters.mjs` writes `web/src/shared/letters.json`, which Blender and the savers read too
- `web/extension`: the extension's manifest and icons
- `saver/Sources/Shared` and `saver/Sources/<Scene>`: the same split for the savers

All sounds are made from noise in the browser. There are no recordings.

## Add a scene

For a drawing:

1. Put a 1280x720 picture in `stills/anime/pictures`, add its recipe to `recipes.js`, and run `node bake.mjs <scene>`.
2. Add `index.ts`, `parts.ts` and `drawing.glsl` to `web/src/scenes/<scene>`, its line in `web/src/scenes/index.ts`, and its name, part of the day and sentence in `web/src/scenes/about.json`.
3. With `pnpm dev` running, run `node first.mjs <scene>`.
4. For the saver, add `saver/Sources/<Scene>` with a `View.swift` and the thumbnails, and its name at the end of `saver/build.sh`.

For a scene from Blender:

1. Write `blender/<scene>.py` and `<scene>_layers.py`, and render the layers.
2. Add `web/src/scenes/<scene>` with the parts in `web/src/shared/scene.ts`, its line in `web/src/scenes/index.ts`, and its entry in `web/src/scenes/about.json`.
3. Run `node first.mjs <scene>` for the home page's pictures. Capture `first.webp` at 2496x1620 from `/<scene>/?film&poster`, `first-bare.webp` with `&clock=off` added, and `small.webp` at 480x270 from `/<scene>/?film&hold`.
4. For the saver, add `saver/Sources/<Scene>` and its name at the end of `saver/build.sh`.

`?hold` (development only) stands still at 11:47 PM on 26 December, to compare with the stills. `?hold=17` stands still as the scene is after 17 seconds.

## Savers

The savers use the site's own pictures and json files, but most shaders and rules in `saver/Sources` are copies of the site's in other languages: change both together. The exceptions are the files called `drawing.glsl`, which the savers read too. `ONLY="Snow Cabin" ./build.sh` builds just one. `saver/test/still.swift` draws a picture without a screen, and `saver/test/host.swift` loads a built saver and measures it.
