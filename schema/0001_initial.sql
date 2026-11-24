/* T 细胞淋巴瘤（T-Cell Lymphomas · 小T宝 TCellPal · NCCN #13）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是患者/照护者视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * T 细胞淋巴瘤数据层红线（0 判读列）：
 *   A. 全库不设 diagnosis / risk_level / activity_score / grade / stage / staging /
 *      line_of_treatment / efficacy / response_status / mrd / relapse_score /
 *      severity_grade / day_index / prognosis / eligible / suitability 等判读列；
 *   B. Lugano 分期与 IPI/PIT/PINK-E 评分仅在 tcl_pathology.documented_lugano_text 等原文照录，严禁系统推算；
 *   C. 血浆 EBV-DNA 拷贝数、血清铁蛋白（HLH 预警参考 500 ng/mL）与 LDH 仅存客观数值，对照提示在读时计算；
 *   D. 周围神经病变与黏膜炎自评仅记录客观层级（0-3 离散节点），不替代医生分级；
 *   E. 临床试验匹配仅存核对项数（matched_count / checked_count / unknown_count），pct 读时计算；
 *   F. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（feelings_logs 缺省为 1），
 *      读模型看板摘要 / 复诊导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与页面目录（4） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key   TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  age_years     INTEGER,
  meta          TEXT,            -- 侧栏第二行（如 ENKTL 鼻型 · Lugano IIE · P-GEMOX 第 2 周期）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- 化疗/放疗/ASCT 状态卡计算锚点（YYYY-MM-DD，无则 NULL）
  anchor_label  TEXT,            -- 如「P-GEMOX 第 2 周期给药日」「自体造血干细胞回输日」
  action_plan   TEXT,            -- 医生行动计划【原话照录】，界面不生成；无则 NULL
  dash_keys     TEXT,            -- JSON 数组：看板快捷卡键序
  created_on    TEXT,
  is_demo       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, key)
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- tumor_ebv / hlh_inflammation / hematology_liver / organ_symptom
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（数值平滑曲线） / discrete_node（分类自评只画节点不连线）
  change_mode   TEXT NOT NULL DEFAULT 'pct',   -- pct（检验类百分比） / abs（康复与评分绝对差值）
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联 CTCAE v5.0 条目（如 中性粒细胞减少 / 血小板减少 / ALT升高），无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_group_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  category    TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, category)
);

/* ---------- 二、核心化验与监测指标（1） ---------- */

/* 化验与监测时序：可比组 = care_phase + method + org + unit，不做跨组合并 */
CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- 初诊基线 / 诱导化疗期 / 放疗期 / 移植巩固期 / 维持随访期（仅分轨标签）
  value         REAL,            -- 数值型测量值
  value_text    TEXT,            -- 补充文本，与 value 可并存或二选一
  unit          TEXT,
  ref_low       REAL,            -- 本张化验单自带参考下限
  ref_high      REAL,            -- 本张化验单自带参考上限
  method        TEXT,            -- 荧光定量PCR / PET-CT / 化学发光法 / 血常规 / 生化 / 自评记录
  org           TEXT,            -- 检验机构或「本人自录」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、T 细胞淋巴瘤专属临床实体（7） ---------- */

/* 1. T 细胞淋巴瘤病理、免疫表型（CD30/ALK/EBER）与 Lugano/IPI/PINK-E 原话照录 */
CREATE TABLE IF NOT EXISTS tcl_pathology (
  id                      INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key             TEXT NOT NULL REFERENCES subjects(profile_key),
  specimen_date           TEXT,            -- 活检病理报告日期
  biopsy_site             TEXT NOT NULL,   -- 如 右侧鼻腔新生物 / 左颈部淋巴结切除活检
  histology_text          TEXT NOT NULL,   -- 组织学与免疫组化原话
  tcl_subtype             TEXT,            -- enktl / ptcl_nos / aitl / alcl_alk_pos / alcl_alk_neg / ctcl / other
  cd30_status             TEXT,            -- positive / negative / partial / not_tested
  cd30_pct_text           TEXT,            -- 如 约 80% 强阳性（BV+CHP 靶向依据原话）
  alk_status              TEXT,            -- positive / negative / not_tested
  eber_status             TEXT,            -- positive / negative / not_tested
  ki67_text               TEXT,            -- 如约 70%
  tcr_rearrangement       TEXT,            -- clonal / polyclonal / not_tested
  documented_lugano_text  TEXT,            -- 病历原话照录的 Lugano 分期（如 IIE 期 B 症状），工作台不推算
  documented_index_text   TEXT,            -- 病历原话照录的 IPI / PIT / PINK-E 评分
  pathology_org           TEXT,
  report_ref              TEXT,
  is_private              INTEGER NOT NULL DEFAULT 0,
  ver                     INTEGER NOT NULL DEFAULT 1,
  superseded_by           INTEGER,
  created_on              TEXT
);

