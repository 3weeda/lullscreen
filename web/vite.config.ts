import { copyFileSync } from 'node:fs'
import { defineConfig } from 'vite'

// `--mode extension` builds the same page as a Chrome extension for the new tab
export default defineConfig(({ mode }) =>
  mode === 'extension'
    ? {
        base: './',
        build: { outDir: 'dist-extension' },
        plugins: [
          {
            name: 'extension',
            transformIndexHtml: (html) =>
              html.replace(/<title>.*<\/title>/, '<title>New Tab</title>'),
            closeBundle() {
              for (const f of ['manifest.json', ...[16, 32, 48, 128].map((n) => `icon-${n}.png`)])
                copyFileSync(`extension/${f}`, `dist-extension/${f}`)
            },
          },
        ],
      }
    : {},
)
