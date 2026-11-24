import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, bootstrapForExit, addRecord, readDerivedStatus } from '../lib/db.mjs'
import { filterPublicRecords } from '../lib/privacy.mjs'

test('filterPublicRecords 严格过滤 private 与 is_private', () => {
  const rows = [
    { id: 1, body: '公开化验', private: false },
    { id: 2, body: '私密随笔', private: true },
    { id: 3, body: '数据库私密行', is_private: 1 },
  ]
  const pub = filterPublicRecords(rows)
  assert.equal(pub.length, 1)
  assert.equal(pub[0].id, 1)
})

test('三出口（dashboard / export / ai）均强制隔离私密记录', () => {
  const db = openStore(':memory:')
  seedDemoData(db)
  addRecord(db, { kind: 'lab', profileKey: 'lin_yu', payload: { metricKey: 'EBV_DNA_LOG', date: '2026-11-22', value: 180 }, private: true })

  for (const exit of ['dashboard', 'export', 'ai']) {
    const b = bootstrapForExit(db, exit)
    for (const p of b.profiles) {
      assert.equal(p.feelings.length, 0, `${exit} 出口不得含私密感受`)
      assert.ok(p.labs.every((l) => !l.private), `${exit} 出口不得含私密化验`)
    }
  }
  const st = readDerivedStatus(db, 'zhou_min', '2026-11-24')
  assert.ok(st.privateCount >= 1)
  assert.equal(st.ebvCleared, true)
  assert.equal(st.ferritinOver500, false)
  closeStore(db)
})
