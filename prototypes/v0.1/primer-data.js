/* 36 号 · 疾病概要（T 细胞淋巴瘤 T-Cell Lymphomas · 小T宝 TCellPal · NCCN #13）
 * 四段固定顺序：definition → evidence → landscape → trend
 * 仅陈述公开指南与实采事实，不作诊断或个体推荐。 */
window.DISEASE_PRIMER = {
  disease: 'T 细胞淋巴瘤（T-Cell Lymphomas · ICD-10: C84 / C86）',
  brand: '小T宝 TCellPal',
  updated: '2026-11-24',
  disclaimer: '本概要基于公开医学指南与本地整理资料撰写（当前 0 患者访谈 · 0 临床审核），仅供背景认知与复诊沟通准备，不构成诊断或个体化治疗选择。',
  sections: [
    {
      id: 'definition',
      title: '1. 定义',
      intro: 'T 细胞淋巴瘤是起源于成熟（外周）T 细胞或自然杀伤（NK）细胞的异质性非霍奇金淋巴瘤，常见亚型包括结外 NK/T 细胞淋巴瘤（ENKTL）、外周 T 细胞淋巴瘤非特指型（PTCL-NOS）、血管免疫母细胞性 T 细胞淋巴瘤（AITL）及间变性大细胞淋巴瘤（ALCL，ALK+ / ALK-）等。',
      points: [
        '免疫表型与分子特征：CD30 表达率（部分 ALCL/PTCL 患者作为 BV+CHP 靶向依据）、ALK 融合蛋白状态、EBER 原位杂交（ENKTL 核心标志）以及血浆 EBV-DNA 拷贝数动态监测。',
        '临床急症预警视角：部分 T 细胞淋巴瘤（尤其 ENKTL 与侵袭性 PTCL）伴发噬血细胞性淋巴组织细胞增多症（HLH）风险，随访中常同步关注血清铁蛋白、LDH、甘油三酯、纤维蛋白原与持续高热。',
        '分期与预后评分原话照录：临床常用 Lugano 分期及 IPI、PIT、PINK / PINK-E 评分，本工作台仅原话照录医生病历记录，绝不推算分期或预后。'
      ],
      sources: [
        {
          org: 'NCCN Clinical Practice Guidelines in Oncology',
          doc: 'T-Cell Lymphomas (NCCN #13)',
          version: '公开指南条目',
          original: false,
          secondaryUrl: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1483',
          note: '官方入口（需注册访问原件）'
        },
        {
          org: 'National Cancer Institute (NCI PDQ)',
          doc: 'Adult Non-Hodgkin Lymphoma Treatment (PDQ) — Peripheral T-Cell Lymphoma',
          version: '2025–2026',
          original: false,
          secondaryUrl: 'https://www.cancer.gov/types/lymphoma/patient/adult-nhl-treatment-pdq',
          note: '公开科普与临床分型参考'
        }
      ]
    },
    {
      id: 'evidence',
      title: '2. 医学资料规范和指南情况',
      intro: '本工作台仅对照公开权威指南整理客观字段结构，明确标注来源与原件取得状态，所有数值解读与治疗决策均归主诊医生。',
      table: {
        head: ['机构', '文件', '版本 / 年份', '原件状态', '本台的用途'],
        rows: [
          ['NCCN', 'T-Cell Lymphomas Guidelines (#13)', '公开条目', { url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1483', kind: 'hub', text: '官方入口（需自行注册）↗', note: 'NCCN 临床版需在官网注册登录后阅读，本台未随包分发原件' }, '对齐 PTCL/ENKTL/ALCL/AITL 亚型、CD30/ALK/EBER 表型与治疗路径字段'],
          ['Lugano / PINK-E', '淋巴瘤分期与 ENKTL 预后指数口径', '公开标准', { nolink: true, text: '公开文献口径已核', note: '对齐 Lugano 分期、Deauville 5 分法及 PINK-E 原话结构' }, '明确分期与 PET-CT Deauville 原话照录结构，工作台不推算'],
          ['NCI CTCAE', 'Common Terminology Criteria for Adverse Events', 'v5.0', { url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf', kind: 'pdf', text: '官方 PDF 原件 ↗' }, '中性粒细胞(ANC)、血小板(PLT)、ALT、周围神经病变与黏膜炎客观分级对照'],
          ['ClinicalTrials.gov', 'API v2 离线快照', '2026-11-24', { url: 'https://clinicaltrials.gov/search?cond=T-Cell%20Lymphoma', kind: 'hub', text: '官方检索入口（已实采 326 条）↗', note: '官方检索入口，本台未取得全部方案全文原件，仅保存离线快照供粗筛对账' }, '展示研究三要素与粗筛符合度（登记状态未核实）']
        ]
      },
      sources: [
        {
          org: 'NCCN',
          doc: 'T-Cell Lymphomas Guidelines (#13)',
          version: '官方入口',
          entry: true,
          url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1483',
          note: 'NCCN 官网目录入口（需注册）'
        },
        {
          org: 'NCI / CTEP',
          doc: 'Common Terminology Criteria for Adverse Events (CTCAE) v5.0',
          version: '2017-11-27',
          original: true,
          kind: 'pdf',
          url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf'
        }
      ]
    },
    {
      id: 'landscape',
      title: '3. 临床关注与临床研究格局',
      ordering: { mode: 'source-order', sourceUrl: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1483', rationale: '按 NCCN #13 指南与临床研究常见关注维度顺序呈现，不作疗效或推荐排序。' },
      sources: [
        {
          org: 'NCCN',
          doc: 'T-Cell Lymphomas Guidelines (#13)',
          version: '官方入口',
          entry: true,
          url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1483',
          note: 'NCCN 官网目录入口（需注册）'
        }
      ],
      intro: '据 2026-11-24 从 ClinicalTrials.gov API v2 实采去重的 326 条 T 细胞淋巴瘤相关登记研究（其中干预性研究 307 条、RECRUITING 招募中 43 条）：',
      points: [
        '一线诱导与亚型分层方案：CD30+ PTCL/ALCL 常关注维布妥昔单抗联合 CHP（BV+CHP）；ENKTL 常关注含培门冬酶方案（P-GEMOX / SMILE）联合受累野放疗。',
        '表观遗传与靶向免疫研究：HDAC 抑制剂（西达本胺 Chidamide、罗米地辛）、去甲基化药物（阿扎胞苷）、JAK1 抑制剂（戈利昔替尼 Golidocitinib）、PD-1 抑制剂及 CD30/CD7 CAR-T 细胞治疗。',
        '红线排除：健康人群与预防性疫苗试验在本台粗筛中一律判「硬性条件不满足」（pct: 0），不误导已确诊患者。',
        '免责出口：以上仅陈述公开研究与治疗格局概览，不代表任何一项适合你；具体治疗方案与试验入排需要问你的医生。'
      ]
    },
    {
      id: 'trend',
      title: '4. 随访管理趋势与本台定位',
      intro: 'T 细胞淋巴瘤的治疗跨度从诱导化疗、局部放疗、自体造血干细胞移植（ASCT）巩固到西达本胺等长期维持，跨科协同与精细化毒性监测是随访核心。',
      points: [
        '4 组 8 项核心指标：血浆 EBV-DNA（log10）、PET-CT SUVmax、乳酸脱氢酶 LDH、血清铁蛋白（500 ng/mL 预警线）、中性粒细胞 ANC、血小板 PLT、谷丙转氨酶 ALT 与周围神经/黏膜炎自评（离散节点）。',
        '治疗期专护：关注培门冬酶相关肝功与纤维蛋白原监测、BV 相关周围神经麻木、鼻腔放疗黏膜护理以及 ASCT 移植后 EBV/CMV 复查。',
        '本机优先与私密三出口隔离：所有数据仅存本机 SQLite，私密记录在看板摘要、复诊导出与 AI 对话草稿三处代码级隔离。'
      ],
      sources: [
        {
          org: 'National Cancer Institute (NCI PDQ)',
          doc: 'Adult Non-Hodgkin Lymphoma Treatment (PDQ)',
          version: '2025–2026',
          original: false,
          secondaryUrl: 'https://www.cancer.gov/types/lymphoma/patient/adult-nhl-treatment-pdq',
          note: '公开患者教育与随访管理参考'
        }
      ]
    }
  ]
}
