#!/usr/bin/env node
/**
 * fetch-tcell-trials-2026.mjs
 *
 * 从 ClinicalTrials.gov API v2 拉取真实 T 细胞淋巴瘤（T-Cell Lymphoma / PTCL / ENKTL / ALCL / AITL）
 * 临床试验快照，生成：
 *   - research/tcell/trials.jsonl
 *   - research/tcell/trials.sqlite
 *   - research/tcell/manifest.json
 *   - research/tcell/SUMMARY.md
 *   - research/trials-snapshot.json
 *
 * 用法：node scripts/fetch-tcell-trials-2026.mjs
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = join(ROOT, 'research', 'tcell')
const SNAPSHOT_JSON = join(ROOT, 'research', 'trials-snapshot.json')

const SNAPSHOT_DATE = new Date().toISOString().slice(0, 10)
const RETRIEVED_AT = new Date().toISOString()

const QUERIES = [
  { id: 'ctgov-tcl', query: 'T-Cell Lymphoma', pageSize: 100 },
  { id: 'ctgov-ptcl', query: 'Peripheral T-Cell Lymphoma', pageSize: 100 },
  { id: 'ctgov-enktl', query: 'Extranodal NK/T-Cell Lymphoma', pageSize: 100 },
  { id: 'ctgov-alcl', query: 'Anaplastic Large Cell Lymphoma', pageSize: 100 },
  { id: 'ctgov-aitl', query: 'Angioimmunoblastic T-Cell Lymphoma', pageSize: 100 },
]

function sha256File(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex')
}

async function fetchQuery({ id, query, pageSize }) {
  const url = new URL('https://clinicaltrials.gov/api/v2/studies')
  url.searchParams.set('query.cond', query)
  url.searchParams.set('pageSize', String(pageSize))
  url.searchParams.set('countTotal', 'true')

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json', 'User-Agent': 'TCellPal-Workbench/0.1.0' },
  })
  if (!res.ok) {
    throw new Error(`ClinicalTrials.gov API v2 HTTP ${res.status} for "${query}"`)
  }
  const data = await res.json()
  return {
    id,
    query,
    totalCount: Number(data.totalCount ?? (data.studies?.length || 0)),
    studies: Array.isArray(data.studies) ? data.studies : [],
  }
}

function normalizeStudy(study, matchedQueries) {
  const p = study.protocolSection || {}
  const idMod = p.identificationModule || {}
  const statusMod = p.statusModule || {}
  const designMod = p.designModule || {}
  const sponsorMod = p.sponsorCollaboratorsModule || {}
  const condMod = p.conditionsModule || {}
  const armsMod = p.armsInterventionsModule || {}
  const eligMod = p.eligibilityModule || {}
  const locMod = p.contactsLocationsModule || {}
  const descMod = p.descriptionModule || {}

  const nctId = idMod.nctId
  if (!nctId) return null

  const title = idMod.briefTitle || idMod.officialTitle || nctId
  const studyType = designMod.studyType || 'UNKNOWN'
  const leadSponsor = sponsorMod.leadSponsor?.name || null
  const collaborators = (sponsorMod.collaborators || []).map((c) => c.name).filter(Boolean)
  const sponsors = [leadSponsor, ...collaborators].filter(Boolean)

  const secondaryIds = (idMod.secondaryIdInfos || []).map((s) => s.id).filter(Boolean)
  const registryNumbers = [nctId, ...secondaryIds]

  const dates = {
    startDate: statusMod.startDateStruct?.date || null,
    primaryCompletionDate: statusMod.primaryCompletionDateStruct?.date || null,
    completionDate: statusMod.completionDateStruct?.date || null,
    lastUpdatePostDate: statusMod.lastUpdatePostDateStruct?.date || null,
  }

  const overallStatus = statusMod.overallStatus || 'UNKNOWN'
  const phases = Array.isArray(designMod.phases) ? designMod.phases : []
  const conditions = Array.isArray(condMod.conditions) ? condMod.conditions : []
  const interventions = (armsMod.interventions || []).map((iv) => ({
    type: iv.type || null,
    name: iv.name || null,
  }))
  const locations = (locMod.locations || []).slice(0, 20).map((loc) => ({
    facility: loc.facility || null,
    city: loc.city || null,
    country: loc.country || null,
    status: loc.status || null,
  }))
  const countries = [...new Set((locMod.locations || []).map((l) => l.country).filter(Boolean))]

  const statusNote = [
    overallStatus,
    phases.length ? phases.join('/') : null,
    matchedQueries.join(','),
  ].filter(Boolean).join(' | ')

  return {
    // check-trial-snapshot.mjs 校验的核心 12 字段
    recordId: nctId,
    mergedSources: ['clinicaltrials.gov'],
    sourceId: 'clinicaltrials.gov',
    title,
    studyType,
    sponsor: sponsors,
    registryNumbers,
    dates,
    sourceUrl: `https://clinicaltrials.gov/study/${nctId}`,
    retrievedAt: RETRIEVED_AT,
    statusNote,
    snapshotDate: SNAPSHOT_DATE,
    // 扩展检索字段（供前端/匹配引擎使用）
    nctId,
    briefTitle: idMod.briefTitle || title,
    officialTitle: idMod.officialTitle || null,
    overallStatus,
    phases,
    conditions,
    interventions,
    countries,
    locations,
    briefSummary: descMod.briefSummary || null,
    eligibility: {
      criteria: eligMod.eligibilityCriteria || null,
      sex: eligMod.sex || 'ALL',
      minimumAge: eligMod.minimumAge || null,
      maximumAge: eligMod.maximumAge || null,
      healthyVolunteers: eligMod.healthyVolunteers ?? null,
    },
    matchedQueries,
  }
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true })

  const studyMap = new Map()
  const queryMatches = new Map()
  const sourceStatuses = []

  for (const q of QUERIES) {
    console.log(`Fetching "${q.query}" ...`)
    const res = await fetchQuery(q)
    console.log(`  -> returned ${res.studies.length} / totalCount=${res.totalCount}`)
    sourceStatuses.push({
      query: q.query,
      source_id: q.id,
      state: 'ok',
      total_count: res.totalCount,
      fetched_count: res.studies.length,
    })
    for (const st of res.studies) {
      const nctId = st?.protocolSection?.identificationModule?.nctId
      if (!nctId) continue
      if (!studyMap.has(nctId)) studyMap.set(nctId, st)
      if (!queryMatches.has(nctId)) queryMatches.set(nctId, [])
      const arr = queryMatches.get(nctId)
      if (!arr.includes(q.query)) arr.push(q.query)
    }
  }

  const records = []
  for (const [nctId, st] of studyMap.entries()) {
    const norm = normalizeStudy(st, queryMatches.get(nctId) || [])
    if (norm) records.push(norm)
  }
  records.sort((a, b) => a.recordId.localeCompare(b.recordId))

  const jsonlPath = join(OUT_DIR, 'trials.jsonl')
  const sqlitePath = join(OUT_DIR, 'trials.sqlite')
  const manifestPath = join(OUT_DIR, 'manifest.json')
  const summaryPath = join(OUT_DIR, 'SUMMARY.md')

  // 1. 写 trials.jsonl
  writeFileSync(jsonlPath, records.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')

  // 2. 写 trials.sqlite
  rmSync(sqlitePath, { force: true })
  const db = new DatabaseSync(sqlitePath)
  db.exec(`
    CREATE TABLE trials (
      record_id TEXT PRIMARY KEY,
      merged_sources TEXT,
      source_id TEXT,
      title TEXT,
      study_type TEXT,
      sponsors TEXT,
      registry_numbers TEXT,
      dates TEXT,
      source_url TEXT,
      retrieved_at TEXT,
      status_note TEXT,
      snapshot_date TEXT,
      overall_status TEXT,
      phases TEXT,
      conditions TEXT,
      interventions TEXT,
      countries TEXT,
      eligibility TEXT
    );
    CREATE TABLE source_statuses (
      query TEXT,
      source_id TEXT,
      state TEXT,
      total_count INTEGER,
      fetched_count INTEGER,
      PRIMARY KEY (query, source_id)
    );
  `)

  const insertTrial = db.prepare(`
    INSERT INTO trials (
      record_id, merged_sources, source_id, title, study_type, sponsors,
      registry_numbers, dates, source_url, retrieved_at, status_note, snapshot_date,
      overall_status, phases, conditions, interventions, countries, eligibility
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  db.exec('BEGIN')
  for (const r of records) {
    insertTrial.run(
      r.recordId,
      JSON.stringify(r.mergedSources),
      r.sourceId,
      r.title,
      r.studyType,
      JSON.stringify(r.sponsor),
      JSON.stringify(r.registryNumbers),
      JSON.stringify(r.dates),
      r.sourceUrl,
      r.retrievedAt,
      r.statusNote,
      r.snapshotDate,
      r.overallStatus,
      JSON.stringify(r.phases),
      JSON.stringify(r.conditions),
      JSON.stringify(r.interventions),
      JSON.stringify(r.countries),
      JSON.stringify(r.eligibility),
    )
  }
  const insertStatus = db.prepare(
    'INSERT INTO source_statuses (query, source_id, state, total_count, fetched_count) VALUES (?, ?, ?, ?, ?)'
  )
  for (const s of sourceStatuses) {
    insertStatus.run(s.query, s.source_id, s.state, s.total_count, s.fetched_count)
  }
  db.exec('COMMIT')
  db.close()

  // 3. 写 manifest.json
  const jsonlSha = sha256File(jsonlPath)
  const sqliteSha = sha256File(sqlitePath)
  const manifest = {
    disease: 'T-Cell Lymphomas',
    diseaseZh: 'T 细胞淋巴瘤',
    source: 'ClinicalTrials.gov API v2',
    snapshotDate: SNAPSHOT_DATE,
    retrievedAt: RETRIEVED_AT,
    recordCount: records.length,
    dbCount: records.length,
    sourceStatusRows: sourceStatuses.length,
    queries: sourceStatuses,
    files: {
      'trials.jsonl': { sha256: jsonlSha },
      'trials.sqlite': { sha256: sqliteSha },
    },
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8')

  // 4. 统计并写 SUMMARY.md
  const byStatus = {}
  const byType = {}
  const byPhase = {}
  for (const r of records) {
    byStatus[r.overallStatus] = (byStatus[r.overallStatus] || 0) + 1
    byType[r.studyType] = (byType[r.studyType] || 0) + 1
    if (!r.phases.length) byPhase['N/A'] = (byPhase['N/A'] || 0) + 1
    for (const ph of r.phases) byPhase[ph] = (byPhase[ph] || 0) + 1
  }

  const summaryLines = [
    '# T 细胞淋巴瘤临床试验快照摘要（ClinicalTrials.gov API v2）',
    '',
    `- **快照日期**：${SNAPSHOT_DATE}`,
    `- **拉取时间（UTC）**：${RETRIEVED_AT}`,
    `- **去重后试验总条数**：${records.length} 条`,
    `- **数据来源**：ClinicalTrials.gov API v2 (\`https://clinicaltrials.gov/api/v2/studies\`)`,
    `- **声明**：本快照仅作登记字段对照与信息整理，**所有登记状态未核实，不代表入组资格，请以官方登记页及主治医生评估为准**。`,
    '',
    '## 检索式与原始命中统计',
    '',
    '| source_id | 检索条件 (`query.cond`) | API totalCount | 本次拉取 | 状态 |',
    '|---|---|---:|---:|---|',
    ...sourceStatuses.map((s) => `| \`${s.source_id}\` | ${s.query} | ${s.total_count} | ${s.fetched_count} | ${s.state} |`),
    '',
    '## 按招募状态分布',
    '',
    '| 状态 | 条数 |',
    '|---|---:|',
    ...Object.entries(byStatus).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} |`),
    '',
    '## 按研究类型分布',
    '',
    '| 类型 | 条数 |',
    '|---|---:|',
    ...Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} |`),
    '',
    '## 按临床分期分布',
    '',
    '| 分期 | 条数 |',
    '|---|---:|',
    ...Object.entries(byPhase).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} |`),
    '',
    '## 产物清单',
    '',
    `- \`research/tcell/trials.jsonl\` (sha256: \`${jsonlSha}\`)`,
    `- \`research/tcell/trials.sqlite\` (sha256: \`${sqliteSha}\`)`,
    `- \`research/tcell/manifest.json\``,
    `- \`research/trials-snapshot.json\``,
  ]
  writeFileSync(summaryPath, summaryLines.join('\n') + '\n', 'utf8')

  // 5. 写 research/trials-snapshot.json
  const snapshotJson = {
    disease: 'T-Cell Lymphomas',
    diseaseZh: 'T 细胞淋巴瘤',
    source: 'ClinicalTrials.gov API v2',
    snapshotDate: SNAPSHOT_DATE,
    retrievedAt: RETRIEVED_AT,
    totalCount: records.length,
    queries: sourceStatuses,
    trials: records,
  }
  writeFileSync(SNAPSHOT_JSON, JSON.stringify(snapshotJson, null, 2) + '\n', 'utf8')

  console.log(`\nDONE: ${records.length} unique trials written to research/tcell/ and research/trials-snapshot.json`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
