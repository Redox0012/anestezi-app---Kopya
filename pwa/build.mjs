import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { makeIcon } from './icon.mjs'

const templatePath = fileURLToPath(new URL('./worker-template.txt', import.meta.url))
const listFiles = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name)
  return entry.isDirectory() ? listFiles(path) : [path]
})

export function buildOfflineBundle(outDir) {
  const icons = join(outDir, 'icons')
  mkdirSync(icons, { recursive: true })
  writeFileSync(join(icons, 'icon-192.png'), makeIcon(192))
  const large = makeIcon(512)
  writeFileSync(join(icons, 'icon-512.png'), large)
  writeFileSync(join(icons, 'icon-maskable-512.png'), large)
  const files = listFiles(outDir)
    .map((path) => [relative(outDir, path).split(sep).join('/'), path])
    .filter(([name]) => name !== 'sw.js')
    .sort(([a], [b]) => a.localeCompare(b))
  if (!files.some(([name]) => name === 'index.html')) throw new Error('PWA için index.html bulunamadı.')
  const hash = createHash('sha256')
  for (const [name, path] of files) hash.update(name).update(readFileSync(path))
  const version = hash.digest('hex').slice(0, 16)
  const urls = files.map(([name]) => name.split('/').map(encodeURIComponent).join('/'))
  const worker = readFileSync(templatePath, 'utf8')
    .replace('__FILES__', JSON.stringify(urls))
    .replace('__VERSION__', JSON.stringify(version))
  writeFileSync(join(outDir, 'sw.js'), worker)
  return { version, urls }
}

export function offlineApp() {
  let outDir, write
  return {
    name: 'anestezi-offline-app',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
      write = config.build.write !== false
    },
    closeBundle() {
      if (write) buildOfflineBundle(outDir)
    },
  }
}
