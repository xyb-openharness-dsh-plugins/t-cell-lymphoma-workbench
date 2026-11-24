# 开发与验收计划（DEV-PLAN）

- **项目**：小T宝 TCellPal · T 细胞淋巴瘤工作台（`@xyb-community/t-cell-lymphoma-workbench`）
- **当前版本目标**：`v0.1.0`

## 阶段划分与分工边界

### M0–M1：病种研究、文档基线与临床试验快照（`@tcl-analyst`）
- **交付物**：
  - 10 份病种原创文档：`SPEC.md`、`DEV-REQUIREMENTS.md`、`DEV-REQUIREMENTS-2026-11-24.md`、`DIFF-MATRIX.md`、`PATIENT-FLOW.md`、`SCENARIOS.md`、`USER-RESEARCH.md`、`INTERACTION-DESIGN.md`、`CLINICAL-DATA.md`、`DEV-PLAN.md`（均注明 0 患者访谈 / 0 临床审核）。
  - 试验拉取脚本 `scripts/fetch-tcell-trials-2026.mjs` 与实测快照 `research/tcell/` 四件套（326 条）+ `research/trials-snapshot.json`。
- **验收标准**：`node scripts/check-trial-snapshot.mjs .` 通过，跨仓底本残留词 0 命中。

### M2–M4：原型与全栈工作台实现（`@tcl-builder`）
- **交付物**：
  - `prototypes/v0.1/` 与 `public/`（9 大一级菜单 × 26 条叶子路由、250px 侧栏、A/B 双档案、4 组 8 项 194px 3D 翻转卡片、病情一图秀、`<dialog id="dialog">` 治疗录入、临床试验三要素与 `.tc-score` 方块、健康人群硬性排除、私密三出口隔离）。
  - `dsh/`、`lib/`、`src/client.js`（直接渲染 `conversation`）、`test/*.test.mjs`、`README.md`（含 4 段疾病概要与 `docs/shots/v0.1/` 10 张截图）。
  - `npm pack` 产物 `xyb-community-t-cell-lymphoma-workbench-0.1.0.tgz`。
- **验收标准**：`npm run check`、`npm run audit`、`dsh-wb-cli.mjs audit .` 与 3 套浏览器探针全绿。

### M5：独立只读审计（`@tcl-auditor`）
- **验收项**：
  1. `npm run check`（首项 `check-frontend-syntax.mjs` + 全部静态门禁 + 单测）。
  2. `npm run audit` 与 `dsh-wb-cli.mjs audit .`。
  3. 三套无头浏览器探针：`probe-tcell-m2.mjs`、`probe-disease-primer.mjs`、`probe-page-view.mjs`。
  4. 跨仓残留词 grep 与 `tar -tzf *.tgz` 包内容核查。
