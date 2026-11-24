# 开发强约束与实现基线（DEV-REQUIREMENTS）

- **适用项目**：小T宝 TCellPal · T 细胞淋巴瘤工作台（NCCN #13）
- **研究与审核基线**：**0 患者访谈 / 0 临床审核**（所有临床参考说明仅来源于公开指南结构化整理，上线前须经血液淋巴瘤专科医生与真实患者走查复核）。

## R1. 病种语义纯洁与底本零残留
- 全仓（`docs/`、`prototypes/`、`public/`、`src/`、`lib/`、`dsh/`、`scripts/`、`test/`、`README.md`）**严禁出现他病种残留词**（包括但不限于其他实体瘤/血液肿瘤工作台的品牌名、病种词、示例患者姓名与非本病种分期缩写）。
- 所有患者可见文案必须通过 `node scripts/check-wording.mjs .`，不得出现断言诊断、病情分级、预后估计、用药建议、缺项推导或试验匹配指数。

## R2. 导航与多档案架构
- 必须实现 **9 大一级菜单 × 26 条叶子路由** 与 **250px 侧栏**。
- 必须提供 **A/B 双档案**（A：初诊 ENKTL/PTCL 诱导治疗；B：西达本胺+ASCT 巩固与 EBV-DNA 长期随访）及「＋ 新建档案」入口，且档案数据与 `primer-data.js` 严格保持唯一源。

## R3. 4 组 8 项指标卡与病情一图秀
- 指标卡必须为 **194px 定高 3D 翻转卡片**，覆盖 4 组 8 项：
  1. 病毒与噬血预警：`EBV_DNA_LOG`、`FERRITIN`
  2. 肿瘤负荷与代谢：`LDH`、`SUV_MAX`
  3. 骨髓与肝功能安全：`ANC`、`PLT`、`ALT`
  4. 症状自评（离散节点）：`TCL_NEURO_MUCOSITIS`
- 必须提供**病情一图秀**（多指标归一化同屏对照视图），支持时间范围筛选与图例切换。

## R4. 治疗历程录入与 SQLite 持久化
- 治疗历程页顶部与底部均须提供 `data-action="add-treatment"`（「＋ 记录新治疗事件」）按钮。
- 点击后打开专科 `<dialog id="dialog">` 表单，支持记录 **BV+CHP**、**P-GEMOX / SMILE**、**CHOEP / CHOP**、**西达本胺（Chidamide）**、**受累野放疗（ISRT）**、**ASCT / allo-HSCT** 等方案与周期/剂量备注，并真实持久化至 SQLite。

## R5. 临床试验三要素、35 号评分方块与健康人群红线
- 依据 `docs/35-CLINICAL-TRIAL-MATCHING.md`（若适用）与 `scripts/check-trial-chain.mjs`、`scripts/check-trial-matching.mjs`：
  - **四段链路齐全**：建档（仅已确认字段参与对照）→ 检索（关键词/亚型/状态/分期/地区）→ 匹配（展示层 `pct` + `.tc-score` 评分方块 + 四档分层 + `n / m 项对得上` 分母行 + 三态「待确认，需核方案原文」）→ 呈现/收藏（`saved_trial`）。
  - **硬性红线**：`trial-match.js` 必须包含**健康人群 / 预防性疫苗排除规则**，命中时判「硬性条件不满足」且 `pct: 0`。
  - **数据来源**：基于 `scripts/fetch-tcell-trials-2026.mjs` 从 ClinicalTrials.gov API v2 拉取的 `research/tcell/` 四件套及 `research/trials-snapshot.json`。

## R6. 私密三出口隔离与防挤压布局
- 私密记录（情绪日记、隐私感受）必须执行**三出口隔离**：导出报告不包含、分享摘要不包含、AI 对话上下文不包含。
- 工具栏与 `<select>` / `<input>` 必须设置 `min-width: 180px` 与 `flex-shrink: 0`，390px 窄屏无横向溢出。
- `src/client.js` 必须直接渲染 `conversation`（严禁 `h(conversation)`）。
