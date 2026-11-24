import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { version, displayVersion } from '../lib/version.js'
import { PANEL, AGENT_PANE, assertPanelConfig } from '../lib/layout.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

test('VERSION、package.json、lib/version.js 与 prototypes/v0.1/app.js 版本四处同源', () => {
  const vFile = readFileSync(join(ROOT, 'VERSION'), 'utf8').trim()
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
  const appJs = readFileSync(join(ROOT, 'prototypes/v0.1/app.js'), 'utf8')
  assert.equal(pkg.version, vFile)
  assert.equal(version, vFile)
  assert.equal(displayVersion, `v${vFile}`)
  assert.ok(appJs.includes(`version: 'v${vFile}'`))
})

test('PANEL 面板参数通过 assertPanelConfig（customFrame:true + 0.65/0.35 互补）', () => {
  assert.equal(assertPanelConfig(PANEL), true)
  assert.equal(PANEL.customFrame, true)
  assert.equal(PANEL.businessSide, 'left')
  assert.equal(PANEL.businessWidth, 0.65)
  assert.equal(AGENT_PANE.default, 0.35)
  assert.equal(AGENT_PANE.min, 0.25)
  assert.equal(AGENT_PANE.max, 0.45)
})

test('assertPanelConfig 对越界 businessWidth 必须抛错', () => {
  assert.throws(() => assertPanelConfig({ businessSide: 'left', businessWidth: 0.8 }), /0\.25–0\.7/)
})

test('lib/client.js 正确注入 __PANEL_LAYOUT__、__AGENT_PANE__ 与 __VERSION__ 且含模块 id', () => {
  const client = readFileSync(join(ROOT, 'lib/client.js'), 'utf8')
  assert.ok(client.includes('"@xyb-community/t-cell-lymphoma-workbench"'))
  assert.ok(client.includes('"customFrame":true'))
  assert.ok(client.includes('"businessWidth":0.65'))
  assert.ok(client.includes('--dsh-frame-leading-clearance'))
})
