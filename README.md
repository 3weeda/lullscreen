# Lullscreen

Calm full-screen scenes with a real clock, for a spare monitor, a new tab in Chrome or the Mac's screen saver.

![A programmer at four screens on a roof at night, with a large clock on the desk](docs/rooftop.jpg)

- 18 scenes. Rain falls, cats move their tails, and the clock always shows the real time and date.
- Soft sound made in the browser. It is off until you turn it on.
- Your name and notes stay on your device. Lullscreen collects nothing.

## Scenes

<table>
<tr>
<td width="33%" valign="top"><img src="web/public/scenes/rooftop/small.webp" alt="Rooftop"><br><b>Rooftop</b><br>A programmer at four screens on a roof at night, with a fan, a neon cup and a cat on the wall.</td>
<td width="33%" valign="top"><img src="web/public/scenes/rainy-street/small.webp" alt="Rainy street"><br><b>Rainy street</b><br>Code by lamplight above a wet street of small shops, with a cat asleep on the sill.</td>
<td width="33%" valign="top"><img src="web/public/scenes/balcony/small.webp" alt="Balcony"><br><b>Balcony</b><br>A girl types on a balcony under paper lanterns, with candles, two cats and a city out of focus.</td>
</tr>
<tr>
<td width="33%" valign="top"><img src="web/public/scenes/late-cafe/small.webp" alt="Late café"><br><b>Late café</b><br>A man works on a red sofa in a café that is nearly empty, in the rain.</td>
<td width="33%" valign="top"><img src="web/public/scenes/foggy-park/small.webp" alt="Foggy park"><br><b>Foggy park</b><br>A boy reads on a bench by a pond. Fog goes by, and fireflies light up over the grass.</td>
<td width="33%" valign="top"><img src="web/public/scenes/tech-corner/small.webp" alt="Tech corner"><br><b>Tech corner</b><br>A desk among servers and old computers, with the moon in a round window.</td>
</tr>
<tr>
<td width="33%" valign="top"><img src="web/public/scenes/night-shift/small.webp" alt="Night shift"><br><b>Night shift</b><br>Somebody in a hoodie writes code late at night, with rain on the window and a black cat on the desk.</td>
<td width="33%" valign="top"><img src="web/public/scenes/rain-study/small.webp" alt="Rain study"><br><b>Rain study</b><br>A girl writes at her desk with a cat asleep beside her, and rain falls over the town.</td>
<td width="33%" valign="top"><img src="web/public/scenes/late-desk/small.webp" alt="Late desk"><br><b>Late desk</b><br>A man works under the full moon. Windows in the town go dark and light up again.</td>
</tr>
<tr>
<td width="33%" valign="top"><img src="web/public/scenes/window-seat/small.webp" alt="Window seat"><br><b>Window seat</b><br>A woman in a night train looks at the dark country that passes by.</td>
<td width="33%" valign="top"><img src="web/public/scenes/snow-cabin/small.webp" alt="Snow cabin"><br><b>Snow cabin</b><br>A man writes a letter by a lantern while snow falls outside.</td>
<td width="33%" valign="top"><img src="web/public/scenes/records/small.webp" alt="Records"><br><b>Records</b><br>A girl listens to a record among her plants, in the last light of the day.</td>
</tr>
<tr>
<td width="33%" valign="top"><img src="web/public/scenes/sea-terrace/small.webp" alt="Sea terrace"><br><b>Sea terrace</b><br>A woman with a cup by the sea at sunset, with bulbs on a string and wind in her hair.</td>
<td width="33%" valign="top"><img src="web/public/scenes/morning-kitchen/small.webp" alt="Morning kitchen"><br><b>Morning kitchen</b><br>Coffee in the sun, with a cat in the window and the shade of a tree on the tiles.</td>
<td width="33%" valign="top"><img src="web/public/scenes/country-train/small.webp" alt="Country train"><br><b>Country train</b><br>A man reads while hills and fields pass by.</td>
</tr>
<tr>
<td width="33%" valign="top"><img src="web/public/scenes/breakfast/small.webp" alt="Breakfast"><br><b>Breakfast</b><br>Something fries in the pan, and the garden moves outside.</td>
<td width="33%" valign="top"><img src="web/public/scenes/rainy-night/small.webp" alt="Rainy night"><br><b>Rainy night</b><br>A digital clock and a hot cup by a window, with rain on the glass and the city behind it.</td>
<td width="33%" valign="top"><img src="web/public/scenes/night-train/small.webp" alt="Night train"><br><b>Night train</b><br>A table by the window of a sleeper car. The time is on a departure board whose cards flip, and station lamps pass and light the table.</td>
</tr>
</table>

## Run the site

You need Node and pnpm.

```bash
cd web && pnpm install && pnpm dev
```

It opens on http://localhost:5194. The home page lists the scenes, and each scene has its own address, such as `/rooftop/`. `pnpm build` writes the static site to `web/dist`.

| Key | What it does |
| --- | --- |
| `P` | Opens the list of scenes |
| `1` to `9` | Goes to one of the first nine scenes |
| `S` | Sound on or off |
| `H` | 12 or 24 hours |
| `C` | Shows or hides the clock |
| `N` | Notes |
| `V` | Filming mode |
| `F` or a double click | Full screen |

The controls hide after 3.5 seconds.

## Name and notes

The first visit asks for a name, which can be skipped. A click on the greeting changes it, and an empty name removes it. The notes are one list with checkboxes, hidden until `N` or the list button opens it. Both stay in the browser's local storage and are never sent anywhere. The site and the extension each keep their own. Filming mode hides both.

## Filming

The camera button (or `V`) removes every control and the pointer, and goes to full screen. `Esc`, `V` or a double tap leaves. Hide the clock with `C` before or during filming, so that cuts do not show the time jumping.

For a browser source in OBS, use the address of a scene: `/night-train/?film` hides the controls, `/night-train/?film&clock=off` hides the clock too. The home page writes this address for you.

## Chrome extension

`pnpm build:extension` writes `web/dist-extension`. To try it: open `chrome://extensions`, turn on Developer mode, choose Load unpacked and pick that folder. After a new build, press the reload arrow on the extension's card.

A new tab shows a picture with the real time at once, then the scene fades in over it. Sound always starts off. The display is only kept awake in full screen.

## Screen savers for the Mac

`saver/build.sh install` builds one saver for each scene, such as `Rainy Night.saver`, and copies them to `~/Library/Screen Savers`. Then pick one in System Settings, under Screen Saver. They are native (Swift and Metal), have no sound, and follow the Mac's 12 or 24 hour setting.

This build is signed for this Mac only. To give it to others, build with `SIGN="Developer ID Application: ..."` and have Apple notarize it.

## How it is made

Most scenes are flat drawings from an image model that ran on one Mac, cut into parts that a shader moves. Two were modelled in Blender. [docs/making.md](docs/making.md) explains both, says where everything is, and lists the steps to add a scene.
