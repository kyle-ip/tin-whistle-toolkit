import { defineConfig } from 'vite'
import { resolve, dirname } from 'node:path'
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))

// GitHub project Pages lives under /<repo>/; local/dev stays at /.
const pagesBase = '/tin-whistle-toolkit/'
const base =
  process.env.BASE_PATH ||
  (process.env.npm_lifecycle_event === 'build:pages' ? pagesBase : '/')

const tuneInput = Object.fromEntries(
  readdirSync(resolve(root, 'tunes'))
    .filter((name) => name.endsWith('.html'))
    .map((name) => {
      const id = name.replace(/\.html$/, '')
      return [`tune-${id}`, resolve(root, 'tunes', name)]
    })
)

export default defineConfig({
  base,
  worker: {
    format: 'es',
  },
  optimizeDeps: {
    exclude: ['@spotify/basic-pitch'],
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        resources: resolve(root, 'resources.html'),
        practice: resolve(root, 'practice.html'),
        ...tuneInput,
      },
    },
  },
})
