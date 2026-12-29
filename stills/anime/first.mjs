// node first.mjs [names...]: makes first.webp, which shows while a scene loads, small.webp for the menu,
// and the site's two: one for the home page and one for links that people share.
// It takes them from the site itself, so `pnpm dev` must run in web/. It needs Google Chrome.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { recipes } from './recipes.js'

const out = join(import.meta.dirname, '../../web/public/scenes')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const port = 9700 + Math.floor(Math.random() * 90), dir = mkdtempSync(join(tmpdir(), 'first-'))
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--use-angle=metal', '--mute-audio', 'about:blank'], { stdio: 'ignore' })
let page
for (let i = 0; i < 80 && !page; i++) { await wait(150); page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((x) => x.type === 'page')).catch(() => {}) }
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0
const open = {}
ws.onmessage = (e) => { const m = JSON.parse(e.data); open[m.id]?.(m.result) }
const send = (method, params = {}) => new Promise((r) => { open[++id] = r; ws.send(JSON.stringify({ id, method, params })) })
const take = async (name, how, [width, height], quality, format = 'webp') => {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: `http://localhost:5194/${name}/?film&${how}` })
  for (let i = 0; i < 80; i++) { await wait(150); if ((await send('Runtime.evaluate', { expression: `document.body.classList.contains('ready')` })).result?.value) break; if (i === 79) throw new Error(`${name} did not load`) }
  await wait(1900) // until the first picture itself is gone
  return Buffer.from((await send('Page.captureScreenshot', { format, quality })).data, 'base64')
}
for (const name of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(recipes)) {
  const home = join(out, '../../src/home')
  writeFileSync(join(home, 'pictures', `${name}.webp`), await take(name, 'hold=17&clock=on', [1120, 630], 80))
  writeFileSync(join(home, 'share', `${name}.jpg`), await take(name, 'hold=17&clock=on', [1200, 630], 82, 'jpeg'))
  if (!recipes[name]) continue // the scenes from Blender have a first picture of their own
  const first = await take(name, 'poster&clock=off', [1920, 1080], 80)
  writeFileSync(join(out, name, 'first.webp'), first)
  writeFileSync(join(out, name, 'small.webp'), await take(name, 'hold&clock=on', [480, 270], 82))
  console.log(name, Math.round(first.length / 1024), 'KB')
}
ws.close(); chrome.kill(); await wait(400)
rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
