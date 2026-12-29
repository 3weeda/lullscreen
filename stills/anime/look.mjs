// node look.mjs <out folder> <names...>: the repaired pictures, to look at
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { createReadStream, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
const here = import.meta.dirname, T = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' }, wait = (ms) => new Promise((r) => setTimeout(r, ms))
const server = createServer((q, r) => { const f = join(here, new URL(q.url, 'http://x').pathname); if (!f.startsWith(here) || !existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': T[extname(f)] ?? 'text/plain' }); createReadStream(f).pipe(r) }).listen(0, '127.0.0.1')
await new Promise((r) => server.once('listening', r))
const port = 9800 + Math.floor(Math.random() * 90), dir = mkdtempSync(join(tmpdir(), 'look-'))
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', `http://127.0.0.1:${server.address().port}/bake.html`], { stdio: 'ignore' })
let page
for (let i = 0; i < 80 && !page; i++) { await wait(150); page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((x) => x.type === 'page' && x.title === 'ready')).catch(() => {}) }
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const open = {}; ws.onmessage = (e) => { const m = JSON.parse(e.data); open[m.id]?.(m.result) }
const [out, ...names] = process.argv.slice(2)
for (const n of names) { const { result, exceptionDetails: x } = await new Promise((r) => { open[++id] = r; ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: `look('${n}')`, awaitPromise: true, returnByValue: true } })) }); if (x) console.log(n, x.exception?.description); else writeFileSync(join(out, `${n}.png`), Buffer.from(result.value.split(',')[1], 'base64')) }
ws.close(); chrome.kill(); server.close(); await wait(400); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); process.exit()
