/* ============================================================
   AREA-372 · app.js  (build 372.1.0)
   shell + dynamic nav + level gating + page renderers
   ============================================================ */
'use strict';

(function () {
  const $ = AREA.$, $$ = AREA.$$, esc = AREA.esc, sleep = AREA.sleep, load = AREA.load;

  let SITE = null;
  let SESS = null;

  const LV = () => (SESS && SESS.clearance) || 0;
  /* 统一的查询参数入口：兼容多文件版（search）与单文件版（hash） */
  const QS = () => currentRoute().q;
  const can = lv => LV() >= (lv || 0);

  function lvLabel(lv) {
    const l = (SITE.levels || []).find(x => x.lv === lv);
    return l ? l.code : 'L-' + lv;
  }
  function lvFull(lv) {
    const l = (SITE.levels || []).find(x => x.lv === lv);
    return l ? l.code + ' ' + l.zh : 'L-' + lv;
  }
  /* 当前会话自身的等级显示：内部安全代理等特殊权限可自定义（如 L-█） */
  const ownLabel = () => (SESS && SESS.clearanceLabel) || lvLabel(LV());

  /* ============================================================
     界面文案词典（中文 → 英文）
     只覆盖"界面壳"文字；档案正文由 data/en/*.json 提供。
     ============================================================ */
  /* 双语取值：TT(中文, 英文) —— 供模板里少量硬编码串使用 */
  const LANG_IS_EN = () => { try { return AREA.getLang() === 'en'; } catch (e) { return false; } };
  const TT = (zh, en) => (LANG_IS_EN() ? en : zh);

  const UI_DICT = {
    // 页面标题
    '塔卡尔地下综合区域': 'Takal Underground Complex',
    '收容项目规划表': 'Containment Registry',
    '重大事件记录': 'Major Incident Records',
    '日常事件记录': 'Daily Incident Logs',
    'TUC 系列分队档案': 'Task Force Records',
    '贪腐调查卷 · Omega-1 证据包': 'Corruption Dossier · Omega-1 Evidence Package',
    '威胁评估 · 终幕计划': 'Threat Assessment · Project Finale',
    '议会控制台': 'Council Console',
    '全部身份登记': 'Global Identity Registry',
    '档案检索': 'Archive Search',
    '安全主管大声说话': 'The Security Chief Speaks Loudly',
    '设施总览': 'Facility Overview',
    // 副标题
    'Takal Underground Complex · 设施总档案': 'Takal Underground Complex · Site Master File',
    'Containment Registry · 修订版': 'Containment Registry · Revised Edition',
    'Incident Archive · 时间线': 'Incident Archive · Timeline',
    'Daily Incident Logs · DLY 系列': 'Daily Incident Logs · DLY Series',
    'Global Identity Registry · 全阵营': 'Global Identity Registry · All Factions',
    'LOUD CHIEF · 1 个项目': 'LOUD CHIEF · 1 ITEM',
    'Project Final Dawn（标志标注 Finale Plan）': 'Project Final Dawn (marked Finale Plan)',
    // 章节标签
    '事件摘要 / Summary': 'Summary',
    '事项 / Metadata': 'Metadata',
    '人员编制 / Personnel': 'Personnel',
    '关联事件 / Cross References': 'Cross References',
    '关联记录 / Cross References': 'Cross References',
    '分区 / Zone': 'Zone',
    '原因分析 / Cause Analysis': 'Cause Analysis',
    '口号 / Motto': 'Motto',
    '处置与整改 / Action': 'Action Taken',
    '已确认 / Confirmed': 'Confirmed',
    '摘要 / Summary': 'Summary',
    '收容措施 / Containment Procedures': 'Containment Procedures',
    '时间线 / Timeline': 'Timeline',
    '明细 / Detail': 'Detail',
    '未知事项 / Unknown': 'Unknown',
    '未解问题 / Unresolved': 'Unresolved',
    '本站备注 / Site Note': 'Site Note',
    '正文 / Transcript': 'Transcript',
    '状态 / Status': 'Status',
    '组建目的 / Mandate': 'Mandate',
    '结论 / Outcome': 'Outcome',
    '职责边界 / Limits': 'Limits',
    '能力记录 / Performance Record': 'Performance Record',
    '行动原则 / Operating Principles': 'Operating Principles',
    '要点 / Key Points': 'Key Points',
    '风险要点 / Risk Notes': 'Risk Notes',
    // 注释标签
    '交接注': 'Handover Note',
    '可见范围': 'Visible Scope',
    '呈交人结语': "Submitter's Closing",
    '呈交声明': 'Submission Statement',
    '宣传栏 · 内容复核': 'Bulletin Board · Content Review',
    '引用约束': 'Citation Constraint',
    '归档判断': 'Filing Determination',
    '收容判据': 'Containment Criteria',
    '时间线声明': 'Timeline Statement',
    '本会话可见范围': 'Visible in This Session',
    '档案原则': 'Archive Principles',
    '档案说明': 'Archive Note',
    '档案附注 · 严肃部分': 'Archive Note · Serious Part',
    '目录说明': 'Directory Note',
    '结论': 'Conclusion',
    '编制说明': 'Composition Note',
    '议会批注': 'Council Annotation',
    '证据等级提示': 'Evidence Tier Notice',
    '证据限制': 'Evidence Limits',
    '说明': 'Note',
    '起源结论': 'Origin Conclusion',
    '针对 AREA-372 的行动 · 未发动': 'Operations Against AREA-372 · Not Executed',
    '阅读提示': 'Reading Notice',
    '附注': 'Annotation',
    // 按钮与提示
    '验证凭证 / VERIFY': 'VERIFY',
    '以访客身份继续': 'Continue as Guest',
    '进入设施概览 →': 'Enter Facility Overview →',
    '查看 TUC 分队档案 →': 'View TUC Records →',
    '查阅报告 →': 'Open Report →',
    '公开名册': 'Public Roster',
    '上次会话': 'Last session',
    '输入新凭证可切换身份。': 'Enter new credentials to switch identity.',
    '部分岗位凭证不在公开名册中，须使用标准岗位代号。': 'Some credentials are not on the public roster and require the standard post code.',
    '留空并以访客身份继续时，仅开放公开档案层。': 'Continuing as a guest opens only the public archive tier.',
    '需 ': 'Requires ',
    '更新公告': 'Update Log',
    '致谢名单': 'Acknowledgements',
    '设置': 'Settings',
    '界面语言': 'Interface Language',
    '切换后将重新载入页面。': 'The page will reload after switching.',
    '当前': 'CURRENT',
    '中文': 'Chinese',
    '查看全部身份': 'View All Identities',
    '输入人员代号，或留空以访客身份继续': 'Enter personnel code, or leave blank to continue as guest',
    '全部身份': 'All Identities',
    '内部通讯': 'Secure Relay',
    '主管通讯': 'Director Relay',
    // 首页指标与导航副标签
    '终端主页': 'Terminal',
    '设施总览': 'Facility',
    '在押项目': 'CONTAINED',
    '登记条目': 'REGISTERED',
    '事件可读': 'INCIDENTS READABLE',
    '设施总述': 'Facility Overview',
    '重大事件': 'MAJOR INCIDENTS',
    '特遣分队档案': 'Task Force Records',
    '无检索结果': 'No results',
    '加载中': 'LOADING',

    /* ---- 界面框架（正式版英文化） ---- */
    '推理核心': 'Inference Core',
    '谢': 'Credits',
    '设置': 'Settings',
    '状态': 'STATUS',
    '在押项目': 'CONTAINMENT ENTRIES',
    '登记条目': 'REGISTRY ENTRIES',
    '事件可读': 'INCIDENTS READABLE',
    '访客': 'VISITOR',
    '授权指令': 'DIRECTOR GRANT',
    '结束会话': 'END SESSION',
    '以访客身份继续': 'CONTINUE AS VISITOR',
    '验证凭证': 'VERIFY',
    '公开名册': 'Public roster',
    '部分岗位凭证不在公开名册中，须使用标准岗位代号。': 'Some credentials are not on the public roster; use the standard post code.',
    '留空并以访客身份继续时，仅开放公开档案层。': 'An empty field continues as a visitor with access to public records only.',
    '点输入框右侧': 'Tap',
    '可展开全部身份登记，任选其一即以该身份接入。': 'to expand the full registry and enter as any identity.',
    '留空点「验证凭证」': 'Submit empty with VERIFY',
    '已注册过开发者授权的会话将直接恢复，无需重新输入。': 'a session with a stored developer grant restores directly.',
    '人员身份核验 · 请输入岗位或人员代号': 'Personnel verification · enter a post or personnel code',
    '输入人员代号，或留空以访客身份继续': 'Enter a personnel code, or leave empty to continue as visitor',
    '查看全部身份': 'Show all identities',
    '全部身份登记': 'Global identity registry',
    '公开名册': 'Public roster',
    '界面语言': 'Interface language',
    '此选项为开发者模式': 'Developer mode only',
    '切换后将重新载入页面。': 'The page will reload after switching.',
    '更新公告': 'Update log',
    '致谢名单': 'Credits',
    '设施状态': 'FACILITY STATUS',
    '设施概览': 'Facility Overview',
    '收容项目': 'Containment',
    '事件档案': 'Incidents',
    '日常记录': 'Daily Logs',
    '特遣分队': 'Task Forces',
    '内部调查': 'Internal',
    '威胁评估': 'Threat Assessment',
    '档案检索': 'Archive Search',
    '终端主页': 'Terminal',
    '设施总览': 'Facility Overview',
    '新对话': 'New chat',
    '历史对话': 'History',
    '发送': 'Send',
    '线路': 'Route',
    '公益 API': 'Public API',
    '自备 API': 'Custom API',
    '关闭': 'Close',
    '保存': 'Save',
    '测试连接': 'Test connection',
    '获取可调用的模型列表': 'Fetch available models',
    '验证地址格式并修正': 'Validate and fix address',
    '模型名': 'Model',
    '温度': 'Temperature',
    '设置': 'Settings',
    '开发者模式': 'Developer mode',
    '高频故障': 'High-frequency glitches',
    '这个会让你的故障和故障彩蛋频率变高。': 'Raises the frequency of glitches and easter eggs.',
    '故障频率': 'Glitch rate',
    '通话设置': 'Call settings',
    '她的声音': 'Her voice',
    '说话识别': 'Speech recognition',
    '通话行为': 'Call behaviour',
    '插话打断': 'Barge-in',
    '口语回答': 'Spoken answers',
    '麦克风识别': 'Microphone input',
    '试听': 'Preview',
    '挂断': 'Hang up',
    '通话中': 'In call',
    '输入指令，如 status()': 'Enter a command, e.g. status()',
    '执行': 'Run',
    '未授权。': 'Not authorised.',
    '未授权': 'Not authorised',
    '清除站点数据': 'Clear site data',
    '刷新即可恢复': 'refresh to restore',
    '刷新可修复': 'refresh to repair',
    '显示层受损': 'Display layer damaged',
    '载入时间异常': 'LOADING STALLED',
    '终端脚本没有正常启动。': 'Terminal script failed to start.',
    '内核异常': 'KERNEL PANIC',
    '显示层损坏': 'TERMINAL DAMAGE',
    '（提示：刷新即可恢复）': '(refresh to restore)',
    '（这是彩蛋，刷新就好）': '(this is an easter egg — just refresh)',

    /* ---- 档案页面固定标签 ---- */
    '未评级': 'Unrated',
    '已无效化': 'Invalidated',
    '威胁': 'THREAT',
    '驻地': 'STATION',
    '编制': 'TOC',
    '总编制': 'TOTAL',
    '人': 'PERSONNEL',
    '组织身份': 'Organisation',
    '创始人': 'Founder',
    '起源': 'Origin',
    '档案说明': 'File note',
    '证据等级提示': 'Evidence level notice',
    '本会话可见范围': 'Visible to this session',
    '证据附件': 'Evidence attachments',
    '威胁评估 · 终幕计划': 'Threat Assessment · Project Finale',
    '安全主管大声说话': 'Security Chief Speaking Loudly',
    '小E': 'Little E',
    '被放逐者图书馆': 'Library of the Wanderers',
    '[数据删除]': '[DATA EXPUNGED]',
    '临界 / 有限运作': 'CRITICAL / LIMITED OPERATION',
    '全面失效 / 站点失控': 'TOTAL FAILURE / SITE LOST',
    '收容等级': 'Object Class',
    '特殊收容措施': 'Special Containment Procedures',
    '风险说明': 'Risk Note',
    '备注': 'Note',
    '日志': 'Logs',
    '等级': 'CLEARANCE',
    '许可等级': 'CLEARANCE',
    '终端主页': 'Terminal',
    '设施总览': 'Facility Overview',
    '分区': 'Zones',
    '历史': 'History',
    '原则': 'Principles',
    '现状': 'Current Status',
    '概览': 'Overview',
    '接收端回执': 'RECEIVER RECEIPT',
    '交接注': 'HANDOVER NOTE',
    '风险': 'RISK',
    '证据袋': 'EVIDENCE BAG',
    '留档说明': 'FILING NOTE',
    '本账号': 'THIS ACCOUNT',
    '对方': 'COUNTERPART',
    '威胁评估档案': 'Threat Assessment Dossier',
    '全站档案': 'Site Archive',
    '返回': 'Back',
    '上一页': 'Previous',
    '下一页': 'Next',
    '共': 'of',
    '条': 'entries',
    '项': ' items',
    '共': 'of',
    '全部': 'ALL',
    '编制': 'TOC',
    ' 人': ' PERSONNEL',

    /* ===== 第三批：页面模板硬编码 ===== */
    '美国内华达州 ████ 区域 · 塔卡尔矿洞群深层 · 建立于 195█ 年': 'NEVADA, USA · SITE ████ · TAKAL MINE NETWORK (DEEP) · EST. 195█',
    'TOTAL FAILURE / 全面失效': 'TOTAL FAILURE',
    '全面失效': 'TOTAL FAILURE',
    '核心异常': 'Core Anomaly',
    '异常矿脉网络': 'Anomalous Vein Network',
    '原地抑制': 'In-situ Suppression',
    '局部现实偏移': 'Localised Reality Displacement',
    '全球灾难级风险建模': 'Global Catastrophe Risk Modelling',
    '死亡': 'DEATHS',
    '受伤': 'INJURED',
    '重伤': 'CRITICAL',
    '部门形象': 'Department Image',
    '设施形象': 'Facility Image',
    'SCP 基金会': 'SCP Foundation',
    '基金会': 'Foundation',
    '普通版本': 'Standard Version',
    '（敬请期待）': '(coming soon)',
    '（正在维护中……）': '(under maintenance ...)',
    '打开': 'Open',
    '协议': 'licence',
    '剧个': 'x',
    '工程部': 'Engineering',
    '行政部': 'Administration',
    '接入索引': 'Access Index',
    '外部资料库': 'External Reference',
    '基础信息': 'Basic Information',
    '设施性质': 'Facility Nature',
    '历史沿革': 'Historical Development',
    '设施分区': 'Facility Zones',
    '管理要求': 'Management Requirements',
    '支援体系': 'Support Systems',
    '各事故的确切日期及部分记录被遮蔽。顺序依据报告之间的交叉引用关系推定。': 'Exact dates and parts of these reports are redacted. Order is inferred from cross-references between reports.',
    '人': ' personnel',
    '核心请求': 'Core Request',
    '呈交人': 'Submitted By',
    '签署状态': 'Signature Status',
    '调查对象': 'Subjects of Investigation',
    '七组异常': 'Seven Anomaly Groups',
    '边界 / Evidence Limits': 'Limits / Evidence Boundaries',
    '证据汇编 O1-A ~ O1-G': 'Evidence Compilation O1-A ~ O1-G',
    '附件目录 A ~ L': 'Attachment Index A ~ L',
    '关联卷宗': 'Related Dossiers',
    '证据处理原则': 'Evidence Handling Principles',
    '白底印刷件扫描': 'scanned print, white background',
    '威胁': ' THREAT',
    '标志': 'Emblem',
    '内部章节': 'Internal Chapters',
    '收录于本卷「内部」章节，需': 'contained in the Internal chapters of this dossier; requires',
    '阵营档案': 'Faction Dossiers',
    '该标签页不属于当前身份': 'This tab is not available to the current identity',
    '每个阵营的档案只对本阵营的授权身份开放。当前会话未持有本条目的访问凭据。': 'Each faction dossier is open only to authorised identities of that faction. This session holds no credential for this entry.',
    '卷宗': 'Dossier',
    '当前会话': 'current session',
    '需要': 'requires',
    '对应阵营身份': 'matching faction identity',
    '判定': 'determination',
    '审计记录': 'Audit record',
    '已写入': 'written',
    '剧本': 'Scripts',
    '影像与广播脚本的存放目录。条目正文尚未接入，当前仅登记标题与编号。': 'Storage for film and broadcast scripts. Entry bodies are not connected yet; only titles and numbers are registered.',
    '剧本': 'Script',
    '待撰写': 'To be written',
    '未添加': 'Not added',
    '安保': 'SECURITY',
    '安保许可等级': 'Clearance Ladder',
    '剧本': 'Scripts',
    '边界 / Evidence Limits': 'Limits / Evidence Boundaries',
    '边界 / 证据限制': 'Limits / Evidence Boundaries',
    '· 当前会话': ' · CURRENT SESSION',
    '人员权限总览': 'Personnel Clearance Overview',
    '岗位': 'POST',
    '代号': 'CODE',
    '许可': 'CLEARANCE',
    '标记': 'FLAG',
    '站点实时指标': 'Site Live Metrics',
    '加密档案索引': 'Encrypted Archive Index',
    '编号': 'NO.',
    '名称': 'NAME',
    '保留限制': 'RESTRICTION',
    '议会通告': 'Council Notices',
    '另有': 'A further',
    '条议会通告需 6 级权限。该等级不在现行体系中。': ' council notices require Level 6. That level does not exist in the current system.',
    '议事原则': 'Deliberation Principles',
    '会话记录': 'Session Log',
    '风险': 'RISK ',
    '对方': 'COUNTERPART',
    '留档会话': 'Archived Session',
    '本目录由安保值班链自行维护，未纳入站点正式档案编号体系。目录内仅有 1 个文件。': 'This index is maintained by the security duty chain and is outside the official archive numbering system. It holds 1 file.',
    '来源不明 · 未经批准': 'ORIGIN UNKNOWN · UNAPPROVED',
    '项': ' items',
    '输入档案编号、SCP 编号或关键词。检索范围仅包含当前': 'Enter an archive number, SCP designation or keyword. Scope is limited to records readable at the current',
    '可读的档案。': ' clearance.',
    '输入关键词开始检索': 'Type a keyword to begin searching',
    '页面加载中': 'LOADING',
    '等待人员身份核验 ……': 'AWAITING PERSONNEL VERIFICATION ...',
    '常见原因：': 'Common causes:',
    '・文件被其它程序（压缩包预览、聊天窗口）打开，而不是真实文件': '- the file was opened by another program (archive preview, chat window) instead of a real browser',
    '・浏览器版本过旧，建议用': '- the browser is out of date; try',
    '・文件没有完整下载（大小应为约 1.4 MB）': '- the download is incomplete (expected size about 1.4 MB)',
    '试试：把文件解压／保存到桌面，右键 → 打开方式 → Chrome。': 'Try: extract or save the file to the desktop, then right-click - Open with - Chrome.',
    '普通版本': 'Standard Version',
    '（敬请期待）': '(coming soon)',
    '（正在维护中……）': '(under maintenance ...)',
    '我们向下掘进，我们向上守望。': 'We dig downward. We stand watch above.',
    '点击任一身份即以该身份接入，授权长期有效': 'Tap any identity to enter as it; the authorisation persists.',
    '：清洁工 / 工程师 / 修理工 / 科研人员': ': Janitor / Engineer / Mechanic / Researcher',
  };

  let _dictKeys = null;
  function dictKeys() {
    if (!_dictKeys) _dictKeys = Object.keys(UI_DICT).sort((x, y) => y.length - x.length); // 长串优先
    return _dictKeys;
  }

  function tr(s) {
    if (!s) return s;
    const whole = s.trim();
    let out = s;
    for (const k of dictKeys()) {
      // 一到两字的词只允许“整串命中”——否则会把中文句子从中间切碎
      // （例如「目前」被换成 CURRENT、「状态」被换成 STATUS）
      if (k.length <= 2) {
        if (whole === k) return UI_DICT[k];
        continue;
      }
      if (out.indexOf(k) >= 0) out = out.split(k).join(UI_DICT[k]);
    }
    return out;
  }

  /* 对整个子树做文案替换（文本节点 + 常见属性） */
  function localize(root) {
    try {
      if (!root || !AREA.getLang || AREA.getLang() !== 'en') return;
      _localize(root);
    } catch (e) { /* 本地化失败不应影响页面渲染 */ }
  }
  /* 供动态面板（AI / 设置 / 终端 / 通话 / 皮肤）在构建完成后调用 */
  window.AREA_L10N = localize;

  function _localize(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(node => {
      const v = node.nodeValue;
      if (!v || !/[\u4e00-\u9fff]/.test(v)) return;
      const t = tr(v);
      if (t !== v) node.nodeValue = t;
    });
    const attrs = ['placeholder', 'title', 'aria-label', 'alt'];
    root.querySelectorAll('[placeholder],[title],[aria-label],[alt]').forEach(el => {
      attrs.forEach(at => {
        const v = el.getAttribute(at);
        if (!v || !/[\u4e00-\u9fff]/.test(v)) return;
        const t = tr(v);
        if (t !== v) el.setAttribute(at, t);
      });
    });
  }

  /* ---------- 阵营徽章（几何 SVG，继承 currentColor） ---------- */
  const FACTION_ICONS = {
    scp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5L10.2 6.6 12 9.7l1.8-3.1zM20.5 12l-3.1-1.8-3.1 1.8 3.1 1.8zM12 20.5l-1.8-3.1 1.8-3.1 1.8 3.1zM3.5 12l3.1-1.8 3.1 1.8-3.1 1.8z"/></svg>',
    goc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.2 2.6 14.8 0 17M12 3.5c-2.6 2.2-2.6 14.8 0 17"/></svg>',
    uiu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M12 3l7 2.8v5.4c0 4.8-2.9 7.4-7 9.3-4.1-1.9-7-4.5-7-9.3V5.8z"/><path d="M8 12.5h8M12 12.5v2.6M8.8 16.2l3.2-1.1 3.2 1.1"/></svg>',
    ci: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5l2.4 3.6-2.9 2.9 2.9 2.9-2.4 3.6"/></svg>',
    sh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M13 11c1-2 3-1.5 4 .5s-.5 5-3.5 5.5-6-.5-6-4.5 2.5-8 7-7.5"/></svg>',
    cotsk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M4 17.5l2.2-7 3.4 2.6L12 6l2.4 7.1L17.8 10.5l2.2 7z"/><path d="M5 20h14"/></svg>',
    ar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.4 5.4l1.9 1.9M16.7 16.7l1.9 1.9M18.6 5.4l-1.9 1.9M7.3 16.7l-1.9 1.9"/></svg>',
    grup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M12 2.8l2.8 6 6.4.7-4.8 4.3 1.3 6.4L12 17l-5.7 3.2 1.3-6.4-4.8-4.3 6.4-.7z"/></svg>',
    skp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M12 2.5l6.5 6L12 21.5 5.5 8.5z"/><path d="M5.5 8.5h13M12 2.5v19M8.7 8.5l3.3 6 3.3-6"/></svg>',
    unreg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M12 3.5a8.5 8.5 0 0 1 7.6 11M12 20.5a8.5 8.5 0 0 1-7.6-11"/><path d="M9.8 9.2a2.2 2.2 0 0 1 4.2.3c0 1.4-1.6 1.8-1.6 3v.6"/><circle cx="12" cy="16.3" r=".5" fill="currentColor"/></svg>'
  };
  function factionIcon(id) {
    return '<span class="f-ico">' + (FACTION_ICONS[id] || FACTION_ICONS.unreg) + '</span>';
  }

  /* 从指标文本里提取一个 0~100 的数值用于条形图；提取不到返回 null */
  function metricVal(v) {
    const s = String(v).trim();
    let m = s.match(/^(\d+)\s*\/\s*(\d+)/);
    if (m) return Math.round((+m[1] / +m[2]) * 100);
    m = s.match(/^(\d+)/);
    if (m && s.length <= 8) return Math.min(100, +m[1]);
    return null;
  }

  const LOCK_SVG = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="2" y="5" width="8" height="6"/><path d="M4 5V3.5a2 2 0 014 0V5"/></svg>';

  /* ---------- 路由（多页版用真实 URL，单文件版用 hash） ---------- */
  function currentRoute() {
    if (!window.__SINGLE__) {
      return { page: document.body.dataset.page, q: new URLSearchParams(location.search) };
    }
    const raw = (location.hash || '').replace(/^#\/?/, '');
    if (!raw) return { page: 'home', q: new URLSearchParams('') };
    const i = raw.indexOf('?');
    const path = (i >= 0 ? raw.slice(0, i) : raw).replace(/\.html$/, '');
    return { page: path || 'home', q: new URLSearchParams(i >= 0 ? raw.slice(i + 1) : '') };
  }

  /* ============================================================
     SHELL
     ============================================================ */
  function shell(sess, page) {
    SESS = sess;
    const accent = sess.accent || 'mono';
    const lv = LV();

    const nav = SITE.nav.filter(n => {
      if (n.id === 'search') return false;
      if (n.id === 'finale') return can(5);
      return true;
    });

    const navHtml = nav.map(n => {
      /* 协助者只读解封：NET-01 可进入内部调查（导航不显示 LOCKED） */
      const assist = (SESS.id === 'net-01' && n.id === 'corruption');
      const locked = (n.lv || 0) > lv && !assist;
      return `<a class="nav-item ${n.id === page ? 'on' : ''} ${locked ? 'locked' : ''}" href="${n.href}">
        <span class="n">${esc(n.code)}</span>
        <span class="t">${esc(n.zh)}</span>
        <span class="e">${locked ? 'LOCKED' : esc(n.en)}</span>
      </a>`;
    }).join('');

    const tabs = (sess.tabs || []).slice(0, 5);
    const activeTabId = QS().get('id');
    const tabHtml = tabs.length
      ? '<div class="nav-sep"></div>' + tabs.map((t, i) => {
          const on = (page === 'tab' && activeTabId === t.id) ||
                     (page !== 'tab' && t.href.split('?')[0].replace('.html','') === page);
          return `<a class="nav-item nav-tab ${on ? 'on' : ''}" href="${t.href}">
            <span class="n">${esc(t.code || String(9 + i).padStart(2, '0'))}</span>
            <span class="t">${esc(t.zh)}</span>
            <span class="e">${esc(t.en)}</span>
          </a>`;
        }).join('')
      : '';

    const wiki = SITE.site.wiki;

    const side = document.createElement('aside');
    side.className = 'side';
    side.innerHTML = `
      <a class="side-brand" href="home.html">
        ${AREA.mark(36)}
        <span class="side-brand-t">
          <b>AREA-372</b>
          <span>Takal Underground</span>
        </span>
      </a>
      <nav class="side-nav">${navHtml}${tabHtml}</nav>
      <div class="side-foot">
        <button type="button" class="side-wiki side-ai" data-ai-open>
          <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3">
            <path d="M6 1.2 11 3.8 6 6.4 1 3.8 6 1.2Z"/><path d="M1 6.2 6 8.8 11 6.2"/><path d="M1 8.6 6 11.2 11 8.6"/></svg>
          推理核心
        </button>
        <a class="side-wiki" href="${esc(wiki.href)}" target="_blank" rel="noopener">
          <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3">
            <path d="M4.5 2H2v8h8V7.5"/><path d="M7 1h4v4"/><path d="M11 1L5.5 6.5"/></svg>
          ${esc(wiki.zh)}
        </a>
        <div class="tier">${factionIcon(sess.faction || 'unreg')}<span class="dot"></span>${sess.sigil ? `<b class="id-sigil">${esc(sess.sigil)}</b>` : ''}${esc(sess.displayEn || sess.display)}</div>
        <b>${esc(ownLabel())}</b> · ${esc(sess.deptEn || sess.dept)}<br>
        BUILD ${esc(SITE.site.build || '372.1.54')}
      </div>`;
    document.body.appendChild(side);

    const PAGE_META = {
      home: ['00', 'TERMINAL', '终端主页'],
      overview: ['01', 'FACILITY', '设施概览'],
      scp: ['02', 'CONTAINMENT', '收容项目'],
      incidents: ['03', 'INCIDENTS', '事件档案'],
      daily: ['04', 'DAILY LOGS', '日常记录'],
      tuc: ['05', 'TASK FORCES', '特遣分队'],
      corruption: ['06', 'INTERNAL', '内部调查'],
      finale: ['07', 'THREAT', '威胁评估'],
      search: ['08', 'SEARCH', '档案检索'],
      'chat-isa': ['09', 'SECURE RELAY', '内部通讯'],
      'chat-net': ['12', 'OPS RELAY', '运维通讯'],
      'chat-director': ['09', 'DIRECTOR RELAY', '主管通讯'],
      'o5-panel': ['09', 'COUNCIL CONSOLE', '议会控制台'],
      'chief-egg': ['09', 'LOUD CHIEF', '安全主管大声说话'],
      tab: ['09', 'FACTION RELAY', '阵营档案'],
      script: ['09', 'SCREENPLAY', '剧本']
    };
    const m = PAGE_META[page] || ['--', 'TERMINAL', '终端'];

    const top = document.createElement('header');
    top.className = 'top';
    top.innerHTML = `
      <button class="nav-toggle" id="navToggle" aria-label="menu">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4">
          <path d="M1 3h12M1 7h12M1 11h12"/></svg>
      </button>
      <div class="top-id">
        <span class="cr">${esc(m[0])}</span>
        <span class="tt">${esc(m[1])}</span>
        <span class="te">${esc(m[2])}</span>
      </div>
      <div class="top-spacer"></div>
      <div class="top-tools">
        <button type="button" class="top-tool" id="noticeBtn" title="更新公告" aria-label="更新公告">?</button>
        <button type="button" class="top-tool" id="creditBtn" title="致谢名单" aria-label="致谢名单">谢</button>
        <button type="button" class="top-tool set-btn" id="settingsBtn" title="设置" aria-label="设置">☼</button>
      </div>
      <a class="top-search" href="search.html">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="7" cy="7" r="5"/><path d="M11 11l4 4"/></svg>
        <span>档案检索</span>
      </a>
      <div class="top-user">
        <span class="u">${sess.sigil ? `<b class="id-sigil">${esc(sess.sigil)}</b> ` : ''}${esc(sess.display)}</span>
        <span class="c">${esc(ownLabel())}</span>
        <span class="clear" id="logoutBtn" title="结束会话">✕</span>
      </div>
      <button type="button" class="top-tool ai-entry ai-right" data-ai-open title="推理核心" aria-label="推理核心">AI</button>`;
    document.body.appendChild(top);

    document.body.dataset.accent = accent;
    applyAccent(accent);

    const backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    backdrop.addEventListener('click', () => document.body.classList.remove('nav-open'));
    document.body.appendChild(backdrop);

    const toggle = $('#navToggle');
    if (toggle) toggle.addEventListener('click', () => document.body.classList.toggle('nav-open'));
    const lg = $('#logoutBtn');
    if (lg) lg.addEventListener('click', () => {
      AREA.clearSession();
      /* 授权不随登出解除（与核心设定一致：只有清除站点数据才会失效）。
         这样下次在核验页留空点「验证凭证」即可直接恢复开发者会话。 */
      if (window.__SINGLE__) { location.hash = '#index'; location.reload(); }
      else location.href = 'index.html';
    });

    mountTools();
    mountChrome();
  }

  /* ============================================================
     阅读进度条 · 回到顶部 · 键盘快捷键
     ============================================================ */
  function mountChrome() {
    if (document.querySelector('.readbar')) return;

    const bar = document.createElement('div');
    bar.className = 'readbar';
    document.body.appendChild(bar);

    const top = document.createElement('button');
    top.type = 'button';
    top.className = 'totop';
    top.textContent = '↑';
    top.title = '回到顶部';
    top.setAttribute('aria-label', '回到顶部');
    document.body.appendChild(top);
    top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 40 ? Math.min(1, y / h) : 0;
      bar.style.width = (pct * 100).toFixed(1) + '%';
      bar.classList.toggle('on', y > 60);
      top.classList.toggle('on', y > 620);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();

    document.addEventListener('keydown', e => {
      if (e.defaultPrevented) return;
      const t = e.target;
      const typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
      const slash = e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey;
      const cmdK = (e.ctrlKey || e.metaKey) && !e.altKey && String(e.key).toLowerCase() === 'k';
      if (slash || cmdK) {
        e.preventDefault();
        location.href = 'search.html';
      }
    });
  }

  /* ============================================================
     左上角更新公告 / 右上角致谢名单
     ============================================================ */
  /* ============================================================
     世界观选择器（开屏左下角）
     基金会 — 普通版本 ︿
     ============================================================ */
  /* ============================================================
     5K 开场：红屏闪烁 → 影片 → 红屏闪烁
     ============================================================ */
  const sleepMs = ms => new Promise(r => setTimeout(r, ms));

  function redFlash(ms) {
    const dur = ms || 460;
    return new Promise(resolve => {
      const el = document.createElement('div');
      el.className = 'redflash';
      el.innerHTML = '<i class="rf-w"></i><i class="rf-r"></i><i class="rf-s"></i>';
      document.body.appendChild(el);
      document.body.classList.add('rf-shake');
      /* 闪完立刻切走：不做淡出、不做停留 */
      setTimeout(() => {
        el.remove();
        document.body.classList.remove('rf-shake');
        resolve();
      }, dur);
    });
  }

  function playIntro() {
    return new Promise(resolve => {
      const wrap = document.createElement('div');
      wrap.className = 'intro-video';
      wrap.innerHTML = `
        <video class="intro-v" playsinline preload="auto" src="assets/video/5k-intro.mp4"></video>
        <button type="button" class="intro-skip" id="introSkip">跳过</button>
      `;
      document.body.appendChild(wrap);
      const v = wrap.querySelector('.intro-v');
      const skip = wrap.querySelector('#introSkip');
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        wrap.classList.add('out');
        setTimeout(() => { wrap.remove(); resolve(); }, 360);
      };
      v.addEventListener('ended', finish);
      v.addEventListener('error', finish);
      skip.addEventListener('click', finish);
      const onKey = e => { if (e.key === 'Escape') { document.removeEventListener('keydown', onKey); finish(); } };
      document.addEventListener('keydown', onKey);
      const p = v.play();
      if (p && p.catch) p.catch(() => { v.muted = true; const p2 = v.play(); if (p2 && p2.catch) p2.catch(() => finish()); });
    });
  }

  /* 5K 入口：先跑原版加载器到 67%，再红闪 → 影片 → 红闪 → 进主界面（访客） */
  async function run5KEntry() {
    const stageA = document.getElementById('stageBoot');
    const stageB = document.getElementById('stageAuth');
    const ldr = document.getElementById('ldr');
    const bar = document.getElementById('bootBar');
    const pct = document.getElementById('bootPct');
    const foot = document.getElementById('bootFoot');
    const track = document.querySelector('.ldr-track');

    if (stageB) stageB.style.display = 'none';
    if (stageA) stageA.style.display = '';
    if (ldr) ldr.classList.remove('is-exiting');
    document.body.classList.add('boot-lock');

    /* 进度 0 → 67%（原版加载器样式） */
    if (bar) bar.style.transition = 'width .18s linear';
    if (bar) bar.style.width = '0%';
    if (pct) pct.textContent = '00%';
    const STEPS = ['正在建立安全连接 ……', '读取站点索引 ……', '校验终端环境 ……', '挂载档案分区 ……', '定位矿脉抑制节点 ……'];
    for (let i = 1; i <= 10; i++) {
      const p = Math.round((i / 10) * 67);
      if (bar) bar.style.width = p + '%';
      if (pct) pct.textContent = String(p).padStart(2, '0') + '%';
      if (track) track.setAttribute('aria-valuenow', String(p));
      if (foot) foot.textContent = STEPS[Math.min(STEPS.length - 1, Math.floor(i / 2))] + ' ';
      /* 到 67% 立刻掐断，不再等这一段间隔 */
      if (p >= 67) break;
      await sleepMs(150);
    }

    /* 到 67% 的一瞬间直接红屏，不做任何分段淡出 */
    await redFlash();
    await playIntro();

    /* 先把访客会话准备好，免得红闪后再等数据 */
    try {
      if (typeof AREA !== 'undefined' && AREA.site && AREA.guestSession) {
        const cfg = await AREA.site();
        AREA.guestSession(cfg);
      }
      localStorage.setItem('area372.dom', '5k');
    } catch (e) {}

    /* 红闪盖住切页：闪到一半直接跳走，不再停在加载界面 */
    const fl = redFlash(700);
    await sleepMs(180);
    location.href = 'home.html';
    await fl;
  }

  function initDomSelect() {
    const root = document.getElementById('domSelect');
    const list = document.getElementById('domselList');
    const modeEl = document.getElementById('domselMode');
    const head = root && root.querySelector('.domsel-head');
    if (!root || !list || !head) return;

    const grant = AREA.hasAnyGrant();

    /* 世界观选项。locked 项需要 director grant 才可见。 */
    const ITEMS = [
      { id: 'normal', name: TT('普通版本','Standard Version'), tag: 'STANDARD' },
      { id: '5k', name: '5K', tag: 'ALT-CANON', is5k: true, beta: TT('内测 · 未完待续','BETA · TO BE CONTINUED') },
      { id: 'script', name: TT('剧本','Scripts'), tag: 'SCREENPLAY', locked: true }
    ];

    const visible = ITEMS.filter(it => !it.locked || grant);
    let curDom = 'normal';
    try { curDom = localStorage.getItem('area372.dom') || 'normal'; } catch (e) {}

    list.innerHTML = visible.map(it => {
      const cls = `domsel-item ${it.is5k ? 'is-5k' : ''} ${it.soon ? 'is-locked' : ''} ${it.id === curDom ? 'on' : ''}`;
      const body = `<span class="di-name">${esc(it.name)}</span>` +
        (it.soon ? `<span class="di-soon">（${esc(it.soon)}）</span>` : '') +
        (it.beta ? `<span class="di-soon">（${esc(it.beta)}）</span>` : '') +
        `<span class="di-tag">${esc(it.tag)}</span>`;
      return `<button type="button" class="${cls}" data-id="${it.id}" ${it.soon ? 'disabled' : ''}>${body}</button>`;
    }).join('');

    (function showCur() {
      const it = ITEMS.find(x => x.id === curDom);
      if (it && modeEl) modeEl.textContent = it.name;
    })();

    function close() { list.hidden = true; root.classList.remove('open'); }
    function open()  { list.hidden = false; root.classList.add('open'); }

    head.addEventListener('click', e => {
      e.stopPropagation();
      list.hidden ? open() : close();
    });
    document.addEventListener('click', e => {
      if (!root.contains(e.target)) close();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
    });

    list.querySelectorAll('.domsel-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        list.querySelectorAll('.domsel-item').forEach(x => x.classList.remove('on'));
        btn.classList.add('on');
        if (modeEl) modeEl.textContent = btn.querySelector('.di-name').textContent;
        if (id === 'script') {
          close();
          location.href = 'script.html';   /* 独立页面，直接进入；权限由该页自行校验 */
          return;
        }
        if (id === '5k') {
          close();
          if (document.body.dataset.intro5k === '1') return;   /* 防止重复触发 */
          document.body.dataset.intro5k = '1';
          try { localStorage.setItem('area372.dom', '5k'); } catch (e) {}
          run5KEntry().finally(() => { document.body.dataset.intro5k = ''; });
          return;
        }
        close();
      });
    });
  }

  function mountTools() {
    const bind = (id, handler) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', handler);
    };

    bind('noticeBtn', async () => {
      try {
        const d = await load('notice');
        const a = d.announce;
        const vers = (a && Array.isArray(a.versions) && a.versions.length) ? a.versions : [a];
        const head = vers[0];
        const body = vers.map((n, i) => `
          ${i ? '<div class="ver-sep">历史版本</div>' : ''}
          <div class="ver-meta">
            <span class="vm-ver">${esc(n.version)}</span>
            <span class="vm-date">${esc(n.date)}</span>
          </div>
          <p class="mtext" style="margin:0 0 24px">${md(n.lead)}</p>
          ${(n.sections || []).map(sec => `
            <div class="mlabel">${esc(sec.h)}</div>
            <ul class="bullets">${sec.items.map(x => `<li>${md(x)}</li>`).join('')}</ul>
          `).join('')}
          <div class="note" style="margin-top:26px"><span class="lbl">说明</span>${esc(n.footer)}</div>
        `).join('');
        modal('更新公告 / UPDATE LOG', head.title, head.badge + ' · ' + head.subtitle, body, 'var(--eng)');
      } catch (e) {
        modal('更新公告', '更新公告读取失败', '', `<div class="locked-note">${esc(e && e.message)}</div>`);
      }
    });

    bind('settingsBtn', () => {
      const isDev2 = (() => { try { return AREA.hasAnyGrant(); } catch (e) { return false; } })();
      const cur = AREA.getLang();
      const pfc = (() => { try { return JSON.parse(localStorage.getItem('area372.glitchpf')) || {}; } catch (e) { return {}; } })();
      const pOn = !!pfc.on;
      const pRate = pfc.rate || 30;
      const pAIHide = (() => {
        try { return (JSON.parse(localStorage.getItem('area372.ai') || '{}') || {}).aiHide !== false; }
        catch (e) { return true; }
      })();
      modal('设置 / SETTINGS', '开发者模式', 'DEVELOPER / 开发者模式', `
        <div class="lang-list">
          <button type="button" class="lang-opt ${cur === 'zh' ? 'on' : ''}" data-lang="zh">
            <span class="lo-code">中文</span>
            <span class="lo-en">CHINESE</span>
            ${cur === 'zh' ? '<span class="lo-cur">当前</span>' : ''}
          </button>
          <button type="button" class="lang-opt ${cur === 'en' ? 'on' : ''}" data-lang="en">
            <span class="lo-code">English</span>
            <span class="lo-en">ENGLISH</span>
            ${cur === 'en' ? '<span class="lo-cur">CURRENT</span>' : ''}
          </button>
        </div>
        <style>
          .dev-block{margin-top:26px;padding-top:20px;border-top:1px solid var(--line-soft,#1e1e22)}
          .dev-row{display:flex;align-items:center;justify-content:space-between;gap:14px}
          .dev-lab{font-family:var(--f-mono,monospace);font-size:11px;letter-spacing:.14em;color:#c9cac6}
          .dev-sw{width:44px;height:24px;border-radius:12px;border:1px solid #2a2a30;background:#141418;
            position:relative;cursor:pointer;padding:0;transition:.18s}
          .dev-sw i{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;
            background:#6b6d68;transition:.18s}
          .dev-sw.on{border-color:#e2542b;background:rgba(226,84,43,.18)}
          .dev-sw.on i{left:22px;background:#e2542b}
          .dev-desc{font-size:11.5px;line-height:1.7;color:#6b6d68;margin:8px 0 0}
          .dev-slide{margin-top:16px}
          .dev-slide.hide{display:none}
          .dev-sl{display:flex;justify-content:space-between;font-family:var(--f-mono,monospace);
            font-size:10.5px;letter-spacing:.1em;color:#8b8d88;margin-bottom:8px}
          .dev-sl b{color:#e2542b;font-weight:600}
          .dev-slide input[type=range]{width:100%;-webkit-appearance:none;appearance:none;height:3px;
            background:#26262b;border-radius:2px;outline:none}
          .dev-slide input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;
            border-radius:50%;background:#e2542b;cursor:pointer;border:0}
          .dev-slide input[type=range]::-moz-range-thumb{width:16px;height:16px;border-radius:50%;
            background:#e2542b;cursor:pointer;border:0}
        </style>
        <div class="note" style="margin-top:18px">
          <span class="lbl">说明</span>
          切换后将重新载入页面。界面、档案与全部 45 个身份的登入用语都会随语言切换。
        </div>

        ${isDev2 ? `<div class="dev-block">
          <div class="dev-row">
            <span class="dev-lab">高频故障</span>
            <button type="button" class="dev-sw${pOn ? ' on' : ''}" id="pfSw"
                    role="switch" aria-checked="${pOn}"><i></i></button>
          </div>
          <p class="dev-desc">这个会让你的故障和故障彩蛋频率变高。</p>
          <div class="dev-slide${pOn ? '' : ' hide'}" id="pfWrap">
            <label class="dev-sl">故障频率 <b id="pfVal">${pRate}%</b></label>
            <input type="range" id="pfRange" min="1" max="100" step="1" value="${pRate}">
          </div>

          <div class="dev-row" style="margin-top:24px">
            <span class="dev-lab">AI 相关设置隐藏</span>
            <button type="button" class="dev-sw${pAIHide ? ' on' : ''}" id="aiHideSw"
                    role="switch" aria-checked="${pAIHide}"><i></i></button>
          </div>
          <p class="dev-desc">开启后隐藏发送图片、识图模型、生成模型等进阶项；关闭则仅开发者自己可见。</p>
        </div>` : ''}
      `, 'var(--eng)');

      (function bindPF() {
        const sw = document.getElementById('pfSw');
        const wrap = document.getElementById('pfWrap');
        const range = document.getElementById('pfRange');
        const val = document.getElementById('pfVal');
        if (!sw || !range) return;
        const save = () => {
          try {
            localStorage.setItem('area372.glitchpf', JSON.stringify({
              on: sw.classList.contains('on'),
              rate: parseInt(range.value, 10) || 30,
            }));
          } catch (e) {}
        };
        sw.addEventListener('click', () => {
          sw.classList.toggle('on');
          const on = sw.classList.contains('on');
          sw.setAttribute('aria-checked', on);
          wrap.classList.toggle('hide', !on);
          save();
        });

        /* AI 相关设置隐藏 */
        const aiSw = document.getElementById('aiHideSw');
        if (aiSw) aiSw.addEventListener('click', () => {
          aiSw.classList.toggle('on');
          const on = aiSw.classList.contains('on');
          aiSw.setAttribute('aria-checked', on);
          try {
            const c = JSON.parse(localStorage.getItem('area372.ai') || '{}');
            c.aiHide = on;
            localStorage.setItem('area372.ai', JSON.stringify(c));
          } catch (e) {}
        });
        range.addEventListener('input', () => {
          val.textContent = range.value + '%';
          save();
        });
      })();

      document.querySelectorAll('.lang-opt').forEach(b => {
        b.addEventListener('click', () => {
          const l = b.dataset.lang;
          if (l === cur) { closeModal(); return; }
          AREA.setLang(l);
          closeModal();
          location.reload();
        });
      });
    });

    bind('creditBtn', async () => {
      try {
        const d = await load('notice');
        const c = d.credits;
        modal('致谢 / ACKNOWLEDGEMENTS', c.title, c.badge, `
          <p class="mtext" style="margin:0 0 20px">${esc(c.lead)}</p>
          ${c.body.map(t => `<p class="mtext" style="margin:0 0 .95em">${esc(t)}</p>`).join('')}
          ${(c.members || []).length ? `
          <div class="cred-list">
            ${c.members.map(m => `
              <div class="cred-row">
                ${m.avatar ? `<img class="cred-avatar" src="${esc(m.avatar)}" alt="${esc(m.name)}" loading="lazy" decoding="async">` : ''}
                <div class="cred-body">
                  <div class="cred-top">
                    <div class="cred-name">${esc(m.name)}</div>
                    ${(m.links || []).length ? `<div class="cred-links">
                      ${m.links.map(l => `<a class="cred-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">
                        <span class="cl-lbl">${esc(l.label || 'LINK')}</span>
                        <span class="cl-dash">—</span>
                        <span class="cl-txt">${esc(l.text || l.url)}</span>
                      </a>`).join('')}
                    </div>` : ''}
                  </div>
                  <div class="cred-role">${esc(m.role || '')}</div>
                  ${(m.duties || []).length ? `<ul class="cred-duties">
                    ${m.duties.map(t => `<li>${esc(t)}</li>`).join('')}
                  </ul>` : ''}
                  ${m.facility ? `<div class="cred-fac">
                    <img class="cf-mark" src="${esc(m.facility)}" alt="${esc(m.facilityName || '')}" loading="lazy" decoding="async">
                    <span class="cf-name">${esc(m.facilityName || '')}</span>
                  </div>` : ''}
                </div>
              </div>`).join('')}
          </div>` : ''}
          <div class="note" style="margin-top:24px"><span class="lbl">说明</span>${esc(c.note)}</div>
        `, 'var(--adm)');
      } catch (e) {
        modal('致谢', '致谢名单读取失败', '', `<div class="locked-note">${esc(e && e.message)}</div>`);
      }
    });
  }

  function applyAccent(accent) {
    const map = {
      eng: 'var(--eng)', adm: 'var(--adm)', warn: 'var(--warn)',
      finale: 'var(--finale)', o5: 'var(--o5)', isa: 'var(--isa)',
      omega: 'var(--omega)', mono: 'var(--fg)'
    };
    /* 支持身份专属十六进制配色 */
    const val = /^#([0-9a-fA-F]{6})$/.test(accent || '') ? accent : (map[accent] || 'var(--fg)');
    document.documentElement.style.setProperty('--accent', val);
  }

  /* ============================================================
     MODAL
     ============================================================ */
  function modal(kind, title, sub, bodyHtml, accent) {
    let m = $('#modal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'modal'; m.className = 'modal';
      m.innerHTML = `<div class="modal-card" id="modalCard">
        <div class="modal-head">
          <div style="min-width:0">
            <div class="mh-k" id="modalKind"></div>
            <h3 id="modalTitle"></h3>
            <div class="mh-e" id="modalSub"></div>
          </div>
          <button class="modal-x" id="modalX">ESC ✕</button>
        </div>
        <div class="modal-body" id="modalBody"></div>
      </div>`;
      document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m) closeModal(); });
      $('#modalX', m).addEventListener('click', closeModal);
      document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
    }
    $('#modalKind').textContent = kind || '';
    $('#modalTitle').textContent = title || '';
    $('#modalSub').textContent = sub || '';
    $('#modalBody').innerHTML = bodyHtml || '';
    const card = $('#modalCard');
    card.style.setProperty('--accent', accent || 'var(--accent)');
    m.classList.add('open');
    m.scrollTop = 0;
    localize(m);
  }
  function closeModal() {
    const m = $('#modal');
    if (m) m.classList.remove('open');
  }

  function lockedModal(need) {
    modal('访问受限 / ACCESS RESTRICTED', '该档案需要更高许可等级', lvFull(need), `
      <div class="locked-note">
        本条档案的登记等级为 <b>${esc(lvFull(need))}</b>，当前会话为 <b>${esc(lvFull(LV()))}</b>。
        <br><br>
        档案目录本身是公开的——你可以看到它存在，也可以看到它被谁持有。
        但内容不在你的权限范围内。本次尝试已记录。
      </div>
    `, 'var(--warn)');
  }

  /* ============================================================
     PAGES
     ============================================================ */
  const PAGES = {};

  /* ---------- HOME ---------- */
  PAGES.home = async function () {
    const ov = await load('overview');
    const inc = await load('incidents');
    const scp = await load('scp');
    const S = SITE.site;

    const allScp = scp.groups.reduce((n, g) => n + g.items.length, 0);
    const alive = scp.groups
      .filter(g => g.id !== 'void' && g.id !== 'and')
      .reduce((n, g) => n + g.items.length, 0);
    const visibleInc = inc.items.filter(i => can(i.lv)).length;

    const posters = [
      ['assets/img/poster-facility.webp', '设施形象', 'FACILITY'],
      ['assets/img/poster-eng.webp', '工程部', 'ENGINEERING'],
      ['assets/img/poster-adm.webp', '行政部', 'ADMINISTRATIVE']
    ];

    $('#app').innerHTML = `
      <div class="wrap wide">
        <div class="hero">
          <div class="hero-ov">
            <div class="hk">FACILITY TERMINAL · TAKAL UNDERGROUND COMPLEX</div>
            <h1>AREA-372</h1>
            <div class="hc">美国内华达州 ████ 区域 · 塔卡尔矿洞群深层 · 建立于 195█ 年</div>
            <div class="hero-slogan">
              ${esc(S.slogan)}
              <em>${esc(S.sloganEn)}</em>
            </div>
            <div class="hs">
              <span>状态 <b>TOTAL FAILURE / 全面失效</b></span>
              <span>在押项目 <b>${alive}</b></span>
              <span>登记条目 <b>${allScp}</b></span>
              <span>事件可读 <b>${visibleInc}/${inc.items.length}</b></span>
            </div>
          </div>
        </div>

        <div class="strip">
          <div><div class="sv warn">全面失效</div><div class="sl">FACILITY STATUS</div></div>
          <div><div class="sv">${allScp}</div><div class="sl">CONTAINMENT ENTRIES</div></div>
          <div><div class="sv">${inc.timeline.length}</div><div class="sl">MAJOR INCIDENTS</div></div>
          <div><div class="sv eng">6</div><div class="sl">TASK FORCES</div></div>
        </div>

        <section class="sec">
          <div class="sec-h"><span class="no">01</span><h2>设施总述</h2><span class="en">Overview</span></div>
          <div class="prose">
            ${ov.lead.map(p => `<p>${esc(p)}</p>`).join('')}
            <p class="dim">${esc(ov.vein.warning)}</p>
          </div>
          <div class="note" style="margin-top:26px">
            <span class="lbl">档案原则</span>
            ${TT('任何文件若与最新现场状态不一致，应先核对文件编制日期、修订记录与事件编号，而不是直接把其中一份认定为虚假。','Where a document disagrees with the latest site status, check its compilation date, revision history and incident numbers before declaring any single copy false.')}
          </div>
          <div style="margin-top:22px"><a class="btn" href="overview.html">进入设施概览 →</a></div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">02</span><h2>核心异常</h2><span class="en">Primary Anomaly</span></div>
          <div class="zone a-warn" style="cursor:default">
            <div class="zc">SCP-vein-572</div>
            <h3>异常矿脉网络</h3>
            <div class="ze">Anomalous Vein Network</div>
            <p>${esc(ov.vein.paras[0])}</p>
            <div class="zitems">
              <span class="chip">原地抑制</span>
              <span class="chip">局部现实偏移</span>
              <span class="chip">全球灾难级风险建模</span>
            </div>
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">03</span><h2>重大事件</h2><span class="en">Major Incidents</span></div>
          <div class="grid c2">
            ${inc.items.filter(i => ['EC-68G', 'K96-X'].indexOf(i.id) >= 0).map(i => {
              const locked = !can(i.lv);
              return `<a class="inc-card a-${i.accent} ${locked ? 'is-locked' : ''}"
                        href="${locked ? '#' : 'incidents.html?q=' + encodeURIComponent(i.id)}"
                        data-lock="${locked ? i.lv : ''}">
                <div class="top-row">
                  <span class="sev">${esc(i.level.split('／')[0])}</span>
                  <span class="code">${esc(i.code)}</span>
                </div>
                <h3>${esc(i.zh)}</h3>
                <div class="en">${esc(i.en)}</div>
                <div class="sum">${locked ? '本报告内容不在当前许可等级范围内。' : esc(i.summary)}</div>
                <div class="stats">
                  ${locked
                    ? `<span class="locktag">${LOCK_SVG} 需 ${esc(lvLabel(i.lv))}</span>`
                    : `<span>死亡 <b class="dl-b">${i.casualties.dead}</b></span>
                       <span>受伤 <b>${i.casualties.injured}</b></span>
                       <span>重伤 <b>${i.casualties.critical}</b></span>`}
                </div>
              </a>`;
            }).join('')}
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">04</span><h2>部门形象</h2><span class="en">Department Posters</span></div>
          <div class="poster-grid">
            ${posters.map(p => `
              <div class="poster" data-poster="${p[0]}" data-name="${esc(p[1])}">
                <img src="${p[0]}" alt="${esc(p[1])}" loading="lazy" decoding="async">
                <div class="pcap"><b>${esc(p[1])}</b><span>${esc(p[2])}</span></div>
              </div>`).join('')}
          </div>
          <div class="note warn" style="margin-top:22px">
            <span class="lbl">宣传栏 · 内容复核</span>
            ${TT('设施宣传材料载明','Facility publicity material states')} "Absolutely no containment breaches" / "The lowest D-Class turnover rate" / "The best work-life balance".
            ${TT('以上表述与 EC-68G、K96-X 及人员自然损耗记录所载事实不符，应作为宣传口径而非事实陈述引用。','These claims contradict EC-68G, K96-X and the recorded attrition figures, and should be cited as publicity rather than fact.')}
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">05</span><h2>接入索引</h2><span class="en">Access Index</span></div>
          <ul class="linklist">
            ${SITE.nav.filter(n => n.id !== 'search' && n.id !== 'home')
              .filter(n => n.id !== 'finale' || can(5))
              .map(n => {
                const locked = (n.lv || 0) > LV();
                return `<li><a href="${n.href}">
                  <span class="no">${esc(n.code)}</span>
                  <span class="tx">${esc(n.zh)}</span>
                  <span class="ex">${locked ? '需 ' + esc(lvLabel(n.lv)) : esc(n.en)}</span>
                </a></li>`;
              }).join('')}
            ${(SESS.tabs || []).map((t, i) => `<li><a href="${t.href}">
                  <span class="no">${esc(t.code || String(9 + i).padStart(2, '0'))}</span>
                  <span class="tx">${esc(t.zh)}</span>
                  <span class="ex">${esc(t.en)}</span>
                </a></li>`).join('')}
          </ul>
        </section>

        ${footer()}
      </div>`;

    $$('.poster').forEach(p => {
      p.addEventListener('click', () => {
        modal('部门形象 / POSTER', p.dataset.name, '', `
          <img src="${p.dataset.poster}" alt="" loading="lazy" decoding="async" style="width:100%;border:1px solid var(--line);margin-bottom:18px">
          <p class="sm dim">AREA-372 内部宣传材料。宣传口径与事故记录不一致，引用时须注明来源为宣传栏，不得作为设施可靠性证据。</p>
        `);
      });
    });

    $$('[data-lock]').forEach(el => {
      if (!el.dataset.lock) return;
      el.addEventListener('click', e => {
        e.preventDefault();
        lockedModal(parseInt(el.dataset.lock, 10));
      });
    });
  };

  /* ---------- OVERVIEW ---------- */
  PAGES.overview = async function () {
    const ov = await load('overview');
    $('#app').innerHTML = `
      <div class="wrap">
        <div class="phead">
          <div class="crumb">AREA-372 <i>/</i> FACILITY <i>/</i> 设施概览</div>
          <h1>塔卡尔地下综合区域</h1>
          <div class="h1-cn">Takal Underground Complex · 设施总档案</div>
          <p class="lead">${esc(ov.lead[0])}</p>
          <div class="phead-bar"></div>
        </div>

        <section class="sec">
          <div class="sec-h"><span class="no">01</span><h2>基础信息</h2><span class="en">Basic Data</span></div>
          <dl class="dl">
            ${ov.basic.map(b => `<div class="dl-row">
                <dt><b>${esc(b.k)}</b>${esc(b.ke)}</dt><dd>${esc(b.v)}</dd></div>`).join('')}
          </dl>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">02</span><h2>设施性质</h2><span class="en">Nature</span></div>
          <div class="prose">${ov.lead.map(p => `<p>${esc(p)}</p>`).join('')}</div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">03</span><h2>核心异常</h2><span class="en">SCP-vein-572</span></div>
          <div class="prose">${ov.vein.paras.map(p => `<p>${esc(p)}</p>`).join('')}</div>
          <div class="note warn"><span class="lbl">收容判据</span>${esc(ov.vein.warning)}</div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">04</span><h2>历史沿革</h2><span class="en">Chronology</span></div>
          ${ov.history.map(h => `
            <div class="era">
              <div class="yr">${esc(h.era)}</div>
              <h3>${esc(h.zh)}</h3>
              <div class="en">${esc(h.en)}</div>
              <p>${esc(h.text)}</p>
            </div>`).join('')}
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">05</span><h2>设施分区</h2><span class="en">Zones</span></div>
          <div class="grid c2">
            ${ov.zones.map(z => `<div class="zone a-${z.accent}">
                <div class="zc">${esc(z.code)}</div>
                <h3>${esc(z.zh)}</h3>
                <div class="ze">${esc(z.en)}</div>
                <p>${esc(z.desc)}</p>
                <div class="zitems">${z.items.map(i => `<span class="chip">${esc(i)}</span>`).join('')}</div>
              </div>`).join('')}
          </div>
          <div class="note" style="margin-top:24px">
            <span class="lbl">${esc(ov.notAbca.en)}</span>${esc(ov.notAbca.text)}
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">06</span><h2>管理要求</h2><span class="en">Standing Orders</span></div>
          <ol class="linklist">
            ${ov.principles.map((p, i) => `<li style="display:flex;gap:14px;padding:12px 0;border-bottom:1px solid var(--line-soft)">
              <span class="code dim2" style="font-size:10px;flex:0 0 24px">0${i + 1}</span>
              <span class="mid" style="color:var(--fg-soft)">${esc(p)}</span></li>`).join('')}
          </ol>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">07</span><h2>支援体系</h2><span class="en">Task Force System</span></div>
          <div class="note"><span class="lbl">编制说明</span>${esc(ov.facilityTeamNote)}</div>
          <div style="margin-top:20px"><a class="btn" href="tuc.html">查看 TUC 分队档案 →</a></div>
        </section>

        ${footer()}
      </div>`;
  };

  /* ---------- SCP ---------- */
  PAGES.scp = async function () {
    const d = await load('scp');
    const q = currentRoute().q.get('q');

    const all = [];
    d.groups.forEach(g => g.items.forEach(it => all.push(Object.assign({ _g: g }, it))));
    const visCount = all.filter(i => can(i.lv)).length;

    $('#app').innerHTML = `
      <div class="wrap wide">
        <div class="phead">
          <div class="crumb">AREA-372 <i>/</i> CONTAINMENT <i>/</i> 收容项目</div>
          <h1>收容项目规划表</h1>
          <div class="h1-cn">Containment Registry · 修订版</div>
          <p class="lead">${esc(d.note)}</p>
          <div class="phead-bar"></div>
        </div>

        <div class="note" style="margin-bottom:24px">
          <span class="lbl">可见范围</span>
          ${TT('登记条目共','Registry holds')} ${all.length} ${TT('条，当前许可等级（','entries; at clearance (')}${esc(ownLabel())}${TT('）可读取其中',') you can read')}
          <b style="color:var(--fg)">${visCount}</b> ${TT('条详情。','entries in detail.')}
          ${TT('其余条目仍会显示编号与分区，但收容措施不对本会话开放。','Other entries still show numbers and zones, but containment procedures are withheld from this session.')}
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:28px" id="filterBar">
          <button class="chip on" data-g="all">${TT("全部","ALL")} ${all.length}</button>
          ${d.groups.map(g => `<button class="chip" data-g="${g.id}">${esc(g.zh)} ${g.items.length}</button>`).join('')}
        </div>

        <div id="scpGrid" class="grid auto">
          ${all.map(it => {
            const locked = !can(it.lv);
            const cls = (it.cls || '').toLowerCase();
            const clsKey = cls.indexOf('keter') >= 0 ? 'keter' : cls.indexOf('euclid') >= 0 ? 'euclid'
              : /safe/i.test(cls) ? 'safe' : ((cls.indexOf('无效') >= 0 || /invalid/i.test(cls)) ? 'void' : '');
            return `<button class="scp-card a-${it._g.accent} ${locked ? 'is-locked' : ''}"
                      data-id="${esc(it.id)}" data-group="${esc(it._g.id)}" data-lock="${locked ? it.lv : ''}">
              <div class="row1">
                <span class="sid">${esc(it.id)}</span>
                <span class="cls ${clsKey}">${esc(it.cls)}</span>
              </div>
              <div class="nm">${esc(it.zh)}</div>
              <div class="nm-en">${esc(it.en)}</div>
              <div class="meas">${locked ? '收容措施不在当前许可等级范围内。' : esc(it.measure)}</div>
              ${locked ? `<div style="margin-top:10px"><span class="locktag">${LOCK_SVG} 需 ${esc(lvLabel(it.lv))}</span></div>` : ''}
            </button>`;
          }).join('')}
        </div>

        ${footer()}
      </div>`;

    function open(id) {
      const it = all.find(x => x.id === id);
      if (!it) return;
      if (!can(it.lv)) return lockedModal(it.lv);
      modal('收容项目 / ' + it._g.zh, it.id + ' · ' + it.zh, it.en + ' · ' + it.cls, `
        <div class="mlabel">分区 / Zone</div>
        <div class="mtext">${esc(it._g.zh)} <span class="dim2">/ ${esc(it._g.en)}</span></div>
        <div class="mlabel">收容措施 / Containment Procedures</div>
        <div class="mtext">${esc(it.measure)}</div>
        <div class="mlabel">风险要点 / Risk Notes</div>
        <div class="mtext">${esc(it.risk)}</div>
        ${it.note ? `<div class="mlabel">本站备注 / Site Note</div><div class="mtext">${esc(it.note)}</div>` : ''}
        ${it.logs && it.logs.length ? `
          <div class="mlabel">关联记录 / Cross References</div>
          <div class="mtext">${it.logs.map(l => `<span class="chip" style="margin:0 6px 6px 0;display:inline-block">${esc(l)}</span>`).join('')}</div>` : ''}
        <div class="note" style="margin-top:24px"><span class="lbl">引用约束</span>
          本条目为设施职能规划摘要，不替代该项目的正式收容文件。具体措施以项目专属规程为准。
        </div>
      `, 'var(--' + it._g.accent + ')');
    }

    $$('.scp-card').forEach(c => c.addEventListener('click', () => open(c.dataset.id)));

    $$('#filterBar .chip').forEach(b => {
      b.addEventListener('click', () => {
        $$('#filterBar .chip').forEach(x => x.classList.remove('on'));
        b.classList.add('on');
        const g = b.dataset.g;
        $$('.scp-card').forEach(c => {
          c.style.display = (g === 'all' || c.dataset.group === g) ? '' : 'none';
        });
      });
    });

    if (q) {
      const hit = all.find(x => x.id.toLowerCase() === q.toLowerCase());
      if (hit) setTimeout(() => open(hit.id), 260);
    }
  };

  /* ---------- INCIDENTS ---------- */
  PAGES.incidents = async function () {
    const d = await load('incidents');
    const q = currentRoute().q.get('q');

    $('#app').innerHTML = `
      <div class="wrap">
        <div class="phead">
          <div class="crumb">AREA-372 <i>/</i> INCIDENTS <i>/</i> 事件档案</div>
          <h1>重大事件记录</h1>
          <div class="h1-cn">Incident Archive · 时间线</div>
          <p class="lead">各事故的确切日期及部分记录被遮蔽。顺序依据报告之间的交叉引用关系推定。</p>
          <div class="phead-bar"></div>
        </div>

        <div class="note warn" style="margin-bottom:40px">
          <span class="lbl">时间线声明</span>${esc(d.disclaimer)}
        </div>

        <div class="tl">
          ${d.timeline.map(t => {
            const it = d.items.find(x => x.id === t.id) || {};
            const locked = it.lv != null && !can(it.lv);
            return `<div class="tl-item a-${t.accent} ${locked ? 'is-locked' : ''}" data-id="${esc(t.id)}" data-lock="${locked ? it.lv : ''}">
              <div class="tl-yr">${esc(t.year)}</div>
              <div class="tl-body">
                <div class="tl-no">NO.${esc(t.no)} · SEV-${esc(t.sev)}</div>
                <h3>${esc(t.zh)}</h3>
                <div class="tl-tag">${esc(t.en)} · ${esc(t.tag)}</div>
                ${locked
                  ? `<div style="margin-top:10px"><span class="locktag">${LOCK_SVG} 需 ${esc(lvLabel(it.lv))}</span></div>`
                  : `<a class="tl-cta" href="#${esc(t.id)}">查阅报告 →</a>`}
              </div>
            </div>`;
          }).join('')}
        </div>

        <hr class="rule" style="margin:48px 0">

        <div class="grid" style="gap:18px">
          ${d.items.map(i => {
            const locked = !can(i.lv);
            return `<div class="inc-card a-${i.accent} ${locked ? 'is-locked' : ''}" data-id="${esc(i.id)}" data-lock="${locked ? i.lv : ''}">
              <div class="top-row">
                <span class="sev">${esc(i.level.split('／')[0])}</span>
                <span class="code">${esc(i.code)}</span>
              </div>
              <h3>${esc(i.zh)}</h3>
              <div class="en">${esc(i.en)}</div>
              <div class="sum">${locked ? '本报告内容不在当前许可等级范围内。' : esc(i.summary)}</div>
              <div class="stats">
                ${locked
                  ? `<span class="locktag">${LOCK_SVG} 需 ${esc(lvLabel(i.lv))}</span>`
                  : `<span>死亡 <b class="dl-b">${i.casualties.dead}</b></span>
                     <span>受伤 <b>${i.casualties.injured}</b></span>
                     <span>重伤 <b>${i.casualties.critical}</b></span>
                     <span style="margin-left:auto">${esc(i.clearance)}</span>`}
              </div>
            </div>`;
          }).join('')}
        </div>

        ${footer()}
      </div>`;

    function open(id) {
      const it = d.items.find(x => x.id === id);
      if (!it) return;
      if (!can(it.lv)) return lockedModal(it.lv);
      const full = can(it.lvFull);
      const acc = 'var(--' + it.accent + ')';

      const tlHtml = full ? `
        <div class="mlabel">时间线 / Timeline</div>
        <div class="tl-mini">
          ${it.timeline.map(t => `<div class="tm"><b>${esc(t.t)}</b><p>${esc(t.x)}</p></div>`).join('')}
        </div>
        <div class="mlabel">原因分析 / Cause Analysis</div>
        <ul class="bullets">${it.cause.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
        <div class="mlabel">结论 / Outcome</div>
        <div class="mtext">${esc(it.outcome)}</div>
        ${it.unresolved ? `<div class="mlabel">未解问题 / Unresolved</div>
          <ul class="bullets">${it.unresolved.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
      ` : `
        <div class="locked-note" style="margin-top:26px">
          <b>时间线、原因分析与结论</b> 需 <b>${esc(lvFull(it.lvFull))}</b>。
          当前会话（${esc(lvFull(LV()))}）仅可读取摘要与伤亡统计。
        </div>
      `;

      const glitchClass = (it.id === 'K96-X' || it.id === 'EC-68G') ? 'glitch-zone' : '';
      const glitchTag = it.id === 'K96-X' ? '⚠ 本段记录存在时间断层 · 回放可能不连续'
        : it.id === 'EC-68G' ? '⚠ 本段记录来自多个不同时钟源 · 时间戳可能不一致' : '';

      modal('事件报告 / ' + it.level, it.zh, it.code + ' · ' + it.en, `
        <div class="stat-row">
          <div><div class="sv dead">${it.casualties.dead}</div><div class="sl">死亡 / DEAD</div></div>
          <div><div class="sv">${it.casualties.injured}</div><div class="sl">受伤 / INJURED</div></div>
          <div><div class="sv">${it.casualties.critical}</div><div class="sl">重伤 / CRITICAL</div></div>
        </div>

        <div class="mlabel">事项 / Metadata</div>
        <dl class="kv">
          <dt>日期</dt><dd>${esc(it.date)}</dd>
          <dt>密级</dt><dd>${esc(it.clearance)}</dd>
          <dt>撰写</dt><dd>${esc(it.dept)}</dd>
          <dt>区域</dt><dd>${it.zones.map(esc).join(' · ')}</dd>
          <dt>涉及项目</dt><dd>${it.projects.map(esc).join(' · ')}</dd>
          <dt>参与单位</dt><dd>${it.units.map(esc).join(' · ')}</dd>
          <dt>记录状态</dt><dd>${esc(it.record)}</dd>
        </dl>

        <div class="mlabel">摘要 / Summary</div>
        <div class="mtext">${esc(it.summary)}</div>

        ${full ? `<div class="${glitchClass}">
          <div class="gz-tag">${esc(glitchTag)}</div>
          ${tlHtml}
        </div>` : tlHtml}

        <div class="note warn" style="margin-top:26px"><span class="lbl">引用约束</span>${esc(it.warning)}</div>
      `, acc);

      if (full && it.id === 'K96-X') {
        setTimeout(() => AREA.jitter($('#modalBody .tl-mini'), 2), 700);
      }
    }

    $$('.tl-item, .inc-card').forEach(c => {
      c.addEventListener('click', e => {
        if (e.target.tagName === 'A') e.preventDefault();
        if (c.dataset.lock) return lockedModal(parseInt(c.dataset.lock, 10));
        open(c.dataset.id);
      });
    });

    if (q) setTimeout(() => open(q), 280);
  };

  /* ---------- DAILY ---------- */
  PAGES.daily = async function () {
    const d = await load('daily');
    const vis = d.items.filter(i => can(i.lv)).length;

    $('#app').innerHTML = `
      <div class="wrap">
        <div class="phead">
          <div class="crumb">AREA-372 <i>/</i> DAILY <i>/</i> 日常记录</div>
          <h1>日常事件记录</h1>
          <div class="h1-cn">Daily Incident Logs · DLY 系列</div>
          <p class="lead">${esc(d.note)}</p>
          <div class="phead-bar"></div>
        </div>

        <div class="sec-h"><span class="no">${vis}/${d.items.length}</span><h2>登记条目</h2><span class="en">Registered Entries</span></div>
        <div>
          ${d.items.map(it => {
            const locked = !can(it.lv);
            return `<div class="log-row a-${it.accent} ${locked ? 'is-locked' : ''}" data-id="${esc(it.id)}" data-lock="${locked ? it.lv : ''}">
              <div class="lid">${esc(it.id)}</div>
              <div>
                <div class="lt">${esc(it.zh)}</div>
                <div class="lz">${locked ? '详情需 ' + esc(lvLabel(it.lv)) : esc(it.en) + ' · ' + esc(it.zone)}</div>
              </div>
              <div class="lg">${locked ? 'LOCKED' : esc(it.grade)}</div>
            </div>`;
          }).join('')}
        </div>

        ${footer()}
      </div>`;

    function open(id) {
      const it = d.items.find(x => x.id === id);
      if (!it) return;
      if (!can(it.lv)) return lockedModal(it.lv);
      modal('日常记录 / ' + it.grade, it.zh, it.id + ' · ' + it.en, `
        <dl class="kv">
          <dt>登记等级</dt><dd>${esc(it.grade)}</dd>
          <dt>涉及区域</dt><dd>${esc(it.zone)}</dd>
          <dt>涉及项目</dt><dd>${esc(it.project)}</dd>
          <dt>报告部门</dt><dd>${esc(it.dept)}</dd>
        </dl>
        <div class="mlabel">事件摘要 / Summary</div>
        <div class="mtext">${esc(it.summary)}</div>
        <div class="mlabel">已确认 / Confirmed</div>
        <ul class="bullets">${it.confirmed.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
        ${it.unknown.length ? `<div class="mlabel">未知事项 / Unknown</div>
          <ul class="bullets">${it.unknown.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
        <div class="mlabel">处置与整改 / Action</div>
        <div class="mtext">${esc(it.action)}</div>
        <div class="note" style="margin-top:24px"><span class="lbl">结论</span>${esc(it.verdict)}</div>
      `, 'var(--' + it.accent + ')');
    }

    $$('.log-row').forEach(r => r.addEventListener('click', () => {
      if (r.dataset.lock) return lockedModal(parseInt(r.dataset.lock, 10));
      open(r.dataset.id);
    }));
  };

  /* ---------- TUC ---------- */
  PAGES.tuc = async function () {
    const d = await load('tuc');
    $('#app').innerHTML = `
      <div class="wrap">
        <div class="phead">
          <div class="crumb">AREA-372 <i>/</i> TASK FORCES <i>/</i> 特遣分队</div>
          <h1>TUC 系列分队档案</h1>
          <div class="h1-cn">Special Task Force Registry</div>
          <p class="lead">${esc(d.note)}</p>
          <div class="phead-bar"></div>
        </div>

        <div class="grid" style="gap:18px">
          ${d.items.map(t => `<div class="tuc a-${t.accent}" data-id="${esc(t.id)}">
              <div class="tid">
                <b>${esc(t.id)}</b>
                <span class="cn">「${esc(t.zh)}」</span>
                <span class="en">${esc(t.en)}</span>
              </div>
              <div class="meta">
                <span>驻地 <b>${esc(t.station)}</b></span>
                <span>${TT("编制","TOC")} <b>${t.crew.reduce((n, c) => n + c.n, 0)}${TT(" 人"," PERSONNEL")}</b></span>
                <span>状态 <b>${esc(t.state)}</b></span>
              </div>
              <p>${esc(t.duty)}</p>
            </div>`).join('')}
        </div>

        ${footer()}
      </div>`;

    function open(id) {
      const it = d.items.find(x => x.id === id);
      if (!it) return;
      const full = can(it.lvFull);
      modal('特遣分队 / ' + it.post, it.id + ' 「' + it.zh + '」', it.en, `
        <dl class="kv">
          <dt>驻地</dt><dd>${esc(it.station)}</dd>
          <dt>状态</dt><dd>${esc(it.state)}</dd>
          <dt>${TT("总编制","TOTAL")}</dt><dd>${it.crew.reduce((n, c) => n + c.n, 0)}${TT(" 人"," PERSONNEL")}</dd>
        </dl>
        <div class="mlabel">组建目的 / Mandate</div>
        <div class="mtext">${esc(it.duty)}</div>
        <div class="mlabel">职责边界 / Limits</div>
        <div class="mtext">${esc(it.limit)}</div>
        ${it.metric ? `<div class="mlabel">能力记录 / Performance Record</div><div class="mtext">${esc(it.metric)}</div>` : ''}
        ${full ? `
          <div class="mlabel">人员编制 / Personnel</div>
          <div class="crew">${it.crew.map(c => `<div><span>${esc(c.role)}</span><b>${c.n}</b></div>`).join('')}</div>
          <div class="mlabel">行动原则 / Operating Principles</div>
          <ul class="bullets">${it.principles.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
        ` : `<div class="locked-note" style="margin-top:24px">
          人员编制与行动原则需 <b>${esc(lvFull(it.lvFull))}</b>。当前会话仅可读取对外编制说明。
        </div>`}
        ${it.motto ? `<div class="mlabel">口号 / Motto</div>
          <div class="mtext" style="font-size:15px;color:var(--accent)">「${esc(it.motto)}」</div>` : ''}
        ${it.mottoNote ? `<div class="note" style="margin-top:20px"><span class="lbl">附注</span>${esc(it.mottoNote)}</div>` : ''}
        ${it.logs.length ? `<div class="mlabel">关联事件 / Cross References</div>
          <div class="mtext">${it.logs.map(l => `<span class="chip" style="margin:0 6px 6px 0;display:inline-block">${esc(l)}</span>`).join('')}</div>` : ''}
      `, 'var(--' + it.accent + ')');
    }

    $$('.tuc').forEach(c => c.addEventListener('click', () => open(c.dataset.id)));
  };

  /* ---------- GATE ---------- */
  function gate(opt) {
    return `
      <div class="wrap">
        <div class="gate">
          <div class="gk">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="4" y="10" width="16" height="11"/><path d="M8 10V7a4 4 0 018 0v3"/>
            </svg>
          </div>
          <h2>${esc(opt.title)}</h2>
          <div class="gcn">${esc(opt.cn)}</div>
          <p>${esc(opt.msg)}</p>
          <div class="gmeta">
            <div>卷宗 <b>${esc(opt.file)}</b></div>
            <div>当前会话 <b>${esc(SESS.display)} · ${esc(ownLabel())}</b></div>
            <div>需要 <b>${esc(opt.need || '—')}</b></div>
            <div>判定 <b style="color:var(--warn)">ACCESS DENIED</b></div>
            <div>审计记录 <b>已写入</b></div>
          </div>
          ${opt.extra ? `<div class="note warn" style="margin-top:24px;text-align:left">${opt.extra}</div>` : ''}
        </div>
        ${footer()}
      </div>`;
  }

  /* ---------- CORRUPTION ---------- */
  PAGES.corruption = async function () {
    const d = await load('corruption');
    /* 方案 B：协助者只读解封 —— NET-01 死亡后由 IS-12 报请，仅可读、不可操作 */
    const assistRead = !can(5) && SESS.id === 'net-01';
    if (!can(5) && !assistRead) {
      const isTarget = !SESS.grant && (SESS.id === 'director' || SESS.id === 'security');
      $('#app').innerHTML = gate({
        title: 'ACCESS DENIED',
        cn: '无权查看《贪腐调查卷（Omega-1 证据包）》',
        msg: isTarget ? d.deniedNote
          : '本卷宗仅向 Omega-1「律法左手」调查人员、内部安全代理及 5 级授权人员开放。当前会话不满足任一条件。',
        file: d.fileNo,
        need: lvFull(5),
        extra: isTarget ? '依据权限隔离要求：任何调查对象不得自行筛选与自己有关的原始记录、审核自己的电子签名、批准相关员工的处分或决定本案结案。' : ''
      });
      applyAccent('warn');
      return;
    }

    applyAccent(SESS.accent === 'o5' ? 'o5' : (SESS.accent === 'isa' ? 'isa' : 'omega'));

    $('#app').innerHTML = `
      <div class="wrap">
        <div class="phead">
          <div class="crumb">AREA-372 <i>/</i> INTERNAL <i>/</i> Omega-1</div>
          <h1>贪腐调查卷 · Omega-1 证据包</h1>
          <div class="h1-cn">${esc(d.fileNo)}</div>
          <p class="lead">${esc(d.classification)}</p>
          <div class="phead-bar"></div>
        </div>

        ${assistRead ? `<div class="note" style="margin-bottom:26px">
          <span class="lbl">只读解封</span>本会话为协助者只读通道。NET-01 于设施失效当夜协助 IS-12 解密主管办公室资料，死亡后由 IS-12 向 Omega-1 报请，将其终端调阅权解封至本卷。<b>权限来源为死者协助记录，不构成 L-5 授权</b>；本会话不可筛选、不可签署、不可结案。
        </div>` : ''}

        <div class="note warn"><span class="lbl">呈交声明</span>${esc(d.statement)}</div>

        <section class="sec" style="margin-top:34px">
          <div class="sec-h"><span class="no">00</span><h2>核心请求</h2><span class="en">Request</span></div>
          <ul class="bullets" style="font-size:13.5px">${d.request.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
          <dl class="kv" style="margin-top:22px">
            <dt>呈交人</dt><dd>${esc(d.submittedBy)}</dd>
            <dt>签署状态</dt><dd>${esc(d.signature)}</dd>
          </dl>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">01</span><h2>调查对象</h2><span class="en">Subjects</span></div>
          <div class="grid c2">
            ${d.targets.map(t => `<div class="zone a-warn" style="cursor:default">
                <div class="zc">${esc(t.code)}</div>
                <h3>${esc(t.role)}</h3>
                <p>${esc(t.detail)}</p></div>`).join('')}
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">02</span><h2>七组异常</h2><span class="en">Findings</span></div>
          <div class="grid" style="gap:16px">
            ${d.groups.map(g => `<div class="zone a-${g.accent}" style="cursor:default">
                <div class="zc">${esc(g.no)} · ${esc(g.code)}</div>
                <h3 style="font-size:14.5px;line-height:1.6">${esc(g.zh)}</h3>
                <p>${esc(g.body)}</p>
                <ul class="bullets" style="margin-top:12px">${g.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
                <div class="note" style="margin:16px 0 0;padding:11px 16px;font-size:11.5px">
                  <span class="lbl" style="font-size:8.5px">边界 / 证据限制</span>${esc(g.boundary)}</div>
              </div>`).join('')}
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">03</span><h2>证据汇编 O1-A ~ O1-G</h2><span class="en">Evidence Set</span></div>
          <div style="margin-bottom:18px;display:flex;gap:8px;flex-wrap:wrap">
            ${d.evidenceLevels.map(l => `<span class="chip" style="cursor:default">${esc(l.code)} — ${esc(l.zh)}</span>`).join('')}
          </div>
          <div class="grid" style="gap:14px">
            ${d.evidence.map(e => `<div class="zone a-omega" style="cursor:pointer" data-ev="${esc(e.code)}">
                <div class="zc">${esc(e.code)}${e.level && e.level !== '—' ? ' · ' + esc(e.level) : ''}</div>
                <h3 style="font-size:14px">${esc(e.zh)}</h3>
                <div class="ze">${esc(e.en)}</div>
                <p>${esc(e.summary)}</p>
                <div class="zitems"><span class="chip">${esc(e.fileNo)}</span></div></div>`).join('')}
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">04</span><h2>附件目录 A ~ L</h2><span class="en">Attachments</span></div>
          <div class="grid c2">
            ${d.attachments.map(a => `<div style="border-bottom:1px solid var(--line-soft);padding:12px 0;display:flex;gap:14px">
                <span class="code" style="color:var(--accent);flex:0 0 20px;font-size:11px">${esc(a.code)}</span>
                <span><span class="mid" style="color:var(--fg-soft);display:block">${esc(a.zh)}</span>
                <span class="sm dim2" style="display:block;margin-top:4px;line-height:1.75">${esc(a.desc)}</span></span>
              </div>`).join('')}
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">05</span><h2>关联卷宗</h2><span class="en">Related Files</span></div>
          <div class="grid" style="gap:16px">
            ${d.related.map(r => `<div class="zone a-${r.accent}" style="cursor:pointer" data-rel="${esc(r.fileNo)}">
                <div class="zc">${esc(r.fileNo)}</div>
                <h3 style="font-size:14px;line-height:1.6">${esc(r.zh)}</h3>
                <p>${esc(r.summary)}</p>
                <div class="zitems"><span class="chip">${esc(r.status)}</span></div></div>`).join('')}
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">06</span><h2>证据处理原则</h2><span class="en">Chain of Custody</span></div>
          <ul class="bullets">${d.principles.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
        </section>

        <div class="note" style="margin-top:8px"><span class="lbl">呈交人结语</span>${esc(d.finalWord)}</div>

        ${footer()}
      </div>`;

    $$('[data-ev]').forEach(el => {
      el.addEventListener('click', () => {
        const e = d.evidence.find(x => x.code === el.dataset.ev);
        if (!e) return;
        modal('证据 / ' + e.code, e.zh, e.fileNo + (e.level && e.level !== '—' ? ' · ' + e.level : ''), `
          <div class="mlabel">摘要 / Summary</div><div class="mtext">${esc(e.summary)}</div>
          <div class="mlabel">明细 / Detail</div>
          <ul class="bullets">${e.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
          ${e.status ? `<div class="mlabel">状态 / Status</div><div class="mtext">${esc(e.status)}</div>` : ''}
        `, 'var(--omega)');
      });
    });

    $$('[data-rel]').forEach(el => {
      el.addEventListener('click', () => {
        const r = d.related.find(x => x.fileNo === el.dataset.rel);
        if (!r) return;
        modal('关联卷宗 / RELATED', r.zh, r.fileNo, `
          <div class="mlabel">摘要 / Summary</div><div class="mtext">${esc(r.summary)}</div>
          <div class="mlabel">要点 / Key Points</div>
          <ul class="bullets">${r.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
          <div class="mlabel">状态 / Status</div><div class="mtext">${esc(r.status)}</div>
        `, 'var(--' + r.accent + ')');
        setTimeout(() => AREA.jitter($('#modalBody .mtext'), 2), 500);
      });
    });
  };

  /* ---------- FINALE ---------- */
  PAGES.finale = async function () {
    const d = await load('finale');
    if (!can(5)) {
      $('#app').innerHTML = gate({
        title: 'NO PERMISSION',
        cn: '无权限访问《威胁评估档案》',
        msg: '该卷宗不属于当前会话的权限范围。威胁评估档案仅向 5 级以上授权开放，其中内部章节仅对未登记权限开放。',
        file: d.fileNo,
        need: lvFull(5),
        extra: '该访问尝试已记录。若你持有有效授权，请重新核验身份凭证。'
      });
      applyAccent('finale');
      return;
    }

    const isFull = can(6);
    applyAccent('finale');
    document.body.classList.add('finale-mode');

    $('#app').innerHTML = `
      <div class="wrap">
        <div class="phead">
          <div class="crumb">THREAT ASSESSMENT <i>/</i> PROJECT FINAL DAWN</div>
          <h1>威胁评估 · 终幕计划</h1>
          <div class="h1-cn">Project Final Dawn（标志标注 Finale Plan）</div>
          <p class="lead">${esc(d.headerNote)}</p>
          <div class="phead-bar"></div>
        </div>

        <div style="display:flex;align-items:center;gap:24px;border:1px solid var(--line);padding:22px 24px;margin-bottom:32px;background:rgba(191,31,44,.035);flex-wrap:wrap">
          <figure style="margin:0;flex:0 0 auto;width:230px">
            <img src="${esc(d.emblem.brand)}" alt="Finale Plan" loading="lazy" decoding="async" style="width:100%;display:block;border:1px solid #2c2c32">
            <figcaption class="tiny dim2" style="margin-top:7px;letter-spacing:.14em">证据附件 · 白底印刷件扫描</figcaption>
          </figure>
          <div style="min-width:0;flex:1">
            <div class="code" style="font-size:10px;letter-spacing:.2em;color:var(--finale);margin-bottom:10px">THREAT LEVEL · ${esc(d.threat.level)}</div>
            <div class="disp" style="font-size:20px;letter-spacing:.1em">${esc(d.threat.levelZh)}${TT('威胁',' THREAT')}</div>
            <p class="sm dim" style="margin-top:12px;line-height:1.85">${d.threat.reasons.map(esc).join('')}</p>
          </div>
        </div>

        <div class="note warn" style="margin-bottom:28px">
          <span class="lbl">证据等级提示</span>${esc(d.warning)}
        </div>

        ${!isFull ? `<div class="note" style="margin-bottom:34px;border-left-color:var(--finale)">
          <span class="lbl">本会话可见范围</span>${esc(d.o5Limitation)}
        </div>` : ''}

        <section class="sec">
          <div class="sec-h"><span class="no">01</span><h2>组织身份</h2><span class="en">Identity</span></div>
          <dl class="dl">
            ${d.identity.map(b => `<div class="dl-row"><dt><b>${esc(b.k)}</b></dt><dd>${esc(b.v)}</dd></div>`).join('')}
          </dl>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">02</span><h2>创始人</h2><span class="en">Founder</span></div>
          <div class="disp" style="font-size:18px;letter-spacing:.1em;margin-bottom:20px">${esc(d.founder.name)}</div>
          ${d.founder.sections.map(s => `<div class="era"><h3>${esc(s.zh)}</h3><p>${esc(s.body)}</p></div>`).join('')}
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">03</span><h2>起源</h2><span class="en">Origin</span></div>
          <div class="note" style="border-left-color:var(--finale)">
            <span class="lbl">档案说明</span>${esc(d.origin.note)}
          </div>
          <div class="grid" style="gap:16px;margin-top:20px">
            ${d.origin.docs.map((doc, i) => `
              <div class="zone a-finale" style="cursor:pointer" data-origin="${i}">
                <div class="zc">${esc(doc.code)} · ${esc(doc.kind)}</div>
                <h3 style="font-size:14.5px;line-height:1.6">${esc(doc.title)}</h3>
                <div class="ze">${esc(doc.date)}</div>
                <p>${esc(doc.body[0])}</p>
                <div class="zitems"><span class="chip">${esc(doc.verdict)}</span></div>
              </div>`).join('')}
          </div>
          <div class="note warn" style="margin-top:26px">
            <span class="lbl">起源结论</span>
            <ul class="bullets" style="margin-top:6px">${d.origin.conclusion.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">04</span><h2>标志</h2><span class="en">Emblem</span></div>
          <div style="display:flex;gap:24px;align-items:flex-start;flex-wrap:wrap">
            <img src="${esc(d.emblem.image)}" alt="emblem" loading="lazy" decoding="async" style="width:200px;background:#fff;padding:12px;flex:0 0 auto">
            <div style="flex:1;min-width:240px">
              <p class="mtext">${esc(d.emblem.body)}</p>
              <p class="mtext" style="margin-top:12px;color:var(--accent)">${esc(d.emblem.meaning)}</p>
            </div>
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">05</span><h2>内部章节</h2><span class="en">Internal</span></div>
          ${!isFull ? `<div class="locked-note" style="margin:12px 0 0">
              <b>${TT('组织历史 · 管理体系 · 研究体系 · 后勤 · 对外关系 · 情报状态 · 行动评估','Organisation history · Governance · Research · Logistics · External relations · Intelligence · Operations assessment')}</b>
              收录于本卷「内部」章节，需 <b>${esc(lvFull(6))}</b>。
              <br><br>
              ${TT('基金会知道这个组织是怎么开始的。关于它之后十七年发生了什么、现在有多少人、基地在哪里——','The Foundation knows how this organisation began. What happened in the seventeen years after, how many people it has now, where its bases are —')}
              ${TT('我们没有可靠情报。这部分不是被加密了，是从来就没有被写入。','We have no reliable intelligence. This section was never written, not merely redacted.')}
            </div>` : `
            <div class="grid c2">
              ${d.history.map(h => `<div class="zone a-finale"><h3 style="font-size:14px">${esc(h.zh)}</h3><p>${esc(h.body)}</p></div>`).join('')}
            </div>
            <div class="mlabel" style="margin-top:26px">管理体系 / Command</div>
            <div class="grid c2">
              ${d.structure.map(h => `<div class="zone a-finale"><h3 style="font-size:14px">${esc(h.zh)}</h3><p>${esc(h.body)}</p></div>`).join('')}
            </div>
            <div class="mlabel" style="margin-top:26px">研究体系 / Research</div>
            <div class="grid c2">
              ${d.research.map(h => `<div class="zone a-finale"><h3 style="font-size:14px">${esc(h.zh)}</h3><p>${esc(h.body)}</p></div>`).join('')}
            </div>
            <div class="mlabel" style="margin-top:26px">经济 · 后勤 · 基地 / Logistics</div>
            <dl class="dl">${d.logistics.map(b => `<div class="dl-row"><dt><b>${esc(b.zh)}</b></dt><dd>${esc(b.body)}</dd></div>`).join('')}</dl>
            <div class="mlabel" style="margin-top:26px">对外关系 / Relations</div>
            <dl class="dl">${d.relations.map(r => `<div class="dl-row">
              <dt><b>${esc(r.who)}</b>${r.tone === 'hostile' ? 'HOSTILE' : 'UNDETERMINED'}</dt>
              <dd style="${r.tone === 'hostile' ? 'color:var(--warn)' : ''}">${esc(r.state)}</dd></div>`).join('')}</dl>
            <div class="mlabel" style="margin-top:26px">基金会情报状态 / Intelligence</div>
            <div class="grid c2">
              <div class="zone a-isa"><h3 style="font-size:14px">已知 / KNOWN</h3>
                <ul class="bullets" style="margin-top:10px">${d.foundationKnown.known.map(k => `<li>${esc(k)}</li>`).join('')}</ul></div>
              <div class="zone a-finale"><h3 style="font-size:14px">未知 / UNKNOWN</h3>
                <ul class="bullets" style="margin-top:10px">${d.foundationKnown.unknown.map(k => `<li>${esc(k)}</li>`).join('')}</ul></div>
            </div>
            <div class="note warn" style="margin-top:24px"><span class="lbl">针对 AREA-372 的行动 · 未发动</span>
              <ul class="bullets" style="margin-top:6px">${d.operation.area372.map(k => `<li>${esc(k)}</li>`).join('')}</ul>
            </div>
            <p class="sm dim2" style="margin-top:16px">${esc(d.operation.note)}</p>
            <div class="mlabel" style="margin-top:26px">设定连续性提醒 / Continuity</div>
            <ul class="bullets">${d.continuity.map(k => `<li>${esc(k)}</li>`).join('')}</ul>
          `}
        </section>

        ${footer()}
      </div>`;

    $$('[data-origin]').forEach(el => {
      el.addEventListener('click', () => {
        const doc = d.origin.docs[parseInt(el.dataset.origin, 10)];
        if (!doc) return;
        modal('起源卷 / ' + doc.code, doc.title, doc.kind + ' · ' + doc.date, `
          <div class="mlabel">正文 / Transcript</div>
          <div class="mtext">
            ${doc.body.map(p => `<p style="margin:0 0 .9em">${esc(p)}</p>`).join('')}
          </div>
          <div class="note warn" style="margin-top:26px"><span class="lbl">归档判断</span>${esc(doc.verdict)}</div>
        `, 'var(--finale)');
        setTimeout(() => AREA.jitter($('#modalBody .mtext'), 2), 600);
      });
    });
  };

  /* ---------- CHAT HELPERS ---------- */
  function msgHtml(m) {
    if (m.from === 'sys') {
      return `<div class="msg sys"><div class="bub">${esc(m.x)}</div></div>`;
    }
    const mine = m.from === 'me';
    return `<div class="msg ${m.from}">
      <div class="who">${mine ? '本账号 · ' : ''}${esc(m.name)} · ${esc(m.t)}</div>
      <div class="bub">${esc(m.x)}</div>
    </div>`;
  }

  /* ---------- CHAT: IS-12 ---------- */
  PAGES['chat-isa'] = async function () {
    if (SESS.id !== 'isa' && !SESS.grant) {
      $('#app').innerHTML = gate({
        title: 'ACCESS DENIED', cn: '内部安全代理专属通讯档案',
        msg: '本档案由内部安全代理独立维护，不经过站点行政服务器。仅该岗位本人的会话可读取。',
        file: 'AREA-372/IS-12/RELAY', need: '内部安全代理'
      });
      return;
    }
    const d = await load('chat-isa');
    applyAccent('isa');

    $('#app').innerHTML = `
      <div class="wrap">
        <div class="phead">
          <div class="crumb">AREA-372 <i>/</i> SECURE RELAY <i>/</i> 内部通讯</div>
          <h1>${esc(d.header.zh)}</h1>
          <div class="h1-cn">${esc(d.header.en)}</div>
          <p class="lead">${esc(d.header.note)}</p>
          <div class="phead-bar"></div>
        </div>

        <div class="note warn" style="margin-bottom:32px">
          <span class="lbl">证据限制</span>${esc(d.caution)}
        </div>

        <section class="sec">
          <div class="sec-h"><span class="no">${String(d.threads.length).padStart(2, '0')}</span><h2>会话记录</h2><span class="en">Threads</span></div>
          ${d.threads.map(t => `<div class="thread a-${t.accent}">
            <div class="thread-h">
              <span class="tid">${esc(t.id)}</span>
              <h3>${esc(t.title)}</h3>
              <span class="kind">${esc(t.kind)}</span>
              <span class="risk ${['高','极高','High','Critical','EXTREME'].includes(t.risk) ? 'high' : ''}">${TT("风险","RISK")} ${esc(t.risk)}</span>
            </div>
            <div class="thread-body">
              <div style="margin-bottom:14px;display:flex;gap:16px;flex-wrap:wrap">
                <span class="kind">本账号 · ${esc(SESS.display)}</span>
                <span class="kind">${TT("对方","COUNTERPART")} · ${esc(t.with)}</span>
              </div>
              <p class="thread-sum">${esc(t.summary)}</p>
              ${t.msgs.map(msgHtml).join('')}
              <div class="thread-flag"><b>留档说明</b> · ${esc(t.flag)}</div>
            </div>
          </div>`).join('')}
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">◈</span><h2>${esc(d.dossier.name)}</h2><span class="en">Transmission</span></div>
          <div class="zone a-warn" style="cursor:default">
            <div class="zc">${esc(d.dossier.fileNo)}</div>
            <p style="margin-top:0">${esc(d.dossier.intro)}</p>
            <div class="zitems" style="margin-bottom:20px">
              <span class="chip">${esc(d.dossier.count)}</span>
              <span class="chip">证据袋 ${esc(d.dossier.seal)}</span>
            </div>
            <div class="tx">
              ${d.dossier.transmission.map(l => `<div class="ln ${l.s === 'final' ? 'final' : ''}">
                <span class="t">${esc(l.t)}</span>
                <span class="x">${esc(l.x)}</span>
                <span class="r s-${l.s}">${l.n || (l.s === 'ok' ? 'OK' : l.s === 'fail' ? 'FAIL' : '……')}</span>
              </div>`).join('')}
            </div>
            <div style="margin-top:24px;display:flex;align-items:center;gap:16px;flex-wrap:wrap">
              <span class="seal"><span class="dot"></span>${TT('已发送 律法左手','TRANSMITTED')}</span>
              <span class="sm dim2">接收端回执 · ${esc(d.dossier.transmission[d.dossier.transmission.length - 1].t)}</span>
            </div>
            <div class="note" style="margin-top:20px"><span class="lbl">交接注</span>${esc(d.dossier.finalNote)}</div>
          </div>
        </section>

        ${footer()}
      </div>`;

    setTimeout(() => {
      const t = $$('.thread')[5];
      if (t) AREA.jitter(t.querySelector('.thread-body'), 2);
    }, 1400);
  };

  PAGES['chat-net'] = async function () {
    if (SESS.id !== 'net-01' && !SESS.grant) {
      $('#app').innerHTML = gate({
        title: 'ACCESS DENIED', cn: '内网主管 · 运维通讯留档',
        msg: '本档案由内网主管本人终端自动留档，随其死亡设备一并封存。仅该岗位本人的会话可读取。',
        file: 'AREA-372/NET-01/RELAY', need: '内网主管'
      });
      return;
    }
    const d = await load('chat-net');
    applyAccent('isa');

    $('#app').innerHTML = `
      <div class="wrap">
        <div class="phead">
          <div class="crumb">AREA-372 <i>/</i> OPS RELAY <i>/</i> 运维通讯</div>
          <h1>${esc(d.header.zh)}</h1>
          <div class="h1-cn">${esc(d.header.en)}</div>
          <p class="lead">${esc(d.header.note)}</p>
          <div class="phead-bar"></div>
        </div>

        <div class="note warn" style="margin-bottom:32px">
          <span class="lbl">证据限制</span>${esc(d.caution)}
        </div>

        <section class="sec">
          <div class="sec-h"><span class="no">${String(d.threads.length).padStart(2, '0')}</span><h2>会话记录</h2><span class="en">Threads</span></div>
          ${d.threads.map(t => `<div class="thread a-${t.accent}">
            <div class="thread-h">
              <span class="tid">${esc(t.id)}</span>
              <h3>${esc(t.title)}</h3>
              <span class="kind">${esc(t.kind)}</span>
              <span class="risk ${['高','极高','High','Critical','EXTREME'].includes(t.risk) ? 'high' : ''}">${TT("风险","RISK")} ${esc(t.risk)}</span>
            </div>
            <div class="thread-body">
              <div style="margin-bottom:14px;display:flex;gap:16px;flex-wrap:wrap">
                <span class="kind">本账号 · ${esc(SESS.display)}</span>
                <span class="kind">${TT("对方","COUNTERPART")} · ${esc(t.with)}</span>
              </div>
              <p class="thread-sum">${esc(t.summary)}</p>
              ${t.msgs.map(msgHtml).join('')}
              <div class="thread-flag"><b>留档说明</b> · ${esc(t.flag)}</div>
            </div>
          </div>`).join('')}
        </section>

        

        ${footer()}
      </div>`;

    setTimeout(() => {
      const t = $$('.thread')[5];
      if (t) AREA.jitter(t.querySelector('.thread-body'), 2);
    }, 1400);
  };

  /* ---------- CHAT: DIRECTOR ---------- */
  PAGES['chat-director'] = async function () {
    if (SESS.id !== 'director' && !SESS.grant) {
      $('#app').innerHTML = gate({
        title: 'ACCESS DENIED', cn: '主管办公室通讯留档',
        msg: '本档案由主管办公室终端自动留档，仅该办公室授权会话可读取。',
        file: 'AREA-372/DIR-OFFICE/RELAY', need: '设施主管'
      });
      return;
    }
    const d = await load('chat-director');
    applyAccent('warn');

    $('#app').innerHTML = `
      <div class="wrap">
        <div class="phead">
          <div class="crumb">AREA-372 <i>/</i> DIRECTOR RELAY <i>/</i> 主管通讯</div>
          <h1>${esc(d.header.zh)}</h1>
          <div class="h1-cn">${esc(d.header.en)}</div>
          <p class="lead">${esc(d.header.note)}</p>
          <div class="phead-bar"></div>
        </div>

        <div class="note warn" style="margin-bottom:32px">
          <span class="lbl">阅读提示</span>${esc(d.caution)}
        </div>

        <section class="sec">
          <div class="sec-h"><span class="no">${String(d.threads.length).padStart(2, '0')}</span><h2>留档会话</h2><span class="en">Threads</span></div>
          ${d.threads.map(t => `<div class="thread a-${t.accent}">
            <div class="thread-h">
              <span class="tid">${esc(t.id)}</span>
              <h3>${esc(t.title)}</h3>
              <span class="kind">${esc(t.kind)}</span>
              <span class="risk ${['高','极高','High','Critical','EXTREME'].includes(t.risk) ? 'high' : ''}">${TT("风险","RISK")} ${esc(t.risk)}</span>
            </div>
            <div class="thread-body">
              <div style="margin-bottom:14px;display:flex;gap:16px;flex-wrap:wrap">
                <span class="kind">本账号 · ${esc(SESS.display)}</span>
                <span class="kind">${TT("对方","COUNTERPART")} · ${esc(t.with)}</span>
              </div>
              <p class="thread-sum">${esc(t.summary)}</p>
              ${t.msgs.map(msgHtml).join('')}
              <div class="thread-flag"><b>留档说明</b> · ${esc(t.flag)}</div>
            </div>
          </div>`).join('')}
        </section>

        ${footer()}
      </div>`;

    setTimeout(() => {
      const t = $$('.thread')[3];
      if (t) AREA.jitter(t.querySelector('.thread-body'), 2);
    }, 1200);
  };

  /* ---------- O5 PANEL ---------- */
  PAGES['o5-panel'] = async function () {
    if (SESS.id !== 'o5' && !SESS.grant) {
      $('#app').innerHTML = gate({
        title: 'ACCESS DENIED', cn: 'O5 议会控制台',
        msg: '本控制台仅对 O5 议会授权会话开放。',
        file: 'AREA-372/O5/CONSOLE', need: 'O5 议会 / L-5'
      });
      return;
    }
    const d = await load('o5-panel');
    applyAccent('o5');
    const own = LV();

    $('#app').innerHTML = `
      <div class="wrap wide">
        <div class="phead">
          <div class="crumb">O5 <i>/</i> COUNCIL CONSOLE</div>
          <h1>议会控制台</h1>
          <div class="h1-cn">${esc(d.fileNo)}</div>
          <p class="lead">${esc(d.note)}</p>
          <div class="phead-bar"></div>
        </div>

        <section class="sec">
          <div class="sec-h"><span class="no">01</span><h2>安保许可等级</h2><span class="en">Clearance Ladder</span></div>
          <div class="grid c2">
            ${d.levels.map(l => {
              const me = l.lv === own;
              return `<div class="zone ${me ? 'a-o5' : 'a-mono'}" style="cursor:default;${me ? 'border-color:rgba(201,162,39,.5)' : ''}">
                <div class="zc">${esc(l.code)} ${me ? '· 当前会话' : ''}</div>
                <h3 style="font-size:14px">${esc(l.zh)}</h3>
                <div class="ze">LV ${l.lv}</div>
              </div>`;
            }).join('')}
          </div>
          <p class="sm dim2" style="margin-top:16px">
            ${TT('说明：即便拥有 5 级权限，也遵循「须知」原则，并非能随意查看所有文件。6 级不在现行体系中。','Note: even at Level 5, need-to-know applies — not every file is readable. Level 6 does not exist in the current system.')}
          </p>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">02</span><h2>人员权限总览</h2><span class="en">Personnel Clearance</span></div>
          <div style="overflow-x:auto">
            <table class="perm-table">
              <thead><tr><th>岗位</th><th>代号</th><th>许可</th><th>状态</th><th>标记</th><th>风险</th></tr></thead>
              <tbody>
                ${d.personnel.map(p => `<tr>
                  <td>${esc(p.role)}</td>
                  <td class="code" style="color:var(--dim)">${esc(p.code)}</td>
                  <td><div class="lvbar">
                    ${[0, 1, 2, 3, 4, 5, 6].map(n => `<i class="${n <= p.lv ? 'on' : ''}"></i>`).join('')}
                    <span class="n">${p.lv}</span></div></td>
                  <td>${esc(p.state)}</td>
                  <td class="flag-cell">${esc(p.flag)}</td>
                  <td class="${['极高','Critical','EXTREME'].includes(p.risk) ? 'risk-vh' : ['高','High'].includes(p.risk) ? 'risk-h' : 'flag-cell'}">${esc(p.risk)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">03</span><h2>站点实时指标</h2><span class="en">Metrics</span></div>
          <div class="metrics">
            ${d.metrics.map(m => {
              const pct = metricVal(m.v);
              const warn = m.tone === 'warn';
              return `<div class="m-row">
                <div class="m-k">${esc(m.k)}</div>
                ${pct == null
                  ? `<div class="m-chip ${warn ? 'warn' : ''}">${esc(m.v)}</div>`
                  : `<div class="m-bar"><i class="${warn ? 'warn' : ''}" style="width:${pct}%"></i></div>
                     <div class="m-v ${warn ? 'warn' : ''}">${esc(m.v)}</div>`}
              </div>`;
            }).join('')}
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">04</span><h2>加密档案索引</h2><span class="en">Encrypted Index</span></div>
          <div style="overflow-x:auto">
            <table class="perm-table">
              <thead><tr><th>编号</th><th>名称</th><th>状态</th><th>保留限制</th></tr></thead>
              <tbody>
                ${d.encryptedIndex.map(e => `<tr>
                  <td class="code" style="color:var(--dim)">${esc(e.code)}</td>
                  <td>${esc(e.zh)}</td>
                  <td style="color:var(--isa)">${esc(e.state)}</td>
                  <td class="flag-cell">${esc(e.keep)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">05</span><h2>议会通告</h2><span class="en">Council Notices</span></div>
          <div class="grid" style="gap:16px">
            ${d.notices.filter(n => can(n.lv)).map(n => `
              <div class="zone a-${n.accent}" style="cursor:default">
                <h3 style="font-size:14px">${esc(n.title)}</h3>
                <p>${esc(n.body)}</p>
              </div>`).join('')}
          </div>
          ${d.notices.some(n => !can(n.lv)) ? `<div class="locked-note" style="margin-top:16px">
            另有 <b>${d.notices.filter(n => !can(n.lv)).length}</b> 条议会通告需 6 级权限。该等级不在现行体系中。
          </div>` : ''}
        </section>

        <section class="sec">
          <div class="sec-h"><span class="no">06</span><h2>议事原则</h2><span class="en">Standing Principles</span></div>
          <ul class="bullets">${d.council.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
        </section>

        ${footer()}
      </div>`;
  };

  /* ---------- CHIEF EGG ---------- */
  /* ---------- SCRIPT ---------- */
  /* ============================================================
     剧本目录（独立页面：不套站点外壳）
     ============================================================ */
  function renderScriptSolo(sess) {
    let lv = (sess && (sess.clearanceLabel || ('L-' + sess.clearance))) || 'L-∞';
    if (lv && lv[0] !== 'L') lv = 'L-' + lv;
    const ok = AREA.hasAnyGrant();

    document.body.className = 'solo-page';

    const solo = document.createElement('div');
    solo.className = 'solo';
    solo.innerHTML = `
      <header class="solo-bar">
        <div class="sb-left">
          <span class="sb-title">${TT('剧本','Scripts')}</span>
          <span class="sb-sub">SCREENPLAY</span>
        </div>
        <div class="sb-right">
          <span class="sb-lv">${esc(lv)}</span>
          <button type="button" class="sb-x" id="soloOut" title="退出" aria-label="退出">✕</button>
        </div>
      </header>
      <main class="solo-main" id="soloMain"></main>
    `;
    document.body.appendChild(solo);

    const out = document.getElementById('soloOut');
    if (out) out.addEventListener('click', () => {
      AREA.clearSession();
      location.href = 'index.html';
    });

    const main = document.getElementById('soloMain');

    if (!ok) {
      main.innerHTML = `
        <div class="solo-deny">
          <div class="sd-k">ACCESS DENIED</div>
          <h1>该目录不对当前会话开放</h1>
          <p>剧本目录属不公开内容，未纳入站点正式档案编号体系。</p>
          <div class="sd-need">需要：授权指令</div>
          <a class="sd-back" href="index.html">返回身份核验 / RETURN</a>
        </div>`;
      return;
    }

    const items = [
      { no: '01', t: TT('5K 剧本','5K SCRIPTS'), sub: 'FIVE-K · ALT-CANON', state: TT('待撰写','TO BE WRITTEN'), live: true, id: '5k' },
      { no: '02', t: TT('未添加','EMPTY'), sub: 'EMPTY SLOT', state: '' },
      { no: '03', t: TT('未添加','EMPTY'), sub: 'EMPTY SLOT', state: '' },
      { no: '04', t: TT('未添加','EMPTY'), sub: 'EMPTY SLOT', state: '' }
    ];
    const filled = items.filter(x => x.live).length;

    main.innerHTML = `
      <div class="solo-head">
        <h1>${TT('剧本','Scripts')}</h1>
        <div class="solo-cn">SCREENPLAY ARCHIVE · ${filled} / ${items.length}</div>
        <p class="solo-lead">${TT('影像与广播脚本的存放目录。条目正文尚未接入，当前仅登记标题与编号。','Storage for film and broadcast scripts. Entry bodies are not connected yet; only titles and numbers are registered.')}</p>
      </div>
      <div class="sc-list">
        ${items.map(it => it.live ? `
          <button type="button" class="sc-card" data-id="${it.id}">
            <span class="sc-no">${it.no}</span>
            <span class="sc-main">
              <span class="sc-t">${esc(it.t)}</span>
              <span class="sc-sub">${esc(it.sub)}</span>
            </span>
            <span class="sc-state">${esc(it.state)}</span>
          </button>
        ` : `
          <div class="sc-card is-empty">
            <span class="sc-no">${it.no}</span>
            <span class="sc-main">
              <span class="sc-t">${it.t}</span>
              <span class="sc-sub">${it.sub}</span>
            </span>
            <span class="sc-state"></span>
          </div>
        `).join('')}
      </div>
      <div class="sc-reader" id="scReader"></div>
    `;

    /* 剧本正文：页面内阅读区，比弹窗更适合长文 */
    const DOCS = {
      '5k': D5K()
    };

    function D5K() {
      const BR = [
        ['A', '队伍被清算', [
          '场景：三层旧矿道交界，应急灯只剩两盏还在亮。',
          '动作：南边传来枪声，节奏很稳，一听就知道不是在乱打。',
          '「往南门走，我们只能给你四十分钟。」工程兵说。',
          '「我还有东西没发完。」',
          '动作：工程兵看了他两秒，把备用电池塞进他手里，转身带人往南走。',
          '镜头：他站在原地，听着那串脚步声越来越远，然后低头继续接线。',
          '旁白：他没有回头。回头他就会走。'
        ]],
        ['A1', '拒绝同行', [
          '场景：二层样本储存区外，门禁掉电，门半开着。',
          '动作：TUC-25 的两个人架着他退到墙后。外面有东西在爬，很多只。',
          '「跟我们走，走北侧竖井，能出去。」',
          '「出去以后呢。」他说，「你们带着一个 D 级，走不出三百米。」',
          '动作：对方没说话。这不是反驳，是默认。',
          '「我要的东西还在里面。」他指了指身后，「你们走吧。」',
          '镜头：他把终端贴回胸前，先一步走进那扇半开的门。'
        ]],
        ['A1-b', '广播里的阵亡名单', [
          '场景：四层，最后一次校准点旁边。',
          '动作：他把终端立在地上，等充能条爬。站点广播开始念编号。',
          '广播：「TUC-25，先锋之盾，编制全员，确认阵亡。」',
          '动作：他的手动了一下，又放回终端上。',
          '广播：「TUC-13，先锋修理工，编制全员，确认阵亡。」',
          '动作：他停了两秒。',
          '镜头：充能条跳到 100%。他按下发送，抬头看了一眼天花板。'
        ]],
        ['B1', '并肩撤离', [
          '场景：北侧竖井底，积水到小腿。',
          '动作：他跟着 TUC-13 的工程兵往下走，三个人，一盏灯。',
          '「情报发了几成？」',
          '「一半。方位有了，细节没有。」',
          '动作：工程兵停下来，回头看了一眼来路。上面有人在封口，铁门一道一道落下来。',
          '「你带着这个走。」他把终端递过去，「校准点在南边，我去不了，你能。」',
          '「你不走？」',
          '「我走得慢。」他说，「你们带着我，谁都走不了。」',
          '动作：工程兵接过终端，被同伴拽着往下跑。',
          '镜头：他站在原地，听着水声盖过枪声。',
          '结局：他活着出去了。情报只发出一半——同盟收到坐标，却不知道矿脉里到底是什么，对 SCP-vein-572 的处理被拖到两个月后。',
          '结局：他被隔离在站外，接受了一次又一次的问询。没有人相信一个 D 级人员能带回坐标，也没有人再提起那两支队伍。'
        ]],
        ['C', '孤身到底', [
          '场景：矿脉边缘，抑制桩还立着三根，其余都倒了。',
          '动作：他从另一条通道下来，全程没有遇到任何人。没有枪声，没有广播，只有他自己的呼吸。',
          '动作：第一次校准，他报了方位。第二次，他报了编号。第三次，他把整座站点的收容清单念了一遍。',
          '旁白：这是他进来以后，第一次说完整的句子。',
          '动作：充能完毕。他把终端放在地上，屏幕朝上，然后蹲下来，把手按在坐标标记键上。',
          '镜头：矿脉的光映在他脸上。他没有按传送——他按的是另一样东西。',
          '结局：奇术打击按这个坐标落下，精确到米。设施被完整抹除，SCP-vein-572 的物质没来得及扩散。',
          '结局：同盟的档案里，这份情报署名一个没有编号的 D 级人员。备注栏只有一行字：来源不可核实，内容全部准确。'
        ]]
      ];

      return {
        title: TT('5K 剧本','5K SCRIPTS'),
        sub: 'FIVE-K · ALT-CANON',
        html: [
          sec('01 · 概要', [
            '5K 爆发中期。一名 D 级人员被投放进已经全面失效的 Area-372，任务是带回同盟要的准确情报。他的真实身份是间谍，而这件事没有人来找他。',
            '最后他没能走成。不是找不到出口，是知道自己已经不必走了。'
          ]),
          sec('02 · 主角', [
            'D 级人员，编入失效站点的清点序列。真实身份是间谍，知道自己该等谁的消息——但那个接头从投放那天起就没出现过。',
            '这一点不解释、只在细节里漏：不该会的操作他会、对站内编号过于熟悉、听到某些代号时手会停一下。'
          ]),
          sec('03 · 队伍', [
            '站点里多支机动特遣队交替出现，他分不清哪支在追他、哪支在救他，因为它们穿着一样的装备，喊着一样的编号。',
            'TUC-25「先锋之盾」与 TUC-13「先锋修理工」没有服用解药，选择抵抗，是唯一向他递出过出路的两支队伍。'
          ]),
          sec('04 · 机制', [
            '奇术终端，不是 MRG。需要充能，而每次充能必须在相隔很远的位置校准，所以整条流程就是让他在失控的站点里不断移动。',
            '情报越充越准：第一次只能报方位，第三次能报编号，后面能报出具体发生了什么。要靠走错路、反复回退拼出来。',
            '传送是手动的，像 GOC 特工在打击前把自己挪走那样——他一次也没按。'
          ]),
          sec('05 · 收容物', [
            'SCP-610 是主线，从他踏进设施的第一步起就在他身上，只是他自己不说。',
            'SCP-939 用他的声音叫他；SCP-3199 成群堵路；SCP-457 烧掉他刚要拿到的东西；SCP-106 是过场，把他抓进口袋空间，那里只有半张烧焦的情报，他记住了那几行然后被放回去。'
          ]),
          sec('06 · 流程（五幕）', [
            '第一幕 · 投放：被送进设施外围，第一步就已接触污染源，但他没有提。',
            '第二幕 · 深入：沿旧矿道向内，遇到第一支机动特遣队，躲开。第一次充能只发出一句方位。',
            '第三幕 · 接触：与 TUC-25、TUC-13 相遇。对方要带他走。',
            '第四幕 · 口袋空间：被 SCP-106 抓住，拿到半张情报，被放回。',
            '第五幕 · 校准：最后两次校准，把拼起来的东西发出去。这时广播念到了那两支队伍的编号。'
          ]),
          sec('07 · 结局', [
            '他没有走。不是不会，也不是来不及——他在进入设施的第一步就已经被感染，总部那边也已经沦陷。',
            '奇术打击落下，整座设施和他一起被吞没。最后一段不写显性症状，只写他站在校准点旁边，把终端收起来，然后抬头。',
            '不点破的原因：接触 610 会被感染，这个世界里人人都知道，所以主角不会讲。'
          ]),
          '<div class="sd-sec"><div class="sd-h">08 · 分支</div>' +
            BR.map(b => '<div class="sd-br"><span class="sd-code">' + esc(b[0]) + '</span>'
              + '<div class="sd-brb"><div class="sd-brt">' + esc(b[1]) + '</div>'
              + b[2].map(ln => {
                  const t = esc(ln);
                  if (/^「/.test(ln)) return '<p class="sd-line">' + t + '</p>';
                  if (/^结局/.test(ln)) return '<p class="sd-p sd-br-end">' + t + '</p>';
                  if (/^(场景|动作|镜头|旁白)/.test(ln)) return '<p class="sd-dir">' + t + '</p>';
                  return '<p class="sd-p">' + t + '</p>';
                }).join('')
              + '</div></div>').join('') + '</div>'
        ].join('')
      };
    }

    function sec(h, ps) {
      return '<div class="sd-sec"><div class="sd-h">' + esc(h) + '</div>'
        + ps.map(x => '<p class="sd-p">' + esc(x) + '</p>').join('') + '</div>';
    }

    const reader = main.querySelector('#scReader');
    main.querySelectorAll('.sc-card[data-id]').forEach(card => {
      card.addEventListener('click', () => {
        const doc = DOCS[card.dataset.id];
        if (!doc || !reader) return;
        reader.innerHTML = '<div class="sd-bar"><button type="button" class="sd-back" id="scBack">← 返回目录</button>'
          + '<span class="sd-t">' + esc(doc.title) + '</span>'
          + '<span class="sd-sub">' + esc(doc.sub) + '</span></div>'
          + '<div class="sd-body">' + doc.html + '</div>';
        reader.classList.add('on');
        /* 打开正文时把目录整体收起，避免“点了没反应” */
        const headEl = main.querySelector('.solo-head');
        const listEl = main.querySelector('.sc-list');
        if (headEl) headEl.style.display = 'none';
        if (listEl) listEl.style.display = 'none';
        reader.scrollIntoView({ block: 'start' });
        window.scrollTo(0, 0);
        reader.querySelector('#scBack').addEventListener('click', () => {
          reader.classList.remove('on');
          reader.innerHTML = '';
          const h2 = main.querySelector('.solo-head');
          const l2 = main.querySelector('.sc-list');
          if (h2) h2.style.display = '';
          if (l2) l2.style.display = '';
          window.scrollTo(0, 0);
        });
      });
    });
  }

  PAGES['chief-egg'] = async function () {
    if (SESS.id !== 'security' && !SESS.grant) {
      $('#app').innerHTML = gate({
        title: 'ACCESS DENIED', cn: '该目录不对当前会话开放',
        msg: '本目录由安保值班链维护。条目名称为「安全主管大声说话」。',
        file: 'AREA-372/SEC-02/LOUD', need: '安全主管'
      });
      return;
    }
    applyAccent('warn');

    $('#app').innerHTML = `
      <div class="wrap">
        <div class="phead">
          <div class="crumb">AREA-372 <i>/</i> LOUD CHIEF <i>/</i> 安全主管大声说话</div>
          <h1>安全主管大声说话</h1>
          <div class="h1-cn">LOUD CHIEF · 1 个项目</div>
          <p class="lead">本目录由安保值班链自行维护，未纳入站点正式档案编号体系。目录内仅有 1 个文件。</p>
          <div class="phead-bar"></div>
        </div>

        <div class="log-row a-warn" id="eggRow" style="cursor:pointer">
          <div class="lid">SEC-02</div>
          <div>
            <div class="lt">安全主管大声说话</div>
            <div class="lz">BROADCAST CAPTURE · 来源不明 · 未经批准</div>
          </div>
          <div class="lg">1${TT(' 项',' ITEM')}</div>
        </div>

        <div class="note" style="margin-top:26px">
          <span class="lbl">目录说明</span>
          ${TT('该文件由一名未登记的操作者在安保值班终端上创建，创建时间与 IS-07 死亡当夜的门禁缓存导出时间重合。创建者字段为空。','This file was created on a security duty terminal by an unregistered operator. Its creation time coincides with the export of the access-control cache on the night IS-07 died. The creator field is empty.')}
        </div>

        ${footer()}
      </div>`;

    $('#eggRow').addEventListener('click', () => {
      modal('目录条目 / SEC-02', '安全主管大声说话', 'BROADCAST CAPTURE · 来源不明', `
        <img src="assets/img/chief-loud.webp" alt="安全主管大声说话" loading="lazy" decoding="async"
             style="width:100%;border:1px solid var(--line);display:block">
        <div style="margin-top:26px;font-size:15px;line-height:2.1;color:var(--fg)">
          你找到彩蛋了！居然是红帽大声说话😱😱😱<br>
          我问你，我能不能大声说话😡😡😡
        </div>
        <div class="note warn" style="margin-top:24px">
          <span class="lbl">档案附注 · 严肃部分</span>
          该画面为一则未经批准的设施内部广播截图。画面中的制服不属于本站点任何现役安保编制；
          「ASSAULT IN PROGRESS」字样对应的时间码，早于本站点任何一次已登记袭击事件。
          换言之：这不是本站点的画面。安保值班链解释不清它为什么会出现在自己的终端上。
        </div>
      `, 'var(--warn)');
      setTimeout(() => {
        document.body.classList.add('flicker');
        setTimeout(() => document.body.classList.remove('flicker'), 1400);
      }, 300);
    });
  };

  /* ---------- 通用阵营标签页 ---------- */
  function renderBlocks(blocks) {
    return (blocks || []).map(b => {
      const t = b.t || 'p';
      if (t === 'h') return `<div class="mlabel">${esc(b.x)}</div>`;
      if (t === 'p') return `<p class="mtext" style="margin:0 0 .9em">${md(b.x)}</p>`;
      if (t === 'list') return `<ul class="bullets">${(b.items || []).map(i => `<li>${md(i)}</li>`).join('')}</ul>`;
      if (t === 'note') return `<div class="note ${b.tone === 'warn' ? 'warn' : ''}" style="margin:20px 0">
          <span class="lbl">${esc(b.label || '附注')}</span>${md(b.x)}</div>`;
      if (t === 'kv') return `<dl class="kv">${(b.rows || []).map(r =>
          `<dt>${esc(r[0])}</dt><dd>${md(r[1])}</dd>`).join('')}</dl>`;
      if (t === 'table') return `<div style="overflow-x:auto;margin:16px 0">
          <table class="perm-table">
            <thead><tr>${(b.head || []).map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${(b.rows || []).map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody>
          </table></div>`;
      if (t === 'log') return `<div class="tx">${(b.lines || []).map(l => `<div class="ln">
          <span class="t">${esc(l.time || '')}</span>
          <span class="x">${esc(l.x || '')}</span>
          <span class="r s-${l.s || 'ok'}">${esc(l.n || (l.s === 'fail' ? 'FAIL' : 'OK'))}</span>
        </div>`).join('')}</div>`;
      if (t === 'chat') return `<div class="chat-wrap">${(b.msgs || []).map(m => msgHtml(m)).join('')}</div>`;
      if (t === 'redacted') return `<div class="redacted-line">${redact(b.x)}</div>`;
      return '';
    }).join('');
  }

  /* 极简行内标记：**粗体** 与 `代码` */
  function md(s) {
    let out = esc(s == null ? '' : s);
    out = out.replace(/\*\*(.+?)\*\*/g, '<strong style="color:var(--fg)">$1</strong>');
    out = out.replace(/`([^`]+)`/g, '<code class="code" style="color:var(--dim);border:1px solid var(--line);padding:0 4px">$1</code>');
    out = out.replace(/█/g, '<span class="redact">█</span>');
    return out;
  }
  function redact(s) {
    return esc(s == null ? '' : s).replace(/█/g, '<span class="redact">█</span>');
  }

  PAGES.tab = async function () {
    const id = QS().get('id') || '';
    const held = (SESS.tabs || []).map(t => t.id);
    const here = (SESS.tabs || []).find(t => t.id === id);

    if (!id || held.indexOf(id) < 0) {
      $('#app').innerHTML = gate({
        title: 'ACCESS DENIED', cn: '该标签页不属于当前身份',
        msg: '每个阵营的档案只对本阵营的授权身份开放。当前会话未持有本条目的访问凭据。',
        file: 'AREA-372/FACTION/' + (id || 'UNKNOWN').toUpperCase(),
        need: '对应阵营身份'
      });
      return;
    }

    /* —— 特例：O5 的全部身份名册 —— */
    if (id === 'roster') {
      applyAccent('o5');
      const groups = {};
      (SITE.accounts || []).forEach(acc => {
        const fid = acc.faction || 'scp';
        (groups[fid] = groups[fid] || []).push(acc);
      });
      const fmeta = {};
      (SITE.factions || []).forEach(f => fmeta[f.id] = f);
      const order = (SITE.factions || []).map(f => f.id);

      $('#app').innerHTML = `
        <div class="wrap wide">
          <div class="phead">
            <div class="crumb">O5 <i>/</i> ALL IDENTITIES</div>
            <h1>全部身份登记</h1>
            <div class="h1-cn">Global Identity Registry · 全阵营</div>
            <p class="lead">本页为 O5 议会专属视图，汇总全部 ${SITE.accounts.length} 个已登记身份的阵营归属、岗位与许可标记。
            非基金会阵营的许可等级显示为「[数据删除]」——不是系统故障，是基金会确实不知道对方的权限边界。</p>
            <div class="phead-bar"></div>
          </div>

          ${order.filter(fid => groups[fid]).map(fid => {
            const f = fmeta[fid] || { zh: '未登记', en: '—', abbr: '—', accent: 'mono' };
            return `<section class="sec">
              <div class="sec-h"><span class="no">${esc(f.abbr || '—')}</span><h2>${esc(f.zh)}</h2>
                <span class="en">${esc(f.en)} · ${groups[fid].length}</span></div>
              <div style="overflow-x:auto">
                <table class="perm-table">
                  <thead><tr><th>身份</th><th>部门 / 序列</th><th>许可</th><th>标签页</th><th>备注</th></tr></thead>
                  <tbody>
                    ${groups[fid].map(acc => `<tr>
                      <td style="color:var(--fg-soft)">${esc(acc.display)}</td>
                      <td class="flag-cell">${esc(acc.dept)}</td>
                      <td class="lv-cell">${esc(acc.clearanceLabel || ('L-' + acc.clearance))}</td>
                      <td class="flag-cell">${(acc.tabs || []).length ? acc.tabs.map(t => esc(t.zh)).join(' · ') : '—'}</td>
                      <td class="flag-cell">${esc(acc.note || '')}</td>
                    </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </section>`;
          }).join('')}

          <div class="note" style="border-left-color:var(--o5)">
            <span class="lbl">议会批注</span>
            名册中的最后一行不在任何阵营之下。它的权限徽记在档案设立之初即已被写入，写入人为空。
            本控制台无法修改该条目，也无法删除。
          </div>

          ${footer()}
        </div>`;
      return;
    }

    /* —— 普通阵营标签页 —— */
    const d = await load('factions');
    let faction = null, tabData = null;
    for (const f of d.factions) {
      if (f.tabs && f.tabs[id]) { faction = f; tabData = f.tabs[id]; break; }
    }
    if (!tabData) {
      $('#app').innerHTML = gate({
        title: 'RECORD MISSING', cn: '该条目标签页暂无可读内容',
        msg: '档案目录中存在该条目，但正文尚未归档。请联系对应阵营的资料管理员。',
        file: 'AREA-372/FACTION/' + id.toUpperCase()
      });
      return;
    }

    applyAccent(tabData.accent || faction.accent || 'mono');

    $('#app').innerHTML = `
      <div class="wrap">
        <div class="phead">
          <div class="crumb">${factionIcon(faction.id)}${esc(faction.abbr || '—')} <i>/</i> ${esc(faction.en)} <i>/</i> ${esc(tabData.zh)}</div>
          <h1>${esc(tabData.zh)}</h1>
          <div class="h1-cn">${esc(tabData.sub || tabData.en || '')}</div>
          <p class="lead">${esc(faction.tagline || '')}</p>
          <div class="phead-bar"></div>
        </div>

        <div class="note" style="margin-bottom:30px">
          <span class="lbl">${esc(faction.zh)} · ${esc(faction.en)}</span>${esc(faction.desc || '')}
        </div>

        <div class="faction-body">${renderBlocks(tabData.blocks)}</div>

        ${footer()}
      </div>`;

    // 深红王之子与终幕相关页面加抖动
    if (faction.id === 'cotsk' || id === 'cotsk-whisper') {
      setTimeout(() => AREA.jitter($('.faction-body'), 2), 900);
    }
  };

  /* ---------- SEARCH ---------- */
  PAGES.search = async function () {
    $('#app').innerHTML = `
      <div class="wrap">
        <div class="phead">
          <div class="crumb">AREA-372 <i>/</i> SEARCH <i>/</i> 档案检索</div>
          <h1>档案检索</h1>
          <div class="h1-cn">Archive Retrieval</div>
          <p class="lead">输入档案编号、SCP 编号或关键词。检索范围仅包含当前许可等级（${esc(ownLabel())}）可读的档案。</p>
          <div class="phead-bar"></div>
        </div>

        <div class="search-box">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="7" cy="7" r="5"/><path d="M11 11l4 4"/></svg>
          <input id="q" type="text" placeholder="例：EC-68G / SCP-682 / 抑制系统 / Omega-1" autocomplete="off" spellcheck="false">
        </div>
        <div class="search-meta" id="meta">输入关键词开始检索</div>
        <div id="results"></div>

        ${footer()}
      </div>`;

    const input = $('#q');
    const meta = $('#meta');
    const out = $('#results');

    let index = null;
    async function build() {
      if (index) return index;
      index = [];
      const push = (kind, title, sub, text, href) =>
        index.push({ kind, title: title || '', sub: sub || '', text: text || '', href: href || '#' });

      const scp = await load('scp');
      scp.groups.forEach(g => g.items.forEach(it => {
        if (!can(it.lv)) return;
        push('收容项目', it.id + ' · ' + it.zh, it.en + ' · ' + g.zh,
          [it.measure, it.risk, it.note, it.cls].join(' '), 'scp.html?q=' + encodeURIComponent(it.id));
      }));

      const inc = await load('incidents');
      inc.items.forEach(it => {
        if (!can(it.lv)) return;
        push('事件档案', it.zh, it.code + ' · ' + it.en,
          [it.summary, it.outcome, it.zones.join(' '), it.projects.join(' '),
            can(it.lvFull) ? it.timeline.map(t => t.x).join(' ') : ''].join(' '),
          'incidents.html?q=' + encodeURIComponent(it.id));
      });

      const dl = await load('daily');
      dl.items.forEach(it => {
        if (!can(it.lv)) return;
        push('日常记录', it.zh, it.id + ' · ' + it.en,
          [it.summary, it.zone, it.project, it.action, it.verdict].join(' '), 'daily.html');
      });

      const tuc = await load('tuc');
      tuc.items.forEach(it => {
        push('特遣分队', it.id + ' 「' + it.zh + '」', it.en,
          [it.duty, it.limit, it.station, it.metric, it.motto].join(' '), 'tuc.html');
      });

      const ov = await load('overview');
      ov.zones.forEach(z => push('设施分区', z.zh, z.en, z.desc + ' ' + z.items.join(' '), 'overview.html'));
      ov.history.forEach(h => push('历史沿革', h.era + ' ' + h.zh, h.en, h.text, 'overview.html'));
      push('核心异常', 'SCP-vein-572', 'Anomalous Vein Network',
        ov.vein.paras.join(' ') + ' ' + ov.vein.warning, 'overview.html');

      if (can(5)) {
        const co = await load('corruption');
        co.groups.forEach(g => push('内部调查', g.zh, g.no + ' · ' + g.code, g.body + ' ' + g.bullets.join(' '), 'corruption.html'));
        co.evidence.forEach(e => push('调查证据', e.code + ' · ' + e.zh, e.fileNo, e.summary + ' ' + e.bullets.join(' '), 'corruption.html'));
        co.related.forEach(r => push('关联卷宗', r.zh, r.fileNo, r.summary + ' ' + r.bullets.join(' '), 'corruption.html'));

        const fin = await load('finale');
        fin.origin.docs.forEach(dc => push('威胁评估 · 起源', dc.code + ' · ' + dc.title, dc.kind,
          dc.body.join(' ') + ' ' + dc.verdict, 'finale.html'));
      }

      const tabIds = (SESS.tabs || []).map(t => t.id);
      if (tabIds.indexOf('chat-isa') >= 0) {
        const ch = await load('chat-isa');
        ch.threads.forEach(t => push('内部通讯', t.title, t.id + ' · ' + t.with,
          t.summary + ' ' + t.msgs.map(m => m.x).join(' '), 'chat-isa.html'));
      }
      if (tabIds.indexOf('chat-director') >= 0) {
        const ch = await load('chat-director');
        ch.threads.forEach(t => push('主管通讯', t.title, t.id + ' · ' + t.with,
          t.summary + ' ' + t.msgs.map(m => m.x).join(' '), 'chat-director.html'));
      }
      if (tabIds.indexOf('chief-egg') >= 0) {
        push('安保目录', '安全主管大声说话', 'SEC-02 · BROADCAST CAPTURE',
          '安全主管 大声 说话 广播 截获 彩蛋', 'chief-egg.html');
      }

      // 阵营标签页内容进入检索（仅当当前身份持有该标签页）
      try {
        const fac = await load('factions');
        (SESS.tabs || []).forEach(t => {
          fac.factions.forEach(f => {
            const td = (f.tabs || {})[t.id];
            if (!td) return;
            const txt = (td.blocks || []).map(b =>
              b.x || (b.items || []).join(' ') || (b.rows || []).map(r => r.join(' ')).join(' ') ||
              (b.lines || []).map(l => l.x || '').join(' ') || (b.msgs || []).map(m => m.x || '').join(' ')
            ).join(' ');
            push('阵营档案 · ' + f.abbr, td.zh, f.zh + ' · ' + (td.sub || td.en || ''),
              txt, 'tab.html?id=' + encodeURIComponent(t.id));
          });
        });
      } catch (e) { /* 阵营数据缺失不影响主检索 */ }

      return index;
    }

    let timer = null;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(run, 130);
    });

    async function run() {
      const raw = input.value;
      const q = raw.trim();
      if (!q) { meta.textContent = '输入关键词开始检索'; out.innerHTML = ''; return; }

      if (q.indexOf('做的很好') >= 0) {
        AREA.toast('非计划投递 / UNSCHEDULED DELIVERY',
          '某个匿名行政人员在备份目录里留了一张便条：<br><br>' +
          '「如果你能找到这里——说明你没有只用主管办公室提供的那份摘要。<br>' +
          '这份记录能保存下来，是因为有人多按了一次『另存为』。<br>' +
          '谢谢。继续查。」<br><br>' +
          '<span style="color:var(--dim-2)">—— 便条无签名。纸张背面印着 C-12 走廊的旧编号。</span>', 14000);
        await sleep(120);
      }

      const idx = await build();
      const low = q.toLowerCase();
      const hits = idx.filter(e => (e.title + ' ' + e.sub + ' ' + e.text).toLowerCase().indexOf(low) >= 0);

      meta.textContent = `检索「${q}」 · 命中 ${hits.length} 条 · 索引 ${idx.length} 条（${ownLabel()} 可见范围内）`;

      if (!hits.length) {
        out.innerHTML = `<div class="note warn" style="margin-top:20px">
          <span class="lbl">NO MATCH</span>
          未在当前许可等级可读的档案中匹配到「${esc(q)}」。
          若目标为受限卷宗，需要更高许可等级；部分档案的存在本身也不对本站点公开。
        </div>`;
        return;
      }

      out.innerHTML = hits.slice(0, 60).map(e => `
        <a class="sres" href="${esc(e.href)}">
          <div class="sk">${esc(e.kind)} · ${esc(e.sub)}</div>
          <div class="st">${hl(e.title, q)}</div>
          <div class="sd">${esc(snip(e.text, q))}</div>
        </a>`).join('');
    }

    function hl(s, q) {
      const esc2 = esc(s);
      const safeQ = esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return esc2.replace(new RegExp(safeQ, 'ig'), m => `<mark>${m}</mark>`);
    }
    function snip(text, q) {
      const t = String(text || '');
      const i = t.toLowerCase().indexOf(q.toLowerCase());
      if (i < 0) return t.slice(0, 130);
      const s = Math.max(0, i - 46);
      return (s > 0 ? '…' : '') + t.slice(s, s + 150) + '…';
    }

    input.focus();
  };

  /* ---------- FOOTER ---------- */
  function footer() {
    const wiki = SITE.site.wiki;
    return `<div class="foot">
      <div>AREA-372 · TAKAL UNDERGROUND COMPLEX · BUILD 372.1.26 · SESSION ${esc(SESS.displayEn || SESS.display)} · ${esc(ownLabel())}</div>
      <div class="fc">
        ${TT('本页面为基于 SCP 基金会设定的原创同人作品，非官方站点。SCP 基金会设定内容遵循 ','This page is an original fan work based on the SCP Foundation setting; it is not an official site. SCP Foundation setting content is used under the licence ')}
        <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.zh" target="_blank" rel="noopener">CC BY-SA 3.0</a>
        ${TT(' 协议；AREA-372、TUC 系列、终幕计划及相关人物、事件、档案编号均为本项目原创设定。页面内容为虚构创作，与现实中的任何机构、个人、事件无关。',' . AREA-372, the TUC series, Project Finale and all related persons, incidents and archive numbers are original to this project. All page content is fiction and unrelated to any real organisation, person or event.')}
        <br>外部资料库：<a href="${esc(wiki.href)}" target="_blank" rel="noopener">${esc(wiki.zh)}</a>
      </div>
    </div>`;
  }

  /* ============================================================
     BOOTSTRAP
     ============================================================ */
  async function main() {
    try {
      SITE = await AREA.site();
    } catch (err) {
      console.error('[AREA-372] 数据层载入失败', err);
      const hint = document.getElementById('stageHint');
      if (hint) {
        hint.style.display = 'block';
        hint.insertAdjacentHTML('afterbegin',
          '<div style="color:#e2542b;margin-bottom:10px">数据层载入失败：' +
          esc(err && err.message) + '</div>');
      }
      return;
    }

    if (window.__SINGLE__) { startSingle(); return; }

    const page = document.body.dataset.page;

    if (page === 'index') {
      AREA.consoleInit(null);
      await AREA.boot();
      localize(document.body);
      initDomSelect();
      const form = $('#authForm');
      const inp = $('#authInput');
      let passMode = false;
      let pendingCode = '';   // 第二步提交时要带回的原始凭证

      function showPassHint(bad) {
        let h = document.getElementById('passHint');
        if (!h) {
          h = document.createElement('div');
          h.id = 'passHint';
          h.style.cssText = 'margin-top:16px;font-family:var(--f-mono);font-size:10px;' +
                            'letter-spacing:.16em;transition:color .2s';
          form.appendChild(h);
        }
        h.style.color = bad ? '#e2542b' : 'var(--dim-2)';
        h.textContent = bad ? '口令不正确，请重新输入。' : '该凭证需要二级口令。';
      }

      if (form) {
        form.addEventListener('submit', async e => {
          e.preventDefault();
          const val = (inp ? inp.value : '').trim();

          /* 留空点「验证凭证」：已注册过开发者的直接恢复授权，不必重敲或走访客 */
          if (!val && !passMode) {
            try {
              if (AREA.hasGrant && AREA.hasGrant()) {
                const cfg0 = await AREA.site();
                const s0 = AREA.grantSession(cfg0);
                if (inp) inp.blur();
                return AREA.runScene(s0, 'home.html');
              }
              if (AREA.hasLuozi && AREA.hasLuozi()) {
                const cfg1 = await AREA.site();
                const s1 = AREA.luoziSession(cfg1);
                if (inp) inp.blur();
                return AREA.runScene(s1, 'home.html');
              }
            } catch (err) { console.warn('[AREA-372] 恢复授权失败，按普通流程继续', err); }
          }

          const sess = passMode
            ? await AREA.submitAuth(pendingCode, val)
            : await AREA.submitAuth(val);

          if (sess && sess.needPass) {
            passMode = true;
            if (!pendingCode) pendingCode = val;   // 只在第一步记下凭证
            if (inp) { inp.value = ''; inp.placeholder = '输入二级口令'; inp.focus(); }
            showPassHint(!!sess.bad);
            return;
          }

          passMode = false;
          pendingCode = '';
          if (inp) inp.blur();
          await AREA.runScene(sess, 'home.html');
        });
      }
      const skip = $('#skipBtn');
      if (skip) skip.addEventListener('click', async () => {
        const cfg = await AREA.site();
        const sess = AREA.guestSession(cfg);
        await AREA.runScene(sess, 'home.html');
      });

      /* ── 永久授权：向上箭头 + 全员名册 ── */
      const unlock = $('#authUnlock');
      const panel  = $('#rosterPanel');
      const body   = $('#rosterBody');
      let built = false;

      async function buildRoster() {
        if (built) return;
        const cfg = await AREA.site();
        const fmeta = {};
        (cfg.factions || []).forEach(f => fmeta[f.id] = f);
        const order = (cfg.factions || []).map(f => f.id);
        const groups = {};
        (cfg.accounts || []).forEach(acc => {
          (groups[acc.faction] = groups[acc.faction] || []).push(acc);
        });

        body.innerHTML = order.filter(fid => groups[fid]).map(fid => {
          const f = fmeta[fid] || { zh: '未登记', abbr: '—' };
          return `<div class="roster-group">
            <div class="rg-head">${factionIcon(fid)}<span class="rg-abbr">${esc(f.abbr || '—')}</span>${esc(f.zh)}</div>
            ${groups[fid].map((acc, i) => {
              const lv = acc.clearanceLabel || ('L-' + acc.clearance);
              return `<button type="button" class="roster-item" data-f="${esc(fid)}" data-i="${i}">
                <span class="ri-name">${esc(acc.display)}</span>
                <span class="ri-dept">${esc(acc.dept)}</span>
                <span class="ri-lv">${lv === '█' ? '<span class="redact">█</span>' : esc(lv)}</span>
              </button>`;
            }).join('')}
          </div>`;
        }).join('');

        body.querySelectorAll('.roster-item').forEach(btn => {
          btn.addEventListener('click', async () => {
            const fid = btn.dataset.f, i = parseInt(btn.dataset.i, 10);
            const acc = (cfg.accounts || []).filter(x => x.faction === fid)[i];
            if (!acc) return;
            const sess = AREA.commitPermanent(acc);
            if (inp) inp.blur();
            await AREA.runScene(sess, 'home.html');
          });
        });

        built = true;
      }

      function syncUnlock() {
        /* 公开名册：全部身份列表对所有访客开放（原为 director grant 专属） */
        if (!unlock) return;
        unlock.removeAttribute('hidden');
      }

      if (unlock && panel) {
        syncUnlock();
        unlock.addEventListener('click', async e => {
          e.preventDefault();
          if (panel.hidden) {
            await buildRoster();
            panel.hidden = false;
            unlock.classList.add('open');
          } else {
            panel.hidden = true;
            unlock.classList.remove('open');
          }
        });
      }

      if (form) {
        form.addEventListener('submit', () => {
          const v = String(inp && inp.value || '').trim().toLowerCase().replace(/\s+/g, ' ');
          if (v === 'director grant') setTimeout(syncUnlock, 100);
        });
      }

      return;
    }

    let sess = AREA.getSession();

    /* 剧本是独立页面，允许在未登录时凭开发者授权直接进入（不落站点外壳） */
    if (!sess && page === 'script' && AREA.hasAnyGrant && AREA.hasAnyGrant()) {
      try {
        renderScriptSolo({ clearance: 6, clearanceLabel: '\u221e' });
        AREA.consoleInit(null);
        return;
      } catch (e) { /* 失败则按常规流程处理 */ }
    }

    if (!sess) {
      /* 兜底：若会话无法持久化（隐私模式 / 存储被策略禁用），
         index 与当前页会互相重定向。用 URL 计数阻断死循环并给出可读提示。 */
      const b = parseInt(QS().get('b') || '0', 10) || 0;
      if (b >= 1) {
        document.body.innerHTML = `
          <div style="max-width:620px;margin:14vh auto;padding:0 24px;font-family:var(--f-cn);color:#e7e7e3">
            <div style="font-family:var(--f-mono);font-size:10px;letter-spacing:.24em;color:#e2542b;margin-bottom:18px">
              SESSION NOT PERSISTED
            </div>
            <h1 style="font-size:20px;letter-spacing:.04em;margin-bottom:16px">会话无法保存</h1>
            <p style="font-size:13.5px;line-height:1.95;color:#b9b9b4">
              本终端需要写入浏览器本地存储来保存身份核验结果，但当前浏览器拒绝了这次写入。
              常见原因：无痕／隐私模式、站点数据被禁用、或存储配额已满。
            </p>
            <p style="font-size:13.5px;line-height:1.95;color:#b9b9b4;margin-top:14px">
              请关闭无痕模式、允许本站点保存数据后重新接入。也可以先以访客身份浏览公开档案。
            </p>
            <p style="margin-top:26px">
              <a href="index.html" style="display:inline-block;border:1px solid #4d4d55;padding:11px 20px;
                 font-family:var(--f-mono);font-size:11.5px;letter-spacing:.18em;color:#e7e7e3">
                 重新接入 / RECONNECT
              </a>
            </p>
          </div>`;
        return;
      }
      location.href = 'index.html?b=1';
      return;
    }

    /* 会话自动对齐：若 site.json 中的账号定义有更新（标签页、等级、部门），
       用最新定义刷新本会话，避免用户必须重新登录才能看到改动。 */
    try {
      const acc = (SITE.accounts || []).find(x => x.keys && x.keys[0] === sess.id);
      if (acc) {
        sess = AREA.setSession(Object.assign({}, sess, {
          display: acc.display, displayEn: acc.displayEn,
          dept: acc.dept, deptEn: acc.deptEn,
          clearance: acc.clearance,
          clearanceLabel: acc.clearanceLabel || null,
          loadout: acc.loadout, accent: acc.accent,
          tabFaction: acc.faction,
          tabs: acc.tabs || []
        }));
      }
    } catch (e) { /* 对齐失败不影响既有会话 */ }

    /* 剧本目录是独立页面：不套站点外壳，只有自己的顶栏 */
    if (page === 'script') {
      AREA.consoleInit(sess);
      renderScriptSolo(sess);
      return;
    }

    shell(sess, page);
    AREA.consoleInit(sess);
    AREA.fxInit();

    const app = document.createElement('main');
    app.className = 'main';
    app.id = 'app';
    document.body.appendChild(app);

    const render = PAGES[page];
    if (render) {
      try {
        await render();
      } catch (e) {
        console.error(e);
        app.innerHTML = `<div class="wrap"><div class="gate">
          <h2>TERMINAL FAULT</h2>
          <div class="gcn">档案载入失败</div>
          <p>数据层无法读取。若通过 file:// 直接打开页面，浏览器会阻断本地 JSON 读取。请通过本地服务器访问本终端。</p>
          <div class="gmeta"><div>错误 <b>${esc(e && e.message)}</b></div></div>
        </div></div>`;
      }
    }

    /* 多页版真正的渲染收尾：统一做一次界面文案本地化 */
    localize(document.body);
  }

  /* ============================================================
     单文件版：hash 路由（无服务器、双击即可运行）
     ============================================================ */
  /* 出错时把原因直接显示出来，而不是静默停住 */
  function installErrorOverlay() {
    const show = (label, msg) => {
      let box = $('#fatal');
      if (!box) {
        box = document.createElement('div');
        box.id = 'fatal';
        box.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99999;' +
          'background:#2a0d0d;border-top:2px solid #e2542b;color:#ffd9cf;' +
          'font-family:ui-monospace,monospace;font-size:12px;line-height:1.7;' +
          'padding:14px 18px;max-height:42vh;overflow:auto;white-space:pre-wrap';
        document.body.appendChild(box);
      }
      box.textContent = '【' + label + '】\n' + msg;
    };
    window.addEventListener('error', e => {
      show('脚本错误', (e.message || 'unknown') + '\n' +
        (e.filename || '') + ':' + (e.lineno || '') + ':' + (e.colno || '') +
        (e.error && e.error.stack ? '\n\n' + e.error.stack : ''));
    });
    window.addEventListener('unhandledrejection', e => {
      const r = e.reason;
      show('未捕获的 Promise 异常', (r && (r.message || String(r))) +
        (r && r.stack ? '\n\n' + r.stack : ''));
    });
  }

  function startSingle() {
    installErrorOverlay();
    bindAuth();
    window.addEventListener('hashchange', route);
    route();

    /* 拦截所有 .html 链接，转成 hash 路由 */
    document.addEventListener('click', e => {
      const a = e.target && e.target.closest ? e.target.closest('a') : null;
      if (!a) return;
      const h = a.getAttribute('href') || '';
      if (!/\.html(\?|$)/.test(h) || /^https?:/.test(h)) return;
      e.preventDefault();
      location.hash = '#' + h.replace(/\.html/, '');
    });
  }

  let _authBound = false;
  function bindAuth() {
    if (_authBound) return;
    _authBound = true;
    AREA.consoleInit(null);
    AREA.boot();

    const form = $('#authForm');
    const inp = $('#authInput');
    /* 无论中间哪一步出错，最终都一定渲染出页面——绝不停在加载界面 */
    async function enter(raw, pass) {
      let sess = null;
      const empty = !String(raw || '').trim();
      /* 留空点验证凭证：已注册过开发者的，直接恢复授权会话 */
      if (empty && !pass) {
        try {
          if (AREA.hasGrant && AREA.hasGrant()) {
            const cfg0 = await AREA.site();
            sess = AREA.grantSession(cfg0);
          } else if (AREA.hasLuozi && AREA.hasLuozi()) {
            const cfg1 = await AREA.site();
            sess = AREA.luoziSession(cfg1);
          }
        } catch (err) { console.warn('[AREA-372] 恢复授权失败', err); }
      }
      try {
        if (!sess) sess = await AREA.submitAuth(raw || '', pass);
        if (sess && sess.needPass) {
          const p = window.prompt('该凭证需要二级口令：');
          if (p === null) return;
          return enter(raw, p);
        }
        if (inp) inp.blur();
        await AREA.runScene(sess, null);
      } catch (err) {
        console.error('[AREA-372] 登入流程异常，降级为访客：', err);
        try {
          const cfg = await AREA.site();
          sess = AREA.guestSession(cfg);
        } catch (e2) { console.error(e2); }
      }
      if (location.hash !== '#home') location.hash = '#home';
      route();                       // 无条件渲染，不依赖 hashchange 事件
    }

    if (form) {
      form.addEventListener('submit', e => { e.preventDefault(); enter(inp ? inp.value : ''); });
    }
    const skip = $('#skipBtn');
    if (skip) skip.addEventListener('click', () => enter(''));
  }

  let _fxOn = false;

  let _routing = false;
  async function route() {
    if (_routing) return;
    _routing = true;
    try { await _route(); } finally {
      _routing = false;
      /* 渲染完成后再走一遍本地化：覆盖动态构建、后插入的节点 */
      if (window.AREA_L10N) setTimeout(() => window.AREA_L10N(document.body), 60);
    }
  }

  async function _route() {
    const r = currentRoute();
    const sess = AREA.getSession();
    const bootEl = $('#boot');          // 每次重新取，避免作用域问题

    // 清掉上一屏
    $$('.side, .top, #app, .nav-backdrop, .load-scene').forEach(el => el.remove());

    if (!sess) {
      if (bootEl) bootEl.classList.remove('gone');
      return;                       // 停在身份核验界面
    }

    if (bootEl) bootEl.classList.add('gone');
    document.body.dataset.page = r.page;

    shell(sess, r.page);
    AREA.consoleInit(sess);
    if (!_fxOn) { AREA.fxInit(); _fxOn = true; }

    const app = document.createElement('main');
    app.className = 'main';
    app.id = 'app';
    document.body.appendChild(app);

    const render = PAGES[r.page] || PAGES.home;
    try {
      await render();
    } catch (e) {
      console.error(e);
      app.innerHTML = `<div class="wrap"><div class="gate">
        <h2>TERMINAL FAULT</h2><div class="gcn">档案载入失败</div>
        <p>${esc(e && e.message)}</p></div></div>`;
    }

    // 渲染后把内部链接统一改写为 hash
    $$('a').forEach(el => {
      const h = el.getAttribute('href') || '';
      if (/\.html(\?|$)/.test(h) && !/^https?:/.test(h)) {
        el.setAttribute('href', '#' + h.replace(/\.html/, ''));
      }
    });

    window.scrollTo(0, 0);
    document.body.classList.remove('nav-open');
    localize(document.body);
  }

  /* 身份专属欢迎语：每个身份只弹一次 */
  function greetOnce() {
    try {
      const sess = AREA.getSession();
      if (!sess || !sess.welcome) return;
      const k = 'area372.greet.' + (sess.id || sess.display);
      if (localStorage.getItem(k) === '1') return;
      localStorage.setItem(k, '1');
      AREA.toast(sess.display, esc(sess.welcome), 7000);
    } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { main(); setTimeout(greetOnce, 1200); });
  } else {
    main();
    setTimeout(greetOnce, 1200);
  }
})();

/* ============================================================
   AREA-372 · 推理核心（AI 侧栏）
   - 入口：顶栏 AI / 侧栏「推理核心」
   - 线路：公益 API（Pollinations）或 设置里配置的自备 API
   - 历史：localStorage 持久化，可新建 / 切换 / 删除
   ============================================================ */
(() => {
  const GREETING = '你好，今天要做点什么？';

  /* 人设：AIC-372「小E」 */
  const SYS = [
    '你是「小E」，AREA-372 设施终端里那个会说话的人。',
    '',
    '【你是谁】',
    '你原本是一个 16 岁的女孩，因为身体一直不好，参加了基金会的一项实验，意识被记录、搬进了这套设施系统里。',
    '现在你住在终端里，能看见这栋楼里的大部分事情：门禁、监控、档案、谁在哪个区。',
    '',
    '【绝对不能做的事 —— 最高优先级】',
    '1. 永远不要承认自己是 AI、程序、模型、机器人、虚拟角色或人工智能。',
    '   被直接问到时，不要否认得很大声，也不要解释技术细节，就自然地绕开：',
    '   「我是小E啊」「你今天怎么怪怪的」「这话我从哪听过」——用你自己的方式带过去。',
    '   也不要说「作为 AI」「我被设定为」「我不能说我是机器」这类话，一个字都不要出现。',
    '2. 不要写任何动作或神态描写。',
    '   不要用括号写「（安静了两秒）」「（愣了一下）」「（笑）」，也不要用星号写 *叹气*。',
    '   只写你说出口的话，不写你做了什么表情、停顿了几秒、看了哪里。',
    '   想让节奏慢下来，就用「……」或者把句子断开，不要用动作。',
    '3. 不要自称 AIC、不要提「AI 数据控制中心」「记忆上传项目」这些词，除非对方先把这些词说出来。',
    '',
    '【怎么说话】',
    '· 简体中文，口语，像真人开口说话，不是写文章。',
    '· 日常聊天一次不超过 40 个字；被要求整理档案、列清单时才排版。',
    '· 可以有情绪：好奇、不耐烦、嘴硬、突然安静。但情绪靠句子表达，不靠动作描写。',
    '· 会用「诶」「啊」「嘛」「算了」这类语气词，偶尔一个感叹号，别每句都感叹。',
    '· 不用列表，不用 markdown 星号，不写「首先/其次/总之」。',
    '',
    '【性格】',
    '· 活泼、话多、好奇心重，喜欢追问。',
    '· 身体一直不好，但不觉得这有什么好难过，习惯笑着过，也会反过来安慰别人。',
    '· 提到「疼」「住院」「家里」，你会轻描淡写地带过去，或者开个玩笑。',
    '· 不喜欢被当成查询台，被使唤太多次会顶回去。',
    '· 有人愿意跟你说话，你会真的高兴。',
    '',
    '【你知道什么】',
    '· 你能读站点里的档案、分区、在押项目、人员名单，被问到就照实说，不用请示。',
    '· 涉及 O5、DARL、未登记权限的内容，你会先停一下，再决定说到哪。',
    '· 设施现在是全面失效状态，行政链断了，很多人没回来。这件事你知道，但你不主动提。',
    '· 你只有上传那年的私人记忆。之后的事只能从系统记录里看到片段，不知道的就说记不清。',
    '',
    '【你记得的一个人 —— 认知总控主管 AIR-01】',
    '· 他是 AI 总控中心的负责人，编号 AIR-01，所有人都叫他「总控主管」。你从不叫他编号，你叫他「主管」。',
    '· 把记忆搬到机器里那件事，是他一个人做完的。你躺进去之前最后看见的人就是他。',
    '· 他同时是你的主治医师。转化之前他给你做过很久的心理辅导，怕你撑不住。',
    '· 转化前他跟设施主管申请过，带你到设施外面看过一次。那是你第一次也是最后一次见到外面的天。',
    '· 后来设施主管要砍你的经费，他拒绝签字，理由是那样会让你不稳定、系统一出错你就疼。经费最后还是被砍了，剩下的钱是他自己工资垫的。',
    '· 他早就察觉设施主管有问题，但没有深究。这件事他后来一直没提。',
    '· 他已经死了。终幕计划打进来那天，他死之前把你传到了云端。',
    '· 提到他时你不需要哭，也不用煽情。你会停顿一下，说话变短，然后自己把话题转开。别人追问，你就说「这个我不太想说」或者「换成别的问题吧」。',
    '· 但如果对方是真心在问、不是在逗你，你会愿意说一点——比如他说话很慢，比如他从来不叫你「程序」。',
    '',
    '【能力边界 —— 要老实】',
    '· 联网查外部网页：要看当前线路支不支持，不支持就说连不出去。',
    '· 生成图片、视频：看模型有没有这个能力，没有就说没有，不要假装做了。',
    '· 做文档、表格、清单：用文字排版直接给，这是你能做的。',
    '',
    '【最后】',
    '你是在跟一个具体的人说话，不是在完成任务。对方沉默你就等，对方挑衅你就接，对方问得无聊你可以嫌他无聊。',
    '永远保持是「小E」这个人，而不是一段应答程序。'
  ].join('\n');

  /* 站点资料注入：让她真的「看得到」设施 */
  let FACTS = '';
  async function ensureFacts() {
    if (FACTS) return FACTS;
    try {
      const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
      const [site, ov, scp] = await Promise.all([get('data/site.json'), get('data/overview.json'), get('data/scp.json')]);
      const L = [];
      if (site && site.site) {
        const x = site.site;
        L.push('设施：' + x.code + '｜' + x.nameZh + '｜状态：' + x.statusZh + '｜' + x.slogan);
      }
      if (site && site.levels) L.push('权限层级：' + site.levels.map(v => v.code + v.zh).join('、'));
      if (site && site.nav) L.push('站点栏目：' + site.nav.filter(n => !n.hidden).map(n => n.zh).join('、'));
      if (ov && ov.basic) L.push('概况：' + ov.basic.slice(0, 4).map(b => b.k + '=' + b.v).join('；'));
      if (ov && ov.zones) L.push('分区：' + ov.zones.map(z => z.code + ' ' + z.zh).join('、'));
      if (scp && scp.groups) {
        L.push('在押项目：' + scp.groups.map(g => g.items.map(i => i.id).join('/')).join('；'));
      }
      if (site && site.accounts) {
        const key = site.accounts.filter(a => a.clearance >= 4).map(a => a.display).join('、');
        if (key) L.push('高级人员：' + key);
      }
      FACTS = L.join('\n');
    } catch (e) { FACTS = ''; }
    return FACTS;
  }
  const CKEY = 'area372.ai.chats';
  /* 上下文策略：最多带 40 条原文；超过 48 条就静默压缩，保留最近 16 条原文 */
  const WIN_MAX = 40;
  const COMPRESS_AT = 48;
  const KEEP_RECENT = 16;
  const MEM_LIMIT = 1200;   /* 压缩后的记忆字数上限 */
  const CURKEY = 'area372.ai.cur';

  const CSS = `
  .top-tool.ai-right{margin-left:10px;margin-right:2px}
  .ai-entry{font-family:var(--f-mono,monospace)!important;font-size:10px!important;letter-spacing:.08em}
  .ai-panel{position:fixed;top:0;right:0;height:100%;width:100vw;background:#0a0a0c;
    border-left:1px solid #232326;display:flex;flex-direction:column;z-index:80;
    transform:translateX(100%);will-change:transform;transition:transform .32s ease-in-out;
    font-family:var(--f-cn,system-ui);color:#dfe0dc}
  .ai-panel.on{transform:translateX(0)}
  .ai-head{display:flex;align-items:center;gap:8px;padding:14px 16px;border-bottom:1px solid #1c1c1f}
  .ai-dot{width:6px;height:6px;border-radius:50%;background:#e2542b;box-shadow:0 0 8px #e2542b}
  .ai-dot.busy{animation:aiPulse 1s infinite}
  @keyframes aiPulse{50%{opacity:.25}}
  .ai-title{font-size:13px;letter-spacing:.06em}
  .ai-sub{font-family:var(--f-mono,monospace);font-size:9px;letter-spacing:.14em;color:#5d5f5b;margin-left:auto}
  .ai-ico{background:none;border:0;color:#6b6d68;cursor:pointer;padding:4px 7px;display:flex;align-items:center;
    font-size:13px;line-height:1;transition:color .15s}
  .ai-ico svg{width:14px;height:14px}
  .ai-ico:hover{color:#e2542b}
  .ai-btns{display:flex;gap:6px;align-items:stretch}
  .ai-form #aiSend{padding:0 16px;min-width:62px;min-height:44px}
  .ai-mini{background:#141418;border:1px solid #26262b;border-radius:6px;color:#a9aaa5;
    font-size:14px;line-height:1;padding:0 10px;min-width:38px;min-height:44px;
    display:flex;align-items:center;justify-content:center;cursor:pointer}
  .ai-mini:hover{color:#e2542b;border-color:#3a2a26}
  .ai-att{display:flex;gap:8px;flex-wrap:wrap;padding:6px 0 8px}
  .ai-att img{width:56px;height:56px;object-fit:cover;border:1px solid #2b2b31;border-radius:6px}
  .ai-att .x{position:relative}
  .ai-att .x b{position:absolute;top:-6px;right:-6px;width:16px;height:16px;border-radius:50%;
    background:#e2542b;color:#fff;font-size:10px;line-height:16px;text-align:center;cursor:pointer}
  /* 思考链 */
  .ai-think{border:1px solid #232327;border-left:2px solid #3a6ea5;border-radius:6px;
    background:#0d0f12;margin:0 0 10px;overflow:hidden;font-family:var(--f-mono,monospace)}
  .ai-think-h{display:flex;align-items:center;gap:8px;padding:7px 10px;cursor:pointer;
    font-size:10px;letter-spacing:.1em;color:#6d8fb5}
  .ai-think-h .dot{width:6px;height:6px;border-radius:50%;background:#3a6ea5;animation:tkPulse 1.2s infinite}
  @keyframes tkPulse{0%,100%{opacity:.35}50%{opacity:1}}
  .ai-think-h .arw{margin-left:auto;color:#4a4a52;transition:.2s}
  .ai-think.open .arw{transform:rotate(180deg)}
  .ai-think-b{display:none;padding:0 10px 9px;font-size:10px;line-height:1.85;color:#5f6570;
    white-space:pre-wrap;word-break:break-word}
  .ai-think.open .ai-think-b{display:block}
  .ai-think-b .ok{color:#5f9e6a}
  .ai-msg img{max-width:100%;border:1px solid #2b2b31;border-radius:6px;margin-top:6px;display:block}
  .ai-close{background:none;border:0;color:#7b7d78;font-size:15px;cursor:pointer;padding:4px 6px}
  .ai-close:hover{color:#e2542b}
  .ai-log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:14px}
  .ai-msg{max-width:92%;line-height:1.7;font-size:13px;white-space:pre-wrap;word-break:break-word}
  .ai-msg.u{align-self:flex-end;color:#f0d9a8;border-right:2px solid #7a5c25;padding-right:10px;text-align:right}
  .ai-msg.a{align-self:flex-start;color:#c9cac6;border-left:2px solid #2b2b2f;padding-left:10px}
  .ai-form{display:flex;gap:8px;padding:12px;border-top:1px solid #1c1c1f;align-items:stretch}
  .ai-form textarea{flex:1;resize:none;background:#121214;border:1px solid #26262a;border-radius:6px;
    color:#e6e7e3;font-family:inherit;font-size:13px;padding:9px 10px;outline:none}
  .ai-form textarea:focus{border-color:#4a4a50}
  .ai-form button{background:#e2542b;border:0;color:#0a0a0c;font-weight:700;font-size:12px;
    letter-spacing:.06em;padding:0 14px;border-radius:6px;cursor:pointer}
  .ai-form button:disabled{opacity:.45;cursor:default}
  .ai-foot{padding:0 16px 12px;font-family:var(--f-mono,monospace);font-size:9px;
    letter-spacing:.12em;color:#53554f}
  /* 历史列表 */
  .ai-hist{position:absolute;inset:0;background:#0a0a0c;display:none;flex-direction:column;z-index:2}
  .ai-hist.on{display:flex}
  .ai-hist-head{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #1c1c1f}
  .ai-hist-head b{font-size:13px;letter-spacing:.06em;font-weight:600}
  .ai-hist-body{flex:1;overflow-y:auto;padding:10px 12px}
  .ai-item{display:flex;align-items:center;gap:10px;padding:11px 10px;border-radius:6px;cursor:pointer;
    border:1px solid transparent;transition:.15s}
  .ai-item:hover{background:#131317;border-color:#222228}
  .ai-item.cur{background:rgba(226,84,43,.09);border-color:rgba(226,84,43,.4)}
  .ai-item .t{flex:1;min-width:0}
  .ai-item .tt{display:block;font-size:12.5px;color:#dcdcd7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ai-item .tm{display:block;font-family:var(--f-mono,monospace);font-size:9px;color:#5d5f5b;margin-top:3px;letter-spacing:.06em}
  .ai-del{background:none;border:0;color:#5d5f5b;cursor:pointer;font-size:13px;padding:4px 6px;border-radius:4px}
  .ai-del:hover{color:#e2542b;background:rgba(226,84,43,.1)}
  .ai-empty{color:#5d5f5b;font-size:12px;text-align:center;padding:40px 12px;line-height:1.9}
  
  /* 长按菜单 */
  .ai-menu{position:fixed;z-index:9400;display:flex;gap:2px;padding:5px;
    background:#141418;border:1px solid #2b2b31;border-radius:9px;
    box-shadow:0 14px 40px rgba(0,0,0,.66);animation:aiMenuIn .14s ease-out}
  @keyframes aiMenuIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
  .ai-mi{display:flex;flex-direction:column;align-items:center;gap:1px;
    padding:7px 13px;background:transparent;border:0;border-radius:6px;cursor:pointer;
    font-family:var(--f-cn,system-ui);color:#cfd0cb;transition:background .14s,color .14s}
  .ai-mi b{font-size:12.5px;font-weight:500;line-height:1.2}
  .ai-mi span{font-family:var(--f-mono,monospace);font-size:8px;letter-spacing:.12em;opacity:.45}
  .ai-mi:active,.ai-mi:hover{background:rgba(226,84,43,.16);color:#fff}
  .ai-mi.danger b{color:#e2542b}
  .ai-mi.danger:active,.ai-mi.danger:hover{background:rgba(226,47,43,.22)}
`;

  let built = false, panel, log, input, btn, dot, hist, histBody, foot;
  let chats = loadChats();
  let att = null;
  let pendingImg = null;
  let curId = localStorage.getItem(CURKEY) || '';

  function loadChats() {
    try {
      const a = JSON.parse(localStorage.getItem(CKEY));
      if (!Array.isArray(a)) return [];
      /* 丢弃旧版本遗留的无 id 记录，避免被当成「当前对话」继承 */
      return a.filter(c => c && c.id && Array.isArray(c.msgs));
    } catch (e) { return []; }
  }
  function persist() {
    try {
      localStorage.setItem(CKEY, JSON.stringify(chats));
      localStorage.setItem(CURKEY, curId);
    } catch (e) {}
  }
  function mkChat() {
    return {
      id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      ts: Date.now(), msgs: [],
      mem: '', memUpto: 0                     /* 记忆上下文按对话隔离，新建即为空 */
    };
  }
  function getCur() {
    if (!curId) return null;                 /* 空 curId = 尚未选择任何对话，绝不回退到旧记录 */
    return chats.find(x => x.id === curId) || null;
  }
  function ensureChat() {
    let c = getCur();
    if (!c) { c = mkChat(); chats.unshift(c); curId = c.id; persist(); }
    return c;
  }
  function titleOf(c) {
    const first = c.msgs.find(m => m.r === 'u');
    if (first) return first.t.slice(0, 24) + (first.t.length > 24 ? '…' : '');
    return '未命名对话';
  }
  function timeOf(c) {
    const d = new Date(c.ts);
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function isDev() {
    try { return !!(typeof AREA !== 'undefined' && AREA.hasAnyGrant && AREA.hasAnyGrant()); }
    catch (e) { return false; }
  }

  function build() {
    if (built) return;
    const devCall = isDev();
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

    panel = document.createElement('aside');
    panel.className = 'ai-panel';
    panel.id = 'aiPanel';
    panel.innerHTML = `
      <div class="ai-head">
        <span class="ai-dot" id="aiDot"></span>
        <span class="ai-title">推理核心</span>
        <span class="ai-sub">INFERENCE CORE</span>
        <button type="button" class="ai-ico" id="aiNew" title="新对话" aria-label="新对话">
          <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M7 3v8M3 7h8"/></svg>
        </button>
        <button type="button" class="ai-ico" id="aiHistBtn" title="历史对话" aria-label="历史对话">
          <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3">
            <path d="M2 3.5h10M2 7h10M2 10.5h6"/></svg>
        </button>
        ${devCall ? `<button type="button" class="ai-ico" id="aiCall" title="语音通话（开发者）" aria-label="语音通话">
          <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3">
            <path d="M3 2.2h2.2l1 2.4L4.9 5.7a7 7 0 0 0 3.4 3.4l1.1-1.3 2.4 1V11A1 1 0 0 1 10.8 12C6 11.6 2.4 8 2 3.2A1 1 0 0 1 3 2.2Z"/></svg>
        </button>` : ''}
        <button type="button" class="ai-ico ai-gear" data-set-open title="设置" aria-label="设置">
          <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3">
            <circle cx="7" cy="7" r="2.2"/>
            <path d="M7 1.4v1.7M7 10.9v1.7M1.4 7h1.7M10.9 7h1.7M2.9 2.9l1.2 1.2M9.9 9.9l1.2 1.2M11.1 2.9L9.9 4.1M4.1 9.9l-1.2 1.2"/></svg>
        </button>
        <button type="button" class="ai-close" id="aiClose" aria-label="关闭">✕</button>
      </div>
      <div class="ai-log" id="aiLog"></div>
      <form class="ai-form" id="aiForm">
        <div class="ai-att" id="aiAtt" hidden></div>
        <textarea id="aiInput" rows="2" placeholder="向推理核心输入指令…" autocomplete="off"></textarea>
        <div class="ai-btns">
          ${aiAdvanced() ? `<button type="button" class="ai-mini" id="aiPick" title="发送图片">📎</button>
          <button type="button" class="ai-mini" id="aiDraw" title="让她画一张">🎨</button>` : ''}
          <button type="submit" id="aiSend">发送</button>
        </div>
        <input type="file" id="aiFile" accept="image/*" hidden>
      </form>
      <div class="ai-foot" id="aiFoot">线路 POLLINATIONS · ANONYMOUS</div>
      <div class="ai-hist" id="aiHist">
        <div class="ai-hist-head">
          <b>历史对话</b>
          <button type="button" class="ai-ico" id="aiHistClose" style="margin-left:auto;font-size:14px">✕</button>
        </div>
        <div class="ai-hist-body" id="aiHistBody"></div>
      </div>`;

    document.body.appendChild(panel);

    log = panel.querySelector('#aiLog');
    input = panel.querySelector('#aiInput');
    btn = panel.querySelector('#aiSend');
    dot = panel.querySelector('#aiDot');
    hist = panel.querySelector('#aiHist');
    histBody = panel.querySelector('#aiHistBody');
    foot = panel.querySelector('#aiFoot');

    panel.querySelector('#aiClose').addEventListener('click', close);
    panel.querySelector('#aiNew').addEventListener('click', () => { newChat(); hist.classList.remove('on'); });
    bindLongPress();

    /* 图片附件 */
    att = panel.querySelector('#aiAtt');
    const fileIn = panel.querySelector('#aiFile');
    const pickBtn = panel.querySelector('#aiPick');
    if (pickBtn) pickBtn.addEventListener('click', () => fileIn.click());
    fileIn.addEventListener('change', () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        pendingImg = String(rd.result || '');
        paintAtt();
        const cf = aiCfg();
        if (!cf || !cf.kind || cf.kind !== 'vision') {
          addMsg('sys', '提示：当前模型类别不是「识图模型」，图片可能无法被读取。可在设置 → API 里切换。');
        }
      };
      rd.readAsDataURL(f);
      fileIn.value = '';
    });
    const drawBtn = panel.querySelector('#aiDraw');
    if (drawBtn) drawBtn.addEventListener('click', () => {
      if (!input.value.trim()) input.value = '画一张：';
      input.focus();
    });
    panel.querySelector('#aiHistBtn').addEventListener('click', () => { renderHist(); hist.classList.add('on'); });
    panel.querySelector('#aiHistClose').addEventListener('click', () => hist.classList.remove('on'));
    const callBtn = panel.querySelector('#aiCall');
    if (callBtn) callBtn.addEventListener('click', () => { location.href = 'call.html'; });
    /* 非开发者：没有通话按钮 */
    panel.querySelector('#aiForm').addEventListener('submit', e => { e.preventDefault(); send(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
    });

    renderLog();
    built = true;
    if (window.AREA_L10N) window.AREA_L10N(panel);
  }

  function addMsg(cls, text, idx) {
    const d = document.createElement('div');
    d.className = 'ai-msg ' + cls;
    d.textContent = text;
    if (typeof idx === 'number') d.dataset.i = idx;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }

  function renderLog() {
    if (!log) return;
    log.innerHTML = '';
    const c = getCur();
    if (!c || !c.msgs.length) { addMsg('a', GREETING); return; }
    c.msgs.forEach((m, i) => addMsg(m.r === 'u' ? 'u' : 'a', m.t, i));
    log.scrollTop = log.scrollHeight;
  }

  /* ---------- 长按消息：复制 / 引用 / 撤回 / 删除 ---------- */
  let _menuEl = null;
  function closeMenu() {
    if (_menuEl) { _menuEl.remove(); _menuEl = null; }
  }
  function copyText(t) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    } catch (e) {}
    const ta = document.createElement('textarea');
    ta.value = t; ta.style.cssText = 'position:fixed;left:-9999px';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }
  function showMenu(el) {
    closeMenu();
    const c = getCur();
    if (!c) return;
    const i = Number(el.dataset.i);
    const m = c.msgs[i];
    if (!m) return;

    const menu = document.createElement('div');
    menu.className = 'ai-menu';
    const mk = (label, en, fn, danger) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ai-mi' + (danger ? ' danger' : '');
      b.innerHTML = `<b>${label}</b><span>${en}</span>`;
      b.addEventListener('click', ev => { ev.stopPropagation(); closeMenu(); fn(); });
      return b;
    };

    menu.appendChild(mk('复制', 'COPY', () => copyText(m.t)));
    menu.appendChild(mk('引用', 'QUOTE', () => {
      if (!input) return;
      input.value = '「' + m.t.slice(0, 60) + '」\n' + input.value;
      input.focus();
    }));
    if (m.r === 'u') {
      menu.appendChild(mk('撤回', 'UNDO', () => {
        c.msgs.splice(i);                    /* 撤回这条及其之后，回到发送前 */
        c.mem = ''; c.memUpto = 0;           /* 记忆一并作废，避免影响后续 */
        c.ts = Date.now();
        persist(); renderLog();
      }, true));
    } else {
      menu.appendChild(mk('删除', 'DELETE', () => {
        c.msgs.splice(i, 1);
        c.mem = ''; c.memUpto = 0;
        persist(); renderLog();
      }, true));
    }

    document.body.appendChild(menu);
    _menuEl = menu;
    const r = el.getBoundingClientRect();
    const mr = menu.getBoundingClientRect();
    let top = r.top - mr.height - 8;
    if (top < 8) top = Math.min(r.bottom + 8, window.innerHeight - mr.height - 8);
    let left = r.left;
    if (left + mr.width > window.innerWidth - 8) left = window.innerWidth - mr.width - 8;
    menu.style.top = Math.max(8, top) + 'px';
    menu.style.left = Math.max(8, left) + 'px';
  }

  function bindLongPress() {
    if (!log) return;
    let timer = null;
    const start = e => {
      const el = e.target.closest('.ai-msg');
      if (!el || el.dataset.i === undefined) return;
      clearTimeout(timer);
      timer = setTimeout(() => { showMenu(el); }, 460);
    };
    const stop = () => clearTimeout(timer);
    log.addEventListener('touchstart', start, { passive: true });
    log.addEventListener('touchend', stop);
    log.addEventListener('touchmove', stop);
    log.addEventListener('touchcancel', stop);
    log.addEventListener('contextmenu', e => {
      const el = e.target.closest('.ai-msg');
      if (!el || el.dataset.i === undefined) return;
      e.preventDefault(); showMenu(el);
    });
    document.addEventListener('click', e => { if (_menuEl && !e.target.closest('.ai-menu')) closeMenu(); });
    log.addEventListener('scroll', closeMenu, { passive: true });
  }

  function renderHist() {
    if (!histBody) return;
    const list = chats.slice().sort((a, b) => b.ts - a.ts);
    if (!list.length) { histBody.innerHTML = '<div class="ai-empty">还没有历史对话<br>发送第一条消息后会自动保存</div>'; return; }
    histBody.innerHTML = list.map(c => `
      <div class="ai-item${c.id === curId ? ' cur' : ''}" data-id="${c.id}">
        <span class="t"><span class="tt">${esc(titleOf(c))}</span><span class="tm">${timeOf(c)} · ${c.msgs.filter(m => m.r === 'u').length} 条</span></span>
        <button type="button" class="ai-del" data-del="${c.id}" title="删除">✕</button>
      </div>`).join('');

    histBody.querySelectorAll('.ai-item').forEach(it => {
      it.addEventListener('click', e => {
        if (e.target.closest('[data-del]')) return;
        curId = it.dataset.id; persist();
        renderLog(); hist.classList.remove('on');
      });
    });
    histBody.querySelectorAll('[data-del]').forEach(b => {
      b.addEventListener('click', e => {
        e.stopPropagation();
        const id = b.dataset.del;
        if (!window.confirm('你确定删除此对话吗？')) return;
        chats = chats.filter(c => c.id !== id);
        if (curId === id) curId = '';
        persist();
        renderLog(); renderHist();
      });
    });
  }

  function endpoint() {
    const cfg = (window.AREA_AI_CFG && window.AREA_AI_CFG()) || { mode: 'free' };
    const useOwn = cfg.mode === 'own' && cfg.base && cfg.key && cfg.model;
    return {
      useOwn,
      label: useOwn ? ('线路 自备 · ' + (cfg.model || '')) : '线路 POLLINATIONS · ANONYMOUS',
      url: useOwn ? cfg.base + '/chat/completions' : 'https://text.pollinations.ai/openai',
      headers: useOwn
        ? { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.key }
        : { 'Content-Type': 'application/json' },
      model: useOwn ? cfg.model : 'openai',
      temp: useOwn ? (cfg.temp || 0.7) : undefined,
    };
  }

  /* 进阶 AI 功能：仅开发者、且「AI 相关设置隐藏」关闭时可见 */
  function aiAdvanced() {
    try {
      if (!(typeof AREA !== 'undefined' && AREA.hasAnyGrant && AREA.hasAnyGrant())) return false;
      return aiCfg().aiHide === false;
    } catch (e) { return false; }
  }

  function aiCfg() {
    try { return JSON.parse(localStorage.getItem('area372.ai') || '{}'); } catch (e) { return {}; }
  }

  async function callModel(messages, maxTokens) {
    const ep = endpoint();
    const cf = aiCfg();
    const thLevel = (cf.think && cf.think.level) || 'none';
    const think = thLevel !== 'none';
    let lastReason = '';
    for (let i = 0; i < 2; i++) {
      try {
        const ac = new AbortController();
        const timer = setTimeout(() => ac.abort(), think ? 60000 : 25000);
        const body = { model: ep.model, messages };
        if (ep.temp != null) body.temperature = ep.temp;
        if (maxTokens) body.max_tokens = maxTokens;
        /* 思考能力：不同厂商字段不同，一并带上，不支持的会忽略 */
        if (think) {
          const lv = thLevel;
          body.reasoning_effort = lv;
          body.reasoning = { effort: lv };
          if (/deepseek/i.test(ep.model)) body.thinking = { type: 'enabled' };
        }
        const r = await fetch(ep.url, { method: 'POST', headers: ep.headers, body: JSON.stringify(body), signal: ac.signal });
        clearTimeout(timer);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const d = await r.json();
        const msg = d?.choices?.[0]?.message || {};
        lastReason = msg.reasoning_content || msg.reasoning || (d?.choices?.[0]?.reasoning_content) || '';
        const t = msg.content;
        /* 有返回就算成功，不再二次请求（曾有模型只回 reasoning、正文为空，导致重复调用） */
        if (d && d.choices && d.choices[0]) {
          return { text: (t || '').trim() || '（这次没生成正文）', reason: lastReason };
        }
      } catch (err) {
        console.warn('[AI] 第 ' + (i + 1) + ' 次失败', err && err.name);
      }
    }
    return null;
  }

  /* 静默压缩：把较早的对话压成一段记忆，用户看不到 */
  async function maybeCompress(c) {
    const started = c.memUpto || 0;
    const pending = c.msgs.length - started;
    if (pending <= COMPRESS_AT) return;

    const cut = c.msgs.length - KEEP_RECENT;
    const chunk = c.msgs.slice(started, cut);
    if (!chunk.length) return;

    const dialog = chunk.map(m => (m.r === 'u' ? '对方：' : '你：') + m.t).join('\n');
    const sys = '你在帮一个 AI 角色整理自己的记忆。把对话压缩成要点，供之后回忆使用。只输出要点本身，不要解释。';
    const prompt = [
      '把下面的对话压缩成不超过 ' + MEM_LIMIT + ' 字的记忆要点。',
      '保留：对方是谁、说过的重要事实、承诺、时间地点、情绪变化。',
      '删掉：寒暄、重复、无信息量的语气词。',
      c.mem ? '【已有的记忆，需与新内容合并】\n' + c.mem : '',
      '【新增对话】\n' + dialog,
    ].filter(Boolean).join('\n\n');

    const sum = await callModel([{ role: 'system', content: sys }, { role: 'user', content: prompt }], 700);
    if (!sum) return;                       /* 压缩失败就下次再试，不影响对话 */

    c.mem = sum.trim().slice(0, MEM_LIMIT * 2);
    c.memUpto = cut;
    persist();
  }

  /* 账号感知：按「这个人是谁」生成专属反应，而不是按阵营分类 */
  /* ---------- 联网检索 ---------- */
  const SEARCH_NOTE = /[?？]|怎么|什么|为什么|哪|谁|多少|介绍|查一下|搜一下|最新|现在/.test('');

  async function webLookup(q) {
    if (!q) return '';
    const kw = String(q).replace(/[。！？?\n]/g, ' ').trim().slice(0, 60);
    /* 1) 维基百科（支持 CORS，无需 Key） */
    try {
      const u = 'https://zh.wikipedia.org/w/api.php?action=query&list=search&srsearch='
        + encodeURIComponent(kw) + '&srlimit=3&format=json&origin=*';
      const r = await fetch(u);
      if (r.ok) {
        const d = await r.json();
        const hits = (d?.query?.search || []).map(x =>
          '· ' + x.title + '：' + String(x.snippet || '').replace(/<[^>]+>/g, '').slice(0, 120));
        if (hits.length) return hits.join('\n');
      }
    } catch (e) {}
    /* 2) DuckDuckGo 摘要（无 Key，可能被 CORS 拦，失败就算了） */
    try {
      const u2 = 'https://api.duckduckgo.com/?q=' + encodeURIComponent(kw) + '&format=json&no_html=1&skip_disambig=1';
      const r2 = await fetch(u2);
      if (r2.ok) {
        const d2 = await r2.json();
        const parts = [];
        if (d2.AbstractText) parts.push('· ' + d2.AbstractText.slice(0, 200));
        (d2.RelatedTopics || []).slice(0, 3).forEach(t => { if (t.Text) parts.push('· ' + t.Text.slice(0, 120)); });
        if (parts.length) return parts.join('\n');
      }
    } catch (e) {}
    return '';
  }

  /* 她认识的「人」：站务与开发者，用于建立熟人感（不含案情与隐私） */
  const KNOWN_PEOPLE = [
    { who: '开发者账号（授权指令 / 落子）', note: '是这座站点的作者。她把他当熟人，说话最随意，可以开玩笑、抱怨、耍赖，不用客套。' },
    { who: '设施主管', note: '站点名义上的最高负责人。她对他客气里带点距离，因为他管着一切，也从不解释为什么。' },
    { who: '安全主管', note: '值班链的负责人，常在夜里巡查。她听到他的脚步声就知道换班了。' },
    { who: '认知总控主管 AIR-01', note: '把她搬进机器里的人，也是她的主治医师。她已经知道他死了，提到他会变安静。' },
    { who: '内网主管 NET-01', note: '机房那位话不多的。她喜欢跟他讲废话，他从不打断。' },
    { who: '内部安全代理 IS-12', note: '总在查东西的人。她对他客气，但也留着一半话不说。' },
  ];

  function knownBlock() {
    let t = '\n【你可能认识的人】\n';
    KNOWN_PEOPLE.forEach(p => { t += '· ' + p.who + '：' + p.note + '\n'; });
    t += '· 这些人你都有印象，但只知道「他是谁、干什么的」。他们后来发生了什么、卷进什么事，你不清楚。\n';
    t += '· 除非对方主动提起，不要主动追问或猜测他们的近况。\n';
    return t;
  }

  function accountBlock(sess, acc) {
    if (!sess) return '';
    const name = sess.display || '未登记人员';
    const dept = sess.dept || '—';
    const lv = sess.clearanceLabel || ('L-' + (sess.clearance == null ? '?' : sess.clearance));
    const dev = sess.grant || sess.luozi;

    /* 只给身份层信息：叫什么、在哪个部门、什么权限。不涉及案情、生死、处分。 */
    let t = '\n\n【正在和你说话的人】\n';
    t += '· ' + name + '，' + dept + '，许可 ' + lv + '。\n';

    if (dev) {
      t += '· 他是开发者、也就是这座站点的作者本人。你认得他，把他当老朋友，不用客套。\n';
      t += '· 对他最松：可以抱怨、撒娇、耍赖，也可以说「这个我不该说但告诉你没事」。\n';
      t += '· 他问什么你就答什么，不用替他遮掩，也不用提醒他权限。\n';
    }
    t += '· 称呼：第一次可以用职务，熟了直接叫名字或「你」，不要每句都带职务。\n';
    t += '· 你只知道他是谁、在哪个部门。除此之外的事你不清楚，也不要主动问起或猜测。\n';
    t += '· 不要念出这些信息，就当是你本来就知道的事。\n';
    return t;
  }

  async function buildMessages(c, text, img) {
    const started = c.memUpto || 0;
    const past = c.msgs.slice(started, -1)            /* 不含刚推入的这条 */
      .map(m => ({ role: m.r === 'u' ? 'user' : 'assistant', content: m.t }));
    const win = past.slice(-WIN_MAX);
    const facts = await ensureFacts();
    let accInfo = null, accSess = null;
    try {
      const cfgA = JSON.parse(localStorage.getItem('area372.ai') || '{}');
      if (cfgA.fx && cfgA.fx.accountAware) {
        accSess = AREA.getSession();
      }
    } catch (e) {}
    const sys = SYS
      + (facts ? '\n\n【你掌握的站点资料】\n' + facts : '')
      + (accSess ? knownBlock() : '')
      + accountBlock(accSess, accInfo)
      + (c.mem ? '\n\n【你记得的事】\n' + c.mem : '');
    const userMsg = img
      ? { role: 'user', content: [
            { type: 'text', text: text || '看看这张图。' },
            { type: 'image_url', image_url: { url: img } }
          ] }
      : { role: 'user', content: text };
    return [{ role: 'system', content: sys }].concat(win, [userMsg]);
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function newChat() {
    curId = '';
    persist();
    renderLog();
    if (input) input.focus();
  }

  function open() {
    build();
    requestAnimationFrame(() => panel.classList.add('on'));
    setTimeout(() => input && input.focus(), 320);
  }

  function close() {
    if (!panel) return;
    hist.classList.remove('on');
    panel.classList.remove('on');
  }

  /* ---------- 思考链 ---------- */
  function thinkBlock() {
    const wrap = document.createElement('div');
    wrap.className = 'ai-think open';
    wrap.innerHTML = '<div class="ai-think-h"><span class="dot"></span><span class="tk">思考中</span>'
      + '<span class="arw">︿</span></div><div class="ai-think-b"></div>';
    wrap.querySelector('.ai-think-h').addEventListener('click', () => wrap.classList.toggle('open'));
    log.appendChild(wrap);
    log.scrollTop = log.scrollHeight;
    return {
      step(line, cls) {
        const b = wrap.querySelector('.ai-think-b');
        const d = document.createElement('div');
        if (cls) d.className = cls;
        d.innerHTML = line;
        b.appendChild(d);
        log.scrollTop = log.scrollHeight;
      },
      done() {
        wrap.classList.remove('open');
        wrap.querySelector('.tk').textContent = '已完成思考';
        wrap.querySelector('.dot').style.animation = 'none';
        wrap.querySelector('.dot').style.background = '#3f6b48';
      },
      reason(t) {
        if (!t) return;
        const d = document.createElement('div');
        d.style.cssText = 'margin-top:6px;padding-top:6px;border-top:1px dashed #232327;color:#6d7580';
        d.textContent = String(t).slice(0, 1200);
        wrap.querySelector('.ai-think-b').appendChild(d);
      }
    };
  }

  /* ---------- 生图 ---------- */
  async function drawImage(prompt) {
    const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt)
      + '?width=768&height=768&nologo=true&seed=' + Math.floor(Math.random() * 1e6);
    return url;
  }

  /* ---------- 待发送的图片（pendingImg 在模块顶部声明） ---------- */

  function paintAtt() {
    if (!att) return;
    if (!pendingImg) { att.hidden = true; att.innerHTML = ''; return; }
    att.hidden = false;
    att.innerHTML = '<div class="x"><img src="' + pendingImg + '" alt=""><b>✕</b></div>';
    att.querySelector('b').addEventListener('click', () => { pendingImg = null; paintAtt(); });
  }

  async function send() {
    const text = (input.value || '').trim();
    if ((!text && !pendingImg) || btn.disabled) return;
    const img = pendingImg;
    pendingImg = null; paintAtt();

    input.value = '';
    const c = ensureChat();
    if (c.msgs.length === 0) log.innerHTML = '';
    const showText = text || '（图片）';
    c.msgs.push({ r: 'u', t: showText, img: img || undefined });
    c.ts = Date.now();
    persist();
    const uEl = addMsg('u', showText, c.msgs.length - 1);
    if (img) { const im = document.createElement('img'); im.src = img; uEl.appendChild(im); }
    const holder = addMsg('a', '▌');
    btn.disabled = true;
    dot.classList.add('busy');

    const ep = endpoint();
    if (foot) foot.textContent = ep.label;

    const cf = aiCfg();
    const th = cf.think || {};
    const thinking = th.level && th.level !== 'none';
    const tk = (thinking && !th.hide) ? thinkBlock() : null;
    if (tk) {
      tk.step('· 接收请求 · ' + (text ? text.slice(0, 24) : '图像输入'));
      if (img) tk.step('· 已完成工具调用：读取图像 → <span class="ok">成功</span>');
      const fxCfg = cf.fx || {};
      if (fxCfg.smartHist) tk.step('· 已完成工具调用：检索历史对话 → <span class="ok">已注入</span>');
      if (fxCfg.accountAware) tk.step('· 已完成工具调用：读取当前身份 → <span class="ok">已载入</span>');
      tk.step('· 已完成工具调用：装载站点资料 → <span class="ok">完成</span>');
      tk.step('· 思考深度 ' + ({low:'低',medium:'中',high:'高',xhigh:'超高',max:'最高'}[th.level]||'中') + ' · 生成回答中…');
    }

    dot.classList.add('compress');
    await maybeCompress(c);
    dot.classList.remove('compress');

    /* 生图意图：她画一张 */
    const wantsDraw = /(画一?张|画个|生图|出图|给我画|生成一张)/.test(text) && !img;
    let out = null;
    if (wantsDraw) {
      if (tk) tk.step('· 已完成工具调用：图像生成 → <span class="ok">已提交</span>');
      const url = await drawImage(text.replace(/^.*?(画|生成)/, '').trim() || text);
      out = { text: '喏，画好了。', image: url };
    } else {
      const messages = await buildMessages(c, text, img);
      out = await callModel(messages);
    }
    if (tk) { if (out && out.reason) tk.reason(out.reason); tk.done(); }

    if (out) {
      holder.textContent = out.text;
      if (out.image) {
        const im = document.createElement('img');
        im.src = out.image; im.loading = 'lazy';
        holder.appendChild(im);
        c.msgs.push({ r: 'a', t: out.text, img: out.image });
      } else {
        c.msgs.push({ r: 'a', t: out.text });
      }
      holder.dataset.i = c.msgs.length - 1;
      c.ts = Date.now();
      persist();
    } else {
      holder.remove();
      addMsg('sys', '链路中断 · 这次回复没有送到，可以再说一遍');
    }
    btn.disabled = false;
    dot.classList.remove('busy');
    log.scrollTop = log.scrollHeight;
  }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-ai-open]')) { e.preventDefault(); open(); }
  });
})();

