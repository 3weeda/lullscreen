# Lullscreen

A calm scene with a real clock, for every new tab in Chrome and for your Mac's screen saver.

**[lullscreen.com](https://lullscreen.com)**

![A new tab with the rooftop scene, a greeting and a short list of notes](docs/new-tab.jpg)

- 17 scenes that move, and a clock that shows the real time and date.
- Soft sounds made in the browser. They are off until you turn them on.
- Your name and notes stay on your device. Lullscreen collects nothing.

## Chrome extension

1. Download [lullscreen-chrome.zip](https://lullscreen.com/download/lullscreen-chrome.zip) and unzip it. Put the folder somewhere it can stay.
2. Open `chrome://extensions` and turn on Developer mode, at the top right.
3. Press Load unpacked and choose the folder.

Open a new tab. The three dots in the corner have every setting.

## Mac screen saver

You need macOS 13 or later and Apple's command line tools (`xcode-select --install`). In Terminal:

```bash
git clone --depth 1 https://github.com/3weeda/lullscreen.git && cd lullscreen/saver && ./build.sh install
```

This builds a screen saver for each scene and puts them in `~/Library/Screen Savers`. For just one, write `ONLY="Rainy Night" ./build.sh install` at the end instead.

Then open System Settings, Screen Saver, and choose the scene. The new ones are at the end of the list. If an old version still shows after an update, run `killall legacyScreenSaver`.

To remove one, delete it from `~/Library/Screen Savers`.

## Scenes

<table>
<tr>
<td width="33%"><a href="https://lullscreen.com/rooftop/"><img src="web/public/scenes/rooftop/small.webp" alt="A programmer at four screens on a roof at night, with a fan, a neon cup and a cat on the wall."></a><br>Rooftop</td>
<td width="33%"><a href="https://lullscreen.com/rainy-street/"><img src="web/public/scenes/rainy-street/small.webp" alt="Code by lamplight above a wet street of small shops, with a cat asleep on the sill."></a><br>Rainy street</td>
<td width="33%"><a href="https://lullscreen.com/balcony/"><img src="web/public/scenes/balcony/small.webp" alt="A girl types on a balcony under paper lanterns, with candles, two cats and a city out of focus."></a><br>Balcony</td>
</tr>
<tr>
<td width="33%"><a href="https://lullscreen.com/late-cafe/"><img src="web/public/scenes/late-cafe/small.webp" alt="A man works on a red sofa in a café that is nearly empty, in the rain."></a><br>Late café</td>
<td width="33%"><a href="https://lullscreen.com/foggy-park/"><img src="web/public/scenes/foggy-park/small.webp" alt="A boy reads on a bench by a pond. Fog goes by, and fireflies light up over the grass."></a><br>Foggy park</td>
<td width="33%"><a href="https://lullscreen.com/tech-corner/"><img src="web/public/scenes/tech-corner/small.webp" alt="A desk among servers and old computers, with the moon in a round window."></a><br>Tech corner</td>
</tr>
<tr>
<td width="33%"><a href="https://lullscreen.com/night-shift/"><img src="web/public/scenes/night-shift/small.webp" alt="Somebody in a hoodie writes code late at night, with rain on the window and a black cat on the desk."></a><br>Night shift</td>
<td width="33%"><a href="https://lullscreen.com/rain-study/"><img src="web/public/scenes/rain-study/small.webp" alt="A girl writes at her desk with a cat asleep beside her, and rain falls over the town."></a><br>Rain study</td>
<td width="33%"><a href="https://lullscreen.com/late-desk/"><img src="web/public/scenes/late-desk/small.webp" alt="A man works under the full moon. Windows in the town go dark and light up again."></a><br>Late desk</td>
</tr>
<tr>
<td width="33%"><a href="https://lullscreen.com/window-seat/"><img src="web/public/scenes/window-seat/small.webp" alt="A woman in a night train looks at the dark country that passes by."></a><br>Window seat</td>
<td width="33%"><a href="https://lullscreen.com/snow-cabin/"><img src="web/public/scenes/snow-cabin/small.webp" alt="A man writes a letter by a lantern while snow falls outside."></a><br>Snow cabin</td>
<td width="33%"><a href="https://lullscreen.com/records/"><img src="web/public/scenes/records/small.webp" alt="A girl listens to a record among her plants, in the last light of the day."></a><br>Records</td>
</tr>
<tr>
<td width="33%"><a href="https://lullscreen.com/sea-terrace/"><img src="web/public/scenes/sea-terrace/small.webp" alt="A woman with a cup by the sea at sunset, with bulbs on a string and wind in her hair."></a><br>Sea terrace</td>
<td width="33%"><a href="https://lullscreen.com/breakfast/"><img src="web/public/scenes/breakfast/small.webp" alt="Something fries in the pan, and the garden moves outside."></a><br>Breakfast</td>
<td width="33%"><a href="https://lullscreen.com/morning-kitchen/"><img src="web/public/scenes/morning-kitchen/small.webp" alt="Coffee in the sun, with a cat in the window and the shade of a tree on the tiles."></a><br>Morning kitchen</td>
</tr>
<tr>
<td width="33%"><a href="https://lullscreen.com/country-train/"><img src="web/public/scenes/country-train/small.webp" alt="A man reads while hills and fields pass by."></a><br>Country train</td>
<td width="33%"><a href="https://lullscreen.com/rainy-night/"><img src="web/public/scenes/rainy-night/small.webp" alt="A digital clock and a hot cup by a window, with rain on the glass and the city behind it."></a><br>Rainy night</td>
</tr>
</table>

## In the browser

Each scene has its own address, such as [lullscreen.com/rooftop](https://lullscreen.com/rooftop/). The three dots in the corner open the menu, and these keys do the same:

| Key | What it does |
| --- | --- |
| `P` | Opens the list of scenes |
| `1` to `9` | Goes to one of the first nine scenes |
| `S` | Sound on or off |
| `H` | 12 or 24 hours |
| `C` | Shows or hides the clock |
| `N` | Notes |
| `V` | Hides everything but the scene |
| `F` or a double click | Full screen |

## Name and notes

The first visit asks for a name, which can be skipped. A click on the greeting changes it. Name in the menu hides it and brings it back. The notes are one list with checkboxes, hidden until `N` or the menu opens it. Both stay in the browser's local storage and are never sent anywhere. The site and the extension each keep their own. Filming mode hides both.

## Filming

Hide everything in the menu (or `V`) removes every control and the pointer, and goes to full screen. `Esc`, `V` or a double tap leaves. Hide the clock with `C` before or during filming, so that cuts do not show the time jumping.

For a browser source in OBS, use the address of a scene: `/rooftop/?film` hides the controls, `/rooftop/?film&clock=off` hides the clock too.

## Development

You need Node and pnpm.

```bash
cd web && pnpm install && pnpm dev
```

It opens on http://localhost:5194. `pnpm build` writes the site to `web/dist`, and `pnpm build:extension` writes the extension to `web/dist-extension`.

- [docs/making.md](docs/making.md): how the scenes are made, where everything is, and how to add one
- [docs/releasing.md](docs/releasing.md): how to publish the site, the extension and the screen savers

An image model that ran on one Mac painted most scenes, and a shader moves their parts. Rainy night was modelled in Blender.

## License

[MIT](LICENSE)
