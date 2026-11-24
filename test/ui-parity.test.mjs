import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { FILES, expected, SRC, OUT, assertHtmlIntegrity, assertCodeIntegrity } from '../scripts/migrate-public.mjs'

test('public/ 全部 10 个文件与 prototypes/v0.1 定点移植产物逐字符一致', () => {
  for (const f of FILES) {
    const pub = readFileSync(join(OUT, f), 'utf8')
    assert.equal(pub, expected(f), `public/${f} 与原型定点移植不一致`)
  }
})

test('public/style.css、demo-data.js、primer-data.js、trial-match.js 与原型逐字节相同', () => {
  for (const f of ['style.css', 'demo-data.js', 'primer-data.js', 'primer.js', 'primer.css', 'page-view.js', 'page-view.css', 'trial-match.js']) {
    const a = readFileSync(join(SRC, f))
    const b = readFileSync(join(OUT, f))
    assert.equal(a.equals(b), true, `public/${f} 逐字节不一致`)
  }
})

test('assertHtmlIntegrity 与 assertCodeIntegrity 反向验红有效', () => {
  assert.throws(() => assertHtmlIntegrity('<link rel="stylesheet" href="a.css><div>'), /HTML 完整性失败/)
  assert.throws(() => assertCodeIntegrity('function $(s){}', ['function $$(s){}']), /\$\$\( 数量不符/)
})

test('public/index.html 走 __VERSION_DISPLAY__ / __BUILD_DATE__ 占位符约定', () => {
  const html = readFileSync(join(OUT, 'index.html'), 'utf8')
  assert.ok(html.includes('__VERSION_DISPLAY__'))
  assert.ok(html.includes('__BUILD_DATE__'))
  assert.ok(!/v0\.1\.0/.test(html))
})