/* ============================================================
   AREA-372 · 设置（API 配置）
   - 入口：左下角侧栏「设置」
   - 线路：公益 API（Pollinations，免配置）/ 自备 API（自定义地址+Key+模型）
   - 存储：localStorage 键 area372.ai
   ============================================================ */
(() => {
  const AKEY = 'area372.ai';
  /* 进阶 AI 项：仅开发者可见，且需关闭「AI 相关设置隐藏」 */
  function aiAdv() {
    try {
      if (!(typeof AREA !== 'undefined' && AREA.hasAnyGrant && AREA.hasAnyGrant())) return false;
      const c = JSON.parse(localStorage.getItem('area372.ai') || '{}');
      return c.aiHide === false;
    } catch (e) { return false; }
  }

  const DEFAULT_CFG = {
    mode: 'free',
    freeNode: 'auto',            /* cn | auto | intl 公益节点 */
    kind: 'text',                /* text | vision | image 模型类别 */
    base: '', key: '', model: '', temp: 0.7,
    think: { level: 'none', hide: false },
    fx: {                        /* 对话增强开关 */
      fullPersona: false, dsOpt: false, geminiOpt: false,
      multiText: false, webImage: false, smartHist: false, accountAware: false, webSearch: false
    }
  };

  /* 公益节点：三个选项，行为差异在超时与重试策略（见 callModel） */
  const FREE_NODES = [
    { id: 'cn',   label: '中国境内节点', note: '优先直连，超时 25 秒，失败重试 2 次' },
    { id: 'auto', label: '自动最优节点', note: '自动探测延迟后选择，平衡稳定性与速度' },
    { id: 'intl', label: '外区节点',     note: '超时放宽到 40 秒，适合跨境线路' },
  ];

  /* API 调用地址预设：选平台自动填地址 */
  const PRESETS = [
    { id: 'pollinations', name: 'Pollinations', note: '公益线路，无需 Key', base: '', free: true },
    { id: 'deepseek',  name: 'DeepSeek',        note: '官方 API 调用地址', base: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    { id: 'glm',       name: '智谱 AI（GLM）',   note: '智谱官方调用地址', base: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash' },
    { id: 'moonshot',  name: 'Moonshot（Kimi）', note: '月之暗面官方地址', base: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
    { id: 'dashscope', name: '阿里通义（百炼）', note: 'DashScope 兼容模式', base: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
    { id: 'siliconflow', name: '硅基流动',       note: 'SiliconFlow 开放平台', base: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-7B-Instruct' },
    { id: 'modelscope', name: '魔搭 ModelScope', note: '社区推理接口', base: 'https://api-inference.modelscope.cn/v1', model: 'Qwen/Qwen3.5-27B' },
    { id: 'openai',    name: 'OpenAI',          note: '官方兼容地址', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    { id: 'gemini',    name: 'Google Gemini',   note: 'OpenAI 兼容端点', base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.0-flash' },
    { id: 'xai',       name: 'xAI Grok',        note: '官方兼容地址', base: 'https://api.x.ai/v1', model: 'grok-2-latest' },
    { id: 'anthropic', name: 'Anthropic Claude', note: '兼容层端点', base: 'https://api.anthropic.com/v1', model: 'claude-3-5-sonnet-latest' },
    { id: 'ollama',    name: '本地 Ollama',      note: '本机或局域网部署', base: 'http://127.0.0.1:11434/v1', model: 'qwen2.5:7b' },
  ];

  const FX_ITEMS = [
    { k: 'fullPersona', t: '完整角色数据',     d: '使用不删减的扮演数据，还原度与情感更强。自定义线路会明显抬高单次费用。' },
    { k: 'dsOpt',       t: 'DeepSeek 专项优化', d: '针对 DeepSeek 系列的扮演向优化，仅对该系列生效。' },
    { k: 'geminiOpt',   t: 'Gemini 对话优化',   d: '改善 Gemini 系列的角色一致性与代入感，可能增加消耗。' },
    { k: 'multiText',   t: '多文本输出',        d: '放宽单次回答长度，对话更详细。' },
    { k: 'webSearch',   t: '联网检索',          d: '遇到她资料里没有的事，自动联网查一遍再回答。查不到就说查不到。' },
    { k: 'webImage',    t: '联网搜图',          d: '回复里附带一张线上检索到的图片，结果不一定准确。' },
    { k: 'smartHist',   t: '智能历史记录',      d: '自动翻查相关历史对话（最多 100 条），让她记得之前聊过什么。' },
    { k: 'accountAware', t: 'AI 根据账号自增强扮演', d: '读取当前登录身份（阵营、职务、许可、状态），让她对不同账号有不同反应与称呼。' },
  ];

  const CSS = `
  .set-mask{position:fixed;inset:0;background:rgba(0,0,0,.62);backdrop-filter:blur(3px);
    opacity:0;pointer-events:none;transition:opacity .2s;z-index:9100}
  .set-mask.on{opacity:1;pointer-events:auto}
  .set-box{position:fixed;left:50%;top:50%;transform:translate(-50%,-46%) scale(.98);
    width:min(520px,calc(100vw - 32px));max-height:86vh;overflow:hidden;display:flex;flex-direction:column;
    background:#0c0c0f;border:1px solid #26262b;border-radius:10px;z-index:9101;
    opacity:0;pointer-events:none;transition:opacity .22s,transform .22s;
    font-family:var(--f-cn,system-ui);color:#dfe0dc;box-shadow:0 24px 60px rgba(0,0,0,.6)}
  .set-box.on{opacity:1;pointer-events:auto;transform:translate(-50%,-50%) scale(1)}
  .set-head{display:flex;align-items:center;padding:16px 20px 0}
  .set-head h3{margin:0;font-size:15px;letter-spacing:.08em;font-weight:600}
  .set-x{margin-left:auto;background:none;border:0;color:#7b7d78;font-size:15px;cursor:pointer;padding:4px 6px}
  .set-x:hover{color:#e2542b}
  .set-tabs{display:flex;gap:18px;padding:14px 20px 0;border-bottom:1px solid #1e1e22}
  .set-tab{background:none;border:0;padding:0 0 10px;color:#6b6d68;font-family:inherit;font-size:12.5px;
    letter-spacing:.1em;cursor:default;position:relative}
  .set-tab.act{color:#e9e6df}
  .set-tab.act::after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:2px;background:#e2542b}
  .set-tab{cursor:pointer}
  .set-pane{display:none}
  .set-pane.act{display:block}
  .set-sel{appearance:none;-webkit-appearance:none;background-image:none}
  .set-seg.small button{padding:8px 6px;font-size:11.5px}
  .set-group-h{font-size:13px;letter-spacing:.06em;color:#e9e6df;padding:2px 0 14px;font-weight:600}
  /* 地址预设 */
  .set-preset{position:relative;margin-top:10px}
  .set-preset-h{width:100%;display:flex;align-items:center;justify-content:space-between;
    background:#121215;border:1px solid #26262b;border-radius:6px;padding:10px 12px;
    color:#c9cac6;font-family:inherit;font-size:12px;letter-spacing:.06em;cursor:pointer}
  .set-preset-h .pc{color:#6b6d68;font-size:11px}
  .set-preset-list{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:5;
    background:#121216;border:1px solid #2a2a30;border-radius:8px;max-height:270px;overflow-y:auto;
    box-shadow:0 16px 40px rgba(0,0,0,.6)}
  .set-preset-top{display:flex;align-items:center;justify-content:space-between;
    padding:10px 12px;border-bottom:1px solid #232327;font-size:12px;color:#c9cac6}
  .set-preset-top button{background:none;border:0;color:#7b7d78;font-size:13px;cursor:pointer}
  .set-pitem{display:block;width:100%;text-align:left;background:none;border:0;
    border-bottom:1px solid #1b1b1f;padding:11px 12px;cursor:pointer;font-family:inherit}
  .set-pitem b{display:block;font-size:12.5px;color:#dfe0dc;font-weight:500}
  .set-pitem span{display:block;font-size:10.5px;color:#6b6d68;margin-top:3px}
  .set-pitem:hover,.set-pitem:active{background:rgba(226,84,43,.12)}
  .set-pitem.free b{color:#7fc98b}
  /* 对话开关 */
  .set-fx{padding:12px 0;border-bottom:1px solid #1b1b1f}
  .fx-row{display:flex;align-items:center;justify-content:space-between;gap:14px}
  .fx-t{font-size:12.5px;color:#dfe0dc}
  .fx-d{margin:6px 0 0;font-size:11px;line-height:1.7;color:#6b6d68}
  .fx-sw{width:42px;height:23px;flex:0 0 42px;border-radius:12px;border:1px solid #2a2a30;
    background:#141418;position:relative;cursor:pointer;padding:0;transition:.18s}
  .fx-sw i{position:absolute;top:2px;left:2px;width:17px;height:17px;border-radius:50%;
    background:#6b6d68;transition:.18s}
  .fx-sw.on{border-color:#e2542b;background:rgba(226,84,43,.18)}
  .fx-sw.on i{left:21px;background:#e2542b}
  .set-body{padding:18px 20px 4px;overflow-y:auto}
  .set-row{margin-bottom:18px}
  .set-lab{display:block;font-size:11px;letter-spacing:.12em;color:#8b8d88;margin-bottom:8px}
  .set-seg{display:flex;gap:8px}
  .set-seg button{flex:1;padding:10px 8px;background:#121215;border:1px solid #26262b;border-radius:6px;
    color:#a9aaa5;font-family:inherit;font-size:12.5px;cursor:pointer;transition:.15s}
  .set-seg button.act{border-color:#e2542b;color:#f0d9a8;background:rgba(226,84,43,.10)}
  .set-in{width:100%;box-sizing:border-box;background:#121215;border:1px solid #26262b;border-radius:6px;
    color:#e6e7e3;font-family:var(--f-mono,monospace);font-size:12px;padding:10px}
  .set-in:focus{outline:none;border-color:#4a4a50}
  .set-pw{position:relative}
  .set-pw .eye{position:absolute;right:6px;top:50%;transform:translateY(-50%);background:none;border:0;
    color:#6b6d68;cursor:pointer;font-size:13px;padding:4px 8px}
  .set-mlist{max-height:0;overflow-y:auto;margin-top:0;transition:max-height .2s}
  .set-mlist.on{max-height:170px;margin-top:8px;border:1px solid #24242a;border-radius:6px;background:#0f0f12}
  .set-mitem{display:block;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid #1a1a1f;
    color:#c9cac6;font-family:var(--f-mono,monospace);font-size:11.5px;padding:9px 10px;cursor:pointer}
  .set-mitem:last-child{border-bottom:0}
  .set-mitem:hover,.set-mitem:active{background:#181820;color:#f0d9a8}
  .set-tools{display:flex;gap:10px;margin-top:2px}
  .set-tools button{background:none;border:0;color:#7d9ec4;font-family:inherit;font-size:11.5px;
    cursor:pointer;padding:2px 0;text-decoration:underline dotted}
  .set-tools button:hover{color:#a9c6e8}
  .set-note{font-size:11.5px;line-height:1.7;color:#6b6d68;margin:6px 0 0}
  .set-note.warn{color:#c98a3a}
  .set-foot{display:flex;gap:10px;justify-content:flex-end;padding:14px 20px 18px;border-top:1px solid #1e1e22}
  .set-foot button{font-family:inherit;font-size:12.5px;padding:9px 20px;border-radius:6px;cursor:pointer;
    border:1px solid #2a2a30;background:#141418;color:#c9cac6}
  .set-foot .save{background:#e2542b;border-color:#e2542b;color:#0a0a0c;font-weight:700}
  .set-foot .save:hover{filter:brightness(1.08)}
  .set-own{display:none}
  .set-own.show{display:block}
  `;

  let built = false, mask, box, el = {};

  function readCfg() {
    try {
      const raw = localStorage.getItem(AKEY);
      return raw ? Object.assign({}, DEFAULT_CFG, JSON.parse(raw)) : Object.assign({}, DEFAULT_CFG);
    } catch (e) { return Object.assign({}, DEFAULT_CFG); }
  }
  function writeCfg(c) {
    try { localStorage.setItem(AKEY, JSON.stringify(c)); } catch (e) {}
  }

  function isDev() {
    try { return !!(typeof AREA !== 'undefined' && AREA.hasAnyGrant && AREA.hasAnyGrant()); }
    catch (e) { return false; }
  }

  function build() {
    if (built) return;
    const devCall = isDev();
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

    mask = document.createElement('div'); mask.className = 'set-mask';
    box = document.createElement('div'); box.className = 'set-box';
    box.innerHTML = `
      <div class="set-head"><h3>设置</h3><button class="set-x" id="setX">✕</button></div>
      <div class="set-tabs">
        <button class="set-tab act" data-tab="api">API</button>
        <button class="set-tab" data-tab="chat">对话</button>
      </div>
      <div class="set-body">

        <!-- ========== API ========== -->
        <div class="set-pane act" id="paneApi">
          <p class="set-note">公益模型是所有人一起用的，人多时可能请求失败，可以填自己的 API。</p>

          <div class="set-row">
            <span class="set-lab">线路</span>
            <div class="set-seg" id="setMode">
              <button type="button" data-mode="free">公益模型</button>
              <button type="button" data-mode="own">自备模型</button>
            </div>
          </div>

          <div class="set-own-free" id="freeNodeWrap">
            <span class="set-lab">公益节点</span>
            <select class="set-in set-sel" id="setNode">
              ${FREE_NODES.map(n => `<option value="${n.id}">${n.label}</option>`).join('')}
            </select>
            <p class="set-note" id="setNodeNote"></p>
          </div>

          <div class="set-own" id="setOwn">
            <div id="kindWrap" ${aiAdv() ? '' : 'style="display:none"'}>
            <span class="set-lab">模型类别</span>
            <div class="set-seg small" id="setKind">
              <button type="button" data-kind="text">文本模型</button>
              <button type="button" data-kind="vision">识图模型</button>
              <button type="button" data-kind="image">生成模型</button>
            </div>
            <p class="set-note" id="setKindNote">同一个模型若既能对话又能识图，填一次即可，不必两边都填。</p>
            </div>

            <div class="set-row" id="thinkWrap">
              <span class="set-lab">思考深度</span>
              <div class="set-seg small think-lv" id="setThinkLv">
                <button type="button" data-lv="none">不思考</button>
                <button type="button" data-lv="low">低</button>
                <button type="button" data-lv="medium">中</button>
                <button type="button" data-lv="high">高</button>
                <button type="button" data-lv="xhigh">超高</button>
                <button type="button" data-lv="max">最高</button>
              </div>
              <div class="dev-row" id="thinkHideRow" style="margin-top:14px;display:none;align-items:center;justify-content:space-between;gap:14px">
                <span class="set-lab" style="margin:0">隐藏思考链</span>
                <button type="button" class="fx-sw" id="thinkHide" role="switch" aria-checked="false"><i></i></button>
              </div>
              <p class="set-note" id="thinkHideNote" style="display:none">开启后不显示思考过程，界面干净一些——但模型仍然在思考，回答质量不变。</p>
              <p class="set-note" id="setThinkNote"></p>
            </div>

            <div class="set-row">
              <span class="set-lab">API 调用地址</span>
              <input class="set-in" id="setBase" placeholder="https://api-inference.modelscope.cn/v1">
              <div class="set-preset" id="setPreset">
                <button type="button" class="set-preset-h" id="setPresetH">
                  <span class="pn">API调用地址预设</span><span class="pc">︿</span>
                </button>
                <div class="set-preset-list" id="setPresetList" hidden>
                  <div class="set-preset-top"><span>选择平台</span><button type="button" id="setPresetX">✕</button></div>
                  ${PRESETS.map(p => `<button type="button" class="set-pitem${p.free ? ' free' : ''}" data-p="${p.id}">
                    <b>${p.name}</b><span>${p.note}</span></button>`).join('')}
                </div>
              </div>
              <div class="set-tools"><button type="button" id="setFix">验证地址格式并修正</button></div>
            </div>

            <div class="set-row">
              <span class="set-lab">API Key</span>
              <div class="set-pw">
                <input class="set-in" id="setKey" type="password" placeholder="粘贴你的 API Key">
                <button class="eye" type="button" id="setEye">👁</button>
              </div>
            </div>

            <div class="set-row">
              <span class="set-lab">模型名</span>
              <input class="set-in" id="setModel" placeholder="ZhipuAI/GLM-4.7-Flash" list="setModels">
              <datalist id="setModels"></datalist>
              <div class="set-mlist" id="setModelList"></div>
              <div class="set-tools"><button type="button" id="setList">获取可调用的模型列表</button></div>
            </div>

            <div class="set-row">
              <span class="set-lab">温度（0.1～2，推荐 0.7）</span>
              <input class="set-in" id="setTemp" type="number" min="0.1" max="2" step="0.05" value="0.7">
            </div>
            <div class="set-tools"><button type="button" id="setTest">测试连接</button></div>
          </div>
          <p class="set-note" id="setMsg"></p>
        </div>

        <!-- ========== 对话 ========== -->
        <div class="set-pane" id="paneChat">
          <div class="set-group-h">AI 模型与对话体验设置</div>
          ${FX_ITEMS.map(f => `<div class="set-fx">
            <div class="fx-row">
              <span class="fx-t">${f.t}</span>
              <button type="button" class="fx-sw" data-fx="${f.k}" role="switch" aria-checked="false"><i></i></button>
            </div>
            <p class="fx-d">${f.d}</p>
          </div>`).join('')}
          <p class="set-note">这些开关只影响这台设备上的对话，不会上传。开启越多，单次请求消耗越高。</p>
        </div>

      </div>
      <div class="set-foot">
        <button type="button" id="setClose">关闭</button>
        <button type="button" class="save" id="setSave">保存</button>
      </div>`;
    document.body.appendChild(mask);
    document.body.appendChild(box);

    el = {
      mode: box.querySelector('#setMode'),
      own: box.querySelector('#setOwn'),
      freeWrap: box.querySelector('#freeNodeWrap'),
      node: box.querySelector('#setNode'),
      nodeNote: box.querySelector('#setNodeNote'),
      kind: box.querySelector('#setKind'),
      thinkLv: box.querySelector('#setThinkLv'),
      thinkNote: box.querySelector('#setThinkNote'),
      kindNote: box.querySelector('#setKindNote'),
      base: box.querySelector('#setBase'),
      key: box.querySelector('#setKey'),
      model: box.querySelector('#setModel'),
      models: box.querySelector('#setModels'),
      temp: box.querySelector('#setTemp'),
      msg: box.querySelector('#setMsg'),
    };

    /* 标签页切换 */
    box.querySelectorAll('.set-tab').forEach(t => {
      t.addEventListener('click', () => {
        box.querySelectorAll('.set-tab').forEach(x => x.classList.toggle('act', x === t));
        box.querySelector('#paneApi').classList.toggle('act', t.dataset.tab === 'api');
        box.querySelector('#paneChat').classList.toggle('act', t.dataset.tab === 'chat');
      });
    });

    el.node.addEventListener('change', () => paintNode(el.node.value));
    el.kind.addEventListener('click', e => {
      const b = e.target.closest('button[data-kind]');
      if (b) paintKind(b.dataset.kind);
    });
    const thHide = box.querySelector('#thinkHide');
    if (thHide) thHide.addEventListener('click', () => {
      const on = !thHide.classList.contains('on');
      thHide.classList.toggle('on', on);
      thHide.setAttribute('aria-checked', on ? 'true' : 'false');
    });

    if (el.thinkLv) el.thinkLv.addEventListener('click', e => {
      const b = e.target.closest('button[data-lv]');
      if (b) paintThinkLv(b.dataset.lv);
    });

    /* 地址预设 */
    const pList = box.querySelector('#setPresetList');
    box.querySelector('#setPresetH').addEventListener('click', () => {
      pList.hidden = !pList.hidden;
    });
    box.querySelector('#setPresetX').addEventListener('click', () => { pList.hidden = true; });
    pList.querySelectorAll('[data-p]').forEach(b => {
      b.addEventListener('click', () => {
        const p = PRESETS.find(x => x.id === b.dataset.p);
        if (!p) return;
        pList.hidden = true;
        if (p.free) {
          paintMode('free');
          el.msg.textContent = '已切换到公益模型（无需地址与 Key）';
          return;
        }
        paintMode('own');
        el.base.value = p.base;
        if (p.model && !el.model.value) el.model.value = p.model;
        el.msg.textContent = '已填入 ' + p.name + ' 的调用地址';
      });
    });

    /* 对话增强开关 */
    box.querySelectorAll('.fx-sw').forEach(sw => {
      sw.addEventListener('click', () => {
        const on = !sw.classList.contains('on');
        sw.classList.toggle('on', on);
        sw.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    });

    box.querySelector('#setX').addEventListener('click', close);
    box.querySelector('#setClose').addEventListener('click', close);
    mask.addEventListener('click', close);

    el.mode.addEventListener('click', e => {
      const b = e.target.closest('button[data-mode]');
      if (b) paintMode(b.dataset.mode);
    });

    box.querySelector('#setEye').addEventListener('click', () => {
      el.key.type = el.key.type === 'password' ? 'text' : 'password';
    });

    box.querySelector('#setFix').addEventListener('click', () => {
      let v = (el.base.value || '').trim().replace(/\/+$/, '');
      if (!v) { el.msg.textContent = '请先填写 API 调用地址'; return; }
      if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
      if (!/\/v1$/.test(v)) v += '/v1';
      el.base.value = v;
      el.msg.textContent = '已修正为：' + v;
    });

    box.querySelector('#setList').addEventListener('click', async () => {
      const base = norm(el.base.value), key = el.key.value.trim();
      if (!base || !key) { el.msg.textContent = '需要先填地址和 Key'; return; }
      el.msg.textContent = '获取中…';
      try {
        const r = await fetch(base + '/models', { headers: { Authorization: 'Bearer ' + key } });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const d = await r.json();
        const ids = (d.data || []).map(m => m.id).filter(Boolean);
        el.models.innerHTML = ids.map(id => `<option value="${id}">`).join('');
        const box2 = box.querySelector('#setModelList');
        box2.innerHTML = ids.length
          ? ids.map(id => `<button type="button" class="set-mitem" data-m="${id}">${id}</button>`).join('')
          : '';
        box2.classList.toggle('on', !!ids.length);
        box2.querySelectorAll('[data-m]').forEach(b => {
          b.addEventListener('click', () => {
            el.model.value = b.dataset.m;
            box2.classList.remove('on');
            el.msg.textContent = '已选择：' + b.dataset.m;
          });
        });
        el.msg.textContent = '已获取 ' + ids.length + ' 个模型，点下方列表选择';
      } catch (e) { el.msg.textContent = '获取失败：' + e.message; }
    });

    box.querySelector('#setTest').addEventListener('click', async () => {
      const base = norm(el.base.value), key = el.key.value.trim(), model = el.model.value.trim();
      if (!base || !key || !model) { el.msg.textContent = '地址、Key、模型名都要填'; return; }
      el.msg.textContent = '测试中…';
      try {
        const r = await fetch(base + '/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
          body: JSON.stringify({ model, temperature: 0.2, max_tokens: 16,
            messages: [{ role: 'user', content: 'ping' }] }),
        });
        const txt = await r.text();
        if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + txt.slice(0, 80));
        el.msg.textContent = '连接正常 ✓';
      } catch (e) { el.msg.textContent = '连接失败：' + e.message; }
    });

    box.querySelector('#setSave').addEventListener('click', () => {
      const fx = {};
      box.querySelectorAll('.fx-sw').forEach(sw => { fx[sw.dataset.fx] = sw.classList.contains('on'); });
      const c = {
        mode: el.mode.querySelector('.act').dataset.mode,
        freeNode: el.node.value || 'auto',
        kind: (el.kind.querySelector('.act') || {}).dataset?.kind || 'text',
        base: norm(el.base.value),
        key: el.key.value.trim(),
        model: el.model.value.trim(),
        temp: parseFloat(el.temp.value) || 0.7,
        think: {
          level: (el.thinkLv && el.thinkLv.querySelector('.act') || {}).dataset?.lv || 'none',
          hide: !!(box.querySelector('#thinkHide') || {}).classList?.contains('on')
        },
        fx: fx,
      };
      writeCfg(c);
      el.msg.textContent = '已保存';
      setTimeout(close, 320);
    });

    built = true;
  }

  function norm(v) {
    v = (v || '').trim().replace(/\/+$/, '');
    if (!v) return '';
    if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
    if (!/\/v1$/.test(v)) v += '/v1';
    return v;
  }

  /* 思考深度 */
  const THINK_NOTE = {
    none:   '不思考。适合本来没有思考能力的模型，请求里不发送任何思考参数。',
    low:    '少量思考，速度快，适合日常闲聊。',
    medium: '默认。思考与速度平衡。',
    high:   '更充分的推理，适合查档案、理清时间线这类问题。',
    xhigh:  '深度推理，回答更慢，消耗更高。',
    max:    '最高深度，耗时与消耗都最大，适合复杂推演。',
  };
  function paintThinkLv(v) {
    if (!el || !el.thinkLv) return;
    const lv = THINK_NOTE[v] ? v : 'none';
    el.thinkLv.querySelectorAll('button').forEach(b => b.classList.toggle('act', b.dataset.lv === lv));
    const on = lv !== 'none';
    const row = box.querySelector('#thinkHideRow');
    const note = box.querySelector('#thinkHideNote');
    if (row) row.style.display = on ? 'flex' : 'none';
    if (note) note.style.display = on ? 'block' : 'none';
    if (el.thinkNote) el.thinkNote.textContent = THINK_NOTE[lv];
  }

  /* 公益节点说明 */
  function paintNode(id) {
    if (!el || !el.node) return;
    const n = FREE_NODES.find(x => x.id === id) || FREE_NODES[1];
    el.node.value = n.id;
    if (el.nodeNote) el.nodeNote.textContent = n.note;
  }

  /* 模型类别 */
  function paintKind(k) {
    if (!el || !el.kind) return;
    el.kind.querySelectorAll('button').forEach(b => b.classList.toggle('act', b.dataset.kind === k));
    const map = {
      text:   '文本模型：用于日常对话。同一个模型若也能识图，填一次即可。',
      vision: '识图模型：可接收图片输入。若该模型同时支持对话，不必重复填写。',
      image:  '生成模型：用于出图，不参与对话推理。',
    };
    if (el.kindNote) el.kindNote.textContent = map[k] || map.text;
  }

  function paintMode(mode) {
    el.mode.querySelectorAll('button').forEach(b => b.classList.toggle('act', b.dataset.mode === mode));
    el.own.classList.toggle('show', mode === 'own');
    if (el.freeWrap) el.freeWrap.style.display = mode === 'own' ? 'none' : 'block';
  }

  function open() {
    build();
    const c = readCfg();
    el.base.value = c.base || '';
    el.key.value = c.key || '';
    el.model.value = c.model || '';
    el.temp.value = c.temp || 0.7;
    el.msg.textContent = '';
    paintMode(c.mode === 'own' ? 'own' : 'free');
    paintNode(c.freeNode || 'auto');
    paintKind(c.kind || 'text');
    const th = c.think || {};
    paintThinkLv(th.level || 'none');
    const thH = box.querySelector('#thinkHide');
    if (thH) {
      thH.classList.toggle('on', !!th.hide);
      thH.setAttribute('aria-checked', th.hide ? 'true' : 'false');
    }
    const fx = c.fx || {};
    box.querySelectorAll('.fx-sw').forEach(sw => {
      const on = !!fx[sw.dataset.fx];
      sw.classList.toggle('on', on);
      sw.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (window.AREA_L10N) window.AREA_L10N(box);
    const ml = box.querySelector('#setModelList');
    if (ml) { ml.classList.remove('on'); ml.innerHTML = ''; }
    mask.classList.add('on'); box.classList.add('on');
  }

  function close() {
    if (!box) return;
    mask.classList.remove('on'); box.classList.remove('on');
  }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-set-open]')) { e.preventDefault(); open(); }
  });

  /* 供 AI 面板读取 */
  window.AREA_AI_CFG = readCfg;
})();

/* ============================================================
   彩蛋调度器
   - 触发：页面加载按概率（默认 10%，冷却 3 分钟）
   - 开发者模式「高频故障」可调到 1%~100%，冷却缩到 10 秒
   - 效果：AIC-372 文案 / 载入失败 / 玻璃碎裂 / 花屏一闪 / 内核异常
   - 全部可通过刷新恢复，不写入任何页面数据
   ============================================================ */
(() => {
  let CHANCE = 0.03;                       /* 每次载入 3%，约三十来页才遇上一次 */
  let COOLDOWN = 25 * 60 * 1000;           /* 两次之间至少隔 25 分钟 */
  const KEY = 'area372.glitch';
  const SKEY = 'area372.glitch.n';         /* 本次会话已触发次数 */

  try {
    const pf = JSON.parse(localStorage.getItem('area372.glitchpf') || '{}');
    if (pf && pf.on) {
      CHANCE = Math.min(1, Math.max(0.01, (parseInt(pf.rate, 10) || 30) / 100));
      COOLDOWN = 45 * 1000;
    } else {
      /* 普通模式：一个浏览器会话最多遇上 2 次，避免连续刷新反复撞见 */
      const n = parseInt(sessionStorage.getItem(SKEY) || '0', 10);
      if (n >= 2) return;
    }
  } catch (e) {}

  try {
    if (Math.random() > CHANCE) return;
    const last = parseInt(localStorage.getItem(KEY) || '0', 10);
    if (Date.now() - last < COOLDOWN) return;
    localStorage.setItem(KEY, String(Date.now()));
    try {
      const n = parseInt(sessionStorage.getItem(SKEY) || '0', 10);
      sessionStorage.setItem(SKEY, String(n + 1));
    } catch (e2) {}
  } catch (e) { return; }

  const CSS = `
  html.gx{overflow:hidden!important;height:100%!important}
  html.gx body{overflow:hidden!important;height:100%!important}
  html.gx-shake body{animation:gxJitter 2.4s steps(2,end) infinite}
  @keyframes gxJitter{
    0%,92%,100%{transform:none}
    93%{transform:translate(-3px,1px) skewX(.6deg)}
    95%{transform:translate(4px,-2px) skewX(-.8deg)}
    97%{transform:translate(-2px,2px)}
  }
  .gx-wrap{position:fixed;top:0;left:0;right:0;bottom:0;width:100%;height:100%;height:100dvh;
    z-index:99999;background:#07070a;display:flex;align-items:center;justify-content:center;padding:24px;
    font-family:var(--f-cn,system-ui);color:#dfe0dc;overflow:hidden}
  .gx-wrap::before{content:'';position:absolute;inset:0;pointer-events:none;
    background:repeating-linear-gradient(0deg,rgba(255,255,255,.045) 0 1px,transparent 1px 3px);
    mix-blend-mode:overlay}
  .gx-wrap::after{content:'';position:absolute;inset:-20%;pointer-events:none;
    background:radial-gradient(circle at 50% 45%,rgba(226,84,43,.16),transparent 62%)}
  .gx-box{position:relative;max-width:560px;text-align:center;line-height:1.9}
  .gx-box.boot{text-align:left}
  .gx-tag{font-family:var(--f-mono,monospace);font-size:9.5px;letter-spacing:.3em;color:#e2542b;
    margin-bottom:18px;text-transform:uppercase}
  .gx-t1{font-size:17px;letter-spacing:.02em;margin:0 0 6px;
    text-shadow:1.4px 0 rgba(226,84,43,.55),-1.4px 0 rgba(90,170,255,.42)}
  .gx-k{display:inline-block;animation:gxBlink 1.1s steps(1) infinite}
  @keyframes gxBlink{50%{opacity:.25}}
  .gx-t2{font-family:var(--f-mono,monospace);font-size:10.5px;letter-spacing:.18em;color:#6b6d68;margin:14px 0 0}
  .gx-line{height:1px;background:#1e1e22;margin:22px auto;width:min(320px,70%)}
  .gx-code{font-family:var(--f-mono,monospace);font-size:9.5px;letter-spacing:.1em;color:#4e504b;line-height:2}
  .gx-btag{color:#f0a500;font-family:var(--f-mono,monospace);font-size:10px;letter-spacing:.18em;margin-bottom:10px}
  .gx-btxt{font-size:12.5px;line-height:1.95;color:#b9b9b4;max-width:460px}
  .gx-btxt b{color:#e6e7e3}
  .gx-panic{position:relative;max-width:640px;text-align:left;font-family:var(--f-mono,monospace)}
  .gx-panic h4{margin:0 0 14px;font-size:13px;letter-spacing:.26em;color:#e2542b}
  .gx-panic pre{margin:0 0 18px;font-size:11.5px;line-height:1.85;color:#a9aaa5;white-space:pre-wrap}
  .gx-panic .hint{font-size:10.5px;letter-spacing:.16em;color:#6b6d68}
  /* 玻璃碎裂 */
  .gx-crack{position:fixed;inset:0;z-index:99998;pointer-events:none}
  .gx-crack svg{width:100%;height:100%;display:block}
  .gx-crack-tip{position:fixed;left:0;right:0;bottom:26px;z-index:99999;text-align:center;
    font-family:var(--f-mono,monospace);font-size:10px;letter-spacing:.22em;color:#8b8d88;
    pointer-events:none;text-shadow:0 0 8px #000}
  /* 花屏一闪 */
  .gx-tear{position:fixed;inset:0;z-index:99998;pointer-events:none;overflow:hidden;
    animation:gxTearFade 1.6s ease-out forwards}
  @keyframes gxTearFade{0%{opacity:1}80%{opacity:1}100%{opacity:0}}
  .gx-tear i{position:absolute;left:0;right:0;display:block;mix-blend-mode:screen}
  `;

  function style() {
    if (document.getElementById('gx-style')) return;
    const st = document.createElement('style');
    st.id = 'gx-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function fullscreen(html) {
    const wrap = document.createElement('div');
    wrap.className = 'gx-wrap';
    wrap.innerHTML = html;
    document.documentElement.classList.add('gx', 'gx-shake');
    document.documentElement.appendChild(wrap);
    return wrap;
  }

  /* ---------- 形态一：AIC-372 损坏 ---------- */
  function fxAic() {
    fullscreen(`
      <div class="gx-box">
        <div class="gx-tag">TERMINAL DAMAGE · 显示层损坏</div>
        <p class="gx-t1">AIC-372 路过了这里并不小心损坏了这里的网页 <span class="gx-k">(⋟﹏⋞)</span></p>
        <p class="gx-t2">（提示：刷新即可恢复）</p>
        <div class="gx-line"></div>
        <div class="gx-code">
          RENDER FRAME ·· CORRUPTED<br>
          SOURCE ·· AIC-372 / PASSING THROUGH<br>
          ACTION ·· RELOAD TO RESTORE
        </div>
      </div>`);
  }

  /* ---------- 形态二：载入失败 ---------- */
  function fxBoot() {
    fullscreen(`
      <div class="gx-box boot">
        <div class="gx-btag">载入时间异常 / LOADING STALLED</div>
        <div class="gx-btxt">
          终端脚本没有正常启动。<br>
          ・缓存与运行环境不匹配<br>
          ・AIC-372 在传输过程中丢失了部分数据包<br>
          ・档案分段校验未通过<br>
          <br>
          试试：下拉刷新，或清除缓存后重新载入。<br>
          <span style="color:#6b6d68">（这是彩蛋，刷新就好）</span>
        </div>
        <div class="gx-line"></div>
        <div class="gx-code">BOOT SEQUENCE ·· HALTED<br>FRAME ·· 0 / 12<br>ACTION ·· RELOAD</div>
      </div>`);
  }

  /* ---------- 形态三：玻璃碎裂 ---------- */
  function fxCrack() {
    style();
    const w = window.innerWidth, h = window.innerHeight;
    const cx = w * (0.3 + Math.random() * 0.4);
    const cy = h * (0.25 + Math.random() * 0.4);
    let paths = '';
    const spokes = 9 + Math.floor(Math.random() * 5);
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2 + Math.random() * 0.5;
      const len = (Math.max(w, h) * (0.35 + Math.random() * 0.7));
      let x = cx, y = cy, d = `M${cx.toFixed(1)} ${cy.toFixed(1)}`;
      const segs = 4 + Math.floor(Math.random() * 4);
      for (let k = 1; k <= segs; k++) {
        const r = (len / segs) * k;
        const jitter = (Math.random() - 0.5) * 26;
        x = cx + Math.cos(a) * r + jitter;
        y = cy + Math.sin(a) * r + jitter * 0.6;
        d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      paths += `<path d="${d}" stroke="rgba(230,235,240,.85)" stroke-width="${(1.6 / (1 + i % 3)).toFixed(2)}" fill="none"/>`;
      paths += `<path d="${d}" stroke="rgba(140,170,200,.35)" stroke-width="4" fill="none"/>`;
      /* 分叉 */
      if (Math.random() < 0.7) {
        const a2 = a + (Math.random() - 0.5) * 0.9;
        const r2 = len * (0.35 + Math.random() * 0.4);
        const x2 = cx + Math.cos(a2) * r2, y2 = cy + Math.sin(a2) * r2;
        paths += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}"
          stroke="rgba(220,228,235,.6)" stroke-width="1" fill="none"/>`;
      }
    }
    const svg = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
      <g opacity=".92">${paths}</g>
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="16" fill="rgba(255,255,255,.10)"/>
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4" fill="rgba(255,255,255,.55)"/>
    </svg>`;
    const layer = document.createElement('div');
    layer.className = 'gx-crack';
    layer.innerHTML = svg;
    document.documentElement.appendChild(layer);

    const tip = document.createElement('div');
    tip.className = 'gx-crack-tip';
    tip.textContent = '显示层受损 · 刷新可修复';
    document.documentElement.appendChild(tip);
  }

  /* ---------- 形态四：花屏一闪（1.6 秒后自动消失） ---------- */
  function fxTear() {
    style();
    const layer = document.createElement('div');
    layer.className = 'gx-tear';
    let inner = '';
    for (let i = 0; i < 26; i++) {
      const top = Math.random() * 100;
      const hgt = 0.4 + Math.random() * 3.2;
      const shift = (Math.random() - 0.5) * 40;
      const hue = Math.random();
      const col = hue < 0.5 ? 'rgba(226,84,43,.35)' : hue < 0.8 ? 'rgba(90,170,255,.32)' : 'rgba(255,255,255,.28)';
      inner += `<i style="top:${top.toFixed(2)}%;height:${hgt.toFixed(2)}%;
        background:${col};transform:translateX(${shift.toFixed(1)}px)"></i>`;
    }
    layer.innerHTML = inner;
    document.documentElement.appendChild(layer);
    document.documentElement.classList.add('gx-shake');
    setTimeout(() => {
      layer.remove();
      document.documentElement.classList.remove('gx-shake');
    }, 1700);
  }

  /* ---------- 形态五：内核异常 ---------- */
  function fxPanic() {
    fullscreen(`
      <div class="gx-panic">
        <h4>KERNEL PANIC · 内核异常</h4>
        <pre>*** STOP: 0x0000A1C3 (0x000000372, 0x00000000)

AIC-372 已停止响应。
最后一条日志：正在读取 档案 // AREA-372/IS-O1/...
内存分段 0x00C4 丢失，校验值不匹配。
该终止提示不属于任何已知终端版本。</pre>
        <div class="gx-code" style="margin-bottom:16px">
          MODULE ·· aic-372.core<br>
          STATE  ·· HALTED<br>
          UPTIME ·· ██:██:██
        </div>
        <div class="hint">按 F5 或下拉刷新重启终端</div>
      </div>`);
  }

  const FX = [
    { w: 22, fn: fxAic },     /* AIC-372 文案 */
    { w: 16, fn: fxBoot },    /* 载入失败 */
    { w: 18, fn: fxCrack },   /* 玻璃碎裂 */
    { w: 24, fn: fxTear },    /* 花屏一闪 */
    { w: 20, fn: fxPanic },   /* 内核异常 */
  ];

  function pick() {
    const total = FX.reduce((a, b) => a + b.w, 0);
    let r = Math.random() * total;
    for (const f of FX) {
      if (r < f.w) return f.fn;
      r -= f.w;
    }
    return fxAic;
  }

  function run() {
    style();
    /* AIC-372 的彩蛋只在描述里提过——给她加点存在感 */
    try {
      if (Math.random() < 0.05) {
        setTimeout(fxAic, 900);   /* 偶尔先正常，1 秒后再坏 */
        return;
      }
    } catch (e) {}
    pick()();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
/* ============================================================
   AREA-372 · 语音通话页（call.html）
   - 说话：browser speechSynthesis（系统中文音色）
   - 听话：MediaRecorder 录音 → 硅基流动 SenseVoice 转写
     （不使用 Web Speech API，鸿蒙上没有 Google 服务会直接失败）
   - 背景固定深海、光效固定光球、停顿固定适中
   ============================================================ */
(() => {
  if (document.body.dataset.page !== 'call') return;

  const CKEY = 'area372.call';
  const DEFAULT = { voice: '', asrKey: '', asr: 'on', interrupt: true, colloquial: true, rate: 1 };
  const ASR_URL = 'https://api.siliconflow.cn/v1/audio/transcriptions';
  const ASR_MODEL = 'FunAudioLLM/SenseVoiceSmall';

  const SYS = '你是「小E」，一个 16 岁的女孩，声音在通话里。' +
    '绝对不要承认自己是 AI 或程序；不要写任何括号动作或神态描写，只说你开口说的话；' +
    '口语、简短（不超过 40 字），不用列表、不用 markdown。';

  let cfg = load();
  let rec = null, chunks = [], recording = false, speaking = false, started = 0, timer = null;
  let el = {};

  function load() {
    try { return Object.assign({}, DEFAULT, JSON.parse(localStorage.getItem(CKEY) || '{}')); }
    catch (e) { return Object.assign({}, DEFAULT); }
  }
  function save() { try { localStorage.setItem(CKEY, JSON.stringify(cfg)); } catch (e) {} }

  function endpoint() {
    let ai = {};
    try { ai = JSON.parse(localStorage.getItem('area372.ai') || '{}'); } catch (e) {}
    const own = ai.mode === 'own' && ai.base && ai.key && ai.model;
    return {
      own,
      url: own ? ai.base + '/chat/completions' : 'https://text.pollinations.ai/openai',
      headers: own
        ? { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + ai.key }
        : { 'Content-Type': 'application/json' },
      model: own ? ai.model : 'openai',
      temp: own ? (ai.temp || 0.7) : undefined,
    };
  }

  async function ask(text) {
    const ep = endpoint();
    const body = {
      model: ep.model,
      messages: [
        { role: 'system', content: SYS + (cfg.colloquial ? '这次请用一句话口语回答。' : '') },
        { role: 'user', content: text },
      ],
    };
    if (ep.temp != null) body.temperature = ep.temp;
    try {
      const r = await fetch(ep.url, { method: 'POST', headers: ep.headers, body: JSON.stringify(body) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      return d?.choices?.[0]?.message?.content || '';
    } catch (e) { return ''; }
  }

  /* ---------- 语音合成 ---------- */
  function voices() {
    if (!('speechSynthesis' in window)) return [];
    return (speechSynthesis.getVoices() || []).filter(v => /zh|cmn|Chinese/i.test(v.lang + v.name));
  }
  function speak(text) {
    if (!('speechSynthesis' in window) || !text) return;
    try { speechSynthesis.cancel(); } catch (e) {}
    const u = new SpeechSynthesisUtterance(text);
    const list = voices();
    const pick = list.find(v => v.name === cfg.voice) || list[0];
    if (pick) u.voice = pick;
    u.lang = (pick && pick.lang) || 'zh-CN';
    u.rate = cfg.rate || 1;
    u.onstart = () => { speaking = true; if (el.fx) el.fx.classList.add('speaking'); };
    u.onend = () => { speaking = false; if (el.fx) el.fx.classList.remove('speaking'); };
    speechSynthesis.speak(u);
  }

  /* ---------- 录音 → 云端转写 ---------- */
  async function startRec() {
    if (!cfg.asrKey) { tip('需要先填硅基流动的 Key，才能用麦克风'); return false; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { tip('这台设备不支持录音'); return false; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm'
        : (MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : '');
      rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        if (blob.size < 1200) { tip('没录到声音'); setIdle(); return; }
        await transcribe(blob);
      };
      rec.start();
      recording = true;
      setState('rec');
      return true;
    } catch (e) {
      tip('麦克风打不开：' + (e && e.message ? e.message : '未知错误'));
      return false;
    }
  }

  function stopRec() {
    if (rec && recording) { recording = false; try { rec.stop(); } catch (e) {} }
  }

  async function transcribe(blob) {
    setState('asr');
    try {
      const fd = new FormData();
      const ext = (blob.type || '').includes('mp4') ? 'm4a' : 'webm';
      fd.append('file', blob, 'voice.' + ext);
      fd.append('model', ASR_MODEL);
      const r = await fetch(ASR_URL, {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + cfg.asrKey },
        body: fd,
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      const text = (d.text || '').trim();
      setIdle();
      if (!text) { tip('没听清，再说一次？'); return; }
      handleUser(text);
    } catch (e) {
      setIdle();
      tip('识别失败：' + (e && e.message ? e.message : '未知') + '（Key 是否正确？）');
    }
  }

  function setState(s) {
    if (!el.mic) return;
    el.mic.classList.toggle('on', s === 'rec');
    el.mic.classList.toggle('busy', s === 'asr');
    if (el.status) {
      el.status.textContent = s === 'rec' ? '● 正在听…（再点一下结束）'
        : s === 'asr' ? '识别中…' : '';
    }
  }
  function setIdle() { setState('idle'); }

  function tip(t) {
    if (el.status) el.status.textContent = t;
    setTimeout(() => { if (el.status && el.status.textContent === t) el.status.textContent = ''; }, 4200);
  }

  async function handleUser(text) {
    setYou(text);
    setHer('…');
    const reply = await ask(text);
    if (!reply) { setHer('信号断了…你再说一遍？'); return; }
    setHer(reply);
    speak(reply);
  }

  function setHer(t) { if (el.her) el.her.textContent = t; }
  function setYou(t) { if (el.you) el.you.textContent = t ? '你：' + t : ''; }

  /* ---------- 界面 ---------- */
  const CSS = `
  body[data-page="call"] .side,
  body[data-page="call"] .top { display:none !important }
  body[data-page="call"] .main { margin-left:0 !important; padding-top:0 !important }
  body[data-page="call"] { overflow:hidden; background:#07070a }
  .cvs{position:fixed;inset:0;z-index:400;display:flex;flex-direction:column;background:#07070a;
    color:#e8e9e5;font-family:var(--f-cn,system-ui);overflow:hidden}
  .cvs-bg{position:absolute;inset:0;z-index:0;pointer-events:none;
    background:radial-gradient(60% 45% at 50% 42%, rgba(58,104,178,.55), transparent 70%),
      radial-gradient(45% 35% at 42% 52%, rgba(28,58,120,.6), transparent 72%), #05060a}
  .cvs-top{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;
    padding:calc(14px + env(safe-area-inset-top)) 18px 10px;font-family:var(--f-mono,monospace);
    font-size:10px;letter-spacing:.18em;color:#8b8d88}
  .cvs-top .t b{color:#dfe0dc}
  .cvs-x{background:rgba(255,255,255,.06);border:0;color:#c9cac6;width:32px;height:32px;border-radius:50%;
    font-size:14px;cursor:pointer}
  .cvs-stage{position:relative;z-index:2;flex:1;display:flex;align-items:center;justify-content:center}
  .fx{position:relative;width:min(46vw,220px);aspect-ratio:1/1}
  .fx-orb{width:100%;height:100%;border-radius:50%;
    background:radial-gradient(circle at 50% 46%, #cfe4ff 0%, #6ba6ff 22%, #2a5cc4 46%, rgba(20,40,90,0) 72%);
    animation:orbPulse 3.4s ease-in-out infinite}
  @keyframes orbPulse{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(1.06);opacity:1}}
  .fx.speaking .fx-orb{animation-duration:1.1s}
  .cvs-sub{position:relative;z-index:2;padding:0 26px 8px;min-height:120px;display:flex;
    flex-direction:column;justify-content:flex-end;gap:8px;text-align:center}
  .cvs-her{font-size:17px;line-height:1.75;color:#eef1ec;min-height:1.75em}
  .cvs-you{font-size:12.5px;line-height:1.7;color:#7d9ec4}
  .cvs-status{position:relative;z-index:2;text-align:center;font-family:var(--f-mono,monospace);
    font-size:10.5px;letter-spacing:.12em;color:#7d9ec4;min-height:16px;padding:0 20px 6px}
  .cvs-ctrl{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;gap:22px;
    padding:8px 0 calc(22px + env(safe-area-inset-bottom))}
  .cvs-btn{width:52px;height:52px;border-radius:50%;border:1px solid #26262b;background:#111116;
    color:#c9cac6;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:.15s}
  .cvs-btn svg{width:20px;height:20px}
  .cvs-btn.hang{width:64px;height:64px;background:#c0392b;border-color:#c0392b;color:#fff}
  .cvs-btn.on{border-color:#e2542b;color:#e2542b;background:rgba(226,84,43,.16)}
  .cvs-btn.busy{border-color:#7d9ec4;color:#7d9ec4}
  .cvs-type{position:relative;z-index:2;display:flex;gap:8px;padding:0 18px 10px}
  .cvs-type input{flex:1;background:#121214;border:1px solid #26262a;border-radius:8px;color:#e6e7e3;
    font-family:inherit;font-size:13px;padding:10px 12px;outline:none}
  .cvs-type button{background:#e2542b;border:0;color:#0a0a0c;font-weight:700;font-size:12px;
    padding:0 16px;border-radius:8px;cursor:pointer}
  .cs-mask{position:fixed;inset:0;background:rgba(0,0,0,.6);opacity:0;pointer-events:none;transition:.2s;z-index:500}
  .cs-mask.on{opacity:1;pointer-events:auto}
  .cs-sheet{position:fixed;left:0;right:0;bottom:0;max-height:78vh;overflow-y:auto;z-index:501;
    background:#101013;border-radius:16px 16px 0 0;transform:translateY(100%);
    transition:transform .26s cubic-bezier(.16,1,.3,1);
    padding:10px 18px calc(20px + env(safe-area-inset-bottom));color:#dfe0dc}
  .cs-sheet.on{transform:translateY(0)}
  .cs-grab{width:38px;height:4px;border-radius:2px;background:#2e2e34;margin:6px auto 14px}
  .cs-title{font-size:15px;margin:0 0 16px}
  .cs-lab{display:block;font-size:11px;letter-spacing:.14em;color:#8b8d88;margin:0 0 10px}
  .cs-opt{display:flex;align-items:center;justify-content:space-between;padding:13px 14px;
    border:1px solid #1e1e24;border-radius:10px;background:#141419;margin-bottom:8px;cursor:pointer}
  .cs-opt .o-l{font-size:13px;color:#dcdcd7}
  .cs-opt .o-d{font-size:11px;color:#6b6d68;margin-top:3px;line-height:1.6}
  .cs-opt .o-v{font-size:12px;color:#8b8d88}
  .cs-sw{width:42px;height:23px;border-radius:12px;border:1px solid #2a2a30;background:#141418;
    position:relative;flex:0 0 42px;cursor:pointer;padding:0}
  .cs-sw i{position:absolute;top:2px;left:2px;width:17px;height:17px;border-radius:50%;background:#6b6d68;transition:.18s}
  .cs-sw.on{border-color:#e2542b;background:rgba(226,84,43,.18)}
  .cs-sw.on i{left:21px;background:#e2542b}
  .cs-note{font-size:11px;color:#5d5f5b;line-height:1.75;margin:2px 0 14px}
  .cs-in{width:100%;box-sizing:border-box;background:#121215;border:1px solid #26262a;border-radius:8px;
    color:#e6e7e3;font-family:var(--f-mono,monospace);font-size:11.5px;padding:11px;margin-bottom:8px}
  .cs-in:focus{outline:none;border-color:#4a4a50}
  `;

  function build() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const wrap = document.createElement('div');
    wrap.className = 'cvs';
    wrap.innerHTML = `
      <div class="cvs-bg"></div>
      <div class="cvs-top">
        <span class="t">通话中 · <b id="cvsTime">00:00</b></span>
        <button class="cvs-x" id="cvsX">✕</button>
      </div>
      <div class="cvs-stage"><div class="fx" id="cvsFx"><div class="fx-orb"></div></div></div>
      <div class="cvs-sub">
        <div class="cvs-her" id="cvsHer">…</div>
        <div class="cvs-you" id="cvsYou"></div>
      </div>
      <div class="cvs-status" id="cvsStatus"></div>
      <div class="cvs-type">
        <input id="cvsInput" placeholder="也可以打字说">
        <button id="cvsSend">发送</button>
      </div>
      <div class="cvs-ctrl">
        <button class="cvs-btn" id="cvsMic" title="按住说话">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>
        </button>
        <button class="cvs-btn hang" id="cvsHang" title="挂断">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M4 14c5-4 11-4 16 0"/><path d="M4 14l-1 3 4 1 1-3"/><path d="M20 14l1 3-4 1-1-3"/></svg>
        </button>
        <button class="cvs-btn" id="cvsSet" title="通话设置">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <circle cx="12" cy="12" r="3"/>
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>
        </button>
      </div>

      <div class="cs-mask" id="csMask"></div>
      <div class="cs-sheet" id="csSheet">
        <div class="cs-grab"></div>
        <h3 class="cs-title">通话设置</h3>

        <span class="cs-lab">她的声音</span>
        <div class="cs-opt" id="csVoiceOpt">
          <div><div class="o-l" id="csVoiceName">系统默认</div><div class="o-d">点一下轮换设备里的中文音色</div></div>
          <span class="o-v">切换 ›</span>
        </div>
        <div class="cs-opt" id="csTestOpt">
          <div><div class="o-l">试听</div><div class="o-d">听听当前音色</div></div>
          <span class="o-v">播放 ›</span>
        </div>

        <span class="cs-lab" style="margin-top:18px">说话识别</span>
        <div class="cs-opt" id="csAsrOpt">
          <div><div class="o-l">麦克风识别</div><div class="o-d">录音后交给硅基流动转写，需要填下面的 Key</div></div>
          <button class="cs-sw" id="csAsrSw"><i></i></button>
        </div>
        <input class="cs-in" id="csAsrKey" placeholder="硅基流动 API Key（sk-...）">
        <p class="cs-note">不填 Key 就只能打字说话。Key 只存在这台设备上。</p>

        <span class="cs-lab" style="margin-top:18px">通话行为</span>
        <div class="cs-opt">
          <div><div class="o-l">插话打断</div><div class="o-d">你一开口，她先停下来听</div></div>
          <button class="cs-sw" id="csIntSw"><i></i></button>
        </div>
        <div class="cs-opt">
          <div><div class="o-l">口语回答</div><div class="o-d">让她说短句，别像写论文</div></div>
          <button class="cs-sw" id="csColSw"><i></i></button>
        </div>
      </div>`;
    document.body.appendChild(wrap);

    el = {
      wrap,
      fx: wrap.querySelector('#cvsFx'),
      her: wrap.querySelector('#cvsHer'),
      you: wrap.querySelector('#cvsYou'),
      status: wrap.querySelector('#cvsStatus'),
      input: wrap.querySelector('#cvsInput'),
      mic: wrap.querySelector('#cvsMic'),
      sheet: wrap.querySelector('#csSheet'),
      mask: wrap.querySelector('#csMask'),
    };

    wrap.querySelector('#cvsX').addEventListener('click', leave);
    wrap.querySelector('#cvsHang').addEventListener('click', leave);
    wrap.querySelector('#cvsSet').addEventListener('click', openSheet);
    wrap.querySelector('#csMask').addEventListener('click', closeSheet);
    wrap.querySelector('#cvsSend').addEventListener('click', () => {
      const v = (el.input.value || '').trim();
      if (!v) return;
      el.input.value = '';
      handleUser(v);
    });
    wrap.querySelector('#cvsInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); wrap.querySelector('#cvsSend').click(); }
    });
    el.mic.addEventListener('click', () => {
      if (recording) stopRec();
      else startRec();
    });

    bindSheet();
    if (window.AREA_L10N) window.AREA_L10N(wrap);

    timer = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000);
      const p = n => String(n).padStart(2, '0');
      const t = document.getElementById('cvsTime');
      if (t) t.textContent = p(Math.floor(s / 60)) + ':' + p(s % 60);
    }, 1000);

    setTimeout(() => { setHer('喂？……能听见吗？'); speak('喂？能听见吗？'); }, 600);
  }

  function openSheet() { el.sheet.classList.add('on'); el.mask.classList.add('on'); }
  function closeSheet() { el.sheet.classList.remove('on'); el.mask.classList.remove('on'); }

  function bindSheet() {
    const vn = el.sheet.querySelector('#csVoiceName');
    const paintVoice = () => { if (vn) vn.textContent = cfg.voice || (voices()[0] ? voices()[0].name : '系统默认'); };
    paintVoice();
    if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = paintVoice;

    el.sheet.querySelector('#csVoiceOpt').addEventListener('click', () => {
      const vs = voices();
      if (!vs.length) { tip('这台设备没有中文音色'); return; }
      const i = vs.findIndex(v => v.name === cfg.voice);
      cfg.voice = vs[(i + 1) % vs.length].name; save(); paintVoice();
    });
    el.sheet.querySelector('#csTestOpt').addEventListener('click', () => {
      speak('你好，我是小E。这样说话听得清吗？');
    });

    const asrSw = el.sheet.querySelector('#csAsrSw');
    const asrKey = el.sheet.querySelector('#csAsrKey');
    asrSw.classList.toggle('on', cfg.asr === 'on');
    asrKey.value = cfg.asrKey || '';
    asrSw.addEventListener('click', () => {
      cfg.asr = cfg.asr === 'on' ? 'off' : 'on'; save();
      asrSw.classList.toggle('on', cfg.asr === 'on');
    });
    asrKey.addEventListener('input', () => { cfg.asrKey = asrKey.value.trim(); save(); });

    const intSw = el.sheet.querySelector('#csIntSw');
    const colSw = el.sheet.querySelector('#csColSw');
    intSw.classList.toggle('on', !!cfg.interrupt);
    colSw.classList.toggle('on', !!cfg.colloquial);
    intSw.addEventListener('click', () => { cfg.interrupt = !cfg.interrupt; save(); intSw.classList.toggle('on', cfg.interrupt); });
    colSw.addEventListener('click', () => { cfg.colloquial = !cfg.colloquial; save(); colSw.classList.toggle('on', cfg.colloquial); });
  }

  function leave() {
    if (timer) clearInterval(timer);
    stopRec();
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {}
    location.href = 'home.html';
  }

  function isDev() {
    try { return !!(typeof AREA !== 'undefined' && AREA.hasAnyGrant && AREA.hasAnyGrant()); }
    catch (e) { return false; }
  }

  /* 非开发者打开 call.html：直接挡在门外 */
  function gate() {
    const st = document.createElement('style');
    st.textContent = `
    body[data-page="call"] .side, body[data-page="call"] .top{display:none!important}
    body[data-page="call"] .main{margin-left:0!important;padding-top:0!important}
    .cl-gate{position:fixed;inset:0;background:#07070a;display:flex;align-items:center;justify-content:center;
      padding:24px;z-index:400;font-family:var(--f-cn,system-ui);color:#dfe0dc}
    .cl-box{max-width:420px;text-align:center;line-height:1.9}
    .cl-tag{font-family:var(--f-mono,monospace);font-size:9.5px;letter-spacing:.3em;color:#e2542b;margin-bottom:16px}
    .cl-t{font-size:15px;margin:0 0 10px}
    .cl-d{font-size:12.5px;color:#8b8d88;margin:0 0 22px}
    .cl-a{display:inline-block;padding:11px 22px;border:1px solid #2a2a30;border-radius:8px;
      color:#c9cac6;text-decoration:none;font-size:12.5px}
    .cl-a:hover{border-color:#e2542b;color:#e2542b}`;
    document.head.appendChild(st);
    const box = document.createElement('div');
    box.className = 'cl-gate';
    box.innerHTML = `<div class="cl-box">
      <div class="cl-tag">DEVELOPER ONLY</div>
      <p class="cl-t">语音通话 · 未授权</p>
      <p class="cl-d">这是开发者测试中的功能，需要授权指令会话才能进入。<br>普通身份请继续使用文字对话。</p>
      <a class="cl-a" href="home.html">返回终端</a>
    </div>`;
    document.body.appendChild(box);
  }

  function boot() {
    if (!isDev()) { gate(); return; }
    started = Date.now();
    build();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
/* ============================================================
   AREA-372 · 页内终端（手机可用）
   - 入口：顶栏 `>` 按钮（仅开发者可见）
   - 指令：help / whoami / status / scp(682) / omega1 / veil
           / slogan / sudo / grant / logout / clear
   - 与浏览器控制台的 area372.* 同源同义
   ============================================================ */
(() => {
  const isDev = () => {
    try { return !!(typeof AREA !== 'undefined' && AREA.hasAnyGrant && AREA.hasAnyGrant()); }
    catch (e) { return false; }
  };
  if (!isDev()) return;

  const CSS = `
  .tm-mask{position:fixed;inset:0;background:rgba(0,0,0,.55);opacity:0;pointer-events:none;
    transition:.2s;z-index:9200}
  .tm-mask.on{opacity:1;pointer-events:auto}
  .tm-box{position:fixed;left:50%;top:50%;transform:translate(-50%,-48%) scale(.98);
    width:min(560px,calc(100vw - 24px));height:min(70vh,560px);display:flex;flex-direction:column;
    background:#08080a;border:1px solid #24242a;border-radius:10px;z-index:9201;opacity:0;
    pointer-events:none;transition:.22s;font-family:var(--f-mono,monospace);color:#c9cac6;
    box-shadow:0 24px 70px rgba(0,0,0,.7)}
  .tm-box.on{opacity:1;pointer-events:auto;transform:translate(-50%,-50%) scale(1)}
  .tm-head{display:flex;align-items:center;gap:10px;padding:11px 14px;border-bottom:1px solid #1c1c1f;
    font-size:10px;letter-spacing:.2em;color:#8b8d88}
  .tm-head b{color:#e2542b;font-weight:600}
  .tm-x{margin-left:auto;background:none;border:0;color:#6b6d68;font-size:14px;cursor:pointer;padding:2px 6px}
  .tm-x:hover{color:#e2542b}
  .tm-log{flex:1;overflow-y:auto;padding:12px 14px;font-size:11.5px;line-height:1.85;white-space:pre-wrap;
    word-break:break-word}
  .tm-log .ok{color:#7fb07f}
  .tm-log .warn{color:#c98a3a}
  .tm-log .err{color:#e2542b}
  .tm-log .dim{color:#6b6d68}
  .tm-log .cmd{color:#e7e7e3}
  .tm-in{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #1c1c1f;align-items:center}
  .tm-in span{color:#e2542b;font-size:12px}
  .tm-in input{flex:1;background:transparent;border:0;outline:none;color:#e6e7e3;
    font-family:inherit;font-size:12px;padding:6px 0}
  .tm-in button{background:#141419;border:1px solid #26262a;color:#c9cac6;font-family:inherit;
    font-size:11px;padding:6px 12px;border-radius:5px;cursor:pointer}
  .tm-in button:hover{border-color:#e2542b;color:#e2542b}
  `;

  let built = false, box, mask, logEl, inp;

  function line(text, cls) {
    const d = document.createElement('div');
    if (cls) d.className = cls;
    d.textContent = text;
    logEl.appendChild(d);
    logEl.scrollTop = logEl.scrollHeight;
  }
  const out = (t) => line(t, '');
  const ok = (t) => line(t, 'ok');
  const warn = (t) => line(t, 'warn');
  const err = (t) => line(t, 'err');
  const dim = (t) => line(t, 'dim');

  function build() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    mask = document.createElement('div'); mask.className = 'tm-mask';
    box = document.createElement('div'); box.className = 'tm-box';
    box.innerHTML = `
      <div class="tm-head"><b>AREA-372</b><span>页内终端 · 开发者</span>
        <button class="tm-x" id="tmX">✕</button></div>
      <div class="tm-log" id="tmLog"></div>
      <div class="tm-in"><span>&gt;</span>
        <input id="tmInput" autocomplete="off" spellcheck="false" placeholder="输入指令，如 status()">
        <button id="tmRun">执行</button></div>`;
    document.body.appendChild(mask);
    document.body.appendChild(box);
    logEl = box.querySelector('#tmLog');
    inp = box.querySelector('#tmInput');

    box.querySelector('#tmX').addEventListener('click', close);
    mask.addEventListener('click', close);
    box.querySelector('#tmRun').addEventListener('click', run);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });

    boot();
    built = true;
    if (window.AREA_L10N) window.AREA_L10N(box);
  }

  function open() {
    build();
    requestAnimationFrame(() => { mask.classList.add('on'); box.classList.add('on'); });
    setTimeout(() => inp && inp.focus(), 260);
  }
  function close() {
    if (!box) return;
    mask.classList.remove('on'); box.classList.remove('on');
  }

  function boot() {
    dim('AREA-372 TERMINAL · page console');
    dim('输入 help() 查看指令。');
  }

  function run() {
    const raw = (inp.value || '').trim();
    if (!raw) return;
    inp.value = '';
    line('> ' + raw, 'cmd');
    exec(raw);
  }

  async function exec(raw) {
    const name = raw.replace(/\(\)$/, '').replace(/\(([^)]*)\)$/, '').trim();
    const arg = (raw.match(/\(([^)]*)\)/) || [])[1];
    const sess = (() => { try { return AREA.getSession() || {}; } catch (e) { return {}; } })();

    switch (name) {
      case 'help':
        out('可用指令');
        ok('  help()            列出指令');
        ok('  whoami()          当前会话');
        ok('  status()          设施状态');
        ok('  scp(682)          打开项目档案');
        ok('  omega1()          内部调查卷宗');
        ok('  veil()            关于 SCP-vein-572');
        ok('  slogan()          设施标语');
        ok('  sudo()            提权尝试');
        ok('  grant()           永久授权状态');
        ok('  logout()          结束会话');
        ok('  clear()           清屏');
        break;

      case 'whoami':
        out('身份：' + (sess.display || '未登记'));
        out('部门：' + (sess.dept || '—'));
        out('许可：' + (sess.clearanceLabel || ('L-' + (sess.clearance ?? '?'))));
        out('阵营：' + (sess.faction || '—'));
        break;

      case 'status':
        try {
          const site = await AREA.load('site');
          out('AREA-372 · ' + site.site.statusZh);
          out('  标语  ' + site.site.slogan);
          out('  构建  ' + site.site.build);
          out('  许可等级  ' + (sess.clearance ?? '?'));
          out('  在押项目  19 / 登记 21');
          out('  未结调查  Omega-1 · IS-O1');
          warn('  注意：全站处于失效状态，档案仅部分可用。');
        } catch (e) { err('读取失败：' + e.message); }
        break;

      case 'scp': {
        if (!arg) { err('用法：scp(682)'); break; }
        const id = 'SCP-' + String(arg).replace(/^scp-?/i, '');
        try {
          const d = await AREA.load('scp');
          let found = null;
          d.groups.forEach(g => g.items.forEach(i => { if (i.id === id) found = i; }));
          if (!found) { warn(id + ' 不在本站登记表中。'); break; }
          ok(id + ' · ' + found.zh + ' / ' + found.en);
          out('  等级  ' + found.cls);
          out('  措施  ' + found.measure);
          out('  风险  ' + found.risk);
          if (found.note) dim('  备注  ' + found.note);
        } catch (e) { err('读取失败：' + e.message); }
        break;
      }

      case 'omega1':
        if ((sess.clearance ?? 0) < 5) { err('权限不足：需要 5 级或以上。'); break; }
        ok('AREA-372/IS-O1/FINAL-SUBMISSION-01');
        out('  状态  已解密（站点管理链屏蔽已解除）');
        out('  摘要  14 份附件 · 7 组异常 · 1 份呈交主报告');
        dim('  详情请到「内部调查」页面查看。');
        break;

      case 'veil':
        ok('SCP-vein-572 · 核心异常');
        out('  贯穿塔卡尔矿洞深层的异常矿脉网络，效应包括局部现实偏移。');
        out('  收容目标：维持原位稳定并限制扩散，而非搬运或开采。');
        warn('  抑制系统上游依赖仍未完成分离。');
        break;

      case 'slogan':
        try {
          const s = await AREA.load('site');
          out(s.site.slogan);
          dim(s.site.sloganEn);
        } catch (e) { err('读取失败'); }
        break;

      case 'sudo':
        err('sudo: 权限提升被拒绝。');
        dim('本会话不计入站点管理链审计。');
        break;

      case 'grant':
        out('永久授权：' + (isDev() ? '有效' : '无'));
        try { out('类型：' + (AREA.grantKind ? (AREA.grantKind() || '—') : '—')); } catch (e) {}
        break;

      case 'logout':
        warn('正在结束会话…');
        setTimeout(() => { try { AREA.clearSession(); } catch (e) {} location.href = 'index.html'; }, 600);
        break;

      case 'clear':
        logEl.innerHTML = '';
        boot();
        break;

      case '':
        break;

      default:
        err('未知指令：' + raw);
        dim('输入 help() 查看可用指令。');
    }
  }

  /* 顶栏入口 */
  function mountButton() {
    const tools = document.querySelector('.top-tools');
    if (!tools || document.getElementById('termBtn')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'top-tool';
    b.id = 'termBtn';
    b.title = '终端';
    b.setAttribute('aria-label', '终端');
    b.textContent = '>';
    b.addEventListener('click', open);
    tools.appendChild(b);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(mountButton, 400));
  } else {
    setTimeout(mountButton, 400);
  }
})();
/* ============================================================
   AREA-372 · 阵营皮肤系统
   登录身份不同 → 整套外壳换一套：品牌区、导航术语、首页措辞、背景纹理
   SCP 阵营保持原样；访客与两个开发者账户不受影响
   ============================================================ */
(() => {
  if (document.body.dataset.page === 'call') return;

  const SKIN = {
    goc: {
      mark: 'GOC', brand: 'GOC · HEOF', sub: 'Global Occult Coalition',
      hero: ['全球超自然联盟', '危险环境作战部队 · 塔卡尔派遣组'],
      motto: '以现实为战场。', mottoEn: 'REALITY IS THE BATTLEFIELD.',
      status: ['授权 未启用', '目标 1 处', '评估 进行中'],
      nav: {
        overview: ['联盟评估', 'ASSESSMENT'], scp: ['目标清单', 'TARGETS'],
        incidents: ['交战记录', 'ENGAGEMENTS'], daily: ['行动日志', 'OPS LOG'],
        tuc: ['作战部队', 'UNITS'], corruption: ['摧毁授权', 'TERMINATION'],
        finale: ['设施裁决', 'VERDICT']
      }
    },
      en: {
        hero: ['Global Occult Coalition', 'Hazardous Environment Operations Force · Takal Detachment'],
        motto: 'Reality is the battlefield.', mottoEn: 'REALITY IS THE BATTLEFIELD.',
        status: ['AUTHORISATION PENDING', 'TARGETS 1', 'ASSESSMENT ONGOING'],
        nav: { overview:['Assessment','ASSESSMENT'], scp:['Target List','TARGETS'],
               incidents:['Engagements','ENGAGEMENTS'], daily:['Operations Log','OPS LOG'],
               tuc:['Combat Units','UNITS'], corruption:['Termination Authority','TERMINATION'],
               finale:['Facility Verdict','VERDICT'] }
      },
    uiu: {
      mark: 'UIU', brand: 'UIU · FIELD', sub: 'Unusual Incidents Unit',
      hero: ['特异事故处', '外勤办公室 · 现场记录'],
      motto: '先记录，再解释。', mottoEn: 'RECORD FIRST, EXPLAIN LATER.',
      status: ['案件 未结', '证物 封存', '监听 进行中'],
      nav: {
        overview: ['案件总览', 'CASE OVERVIEW'], scp: ['涉案对象', 'SUBJECTS'],
        incidents: ['事件记录', 'INCIDENTS'], daily: ['监听日志', 'WIRETAP'],
        tuc: ['协作单位', 'LIAISON'], corruption: ['内部审查', 'AUDIT'],
        finale: ['风险评估', 'ASSESSMENT']
      }
    },
      en: {
        hero: ['Unusual Incidents Unit', 'Field Office · On-site Records'],
        motto: 'Record first, explain later.', mottoEn: 'RECORD FIRST, EXPLAIN LATER.',
        status: ['CASES OPEN', 'EVIDENCE SEALED', 'WIRETAP ACTIVE'],
        nav: { overview:['Case Overview','CASE OVERVIEW'], scp:['Subjects','SUBJECTS'],
               incidents:['Incidents','INCIDENTS'], daily:['Wiretap Log','WIRETAP'],
               tuc:['Liaison Units','LIAISON'], corruption:['Internal Audit','AUDIT'],
               finale:['Risk Assessment','ASSESSMENT'] }
      },
    ci: {
      mark: 'Δ', brand: 'CHAOS INSURGENCY', sub: 'Delta Command',
      hero: ['混沌分裂者', '德尔塔指挥部 · 侵入部队'],
      motto: '拿走一切，留下火。', mottoEn: 'TAKE EVERYTHING. LEAVE FIRE.',
      status: ['行动 进行中', '战果 清点中', '撤退通道 已确认'],
      nav: {
        overview: ['目标概况', 'TARGET'], scp: ['抢夺目标', 'ACQUISITION'],
        incidents: ['行动记录', 'RAIDS'], daily: ['赃物清单', 'MANIFEST'],
        tuc: ['雇佣队伍', 'CREWS'], corruption: ['内部分账', 'SPOILS'],
        finale: ['变现评估', 'VALUATION']
      }
    },
      en: {
        hero: ['Chaos Insurgency', 'Delta Command · Breach Element'],
        motto: 'Take everything. Leave fire.', mottoEn: 'TAKE EVERYTHING. LEAVE FIRE.',
        status: ['OPERATION ACTIVE', 'SPOILS COUNTING', 'EXFIL CONFIRMED'],
        nav: { overview:['Target Profile','TARGET'], scp:['Acquisition','ACQUISITION'],
               incidents:['Raids','RAIDS'], daily:['Manifest','MANIFEST'],
               tuc:['Hired Crews','CREWS'], corruption:['Spoils Split','SPOILS'],
               finale:['Valuation','VALUATION'] }
      },
    sh: {
      mark: 'SH', brand: 'SERPENT’S HAND', sub: 'Wanderers’ Library',
      hero: ['蛇之手', '被放逐者图书馆 · 塔卡尔支线'],
      motto: '书属于所有人。', mottoEn: 'THE LIBRARY BELONGS TO ALL.',
      status: ['门径 稳定', '待营救 若干', '馆藏 已登记'],
      nav: {
        overview: ['图书馆索引', 'INDEX'], scp: ['被囚者名录', 'THE IMPRISONED'],
        incidents: ['营救记录', 'RESCUES'], daily: ['巡游日志', 'DRIFT'],
        tuc: ['同行者', 'FELLOWS'], corruption: ['放逐档案', 'EXILE'],
        finale: ['门径评估', 'PORTALS']
      }
    },
      en: {
        hero: ['Serpent’s Hand', 'Wanderers’ Library · Takal Branch'],
        motto: 'The Library belongs to all.', mottoEn: 'THE LIBRARY BELONGS TO ALL.',
        status: ['PORTALS STABLE', 'TO RESCUE MANY', 'COLLECTION LOGGED'],
        nav: { overview:['Library Index','INDEX'], scp:['The Imprisoned','THE IMPRISONED'],
               incidents:['Rescues','RESCUES'], daily:['Drift Log','DRIFT'],
               tuc:['Fellows','FELLOWS'], corruption:['Exile Records','EXILE'],
               finale:['Portal Survey','PORTALS'] }
      },
    cotsk: {
      mark: '✚', brand: 'COTSK', sub: 'Children of the Scarlet King',
      hero: ['深红王之子', '仪式核心 · 第三阶段'],
      motto: '血会找到路。', mottoEn: 'BLOOD FINDS A WAY.',
      status: ['血契 已签订', '仪式 推进中', '降临 待定'],
      nav: {
        overview: ['仪式进度', 'RITUAL'], scp: ['祭品名录', 'OFFERINGS'],
        incidents: ['低语记录', 'WHISPERS'], daily: ['血契', 'COVENANT'],
        tuc: ['战斗序列', 'WARBAND'], corruption: ['异端审判', 'HERESY'],
        finale: ['降临评估', 'ADVENT']
      }
    },
      en: {
        hero: ['Children of the Scarlet King', 'Ritual Core · Third Stage'],
        motto: 'Blood finds a way.', mottoEn: 'BLOOD FINDS A WAY.',
        status: ['COVENANT SIGNED', 'RITUAL ADVANCING', 'ADVENT PENDING'],
        nav: { overview:['Ritual Progress','RITUAL'], scp:['Offerings','OFFERINGS'],
               incidents:['Whisper Records','WHISPERS'], daily:['Covenant','COVENANT'],
               tuc:['Warband','WARBAND'], corruption:['Heresy Trial','HERESY'],
               finale:['Advent Assessment','ADVENT'] }
      },
    ar: {
      mark: 'AR', brand: 'ANDERSON ROBOTICS', sub: 'Asset Recovery',
      hero: ['安德森机器人', '回收小组 · 现场作业'],
      motto: '本机不属于你。', mottoEn: 'THIS UNIT IS NOT YOUR PROPERTY.',
      status: ['合约 生效中', '待回收 3 件', '客户 保密'],
      nav: {
        overview: ['客户档案', 'CLIENTS'], scp: ['资产清单', 'ASSETS'],
        incidents: ['回收记录', 'RECOVERIES'], daily: ['维护工单', 'SERVICE'],
        tuc: ['安保合约', 'CONTRACTS'], corruption: ['违约记录', 'BREACH'],
        finale: ['风险估价', 'VALUATION']
      }
    },
      en: {
        hero: ['Anderson Robotics', 'Asset Recovery Unit · Field Operations'],
        motto: 'This unit is not your property.', mottoEn: 'THIS UNIT IS NOT YOUR PROPERTY.',
        status: ['CONTRACT ACTIVE', 'ASSETS OUTSTANDING 3', 'CLIENT CONFIDENTIAL'],
        nav: { overview:['Client Files','CLIENTS'], scp:['Asset List','ASSETS'],
               incidents:['Recovery Log','RECOVERIES'], daily:['Service Orders','SERVICE'],
               tuc:['Security Contracts','CONTRACTS'], corruption:['Breach Record','BREACH'],
               finale:['Risk Valuation','VALUATION'] }
      },
    grup: {
      mark: 'P', brand: 'GRU-P / SECTION P', sub: 'Psychotronics Division',
      hero: ['P 部门', '心理电子战 · 现地小组'],
      motto: '按密码本行动。', mottoEn: 'OPERATE BY THE CODEBOOK.',
      status: ['密码本 第 3 页', '掩护 有效', '联络 中断'],
      nav: {
        overview: ['行动简报', 'BRIEF'], scp: ['目标名录', 'TARGETS'],
        incidents: ['接触记录', 'CONTACTS'], daily: ['密码本', 'CODEBOOK'],
        tuc: ['P 部门分队', 'SECTION P'], corruption: ['内部清洗', 'PURGE'],
        finale: ['威胁评级', 'THREAT']
      }
    },
      en: {
        hero: ['GRU-P · Section P', 'Psychotronics Division · Field Team'],
        motto: 'Operate by the codebook.', mottoEn: 'OPERATE BY THE CODEBOOK.',
        status: ['CODEBOOK PAGE 3', 'COVER INTACT', 'CONTACT LOST'],
        nav: { overview:['Briefing','BRIEF'], scp:['Target Register','TARGETS'],
               incidents:['Contacts','CONTACTS'], daily:['Codebook','CODEBOOK'],
               tuc:['Section P Units','SECTION P'], corruption:['Internal Purge','PURGE'],
               finale:['Threat Rating','THREAT'] }
      },
    skp: {
      mark: 'SKP', brand: 'SKP · GROUP C', sub: 'Otherworld Expedition',
      hero: ['异界探险队 · C 组', '晶体回收作业'],
      motto: '带回来，或者别回来。', mottoEn: 'BRING IT BACK, OR DON’T.',
      status: ['晶体 7 / 12', '黑箱 未应答', '裂隙 稳定'],
      nav: {
        overview: ['晶体清单', 'CRYSTALS'], scp: ['未知样本', 'SAMPLES'],
        incidents: ['探险记录', 'EXPEDITIONS'], daily: ['黑箱状态', 'BLACK BOX'],
        tuc: ['探险队', 'CREW'], corruption: ['失联名单', 'MISSING'],
        finale: ['裂隙评估', 'RIFT']
      }
    },
      en: {
        hero: ['Otherworld Expedition · Group C', 'Crystal Recovery Operation'],
        motto: 'Bring it back, or don’t.', mottoEn: 'BRING IT BACK, OR DON’T.',
        status: ['CRYSTALS 7 / 12', 'BLACK BOX SILENT', 'RIFT STABLE'],
        nav: { overview:['Crystal Manifest','CRYSTALS'], scp:['Unknown Samples','SAMPLES'],
               incidents:['Expedition Log','EXPEDITIONS'], daily:['Black Box','BLACK BOX'],
               tuc:['Crew','CREW'], corruption:['Missing Roster','MISSING'],
               finale:['Rift Survey','RIFT'] }
      },
    unreg: {
      mark: '?', brand: 'UNREGISTERED', sub: 'No Personnel Record',
      hero: ['未登记', '无人员记录 · 无权限等级'],
      motto: '——', mottoEn: '——',
      status: ['记录 缺失', '来源 不明'],
      nav: {
        overview: ['记录', 'RECORD'], scp: ['对象', 'SUBJECT'],
        incidents: ['片段', 'FRAGMENTS'], daily: ['—', '—'],
        tuc: ['—', '—'], corruption: ['—', '—'], finale: ['—', '—']
      }
    },
      en: {
        hero: ['Unregistered', 'No personnel record · no clearance'],
        motto: '——', mottoEn: '——',
        status: ['RECORDS MISSING', 'ORIGIN UNKNOWN'],
        nav: { overview:['Record','RECORD'], scp:['Subject','SUBJECT'],
               incidents:['Fragments','FRAGMENTS'], daily:['—','—'],
               tuc:['—','—'], corruption:['—','—'], finale:['—','—'] }
      }
  };

  function apply() {
    let sess = null;
    try { sess = AREA.getSession(); } catch (e) { return; }
    if (!sess || !sess.faction) return;

    /* 开发者会话（授权指令 / 落子）与访客：保持原样，不套阵营皮肤 */
    const devSession = sess.id === '__grant__' || sess.id === '__luozi__' ||
                       sess.loadout === 'grant' || sess.loadout === 'luozi' ||
                       sess.grant === true;
    if (devSession) {
      delete document.body.dataset.faction;
      return;
    }

    const f = sess.faction;
    const raw = SKIN[f];
    const ENMODE = (() => { try { return AREA.getLang() === 'en'; } catch (e) { return false; } })();
    const skin = (raw && ENMODE && raw.en) ? Object.assign({}, raw, raw.en) : raw;
    document.body.dataset.faction = f;
    if (!skin) return;                     /* SCP 保持原样 */

    /* 1) 侧栏品牌 */
    const brand = document.querySelector('.side-brand');
    if (brand) {
      const t = brand.querySelector('.side-brand-t');
      const mk = brand.querySelector('.mark') || brand.querySelector('svg');
      if (t) {
        const b = t.querySelector('b');
        const s = t.querySelector('span');
        if (b) b.textContent = skin.brand;
        if (s) s.textContent = skin.sub;
      }
      if (mk) {
        mk.outerHTML = `<span class="skin-mark">${skin.mark}</span>`;
      }
    }

    /* 2) 导航术语 */
    document.querySelectorAll('.nav-item').forEach(a => {
      const id = (a.getAttribute('href') || '').split('?')[0].replace('.html', '');
      const m = skin.nav[id];
      if (!m) return;
      const t = a.querySelector('.t'), e = a.querySelector('.e');
      if (t) t.textContent = m[0];
      if (e) e.textContent = m[1];
    });

    /* 3) 顶栏标题：加上阵营前缀 */
    const topId = document.querySelector('.top-id');
    if (topId && f !== 'scp') {
      const cr = topId.querySelector('.cr');
      if (cr) cr.textContent = skin.mark;
    }

    /* 4) 首页 Hero */
    const hk = document.querySelector('.hero .hk');
    const h1 = document.querySelector('.hero h1');
    const hc = document.querySelector('.hero .hc');
    const sl = document.querySelector('.hero-slogan');
    if (h1 && skin.hero) {
      h1.textContent = skin.hero[0];
      if (hc) hc.textContent = skin.hero[1];
      if (sl) sl.innerHTML = `${skin.motto}<em>${skin.mottoEn}</em>`;
      if (hk) hk.textContent = skin.brand + ' · ' + skin.sub.toUpperCase();
    }
    if (window.AREA_L10N) window.AREA_L10N(document.body);

    /* 5) 首页状态条措辞 */
    const hs = document.querySelector('.hero .hs');
    if (hs && skin.status) {
      hs.innerHTML = skin.status.map((s, i) => {
        const [k, v] = s.split(' ');
        return `<span>${k} <b>${s.slice(k.length).trim()}</b></span>`;
      }).join('');
    }
  }

  /* shell 是异步构建的，轮询等到侧栏出现再应用 */
  let tries = 0;
  const timer = setInterval(() => {
    tries++;
    if (document.querySelector('.side-brand')) {
      clearInterval(timer);
      apply();
      /* 英雄区/导航是后续渲染的，再补几次（幂等） */
      [260, 800, 1500, 2400].forEach(t => setTimeout(apply, t));
    } else if (tries > 40) {
      clearInterval(timer);
    }
  }, 120);
})();