/* 2. 血浆 EBV-DNA 监测与噬血细胞综合征（HLH）预警客观指标日志 */
CREATE TABLE IF NOT EXISTS ebv_hlh_logs (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on              TEXT NOT NULL,
  ebv_dna_copies         REAL,            -- 血浆 EBV-DNA 拷贝数（copies/mL 或 IU/mL）
  ebv_dna_log            REAL,            -- 对数换算值（log10）
  ferritin_ng_ml         REAL,            -- 血清铁蛋白（ng/mL）
  ldh_u_l                REAL,            -- 乳酸脱氢酶（U/L）
  triglyceride_mmol_l    REAL,            -- 甘油三酯（mmol/L）
  fibrinogen_g_l         REAL,            -- 纤维蛋白原（g/L）
  fever_temp_c           REAL,            -- 最高体温（℃）
  spleen_note            TEXT,            -- 影像或查体脾大原话
  org                    TEXT,
  note                   TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER,
  created_on             TEXT
);

/* 3. 系统化疗（BV+CHP/P-GEMOX）、表观遗传（西达本胺）、局部放疗、ASCT 移植周期（对应一图秀治疗泳道） */
CREATE TABLE IF NOT EXISTS treatment_courses (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key      TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind      TEXT NOT NULL,     -- chemo / targeted_epigenetic / radio / asct / supportive
  title            TEXT NOT NULL,     -- 简短标签（用于一图秀泳道，如 P-GEMOX / BV+CHP / 西达本胺 / ASCT）
  regimen_text     TEXT,              -- 完整方案原话（如 培门冬酶+吉西他滨+奥沙利铂 q21d × 4周期）
  start_date       TEXT NOT NULL,
  end_date         TEXT,              -- NULL 表示进行中
  total_dose_gy    REAL,              -- 鼻腔/受累野放疗处方总剂量（Gy，如 50Gy）
  fractions        INTEGER,           -- 放疗分割次数（如 25F）
  cycle_count      INTEGER,           -- 化疗周期数
  concurrent_note  TEXT,              -- 同期靶向/抗病毒/护肝或移植预处理方案原话
  status_text      TEXT,              -- 已完成 / 进行中 / 计划中
  org              TEXT,
  note             TEXT,
  is_private       INTEGER NOT NULL DEFAULT 0,
  ver              INTEGER NOT NULL DEFAULT 1,
  superseded_by    INTEGER,
  created_on       TEXT
);

