import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { Workbench } from '../dsh/workbench.js'
import { createHandler, serveStandalone, resolveStatic, checkDataDir, injectTokens } from '../dsh/server.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const PUBLIC = join(ROOT, 'public')

async function startTestServer() {
  const dir = mkdtempSync(join(tmpdir(), 'tcell-http-'))
  const wb = new Workbench({ root: dir })
  wb.open()
  const handler = createHandler({
    apiBase: '',
    publicDir: PUBLIC,
    services: {
      version: '0.1.0',
      displayVersion: 'v0.1.0',
      buildDate: '2026-11-23',
      capabilities: ['bootstrap', 'health', 'data-root', 'subjects', 'records', 'trials'],
      bootstrap: () => wb.bootstrap(),
      trialMatch: (kw) => wb.trialMatch(kw),
      dataRoot: () => wb.dataRoot,
      setDataRoot: (d) => wb.setDataRoot(d),
      listSubjects: () => wb.listSubjects(),
      createSubject: (i) => wb.createSubject(i),
      deleteSubject: (k) => wb.deleteSubject(k),
      addRecord: (i) => wb.addRecord(i),
    },
  })
  const server = await serveStandalone({ port: 0, handler })
  const port = server.address().port
  return {
    base: `http://127.0.0.1:${port}`,
    dir,
    close: () => new Promise((r) => { wb.close(); server.close(() => { rmSync(dir, { recursive: true, force: true }); r() }) }),
  }
}

test('GET /api/health 与 /api/bootstrap 返回 200 与完整档案', async () => {
  const srv = await startTestServer()
  try {
    const h = await fetch(srv.base + '/api/health').then((r) => r.json())
    assert.equal(h.ok, true)
    assert.equal(h.version, '0.1.0')
    const b = await fetch(srv.base + '/api/bootstrap').then((r) => r.json())
    assert.equal(b.profiles.length, 2)
    assert.equal(b.METRIC_DEFS.length, 8)
  } finally {
    await srv.close()
  }
})

test('GET /api/trials 返回 326 条真实 T 细胞淋巴瘤快照结果', async () => {
  const srv = await startTestServer()
  try {
    const res = await fetch(srv.base + '/api/trials?keyword=lymphoma').then((r) => r.json())
    assert.equal(res.available, true)
    assert.equal(res.total, 326)
    assert.ok(res.records.length > 0)
  } finally {
    await srv.close()
  }
})

test('POST /api/subjects 新建真实档案并持久化，DELETE 可删真实档案', async () => {
  const srv = await startTestServer()
  try {
    const created = await fetch(srv.base + '/api/subjects', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: '王女士', meta: '术后随访' }),
    }).then((r) => r.json())
    assert.ok(created.profileKey)
    const list = await fetch(srv.base + '/api/subjects').then((r) => r.json())
    assert.equal(list.records.length, 3)

    const del = await fetch(srv.base + '/api/subjects?profileKey=' + encodeURIComponent(created.profileKey), {
      method: 'DELETE',
    }).then((r) => r.json())
    assert.equal(del.deleted, created.profileKey)
  } finally {
    await srv.close()
  }
})

test('POST /api/records 写入新化验记录并在下一次 bootstrap 中返回', async () => {
  const srv = await startTestServer()
  try {
    const res = await fetch(srv.base + '/api/records', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        kind: 'lab',
        profileKey: 'lin_yu',
        payload: { metricKey: 'EBV_DNA_LOG', date: '2026-11-23', value: 0.8, unit: 'ng/mL' },
      }),
    }).then((r) => r.json())
    assert.equal(res.ok, true)
    const boot = await fetch(srv.base + '/api/bootstrap').then((r) => r.json())
    assert.ok(boot.profiles[0].labs.some((l) => l.date === '2026-11-23' && l.value === 0.8))
  } finally {
    await srv.close()
  }
})

test('checkDataDir 严格拒绝主目录、桌面、下载根目录与 /tmp', () => {
  assert.equal(checkDataDir('/Users/alice').ok, false)
  assert.equal(checkDataDir('/Users/alice/Desktop').ok, false)
  assert.equal(checkDataDir('/Users/alice/Downloads').ok, false)
  assert.equal(checkDataDir('/tmp/tcell').ok, false)
  assert.equal(checkDataDir('/Users/alice/Documents/tcell-data').ok, true)
})

test('resolveStatic 拦截路径穿越（../ 与空字节），允许合法静态资源', () => {
  assert.equal(resolveStatic(PUBLIC, '/../../package.json'), null)
  assert.equal(resolveStatic(PUBLIC, '/index.html\0.png'), null)
  assert.ok(resolveStatic(PUBLIC, '/index.html')?.endsWith('index.html'))
})

test('GET / 注入 __VERSION_DISPLAY__ / __BUILD_DATE__ 占位符且无残留令牌', async () => {
  const srv = await startTestServer()
  try {
    const html = await fetch(srv.base + '/').then((r) => r.text())
    assert.ok(html.includes('v0.1.0'))
    assert.ok(!html.includes('__VERSION_DISPLAY__'))
    assert.ok(!html.includes('__BUILD_DATE__'))
    const sample = injectTokens('a=__API_BASE__ v=__VERSION_DISPLAY__', { apiBase: '/api/tcell', displayVersion: 'v0.1.0' })
    assert.equal(sample, 'a=/api/tcell v=v0.1.0')
  } finally {
    await srv.close()
  }
})
