// node bake.mjs [names...]: makes web/public/scenes/<name>/*.webp and web/src/scenes/<name>/scene.json from the
// pictures and recipes here. It needs Google Chrome, which draws them without a window.
import { spawn } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { recipes } from './recipes.js'

const here = import.meta.dirname, web = join(here, '../../web')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' }
const server = createServer((q, r) => {
  const f = join(here, new URL(q.url, 'http://x').pathname)
  if (!f.startsWith(here) || !existsSync(f)) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'text/plain' })
  createReadStream(f).pipe(r)
}).listen(0, '127.0.0.1')
await new Promise((r) => server.once('listening', r))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const port = 9900 + Math.floor(Math.random() * 90), dir = mkdtempSync(join(tmpdir(), 'bake-'))
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' })
let page
for (let i = 0; i < 80 && !page; i++) { await wait(150); page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((x) => x.type === 'page')).catch(() => {}) }
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0
const open = {}
ws.onmessage = (e) => { const m = JSON.parse(e.data); open[m.id]?.(m.result) }
const send = (method, params = {}) => new Promise((r) => { open[++id] = r; ws.send(JSON.stringify({ id, method, params })) })
await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/bake.html` })
await wait(700)
let failed = false
for (const name of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(recipes)) {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: `bake('${name}')`, awaitPromise: true, returnByValue: true })
  if (exceptionDetails) { console.error(name, exceptionDetails.exception?.description ?? exceptionDetails.text); failed = true; continue }
  const out = join(web, 'public/scenes', name), src = join(web, 'src/scenes', name)
  mkdirSync(out, { recursive: true }); mkdirSync(src, { recursive: true })
  let size = 0
  for (const [n, data] of Object.entries(result.value.files)) { const b = Buffer.from(data, 'base64'); size += b.length; writeFileSync(join(out, `${n}.webp`), b) }
  writeFileSync(join(src, 'scene.json'), JSON.stringify(result.value.info))
  console.log(name, Math.round(size / 1024), 'KB')
}
ws.close(); chrome.kill(); server.close(); await wait(400)
rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
process.exit(failed ? 1 : 0)
