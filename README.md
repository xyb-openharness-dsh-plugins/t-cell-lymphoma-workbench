# 小T宝 TCellPal · T 细胞淋巴瘤工作台

面向 **T 细胞淋巴瘤（T-Cell Lymphomas · NCCN #13）** 患者与授权照护者的本机优先数据整理工作台。

- **定位与边界**：本机整理、复诊准备与临床试验快照粗筛工具；**不作诊断、不推算 Lugano/IPI/PINK-E 分期或预后、不推荐处方用药**（当前 0 患者访谈 · 0 临床审核）。
- **核心能力**：
  - **完整 9 大一级菜单 × 26 条叶子路由 + 250px 侧栏**；
  - **A/B 双档案**（A 林宇初诊 ENKTL 鼻型建档、B 周敏复发/巩固西达本胺 + ASCT 长期随访）与「＋ 新建档案」（`is_demo=0` 持久化 SQLite）；
  - **4 组 8 项 194px 定高 3D 翻转指标卡**（`EBV_DNA_LOG`, `SUV_MAX`, `LDH`, `FERRITIN`, `ANC`, `PLT`, `ALT`, `TCL_NEURO_MUCOSITIS`［离散节点］）+ **多指标病情一图秀**；
  - **治疗历程与专护随访**：BV+CHP / P-GEMOX / 西达本胺 / 放疗 / ASCT 专科表单真实落库 SQLite，同步一图秀泳道；
  - **临床试验快照粗筛**：ClinicalTrials.gov API v2 实采 **326 条** T 细胞淋巴瘤试验快照，三要素 + `.tc-score` 评分方块，健康人群/预防性疫苗硬性排除（`pct: 0`）；
  - **私密三出口隔离**：`is_private=1` 记录在看板摘要、复诊导出、AI 对话草稿三处代码级过滤隔离。

## 疾病概要

### 1. 定义
T 细胞淋巴瘤是起源于成熟（外周）T 细胞或自然杀伤（NK）细胞的异质性非霍奇金淋巴瘤，常见亚型包括结外 NK/T 细胞淋巴瘤（ENKTL）、外周 T 细胞淋巴瘤非特指型（PTCL-NOS）、血管免疫母细胞性 T 细胞淋巴瘤（AITL）及间变性大细胞淋巴瘤（ALCL，ALK+ / ALK-）等。免疫组化重点关注 CD30、ALK、EBER 原位杂交与 Ki-67，临床常用 Lugano 分期与 IPI/PIT/PINK-E 评分（本工作台仅照录医生病历原文，绝不推算）。

### 2. 医学资料规范和指南情况
- **NCCN Clinical Practice Guidelines in Oncology: T-Cell Lymphomas (#13)**：官方入口 <https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1483>（需官网注册登录访问原件）。
- **NCI PDQ Adult Non-Hodgkin Lymphoma Treatment**：公开患者教育与分型参考 <https://www.cancer.gov/types/lymphoma/patient/adult-nhl-treatment-pdq>。
- **NCI CTCAE v5.0**：血象（ANC/PLT）、肝功（ALT）与周围神经/黏膜炎客观分级对照 <https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf>。
- **ClinicalTrials.gov API v2 离线快照（2026-11-24）**：实采去重 326 条 T 细胞淋巴瘤研究，登记状态一律标「未核实」。

### 3. 目前治疗全景概要
一线与巩固治疗维度涵盖 CD30+ 亚型 BV+CHP 靶向联合化疗、ENKTL 含培门冬酶方案（P-GEMOX / SMILE）联合受累野放疗、表观遗传药物（西达本胺 Chidamide / 阿扎胞苷）、JAK1 抑制剂（戈利昔替尼）及自体/异基因造血干细胞移植（ASCT/Allo-SCT）。粗筛红线一律排除健康人群与预防性疫苗试验（判「硬性条件不满足」`pct: 0`）。

### 4. 发展趋势
从诱导化疗、放疗、ASCT 巩固到西达本胺长期维持，本工作台以 4 组 8 项核心指标（血浆 EBV-DNA、SUVmax、LDH、铁蛋白 500 ng/mL HLH 预警线、ANC、PLT、ALT、周围神经/黏膜炎离散自评）与私密三出口隔离为核心，辅助患者客观整理复诊问题。

## 界面实渲截图墙（v0.1.0）

| 1. 档案 A 看板总览 | 2. 档案 B 病情一图秀 |
|---|---|
| ![档案A看板](docs/shots/v0.1/01-dashboard-profile-a.png) | ![病情一图秀](docs/shots/v0.1/02-onechart-profile-b.png) |

| 3. 4 组 8 项 3D 翻转指标卡 | 4. 治疗历程与专科表单入口 |
|---|---|
| ![3D翻转卡](docs/shots/v0.1/03-metrics-3d-flip.png) | ![治疗历程](docs/shots/v0.1/04-treatment-courses.png) |

| 5. ASCT 移植与免疫重建随访 | 6. 临床试验三要素与评分方块 |
|---|---|
| ![ASCT随访](docs/shots/v0.1/05-care-asct.png) | ![临床试验](docs/shots/v0.1/06-trials-match.png) |

| 7. MinerU 待核对候选队列 | 8. 私密记录三出口隔离 |
|---|---|
| ![待核对候选](docs/shots/v0.1/07-records-candidates.png) | ![私密隔离](docs/shots/v0.1/08-visits-privacy.png) |

| 9. 四段疾病概要全屏层 | 10. 390px 窄屏自适应 |
|---|---|
| ![疾病概要](docs/shots/v0.1/09-disease-primer.png) | ![移动端390px](docs/shots/v0.1/10-mobile-390.png) |

## 开发与校验命令

```bash
npm run build         # 编译客户端与同步 public/ 产物
npm run check         # 前端语法、静态门禁与全量单元测试
npm run audit         # 一致性总审（45 项）
npm pack              # 打包发布产物 xyb-community-t-cell-lymphoma-workbench-0.1.0.tgz
```
