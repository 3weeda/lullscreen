import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import about from './src/scenes/about.json'
import { strokes, toPath } from './src/shared/letters'

const SITE = 'https://lullscreen.com'
const PAGES = ['', 'privacy/', ...about.map(({ id }) => `${id}/`)]

/** Words in the letters of the clocks, as an SVG. */
const sign = (word: string) => {
  const { thick, lines } = strokes(word, 0, 0, 100)
  const wide = Math.max(...lines.flat().map(([x]) => Math.abs(x))) + thick / 2
  const path = lines.map((l) => toPath(l, (x, z) => [x, -z])).join('')
  const box = [-wide, -50, 2 * wide, 100].map((n) => n.toFixed(1)).join(' ')
  return `<svg class="sign" viewBox="${box}" aria-hidden="true"><path d="${path}" stroke-width="${thick}" /></svg>`
}

const card = ({ id, name, about }: (typeof import('./src/scenes/about.json'))[number]) => `
  <li>
    <a href="/${id}/">
      <img src="/src/home/pictures/${id}.webp" width="1120" height="630" alt="" loading="lazy" />
      <strong>${name}</strong>
      <span>${about}</span>
    </a>
  </li>`

/** What a page says about itself when somebody shares its address. */
const shared = (path: string, title: string, text: string, picture: string) => `
    <link rel="canonical" href="${SITE}/${path}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${SITE}/${path}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${text}" />
    <meta property="og:image" content="${SITE}/share/${picture}.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
  </head>`

/** The home page's lists and signs, and a page with its own address for each scene. */
const site = (): Plugin => ({
  name: 'site',
  transformIndexHtml: {
    order: 'pre',
    handler: (html, { path }) => {
      const page = html
        .replace(/<!-- sign (\w+) -->/g, (_, word) => sign(word))
        .replace(/<!-- scenes (\w+) -->/g, (_, when) =>
          about
            .filter((s) => s.when === when)
            .map(card)
            .join(''),
        )
        .replace('<!-- options -->', () =>
          about.map(({ id, name }) => `<option value="${id}">${name}</option>`).join(''),
        )
      return path === '/index.html'
        ? page.replace(
            '</head>',
            shared('', 'Lullscreen', 'Calm full-screen scenes with a real clock.', 'rooftop'),
          )
        : page
    },
  },
  configureServer: ({ middlewares }) => {
    middlewares.use((req, _, next) => {
      const [, id, rest] = /^\/([\w-]+)\/?(\?.*)?$/.exec(req.url ?? '') ?? []
      if (about.some((s) => s.id === id)) req.url = `/scene.html${rest ?? ''}`
      next()
    })
  },
  closeBundle() {
    const page = readFileSync('dist/scene.html', 'utf8')
    mkdirSync('dist/share', { recursive: true })
    for (const { id, name, about: text } of about) {
      const title = `${name} | Lullscreen`
      mkdirSync(`dist/${id}`, { recursive: true })
      writeFileSync(
        `dist/${id}/index.html`,
        page
          .replace(/<title>.*<\/title>/, `<title>${title}</title>`)
          .replace(/(name="description" content=")[^"]*/, `$1${text}`)
          .replace('</head>', shared(`${id}/`, title, text, id)),
      )
      copyFileSync(`src/home/share/${id}.jpg`, `dist/share/${id}.jpg`)
    }
    rmSync('dist/scene.html')
    for (const f of ['robots.txt', '_headers', '404.html']) copyFileSync(`site/${f}`, `dist/${f}`)
    writeFileSync(
      'dist/sitemap.xml',
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map((p) => `<url><loc>${SITE}/${p}</loc></url>`).join('\n')}\n</urlset>\n`,
    )
  },
})

const extension = (): Plugin => ({
  name: 'extension',
  transformIndexHtml: (html) =>
    html
      .replace(/<title>.*<\/title>/, '<title>New Tab</title>')
      .replace(/<a class="home"[\s\S]*?<\/a>/, ''),
  closeBundle() {
    for (const f of ['manifest.json', ...[16, 32, 48, 128].map((n) => `icon-${n}.png`)])
      copyFileSync(`extension/${f}`, `dist-extension/${f}`)
  },
})

// `--mode extension` builds the page of a scene as a Chrome extension for the new tab
export default defineConfig(({ mode }) =>
  mode === 'extension'
    ? {
        base: './',
        build: { outDir: 'dist-extension', rollupOptions: { input: 'scene.html' } },
        plugins: [extension()],
      }
    : {
        build: { rollupOptions: { input: ['index.html', 'scene.html', 'privacy/index.html'] } },
        plugins: [site()],
      },
)
