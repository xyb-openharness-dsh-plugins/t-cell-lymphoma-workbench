# 数据库迁移冻结合同（小T宝 TCellPal）

> 门禁脚本 `scripts/check-schema-words.mjs` 核对本文件记录的 `0001_initial.sql` SHA-256。
> 原则：`0001_initial.sql` 冻结后只增不改；后续结构变更只允许新增 `0003_*.sql`。

- **主 Schema 基准**：`schema/schema.sql`（与 `schema/0001_initial.sql` 同源）
- **冻结日期**：2026-11-24
- **0001_initial.sql SHA-256**：`cd1574002507a3e445309598a599dae8e8e159bb6f5ac6efa4610789425ffa36`
- **0002_app_setting.sql**：运行时键值配置表（`data_root`）
