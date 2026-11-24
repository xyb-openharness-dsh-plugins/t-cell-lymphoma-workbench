# 临床参考数据与试验快照说明（CLINICAL-DATA）

> 状态：**0 患者访谈 / 0 临床审核**。本文件记录指标口径、指南参考来源及 ClinicalTrials.gov 真实试验快照的检索参数与校验结果。

## 1. 医学指南与分类参考口径
- **WHO 分类**：WHO Classification of Tumours of Haematopoietic and Lymphoid Tissues（第 5 版，2022/2024），覆盖成熟 T 细胞与 NK 细胞肿瘤（PTCL-NOS、TFHL-AI/AITL、ALCL ALK+/ALK-、ENKTL）。
- **NCCN 指南**：NCCN Clinical Practice Guidelines in Oncology: T-Cell Lymphomas（NCCN #13，仅作信息结构参考，工作台不替代原版指南）。
- **分期与评分**：Lugano 2014 淋巴瘤分期标准、IPI、PIT、PINK / PINK-E（仅记录医生确认结果，不自动计算）。

## 2. 4 组 8 项核心监测指标口径

| 组别 | 指标代码 | 中文名称 | 常用单位 / 形态 | 临床整理关注点（待临床审核） |
|---|---|---|---|---|
| 1. 病毒与噬血预警 | `EBV_DNA_LOG` | 血浆 EBV-DNA 载量 | copies/mL 或 log10 | ENKTL 治疗反应与复发监测常用指标，不同医院检测下限不同 |
| 1. 病毒与噬血预警 | `FERRITIN` | 血清铁蛋白 | ng/mL (μg/L) | 噬血细胞综合征（HLH）预警观察指标之一，需结合体温、血象与甘油三酯 |
| 2. 肿瘤负荷与代谢 | `LDH` | 乳酸脱氢酶 | U/L | 淋巴瘤负荷与 IPI/PIT/PINK-E 常见参考项 |
| 2. 肿瘤负荷与代谢 | `SUV_MAX` | PET-CT 最大标准摄取值 | SUVmax | 基线与中期/终末疗效评估（Deauville 评分由医生判定） |
| 3. 骨髓与肝功能安全 | `ANC` | 中性粒细胞绝对值 | ×10⁹/L | 化疗（BV+CHP/P-GEMOX/CHOEP）周期安全监测 |
| 3. 骨髓与肝功能安全 | `PLT` | 血小板计数 | ×10⁹/L | 骨髓抑制与出血风险监测 |
| 3. 骨髓与肝功能安全 | `ALT` | 谷丙转氨酶 | U/L | 含培门冬酶（P-GEMOX/SMILE）及靶向药肝功能监测 |
| 4. 症状自评（离散节点） | `TCL_NEURO_MUCOSITIS` | 周围神经与黏膜自评 | 0–4 级离散节点 | 记录 BV+CHP 相关手足麻木或化疗后口腔黏膜不适 |

## 3. ClinicalTrials.gov API v2 临床试验快照（2026-11-24 实测）

- **拉取脚本**：`scripts/fetch-tcell-trials-2026.mjs`
- **数据源**：`https://clinicaltrials.gov/api/v2/studies`
- **快照日期**：`2026-11-24`
- **检索策略（5 路检索去重）**：

| source_id | 检索条件 (`query.cond`) | API `totalCount` | 本次拉取条数 |
|---|---|---:|---:|
| `ctgov-tcl` | `T-Cell Lymphoma` | 3031 | 100 |
| `ctgov-ptcl` | `Peripheral T-Cell Lymphoma` | 1267 | 100 |
| `ctgov-enktl` | `Extranodal NK/T-Cell Lymphoma` | 302 | 100 |
| `ctgov-alcl` | `Anaplastic Large Cell Lymphoma` | 454 | 100 |
| `ctgov-aitl` | `Angioimmunoblastic T-Cell Lymphoma` | 287 | 100 |

- **去重后实测总条数**：**326 条**（按 `nctId` 去重，已通过 `node scripts/check-trial-snapshot.mjs .` 一致性校验：`records=326/326 sourceStatuses=5`）。
- **输出产物**：
  - `research/tcell/manifest.json`
  - `research/tcell/trials.jsonl`
  - `research/tcell/trials.sqlite`
  - `research/tcell/SUMMARY.md`
  - `research/trials-snapshot.json`
- **匹配硬规则**：`trial-match.js` 必须将健康人群（`healthyVolunteers: true` 或仅招募健康受试者）及预防性疫苗研究判为「硬性条件不满足」（`pct: 0`）；药物靶点单独展示，不计入患者条件分母；展示层始终标注「登记状态未核实，不是入组资格」。
