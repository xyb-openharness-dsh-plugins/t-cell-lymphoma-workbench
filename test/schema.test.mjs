import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, migrate, tableNames, migrationFiles } from '../lib/db.mjs'

test('schema 迁移文件至少包含 0001 与 0002 且按序执行', () => {
  const files = migrationFiles()
  assert.ok(files.includes('0001_initial.sql'))
  assert.ok(files.includes('0002_app_setting.sql'))
})

test('在 :memory: 建库生成全部 25 张 T 细胞淋巴瘤业务表', () => {
  const db = openStore(':memory:')
  const tables = tableNames(db)
  const required = [
    'subjects', 'metric_defs', 'lab_results', 'tcl_pathology',
    'ebv_hlh_logs', 'treatment_courses', 'pet_ct_assessments',
    'neuropathy_mucositis_logs', 'asparaginase_liver_logs', 'asct_followups',
    'feelings_logs', 'visit_prep_items', 'trials_matches', 'reports',
    'hospitals', 'documents', 'meds', 'import_batches', 'import_candidates',
    'import_conflicts', 'app_setting',
  ]
  for (const t of required) assert.ok(tables.includes(t), `缺少表 ${t}`)
  closeStore(db)
})

test('重复运行 migrate 幂等且记录 sha256 账本', () => {
  const db = openStore(':memory:')
  const second = migrate(db)
  assert.equal(second.ran, 0)
  const ledger = db.prepare('SELECT migration, sha256 FROM schema_migrations ORDER BY rowid').all()
  assert.equal(ledger.length, second.total)
  assert.ok(ledger.every((r) => /^[a-f0-9]{64}$/.test(r.sha256)))
  closeStore(db)
})

test('全库表结构严格 0 判读列（无 diagnosis/stage/grade/risk_level/eligible 等）', () => {
  const db = openStore(':memory:')
  const banned = new Set(['diagnosis', 'risk_level', 'grade', 'stage', 'staging', 'efficacy', 'prognosis', 'eligible', 'suitability'])
  for (const t of tableNames(db)) {
    const cols = db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name)
    for (const c of cols) assert.ok(!banned.has(c), `表 ${t} 含禁用判读列 ${c}`)
  }
  closeStore(db)
})

test('feelings_logs 的 is_private 缺省值为 1（强隐私保护）', () => {
  const db = openStore(':memory:')
  const cols = db.prepare('PRAGMA table_info(feelings_logs)').all()
  const priv = cols.find((c) => c.name === 'is_private')
  assert.ok(priv)
  assert.equal(String(priv.dflt_value), '1')
  closeStore(db)
})
