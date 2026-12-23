import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { buildOfflineBundle } from './build.mjs'

test('build includes lazy chunks and install icons in a versioned offline shell', () => {
  const dir = mkdtempSync(join(tmpdir(), 'anestezi-pwa-test-'))
  try {
    mkdirSync(join(dir, 'assets'))
    writeFileSync(join(dir, 'index.html'), '<main>app</main>')
    writeFileSync(join(dir, 'assets', 'lazy.js'), 'export const value = 1')
    const first = buildOfflineBundle(dir)
    assert.ok(first.urls.includes('assets/lazy.js'))
    assert.ok(first.urls.includes('icons/icon-192.png'))
    const png = readFileSync(join(dir, 'icons', 'icon-512.png'))
    assert.equal(png.readUInt32BE(16), 512)
    assert.equal(png.readUInt32BE(20), 512)
    assert.equal(buildOfflineBundle(dir).version, first.version)
    writeFileSync(join(dir, 'assets', 'lazy.js'), 'export const value = 2')
    assert.notEqual(buildOfflineBundle(dir).version, first.version)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('worker serves cached navigation and lazy assets without a network', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'anestezi-worker-test-'))
  try {
    writeFileSync(join(dir, 'index.html'), 'shell')
    writeFileSync(join(dir, 'lazy.js'), 'chunk')
    buildOfflineBundle(dir)
    const worker = readFileSync(join(dir, 'sw.js'), 'utf8')
    const scope = 'https://example.test/tablet/'
    const handlers = {}, stores = new Map()
    let claimed = false, skipped = false
    const caches = {
      async open(name) {
        if (!stores.has(name)) stores.set(name, new Map())
        const entries = stores.get(name)
        return {
          async addAll(urls) { urls.forEach((url) => entries.set(url, 'cached:' + url)) },
          async match(request) { return entries.get(typeof request === 'string' ? request : request.url) },
        }
      },
      async keys() { return [...stores.keys()] },
      async delete(name) { return stores.delete(name) },
    }
    const self = {
      registration: { scope },
      clients: { async claim() { claimed = true } },
      skipWaiting() { skipped = true },
      addEventListener(name, handler) { handlers[name] = handler },
    }
    runInNewContext(worker, { self, caches, URL, fetch() { throw Error('offline') } })
    const lifecycle = async (name) => {
      let pending
      handlers[name]({ waitUntil(promise) { pending = promise } })
      await pending
    }
    await lifecycle('install')
    await lifecycle('activate')
    assert.equal(claimed, true)
    assert.equal(skipped, false)
    const request = async (url, mode) => {
      let response
      handlers.fetch({ request: { url, mode, method: 'GET' }, respondWith(promise) { response = promise } })
      return response
    }
    assert.equal(await request(scope, 'navigate'), 'cached:' + scope + 'index.html')
    assert.equal(await request(scope + 'lazy.js', 'cors'), 'cached:' + scope + 'lazy.js')
    handlers.message({ data: 'ACTIVATE_UPDATE' })
    assert.equal(skipped, true)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
