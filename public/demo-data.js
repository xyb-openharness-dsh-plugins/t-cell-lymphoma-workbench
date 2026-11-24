/* 小T宝 TCellPal · 唯一源合成演示数据（A 初诊 ENKTL 建档 / B 复发巩固西达本胺+ASCT 长期随访）
 * 说明：全部为虚构合成示例，0 患者访谈 · 0 临床审核，仅用于演示工作台数据组织结构。
 */
;(function (global) {
  'use strict'

  var TODAY = '2026-11-24'

  var METRIC_GROUPS = [
    { key: 'tumor_ebv', title: '组 1 · 肿瘤负荷与 EBV 病毒', desc: '血浆 EBV-DNA 拷贝数（log10）与 PET-CT 病灶最大标准摄取值 SUVmax' },
    { key: 'hlh_inflammation', title: '组 2 · 炎症与 HLH 预警', desc: '乳酸脱氢酶（LDH）与血清铁蛋白（Ferritin ≥500 ng/mL HLH 预警参考线）' },
    { key: 'hematology_liver', title: '组 3 · 骨髓造血与血象耐受', desc: '中性粒细胞绝对值（ANC）与血小板计数（PLT），化疗/放疗/移植前骨髓储备对照' },
    { key: 'organ_symptom', title: '组 4 · 肝功代谢与神经黏膜自评', desc: '谷丙转氨酶（ALT，培门冬酶/西达本胺监测）与周围神经/黏膜炎自评（离散节点）' }
  ]

  var METRIC_DEFS = [
    {
      key: 'EBV_DNA_LOG',
      title: '血浆 EBV-DNA 拷贝数（log10）',
      shortTitle: 'EBV-DNA log',
      category: 'tumor_ebv',
      catTitle: '肿瘤负荷与 EBV 病毒',
      unit: 'log10 cp/mL',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#0d7a72',
      ctcaeTerm: null,
      refNote: '检测下限 <2.00 log10（<100 copies/mL 转阴参考）；ENKTL 核心动态监测指标（解读归医生）'
    },
    {
      key: 'SUV_MAX',
      title: 'PET-CT 病灶 SUVmax',
      shortTitle: 'PET-CT SUVmax',
      category: 'tumor_ebv',
      catTitle: '肿瘤负荷与 EBV 病毒',
      unit: 'SUVmax',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#ea580c',
      ctcaeTerm: null,
      refNote: '同台 PET-CT 设备与空腹血糖条件下可比；需结合 Deauville 评分原话核对'
    },
    {
      key: 'LDH',
      title: '乳酸脱氢酶（LDH）',
      shortTitle: '乳酸脱氢酶 LDH',
      category: 'hlh_inflammation',
      catTitle: '炎症与 HLH 预警',
      unit: 'U/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#d97706',
      ctcaeTerm: null,
      refNote: '常规参考 120–250 U/L；升高提示肿瘤负荷或细胞周转活跃（IPI/PINK 评估项）'
    },
    {
      key: 'FERRITIN',
      title: '血清铁蛋白（Ferritin）',
      shortTitle: '血清铁蛋白',
      category: 'hlh_inflammation',
      catTitle: '炎症与 HLH 预警',
      unit: 'ng/mL',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#dc2626',
      ctcaeTerm: null,
      refNote: '常规参考 30–400 ng/mL；≥500 ng/mL 列入 HLH-2004 预警线索（需结合体温/血象由医生判断）'
    },
    {
      key: 'ANC',
      title: '中性粒细胞绝对值（ANC）',
      shortTitle: '中性粒细胞 ANC',
      category: 'hematology_liver',
      catTitle: '骨髓造血与血象耐受',
      unit: '×10⁹/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#2563eb',
      ctcaeTerm: '中性粒细胞减少（CTCAE v5.0）',
      refNote: '参考 1.8–6.3 ×10⁹/L；<1.0 ×10⁹/L 对应 CTCAE 3 级参考，化疗/G-CSF 前常规核对'
    },
    {
      key: 'PLT',
      title: '血小板计数（PLT）',
      shortTitle: '血小板 PLT',
      category: 'hematology_liver',
      catTitle: '骨髓造血与血象耐受',
      unit: '×10⁹/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#0284c7',
      ctcaeTerm: '血小板减少（CTCAE v5.0）',
      refNote: '参考 125–350 ×10⁹/L；西达本胺与培门冬酶/ASCT 恢复期重点复核项'
    },
    {
      key: 'ALT',
      title: '谷丙转氨酶（ALT）',
      shortTitle: '谷丙转氨酶 ALT',
      category: 'organ_symptom',
      catTitle: '肝功代谢与神经黏膜自评',
      unit: 'U/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#059669',
      ctcaeTerm: 'ALT 升高（CTCAE v5.0）',
      refNote: '参考 9–50 U/L；培门冬酶、西达本胺及抗真菌药期间重点监测肝功耐受'
    },
    {
      key: 'TCL_NEURO_MUCOSITIS',
      title: '周围神经病变与黏膜炎自评',
      shortTitle: '神经黏膜自评',
      category: 'organ_symptom',
      catTitle: '肝功代谢与神经黏膜自评',
      unit: '级 (0-3)',
      decimals: 0,
      chartMode: 'discrete_node',
      changeMode: 'abs',
      color: '#7c3aed',
      ctcaeTerm: '周围感觉神经病变 / 口腔黏膜炎',
      refNote: '离散节点（0 无 / 1 轻度麻木或充血 / 2 影响精细动作或进食 / 3 重度）；只画节点不连线'
    }
  ]

  var TRIAL_SNAPSHOT_META = {
    snapshotDate: '2026-11-24',
    totalRecords: 326,
    source: 'ClinicalTrials.gov API v2',
    note: '登记状态一律未核实，仅供粗筛字段对照；是否可入组请以官方登记页及主诊医生评估为准。'
  }

  var TRIAL_SAMPLES = [
    {
      nctId: 'NCT06069830',
      recordId: 'ctgov:NCT06069830',
      title: 'PET and EBV DNA-directed Therapy for Localized Nasal Extranodal NK/T Cell Lymphoma',
      fullTitle: 'PET and EBV DNA-directed Therapy for Localized Nasal Extranodal NK/T Cell Lymphoma (ENKTL)',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE2'],
      conditions: ['Extranodal NK/T-Cell Lymphoma, Nasal Type'],
      interventions: ['P-GEMOX / Asparaginase', 'Radiotherapy'],
      countries: ['China'],
      hasChinaSite: true,
      isTcellSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT06069830',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-24'
    },
    {
      nctId: 'NCT06530550',
      recordId: 'ctgov:NCT06530550',
      title: 'PI3K Inhibitors for the Treatment of Relapsed/Refractory Indolent T/NK-cell Lymphoma',
      fullTitle: 'PI3K Inhibitors for the Treatment of Relapsed/Refractory Indolent T/NK-cell Lymphoma',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE2'],
      conditions: ['T-Cell Lymphoma', 'NK/T-Cell Lymphoma'],
      interventions: ['PI3K Inhibitor'],
      countries: ['China'],
      hasChinaSite: true,
      isTcellSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT06530550',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-24'
    },
    {
      nctId: 'NCT02859402',
      recordId: 'ctgov:NCT02859402',
      title: 'Allogeneic Stem Cell Transplantation in Relapsed/Refractory T-, NK/T-cell Lymphoma',
      fullTitle: 'Allogeneic Stem Cell Transplantation in Relapsed/Refractory T-Cell and NK/T-Cell Lymphoma',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE2'],
      conditions: ['Peripheral T-Cell Lymphoma', 'NK/T-Cell Lymphoma'],
      interventions: ['Allogeneic Hematopoietic Stem Cell Transplantation'],
      countries: ['United States'],
      hasChinaSite: false,
      isTcellSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT02859402',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-24'
    },
    {
      nctId: 'NCT01087333',
      recordId: 'ctgov:NCT01087333',
      title: 'Collection of Human Samples to Study Leukemias and T-Cell Lymphomas',
      fullTitle: 'Collection of Human Samples to Study Hairy Cell, Leukemias and Peripheral T-Cell Lymphoma',
      studyType: '观察性（OBSERVATIONAL）',
      rawStudyType: 'OBSERVATIONAL',
      overallStatus: 'RECRUITING',
      phases: [],
      conditions: ['Peripheral T-Cell Lymphoma', 'Leukemia'],
      interventions: ['Biospecimen Collection'],
      countries: ['United States'],
      hasChinaSite: false,
      isTcellSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT01087333',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-24'
    }
  ]

  var profiles = [
    {
      id: 'lin_yu',
      name: '林宇（A 初诊 ENKTL 建档）',
      ageYears: 38,
      isDemo: true,
      tag: 'ENKTL 鼻型 · Lugano IIE 期 B · P-GEMOX 第 2 周期',
      headline: '38岁 · 结外 NK/T 细胞淋巴瘤（鼻型）· EBER(+) · P-GEMOX 诱导化疗联合鼻腔放疗筹备中',
      anchorDate: '2026-10-28',
      anchorLabel: 'P-GEMOX 第 2 周期给药日',
      actionPlan: '【主诊医生原话】① 每周期给药前复查血常规、肝肾功、纤维蛋白原及血浆 EBV-DNA；② 若持续发热 ≥38.5℃ 伴铁蛋白明显升高或 ANC <0.5×10⁹/L，立即前往血液科急诊。',
      pathology: {
        specimenDate: '2026-09-18',
        biopsySite: '右侧鼻腔新生物及鼻咽顶后壁黏膜活检',
        histologyText: '黏膜下见弥漫性中等至大异型淋巴样细胞浸润，呈血管中心性及血管破坏性生长伴大片坏死。免疫组化：CD3ε(+)、CD56(+)、Granzyme B(+)、TIA-1(+)、CD30(局灶+，约15%)、ALK(-)、CD20(-)、Ki-67(约80%+)，原位杂交 EBER(+)。',
        tclSubtype: 'enktl',
        tclSubtypeLabel: '结外 NK/T 细胞淋巴瘤（ENKTL，鼻型）',
        cd30Status: 'partial',
        cd30PctText: '局灶阳性（约 15%）',
        alkStatus: 'negative',
        eberStatus: 'positive',
        ki67Text: '约 80%',
        tcrRearrangement: 'not_tested',
        documentedLuganoText: 'Lugano IIE 期 B 症状（右侧鼻腔、筛窦受累，伴盗汗及体重减轻）',
        documentedIndexText: 'PINK-E 评分：1 分（中危，仅伴血浆 EBV-DNA 阳性；原话照录）',
        pathologyOrg: '本市肿瘤医院病理科',
        reportRef: 'PATH-2026-0918-ENKTL'
      },
      ebvHlhLogs: [
        { loggedOn: '2026-09-22', ebvDnaCopies: 28000, ebvDnaLog: 4.45, ferritinNgMl: 620, ldhUL: 348, triglycerideMmolL: 1.9, fibrinogenGL: 2.1, feverTempC: 38.4, spleenNote: '轻度脾大（肋下未及，CT 提示长径 13.2 cm）', org: '血液专科医院', note: '初诊基线伴 B 症状及铁蛋白轻度升高，医生启动 P-GEMOX 并随访 HLH 指标' },
        { loggedOn: '2026-11-12', ebvDnaCopies: 680, ebvDnaLog: 2.83, ferritinNgMl: 340, ldhUL: 224, triglycerideMmolL: 1.4, fibrinogenGL: 2.6, feverTempC: 36.7, spleenNote: '体温正常，未见新发脾大', org: '血液专科医院', note: '2 周期 P-GEMOX 后 EBV-DNA 下降逾 1.6 log' }
      ],
      treatments: [
        { courseKind: 'chemo', title: 'P-GEMOX ×2 周期', regimenText: '培门冬酶 2500 IU/m² d1 + 吉西他滨 1000 mg/m² d1,d8 + 奥沙利铂 130 mg/m² d1，q21d', startDate: '2026-10-05', endDate: null, cycleCount: 2, concurrentNote: '配合复方甘草酸苷护肝、定期监测纤维蛋白原', statusText: '进行中（第 2 周期后复查）', org: '血液科病房', note: '第 1 周期后鼻塞及脓涕明显改善' },
        { courseKind: 'radio', title: '鼻腔受累野 IMRT（计划）', regimenText: '拟行鼻腔及邻近鼻窦调强放疗 50 Gy / 25F（P-GEMOX 诱导后序贯）', startDate: '2026-12-01', endDate: null, totalDoseGy: 50, fractions: 25, statusText: '计划中（已定位待排期）', org: '放疗科', note: '提前预约口腔科洁牙与鼻腔冲洗宣教' }
      ],
      labs: [
        { metricKey: 'EBV_DNA_LOG', date: '2026-09-22', carePhase: '初诊基线', value: 4.45, unit: 'log10 cp/mL', refLow: 0, refHigh: 2.0, method: '荧光定量PCR', org: '血液专科医院' },
        { metricKey: 'EBV_DNA_LOG', date: '2026-10-24', carePhase: '诱导化疗期', value: 3.52, unit: 'log10 cp/mL', refLow: 0, refHigh: 2.0, method: '荧光定量PCR', org: '血液专科医院' },
        { metricKey: 'EBV_DNA_LOG', date: '2026-11-12', carePhase: '诱导化疗期', value: 2.83, unit: 'log10 cp/mL', refLow: 0, refHigh: 2.0, method: '荧光定量PCR', org: '血液专科医院' },
        { metricKey: 'SUV_MAX', date: '2026-09-24', carePhase: '初诊基线', value: 14.6, unit: 'SUVmax', method: 'PET-CT', org: '核医学科' },
        { metricKey: 'SUV_MAX', date: '2026-11-16', carePhase: '诱导化疗期', value: 3.8, unit: 'SUVmax', method: 'PET-CT', org: '核医学科' },
        { metricKey: 'LDH', date: '2026-09-22', carePhase: '初诊基线', value: 348, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化', org: '血液专科医院' },
        { metricKey: 'LDH', date: '2026-11-12', carePhase: '诱导化疗期', value: 224, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化', org: '血液专科医院' },
        { metricKey: 'FERRITIN', date: '2026-09-22', carePhase: '初诊基线', value: 620, unit: 'ng/mL', refLow: 30, refHigh: 400, method: '化学发光法', org: '血液专科医院' },
        { metricKey: 'FERRITIN', date: '2026-11-12', carePhase: '诱导化疗期', value: 340, unit: 'ng/mL', refLow: 30, refHigh: 400, method: '化学发光法', org: '血液专科医院' },
        { metricKey: 'ANC', date: '2026-09-22', carePhase: '初诊基线', value: 3.4, unit: '×10⁹/L', refLow: 1.8, refHigh: 6.3, method: '血常规', org: '血液专科医院' },
        { metricKey: 'ANC', date: '2026-11-05', carePhase: '诱导化疗期', value: 1.45, unit: '×10⁹/L', refLow: 1.8, refHigh: 6.3, method: '血常规', org: '社区复查' },
        { metricKey: 'ANC', date: '2026-11-12', carePhase: '诱导化疗期', value: 2.35, unit: '×10⁹/L', refLow: 1.8, refHigh: 6.3, method: '血常规', org: '血液专科医院' },
        { metricKey: 'PLT', date: '2026-09-22', carePhase: '初诊基线', value: 215, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血常规', org: '血液专科医院' },
        { metricKey: 'PLT', date: '2026-11-12', carePhase: '诱导化疗期', value: 162, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血常规', org: '血液专科医院' },
        { metricKey: 'ALT', date: '2026-09-22', carePhase: '初诊基线', value: 28, unit: 'U/L', refLow: 9, refHigh: 50, method: '生化', org: '血液专科医院' },
        { metricKey: 'ALT', date: '2026-11-12', carePhase: '诱导化疗期', value: 64, unit: 'U/L', refLow: 9, refHigh: 50, method: '生化', org: '血液专科医院' },
        { metricKey: 'TCL_NEURO_MUCOSITIS', date: '2026-10-12', carePhase: '诱导化疗期', value: 1, unit: '级 (0-3)', method: '自评记录', org: '本人自录', note: '奥沙利铂后轻微遇冷指尖刺痛' },
        { metricKey: 'TCL_NEURO_MUCOSITIS', date: '2026-11-12', carePhase: '诱导化疗期', value: 1, unit: '级 (0-3)', method: '自评记录', org: '本人自录', note: '鼻腔干痂，生理盐水冲洗后缓解' }
      ],
      petCtLogs: [
        { scannedOn: '2026-09-24', scanPurpose: '基线分期', suvMax: 14.6, deauvilleText: '基线高代谢（右侧鼻腔、筛窦 SUVmax 14.6）', targetLesionSummary: '右侧鼻腔软组织增厚伴 FDG 代谢显著增高，SUVmax 14.6；颈部未见明确高代谢淋巴结', org: '核医学科' },
        { scannedOn: '2026-11-16', scanPurpose: '中期评估', suvMax: 3.8, deauvilleText: 'Deauville 3 分（原话照录）', targetLesionSummary: '右侧鼻腔病灶范围明显缩小，FDG 摄取显著减低（SUVmax 3.8）', org: '核医学科' }
      ],
      neuroMucositisLogs: [
        { loggedOn: '2026-10-12', pnLevel: 1, mucositisLevel: 1, compositeLevel: 1, symptomSites: '双手指尖遇冷麻刺感、右侧鼻腔干燥', careMeasure: '戴棉质手套避冷，每日生理盐水鼻腔冲洗 2 次', note: '奥沙利铂给药后第 7 天' },
        { loggedOn: '2026-11-12', pnLevel: 1, mucositisLevel: 1, compositeLevel: 1, symptomSites: '鼻腔少量干痂，口腔无溃疡', careMeasure: '继续生理盐水冲洗，准备放疗前口腔护理' }
      ],
      aspLiverLogs: [
        { loggedOn: '2026-11-12', regimenTrigger: '培门冬酶（P-GEMOX 第 2 周期）', altUL: 64, astUL: 48, tbilUmolL: 16.2, fibrinogenGL: 2.6, amylaseUL: 68, interventionNote: 'ALT 轻度升高，继续口服复方甘草酸苷并复查纤维蛋白原', org: '血液专科医院' }
      ],
      asctFollowups: [],
      meds: [
        { name: '复方甘草酸苷片', schedule: '每次 2 片，每日 3 次（培门冬酶期间保肝，按医嘱）', since: '2026-10-05', note: '随访肝功 ALT' },
        { name: '甲钴胺片', schedule: '0.5 mg 每日 3 次（奥沙利铂相关手足麻木对症）', since: '2026-10-12', note: '营养神经' }
      ],
      visitPrep: [
        { itemKind: 'question', content: '2 周期 P-GEMOX 后 EBV-DNA 已降至 2.83 log、PET-CT Deauville 3 分，下一步什么时候衔接鼻腔放疗？', sourceRef: 'EBV-DNA + PET-CT 中期评估', selectedForExport: true, addedOn: '2026-11-18', answered: false },
        { itemKind: 'question', content: 'ALT 升至 64 U/L，第 3 周期培门冬酶是否需要调整或加强护肝？', sourceRef: 'ALT 64 U/L', selectedForExport: true, addedOn: '2026-11-18', answered: false },
        { itemKind: 'checklist', content: '携带 2026-11-16 PET-CT 胶片及电子版报告至放疗科定位门诊', sourceRef: '放疗排期', selectedForExport: true, addedOn: '2026-11-20', answered: false }
      ],
      feelings: [
        { kind: 'feel', notedOn: '2026-11-14', topic: '放疗前焦虑', body: '听说鼻腔放疗会引起口腔溃疡和味觉改变，有点担心影响吃饭和工作请假。', author: '本人', private: true }
      ],
      reports: [
        { id: 'rep-ly-1', title: '鼻腔活检病理与 EBER 原位杂交报告', kind: '病理与免疫组化', reportedOn: '2026-09-18', sourceState: '原件已登记', keyFinding: '结外 NK/T 细胞淋巴瘤（鼻型），EBER(+)，CD56(+)，Ki-67 约 80%。' },
        { id: 'rep-ly-2', title: '中期 PET-CT 评估报告', kind: 'PET-CT评估', reportedOn: '2026-11-16', sourceState: '原件已登记', keyFinding: '右侧鼻腔病灶代谢显著减低，SUVmax 14.6 → 3.8，Deauville 3 分。' }
      ],
      docs: [
        { name: '鼻腔病理报告扫描件.pdf', docType: '病理报告', docDate: '2026-09-18', state: '已核对' },
        { name: '中期PET-CT报告.pdf', docType: '影像报告', docDate: '2026-11-16', state: '已核对' }
      ],
      hospitals: [
        { name: '本市肿瘤医院', dept: '淋巴瘤血液科 / 放疗科', contact: '门诊 3 楼淋巴瘤专病区', ver: 1 }
      ],
      savedTrials: ['NCT06069830']
    },
    {
      id: 'zhou_min',
      name: '周敏（B 复发巩固西达本胺+ASCT）',
      ageYears: 52,
      isDemo: true,
      tag: 'PTCL-NOS / AITL · CD30+ · 西达本胺巩固 + ASCT 后第 186 天',
      headline: '52岁 · 外周 T 细胞淋巴瘤（CD30+）· BV+CHP 诱导后行 ASCT 巩固 · 西达本胺维持随访中',
      anchorDate: '2026-05-22',
      anchorLabel: '自体造血干细胞回输日（ASCT D0）',
      actionPlan: '【主诊医生原话】① 西达本胺 20 mg 每周两次维持期间，每 2–4 周复查血常规（重点看 PLT 与 ANC）及肝肾功；② 若血小板 <50×10⁹/L 或出现带状疱疹皮疹，及时联系移植随访门诊。',
      pathology: {
        specimenDate: '2025-11-10',
        biopsySite: '左侧颈深淋巴结完整切除活检',
        histologyText: '淋巴结结构破坏，见多形性中等至大 T 淋巴细胞增生伴高内皮小静脉增生。免疫组化：CD3(+)、CD4(+)、PD-1(+)、CXCL13(+)、CD30(约 65% 强阳性)、ALK(-)、Ki-67(约 60%+)，EBER(少数散在+)。TCR 基因重排呈单克隆性。',
        tclSubtype: 'ptcl_nos',
        tclSubtypeLabel: '外周 T 细胞淋巴瘤（PTCL-NOS 伴 TFH 表型，CD30+）',
        cd30Status: 'positive',
        cd30PctText: '约 65% 强阳性（BV+CHP 靶向依据）',
        alkStatus: 'negative',
        eberStatus: 'negative',
        ki67Text: '约 60%',
        tcrRearrangement: 'clonal',
        documentedLuganoText: 'Lugano III 期 A（颈部、纵隔及腹膜后多组淋巴结受累）',
        documentedIndexText: 'IPI 2 分 / PIT 1 分（原话照录）',
        pathologyOrg: '省级血液病中心病理科',
        reportRef: 'PATH-2025-1110-PTCL'
      },
      ebvHlhLogs: [
        { loggedOn: '2025-11-15', ebvDnaCopies: 420, ebvDnaLog: 2.62, ferritinNgMl: 480, ldhUL: 295, triglycerideMmolL: 1.6, fibrinogenGL: 3.1, feverTempC: 37.1, spleenNote: '脾脏轻度增大', org: '省级血液病中心', note: '初诊基线' },
        { loggedOn: '2026-04-20', ebvDnaCopies: 0, ebvDnaLog: 1.30, ferritinNgMl: 210, ldhUL: 188, triglycerideMmolL: 1.2, fibrinogenGL: 2.9, feverTempC: 36.5, spleenNote: '未见脾大', org: '省级血液病中心', note: 'BV+CHP 6 周期后移植前评估：EBV-DNA 低于检测下限' },
        { loggedOn: '2026-11-18', ebvDnaCopies: 0, ebvDnaLog: 1.30, ferritinNgMl: 185, ldhUL: 176, triglycerideMmolL: 1.1, fibrinogenGL: 2.8, feverTempC: 36.6, spleenNote: '未见异常', org: '省级血液病中心', note: 'ASCT 后半年西达本胺维持期稳定' }
      ],
      treatments: [
        { courseKind: 'chemo', title: 'BV+CHP ×6 周期', regimenText: '维布妥昔单抗 1.8 mg/kg + 环磷酰胺 + 多柔比星 + 泼尼松 q21d × 6 周期', startDate: '2025-12-01', endDate: '2026-04-05', cycleCount: 6, statusText: '已完成', org: '省级血液病中心', note: '第 4 周期起出现轻度指端麻木（1 级），末次评估 CR' },
        { courseKind: 'asct', title: 'BEAM 预处理 + ASCT', regimenText: '卡莫司汀+依托泊苷+阿糖胞苷+美法仑预处理，2026-05-22 自体干细胞回输', startDate: '2026-05-14', endDate: '2026-06-12', concurrentNote: '阿昔洛韦、复方新诺明预防感染', statusText: '已完成（植入顺利）', org: '造血干细胞移植病房', note: '+11 天粒系植入，+14 天血小板植入' },
        { courseKind: 'targeted_epigenetic', title: '西达本胺巩固维持', regimenText: '西达本胺片 20 mg 口服 每周两次（周二、周五）', startDate: '2026-07-15', endDate: null, statusText: '进行中（维持随访）', org: '淋巴瘤移植随访门诊', note: '血小板波动于 105–138×10⁹/L，耐受良好' }
      ],
      labs: [
        { metricKey: 'EBV_DNA_LOG', date: '2025-11-15', carePhase: '初诊基线', value: 2.62, unit: 'log10 cp/mL', refLow: 0, refHigh: 2.0, method: '荧光定量PCR', org: '省级血液病中心' },
        { metricKey: 'EBV_DNA_LOG', date: '2026-04-20', carePhase: '移植巩固期', value: 1.30, unit: 'log10 cp/mL', refLow: 0, refHigh: 2.0, method: '荧光定量PCR', org: '省级血液病中心' },
        { metricKey: 'EBV_DNA_LOG', date: '2026-08-25', carePhase: '维持随访期', value: 1.30, unit: 'log10 cp/mL', refLow: 0, refHigh: 2.0, method: '荧光定量PCR', org: '省级血液病中心' },
        { metricKey: 'EBV_DNA_LOG', date: '2026-11-18', carePhase: '维持随访期', value: 1.30, unit: 'log10 cp/mL', refLow: 0, refHigh: 2.0, method: '荧光定量PCR', org: '省级血液病中心' },
        { metricKey: 'SUV_MAX', date: '2025-11-18', carePhase: '初诊基线', value: 11.8, unit: 'SUVmax', method: 'PET-CT', org: '核医学科' },
        { metricKey: 'SUV_MAX', date: '2026-04-22', carePhase: '移植巩固期', value: 1.9, unit: 'SUVmax', method: 'PET-CT', org: '核医学科' },
        { metricKey: 'SUV_MAX', date: '2026-11-15', carePhase: '维持随访期', value: 1.6, unit: 'SUVmax', method: 'PET-CT', org: '核医学科' },
        { metricKey: 'LDH', date: '2025-11-15', carePhase: '初诊基线', value: 295, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化', org: '省级血液病中心' },
        { metricKey: 'LDH', date: '2026-04-20', carePhase: '移植巩固期', value: 188, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化', org: '省级血液病中心' },
        { metricKey: 'LDH', date: '2026-08-25', carePhase: '维持随访期', value: 182, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化', org: '省级血液病中心' },
        { metricKey: 'LDH', date: '2026-11-18', carePhase: '维持随访期', value: 176, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化', org: '省级血液病中心' },
        { metricKey: 'FERRITIN', date: '2025-11-15', carePhase: '初诊基线', value: 480, unit: 'ng/mL', refLow: 30, refHigh: 400, method: '化学发光法', org: '省级血液病中心' },
        { metricKey: 'FERRITIN', date: '2026-04-20', carePhase: '移植巩固期', value: 210, unit: 'ng/mL', refLow: 30, refHigh: 400, method: '化学发光法', org: '省级血液病中心' },
        { metricKey: 'FERRITIN', date: '2026-11-18', carePhase: '维持随访期', value: 185, unit: 'ng/mL', refLow: 30, refHigh: 400, method: '化学发光法', org: '省级血液病中心' },
        { metricKey: 'ANC', date: '2026-06-05', carePhase: '移植巩固期', value: 1.65, unit: '×10⁹/L', refLow: 1.8, refHigh: 6.3, method: '血常规', org: '省级血液病中心' },
        { metricKey: 'ANC', date: '2026-08-25', carePhase: '维持随访期', value: 2.40, unit: '×10⁹/L', refLow: 1.8, refHigh: 6.3, method: '血常规', org: '省级血液病中心' },
        { metricKey: 'ANC', date: '2026-10-15', carePhase: '维持随访期', value: 2.15, unit: '×10⁹/L', refLow: 1.8, refHigh: 6.3, method: '血常规', org: '省级血液病中心' },
        { metricKey: 'ANC', date: '2026-11-18', carePhase: '维持随访期', value: 2.58, unit: '×10⁹/L', refLow: 1.8, refHigh: 6.3, method: '血常规', org: '省级血液病中心' },
        { metricKey: 'PLT', date: '2026-06-05', carePhase: '移植巩固期', value: 68, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血常规', org: '省级血液病中心' },
        { metricKey: 'PLT', date: '2026-08-25', carePhase: '维持随访期', value: 112, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血常规', org: '省级血液病中心' },
        { metricKey: 'PLT', date: '2026-10-15', carePhase: '维持随访期', value: 105, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血常规', org: '省级血液病中心' },
        { metricKey: 'PLT', date: '2026-11-18', carePhase: '维持随访期', value: 132, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血常规', org: '省级血液病中心' },
        { metricKey: 'ALT', date: '2026-06-05', carePhase: '移植巩固期', value: 42, unit: 'U/L', refLow: 9, refHigh: 50, method: '生化', org: '省级血液病中心' },
        { metricKey: 'ALT', date: '2026-08-25', carePhase: '维持随访期', value: 31, unit: 'U/L', refLow: 9, refHigh: 50, method: '生化', org: '省级血液病中心' },
        { metricKey: 'ALT', date: '2026-11-18', carePhase: '维持随访期', value: 24, unit: 'U/L', refLow: 9, refHigh: 50, method: '生化', org: '省级血液病中心' },
        { metricKey: 'TCL_NEURO_MUCOSITIS', date: '2026-03-20', carePhase: '诱导化疗期', value: 2, unit: '级 (0-3)', method: '自评记录', org: '本人自录', note: 'BV+CHP 期间脚趾麻木，系鞋带略费力' },
        { metricKey: 'TCL_NEURO_MUCOSITIS', date: '2026-07-10', carePhase: '移植巩固期', value: 1, unit: '级 (0-3)', method: '自评记录', org: '本人自录', note: '停用 BV 后手足麻木逐步减轻' },
        { metricKey: 'TCL_NEURO_MUCOSITIS', date: '2026-11-18', carePhase: '维持随访期', value: 0, unit: '级 (0-3)', method: '自评记录', org: '本人自录', note: '神经症状基本恢复，无黏膜不适' }
      ],
      petCtLogs: [
        { scannedOn: '2025-11-18', scanPurpose: '基线分期', suvMax: 11.8, deauvilleText: '多发淋巴结高代谢（SUVmax 11.8）', targetLesionSummary: '左颈部、纵隔及腹膜后多发肿大淋巴结伴 FDG 代谢增高', org: '核医学科' },
        { scannedOn: '2026-04-22', scanPurpose: '移植前评估', suvMax: 1.9, deauvilleText: 'Deauville 1–2 分（完全代谢缓解，原话照录）', targetLesionSummary: '原高代谢淋巴结明显缩小至正常大小，代谢恢复本底水平', org: '核医学科' },
        { scannedOn: '2026-11-15', scanPurpose: '随访复查', suvMax: 1.6, deauvilleText: 'Deauville 1 分（持续完全代谢缓解，原话照录）', targetLesionSummary: '全身未见明确肿瘤高代谢复发征象', org: '核医学科' }
      ],
      neuroMucositisLogs: [
        { loggedOn: '2026-03-20', pnLevel: 2, mucositisLevel: 0, compositeLevel: 2, symptomSites: '双足趾及手指远端麻木', careMeasure: 'BV 末次减量讨论 + 温水泡脚防烫伤', note: 'BV+CHP 第 5 周期后' },
        { loggedOn: '2026-11-18', pnLevel: 0, mucositisLevel: 0, compositeLevel: 0, symptomSites: '无麻木及黏膜不适', careMeasure: '日常散步康复', note: '移植半年随访完全恢复' }
      ],
      aspLiverLogs: [
        { loggedOn: '2026-11-18', regimenTrigger: '西达本胺维持期', altUL: 24, astUL: 22, tbilUmolL: 12.1, fibrinogenGL: 2.8, amylaseUL: 54, interventionNote: '肝功正常，维持原剂量西达本胺', org: '省级血液病中心' }
      ],
      asctFollowups: [
        { loggedOn: '2026-05-22', milestoneKind: '干细胞回输D0', cd34DoseText: '4.35 × 10⁶/kg', ancEngraftNote: 'BEAM 预处理后顺利回输自体外周血造血干细胞', maintenanceRegimen: '计划植入稳定后序贯西达本胺', infectionWatchNote: '层流病房无发热', org: '造血干细胞移植病房' },
        { loggedOn: '2026-06-05', milestoneKind: '粒系与血小板植入', cd34DoseText: '4.35 × 10⁶/kg', ancEngraftNote: 'D+11 ANC 连续 3 日 >0.5×10⁹/L；D+14 PLT 脱离输注 >20×10⁹/L', maintenanceRegimen: '准备出仓随访', infectionWatchNote: 'CMV/EBV 均为阴性', org: '造血干细胞移植病房' },
        { loggedOn: '2026-11-18', milestoneKind: '免疫重建随访（半年）', cd34DoseText: '4.35 × 10⁶/kg', ancEngraftNote: '血象三系稳定，PLT 132×10⁹/L', maintenanceRegimen: '西达本胺 20 mg biw 持续巩固', infectionWatchNote: '阿昔洛韦预防带状疱疹中', org: '淋巴瘤移植随访门诊' }
      ],
      meds: [
        { name: '西达本胺片（爱谱沙）', schedule: '20 mg（4 片）口服，每周二、周五晚饭后 30 分钟', since: '2026-07-15', note: 'ASCT 后巩固维持（注意复查血小板）' },
        { name: '阿昔洛韦片', schedule: '0.4 g 口服 每日 2 次（移植后预防带状疱疹）', since: '2026-06-12', note: '按移植科医嘱满 1 年复评停药时机' }
      ],
      visitPrep: [
        { itemKind: 'question', content: 'ASCT 后已满 6 个月且 PET-CT Deauville 1 分，西达本胺维持还需要吃多久？', sourceRef: 'ASCT D+186 + PET-CT', selectedForExport: true, addedOn: '2026-11-20', answered: false },
        { itemKind: 'question', content: '目前 PLT 132×10⁹/L，阿昔洛韦和复方新诺明何时可以评估减停？', sourceRef: '移植后感染预防', selectedForExport: true, addedOn: '2026-11-20', answered: false }
      ],
      feelings: [
        { kind: 'family', notedOn: '2026-11-16', topic: '移植后重返生活', body: '半年 PET-CT 过关终于松了一口气，但每次抽血等血小板结果还是会紧张。', author: '本人', private: true }
      ],
      reports: [
        { id: 'rep-zm-1', title: '左颈部淋巴结病理与 CD30/TCR 报告', kind: '病理与免疫组化', reportedOn: '2025-11-10', sourceState: '原件已登记', keyFinding: 'PTCL-NOS 伴 TFH 表型，CD30 约 65% 强阳性，ALK(-)，TCR 单克隆重排。' },
        { id: 'rep-zm-2', title: 'ASCT 半年复查 PET-CT 报告', kind: 'PET-CT评估', reportedOn: '2026-11-15', sourceState: '原件已登记', keyFinding: '全身未见明确高代谢复发征象，Deauville 1 分。' }
      ],
      docs: [
        { name: 'ASCT移植出院小结.pdf', docType: '出院小结', docDate: '2026-06-12', state: '已核对' },
        { name: 'ASCT半年PET-CT报告.pdf', docType: '影像报告', docDate: '2026-11-15', state: '已核对' }
      ],
      hospitals: [
        { name: '省级血液病中心', dept: '淋巴瘤科 / 造血干细胞移植中心', contact: '移植随访门诊 2 号楼', ver: 1 }
      ],
      savedTrials: ['NCT06530550', 'NCT02859402']
    }
  ]

  global.DEMO_DATA = {
    TODAY: TODAY,
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    TRIAL_SNAPSHOT_META: TRIAL_SNAPSHOT_META,
    TRIAL_SAMPLES: TRIAL_SAMPLES,
    profiles: profiles
  }
})(typeof window !== 'undefined' ? window : globalThis)
