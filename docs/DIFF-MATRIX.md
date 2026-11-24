# 需求与设计差异矩阵（DIFF-MATRIX）

> 对比对象：通用肿瘤工作台基线 vs **小T宝 TCellPal（T 细胞淋巴瘤工作台）**
> 审核声明：**0 患者访谈 / 0 临床审核**，以下差异项为基于 NCCN T-Cell Lymphomas 疾病特征的工程推导，待临床与患者核验。

| 维度 | 通用基线 | T 细胞淋巴瘤（小T宝 TCellPal）特化设计 | 依据与边界 |
|---|---|---|---|
| **亚型与病理标签** | 单一实体瘤 TNM 分期 | 多亚型并存：PTCL-NOS、AITL（TFHL-AI）、ALCL（ALK+/ALK-）、ENKTL；记录 CD30、ALK、EBER、Ki-67、TCR 重排 | 仅记录病理报告原文，工作台不作病理分型 |
| **分期与评分体系** | 单一 AJCC TNM | **Lugano 分期**（I–IV 期，A/B 症状）+ 医生确认的 **IPI / PIT / PINK-E** 评分记录 | 不自动计算或换算评分，仅存医生确认值 |
| **核心监测指标（4 组 8 项）** | 常规血象与通用肿瘤标志物 | 1. 病毒/噬血：`EBV_DNA_LOG`、`FERRITIN`<br>2. 负荷/代谢：`LDH`、`SUV_MAX`<br>3. 安全：`ANC`、`PLT`、`ALT`<br>4. 症状：`TCL_NEURO_MUCOSITIS` | 突出 ENKTL 血浆 EBV-DNA 动态与 HLH 铁蛋白/LDH 监测，以及含培门冬酶/BV 方案的骨髓、肝功与神经黏膜自评 |
| **治疗方案表单** | 通用手术/放化疗 | 专科选项：BV+CHP、CHOEP/CHOP、P-GEMOX/SMILE/DDGP、ISRT 放疗、西达本胺、ASCT/allo-HSCT | 仅记录已发生/医嘱确认事件，不作方案优劣排序 |
| **临床试验检索** | 通用肿瘤检索 | 预设 T-Cell Lymphoma / PTCL / ENKTL / ALCL / AITL 五路快照检索，硬性排除健康人群与预防性疫苗试验 | 快照仅作信息对照，标注「未核实，不是入组资格」 |
| **隐私隔离** | 基础本地存储 | 私密三出口隔离（情感/症状私密日记不进导出、不进共享、不进 AI 上下文） | 保护淋巴瘤长期治疗期患者的心理与社交隐私 |
