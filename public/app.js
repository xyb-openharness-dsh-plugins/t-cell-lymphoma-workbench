/* 小T宝 TCellPal · T 细胞淋巴瘤（T-Cell Lymphomas · NCCN #13）交互工作台
 * 一图秀采用全期独立归一化平滑曲线、顶部独立治疗泳道与 194px 3D 翻转指标卡；
 * 分类/主观自评（周围神经与黏膜炎自评 TCL_NEURO_MUCOSITIS）在一图秀仅画离散节点不连线；
 * 私密记录（is_private=1）通过 filterPublicRecords 在看板摘要、导出、AI 上下文三出口代码级隔离。
 */
;(function (global) {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }

  var PAGES = [
    ['dashboard', '看板', ['overview', 'alerts']],
    ['metrics', '检查与指标', ['cards', 'table', 'manage']],
    ['timeline', '病情一图秀', ['chart', 'tracks']],
    ['treatment', '治疗历程', ['pathology', 'ebv_hlh', 'systemic_rt']],
    ['care', '专护与随访', ['pet_ct', 'neuro_mucositis', 'asp_liver', 'asct']],
    ['trials', '临床试验', ['match', 'search', 'saved']],
    ['records', '资料与化验', ['docs', 'mineru', 'candidates']],
    ['visits', '复诊与私密', ['prep', 'feelings', 'hospitals']],
    ['settings', '全局设置', ['workspace', 'mineru', 'snapshot']]
  ]

  var SUB_LABELS = {
    overview: '总览与状态卡',
    alerts: '最近变化与门诊三件事',
    cards: '4 组 8 项翻转卡',
    table: '完整化验明细表',
    manage: '录入与指标管理',
    chart: '多指标一图秀',
    tracks: '分类自评与护理轨',
    pathology: '病理与 CD30/ALK/EBER 分型',
    ebv_hlh: 'EBV-DNA 与 HLH 预警日志',
    systemic_rt: '化疗/西达本胺/放疗/ASCT 与行动计划',
    pet_ct: 'PET-CT 与 Deauville 评估',
    neuro_mucositis: '周围神经与黏膜炎护理',
    asp_liver: '培门冬酶肝功与凝血监测',
    asct: 'ASCT 移植与免疫重建随访',
    match: '档案匹配与三档分层',
    search: '全库快照检索',
    saved: '已收藏试验',
    docs: '资料库与报告原文',
    mineru: 'MinerU 文档解析',
    candidates: '待核对候选队列',
    prep: '复诊问题与导出',
    feelings: '私密记录区',
    hospitals: '就诊医院信息',
    workspace: '本机安全资料目录',
    snapshot: '临床试验快照状态'
  }

  /* 全量叶子路由清单（供 scripts/check-probe-coverage.mjs 校验） */
  var ROUTES = [
    'dashboard/overview',
    'dashboard/alerts',
    'metrics/cards',
    'metrics/table',
    'metrics/manage',
    'timeline/chart',
    'timeline/tracks',
    'treatment/pathology',
    'treatment/ebv_hlh',
    'treatment/systemic_rt',
    'care/pet_ct',
    'care/neuro_mucositis',
    'care/asp_liver',
    'care/asct',
    'trials/match',
    'trials/search',
    'trials/saved',
    'records/docs',
    'records/mineru',
    'records/candidates',
    'visits/prep',
    'visits/feelings',
    'visits/hospitals',
    'settings/workspace',
    'settings/mineru',
    'settings/snapshot'
  ]

  var $ = function (s, root) { return (root || document).querySelector(s) }
  var $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)) }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }

  function fmtNum(v, dec) {
    if (v == null || !isFinite(Number(v))) return '—'
    var n = Number(v)
    return dec === 0 ? String(Math.round(n)) : n.toFixed(dec == null ? 1 : dec)
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null
    var a = Date.parse(fromIso + 'T00:00:00')
    var b = Date.parse(toIso + 'T00:00:00')
    if (!isFinite(a) || !isFinite(b)) return null
    return Math.round((b - a) / 86400000)
  }

  /* 三出口私密隔离唯一过滤函数（看板摘要 / 复诊导出 / AI 上下文共用） */
  function filterPublicRecords(rows) {
    return (rows || []).filter(function (row) {
      return !row.private && !row.is_private
    })
  }

  function countPrivateRecords(prof) {
    if (!prof) return 0
    var buckets = [
      prof.feelings, prof.labs, prof.ebvHlhLogs, prof.petCtLogs,
      prof.neuroMucositisLogs, prof.aspLiverLogs, prof.asctFollowups,
      prof.visitPrep, prof.reports, prof.docs
    ]
    var n = 0
    buckets.forEach(function (list) {
      (list || []).forEach(function (item) {
        if (item && (item.private || item.is_private)) n++
      })
    })
    return n
  }

  var HOME_EXACT_RE = /^(\/Users\/[^/]+|\/home\/[^/]+|\/root|[A-Za-z]:\\Users\\[^\\]+)$/i
  var FORBIDDEN_DIR_RE = /((Desktop|桌面)$|(Downloads?|下载(夹)?)$|^(\/tmp|\/private\/tmp|\/var\/folders\/|\/private\/var\/folders\/))/i
  function isForbiddenDir(dir) {
    var clean = String(dir || '').trim()
    if (!clean) return true
    return HOME_EXACT_RE.test(clean) || FORBIDDEN_DIR_RE.test(clean)
  }

  var state = {
    profileId: '',
    page: 'dashboard',
    sub: {},
    theme: 'healing-paper',
    largeFont: false,
    range: 'all',
    zoom: 100,
    sel: ['EBV_DNA_LOG', 'FERRITIN', 'SUV_MAX'],
    showEpisodes: true,
    flipped: {},
    pinnedPoint: null,
    trialKw: '',
    trialType: 'all',
    trialRegion: 'all',
    trialSubtype: 'all',
    trialRecords: null,
    trialSnapshotTotal: null,
    dataRoot: '',
    mineruConfigured: false,
    mineruMasked: '',
    mineruJobs: [],
    mineruCandidates: [
      { id: 'cand-1', target: 'lab', metricKey: 'EBV_DNA_LOG', date: '2026-11-20', value: 2.15, unit: 'log10 cp/mL', source: '血浆EBV-DNA定量报告.pdf', note: '待人工核对后写入本机库' },
      { id: 'cand-2', target: 'lab', metricKey: 'FERRITIN', date: '2026-11-20', value: 290, unit: 'ng/mL', source: '生化与铁蛋白检验单.pdf', note: '待核对单位与参考范围' }
    ]
  }

  function data() { return global.DEMO_DATA || { TODAY: '2026-11-24', METRIC_GROUPS: [], METRIC_DEFS: [], TRIAL_SAMPLES: [], profiles: [] } }
  function profiles() { return data().profiles || [] }
  function curProfile() {
    var list = profiles()
    return list.find(function (p) { return p.id === state.profileId }) || list[0] || null
  }
  function metricDefs() { return data().METRIC_DEFS || [] }
  function metricByKey(k) { return metricDefs().find(function (m) { return m.key === k }) || null }
  function curSub(pageId) {
    var p = PAGES.find(function (x) { return x[0] === pageId }) || PAGES[0]
    var subs = p[2]
    var s = state.sub[p[0]]
    return subs.indexOf(s) >= 0 ? s : subs[0]
  }

  function apiUrl(path) {
    var base = global.TCELL_API_BASE || ''
    return base + path
  }

  function toast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('show')
    clearTimeout(toast._t)
    toast._t = setTimeout(function () { el.classList.remove('show') }, 2600)
  }

  function sendDraftToAgent(text) {
    var payload = { type: 'agent-draft', text: String(text || '').trim() }
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(payload, '*')
      }
    } catch (_) {}
    var inp = $('#agent-input')
    if (inp) {
      inp.value = payload.text
      var pane = $('#agent-pane')
      if (pane && pane.classList.contains('collapsed')) pane.classList.remove('collapsed')
      inp.focus()
    }
    toast('已把客观草稿填入右侧 AI 输入框（不自动发送）')
  }

  function labsFor(prof, key, rangeKey) {
    var list = filterPublicRecords((prof && prof.labs) || []).filter(function (l) {
      return l.metricKey === key && l.date
    }).slice().sort(function (a, b) {
      return String(a.date).localeCompare(String(b.date))
    })
    if (!rangeKey || rangeKey === 'all' || !list.length) return list
    var days = rangeKey === '3m' ? 92 : rangeKey === '6m' ? 183 : rangeKey === '1y' ? 366 : 99999
    var today = data().TODAY || '2026-11-24'
    return list.filter(function (l) {
      var d = dayDiff(l.date, today)
      return d == null || d <= days
    })
  }

  function smoothPath(pts) {
    if (!pts.length) return ''
    if (pts.length === 1) return 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    var d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i === 0 ? i : i - 1]
      var p1 = pts[i]
      var p2 = pts[i + 1]
      var p3 = pts[i + 2 < pts.length ? i + 2 : i + 1]
      var cp1x = p1.x + (p2.x - p0.x) / 6
      var cp1y = p1.y + (p2.y - p0.y) / 6
      var cp2x = p2.x - (p3.x - p1.x) / 6
      var cp2y = p2.y - (p3.y - p1.y) / 6
      d += ' C' + cp1x.toFixed(1) + ',' + cp1y.toFixed(1) + ' ' + cp2x.toFixed(1) + ',' + cp2y.toFixed(1) + ' ' + p2.x.toFixed(1) + ',' + p2.y.toFixed(1)
    }
    return d
  }

  function renderProfileSelect() {
    var sel = $('#profile-select')
    if (!sel) return
    var list = profiles()
    sel.innerHTML = list.map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (p.id === state.profileId ? ' selected' : '') + '>' + esc(p.name) + '</option>'
    }).join('')
    var cur = curProfile()
    var meta = $('#profile-meta')
    if (meta && cur) meta.textContent = cur.tag || '个人随访档案'
  }

  function renderNav() {
    var nav = $('#nav')
    if (!nav) return
    nav.innerHTML = PAGES.map(function (p) {
      var id = p[0], label = p[1]
      var active = state.page === id
      return '<button type="button" class="nav-item' + (active ? ' active' : '') + '" data-page="' + esc(id) + '">' +
        '<span>' + esc(label) + '</span>' +
      '</button>'
    }).join('')
  }

  function renderTopAndSubtabs() {
    var p = PAGES.find(function (x) { return x[0] === state.page }) || PAGES[0]
    var sub = curSub(p[0])
    var titleEl = $('#page-title')
    var subEl = $('#page-sub')
    if (titleEl) titleEl.textContent = p[1]
    if (subEl) subEl.textContent = SUB_LABELS[sub] || ''
    var tabs = $('#subtabs')
    if (tabs) {
      tabs.innerHTML = p[2].map(function (s) {
        var active = s === sub
        return '<button type="button" role="tab" aria-selected="' + active + '" class="subtab' + (active ? ' active' : '') + '" data-sub="' + esc(s) + '">' + esc(SUB_LABELS[s] || s) + '</button>'
      }).join('')
    }
  }

  function metricCardHtml(prof, def) {
    var rows = labsFor(prof, def.key, 'all')
    var latest = rows[rows.length - 1]
    var prev = rows.length > 1 ? rows[rows.length - 2] : null
    var flipped = Boolean(state.flipped[def.key])
    var valText = latest ? fmtNum(latest.value, def.decimals) : '—'
    var deltaText = '仅 1 条记录'
    if (latest && prev && isFinite(latest.value) && isFinite(prev.value)) {
      var diff = latest.value - prev.value
      if (def.changeMode === 'pct' && prev.value !== 0) {
        var pct = (diff / Math.abs(prev.value)) * 100
        deltaText = (diff >= 0 ? '+' : '') + pct.toFixed(1) + '% 较前次'
      } else {
        deltaText = (diff >= 0 ? '+' : '') + fmtNum(diff, def.decimals) + ' ' + def.unit + ' 较前次'
      }
    } else if (!latest) {
      deltaText = '暂无记录'
    }

    var badge = ''
    if (latest && def.key === 'EBV_DNA_LOG') {
      badge = latest.value <= 2.0 ? '<span class="tag ok">EBV-DNA &lt;100 cp</span>' : '<span class="tag warn">EBV-DNA 阳性监测</span>'
    } else if (latest && def.key === 'FERRITIN') {
      badge = latest.value >= 500 ? '<span class="tag warn">≥500 HLH 预警参考</span>' : '<span class="tag ok">&lt;500 ng/mL</span>'
    } else if (latest && def.key === 'ANC') {
      badge = latest.value < 1.0 ? '<span class="tag warn">ANC &lt;1.0（CTCAE 3级参考）</span>' : '<span class="tag ok">ANC ≥ 1.0</span>'
    } else if (def.chartMode === 'discrete_node') {
      badge = '<span class="tag">离散自评节点</span>'
    }

    var spark = ''
    if (rows.length >= 2 && def.chartMode !== 'discrete_node') {
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = Math.min.apply(null, vals)
      var maxV = Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r, i) {
        var x = 8 + (i / (rows.length - 1)) * 164
        var y = 34 - ((Number(r.value) - minV) / span) * 26
        return { x: x, y: y }
      })
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true"><path d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.2" pathLength="1"/></svg>'
    } else if (rows.length >= 1) {
      var dots = rows.map(function (r, i) {
        var x = rows.length === 1 ? 90 : 12 + (i / (rows.length - 1)) * 156
        return '<circle cx="' + x.toFixed(1) + '" cy="20" r="4" fill="' + esc(def.color) + '"/>'
      }).join('')
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true">' + dots + '</svg>'
    }

    var historyHtml = rows.slice(-4).reverse().map(function (r) {
      return '<li><span>' + esc(r.date) + '</span><b>' + fmtNum(r.value, def.decimals) + ' ' + esc(def.unit) + '</b></li>'
    }).join('') || '<li class="muted">暂无历史测量</li>'

    return '<div class="flip-card' + (flipped ? ' flipped' : '') + '" data-flip="' + esc(def.key) + '">' +
      '<div class="flip-inner">' +
        '<div class="flip-face flip-front">' +
          '<div class="fc-head"><span class="fc-title">' + esc(def.shortTitle) + '</span>' + badge + '</div>' +
          '<div class="fc-val"><strong style="color:' + esc(def.color) + '">' + esc(valText) + '</strong><span>' + esc(def.unit) + '</span></div>' +
          spark +
          '<div class="fc-foot"><span>' + esc(deltaText) + '</span><span class="fc-hint">点击翻转看明细 ↻</span></div>' +
        '</div>' +
        '<div class="flip-face flip-back">' +
          '<div class="fc-head"><strong>' + esc(def.title) + '</strong><span class="fc-hint">↻ 返回</span></div>' +
          '<p class="fc-ref">' + esc(def.refNote) + (def.ctcaeTerm ? ' · ' + esc(def.ctcaeTerm) : '') + '</p>' +
          '<ul class="fc-hist">' + historyHtml + '</ul>' +
        '</div>' +
      '</div>' +
    '</div>'
  }

  function renderDashboard(prof, sub) {
    var today = data().TODAY || '2026-11-24'
    var anchorDays = dayDiff(prof.anchorDate, today)
    var privCount = countPrivateRecords(prof)
    var publicLabs = filterPublicRecords(prof.labs)
    var ebv = labsFor(prof, 'EBV_DNA_LOG', 'all').pop()
    var ferritin = labsFor(prof, 'FERRITIN', 'all').pop()
    var ldh = labsFor(prof, 'LDH', 'all').pop()
    var suv = labsFor(prof, 'SUV_MAX', 'all').pop()
    var pt = prof.pathology || {}

    if (sub === 'alerts') {
      var openPrep = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answered })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>最近变化与门诊三件事</h2><p>仅汇总非私密客观记录，解读与方案调整归主诊医生</p></div>' +
        '<button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div>' +
        '<div class="grid-3">' +
          '<div class="stat-box"><span>Lugano / IPI 原话</span><strong>' + esc(pt.documentedLuganoText || '待补充') + '</strong><small>病历原文照录 · 系统不推算</small></div>' +
          '<div class="stat-box"><span>EBV-DNA 与 SUVmax</span><strong>' + (ebv ? fmtNum(ebv.value, 2) + ' log10' : '—') + '</strong><small>PET-CT SUVmax: ' + (suv ? fmtNum(suv.value, 1) : '—') + '</small></div>' +
          '<div class="stat-box"><span>铁蛋白与 LDH</span><strong>' + (ferritin ? fmtNum(ferritin.value, 0) + ' ng/mL' : '—') + '</strong><small>LDH: ' + (ldh ? fmtNum(ldh.value, 0) + ' U/L' : '—') + '</small></div>' +
        '</div>' +
        '<h3 class="sub-h3">待问门诊清单（' + openPrep.length + ' 条）</h3>' +
        '<ul class="list">' + (openPrep.map(function (v) {
          return '<li><div><strong>' + esc(v.content) + '</strong><small>' + esc(v.sourceRef || '') + ' · ' + esc(v.addedOn || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无待问条目</li>') + '</ul>' +
      '</section>'
    }

    var cards = ['EBV_DNA_LOG', 'LDH', 'FERRITIN', 'SUV_MAX'].map(function (k) {
      var def = metricByKey(k)
      return def ? metricCardHtml(prof, def) : ''
    }).join('')

    return '<section class="card hero-card">' +
      '<div class="hero-top">' +
        '<div>' +
          '<span class="pill-tag">' + esc(pt.tclSubtypeLabel || 'T 细胞淋巴瘤随访') + '</span>' +
          '<h2>' + esc(prof.name) + ' · ' + esc(prof.tag || '个人随访档案') + '</h2>' +
          '<p class="hero-lead">' + esc(prof.headline || '已建立本机随访档案，可录入化验、EBV-DNA/HLH 指标与治疗事件。') + '</p>' +
        '</div>' +
        '<div class="hero-actions">' +
          '<button type="button" class="btn-primary" data-action="add-lab">＋ 记录化验</button>' +
          '<button type="button" class="btn-ghost" data-open="pathology">病理报告</button>' +
          '<button type="button" class="btn-ghost" data-open="labs">化验明细</button>' +
          '<button type="button" class="btn-ghost" data-open="chart">一图秀全屏</button>' +
          '<button type="button" class="btn-ghost" data-action="go-page" data-to="timeline">查看一图秀</button>' +
        '</div>' +
      '</div>' +
      '<div class="grid-4">' +
        '<div class="stat-box"><span>距离' + esc(prof.anchorLabel || '建档锚点') + '</span><strong>' + (anchorDays != null ? anchorDays + ' 天' : '—') + '</strong><small>' + esc(prof.anchorDate || '未设锚点') + '</small></div>' +
        '<div class="stat-box"><span>公开化验条数</span><strong>' + publicLabs.length + ' 条</strong><small>私密记录已隔离（' + privCount + ' 条）</small></div>' +
        '<div class="stat-box"><span>EBV-DNA / 铁蛋白</span><strong>' + (ebv ? fmtNum(ebv.value, 2) : '—') + ' / ' + (ferritin ? fmtNum(ferritin.value, 0) : '—') + '</strong><small>铁蛋白 ≥500 HLH 预警线</small></div>' +
        '<div class="stat-box"><span>已收藏试验</span><strong>' + (prof.savedTrials || []).length + ' 项</strong><small>登记状态未核实</small></div>' +
      '</div>' +
    '</section>' +
    '<section class="card"><div class="card-head"><div><h2>核心 4 项快速状态卡（点击可 3D 翻转）</h2><p>完整 4 组 8 项请在「检查与指标」查看</p></div>' +
    '<button type="button" class="btn-ghost" data-action="go-page" data-to="metrics">查看全部 8 项 →</button></div>' +
    '<div class="cards-grid">' + cards + '</div></section>'
  }

  function renderMetrics(prof, sub) {
    if (sub === 'table') {
      var rows = filterPublicRecords(prof.labs).slice().sort(function (a, b) {
        return String(b.date || '').localeCompare(String(a.date || ''))
      })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>完整化验与监测明细表</h2><p>仅显示公开记录；不同 carePhase / method / org 不跨组合并</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 录入新化验</button></div>' +
        '<div class="table-wrap"><table class="tbl"><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>分轨阶段</th><th>方法/机构</th><th>备注</th></tr></thead><tbody>' +
        (rows.map(function (r) {
          var def = metricByKey(r.metricKey)
          return '<tr><td>' + esc(r.date || '—') + '</td><td>' + esc(def ? def.shortTitle : r.metricKey) + '</td><td><b>' + fmtNum(r.value, def ? def.decimals : 1) + '</b> ' + esc(r.unit || '') + '</td><td>' + esc(r.carePhase || '—') + '</td><td>' + esc((r.method || '') + ' ' + (r.org || '')) + '</td><td>' + esc(r.note || '') + '</td></tr>'
        }).join('') || '<tr><td colspan="6" class="muted">暂无化验记录</td></tr>') +
        '</tbody></table></div></section>'
    }

    if (sub === 'manage') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>录入与指标管理</h2><p>新增化验、EBV/HLH 预警指标、PET-CT 评估或神经黏膜自评</p></div></div>' +
        '<div class="grid-3">' +
          '<button type="button" class="action-tile" data-action="add-lab"><strong>＋ 录入化验 / 指标</strong><span>EBV-DNA、LDH、铁蛋白、ANC、PLT、ALT 等</span></button>' +
          '<button type="button" class="action-tile" data-action="add-ebv-hlh"><strong>＋ 记录 EBV-DNA 与 HLH 预警</strong><span>拷贝数、铁蛋白、甘油三酯、纤维蛋白原与体温</span></button>' +
          '<button type="button" class="action-tile" data-action="add-neuro"><strong>＋ 记录神经与黏膜炎自评</strong><span>周围神经麻木与口腔/鼻腔黏膜炎（0–3 级）</span></button>' +
        '</div>' +
      '</section>'
    }

    var groups = (data().METRIC_GROUPS || []).map(function (g) {
      var defs = metricDefs().filter(function (m) { return m.category === g.key })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(g.title) + '</h2><p>' + esc(g.desc) + '</p></div></div>' +
        '<div class="cards-grid">' + defs.map(function (d) { return metricCardHtml(prof, d) }).join('') + '</div>' +
      '</section>'
    }).join('')
    return groups
  }

  function renderOneChart(prof) {
    var defs = metricDefs()
    var picked = state.sel.filter(function (k) { return metricByKey(k) })
    var series = picked.map(function (k) {
      var def = metricByKey(k)
      var rows = labsFor(prof, k, state.range)
      return { def: def, rows: rows }
    })

    var allDates = []
    series.forEach(function (s) {
      s.rows.forEach(function (r) { if (r.date && allDates.indexOf(r.date) < 0) allDates.push(r.date) })
    })
    ;(prof.treatments || []).forEach(function (t) {
      if (t.startDate && allDates.indexOf(t.startDate) < 0) allDates.push(t.startDate)
      if (t.endDate && allDates.indexOf(t.endDate) < 0) allDates.push(t.endDate)
    })
    allDates.sort()
    if (!allDates.length) allDates = [data().TODAY || '2026-11-24']

    var tMin = Date.parse(allDates[0] + 'T00:00:00')
    var tMax = Date.parse(allDates[allDates.length - 1] + 'T00:00:00')
    var tSpan = Math.max(86400000, tMax - tMin)
    var W = 820, H = 310
    var padL = 46, padR = 58, padT = 64, padB = 34
    var plotW = W - padL - padR
    var plotH = H - padT - padB

    function xOf(iso) {
      var t = Date.parse(iso + 'T00:00:00')
      if (!isFinite(t)) return padL
      return padL + ((t - tMin) / tSpan) * plotW
    }

    var swimHtml = ''
    if (state.showEpisodes) {
      var trs = prof.treatments || []
      swimHtml = '<g class="swimlanes">' + trs.map(function (t, idx) {
        var x1 = xOf(t.startDate)
        var x2 = t.endDate ? xOf(t.endDate) : (padL + plotW)
        var y = 14 + (idx % 2) * 20
        var color = t.courseKind === 'targeted_epigenetic' ? '#0d7a72' : t.courseKind === 'asct' ? '#7c3aed' : t.courseKind === 'chemo' ? '#2563eb' : '#d97706'
        if (Math.abs(x2 - x1) < 6) {
          return '<polygon points="' + x1.toFixed(1) + ',' + (y - 5) + ' ' + (x1 + 5).toFixed(1) + ',' + y + ' ' + x1.toFixed(1) + ',' + (y + 5) + ' ' + (x1 - 5).toFixed(1) + ',' + y + '" fill="' + color + '"/>' +
            '<line x1="' + x1.toFixed(1) + '" y1="' + padT + '" x2="' + x1.toFixed(1) + '" y2="' + (H - padB) + '" stroke="' + color + '" stroke-dasharray="3,3" opacity="0.35"/>' +
            '<text x="' + (x1 + 8).toFixed(1) + '" y="' + (y + 4) + '" font-size="11" fill="' + color + '">' + esc(t.title) + '</text>'
        }
        return '<rect x="' + x1.toFixed(1) + '" y="' + (y - 6) + '" width="' + Math.max(8, x2 - x1).toFixed(1) + '" height="12" rx="6" fill="' + color + '" opacity="0.22" stroke="' + color + '"/>' +
          '<text x="' + (x1 + 6).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
      }).join('') + '</g>'
    }

    var gridHtml = [0, 0.25, 0.5, 0.75, 1].map(function (frac) {
      var y = padT + (1 - frac) * plotH
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#dce6e4" stroke-dasharray="2,3"/>'
    }).join('')

    var curvesHtml = series.map(function (s) {
      var def = s.def
      var rows = s.rows
      if (!rows.length) return ''
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = def.chartMode === 'discrete_node' ? 0 : Math.min.apply(null, vals)
      var maxV = def.chartMode === 'discrete_node' ? 3 : Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r) {
        var norm = (Number(r.value) - minV) / span
        return {
          x: xOf(r.date),
          y: padT + (1 - norm) * plotH,
          row: r
        }
      })
      var pathEl = ''
      if (def.chartMode !== 'discrete_node' && pts.length >= 2) {
        pathEl = '<path class="curve-path" data-metric="' + esc(def.key) + '" d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.6" pathLength="1"/>'
      }
      var dotsEl = pts.map(function (pt, idx) {
        var r = def.chartMode === 'discrete_node' ? 6 : 4.5
        return '<circle class="chart-dot" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + r + '" fill="' + esc(def.color) + '" stroke="#fff" stroke-width="1.5" data-pin-metric="' + esc(def.key) + '" data-pin-idx="' + idx + '"><title>' + esc(def.shortTitle + ' ' + pt.row.date + ': ' + pt.row.value + ' ' + def.unit) + '</title></circle>'
      }).join('')
      var lastPt = pts[pts.length - 1]
      var endLbl = lastPt ? '<text x="' + (lastPt.x + 8).toFixed(1) + '" y="' + (lastPt.y + 3.5).toFixed(1) + '" font-size="11" font-weight="600" fill="' + esc(def.color) + '">' + esc(fmtNum(lastPt.row.value, def.decimals)) + '</text>' : ''
      return '<g data-series="' + esc(def.key) + '">' + pathEl + dotsEl + endLbl + '</g>'
    }).join('')

    var tickFracs = [0, 0.25, 0.5, 0.75, 1]
    var axisHtml = tickFracs.map(function (f, i) {
      var ts = new Date(tMin + f * tSpan)
      var lbl = ts.getFullYear() + '.' + String(ts.getMonth() + 1).padStart(2, '0')
      var x = padL + f * plotW
      var anchor = i === 0 ? 'start' : (i === tickFracs.length - 1 ? 'end' : 'middle')
      return '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" font-size="10.5" fill="#7f6b78" text-anchor="' + anchor + '">' + esc(lbl) + '</text>'
    }).join('')
    var legendHtml = '<div class="chart-legend">' + series.map(function (s) {
      var d = s.def, rs = s.rows
      if (!rs.length) return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(d.shortTitle) + '</b><em>暂无记录</em></span>'
      var vs = rs.map(function (r) { return Number(r.value) })
      var last = rs[rs.length - 1]
      var lo = fmtNum(Math.min.apply(null, vs), d.decimals), hi = fmtNum(Math.max.apply(null, vs), d.decimals)
      return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(d.shortTitle) + ' ' + esc(fmtNum(last.value, d.decimals)) + ' ' + esc(d.unit) + '</b><em>全期 ' + esc(lo) + '–' + esc(hi) + '（' + rs.length + '点' + (d.chartMode === 'discrete_node' ? ' · 离散不连线' : '') + '）</em></span>'
    }).join('') + '</div>'
    var swimLegendHtml = (state.showEpisodes && (prof.treatments || []).length)
      ? '<div class="swim-legend">' + (prof.treatments || []).map(function (t) {
          var color = (t.courseKind === 'art' || t.courseKind === 'pd1' || t.courseKind === 'targeted') ? '#2d7d6b' : (t.courseKind === 'chemo' ? '#7c2d5e' : '#b36b12')
          return '<span><i style="background:' + color + '"></i>' + esc(t.title) + '（' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : '') + '）</span>'
        }).join('') + '</div>' : ''

    var checks = defs.map(function (d) {
      var checked = state.sel.indexOf(d.key) >= 0
      return '<label class="chk-pill' + (checked ? ' on' : '') + '">' +
        '<input type="checkbox" data-pick-metric="' + esc(d.key) + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="dot" style="background:' + esc(d.color) + '"></span>' +
        '<span>' + esc(d.shortTitle) + (d.chartMode === 'discrete_node' ? '（离散）' : '') + '</span>' +
      '</label>'
    }).join('')

    var pinBox = ''
    if (state.pinnedPoint) {
      var pp = state.pinnedPoint
      pinBox = '<div class="pin-box"><strong>已固定点位：' + esc(pp.title) + '</strong> · ' + esc(pp.date) + ' · <b>' + esc(pp.value) + ' ' + esc(pp.unit) + '</b>（' + esc(pp.org || '本人/门诊') + '）<button type="button" class="btn-mini" data-action="go-page" data-to="records">查看原始报告</button></div>'
    }

    return '<section class="card">' +
      '<div class="card-head"><div><h2>多指标病情一图秀</h2><p>各指标按全期范围独立归一化（0–100% 相对走势），顶部泳道展示化疗/西达本胺/放疗/ASCT；离散自评仅画节点不连线</p></div>' +
      '<div class="toolbar">' +
        '<select id="chart-range" aria-label="时间窗">' +
          '<option value="all"' + (state.range === 'all' ? ' selected' : '') + '>全部时间</option>' +
          '<option value="1y"' + (state.range === '1y' ? ' selected' : '') + '>近 1 年</option>' +
          '<option value="6m"' + (state.range === '6m' ? ' selected' : '') + '>近 6 个月</option>' +
          '<option value="3m"' + (state.range === '3m' ? ' selected' : '') + '>近 3 个月</option>' +
        '</select>' +
        '<label class="chk-pill' + (state.showEpisodes ? ' on' : '') + '"><input type="checkbox" id="toggle-episodes"' + (state.showEpisodes ? ' checked' : '') + '><span>显示治疗泳道</span></label>' +
      '</div></div>' +
      '<div class="metric-picker">' + checks + '</div>' +
      legendHtml +
      '<div class="chart-wrap"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="T 细胞淋巴瘤多指标一图秀">' +
        swimHtml + gridHtml + curvesHtml + axisHtml +
      '</svg></div>' +
      '<p class="chart-note">↑ 每条数值线按该指标全期范围独立归一化（0–100%），不代表不同指标数值可比；点击圆点可固定查看来源</p>' +
      pinBox +
      swimLegendHtml +
    '</section>'
  }

  function renderTimeline(prof, sub) {
    if (sub === 'tracks') {
      var gradeRows = labsFor(prof, 'TCL_NEURO_MUCOSITIS', 'all')
      return '<section class="card">' +
        '<div class="card-head"><div><h2>分类自评与护理轨（离散节点）</h2><p>周围神经病变与黏膜炎自评（0–3 级）为离散状态记录，不在曲线上强行连续插值</p></div></div>' +
        '<ul class="list">' + (gradeRows.map(function (r) {
          return '<li><div><strong>' + esc(r.date) + ' · ' + esc(r.value) + ' 级</strong><small>' + esc(r.note || r.carePhase || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无自评记录</li>') + '</ul>' +
      '</section>'
    }
    return renderOneChart(prof)
  }

  function renderTreatment(prof, sub) {
    var pt = prof.pathology || {}
    var addBtn = '<button type="button" class="btn-primary" data-action="add-treatment">＋ 记录新治疗事件</button>'

    if (sub === 'pathology') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>病理、免疫表型（CD30/ALK/EBER）与 Lugano 原话</h2><p>仅照录病理报告与病历原文，工作台绝不推算分期或预后评分</p></div>' + addBtn + '</div>' +
        '<div class="kv-grid">' +
          '<div><span>临床亚型</span><strong>' + esc(pt.tclSubtypeLabel || '待补充') + '</strong></div>' +
          '<div><span>Lugano 分期原话</span><strong>' + esc(pt.documentedLuganoText || '待补充') + '</strong></div>' +
          '<div><span>CD30 / ALK</span><strong>' + esc((pt.cd30PctText || pt.cd30Status || '待补充') + ' · ALK: ' + (pt.alkStatus || '待补充')) + '</strong></div>' +
          '<div><span>EBER / Ki-67</span><strong>' + esc('EBER: ' + (pt.eberStatus || '待补充') + ' · Ki-67: ' + (pt.ki67Text || '待补充')) + '</strong></div>' +
          '<div><span>活检部位</span><strong>' + esc(pt.biopsySite || '待补充') + '</strong></div>' +
          '<div><span>IPI / PINK-E 原话</span><strong>' + esc(pt.documentedIndexText || '待补充') + '</strong></div>' +
        '</div>' +
        '<div class="quote-box"><strong>组织学与免疫组化原文：</strong>' + esc(pt.histologyText || '暂无病理原文登记') + '</div>' +
        '<div class="card-foot-actions">' + addBtn + '</div>' +
      '</section>'
    }

    if (sub === 'ebv_hlh') {
      var logs = filterPublicRecords(prof.ebvHlhLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>血浆 EBV-DNA 监测与 HLH 预警日志</h2><p>同步记录 EBV-DNA 拷贝数、血清铁蛋白（500 ng/mL 参考线）、LDH、甘油三酯、纤维蛋白原与最高体温</p></div>' + addBtn + '</div>' +
        '<ul class="list">' + (logs.map(function (e) {
          var cls = Number(e.ferritinNgMl) >= 500 ? 'warn' : 'ok'
          return '<li><div><strong>' + esc(e.loggedOn) + ' · EBV-DNA ' + esc(e.ebvDnaLog != null ? e.ebvDnaLog + ' log10' : '—') + ' · 铁蛋白 ' + esc(e.ferritinNgMl != null ? e.ferritinNgMl + ' ng/mL' : '—') + '</strong> <span class="tag ' + cls + '">' + (Number(e.ferritinNgMl) >= 500 ? '≥500 HLH 预警参考' : '常规监测') + '</span>' +
            '<small>LDH: ' + esc(e.ldhUL ?? '—') + ' U/L · Fib: ' + esc(e.fibrinogenGL ?? '—') + ' g/L · 最高体温: ' + esc(e.feverTempC ?? '—') + '℃ · ' + esc(e.spleenNote || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无 EBV/HLH 监测记录</li>') + '</ul>' +
        '<div class="card-foot-actions">' + addBtn + '</div>' +
      '</section>'
    }

    var trs = prof.treatments || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>化疗（BV+CHP/P-GEMOX）、西达本胺、放疗、ASCT 与行动计划</h2><p>自动同步至「病情一图秀」顶部治疗泳道</p></div>' + addBtn + '</div>' +
      '<ul class="list">' + (trs.map(function (t) {
        return '<li><div><strong>' + esc(t.title) + '</strong> <span class="tag">' + esc(t.statusText || t.courseKind) + '</span>' +
          '<small>' + esc(t.startDate) + (t.endDate ? ' ～ ' + esc(t.endDate) : ' 至今') + ' · ' + esc(t.regimenText || '') + ' · ' + esc(t.org || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无治疗事件，点击右上角或底部按钮新增</li>') + '</ul>' +
      '<div class="quote-box"><strong>医生行动计划（原话照录）：</strong>' + esc(prof.actionPlan || '尚未录入医生行动计划原文') + '</div>' +
      '<div class="card-foot-actions">' + addBtn + '</div>' +
    '</section>'
  }

  function renderCare(prof, sub) {
    if (sub === 'neuro_mucositis') {
      var nms = filterPublicRecords(prof.neuroMucositisLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>周围神经病变与口腔/鼻腔黏膜炎护理</h2><p>记录 BV/奥沙利铂相关手足麻木与鼻腔/口腔黏膜自评（0–3 级离散节点）及日常护理</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-neuro">＋ 记录神经/黏膜</button></div>' +
        '<ul class="list">' + (nms.map(function (nm) {
          return '<li><div><strong>' + esc(nm.loggedOn) + ' · 神经 ' + esc(nm.pnLevel ?? 0) + ' 级 / 黏膜 ' + esc(nm.mucositisLevel ?? 0) + ' 级</strong>' +
            '<small>' + esc(nm.symptomSites || '') + ' · ' + esc(nm.careMeasure || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无神经与黏膜护理记录</li>') + '</ul></section>'
    }

    if (sub === 'asp_liver') {
      var als = filterPublicRecords(prof.aspLiverLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>培门冬酶 / 西达本胺肝功与凝血监测</h2><p>客观记录 ALT/AST、总胆红素、纤维蛋白原与血淀粉酶复查结果</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-asp-liver">＋ 登记肝功凝血</button></div>' +
        '<ul class="list">' + (als.map(function (a) {
          return '<li><div><strong>' + esc(a.loggedOn) + ' · ' + esc(a.regimenTrigger || '药物监测') + '</strong>' +
            '<small>ALT: ' + esc(a.altUL ?? '—') + ' U/L · TBIL: ' + esc(a.tbilUmolL ?? '—') + ' μmol/L · 纤维蛋白原: ' + esc(a.fibrinogenGL ?? '—') + ' g/L · ' + esc(a.interventionNote || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无肝功凝血监测记录</li>') + '</ul></section>'
    }

    if (sub === 'asct') {
      var afs = filterPublicRecords(prof.asctFollowups)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>造血干细胞移植（ASCT）与免疫重建随访</h2><p>记录干细胞回输 D0、粒系/血小板植入日期、西达本胺维持与 CMV/EBV/带状疱疹预防</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-asct">＋ 记录移植节点</button></div>' +
        '<ul class="list">' + (afs.map(function (f) {
          return '<li><div><strong>' + esc(f.loggedOn) + ' · ' + esc(f.milestoneKind) + '</strong>' +
            '<small>CD34+: ' + esc(f.cd34DoseText || '—') + ' · ' + esc(f.ancEngraftNote || '') + ' · ' + esc(f.maintenanceRegimen || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无移植随访记录</li>') + '</ul></section>'
    }

    var pets = filterPublicRecords(prof.petCtLogs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>PET-CT 影像评估与 Deauville 评分原话</h2><p>照录基线、中期与疗终 PET-CT 的 SUVmax 与 Deauville 5 分法原话</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-pet-ct">＋ 登记 PET-CT</button></div>' +
      '<ul class="list">' + (pets.map(function (pt) {
        return '<li><div><strong>' + esc(pt.scannedOn) + ' · ' + esc(pt.scanPurpose) + ' · SUVmax ' + fmtNum(pt.suvMax, 1) + '</strong> <span class="tag">' + esc(pt.deauvilleText || '待补充') + '</span>' +
          '<small>' + esc(pt.targetLesionSummary) + '（' + esc(pt.org || '') + '）</small></div></li>'
      }).join('') || '<li class="muted">暂无 PET-CT 记录</li>') + '</ul></section>'
  }

  function renderTrials(prof, sub) {
    var records = state.trialRecords || data().TRIAL_SAMPLES || []
    var total = state.trialSnapshotTotal || (data().TRIAL_SNAPSHOT_META && data().TRIAL_SNAPSHOT_META.totalRecords) || records.length
    var meta = data().TRIAL_SNAPSHOT_META || { snapshotDate: '2026-11-24' }
    var pt = prof.pathology || {}
    var defaultSubtype = pt.tclSubtype === 'enktl' ? 'enktl' : (pt.tclSubtype && pt.tclSubtype !== 'ctcl' ? 'ptcl_aitl_alcl' : 'all')
    var prefs = {
      type: state.trialType,
      region: state.trialRegion,
      subtype: state.trialSubtype === 'all' ? defaultSubtype : state.trialSubtype
    }
    var kw = String(state.trialKw || '').trim().toLowerCase()
    var savedSet = new Set(prof.savedTrials || [])

    var list = records.map(function (r) {
      var evalItems = global.TcellTrialMatch ? global.TcellTrialMatch.items(r, prefs) : []
      var sc = global.TcellTrialMatch ? global.TcellTrialMatch.score(evalItems) : { pct: null, ok: 0, m: 0, unknown: 1, tier: '需补充信息', reason: '' }
      return { r: r, items: evalItems, sc: sc }
    })

    if (sub === 'saved') {
      list = list.filter(function (x) { return savedSet.has(x.r.nctId) })
    }
    if (kw) {
      list = list.filter(function (x) {
        var hay = (x.r.nctId + ' ' + (x.r.title || '') + ' ' + (x.r.fullTitle || '') + ' ' + (x.r.conditions || []).join(' ')).toLowerCase()
        return hay.indexOf(kw) >= 0
      })
    }

    var toolbar = '<div class="toolbar">' +
      '<input id="trial-kw" type="search" value="' + esc(state.trialKw) + '" placeholder="检索 NCT 号 / 方案 / 药物（如 Chidamide、Brentuximab、P-GEMOX）">' +
      '<select id="trial-type" aria-label="研究类型">' +
        '<option value="all"' + (state.trialType === 'all' ? ' selected' : '') + '>全部研究类型</option>' +
        '<option value="interventional"' + (state.trialType === 'interventional' ? ' selected' : '') + '>干预性研究</option>' +
        '<option value="observational"' + (state.trialType === 'observational' ? ' selected' : '') + '>观察性研究</option>' +
      '</select>' +
      '<select id="trial-region" aria-label="地区偏好">' +
        '<option value="all"' + (state.trialRegion === 'all' ? ' selected' : '') + '>全球研究中心</option>' +
        '<option value="china"' + (state.trialRegion === 'china' ? ' selected' : '') + '>优先中国/港澳台中心</option>' +
      '</select>' +
      '<select id="trial-subtype" aria-label="临床亚型">' +
        '<option value="all"' + (state.trialSubtype === 'all' ? ' selected' : '') + '>按档案亚型（' + esc(pt.tclSubtypeLabel || '未设') + '）</option>' +
        '<option value="enktl"' + (state.trialSubtype === 'enktl' ? ' selected' : '') + '>ENKTL（结外 NK/T）</option>' +
        '<option value="ptcl_aitl_alcl"' + (state.trialSubtype === 'ptcl_aitl_alcl' ? ' selected' : '') + '>PTCL-NOS / AITL / ALCL</option>' +
        '<option value="ctcl"' + (state.trialSubtype === 'ctcl' ? ' selected' : '') + '>CTCL（皮肤 T 细胞）</option>' +
      '</select>' +
    '</div>'

    var cards = list.map(function (entry) {
      var r = entry.r
      var sc = entry.sc
      var isSaved = savedSet.has(r.nctId)
      var scoreCls = sc.pct == null ? 'yellow' : (sc.pct >= 75 ? '' : (sc.pct === 0 ? 'rose' : 'yellow'))
      var pctText = sc.pct == null ? '—' : (sc.pct + '%')
      var stars = sc.pct == null ? '需补充' : (sc.pct >= 75 ? '★★★' : (sc.pct >= 40 ? '★★☆' : '☆☆☆'))
      var evHtml = entry.items.map(function (it) {
        return '<li><span class="ev-st">' + esc(it.state) + '</span><div><strong>' + esc(it.label) + '</strong><small>' + esc(it.got) + '</small></div></li>'
      }).join('')

      return '<article class="trial-card">' +
        '<div class="tc-main">' +
          '<div class="tc-head">' +
            '<span class="pill-tag">' + esc(r.nctId) + '</span>' +
            '<span class="tag">' + esc(r.overallStatus || '未知') + ' · 未核实</span>' +
            (r.hasChinaSite ? '<span class="tag ok">含中国中心</span>' : '') +
            '<button type="button" class="btn-mini" data-toggle-trial="' + esc(r.nctId) + '">' + (isSaved ? '★ 已收藏' : '☆ 收藏') + '</button>' +
          '</div>' +
          '<h3>' + esc(r.title || r.fullTitle) + '</h3>' +
          '<div class="trial-three-elements">' +
            '<div><strong>① 患者基线</strong><p>' + esc(r.baselineSummary || '需核实官方登记页亚型与既往治疗线数要求') + '</p></div>' +
            '<div><strong>② 入组匹配条件</strong><p>' + esc(r.criteriaSummary || '见下方逐条三态证据链') + '</p></div>' +
            '<div><strong>③ 临床终点与结果</strong><p>' + esc(r.outcomesSummary || '暂无公布结果，登记状态未核实') + '</p></div>' +
          '</div>' +
          '<ul class="ev-list">' + evHtml + '</ul>' +
        '</div>' +
        '<div class="tc-score ' + scoreCls + '">' +
          '<small>登记字段符合度</small>' +
          '<b>' + esc(pctText) + '</b>' +
          '<small>' + esc(stars + ' · ' + sc.tier) + '</small>' +
          '<small>' + esc(sc.ok + ' / ' + sc.m + ' 项对得上') + '</small>' +
          '<small>待确认 ' + esc(sc.unknown) + ' 项</small>' +
          '<small>不是入组资格 · 未核实</small>' +
        '</div>' +
      '</article>'
    }).join('') || '<p class="muted">当前筛选条件下暂无匹配记录（快照共 ' + total + ' 条）。</p>'

    return '<section class="card">' +
      '<div class="card-head"><div><h2>T 细胞淋巴瘤临床试验快照对账</h2><p>快照 ' + esc(meta.snapshotDate) + ' · 库内共 ' + esc(total) + ' 条（展示代表样本 ' + records.length + ' 条）· 登记状态未核实，不是入组资格，健康人群/预防性疫苗一律排除</p></div></div>' +
      toolbar +
      '<div class="trial-list">' + cards + '</div>' +
    '</section>'
  }

  function renderRecords(prof, sub) {
    if (sub === 'mineru') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>MinerU 文档解析闭环</h2><p>上传病历/化验单 PDF，抽取文本后进入待核对候选队列，人工确认才落库</p></div></div>' +
        '<p class="muted">当前状态：' + (state.mineruConfigured ? '已配置 Token（' + esc(state.mineruMasked) + '）' : '未配置云端 Token，可使用本机文本解析或前往「全局设置」填写 Token') + '</p>' +
        '<div class="actions-row"><button type="button" class="btn-primary" data-action="mineru-demo">模拟抽取示例化验单</button><button type="button" class="btn-ghost" data-action="go-page" data-to="settings">配置 Token</button></div>' +
      '</section>'
    }
    if (sub === 'candidates') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>待核对候选队列（in_use = 0）</h2><p>解析结果不会自动进入正式库，需患者逐条核对采用</p></div></div>' +
        '<ul class="list">' + (state.mineruCandidates.map(function (c) {
          return '<li><div><strong>' + esc(c.date) + ' · ' + esc(c.metricKey) + ' = ' + esc(c.value) + ' ' + esc(c.unit) + '</strong><small>来源：' + esc(c.source) + ' · ' + esc(c.note) + '</small></div>' +
            '<button type="button" class="btn-mini" data-adopt-cand="' + esc(c.id) + '">核对入库</button></li>'
        }).join('') || '<li class="muted">暂无待核对候选</li>') + '</ul></section>'
    }

    var reps = filterPublicRecords(prof.reports)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>资料库与报告原文</h2><p>保留原件登记状态与客观摘录</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-report">＋ 登记报告</button></div>' +
      '<ul class="list">' + (reps.map(function (r) {
        return '<li><div><strong>' + esc(r.title) + '</strong> <span class="tag">' + esc(r.sourceState || '已登记') + '</span>' +
          '<small>' + esc(r.reportedOn || '') + ' · ' + esc(r.keyFinding || '') + '</small></div>' +
          '<button type="button" class="btn-mini" data-view-report="' + esc(r.id) + '">查看原文</button></li>'
      }).join('') || '<li class="muted">暂无报告登记</li>') + '</ul></section>'
  }

  function renderVisits(prof, sub) {
    if (sub === 'feelings') {
      var feels = prof.feelings || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>私密记录区（is_private = 1 强制隔离）</h2><p>本区内容绝不进入看板摘要、复诊导出或 AI 对话上下文</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-feeling">＋ 写私密记录</button></div>' +
        '<ul class="list">' + (feels.map(function (f) {
          return '<li><div><strong>' + esc(f.notedOn) + ' · ' + esc(f.topic || '私密感受') + '</strong> <span class="tag warn">私密隔离</span>' +
            '<p>' + esc(f.body) + '</p></div></li>'
        }).join('') || '<li class="muted">暂无私密记录</li>') + '</ul></section>'
    }
    if (sub === 'hospitals') {
      var hs = prof.hospitals || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>就诊医院信息</h2><p>记录主诊医院、血液淋巴瘤科、放疗科或移植随访门诊信息</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-hospital">＋ 添加医院</button></div>' +
        '<ul class="list">' + (hs.map(function (h) {
          return '<li><div><strong>' + esc(h.name) + '</strong><small>' + esc(h.dept || '') + ' · ' + esc(h.contact || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无就诊医院信息</li>') + '</ul></section>'
    }
    var preps = filterPublicRecords(prof.visitPrep)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>复诊问题与脱敏导出</h2><p>仅导出公开记录，自动排除私密日记</p></div>' +
      '<div class="actions-row"><button type="button" class="btn-ghost" data-action="draft-visit">送到 AI 整理</button><button type="button" class="btn-primary" data-action="add-prep">＋ 添加问题</button></div></div>' +
      '<ul class="list">' + (preps.map(function (v) {
        return '<li><div><strong>' + esc(v.content) + '</strong><small>' + esc(v.sourceRef || '') + ' · ' + esc(v.addedOn || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无复诊问题</li>') + '</ul></section>'
  }

  function renderSettings(prof, sub) {
    if (sub === 'mineru') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>MinerU 解析与 Token 配置</h2><p>密钥保存在本机 0600 文件，不落数据库、不回显全文</p></div></div>' +
        '<div class="form-row"><input id="mineru-token-input" type="password" placeholder="粘贴 MinerU API Token"><button type="button" class="btn-primary" data-action="save-mineru">保存 Token</button></div>' +
      '</section>'
    }
    if (sub === 'snapshot') {
      var meta = data().TRIAL_SNAPSHOT_META || { snapshotDate: '2026-11-24', totalRecords: 326 }
      return '<section class="card">' +
        '<div class="card-head"><div><h2>临床试验快照状态</h2><p>离线快照来自 ClinicalTrials.gov API v2，只作粗筛对账</p></div></div>' +
        '<div class="kv-grid"><div><span>快照日期</span><strong>' + esc(meta.snapshotDate) + '</strong></div><div><span>收录条数</span><strong>' + esc(meta.totalRecords || 326) + ' 条</strong></div></div>' +
      '</section>'
    }
    return '<section class="card">' +
      '<div class="card-head"><div><h2>本机安全资料目录</h2><p>禁止选在用户主目录、桌面、下载根目录或系统临时目录</p></div></div>' +
      '<div class="form-row"><input id="data-root-input" type="text" value="' + esc(state.dataRoot) + '" placeholder="例如 /Users/yourname/Documents/TCellPal-Data"><button type="button" class="btn-primary" data-action="save-root">保存目录</button></div>' +
    '</section>'
  }

  function render() {
    var prof = curProfile()
    renderProfileSelect()
    renderNav()
    renderTopAndSubtabs()
    var main = $('#main')
    if (!main || !prof) return
    var sub = curSub(state.page)
    var html = ''
    if (state.page === 'dashboard') html = renderDashboard(prof, sub)
    else if (state.page === 'metrics') html = renderMetrics(prof, sub)
    else if (state.page === 'timeline') html = renderTimeline(prof, sub)
    else if (state.page === 'treatment') html = renderTreatment(prof, sub)
    else if (state.page === 'care') html = renderCare(prof, sub)
    else if (state.page === 'trials') html = renderTrials(prof, sub)
    else if (state.page === 'records') html = renderRecords(prof, sub)
    else if (state.page === 'visits') html = renderVisits(prof, sub)
    else if (state.page === 'settings') html = renderSettings(prof, sub)
    main.innerHTML = html
  }

  function openDialog(title, bodyHtml, onSubmit) {
    var dlg = $('#dialog')
    if (!dlg) return
    $('#dialog-title').textContent = title
    $('#dialog-body').innerHTML = bodyHtml
    dlg._onSubmit = onSubmit
    if (typeof dlg.showModal === 'function') dlg.showModal()
    else dlg.setAttribute('open', 'open')
  }

  function closeDialog() {
    var dlg = $('#dialog')
    if (!dlg) return
    if (typeof dlg.close === 'function') dlg.close()
    else dlg.removeAttribute('open')
  }

  function postRecord(kind, payload, isPrivate) {
    var prof = curProfile()
    if (!prof) return Promise.reject(new Error('无当前档案'))
    if (location.protocol === 'file:') {
      return Promise.resolve({ ok: true, localOnly: true })
    }
    return fetch(apiUrl('/api/records'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: kind, profileKey: prof.id, payload: payload, private: Boolean(isPrivate) })
    }).then(function (r) {
      if (!r.ok) return r.json().then(function (e) { throw new Error(e.error || ('HTTP ' + r.status)) })
      return r.json()
    })
  }

  function openAddTreatmentDialog() {
    var today = data().TODAY || '2026-11-24'
    openDialog('记录新治疗事件（T 细胞淋巴瘤专科）', '' +
      '<label>治疗类型<select name="courseKind">' +
        '<option value="chemo">系统化疗（BV+CHP / P-GEMOX / SMILE 等）</option>' +
        '<option value="targeted_epigenetic">表观遗传/靶向（西达本胺 / 阿扎胞苷 / 戈利昔替尼）</option>' +
        '<option value="radio">局部放疗（鼻腔/受累野 IMRT）</option>' +
        '<option value="asct">造血干细胞移植（ASCT / Allo-SCT）</option>' +
        '<option value="supportive">支持/护肝/抗感染预处理</option>' +
      '</select></label>' +
      '<label>治疗名称（简短标签）<input name="title" required placeholder="如 P-GEMOX 第 3 周期 / 西达本胺维持"></label>' +
      '<label>开始日期<input name="startDate" type="date" required value="' + esc(today) + '"></label>' +
      '<label>结束日期（进行中可留空）<input name="endDate" type="date"></label>' +
      '<label>方案/剂量原话<input name="regimenText" placeholder="如 BV+CHP q21d 或 西达本胺 20mg biw 或 50Gy/25F"></label>' +
      '<label>状态<select name="statusText"><option value="已完成">已完成</option><option value="进行中">进行中</option><option value="计划中">计划中</option></select></label>' +
      '<label>就诊医院/科室<input name="org" placeholder="如 血液淋巴瘤科 / 移植病房"></label>' +
      '<label>备注<textarea name="note" rows="2" placeholder="客观记录不良反应或医嘱备注"></textarea></label>',
      function (fd) {
        var payload = {
          courseKind: fd.get('courseKind'),
          title: String(fd.get('title') || '').trim(),
          startDate: fd.get('startDate'),
          endDate: fd.get('endDate') || null,
          regimenText: String(fd.get('regimenText') || '').trim(),
          statusText: fd.get('statusText'),
          org: String(fd.get('org') || '').trim(),
          note: String(fd.get('note') || '').trim()
        }
        if (!payload.title || !payload.startDate) { toast('请填写治疗名称与开始日期'); return }
        postRecord('treatment', payload, false).then(function () {
          var prof = curProfile()
          prof.treatments = prof.treatments || []
          prof.treatments.push(Object.assign({ id: 'tr-' + Date.now() }, payload))
          closeDialog()
          render()
          toast('已记录治疗事件并落库本机 SQLite')
        }).catch(function (e) { toast('保存失败：' + e.message) })
      }
    )
  }

  function openNewProfileDialog() {
    openDialog('新建患者档案', '' +
      '<label>档案名称 / 昵称<input name="name" required maxlength="40" placeholder="如 陈先生（个人随访）"></label>' +
      '<label>年龄（选填）<input name="ageYears" type="number" min="1" max="120" placeholder="如 45"></label>' +
      '<label>亚型或备注标签<input name="meta" placeholder="如 PTCL-NOS · 门诊随访"></label>',
      function (fd) {
        var name = String(fd.get('name') || '').trim()
        var age = fd.get('ageYears') ? Number(fd.get('ageYears')) : null
        var meta = String(fd.get('meta') || '').trim()
        if (!name) { toast('请填写档案名称'); return }
        var doneLocal = function (key) {
          profiles().push({
            id: key, name: name, ageYears: age, tag: meta || '个人随访档案',
            headline: '新建个人随访档案（is_demo=0），可点击「记录化验」与「记录新治疗事件」开始记录。',
            isDemo: false, pathology: {}, ebvHlhLogs: [], treatments: [], labs: [],
            petCtLogs: [], neuroMucositisLogs: [], aspLiverLogs: [], asctFollowups: [],
            meds: [], visitPrep: [], feelings: [], reports: [], docs: [], hospitals: [], savedTrials: []
          })
          state.profileId = key
          closeDialog()
          render()
          toast('已创建新档案：' + name)
        }
        if (location.protocol === 'file:') { doneLocal('local-' + Date.now()); return }
        fetch(apiUrl('/api/subjects'), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ name: name, ageYears: age, meta: meta })
        }).then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status)
          return r.json()
        }).then(function (res) {
          doneLocal(res.profileKey || ('local-' + Date.now()))
        }).catch(function (e) { toast('新建失败：' + e.message) })
      }
    )
  }

  function openAddLabDialog() {
    var today = data().TODAY || '2026-11-24'
    var opts = metricDefs().map(function (m) {
      return '<option value="' + esc(m.key) + '">' + esc(m.shortTitle + '（' + m.unit + '）') + '</option>'
    }).join('')
    openDialog('录入化验 / 监测指标', '' +
      '<label>指标项目<select name="metricKey">' + opts + '</select></label>' +
      '<label>日期<input name="date" type="date" required value="' + esc(today) + '"></label>' +
      '<label>数值<input name="value" type="number" step="0.01" required placeholder="输入客观数值"></label>' +
      '<label>分轨阶段<select name="carePhase"><option value="维持随访期">维持随访期</option><option value="初诊基线">初诊基线</option><option value="诱导化疗期">诱导化疗期</option><option value="放疗期">放疗期</option><option value="移植巩固期">移植巩固期</option></select></label>' +
      '<label>检验机构<input name="org" value="检验科"></label>' +
      '<label>备注<input name="note" placeholder="可选"></label>',
      function (fd) {
        var mKey = fd.get('metricKey')
        var def = metricByKey(mKey)
        var payload = {
          metricKey: mKey,
          date: fd.get('date'),
          value: Number(fd.get('value')),
          unit: def ? def.unit : '',
          carePhase: fd.get('carePhase'),
          org: String(fd.get('org') || '').trim(),
          note: String(fd.get('note') || '').trim()
        }
        postRecord('lab', payload, false).then(function () {
          var prof = curProfile()
          prof.labs = prof.labs || []
          prof.labs.push(Object.assign({ id: 'lab-' + Date.now() }, payload))
          closeDialog()
          render()
          toast('化验记录已保存')
        }).catch(function (e) { toast('保存失败：' + e.message) })
      }
    )
  }

  var pageView = global.createPageView ? global.createPageView() : null
  if (pageView) {
    pageView.defineAll([
      {
        key: 'pathology',
        title: '病理报告',
        crumb: '病理报告',
        render: function (el) {
          var profPv = curProfile()
          var ptPv = (profPv && profPv.pathology) || {}
          el.innerHTML = '<section class="card">' +
            '<div class="card-head"><div><h2>' + esc(ptPv.tclSubtypeLabel || 'T 细胞淋巴瘤病理') + '</h2><p>活检部位：' + esc(ptPv.biopsySite || '—') + ' · 报告日期：' + esc(ptPv.specimenDate || '—') + '</p></div>' +
            '<button type="button" class="pv-btn" data-open="report">查看报告原文</button></div>' +
            '<div class="quote-box"><strong>组织学与免疫组化原文：</strong>' + esc(ptPv.histologyText || '暂无病理原文登记') + '</div>' +
            '<div class="kv-grid"><div><span>Lugano 分期原话</span><strong>' + esc(ptPv.documentedLuganoText || '—') + '</strong></div>' +
            '<div><span>IPI / PINK-E 原话</span><strong>' + esc(ptPv.documentedIndexText || '—') + '</strong></div>' +
            '<div><span>CD30 / ALK / EBER</span><strong>' + esc((ptPv.cd30PctText || ptPv.cd30Status || '—') + ' / ALK:' + (ptPv.alkStatus || '—') + ' / EBER:' + (ptPv.eberStatus || '—')) + '</strong></div></div>' +
          '</section>'
        }
      },
      {
        key: 'report',
        title: '报告原文',
        crumb: '报告原文',
        render: function (el) {
          var profPv = curProfile()
          var ptPv = (profPv && profPv.pathology) || {}
          var firstRep = (profPv && profPv.reports && profPv.reports[0]) || { title: '病理与检验原件摘录', reportedOn: '2026-11-24', keyFinding: ptPv.histologyText || '暂无原件摘录' }
          el.innerHTML = '<section class="card"><h3>' + esc(firstRep.title) + '</h3><p>' + esc(firstRep.fullText || firstRep.keyFinding || '暂无正文') + '</p></section>'
        }
      },
      {
        key: 'labs',
        title: '化验记录',
        crumb: '化验记录',
        render: function (el) {
          el.innerHTML = renderMetrics(curProfile(), 'table')
        }
      },
      {
        key: 'chart',
        title: '病情一图秀',
        crumb: '一图秀',
        render: function (el) {
          el.innerHTML = renderOneChart(curProfile())
        }
      }
    ])
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('[data-page]')
      if (navBtn) {
        state.page = navBtn.getAttribute('data-page')
        render()
        return
      }
      var subBtn = ev.target.closest('[data-sub]')
      if (subBtn) {
        state.sub[state.page] = subBtn.getAttribute('data-sub')
        render()
        return
      }
      var flipCard = ev.target.closest('[data-flip]')
      if (flipCard) {
        var fk = flipCard.getAttribute('data-flip')
        state.flipped[fk] = !state.flipped[fk]
        flipCard.classList.toggle('flipped', state.flipped[fk])
        return
      }
      var pinDot = ev.target.closest('[data-pin-metric]')
      if (pinDot) {
        var mk = pinDot.getAttribute('data-pin-metric')
        var idx = Number(pinDot.getAttribute('data-pin-idx'))
        var def = metricByKey(mk)
        var rows = labsFor(curProfile(), mk, state.range)
        var row = rows[idx]
        if (def && row) {
          state.pinnedPoint = { title: def.shortTitle, date: row.date, value: row.value, unit: def.unit, org: row.org }
          render()
        }
        return
      }
      var toggleTrial = ev.target.closest('[data-toggle-trial]')
      if (toggleTrial) {
        var nct = toggleTrial.getAttribute('data-toggle-trial')
        var prof = curProfile()
        prof.savedTrials = prof.savedTrials || []
        var i = prof.savedTrials.indexOf(nct)
        if (i >= 0) prof.savedTrials.splice(i, 1)
        else prof.savedTrials.push(nct)
        render()
        toast(i >= 0 ? '已取消收藏 ' + nct : '已收藏 ' + nct)
        return
      }
      var openPv = ev.target.closest('[data-open]')
      if (openPv && pageView) {
        pageView.open(openPv.getAttribute('data-open'))
        return
      }
      var viewRep = ev.target.closest('[data-view-report]')
      if (viewRep) {
        var rid = viewRep.getAttribute('data-view-report')
        var rep = (curProfile().reports || []).find(function (x) { return x.id === rid })
        if (rep && pageView) {
          pageView.open({
            key: 'report-' + rid,
            title: rep.title,
            crumb: rep.reportedOn || '报告原文',
            render: function (el) {
              el.innerHTML = '<section class="card"><h3>' + esc(rep.title) + '</h3><p>' + esc(rep.fullText || rep.keyFinding || '暂无正文') + '</p></section>'
            }
          })
        } else if (rep) {
          openDialog(rep.title, '<p>' + esc(rep.fullText || rep.keyFinding) + '</p>', function () { closeDialog() })
        }
        return
      }
      var adoptBtn = ev.target.closest('[data-adopt-cand]')
      if (adoptBtn) {
        var cid = adoptBtn.getAttribute('data-adopt-cand')
        var ci = state.mineruCandidates.findIndex(function (c) { return c.id === cid })
        if (ci >= 0) {
          var cand = state.mineruCandidates[ci]
          postRecord('lab', { metricKey: cand.metricKey, date: cand.date, value: cand.value, unit: cand.unit, org: cand.source }, false).then(function () {
            curProfile().labs.push({ id: 'lab-' + Date.now(), metricKey: cand.metricKey, date: cand.date, value: cand.value, unit: cand.unit, org: cand.source })
            state.mineruCandidates.splice(ci, 1)
            render()
            toast('已核对并写入正式化验记录')
          }).catch(function (e) { toast('采用失败：' + e.message) })
        }
        return
      }

      var actBtn = ev.target.closest('[data-action]')
      if (!actBtn) return
      var act = actBtn.getAttribute('data-action')
      var today = data().TODAY || '2026-11-24'
      if (act === 'go-page') {
        state.page = actBtn.getAttribute('data-to') || 'dashboard'
        render()
      } else if (act === 'add-treatment') {
        openAddTreatmentDialog()
      } else if (act === 'create-subject') {
        openNewProfileDialog()
      } else if (act === 'add-lab') {
        openAddLabDialog()
      } else if (act === 'add-ebv-hlh') {
        openDialog('记录 EBV-DNA 与 HLH 预警指标', '<label>日期<input name="loggedOn" type="date" required value="' + esc(today) + '"></label><label>EBV-DNA（log10 cp/mL）<input name="ebvDnaLog" type="number" step="0.01"></label><label>血清铁蛋白（ng/mL）<input name="ferritinNgMl" type="number" step="1"></label><label>LDH（U/L）<input name="ldhUL" type="number" step="1"></label><label>最高体温（℃）<input name="feverTempC" type="number" step="0.1"></label>', function (fd) {
          var p = { loggedOn: fd.get('loggedOn'), ebvDnaLog: fd.get('ebvDnaLog') ? Number(fd.get('ebvDnaLog')) : null, ferritinNgMl: fd.get('ferritinNgMl') ? Number(fd.get('ferritinNgMl')) : null, ldhUL: fd.get('ldhUL') ? Number(fd.get('ldhUL')) : null, feverTempC: fd.get('feverTempC') ? Number(fd.get('feverTempC')) : null }
          postRecord('ebv_hlh', p, false).then(function () { curProfile().ebvHlhLogs.push(p); closeDialog(); render(); toast('已记录 EBV/HLH 指标') })
        })
      } else if (act === 'add-pet-ct') {
        openDialog('登记 PET-CT 评估', '<label>检查日期<input name="scannedOn" type="date" required value="' + esc(today) + '"></label><label>评估目的<select name="scanPurpose"><option value="基线分期">基线分期</option><option value="中期评估">中期评估</option><option value="疗终评估">疗终评估</option><option value="随访复查">随访复查</option></select></label><label>SUVmax<input name="suvMax" type="number" step="0.1"></label><label>Deauville 评分原话<input name="deauvilleText" placeholder="如 Deauville 2 分"></label><label>病灶摘要<textarea name="targetLesionSummary" rows="2" required></textarea></label>', function (fd) {
          var p = { scannedOn: fd.get('scannedOn'), scanPurpose: fd.get('scanPurpose'), suvMax: fd.get('suvMax') ? Number(fd.get('suvMax')) : null, deauvilleText: fd.get('deauvilleText'), targetLesionSummary: fd.get('targetLesionSummary') }
          postRecord('pet_ct', p, false).then(function () { curProfile().petCtLogs.push(p); closeDialog(); render(); toast('已登记 PET-CT 评估') })
        })
      } else if (act === 'add-neuro') {
        openDialog('记录周围神经与黏膜炎自评', '<label>日期<input name="loggedOn" type="date" required value="' + esc(today) + '"></label><label>周围神经麻木（0-3级）<input name="pnLevel" type="number" min="0" max="3" value="0"></label><label>口腔/鼻腔黏膜炎（0-3级）<input name="mucositisLevel" type="number" min="0" max="3" value="0"></label><label>部位与表现<input name="symptomSites" placeholder="如 双手指尖轻度麻木"></label><label>护理措施<input name="careMeasure" placeholder="如 生理盐水鼻腔冲洗"></label>', function (fd) {
          var p = { loggedOn: fd.get('loggedOn'), pnLevel: Number(fd.get('pnLevel') || 0), mucositisLevel: Number(fd.get('mucositisLevel') || 0), symptomSites: fd.get('symptomSites'), careMeasure: fd.get('careMeasure') }
          postRecord('neuro_mucositis', p, false).then(function () { curProfile().neuroMucositisLogs.push(p); closeDialog(); render(); toast('已记录神经与黏膜自评') })
        })
      } else if (act === 'add-asp-liver') {
        openDialog('登记培门冬酶/西达本胺肝功凝血', '<label>日期<input name="loggedOn" type="date" required value="' + esc(today) + '"></label><label>关联方案<input name="regimenTrigger" value="培门冬酶 / 西达本胺"></label><label>ALT (U/L)<input name="altUL" type="number" step="1"></label><label>纤维蛋白原 (g/L)<input name="fibrinogenGL" type="number" step="0.1"></label><label>医嘱处理<input name="interventionNote"></label>', function (fd) {
          var p = { loggedOn: fd.get('loggedOn'), regimenTrigger: fd.get('regimenTrigger'), altUL: fd.get('altUL') ? Number(fd.get('altUL')) : null, fibrinogenGL: fd.get('fibrinogenGL') ? Number(fd.get('fibrinogenGL')) : null, interventionNote: fd.get('interventionNote') }
          postRecord('asp_liver', p, false).then(function () { curProfile().aspLiverLogs.push(p); closeDialog(); render(); toast('已登记肝功凝血') })
        })
      } else if (act === 'add-asct') {
        openDialog('记录造血干细胞移植（ASCT）随访节点', '<label>日期<input name="loggedOn" type="date" required value="' + esc(today) + '"></label><label>阶段节点<input name="milestoneKind" required placeholder="如 干细胞回输D0 / 免疫重建随访"></label><label>植入与血象客观记录<input name="ancEngraftNote"></label><label>维持方案<input name="maintenanceRegimen" placeholder="如 西达本胺 20mg biw"></label>', function (fd) {
          var p = { loggedOn: fd.get('loggedOn'), milestoneKind: fd.get('milestoneKind'), ancEngraftNote: fd.get('ancEngraftNote'), maintenanceRegimen: fd.get('maintenanceRegimen') }
          postRecord('asct', p, false).then(function () { curProfile().asctFollowups.push(p); closeDialog(); render(); toast('已记录移植随访节点') })
        })
      } else if (act === 'add-prep') {
        openDialog('添加复诊待问问题', '<label>问题内容<textarea name="content" rows="3" required></textarea></label><label>来源备注<input name="sourceRef" placeholder="如 EBV-DNA 与 PET-CT 复查"></label>', function (fd) {
          var p = { content: fd.get('content'), sourceRef: fd.get('sourceRef'), addedOn: today }
          postRecord('visit_prep', p, false).then(function () { curProfile().visitPrep.push(p); closeDialog(); render(); toast('已添加复诊问题') })
        })
      } else if (act === 'add-feeling') {
        openDialog('写私密感受记录（is_private=1）', '<label>主题<input name="topic" placeholder="如 治疗顾虑 / 复诊心情"></label><label>内容（绝不进入摘要/导出/AI）<textarea name="body" rows="3" required></textarea></label>', function (fd) {
          var p = { notedOn: today, topic: fd.get('topic'), body: fd.get('body'), private: true }
          postRecord('feelings', p, true).then(function () { curProfile().feelings.push(p); closeDialog(); render(); toast('已保存私密记录') })
        })
      } else if (act === 'add-hospital') {
        openDialog('添加就诊医院', '<label>医院名称<input name="name" required></label><label>科室<input name="dept"></label><label>地址/备注<input name="contact"></label>', function (fd) {
          var body = { profileKey: curProfile().id, name: fd.get('name'), dept: fd.get('dept'), contact: fd.get('contact') }
          if (location.protocol !== 'file:') {
            fetch(apiUrl('/api/hospitals'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
          }
          curProfile().hospitals.push(body); closeDialog(); render(); toast('已添加医院')
        })
      } else if (act === 'add-report') {
        openDialog('登记医疗报告', '<label>报告标题<input name="title" required></label><label>摘要原文<textarea name="keyFinding" rows="3"></textarea></label>', function (fd) {
          var p = { title: fd.get('title'), keyFinding: fd.get('keyFinding'), reportedOn: today, sourceState: '原件已登记' }
          postRecord('report', p, false).then(function () { curProfile().reports.push(Object.assign({ id: 'rep-' + Date.now() }, p)); closeDialog(); render(); toast('已登记报告') })
        })
      } else if (act === 'draft-visit') {
        var prof = curProfile()
        var pubPreps = filterPublicRecords(prof.visitPrep).map(function (v) { return '- ' + v.content }).join('\n')
        sendDraftToAgent('请帮我把以下客观复诊问题与指标整理成给主诊医生的简明提纲（仅供本人就诊准备，不做诊断）：\n' + (pubPreps || '暂无待问条目'))
      } else if (act === 'save-root') {
        var dir = ($('#data-root-input') && $('#data-root-input').value || '').trim()
        if (isForbiddenDir(dir)) { toast('目录不合法：禁止用户主目录、桌面、下载或系统临时目录'); return }
        state.dataRoot = dir
        if (location.protocol !== 'file:') {
          fetch(apiUrl('/api/root'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ dir: dir }) })
            .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); toast('安全资料目录已保存') })
            .catch(function (e) { toast('保存失败：' + e.message) })
        } else toast('安全资料目录已记录（演示态）')
      } else if (act === 'save-mineru') {
        var tok = ($('#mineru-token-input') && $('#mineru-token-input').value || '').trim()
        if (!tok) { toast('请输入 Token'); return }
        if (location.protocol !== 'file:') {
          fetch(apiUrl('/api/mineru/token'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: tok }) })
            .then(function (r) { return r.json() })
            .then(function (d) { state.mineruConfigured = true; state.mineruMasked = d.masked || '***'; render(); toast('MinerU Token 已保存') })
        } else { state.mineruConfigured = true; state.mineruMasked = 'demo***'; render(); toast('演示态已记录') }
      } else if (act === 'mineru-demo') {
        state.mineruCandidates.push({ id: 'cand-' + Date.now(), target: 'lab', metricKey: 'LDH', date: today, value: 218, unit: 'U/L', source: '生化复查单.pdf', note: '待人工核对' })
        state.page = 'records'; state.sub.records = 'candidates'; render(); toast('已抽取 1 条候选记录，请人工核对')
      }
    })

    document.addEventListener('change', function (ev) {
      if (ev.target.id === 'profile-select') {
        state.profileId = ev.target.value
        state.pinnedPoint = null
        render()
      } else if (ev.target.id === 'chart-range') {
        state.range = ev.target.value
        render()
      } else if (ev.target.id === 'toggle-episodes') {
        state.showEpisodes = ev.target.checked
        render()
      } else if (ev.target.hasAttribute('data-pick-metric')) {
        var k = ev.target.getAttribute('data-pick-metric')
        if (ev.target.checked) {
          if (state.sel.length >= 4) {
            ev.target.checked = false
            toast('一图秀最多同屏对比 4 项指标')
            return
          }
          if (state.sel.indexOf(k) < 0) state.sel.push(k)
        } else {
          state.sel = state.sel.filter(function (x) { return x !== k })
        }
        render()
      } else if (ev.target.id === 'trial-type') {
        state.trialType = ev.target.value
        render()
      } else if (ev.target.id === 'trial-region') {
        state.trialRegion = ev.target.value
        render()
      } else if (ev.target.id === 'trial-subtype') {
        state.trialSubtype = ev.target.value
        render()
      }
    })

    document.addEventListener('input', function (ev) {
      if (ev.target.id === 'trial-kw') {
        state.trialKw = ev.target.value
        render()
      }
    })

    var dlgForm = $('#dialog-form')
    if (dlgForm) {
      dlgForm.addEventListener('submit', function (ev) {
        ev.preventDefault()
        var dlg = $('#dialog')
        if (dlg && typeof dlg._onSubmit === 'function') dlg._onSubmit(new FormData(dlgForm))
      })
    }
    var dlgClose = $('#dialog-close')
    var dlgCancel = $('#dialog-cancel')
    if (dlgClose) dlgClose.addEventListener('click', closeDialog)
    if (dlgCancel) dlgCancel.addEventListener('click', closeDialog)

    var btnTheme = $('#btn-theme')
    if (btnTheme) btnTheme.addEventListener('click', function () {
      state.theme = state.theme === 'healing-paper' ? 'clinical-sage' : 'healing-paper'
      document.documentElement.setAttribute('data-theme', state.theme)
    })
    var btnFont = $('#btn-font')
    if (btnFont) btnFont.addEventListener('click', function () {
      state.largeFont = !state.largeFont
      document.documentElement.style.setProperty('--font', state.largeFont ? '17px' : '15px')
    })
    var btnMenu = $('#btn-menu')
    if (btnMenu) btnMenu.addEventListener('click', function () {
      var sb = $('#sidebar')
      if (sb) sb.classList.toggle('open')
    })
    var btnPrimer = $('#btn-primer')
    if (btnPrimer) btnPrimer.addEventListener('click', function () {
      if (global.DiseasePrimer && typeof global.DiseasePrimer.open === 'function') global.DiseasePrimer.open()
    })
    var agToggle = $('#agent-toggle')
    var agClose = $('#btn-agent-close')
    if (agToggle) agToggle.addEventListener('click', function () {
      var p = $('#agent-pane')
      if (p) p.classList.toggle('collapsed')
    })
    if (agClose) agClose.addEventListener('click', function () {
      var p = $('#agent-pane')
      if (p) p.classList.add('collapsed')
    })
  }

  function boot() {
    var list = profiles()
    if (list.length) state.profileId = list[0].id
    bindEvents()
    render()
    if (pageView) pageView.openFromHash()
  }

  global.TCELL_APP = {
    APP_INFO: APP_INFO,
    PAGES: PAGES,
    ROUTES: ROUTES,
    state: state,
    render: render,
    filterPublicRecords: filterPublicRecords,
    countPrivateRecords: countPrivateRecords
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
  else boot()
})(typeof window !== 'undefined' ? window : globalThis)


/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.TCELL_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    var app = window.TCELL_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[tcellpal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.TCELL_APP) {
      window.TCELL_APP.state.trialRecords = t.records
      if (t.total) window.TCELL_APP.state.trialSnapshotTotal = t.total
      if (window.TCELL_APP.state.page === 'trials') window.TCELL_APP.render()
    }
  }).catch(function () {})
})()
