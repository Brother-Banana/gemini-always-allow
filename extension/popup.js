(function () {
  'use strict';

  const DEFAULT_MAX_STREAK = 30;
  const DEFAULT_CONTINUE_TEXT = '继续';
  const DEFAULT_SKILL_TRIGGER = '/auto-continue';
  const PROBE_TIMEOUT_MS = 6000;

  const I18N = {
    zh: {
      langBtnLabel: 'EN',
      langBtnTitle: 'Switch to English',
      tabsAria: '视图切换',
      tabOverview: '控制台',
      tabConfig: 'MCP 与配置',
      heroTitle: '自动放行与续跑',
      heroDesc: '自动批准自定义 MCP 工具调用并智能续跑',
      metricTotal: '累计执行',
      metricApproved: '放行',
      metricContinued: '续跑',
      metricStreak: '连续轮数',
      btnReset: '重置',
      tipResetStreak: '将连续自动续跑计数清零',
      metaLastAction: '最近动作',
      metaPageStatus: '页面状态',
      sectionQuickActions: '快捷操作',
      tipJumpConfig: '点击前往配置 MCP 名称、触发词与探测地址',
      mcpQuickUnset: '未配置 MCP',
      btnScan: '立即扫描',
      btnMountMcp: '填入触发词 + MCP',
      tipMountMcp: '向当前输入框开头填入或补齐「Skill 触发词 + 连接器名称」（已有草稿时保留原内容），不自动发送',
      btnSelfCheck: '填入连通性自检指令',
      tipSelfCheck: '在当前输入框填入一条 MCP 只读连通性自检指令（不自动发送）',
      sectionMcpQuick: 'MCP 快捷接入',
      tipProbeStatus: '公网 MCP 地址可达性状态',
      labelMcpName: '连接器名称',
      phMcpName: '如：Local Pc Mcp',
      labelSkillTrigger: 'Skill 触发词',
      labelMcpUrl: 'MCP 公网地址',
      btnProbe: '探测',
      tipProbeBtn: '探测公网 MCP 地址可达性（首次会请求该域名访问权限）',
      autoMountTitle: '新会话自动填入',
      autoMountDesc: '打开空白新对话时自动填入触发词与连接器名称',
      sectionContinuePolicy: '续跑策略',
      labelContinueText: '续跑文本',
      phContinueText: '默认：继续',
      labelMaxStreak: '最大连续轮数',
      streakUnit: ' 轮',
      btnInstallSkill: '一键安装 Skill',
      tipInstallSkill: '自动读取插件内置 skills/SKILL.md，打开 Gemini 填入 Name / Description / Instructions 并创建 auto-continue Skill（同时复制完整 SKILL.md 到剪贴板兜底）',
      btnCopyDiag: '复制诊断',
      badgeChecking: '检测中',
      badgeActive: '运行中',
      badgePaused: '已暂停',
      badgeIdle: '待命中',
      badgeInjecting: '注入中',
      badgeInactive: '未注入',
      badgeUnknown: '未知',
      diagChecking: '检测中...',
      diagNoTab: '无活动标签页',
      diagReinjecting: '正在重新注入脚本...',
      diagNotInjected: '当前标签页尚未注入，请刷新页面',
      diagNonGemini: '当前非 Gemini 标签页',
      diagReady: '已就绪',
      noneText: '暂无',
      probeNotSet: '未配置',
      probeNotSetDetail: '填写公网 MCP HTTPS 地址后点击「探测」',
      probeInvalidUrl: '地址无效',
      probeInvalidUrlDetail: '请填写有效的 http/https 地址',
      probeUnsupportedScheme: '仅支持 http/https 地址',
      probeMissingHost: '缺少域名或主机名',
      probeUnchecked: '未探测',
      probeUncheckedDetail: '点击「探测」检查 {host} 可达性',
      probeTimePrefix: '探测时间：',
      probeProbing: '探测中...',
      probeProbingDetail: '正在请求域名权限并探测 {host}',
      probeNeedUrl: '请先填写公网 MCP 地址',
      probeDenied: '未授权域名',
      probeDeniedDetail: '未授予 {origin} 访问权限，无法读取 HTTP 状态码',
      probeOnline: '在线 {code} · {ms}ms',
      probeOnlineDetail: 'MCP 公网入口可达，HTTP {code}',
      probeAuthReq: '在线·需鉴权 {code}',
      probeAuthReqDetail: '公网服务已响应（HTTP {code}，需 Token 或 OAuth 鉴权）',
      probeReachable: '可达 {code} · {ms}ms',
      probeReachableDetail: 'MCP 端点已响应（HTTP {code} 为 GET 探测常见返回，服务通常正常）',
      probeNotFound: '可达·404 · {ms}ms',
      probeNotFoundDetail: '域名可达但路径返回 404，请核对路径后缀（如 /mcp 或 /sse）',
      probeGatewayErr: '网关异常 {code}',
      probeGatewayErrDetail: '公网入口可达，但本地服务未响应或超时（HTTP {code}）',
      probeHttpOther: 'HTTP {code} · {ms}ms',
      probeHttpOtherDetail: '服务端返回 HTTP {code}',
      probeTimeout: '超时 {sec}s',
      probeTimeoutDetail: '请求超过 {sec} 秒未响应，请检查公网隧道或网络',
      probeUnreachable: '无法连接',
      probeUnreachableDetail: '无法连接到目标地址（DNS/TLS 异常、Tunnel 未开启或本地服务离线）',
      fbNonGemini: '非目标页',
      fbScanned: '已扫描',
      fbReset: '已重置',
      fbCopied: '已复制',
      fbCopyFailed: '复制失败',
      fbInstalling: '正在安装...',
      fbEnterUrl: '先填地址',
      fbBadUrl: '格式错误',
      fbDenied: '未授权',
      fbOffline: '不可达',
      fbProbed: '已探测',
      fbSetConfig: '先填配置',
      fbInserting: '填入中...',
      fbAlreadyPresent: '已存在',
      fbInserted: '已填入',
      fbDraftExists: '输入框有草稿',
      fbNoEditor: '无输入框',
      fbInsertFailed: '填入失败',
      fbBusy: '正在填入中',
      selfCheckDefaultName: '已启用的 MCP 连接器',
      selfCheckPrompt: '请使用 {target} 做一次只读连通性自检：检查本地服务状态并列出授权工作区根目录文件，不要修改任何文件。'
    },
    en: {
      langBtnLabel: '中文',
      langBtnTitle: '切换为简体中文',
      tabsAria: 'View switch',
      tabOverview: 'Console',
      tabConfig: 'MCP & Config',
      heroTitle: 'Auto-Approve & Continue',
      heroDesc: 'Auto-approve custom MCP tools & smart continue',
      metricTotal: 'Total Actions',
      metricApproved: 'Allowed',
      metricContinued: 'Continued',
      metricStreak: 'Streak',
      btnReset: 'Reset',
      tipResetStreak: 'Reset the consecutive auto-continue counter to zero',
      metaLastAction: 'Last Event',
      metaPageStatus: 'Page State',
      sectionQuickActions: 'Quick Actions',
      tipJumpConfig: 'Click to configure MCP name, trigger, and public URL',
      mcpQuickUnset: 'Configure MCP',
      btnScan: 'Scan Now',
      btnMountMcp: 'Insert Trigger + MCP',
      tipMountMcp: 'Insert or prepend "Skill trigger + Connector name" at the start of the composer (preserves existing draft, does not send)',
      btnSelfCheck: 'Insert Self-Check Prompt',
      tipSelfCheck: 'Insert a read-only MCP connectivity check prompt into the composer (does not send)',
      sectionMcpQuick: 'MCP Quick Setup',
      tipProbeStatus: 'Public MCP endpoint reachability status',
      labelMcpName: 'Connector Name',
      phMcpName: 'e.g. Local Pc Mcp',
      labelSkillTrigger: 'Skill Trigger',
      labelMcpUrl: 'MCP Public URL',
      btnProbe: 'Probe',
      tipProbeBtn: 'Probe public MCP endpoint reachability (requests host permission for this domain)',
      autoMountTitle: 'Auto-Insert on New Chat',
      autoMountDesc: 'Automatically insert trigger & connector name in blank chats',
      sectionContinuePolicy: 'Continue Policy',
      labelContinueText: 'Continue Text',
      phContinueText: 'Default: Continue',
      labelMaxStreak: 'Max Streak',
      streakUnit: ' runs',
      btnInstallSkill: 'Install Skill',
      tipInstallSkill: 'Reads bundled skills/SKILL.md, opens Gemini Skills form, fills Name / Description / Instructions and creates auto-continue (also copies SKILL.md to clipboard)',
      btnCopyDiag: 'Copy Diag',
      badgeChecking: 'Checking',
      badgeActive: 'Active',
      badgePaused: 'Paused',
      badgeIdle: 'Idle',
      badgeInjecting: 'Injecting',
      badgeInactive: 'Inactive',
      badgeUnknown: 'Unknown',
      diagChecking: 'Checking...',
      diagNoTab: 'No active tab',
      diagReinjecting: 'Re-injecting script...',
      diagNotInjected: 'Not injected on this tab — please reload the page',
      diagNonGemini: 'Not a Gemini tab',
      diagReady: 'Ready',
      noneText: 'None',
      probeNotSet: 'Not set',
      probeNotSetDetail: 'Enter a public MCP HTTPS URL and click Probe',
      probeInvalidUrl: 'Invalid URL',
      probeInvalidUrlDetail: 'Please enter a valid http/https URL',
      probeUnsupportedScheme: 'Only http/https URLs are supported',
      probeMissingHost: 'Missing hostname',
      probeUnchecked: 'Unchecked',
      probeUncheckedDetail: 'Click Probe to check {host}',
      probeTimePrefix: 'Checked at: ',
      probeProbing: 'Probing...',
      probeProbingDetail: 'Requesting permission and probing {host}',
      probeNeedUrl: 'Please enter a public MCP URL first',
      probeDenied: 'Denied',
      probeDeniedDetail: 'Host permission for {origin} was not granted',
      probeOnline: 'Online {code} · {ms}ms',
      probeOnlineDetail: 'Public MCP endpoint is reachable (HTTP {code})',
      probeAuthReq: 'Online · Auth {code}',
      probeAuthReqDetail: 'Endpoint responded (HTTP {code}, Token or OAuth required)',
      probeReachable: 'Reachable {code} · {ms}ms',
      probeReachableDetail: 'Endpoint responded (HTTP {code} is normal for GET probes on MCP)',
      probeNotFound: '404 · {ms}ms',
      probeNotFoundDetail: 'Host reachable but returned 404 — verify path suffix (e.g. /mcp or /sse)',
      probeGatewayErr: 'Gateway {code}',
      probeGatewayErrDetail: 'Gateway reachable, but local service timed out or offline (HTTP {code})',
      probeHttpOther: 'HTTP {code} · {ms}ms',
      probeHttpOtherDetail: 'Server responded with HTTP {code}',
      probeTimeout: 'Timeout {sec}s',
      probeTimeoutDetail: 'No response within {sec}s — check your tunnel or network',
      probeUnreachable: 'Unreachable',
      probeUnreachableDetail: 'Cannot connect to target URL (DNS/TLS error, tunnel off, or local service down)',
      fbNonGemini: 'Not Gemini',
      fbScanned: 'Scanned',
      fbReset: 'Reset',
      fbCopied: 'Copied',
      fbCopyFailed: 'Copy failed',
      fbInstalling: 'Installing...',
      fbEnterUrl: 'Enter URL',
      fbBadUrl: 'Bad URL',
      fbDenied: 'Denied',
      fbOffline: 'Offline',
      fbProbed: 'Probed',
      fbSetConfig: 'Set config',
      fbInserting: 'Inserting...',
      fbAlreadyPresent: 'Already set',
      fbInserted: 'Inserted',
      fbDraftExists: 'Has draft',
      fbNoEditor: 'No editor',
      fbInsertFailed: 'Failed',
      fbBusy: 'Busy',
      selfCheckDefaultName: 'the enabled MCP connector',
      selfCheckPrompt: 'Please use {target} to run a read-only connectivity self-check: inspect local service status and list authorized workspace root files without modifying anything.'
    }
  };

  function detectDefaultLang() {
    try {
      const navLang = (chrome.i18n && typeof chrome.i18n.getUILanguage === 'function')
        ? chrome.i18n.getUILanguage()
        : (navigator.language || 'zh-CN');
      return /^zh/i.test(String(navLang || '')) ? 'zh' : 'en';
    } catch (e) {
      return 'zh';
    }
  }

  let currentLang = detectDefaultLang();

  function t(key, vars) {
    const dict = I18N[currentLang] || I18N.zh;
    let text = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : (I18N.zh[key] || key);
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        text = text.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
      });
    }
    return text;
  }

  function localizeRuntimeText(raw) {
    const str = String(raw || '').trim();
    if (!str || currentLang !== 'en') return str;

    const exactMap = {
      '暂无': 'None',
      '已就绪': 'Ready',
      '初始化中...': 'Initializing...',
      '已暂停自动运行': 'Auto-run paused',
      '正在自动发送续跑消息...': 'Sending auto-continue...',
      '已自动发送续跑消息': 'Auto-continue sent',
      '发送未生效，稍后自动重试': 'Send unconfirmed, retrying soon',
      '自动发送异常，请稍后重试': 'Auto-send error, retrying soon',
      '防重复发送冷却中': 'Duplicate-send cooldown',
      '检测到工具授权请求，准备放行': 'Tool approval card detected',
      '发送间隔冷却中...': 'Send interval cooldown...',
      '待命中，等待对话回复': 'Idle — waiting for response',
      '当前回复已续跑，等待下一轮': 'Continued — waiting for next turn',
      'Gemini 正在回复中...': 'Gemini is generating...',
      '任务已完成，等待新指令': 'Task complete — awaiting prompt',
      '待命中，等待新回复或续跑信号': 'Idle — waiting for reply or signal',
      '检测到续跑信号，准备发送...': 'Continue signal detected...',
      '未检测到对话框输入框': 'Composer input not found',
      '输入框有草稿，已跳过续跑': 'Draft detected — skipped continue',
      '输入框已有草稿，未覆盖': 'Composer has draft — skipped',
      '填入异常，请手动输入': 'Insert error — please type manually',
      '已填入自检指令，请确认发送': 'Self-check inserted — review & send',
      '已自动填写 Skill，请确认创建': 'Skill form filled — please confirm',
      'Skill 自动填写未完成，已复制兜底': 'Auto-fill incomplete (copied)'
    };
    if (exactMap[str]) return exactMap[str];

    let m = str.match(/^已达上限（(\d+)\s*轮），请手动重置$/);
    if (m) return 'Max streak (' + m[1] + ') reached — reset needed';

    m = str.match(/^已自动允许[：:]\s*(.+)$/);
    if (m) return 'Auto-allowed: ' + m[1];

    m = str.match(/^已自动安装 Skill[：:]\s*(.+)$/);
    if (m) return 'Skill installed: ' + m[1];

    m = str.match(/^(.+?)\s*[·-]\s*已允许[：:]\s*(.+)$/);
    if (m) return m[1] + ' · Allowed: ' + m[2];

    m = str.match(/^(.+?)\s*[·-]\s*自动续跑\s*(.*)$/);
    if (m) return m[1] + ' · Auto-continued ' + m[2];

    m = str.match(/^(.+?)\s*[·-]\s*已填入\s*(.*)$/);
    if (m) return m[1] + ' · Inserted ' + m[2];

    if (/^已就绪\s*·\s*监听中$/.test(str)) return 'Ready · Monitoring';
    return str;
  }

  const statusBadge = document.getElementById('statusBadge');
  const statusText = document.getElementById('statusText');
  const btnLangToggle = document.getElementById('btnLangToggle');
  const chkEnabled = document.getElementById('chkEnabled');
  const txtContinueText = document.getElementById('txtContinueText');
  const selMaxStreak = document.getElementById('selMaxStreak');
  const txtMcpName = document.getElementById('txtMcpName');
  const txtSkillTrigger = document.getElementById('txtSkillTrigger');
  const txtMcpUrl = document.getElementById('txtMcpUrl');
  const btnProbeMcp = document.getElementById('btnProbeMcp');
  const mcpProbeStatus = document.getElementById('mcpProbeStatus');
  const chkAutoMountMcp = document.getElementById('chkAutoMountMcp');
  const btnMountMcp = document.getElementById('btnMountMcp');
  const btnInsertSelfCheck = document.getElementById('btnInsertSelfCheck');
  const totalCount = document.getElementById('totalCount');
  const clickCount = document.getElementById('clickCount');
  const streakCount = document.getElementById('streakCount');
  const continueTotal = document.getElementById('continueTotal');
  const streakBar = document.getElementById('streakBar');
  const lastEvent = document.getElementById('lastEvent');
  const pageDiag = document.getElementById('pageDiag');
  const btnScan = document.getElementById('btnScan');
  const btnResetStreak = document.getElementById('btnResetStreak');
  const btnCopyDiag = document.getElementById('btnCopyDiag');
  const appVersion = document.getElementById('appVersion');
  const tabBtnOverview = document.getElementById('tabBtnOverview');
  const tabBtnConfig = document.getElementById('tabBtnConfig');
  const panelOverview = document.getElementById('panelOverview');
  const panelConfig = document.getElementById('panelConfig');
  const configTabDot = document.getElementById('configTabDot');
  const btnJumpConfig = document.getElementById('btnJumpConfig');
  const mcpQuickDot = document.getElementById('mcpQuickDot');
  const mcpQuickText = document.getElementById('mcpQuickText');

  let currentEnabled = true;
  let lastStorageRes = {};

  if (appVersion && chrome.runtime && typeof chrome.runtime.getManifest === 'function') {
    try {
      const manifest = chrome.runtime.getManifest();
      if (manifest && manifest.version) {
        appVersion.textContent = 'v' + manifest.version;
      }
    } catch (e) {}
  }

  function applyStaticI18n() {
    document.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-CN';

    if (btnLangToggle) {
      btnLangToggle.textContent = t('langBtnLabel');
      btnLangToggle.title = t('langBtnTitle');
    }

    const tabsNav = document.querySelector('.tabs');
    if (tabsNav) tabsNav.setAttribute('aria-label', t('tabsAria'));

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });

    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      const key = el.getAttribute('data-i18n-title');
      if (key) el.setAttribute('title', t(key));
    });

    if (selMaxStreak) {
      Array.from(selMaxStreak.options).forEach(function (opt) {
        opt.textContent = opt.value + t('streakUnit');
      });
    }

    document.querySelectorAll('button').forEach(function (btn) {
      if (btn._fbTimer) {
        clearTimeout(btn._fbTimer);
        btn._fbTimer = null;
      }
      btn.classList.remove('btn-feedback');
      delete btn.dataset.origLabel;
    });
  }

  function switchTab(tabName) {
    const isConfig = tabName === 'config';
    if (tabBtnOverview) {
      tabBtnOverview.classList.toggle('is-active', !isConfig);
      tabBtnOverview.setAttribute('aria-selected', String(!isConfig));
    }
    if (tabBtnConfig) {
      tabBtnConfig.classList.toggle('is-active', isConfig);
      tabBtnConfig.setAttribute('aria-selected', String(isConfig));
    }
    if (panelOverview) panelOverview.classList.toggle('is-active', !isConfig);
    if (panelConfig) panelConfig.classList.toggle('is-active', isConfig);
  }

  if (tabBtnOverview) {
    tabBtnOverview.addEventListener('click', function () { switchTab('overview'); });
  }
  if (tabBtnConfig) {
    tabBtnConfig.addEventListener('click', function () { switchTab('config'); });
  }
  if (btnJumpConfig) {
    btnJumpConfig.addEventListener('click', function () { switchTab('config'); });
  }
  if (btnLangToggle) {
    btnLangToggle.addEventListener('click', function () {
      currentLang = currentLang === 'en' ? 'zh' : 'en';
      chrome.storage.local.set({ aa_lang: currentLang });
      applyStaticI18n();
      applyStorageSnapshot(lastStorageRes);
      queryActiveTabDiag(false);
    });
  }

  function isGeminiUrl(url) {
    return typeof url === 'string' && /^https:\/\/([^/]+\.)?gemini\.google(\.com)?\//i.test(url);
  }

  function setStatusBadge(kind, label) {
    if (!statusBadge || !statusText) return;
    statusBadge.classList.remove('is-ok', 'is-warn');
    if (kind === 'ok') statusBadge.classList.add('is-ok');
    if (kind === 'warn') statusBadge.classList.add('is-warn');
    statusText.textContent = label;
  }

  function setButtonLabel(btn, text) {
    if (!btn) return;
    const labelEl = btn.querySelector('.btn-label') || btn;
    labelEl.textContent = text;
  }

  function getButtonLabel(btn) {
    if (!btn) return '';
    const labelEl = btn.querySelector('.btn-label') || btn;
    return labelEl.textContent;
  }

  function setButtonFeedback(btn, text, ok) {
    if (!btn) return;
    const orig = btn.dataset.origLabel || getButtonLabel(btn);
    btn.dataset.origLabel = orig;
    setButtonLabel(btn, text);
    if (ok) btn.classList.add('btn-feedback');
    if (btn._fbTimer) clearTimeout(btn._fbTimer);
    btn._fbTimer = setTimeout(function () {
      setButtonLabel(btn, orig);
      btn.classList.remove('btn-feedback');
      btn._fbTimer = null;
    }, 1400);
  }

  function ensureMaxStreakOption(val) {
    if (!selMaxStreak) return;
    const strVal = String(val);
    const exists = Array.from(selMaxStreak.options).some(function (opt) {
      return opt.value === strVal;
    });
    if (!exists) {
      const opt = document.createElement('option');
      opt.value = strVal;
      opt.textContent = strVal + t('streakUnit');
      selMaxStreak.appendChild(opt);
    }
    selMaxStreak.value = strVal;
  }

  function updateStreakVisual(streak, maxStreak) {
    if (streakCount) {
      streakCount.textContent = String(streak) + ' / ' + String(maxStreak);
    }
    if (!streakBar) return;
    const ratio = maxStreak > 0 ? Math.min(100, Math.round((streak / maxStreak) * 100)) : 0;
    streakBar.style.width = ratio + '%';
    streakBar.classList.remove('is-warn', 'is-full');
    if (streak >= maxStreak && maxStreak > 0) {
      streakBar.classList.add('is-full');
    } else if (ratio >= 70) {
      streakBar.classList.add('is-warn');
    }
  }

  function queryActiveTabDiag(allowReinject) {
    if (!pageDiag) return;
    try {
      chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
        const tab = tabs && tabs[0];
        if (!tab || !tab.id) {
          pageDiag.textContent = t('diagNoTab');
          pageDiag.title = pageDiag.textContent;
          setStatusBadge('idle', currentEnabled ? t('badgeIdle') : t('badgePaused'));
          return;
        }
        chrome.tabs.sendMessage(tab.id, { type: 'GAA_STATUS' }, function (res) {
          if (chrome.runtime.lastError || !res || !res.ok) {
            if (allowReinject && isGeminiUrl(tab.url || '')) {
              pageDiag.textContent = t('diagReinjecting');
              pageDiag.title = pageDiag.textContent;
              setStatusBadge('warn', t('badgeInjecting'));
              chrome.runtime.sendMessage({ type: 'GAA_REINJECT_TAB', tabId: tab.id }, function () {
                void chrome.runtime.lastError;
                setTimeout(function () { queryActiveTabDiag(false); }, 650);
              });
              return;
            }
            const msg = isGeminiUrl(tab.url || '') ? t('diagNotInjected') : t('diagNonGemini');
            pageDiag.textContent = msg;
            pageDiag.title = msg;
            setStatusBadge(currentEnabled ? 'warn' : 'idle', currentEnabled ? t('badgeInactive') : t('badgePaused'));
            return;
          }
          const rawDiag = (res.stats && res.stats.lastDiag) || '';
          const diag = rawDiag ? localizeRuntimeText(rawDiag) : t('diagReady');
          pageDiag.textContent = diag;
          pageDiag.title = diag;
          if (!currentEnabled) {
            setStatusBadge('idle', t('badgePaused'));
          } else {
            setStatusBadge('ok', t('badgeActive'));
          }
        });
      });
    } catch (e) {
      pageDiag.textContent = '-';
      pageDiag.title = '-';
      setStatusBadge('idle', currentEnabled ? t('badgeUnknown') : t('badgePaused'));
    }
  }

  function applyStorageSnapshot(res) {
    lastStorageRes = res || {};
    if (res && (res.aa_lang === 'zh' || res.aa_lang === 'en') && res.aa_lang !== currentLang) {
      currentLang = res.aa_lang;
      applyStaticI18n();
    }

    const maxStreak = (typeof res.aa_max_streak === 'number' && res.aa_max_streak > 0)
      ? res.aa_max_streak
      : DEFAULT_MAX_STREAK;
    const clicks = typeof res.aa_clicks === 'number' ? res.aa_clicks : 0;
    const continues = typeof res.aa_auto_continues === 'number' ? res.aa_auto_continues : 0;
    const streak = typeof res.aa_auto_continue_streak === 'number' ? res.aa_auto_continue_streak : 0;

    currentEnabled = res.aa_enabled !== false;
    if (chkEnabled) chkEnabled.checked = currentEnabled;
    ensureMaxStreakOption(maxStreak);
    if (txtContinueText && document.activeElement !== txtContinueText) {
      txtContinueText.value = (typeof res.aa_continue_text === 'string' && res.aa_continue_text.trim())
        ? res.aa_continue_text
        : DEFAULT_CONTINUE_TEXT;
    }
    if (totalCount) totalCount.textContent = String(clicks + continues);
    if (clickCount) clickCount.textContent = String(clicks);
    if (continueTotal) continueTotal.textContent = String(continues);
    updateStreakVisual(streak, maxStreak);
    if (lastEvent) {
      const evtText = res.aa_last_event ? localizeRuntimeText(res.aa_last_event) : t('noneText');
      lastEvent.textContent = evtText;
      lastEvent.title = evtText;
    }

    const mcpName = typeof res.aa_mcp_name === 'string' ? res.aa_mcp_name : '';
    const skillTrigger = typeof res.aa_skill_trigger === 'string'
      ? res.aa_skill_trigger
      : DEFAULT_SKILL_TRIGGER;
    const mcpUrl = typeof res.aa_mcp_url === 'string' ? res.aa_mcp_url : '';

    if (txtMcpName && document.activeElement !== txtMcpName) {
      txtMcpName.value = mcpName;
    }
    if (txtSkillTrigger && document.activeElement !== txtSkillTrigger) {
      txtSkillTrigger.value = skillTrigger;
    }
    if (txtMcpUrl && document.activeElement !== txtMcpUrl) {
      txtMcpUrl.value = mcpUrl;
    }
    if (chkAutoMountMcp) {
      chkAutoMountMcp.checked = res.aa_auto_mount_mcp === true;
    }
    updateMcpQuickSummary(mcpName, skillTrigger);
    renderProbeStatus(res.aa_mcp_probe_result, mcpUrl);
  }

  function refresh(allowReinject) {
    chrome.storage.local.get([
      'aa_lang',
      'aa_enabled',
      'aa_max_streak',
      'aa_continue_text',
      'aa_clicks',
      'aa_auto_continues',
      'aa_auto_continue_streak',
      'aa_last_event',
      'aa_mcp_name',
      'aa_skill_trigger',
      'aa_mcp_url',
      'aa_auto_mount_mcp',
      'aa_mcp_probe_result'
    ], function (res) {
      applyStorageSnapshot(res || {});
      queryActiveTabDiag(allowReinject !== false);
    });
  }

  function saveContinueText() {
    const val = txtContinueText.value.trim() || DEFAULT_CONTINUE_TEXT;
    txtContinueText.value = val;
    chrome.storage.local.set({ aa_continue_text: val });
  }

  function normalizeMcpUrl(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return { ok: false, empty: true, url: '' };
    const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : ('https://' + trimmed);
    try {
      const parsed = new URL(withScheme);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return { ok: false, empty: false, url: trimmed, error: t('probeUnsupportedScheme') };
      }
      if (!parsed.hostname) {
        return { ok: false, empty: false, url: trimmed, error: t('probeMissingHost') };
      }
      // Chrome host match patterns forbid explicit port numbers
      const originPattern = parsed.protocol + '//' + parsed.hostname + '/*';
      return { ok: true, url: parsed.toString(), originPattern: originPattern, hostname: parsed.hostname };
    } catch (e) {
      return { ok: false, empty: false, url: trimmed, error: t('probeInvalidUrl') };
    }
  }

  function updateMcpQuickSummary(name, trigger) {
    if (!mcpQuickText) return;
    const parts = [name && name.trim(), trigger && trigger.trim()].filter(Boolean);
    mcpQuickText.textContent = parts.length ? parts.join(' · ') : t('mcpQuickUnset');
  }

  function setProbePill(kind, label, detail) {
    if (mcpProbeStatus) {
      mcpProbeStatus.classList.remove('is-ok', 'is-warn', 'is-err');
      if (kind === 'ok') mcpProbeStatus.classList.add('is-ok');
      else if (kind === 'warn') mcpProbeStatus.classList.add('is-warn');
      else if (kind === 'err') mcpProbeStatus.classList.add('is-err');
      mcpProbeStatus.textContent = label || t('probeNotSet');
      mcpProbeStatus.title = detail || label || t('tipProbeStatus');
    }
    [configTabDot, mcpQuickDot].forEach(function (dot) {
      if (!dot) return;
      dot.classList.remove('is-ok', 'is-warn', 'is-err');
      if (kind === 'ok') dot.classList.add('is-ok');
      else if (kind === 'warn') dot.classList.add('is-warn');
      else if (kind === 'err') dot.classList.add('is-err');
    });
  }

  function localizeProbeLabel(result) {
    if (!result || typeof result !== 'object') return { label: t('badgeUnknown'), detail: '' };
    const code = result.status || 0;
    const ms = result.elapsed || 0;
    if (result.codeKey) {
      const vars = {
        code: code,
        ms: ms,
        sec: PROBE_TIMEOUT_MS / 1000,
        origin: result.originPattern || ''
      };
      return {
        label: t(result.codeKey, vars),
        detail: result.detailKey ? t(result.detailKey, vars) : (result.detail || '')
      };
    }
    if (currentLang === 'en' && typeof result.label === 'string') {
      let lbl = result.label
        .replace(/^在线\s*/, 'Online ')
        .replace(/^可达·404/, '404')
        .replace(/^可达\s*/, 'Reachable ')
        .replace(/^在线·需鉴权\s*/, 'Auth ')
        .replace(/^网关异常\s*/, 'Gateway ')
        .replace(/^超时\s*/, 'Timeout ')
        .replace(/^无法连接$/, 'Unreachable')
        .replace(/^未授权域名$/, 'Denied');
      return { label: lbl, detail: result.detail || lbl };
    }
    return { label: result.label || t('badgeUnknown'), detail: result.detail || '' };
  }

  function renderProbeStatus(result, currentUrl) {
    const normalized = normalizeMcpUrl(currentUrl);
    if (!normalized.ok) {
      if (normalized.empty) setProbePill('idle', t('probeNotSet'), t('probeNotSetDetail'));
      else setProbePill('err', t('probeInvalidUrl'), normalized.error || t('probeInvalidUrlDetail'));
      return;
    }
    if (!result || typeof result !== 'object' || result.url !== normalized.url) {
      setProbePill('idle', t('probeUnchecked'), t('probeUncheckedDetail', { host: normalized.hostname }));
      return;
    }
    const localized = localizeProbeLabel(result);
    const timeStr = result.ts ? new Date(result.ts).toLocaleTimeString() : '';
    const detail = [localized.detail || '', timeStr ? (t('probeTimePrefix') + timeStr) : ''].filter(Boolean).join('\n');
    setProbePill(result.kind || 'idle', localized.label, detail);
  }

  function persistProbeResult(result) {
    lastStorageRes.aa_mcp_probe_result = result;
    try {
      chrome.storage.local.set({ aa_mcp_probe_result: result });
    } catch (e) {}
    renderProbeStatus(result, result && result.url ? result.url : (txtMcpUrl ? txtMcpUrl.value : ''));
  }

  function saveMcpFields() {
    const name = txtMcpName ? txtMcpName.value.trim() : '';
    const trigger = txtSkillTrigger ? txtSkillTrigger.value.trim() : DEFAULT_SKILL_TRIGGER;
    const rawUrl = txtMcpUrl ? txtMcpUrl.value.trim() : '';
    const parsedUrl = normalizeMcpUrl(rawUrl);
    const savedUrl = parsedUrl.ok ? parsedUrl.url : rawUrl;
    if (txtMcpName) txtMcpName.value = name;
    if (txtSkillTrigger) txtSkillTrigger.value = trigger;
    if (txtMcpUrl && parsedUrl.ok) txtMcpUrl.value = parsedUrl.url;
    lastStorageRes.aa_mcp_name = name;
    lastStorageRes.aa_skill_trigger = trigger;
    lastStorageRes.aa_mcp_url = savedUrl;
    chrome.storage.local.set({
      aa_mcp_name: name,
      aa_skill_trigger: trigger,
      aa_mcp_url: savedUrl
    });
    updateMcpQuickSummary(name, trigger);
    return { name: name, trigger: trigger, url: savedUrl, parsedUrl: parsedUrl };
  }

  function requestHostPermissionForProbe(originPattern, callback) {
    if (!chrome.permissions || typeof chrome.permissions.request !== 'function') {
      callback(true);
      return;
    }
    try {
      chrome.permissions.request({ origins: [originPattern] }, function (granted) {
        if (chrome.runtime.lastError) {
          callback(false, chrome.runtime.lastError.message);
          return;
        }
        callback(Boolean(granted));
      });
    } catch (e) {
      callback(false, String(e && e.message ? e.message : e));
    }
  }

  async function runMcpUrlProbe(parsedUrl) {
    const startedAt = Date.now();
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(function () {
      try { controller.abort(); } catch (e) {}
    }, PROBE_TIMEOUT_MS) : null;
    try {
      const resp = await fetch(parsedUrl.url, {
        method: 'GET',
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'follow',
        signal: controller ? controller.signal : undefined
      });
      const elapsed = Math.max(1, Date.now() - startedAt);
      if (resp.body && typeof resp.body.cancel === 'function') {
        resp.body.cancel().catch(function () {});
      }
      const code = resp.status;
      if (code >= 200 && code < 300) {
        return {
          url: parsedUrl.url,
          status: code,
          elapsed: elapsed,
          kind: 'ok',
          codeKey: 'probeOnline',
          detailKey: 'probeOnlineDetail',
          label: t('probeOnline', { code: code, ms: elapsed }),
          detail: t('probeOnlineDetail', { code: code }),
          ts: Date.now()
        };
      }
      if (code === 401 || code === 403) {
        return {
          url: parsedUrl.url,
          status: code,
          elapsed: elapsed,
          kind: 'warn',
          codeKey: 'probeAuthReq',
          detailKey: 'probeAuthReqDetail',
          label: t('probeAuthReq', { code: code }),
          detail: t('probeAuthReqDetail', { code: code }),
          ts: Date.now()
        };
      }
      if (code === 400 || code === 405 || code === 406 || code === 415) {
        return {
          url: parsedUrl.url,
          status: code,
          elapsed: elapsed,
          kind: 'ok',
          codeKey: 'probeReachable',
          detailKey: 'probeReachableDetail',
          label: t('probeReachable', { code: code, ms: elapsed }),
          detail: t('probeReachableDetail', { code: code }),
          ts: Date.now()
        };
      }
      if (code === 404) {
        return {
          url: parsedUrl.url,
          status: code,
          elapsed: elapsed,
          kind: 'warn',
          codeKey: 'probeNotFound',
          detailKey: 'probeNotFoundDetail',
          label: t('probeNotFound', { ms: elapsed }),
          detail: t('probeNotFoundDetail'),
          ts: Date.now()
        };
      }
      if (code === 502 || code === 503 || code === 504) {
        return {
          url: parsedUrl.url,
          status: code,
          elapsed: elapsed,
          kind: 'err',
          codeKey: 'probeGatewayErr',
          detailKey: 'probeGatewayErrDetail',
          label: t('probeGatewayErr', { code: code }),
          detail: t('probeGatewayErrDetail', { code: code }),
          ts: Date.now()
        };
      }
      return {
        url: parsedUrl.url,
        status: code,
        elapsed: elapsed,
        kind: code >= 500 ? 'err' : 'warn',
        codeKey: 'probeHttpOther',
        detailKey: 'probeHttpOtherDetail',
        label: t('probeHttpOther', { code: code, ms: elapsed }),
        detail: t('probeHttpOtherDetail', { code: code }),
        ts: Date.now()
      };
    } catch (e) {
      const isTimeout = e && (e.name === 'AbortError' || /abort/i.test(String(e.message || '')));
      return {
        url: parsedUrl.url,
        status: 0,
        elapsed: 0,
        kind: 'err',
        codeKey: isTimeout ? 'probeTimeout' : 'probeUnreachable',
        detailKey: isTimeout ? 'probeTimeoutDetail' : 'probeUnreachableDetail',
        label: isTimeout ? t('probeTimeout', { sec: PROBE_TIMEOUT_MS / 1000 }) : t('probeUnreachable'),
        detail: isTimeout ? t('probeTimeoutDetail', { sec: PROBE_TIMEOUT_MS / 1000 }) : t('probeUnreachableDetail'),
        ts: Date.now()
      };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function sendTabActionWithReinject(message, onDone, onNonGemini) {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      const tab = tabs && tabs[0];
      if (!tab || !tab.id) {
        if (onNonGemini) onNonGemini();
        return;
      }
      const url = tab.url || '';
      chrome.tabs.sendMessage(tab.id, message, function (res) {
        if (chrome.runtime.lastError || !res) {
          if (isGeminiUrl(url)) {
            if (pageDiag) pageDiag.textContent = t('diagReinjecting');
            setStatusBadge('warn', t('badgeInjecting'));
            chrome.runtime.sendMessage({ type: 'GAA_REINJECT_TAB', tabId: tab.id }, function () {
              void chrome.runtime.lastError;
              setTimeout(function () {
                chrome.tabs.sendMessage(tab.id, message, function (retryRes) {
                  void chrome.runtime.lastError;
                  onDone(retryRes || { ok: false, reason: 'unreachable' });
                });
              }, 650);
            });
            return;
          }
          if (onNonGemini) onNonGemini();
          return;
        }
        onDone(res);
      });
    });
  }

  chkEnabled.addEventListener('change', function () {
    currentEnabled = chkEnabled.checked;
    lastStorageRes.aa_enabled = currentEnabled;
    chrome.storage.local.set({ aa_enabled: currentEnabled }, function () {
      queryActiveTabDiag(false);
    });
  });

  selMaxStreak.addEventListener('change', function () {
    const val = parseInt(selMaxStreak.value, 10) || DEFAULT_MAX_STREAK;
    chrome.storage.local.set({ aa_max_streak: val }, function () {
      refresh(false);
    });
  });

  txtContinueText.addEventListener('change', saveContinueText);
  txtContinueText.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      saveContinueText();
      txtContinueText.blur();
    }
  });

  btnScan.addEventListener('click', function () {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      const tab = tabs && tabs[0];
      if (!tab || !tab.id) return;
      chrome.tabs.sendMessage(tab.id, { type: 'GAA_SCAN' }, function () {
        if (chrome.runtime.lastError) {
          if (isGeminiUrl(tab.url || '')) {
            pageDiag.textContent = t('diagReinjecting');
            setStatusBadge('warn', t('badgeInjecting'));
            chrome.runtime.sendMessage({ type: 'GAA_REINJECT_TAB', tabId: tab.id }, function () {
              void chrome.runtime.lastError;
              setTimeout(function () {
                chrome.tabs.sendMessage(tab.id, { type: 'GAA_SCAN' }, function () {
                  void chrome.runtime.lastError;
                  refresh(false);
                });
              }, 650);
            });
          } else {
            setButtonFeedback(btnScan, t('fbNonGemini'), false);
          }
          return;
        }
        setButtonFeedback(btnScan, t('fbScanned'), true);
        refresh(false);
      });
    });
  });

  btnResetStreak.addEventListener('click', function () {
    chrome.storage.local.set({ aa_auto_continue_streak: 0 }, function () {
      chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
        const tab = tabs && tabs[0];
        if (tab && tab.id) {
          chrome.tabs.sendMessage(tab.id, { type: 'GAA_RESET_STREAK' }, function () {
            void chrome.runtime.lastError;
            setButtonFeedback(btnResetStreak, t('fbReset'), true);
            refresh(false);
          });
        } else {
          setButtonFeedback(btnResetStreak, t('fbReset'), true);
          refresh(false);
        }
      });
    });
  });

  const FALLBACK_SKILL = {
    name: 'auto-continue',
    description: 'Use when running local workspace, file, code, or shell tasks via custom MCP tools (e.g. WebAI2PC). Enforces project-rule discovery (AGENTS.md, CLAUDE.md, GEMINI.md, .claude/rules), small-batch execution, [AUTO_CONTINUE] continuation, and clean stopping on completion or human decisions. 本地 MCP 项目规范优先遵循、分批执行与自动续跑协议。',
    instructions: [
      '# MCP Project-Rules & Auto-Continue Protocol',
      '',
      '1. Project rules first: Before any file edit or shell command in a workspace, load project rules via MCP (if supported) or inspect AGENTS.md, CLAUDE.md, GEMINI.md, .claude/rules/, .cursor/rules/, .github/copilot-instructions.md, and CONTRIBUTING.md. Briefly anchor loaded rules in your first checkpoint and stop on hard rule conflicts.',
      '2. Break multi-step local MCP tasks (file edits, code inspection, shell commands) into small batches (1-3 tool calls per turn) and follow the repository style, tooling, and verification checks.',
      '3. When safe, non-destructive mechanical steps remain within agreed scope, briefly report progress and the next batch, then output `[AUTO_CONTINUE]` alone on the very last line.',
      '4. Never output `[AUTO_CONTINUE]` when finished, awaiting user decisions, hitting rule conflicts or repeated errors, or facing high-risk/destructive operations.',
      '5. When all tasks and required project checks finish, omit `[AUTO_CONTINUE]` and explicitly state `全部批次已完成` or `All tasks are complete` in the final lines.'
    ].join('\n'),
    raw: ''
  };
  FALLBACK_SKILL.raw = '---\nname: ' + FALLBACK_SKILL.name + '\ndescription: ' + FALLBACK_SKILL.description + '\n---\n\n' + FALLBACK_SKILL.instructions + '\n';

  let cachedSkill = FALLBACK_SKILL;

  function parseSkillMarkdown(rawText) {
    const normalized = String(rawText || '').replace(/\r\n/g, '\n').trim();
    const m = normalized.match(/^---\n([\s\S]*?)\n---\n*([\s\S]*)$/);
    if (!m) {
      return {
        name: FALLBACK_SKILL.name,
        description: FALLBACK_SKILL.description,
        instructions: normalized || FALLBACK_SKILL.instructions,
        raw: normalized || FALLBACK_SKILL.raw
      };
    }
    const fm = m[1];
    const body = m[2].trim();
    const extractField = function (key) {
      const re = new RegExp('^' + key + ':\\s*(.+)$', 'mi');
      const hit = fm.match(re);
      return hit ? hit[1].trim().replace(/^['"]|['"]$/g, '') : '';
    };
    return {
      name: extractField('name') || FALLBACK_SKILL.name,
      description: extractField('description') || FALLBACK_SKILL.description,
      instructions: body || FALLBACK_SKILL.instructions,
      raw: normalized
    };
  }

  function preloadBundledSkill() {
    try {
      const url = chrome.runtime.getURL('skills/SKILL.md');
      fetch(url).then(function (resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.text();
      }).then(function (text) {
        if (text && text.trim()) {
          cachedSkill = parseSkillMarkdown(text);
        }
      }).catch(function () {});
    } catch (e) {}
  }

  function copyTextSilently(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).catch(function () {});
      return;
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) {}
  }

  function copyTextWithFeedback(text, btn, okLabel) {
    const doneLabel = okLabel || t('fbCopied');
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(function () {
        setButtonFeedback(btn, doneLabel, true);
      }).catch(function () {
        setButtonFeedback(btn, t('fbCopyFailed'), false);
      });
      return;
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setButtonFeedback(btn, doneLabel, true);
    } catch (e) {
      setButtonFeedback(btn, t('fbCopyFailed'), false);
    }
  }

  preloadBundledSkill();

  const btnInstallSkill = document.getElementById('btnInstallSkill');
  if (btnInstallSkill) {
    btnInstallSkill.addEventListener('click', function () {
      const skill = cachedSkill || FALLBACK_SKILL;
      copyTextSilently(skill.raw || skill.instructions);
      setButtonFeedback(btnInstallSkill, t('fbInstalling'), true);
      chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
        const tab = tabs && tabs[0];
        const sourceUrl = (tab && tab.url) ? tab.url : '';
        chrome.runtime.sendMessage({
          type: 'GAA_INSTALL_SKILL',
          skillName: skill.name,
          skillDescription: skill.description,
          skillInstructions: skill.instructions,
          sourceUrl: sourceUrl,
          lang: currentLang
        }, function () {
          void chrome.runtime.lastError;
        });
      });
    });
  }

  if (btnCopyDiag) {
    btnCopyDiag.addEventListener('click', function () {
      const copyText = function (text) {
        copyTextWithFeedback(text, btnCopyDiag, t('fbCopied'));
      };

      chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
        const tab = tabs && tabs[0];
        if (!tab || !tab.id) {
          copyText(JSON.stringify({ ok: false, reason: 'no_active_tab' }, null, 2));
          return;
        }
        chrome.tabs.sendMessage(tab.id, { type: 'GAA_DIAG_SNAPSHOT' }, function (res) {
          if (chrome.runtime.lastError || !res) {
            copyText(JSON.stringify({
              ok: false,
              reason: 'not_injected_or_unreachable',
              error: chrome.runtime.lastError ? chrome.runtime.lastError.message : 'empty_response',
              tabUrl: tab.url || '',
              ts: new Date().toISOString()
            }, null, 2));
            return;
          }
          copyText(JSON.stringify(res, null, 2));
        });
      });
    });
  }

  if (txtMcpName) {
    txtMcpName.addEventListener('change', saveMcpFields);
    txtMcpName.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        saveMcpFields();
        txtMcpName.blur();
      }
    });
  }

  if (txtSkillTrigger) {
    txtSkillTrigger.addEventListener('change', saveMcpFields);
    txtSkillTrigger.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        saveMcpFields();
        txtSkillTrigger.blur();
      }
    });
  }

  if (txtMcpUrl) {
    txtMcpUrl.addEventListener('change', function () {
      const cfg = saveMcpFields();
      chrome.storage.local.get(['aa_mcp_probe_result'], function (res) {
        renderProbeStatus(res && res.aa_mcp_probe_result, cfg.url);
      });
    });
    txtMcpUrl.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        if (btnProbeMcp) btnProbeMcp.click();
      }
    });
  }

  if (chkAutoMountMcp) {
    chkAutoMountMcp.addEventListener('change', function () {
      lastStorageRes.aa_auto_mount_mcp = chkAutoMountMcp.checked;
      chrome.storage.local.set({ aa_auto_mount_mcp: chkAutoMountMcp.checked });
    });
  }

  if (btnProbeMcp) {
    btnProbeMcp.addEventListener('click', function () {
      const cfg = saveMcpFields();
      if (!cfg.parsedUrl.ok) {
        if (cfg.parsedUrl.empty) {
          setProbePill('idle', t('probeNotSet'), t('probeNeedUrl'));
          setButtonFeedback(btnProbeMcp, t('fbEnterUrl'), false);
        } else {
          setProbePill('err', t('probeInvalidUrl'), cfg.parsedUrl.error || t('probeInvalidUrl'));
          setButtonFeedback(btnProbeMcp, t('fbBadUrl'), false);
        }
        if (txtMcpUrl) txtMcpUrl.focus();
        return;
      }

      setProbePill('idle', t('probeProbing'), t('probeProbingDetail', { host: cfg.parsedUrl.hostname }));
      btnProbeMcp.disabled = true;
      requestHostPermissionForProbe(cfg.parsedUrl.originPattern, function (granted, errMsg) {
        if (!granted) {
          btnProbeMcp.disabled = false;
          persistProbeResult({
            url: cfg.parsedUrl.url,
            status: 0,
            elapsed: 0,
            kind: 'warn',
            codeKey: 'probeDenied',
            detailKey: 'probeDeniedDetail',
            originPattern: cfg.parsedUrl.originPattern,
            label: t('probeDenied'),
            detail: t('probeDeniedDetail', { origin: cfg.parsedUrl.originPattern }) + (errMsg ? (' (' + errMsg + ')') : ''),
            ts: Date.now()
          });
          setButtonFeedback(btnProbeMcp, t('fbDenied'), false);
          return;
        }
        runMcpUrlProbe(cfg.parsedUrl).then(function (result) {
          btnProbeMcp.disabled = false;
          persistProbeResult(result);
          setButtonFeedback(btnProbeMcp, result.kind === 'err' ? t('fbOffline') : t('fbProbed'), result.kind !== 'err');
        });
      });
    });
  }

  if (btnMountMcp) {
    btnMountMcp.addEventListener('click', function () {
      const cfg = saveMcpFields();
      if (!cfg.trigger && !cfg.name) {
        setButtonFeedback(btnMountMcp, t('fbSetConfig'), false);
        switchTab('config');
        if (txtSkillTrigger) txtSkillTrigger.focus();
        return;
      }
      const origLabel = btnMountMcp.dataset.origLabel || getButtonLabel(btnMountMcp);
      btnMountMcp.dataset.origLabel = origLabel;
      setButtonLabel(btnMountMcp, t('fbInserting'));
      btnMountMcp.disabled = true;
      sendTabActionWithReinject({
        type: 'GAA_MOUNT_MCP',
        connectorName: cfg.name,
        skillTrigger: cfg.trigger,
        source: 'manual'
      }, function (res) {
        btnMountMcp.disabled = false;
        setButtonLabel(btnMountMcp, origLabel);
        if (res && res.ok) {
          setButtonFeedback(btnMountMcp, res.alreadyPresent ? t('fbAlreadyPresent') : t('fbInserted'), true);
        } else {
          const reason = (res && res.reason) || '';
          const map = {
            draft_exists: t('fbDraftExists'),
            no_editor: t('fbNoEditor'),
            no_config: t('fbSetConfig'),
            insert_failed: t('fbInsertFailed'),
            busy: t('fbBusy')
          };
          setButtonFeedback(btnMountMcp, map[reason] || t('fbInsertFailed'), false);
        }
        refresh(false);
      }, function () {
        btnMountMcp.disabled = false;
        setButtonLabel(btnMountMcp, origLabel);
        setButtonFeedback(btnMountMcp, t('fbNonGemini'), false);
      });
    });
  }

  if (btnInsertSelfCheck) {
    btnInsertSelfCheck.addEventListener('click', function () {
      const cfg = saveMcpFields();
      const targetName = cfg.name || t('selfCheckDefaultName');
      const promptBody = t('selfCheckPrompt', { target: targetName });
      const text = cfg.trigger ? (cfg.trigger + ' ' + promptBody) : promptBody;
      sendTabActionWithReinject({
        type: 'GAA_INSERT_TEXT',
        text: text,
        skillTrigger: cfg.trigger
      }, function (res) {
        if (res && res.ok) {
          setButtonFeedback(btnInsertSelfCheck, t('fbInserted'), true);
        } else if (res && res.reason === 'draft_exists') {
          setButtonFeedback(btnInsertSelfCheck, t('fbDraftExists'), false);
        } else if (res && res.reason === 'no_editor') {
          setButtonFeedback(btnInsertSelfCheck, t('fbNoEditor'), false);
        } else {
          setButtonFeedback(btnInsertSelfCheck, t('fbInsertFailed'), false);
        }
        refresh(false);
      }, function () {
        setButtonFeedback(btnInsertSelfCheck, t('fbNonGemini'), false);
      });
    });
  }

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== 'local') return;
    if (
      changes.aa_lang ||
      changes.aa_enabled ||
      changes.aa_max_streak ||
      changes.aa_continue_text ||
      changes.aa_clicks ||
      changes.aa_auto_continues ||
      changes.aa_auto_continue_streak ||
      changes.aa_last_event ||
      changes.aa_mcp_name ||
      changes.aa_skill_trigger ||
      changes.aa_mcp_url ||
      changes.aa_auto_mount_mcp ||
      changes.aa_mcp_probe_result
    ) {
      refresh(false);
    }
  });

  applyStaticI18n();
  refresh(true);
})();