/* 4. PET-CT 影像评估与 Deauville 评分原话照录 */
CREATE TABLE IF NOT EXISTS pet_ct_assessments (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  scanned_on            TEXT NOT NULL,
  scan_purpose          TEXT NOT NULL, -- 基线分期 / 中期评估 / 疗终评估 / 移植前评估 / 随访复查
  suv_max               REAL,          -- 靶病灶最高 SUVmax
  deauville_text        TEXT,          -- 报告原话照录的 Deauville 评分（如 Deauville 2分）
  target_lesion_summary TEXT NOT NULL, -- 靶病灶大小与代谢描述原话
  org                   TEXT,
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* 5. 周围神经病变（BV/长春新碱/奥沙利铂）与口腔/鼻腔黏膜炎护理日志 */
CREATE TABLE IF NOT EXISTS neuropathy_mucositis_logs (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on         TEXT NOT NULL,
  pn_level          INTEGER,           -- 周围神经麻木/刺痛自评（0-3，离散节点）
  mucositis_level   INTEGER,           -- 口腔/鼻腔黏膜炎自评（0-3，离散节点）
  composite_level   INTEGER,           -- 神经黏膜综合自评（0-3，离散节点）
  symptom_sites     TEXT,              -- 如 双手指尖麻木 / 鼻腔干痂 / 软腭溃疡
  care_measure      TEXT,              -- 护理方式（生理盐水鼻腔冲洗 / 康复营养神经 / 避冷防烫）
  note              TEXT,
  is_private        INTEGER NOT NULL DEFAULT 0,
  ver               INTEGER NOT NULL DEFAULT 1,
  superseded_by     INTEGER
);

/* 6. 培门冬酶 / 西达本胺肝功、凝血纤维蛋白原与胰腺酶监测日志 */
CREATE TABLE IF NOT EXISTS asparaginase_liver_logs (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on             TEXT NOT NULL,
  regimen_trigger       TEXT,          -- 关联药物（培门冬酶 / 西达本胺 / P-GEMOX）
  alt_u_l               REAL,          -- 谷丙转氨酶 ALT (U/L)
  ast_u_l               REAL,          -- 谷草转氨酶 AST (U/L)
  tbil_umol_l           REAL,          -- 总胆红素 (μmol/L)
  fibrinogen_g_l        REAL,          -- 纤维蛋白原 (g/L)
  amylase_u_l           REAL,          -- 血淀粉酶 (U/L)
  intervention_note     TEXT,          -- 医嘱护肝/补充冷沉淀或纤维蛋白原记录
  org                   TEXT,
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* 7. 自体/异基因造血干细胞移植（ASCT/Allo-SCT）预处理与随访日志 */
CREATE TABLE IF NOT EXISTS asct_followups (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on             TEXT NOT NULL,
  milestone_kind        TEXT NOT NULL, -- 动员采集 / 预处理(BEAM/CBV) / 干细胞回输D0 / 粒系植入 / 免疫重建随访
  cd34_dose_text        TEXT,          -- 回输 CD34+ 细胞数原话（如 4.2 × 10^6/kg）
  anc_engraft_note      TEXT,          -- 粒细胞/血小板植入客观日期记录
  maintenance_regimen   TEXT,          -- 移植后维持方案原话（如 西达本胺 20mg biw）
  infection_watch_note  TEXT,          -- CMV/EBV/带状疱疹预防与监测记录
  org                   TEXT,
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* ---------- 四、私密感受、复诊准备与临床试验（4） ---------- */

/* 私密与心理感受日志（缺省 is_private=1，强隔离） */
CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / body_image / stigma / family
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- 脱发与外貌顾虑 / 治疗经济与工作压力 / 复发焦虑 / 照护疲惫
  body          TEXT NOT NULL,
  author        TEXT,            -- 本人 / 家属
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* 复诊准备条目与问题清单 */
CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / reminder
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明（如 EBV-DNA/铁蛋白/神经自评衍生）
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

/* 临床试验匹配线索与本地收藏（无 eligible / suitability 列，pct 只在展示层计算） */
CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,          -- JSON 数组：逐条判据三态证据链
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

/* 患者/照护者看法（恒不为结论） */
CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、资料档案、用药、医院与导入闭环（8） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 病理与免疫组化 / EBV-DNA定量 / PET-CT评估 / 血常规与铁蛋白 / 移植出院小结
  reported_on   TEXT,
  source_state  TEXT,            -- 原件已登记 / 官方入口 / 未取得原件 / 仅题录
  key_finding   TEXT,            -- 报告原话摘录
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,            -- 已登记 / 已核对 / 待核对
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,            -- 处方医嘱原文照录
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS profile_facts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key      TEXT NOT NULL,
  fact_value    TEXT NOT NULL,
  fact_date     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  UNIQUE (profile_key, fact_key, ver)
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT             -- pending / partial / done / failed
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0, -- 核对采用才置 1；未采用不进事实层
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,            -- duplicate / unit_mismatch / method_mismatch
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_pathology_profile ON tcl_pathology(profile_key, specimen_date);
CREATE INDEX IF NOT EXISTS idx_ebv_hlh_profile ON ebv_hlh_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_treatments_profile ON treatment_courses(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_petct_profile ON pet_ct_assessments(profile_key, scanned_on);
CREATE INDEX IF NOT EXISTS idx_neuro_profile ON neuropathy_mucositis_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_asp_liver_profile ON asparaginase_liver_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_asct_profile ON asct_followups(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
