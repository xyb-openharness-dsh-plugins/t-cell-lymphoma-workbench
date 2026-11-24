import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import {
  openStore, closeStore, tableNames, seedDemoData,
  readBootstrap, createSubject, deleteSubject, addRecord, saveHospital,
} from '../lib/db.mjs'

test('openStore 建全 25 张 T 细胞淋巴瘤业务表且含 A/B 演示档案', () => {
  const db = openStore(':memory:')
  const tables = tableNames(db)
  assert.equal(tables.length, 25)
  assert.ok(tables.includes('tcl_pathology'))
  assert.ok(tables.includes('ebv_hlh_logs'))
  assert.ok(tables.includes('pet_ct_assessments'))
  assert.ok(tables.includes('neuropathy_mucositis_logs'))
  assert.ok(tables.includes('asparaginase_liver_logs'))
  assert.ok(tables.includes('asct_followups'))

  const seeded = seedDemoData(db)
  assert.equal(seeded.skipped, false)
  assert.equal(seeded.profiles, 2)

  const b = readBootstrap(db)
  assert.equal(b.profiles.length, 2)
  assert.equal(b.METRIC_DEFS.length, 8)
  assert.equal(b.profiles[0].id, 'lin_yu')
  assert.equal(b.profiles[1].id, 'zhou_min')
  closeStore(db)
})

test('createSubject 写入 is_demo=0 真实档案且支持删除（演示档案不可删）', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tcell-db-'))
  try {
    const db = openStore(join(dir, 'test.sqlite'))
    seedDemoData(db)
    const created = createSubject(db, { name: '测试患者甲', ageYears: 45, meta: 'PTCL-NOS' })
    assert.equal(created.isDemo, false)
    assert.equal(created.records.length, 3)

    const cantDel = deleteSubject(db, 'lin_yu')
    assert.equal(cantDel.deleted, null)

    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.deleted, created.profileKey)
    assert.equal(del.records.length, 2)
    closeStore(db)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('addRecord 支持化验、治疗事件、EBV/HLH、PET-CT、神经黏膜、肝功凝血、ASCT 与私密感受落库 SQLite', () => {
  const db = openStore(':memory:')
  seedDemoData(db)
  const created = createSubject(db, { name: '李明', meta: '随访' })
  const k = created.profileKey

  assert.equal(addRecord(db, { kind: 'lab', profileKey: k, payload: { metricKey: 'EBV_DNA_LOG', date: '2026-11-20', value: 2.1, unit: 'log10 cp/mL' } }).ok, true)
  assert.equal(addRecord(db, { kind: 'treatment', profileKey: k, payload: { startDate: '2026-11-21', courseKind: 'chemo', title: 'BV+CHP 第 1 周期', regimenText: 'q21d' } }).ok, true)
  assert.equal(addRecord(db, { kind: 'ebv_hlh', profileKey: k, payload: { loggedOn: '2026-11-21', ebvDnaLog: 2.1, ferritinNgMl: 310 } }).ok, true)
  assert.equal(addRecord(db, { kind: 'pet_ct', profileKey: k, payload: { scannedOn: '2026-11-21', scanPurpose: '中期评估', suvMax: 2.8, targetLesionSummary: 'Deauville 2 分' } }).ok, true)
  assert.equal(addRecord(db, { kind: 'neuro_mucositis', profileKey: k, payload: { loggedOn: '2026-11-21', pnLevel: 1, mucositisLevel: 0 } }).ok, true)
  assert.equal(addRecord(db, { kind: 'asp_liver', profileKey: k, payload: { loggedOn: '2026-11-21', altUL: 38, fibrinogenGL: 2.5 } }).ok, true)
  assert.equal(addRecord(db, { kind: 'asct', profileKey: k, payload: { loggedOn: '2026-11-21', milestoneKind: '动员采集' } }).ok, true)
  assert.equal(addRecord(db, { kind: 'feelings', profileKey: k, payload: { body: '担心复查结果' }, private: true }).ok, true)
  assert.equal(saveHospital(db, { profileKey: k, name: '血液专科医院', dept: '淋巴瘤科' }).ok, true)

  const b = readBootstrap(db)
  const p = b.profiles.find((x) => x.id === k)
  assert.equal(p.labs.length, 1)
  assert.equal(p.treatments.length, 1)
  assert.equal(p.ebvHlhLogs.length, 1)
  assert.equal(p.petCtLogs.length, 1)
  assert.equal(p.neuroMucositisLogs.length, 1)
  assert.equal(p.aspLiverLogs.length, 1)
  assert.equal(p.asctFollowups.length, 1)
  assert.equal(p.feelings.length, 1)
  assert.equal(p.feelings[0].private, true)
  assert.equal(p.hospitals.length, 1)
  closeStore(db)
})
