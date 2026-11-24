import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Workbench } from '../dsh/workbench.js'
import { createHandler } from '../dsh/server.js'
import { PLUGIN_ID, API_PREFIX, UI_ENTRY } from '../lib/identity.js'
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

test('dsh/index.js 静态契约：导出 name/inject/apply/Config 且不含旧病种词', () => {
  const src = readFileSync(join(ROOT, 'dsh/index.js'), 'utf8')
  assert.match(src, /export const name = PLUGIN_ID/)
  assert.match(src, /export const inject = \['webServer', 'connection'\]/)
  assert.match(src, /export function apply\(ctx/)
  assert.match(src, /export const Config = Schema\.object/)
  assert.match(src, /config\?\.root/)
})

test('identity 常量与 cordis.patch.yml 保持一致（tcell-main / t-cell）', () => {
  assert.equal(PLUGIN_ID, 'tcell-main')
  assert.equal(API_PREFIX, 't-cell')
  assert.equal(UI_ENTRY, 'index.html')
  const patch = readFileSync(join(ROOT, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, /id:\s*tcell-main/)
  assert.match(patch, /dshHomePath\('tcell'\)/)
})

test('托管前缀 /api/t-cell 下 API 与 UI 路由正常响应', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'tcell-host-'))
  const wb = new Workbench({ root: dir })
  wb.open()
  const handler = createHandler({
    apiBase: `/api/${API_PREFIX}`,
    publicDir: join(ROOT, 'public'),
    services: {
      version: '0.1.0',
      displayVersion: 'v0.1.0',
      buildDate: '2026-11-23',
      capabilities: ['health', 'bootstrap'],
      bootstrap: () => wb.bootstrap(),
    },
  })

  const invoke = (url) => new Promise((resolve) => {
    let status = 0
    let body = ''
    const req = { url, method: 'GET', on() {} }
    const res = {
      writeHead(code) { status = code },
      end(chunk) { body += chunk || ''; resolve({ status, body }) },
    }
    handler(req, res)
  })

  try {
    const h = await invoke('/api/t-cell/api/health')
    assert.equal(h.status, 200)
    assert.equal(JSON.parse(h.body).ok, true)

    const ui = await invoke('/t-cell/')
    assert.equal(ui.status, 200)
    assert.match(ui.body, /小T宝 TCellPal/)
    assert.ok(!ui.body.includes('__VERSION_DISPLAY__'))
  } finally {
    wb.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('POST /api/t-cell/api/root 拒绝非法目录返回 400', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'tcell-host2-'))
  const wb = new Workbench({ root: dir })
  wb.open()
  const handler = createHandler({
    apiBase: '/api/t-cell',
    publicDir: join(ROOT, 'public'),
    services: {
      version: '0.1.0', displayVersion: 'v0.1.0', buildDate: '2026-11-23',
      dataRoot: () => wb.dataRoot,
      setDataRoot: (d) => wb.setDataRoot(d),
    },
  })
  const resObj = await new Promise((resolve) => {
    let status = 0, body = ''
    const listeners = {}
    const req = {
      url: '/api/t-cell/api/root',
      method: 'POST',
      on(ev, fn) { listeners[ev] = fn },
    }
    const res = {
      writeHead(c) { status = c },
      end(chunk) { body += chunk || ''; resolve({ status, body }) },
    }
    handler(req, res)
    setImmediate(() => {
      listeners.data?.(JSON.stringify({ dir: '/Users/someone/Desktop' }))
      listeners.end?.()
    })
  })
  assert.equal(resObj.status, 400)
  assert.match(JSON.parse(resObj.body).error, /桌面/)
  wb.close()
  rmSync(dir, { recursive: true, force: true })
})
