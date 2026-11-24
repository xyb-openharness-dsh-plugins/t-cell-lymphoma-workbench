import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeApiBase, validateApiBase, buildApiUrl, guardStartupApiBase, detectForm } from '../lib/api-base.js'

test('独立形态 apiBase="" 合法且拼出 /api/bootstrap', () => {
  assert.equal(normalizeApiBase(''), '')
  assert.equal(validateApiBase('').ok, true)
  assert.equal(buildApiUrl('', '/api/bootstrap'), '/api/bootstrap')
  assert.equal(detectForm(''), 'standalone')
})

test('宿主形态 apiBase="/api/t-cell" 合法且拼出 /api/t-cell/api/bootstrap', () => {
  assert.equal(normalizeApiBase('/api/t-cell/'), '/api/t-cell')
  assert.equal(validateApiBase('/api/t-cell').ok, true)
  assert.equal(buildApiUrl('/api/t-cell', '/api/bootstrap'), '/api/t-cell/api/bootstrap')
  assert.equal(detectForm('/api/t-cell'), 'hosted')
})

test('交界处以 /api 结尾必须被拒绝（防止 /api/api）', () => {
  const res = validateApiBase('/api')
  assert.equal(res.ok, false)
  assert.match(res.reason, /\/api\/api/)
  assert.equal(validateApiBase('/t-cell/api').ok, false)
})

test('完整 http URL 必须被拒绝（防止跨源丢认证）', () => {
  const res = validateApiBase('http://127.0.0.1:7859/api/t-cell')
  assert.equal(res.ok, false)
  assert.match(res.reason, /完整 URL/)
})

test('guardStartupApiBase 失败时不抛错，返回可读横幅', () => {
  const res = guardStartupApiBase('/api')
  assert.equal(res.ok, false)
  assert.ok(res.banner && res.banner.title && res.banner.detail)
})
