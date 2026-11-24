# 可验证强约束清单（DEV-REQUIREMENTS-2026-11-24）

> 日期：2026-11-24 · 病种：T 细胞淋巴瘤（小T宝 TCellPal · NCCN #13）
> 状态：**0 患者访谈 / 0 临床审核**。每条硬约束均绑定可执行命令或无头浏览器/截图验证证据。

| 编号 | 硬约束内容 | 验证方式（命令 / 探针 / 截图） | 预期通过标准 |
|---|---|---|---|
| C1 | 前端 JS/MJS 语法零错误 | `node scripts/check-frontend-syntax.mjs .` | 退出码 0，无语法报错 |
| C2 | 临床试验快照四件套哈希与数据库一致性 | `node scripts/check-trial-snapshot.mjs .` | `PASS snapshot consistency: 1 snapshot(s)`，JSONL 与 SQLite 行数及 12 核心字段全等 |
| C3 | 临床试验四段链路与三态/评分方块合规 | `node scripts/check-trial-chain.mjs .` 与 `node scripts/check-trial-matching.mjs .` | 含建档/检索/匹配（`.tc-score`、`pct`、`<2` 守卫、健康人群 `pct: 0`）/收藏；0 禁词 |
| C4 | 患者可见文案边界红线 | `node scripts/check-wording.mjs .` | 0 命中（不诊断、不分型、不推荐用药、不作预后） |
| C5 | 跨仓底本与他病种残留零命中 | `node scripts/check-derivative-leftovers.mjs .` + `grep` 核查 | 0 命中（无其他病种品牌词、示例人名或非本病种分期术语） |
| C6 | 工程一致性与文档完备性审计 | `npm run audit` 与 `dsh-wb-cli.mjs audit .` | 0 FAIL（含本文件 `DEV-REQUIREMENTS-2026-11-24.md` 存在性检查） |
| C7 | 26 条叶子路由、一图秀、3D 翻转与治疗入库 | `node scripts/probe-tcell-m2.mjs` + `docs/shots/v0.1/*.png` | 26 路由可到达、0 `pageerror`、390px 视口 0 横向溢出、`add-treatment` 真实落库 |
| C8 | 疾病概要整页面板与页面视图探针 | `probe-disease-primer.mjs` & `probe-page-view.mjs` | Primer 10/10 通过；Page View 13/13 通过；favicon 0 404 |
