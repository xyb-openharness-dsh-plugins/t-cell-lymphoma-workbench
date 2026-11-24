# 小T宝 TCellPal · T 细胞淋巴瘤工作台规格说明书（SPEC v0.1）

- **项目名称**：`@xyb-community/t-cell-lymphoma-workbench`
- **品牌名**：小T宝 TCellPal
- **覆盖病种**：T 细胞淋巴瘤（T-Cell Lymphomas · NCCN #13，涵盖 PTCL-NOS、AITL/TFHL-AI、ALCL［ALK+/ALK-］、ENKTL 等外周/成熟 T 细胞与 NK/T 细胞淋巴瘤）
- **状态**：M0–M1 规格基线（**0 患者访谈 / 0 临床审核**，所有临床条目与阈值说明均标记「待临床审核」，仅作个人资料整理与就医沟通辅助）
- **最后更新**：2026-11-24

## 1. 问题、用户与最小闭环

### 1.1 目标用户
- **主要用户**：T 细胞淋巴瘤（PTCL-NOS / ENKTL / AITL / ALCL 等）患者本人。
- **次要用户**：经患者授权的家属照护者。
- **覆盖阶段**：初诊病理与分期建档、含培门冬酶（P-GEMOX/SMILE）或 BV+CHP/CHOEP 系统治疗、受累野放疗（ISRT）、西达本胺维持/复发治疗、自体造血干细胞移植（ASCT）巩固及血浆 EBV-DNA/HLH（噬血细胞综合征）长期随访。

### 1.2 最小可用闭环
1. **建档与资料导入**：选定本机资料目录（`dataDir`），录入或导入病理免疫组化（CD30、ALK、EBER、Ki-67）、Lugano 分期及医生确认的 IPI/PIT/PINK-E 评分。
2. **指标追踪与一图秀**：登记并管理 4 组 8 项核心指标（`EBV_DNA_LOG`、`FERRITIN`、`LDH`、`SUV_MAX`、`ANC`、`PLT`、`ALT`、`TCL_NEURO_MUCOSITIS`），通过 194px 定高 3D 翻转卡片与归一化「病情一图秀」纵览多维趋势。
3. **治疗历程持久化**：通过顶部/底部「＋ 记录新治疗事件」（`data-action="add-treatment"`）及专科表单，将 BV+CHP、P-GEMOX、西达本胺、放疗、ASCT 等事件真实写入 SQLite。
4. **临床试验信息整理**：基于已确认的档案字段检索 ClinicalTrials.gov 本地快照，展示「登记字段符合度（`pct`）」与四档分层（不含入组资格判定，硬性排除健康人群/预防性疫苗研究）。
5. **复诊清单与私密隔离**：自动汇总待核对问题清单；私密感受与情绪记录通过三出口隔离策略（不进导出、不进共享摘要、不进 AI 上下文）严格保护。

## 2. 明确不做（边界清单）

本工作台严格定位为**本机优先的个人病历与就诊准备工具**，**明确不做以下事项**：
1. **不作诊断与分型**：不根据免疫组化或影像结果替患者下达 PTCL-NOS/ENKTL/ALCL/AITL 诊断结论。
2. **不作预后与生存估计**：不计算或展示任何生存率、复发概率或风险分级结论；IPI/PIT/PINK-E 仅记录医生已确认的原话与数值。
3. **不作治疗推荐或剂量调整**：不建议启用、加减量或停用 BV+CHP、P-GEMOX、西达本胺、激素或任何药物；不判断「是否达到移植条件」。
4. **不作 HLH 诊断或紧急医疗处置**：铁蛋白/LDH/血象变化仅作客观记录与就医提示，不替代急诊评估。
5. **不作临床试验入组资格判定**：试验匹配仅展示「登记字段符合度」与三态对照（符合 / 不符 / 待确认，需核方案原文），禁止出现 `eligible` 落库判定列、`suitability`、`适配度` 或 `入组概率`。
6. **不作外部云端强绑定**：核心数据默认存储于本机 SQLite 与用户选定目录，离线可用。

## 3. 架构方案与布局决策

- **宿主形态**：DSH Desktop 插件工作台（`business-first`，业务区默认宽度 65%，原生 AI 对话面板右侧停靠）。
- **导航体系**：9 大一级菜单 × 26 条叶子路由，250px 固定侧栏（窄屏自动折叠，390px 视口 0 横向溢出）。
- **原生 AI 面板**：`src/client.js` 直接渲染宿主提供的 `conversation` 组件（禁止 `h(conversation)` 包装），支持独立隐藏/重开且保留工作台当前筛选与表单草稿。
- **双档案演示基线**：
  - **档案 A**：初诊 ENKTL/PTCL 建档与含培门冬酶/BV+CHP 诱导治疗期患者。
  - **档案 B**：复发/巩固西达本胺 + ASCT 术后长期随访与 EBV-DNA 监测患者。

## 4. 数据与外部信息合同

- **本机数据库**：SQLite（`node:sqlite` / `better-sqlite3` 兼容层），核心表包括 `subjects`、`documents`、`observations`、`treatments`、`saved_trials`、`private_notes`、`visit_questions`。
- **事实与推断边界**：所有指标与分期区分 `candidate`（待核）与 `confirmed`（患者已核对医生记录）；外部临床试验快照固定标注 `snapshotDate` 与「登记状态未核实，以官方登记页为准」。
- **疾病概要唯一源**：`prototypes/v0.1/primer-data.js` 自持 `definition` / `evidence` / `landscape` / `trend` 四段，与 `docs/DISEASE-PRIMER.md` 同步，`landscape` 末条保留肿瘤类固定出口句。

## 5. 交付与验证门禁

- 静态门禁：`node scripts/check-frontend-syntax.mjs .`、`node scripts/check-wording.mjs .`、`node scripts/check-derivative-leftovers.mjs .`、`node scripts/check-trial-snapshot.mjs .`、`node scripts/check-trial-chain.mjs .`、`node scripts/check-trial-matching.mjs .`、`node scripts/check-conformance.mjs .`。
- 真实无头浏览器探针：`probe-tcell-m2.mjs`、`probe-disease-primer.mjs`、`probe-page-view.mjs`。
- 打包验收：`npm pack` 生成 `xyb-community-t-cell-lymphoma-workbench-0.1.0.tgz` 并通过 DSH Desktop 装机自检。
