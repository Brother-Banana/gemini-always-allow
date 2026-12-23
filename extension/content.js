(function (root) {
  'use strict';
  if (typeof root.__GEMINI_ALWAYS_ALLOW_TEARDOWN__ === 'function') {
    try { root.__GEMINI_ALWAYS_ALLOW_TEARDOWN__(); } catch (e) {}
  }
  if (root.__GEMINI_ALWAYS_ALLOW__) return;
  root.__GEMINI_ALWAYS_ALLOW__ = true;

  const BUTTON_SELECTOR = 'button, [role="button"]';
  const NAV_EXCLUDE_SELECTOR = 'nav, [role="navigation"], aside, header';
  const CARD_SELECTOR = 'remy-confirmation-card-v2, gem-banner.remy-confirmation-card-v2';

  const ALWAYS_ALLOW_RE = /^(?:always\s+allow(?:\s+(?:for|in)\s+this\s+(?:chat|conversation|session|tool|server|app)|\s+[\w.-]{2,32})?|allow\s+always|(?:在(?:此|本次?)对话中)?(?:始终|总是|一律)允许(?:(?:使用)?此(?:工具|应用|服务)|本对话)?(?:[（(][^）)]{1,16}[）)])?(?:\s+[\w.-]{2,32})?)$/i;
  const ALLOW_LABEL_RE = /^(?:allow(?:\s+(?:once|this\s+time|(?:for|in)\s+this\s+(?:chat|conversation|session|tool|server|app)))?|run(?:\s+tool)?|approve|confirm|continue|允许(?:一次|本次)?|仅允许一次|本次允许|运行|确认|继续)$/i;
  const DENY_LABEL_RE = /^(?:don['’]?t\s+allow|do\s+not\s+allow|cancel|deny|reject|decline|dismiss|block|不允许(?:本次)?|取消|拒绝|暂不|阻止)$/i;
  const DENY_WORD_RE = /(?:cancel|deny|reject|decline|dismiss|delete|remove|stop|block|don['’]?t\s+allow|do\s+not\s+allow|取消|拒绝|不允许|阻止|删除|停止)/i;

  const AUTO_CONTINUE_MARKER = '[AUTO_CONTINUE]';
  const EXPLICIT_MARKER_RE = /^[\[【]\s*AUTO_CONTINUE\s*[\]】][.。!！]?$/i;
  const DEFAULT_AUTO_CONTINUE_TEXT = '继续';
  const DEFAULT_MAX_AUTO_CONTINUE_STREAK = 30;
  const DEFAULT_SKILL_TRIGGER = '/auto-continue';
  const NEW_CHAT_PATH_RE = /^\/(?:u\/\d+\/)?app\/?$/i;
  const AUTO_MOUNT_SETTLE_MS = 1200;
  const MAX_AUTO_MOUNT_ATTEMPTS = 2;
  const STABLE_MS_BEFORE_CONTINUE = 1500;
  const MIN_CONTINUE_INTERVAL_MS = 3000;
  const AUTO_SENDING_TIMEOUT_MS = 10000;
  const NET_STREAM_STALE_MS = 8000;
  const TAIL_MARKER_WINDOW_CHARS = 450;
  const TRAILING_STATUS_NOISE_RE = /^(?:complete|completed|done|finished|success|ok|saved|copied|verified|check_circle|check|已完成|完成|已保存|已复制|成功|[✓✔✅•·…]+)$/i;
  const SMART_CONTINUE_TAIL_RE = /(?:请?(?:回复|输入|发送|说|打字)\s*[“"'`「【]?\s*(?:(?:local\s*mcp\s*)?继续|continue)\s*[”"'`」】]?|(?:reply|type|say|send|enter)\s*[“"'`]?\s*(?:local\s*mcp\s*)?continue\s*[”"'`]?|等待(?:你|用户)?(?:确认)?继续|确认后(?:再)?继续|是否继续(?:下一批|下一步|执行)?|需要我继续(?:下一批|下一步|执行)?吗|would\s+you\s+like\s+me\s+to\s+continue|shall\s+i\s+continue)/i;
  const FINAL_DONE_TAIL_RE = /(?:全部(?:批次)?已?完成|所有(?:批次|任务)已?完成|all\s+(?:batches|tasks)\s+(?:are\s+)?(?:complete|completed|done))/i;

  const EDITOR_CANDIDATE_SELECTOR = [
    'rich-textarea div.ql-editor[contenteditable="true"]',
    'div.ql-editor[contenteditable="true"]',
    'rich-textarea [contenteditable="true"]',
    '[role="textbox"][contenteditable="true"]',
    '[contenteditable="true"]',
    'textarea',
    '[role="textbox"]'
  ].join(', ');
  const EDITOR_PREFER_RE = /(?:ask|gemini|prompt|message|enter|chat|问|输入|消息|提问)/i;
  const EDITOR_EXCLUDE_RE = /(?:search|filter|find|搜索|筛选|查找)/i;

  const STOP_LABEL_RE = /^(?:stop(?:\s*(?:response|generating|generation|answering|task|stream))?|cancel\s*(?:response|generating|task)|停止(?:生成|回答|回复|任务)?|取消(?:生成|任务))$/i;
  const ANSWER_NOW_RE = /^(?:answer\s*now|立即回答|马上回答)$/i;
  const SEND_LABEL_RE = /^(?:send(?:\s+(?:message|prompt))?|submit(?:\s+prompt)?|发送(?:消息)?|提交)$/i;
  const NON_SEND_LABEL_RE = /(?:dictate|mic|microphone|voice|record|stop|cancel|upload|attach|file|image|photo|tool|menu|model|mode|picker|settings|close|search|copy|edit|good|bad|redo|share|more|notebook|sidebar|语音|麦克风|听写|停止|取消|上传|附件|工具|菜单|模型|模式|设置|关闭|搜索|复制|编辑)/i;
  const RESPONSE_TOOLBAR_RE = /(?:response\s*actions|回复操作|回答操作)/i;
  const RESPONSE_ACTION_BTN_RE = /^(?:good\s*response|bad\s*response|copy\s*response|redo|regenerate|好回答|不佳|复制回答|重新生成)$/i;
  const THOUGHT_CLOSEST_SELECTOR = 'model-thoughts, thought-chip, [data-test-id*="thought"], [class*="model-thoughts"], [class*="thoughts-content"], [class*="thought-body"], remy-confirmation-card-v2';
  const SPINNER_SELECTOR = 'mat-progress-bar, mat-progress-spinner, [role="progressbar"], .loading-indicator, .tool-loading, .image-loader, .shimmer, [aria-busy="true"], model-thoughts[aria-busy="true"]';
  const BLOCK_TAGS = new Set([
    'ADDRESS', 'ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'DD', 'DETAILS', 'DIALOG',
    'DIV', 'DL', 'DT', 'FIELDSET', 'FIGCAPTION', 'FIGURE', 'FOOTER', 'FORM',
    'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HEADER', 'HR', 'LI', 'MAIN', 'NAV',
    'OL', 'P', 'PRE', 'SECTION', 'TABLE', 'TBODY', 'TD', 'TFOOT', 'TH',
    'THEAD', 'TR', 'UL'
  ]);
  const SKIP_TEXT_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'TEMPLATE', 'CANVAS', 'IFRAME']);

  const clickedButtons = new WeakSet();
  const handledResponses = new WeakSet();
  const handledSignatures = new Set();
  const clickTimestamps = [];
  const MAX_CLICKS_PER_MIN = 40;

  let config = {
    enabled: true,
    continueText: DEFAULT_AUTO_CONTINUE_TEXT,
    maxAutoContinueStreak: DEFAULT_MAX_AUTO_CONTINUE_STREAK,
    mcpName: '',
    skillTrigger: DEFAULT_SKILL_TRIGGER,
    autoMountMcp: false
  };
  let stats = {
    clicks: 0,
    autoContinues: 0,
    autoContinueStreak: 0,
    lastEvent: '',
    lastDiag: '初始化中...'
  };

  let lastObservedUrl = location.pathname;
  let lastMountObservedUrl = location.pathname || '';
  let blankPageEnteredTs = Date.now();
  let mcpMountInProgress = false;
  let lastMcpInsertTs = 0;
  let lastMcpInsertText = '';
  let lastMcpInsertMeta = null;
  let autoMountedBlankSession = false;
  let autoMountAttempts = 0;
  let lastAutoMountAttemptTs = 0;
  let stableCandidateKey = '';
  let stableCandidateText = '';
  let stableSinceTs = 0;
  let lastAutoContinueTs = 0;
  let isAutoSending = false;
  let autoSendingSinceTs = 0;
  let tornDown = false;
  let observer = null;
  let scanTimer = null;
  let reconnectTimer = null;
  let activePort = null;

  function isRuntimeAlive() {
    try {
      return typeof chrome !== 'undefined' && Boolean(chrome.runtime && chrome.runtime.id);
    } catch (e) {
      return false;
    }
  }

  function norm(s) {
    return String(s || '').replace(/\s+/g, ' ').trim();
  }

  function isInputEl(el) {
    return Boolean(el && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT'));
  }

  function getEditorText(editor) {
    if (!editor) return '';
    if (isInputEl(editor)) return norm(editor.value || '');
    return norm(editor.innerText || editor.textContent || '');
  }

  function clearAutoSending() {
    isAutoSending = false;
    autoSendingSinceTs = 0;
  }

  function setDiag(msg) {
    stats.lastDiag = String(msg || '');
  }

  function isLayoutCollapsed() {
    try {
      if (!document.body) return false;
      const bodyRect = document.body.getBoundingClientRect();
      return bodyRect.width === 0 || bodyRect.height === 0;
    } catch (e) {
      return false;
    }
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    if (el.hidden || (el.closest && el.closest('[hidden], [aria-hidden="true"]'))) return false;
    const st = window.getComputedStyle(el);
    if (!st || st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') return false;
    if (isLayoutCollapsed()) return true;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function isDisabled(el) {
    if (!el) return true;
    if (el.disabled || el.readOnly) return true;
    if (norm(el.getAttribute('aria-disabled')) === 'true') return true;
    if (el.classList && (el.classList.contains('mat-mdc-button-disabled') || el.classList.contains('lm-disabled'))) {
      return true;
    }
    const st = window.getComputedStyle(el);
    return Boolean(st && st.pointerEvents === 'none');
  }

  function isInNavigation(el) {
    return Boolean(el && el.closest && el.closest(NAV_EXCLUDE_SELECTOR));
  }

  function queryAllDeep(selector, scope) {
    const rootNode = scope || document;
    const out = [];
    const seen = new Set();
    const visit = function (node, depth) {
      if (!node || depth > 8) return;
      try {
        if (typeof node.querySelectorAll === 'function') {
          const matched = node.querySelectorAll(selector);
          for (let i = 0; i < matched.length; i++) {
            if (!seen.has(matched[i])) {
              seen.add(matched[i]);
              out.push(matched[i]);
            }
          }
          const all = node.querySelectorAll('*');
          for (let j = 0; j < all.length; j++) {
            if (all[j].shadowRoot) {
              visit(all[j].shadowRoot, depth + 1);
            }
          }
        }
      } catch (e) {}
    };
    visit(rootNode, 0);
    return out;
  }

  function queryButtons(scope) {
    const raw = queryAllDeep(BUTTON_SELECTOR, scope || document);
    return raw.filter(function (el) {
      if (!isVisible(el) || isDisabled(el)) return false;
      // Avoid double-counting nested role="button" inside a <button>
      const parentBtn = el.parentElement && el.parentElement.closest ? el.parentElement.closest(BUTTON_SELECTOR) : null;
      if (parentBtn && parentBtn !== el && (!scope || scope.contains(parentBtn)) && isVisible(parentBtn)) {
        return false;
      }
      return true;
    });
  }

  function getButtonLabel(btn) {
    try {
      const clone = btn.cloneNode(true);
      if (clone.querySelectorAll) {
        clone.querySelectorAll('mat-icon, svg, .mat-icon, [aria-hidden="true"]').forEach(function (n) {
          n.remove();
        });
      }
      const txt = norm(clone.textContent);
      if (txt) return txt;
    } catch (e) {}
    return norm(
      btn.getAttribute('aria-label') ||
      btn.getAttribute('mattooltip') ||
      btn.getAttribute('title') ||
      ''
    );
  }

  function getButtonAccessibleLabel(btn) {
    return norm(
      btn.getAttribute('aria-label') ||
      btn.getAttribute('mattooltip') ||
      btn.getAttribute('title') ||
      getButtonLabel(btn)
    );
  }

  function dispatchRealClick(el) {
    try {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const base = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        clientX: cx,
        clientY: cy,
        button: 0,
        buttons: 1
      };
      try { el.dispatchEvent(new PointerEvent('pointerdown', Object.assign({}, base, { pointerType: 'mouse', isPrimary: true }))); } catch (e) {}
      try { el.dispatchEvent(new MouseEvent('mousedown', base)); } catch (e) {}
      try { el.dispatchEvent(new PointerEvent('pointerup', Object.assign({}, base, { pointerType: 'mouse', isPrimary: true, buttons: 0 }))); } catch (e) {}
      try { el.dispatchEvent(new MouseEvent('mouseup', Object.assign({}, base, { buttons: 0 }))); } catch (e) {}
      el.click();
    } catch (e) {
      try { el.click(); } catch (e2) {}
    }
  }

  function canClickNow() {
    const now = Date.now();
    while (clickTimestamps.length && now - clickTimestamps[0] > 60000) {
      clickTimestamps.shift();
    }
    return clickTimestamps.length < MAX_CLICKS_PER_MIN;
  }

  function persistStats() {
    if (!isRuntimeAlive()) return;
    try {
      chrome.storage.local.set({
        aa_clicks: stats.clicks,
        aa_auto_continues: stats.autoContinues,
        aa_auto_continue_streak: stats.autoContinueStreak,
        aa_last_event: stats.lastEvent
      });
    } catch (e) {}
  }

  function resetStreak(reason) {
    if (stats.autoContinueStreak === 0 && !reason) return;
    stats.autoContinueStreak = 0;
    if (reason) {
      stats.lastEvent = new Date().toLocaleTimeString() + ' - ' + reason;
    }
    persistStats();
  }

  function syncKeepAwakeFlag() {
    try {
      document.documentElement.dataset.aaKeepAwake = config.enabled ? '1' : '0';
    } catch (e) {}
  }

  function isAlwaysAllowLabel(lbl) {
    return Boolean(lbl) && !DENY_WORD_RE.test(lbl) && ALWAYS_ALLOW_RE.test(lbl);
  }

  function isAllowLabel(lbl) {
    return Boolean(lbl) && !DENY_WORD_RE.test(lbl) && (ALWAYS_ALLOW_RE.test(lbl) || ALLOW_LABEL_RE.test(lbl));
  }

  /**
   * Collect visible pending confirmation card containers via both legacy tags
   * and framework-agnostic ARIA button-pair matching (Allow + Don't allow).
   */
  function findPendingCardContainers() {
    const containers = [];
    const seen = new Set();

    const addContainer = function (el) {
      if (!el || seen.has(el)) return;
      seen.add(el);
      containers.push(el);
    };

    for (const card of queryAllDeep(CARD_SELECTOR, document)) {
      if (!isVisible(card)) continue;
      if (queryButtons(card).length >= 2) addContainer(card);
    }

    const allBtns = queryButtons(document);
    const collapsed = isLayoutCollapsed();
    for (const btn of allBtns) {
      if (isInNavigation(btn)) continue;
      const lbl = getButtonLabel(btn);
      if (!isAllowLabel(lbl)) continue;

      let matchedContainer = null;
      let extraHops = 0;
      let cur = btn.parentElement;
      for (let depth = 0; depth < 10 && cur && cur !== document.body && cur !== document.documentElement; depth++) {
        if (cur.tagName === 'MAIN' || cur.getAttribute('role') === 'main') break;
        const rect = cur.getBoundingClientRect();
        if (collapsed || (rect.height > 0 && rect.height <= 900)) {
          const sibBtns = queryButtons(cur);
          if (sibBtns.length >= 2 && sibBtns.length <= 8) {
            const hasDeny = sibBtns.some(function (b) {
              return DENY_LABEL_RE.test(getButtonLabel(b));
            });
            if (hasDeny) {
              const hasAlways = sibBtns.some(function (b) {
                return isAlwaysAllowLabel(getButtonLabel(b));
              });
              if (!matchedContainer || hasAlways) {
                matchedContainer = cur;
              }
              if (hasAlways) break;
              extraHops++;
              if (extraHops > 2) break;
            }
          } else if (matchedContainer) {
            break;
          }
        } else if (matchedContainer) {
          break;
        }
        cur = cur.parentElement;
      }
      if (matchedContainer) addContainer(matchedContainer);
    }
    return containers;
  }

  function isGeneratingNow(lastRespEl) {
    // 1. Passive same-origin fetch stream activity tracked by keep-awake.js (MAIN world)
    // Auto-releases if no new bytes arrive within NET_STREAM_STALE_MS (8s).
    try {
      const ds = document.documentElement && document.documentElement.dataset;
      if (ds) {
        const netActive = Number(ds.aaNetActive || '0');
        const netLastAct = Number(ds.aaNetLastActivity || '0');
        if (netActive > 0 && netLastAct > 0 && (Date.now() - netLastAct < NET_STREAM_STALE_MS)) {
          return { generating: true, reason: 'net_stream_active' };
        }
      }
    } catch (e) {}

    // 2. Visible stop / answer-now button outside navigation
    for (const btn of queryAllDeep(BUTTON_SELECTOR, document)) {
      if (!isVisible(btn) || isInNavigation(btn)) continue;
      const lbl = getButtonAccessibleLabel(btn);
      if (ANSWER_NOW_RE.test(lbl) || STOP_LABEL_RE.test(lbl)) {
        return { generating: true, reason: 'stop_btn:' + lbl };
      }
    }

    // 3. Legacy stop icon
    for (const ic of queryAllDeep('.stop-icon, mat-icon[fonticon="stop"], mat-icon[data-mat-icon-name="stop"], mat-icon[fonticon="stop_circle"]', document)) {
      if (isVisible(ic) && !isInNavigation(ic)) {
        return { generating: true, reason: 'stop_icon' };
      }
    }

    // 4. Progress bar / busy indicator inside the latest response container
    if (lastRespEl && lastRespEl !== document.body && lastRespEl !== document.documentElement) {
      for (const sp of queryAllDeep(SPINNER_SELECTOR, lastRespEl)) {
        if (isVisible(sp)) {
          return { generating: true, reason: 'spinner' };
        }
      }
    }
    return { generating: false, reason: '' };
  }

  function findPromptEditor() {
    const collapsed = isLayoutCollapsed();
    const candidates = queryAllDeep(EDITOR_CANDIDATE_SELECTOR, document).filter(function (el) {
      if (!isVisible(el) || isDisabled(el) || isInNavigation(el)) return false;
      const meta = norm(
        (el.getAttribute('aria-label') || '') + ' ' +
        (el.getAttribute('placeholder') || '') + ' ' +
        (el.getAttribute('data-placeholder') || '')
      );
      if (meta && EDITOR_EXCLUDE_RE.test(meta)) return false;
      if (!collapsed) {
        const r = el.getBoundingClientRect();
        if (r.width < 80 || r.height < 14) return false;
      }
      return true;
    });

    if (!candidates.length) return null;

    // Drop ancestors that wrap another candidate editor
    const leafCandidates = candidates.filter(function (el) {
      return !candidates.some(function (other) { return other !== el && el.contains(other); });
    });

    leafCandidates.sort(function (a, b) {
      const aMeta = norm((a.getAttribute('aria-label') || '') + ' ' + (a.getAttribute('placeholder') || ''));
      const bMeta = norm((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('placeholder') || ''));
      const aPref = EDITOR_PREFER_RE.test(aMeta) ? 1 : 0;
      const bPref = EDITOR_PREFER_RE.test(bMeta) ? 1 : 0;
      if (aPref !== bPref) return bPref - aPref;
      if (!collapsed) {
        return b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom;
      }
      return 0;
    });

    return leafCandidates[0];
  }

  function findComposerContainer(editor) {
    if (!editor) return null;
    const collapsed = isLayoutCollapsed();
    let best = editor.parentElement;
    let cur = editor.parentElement;
    for (let depth = 0; depth < 7 && cur && cur !== document.body && cur !== document.documentElement; depth++) {
      if (cur.tagName === 'MAIN' || cur.getAttribute('role') === 'main') break;
      const rect = cur.getBoundingClientRect();
      if (collapsed || (rect.height > 0 && rect.height <= 360)) {
        best = cur;
        if (queryButtons(cur).length >= 1) {
          // Keep walking slightly if container is tiny, stop once we cover the composer bar
          if (collapsed || rect.width >= editor.getBoundingClientRect().width) {
            best = cur;
          }
        }
      } else {
        break;
      }
      cur = cur.parentElement;
    }
    return best;
  }

  /**
   * Extract clean visible text lines from a container without mutating live DOM.
   * Excludes buttons, toolbars, thoughts, confirmation cards, and hidden nodes.
   */
  function extractCleanText(container, confContainers, extraExcludes, maxBottomY) {
    if (!container) return '';
    const excludes = (confContainers || []).concat(extraExcludes || []).filter(Boolean);
    const chunks = [];

    const isExcludedEl = function (el) {
      if (!el || el.nodeType !== 1) return false;
      if (SKIP_TEXT_TAGS.has(el.tagName)) return true;
      if (el.hidden || el.getAttribute('aria-hidden') === 'true') return true;
      if (el.tagName === 'BUTTON' || el.getAttribute('role') === 'button' || el.getAttribute('role') === 'toolbar') {
        return true;
      }
      if (el.matches && (el.matches(THOUGHT_CLOSEST_SELECTOR) || el.matches(NAV_EXCLUDE_SELECTOR))) {
        return true;
      }
      for (let i = 0; i < excludes.length; i++) {
        if (excludes[i] === el) return true;
      }
      const st = window.getComputedStyle(el);
      if (!st || st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') {
        return true;
      }
      if (typeof maxBottomY === 'number' && !isLayoutCollapsed()) {
        const r = el.getBoundingClientRect();
        if (r.height > 0 && r.top > maxBottomY) return true;
      }
      return false;
    };

    const walk = function (node) {
      if (!node) return;
      if (node.nodeType === 3) {
        const val = node.nodeValue;
        if (val) chunks.push(val);
        return;
      }
      if (node.nodeType !== 1) return;
      if (isExcludedEl(node)) return;
      if (node.tagName === 'BR') {
        chunks.push('\n');
        return;
      }
      const isBlock = BLOCK_TAGS.has(node.tagName);
      if (isBlock) chunks.push('\n');
      for (let child = node.firstChild; child; child = child.nextSibling) {
        walk(child);
      }
      if (isBlock) chunks.push('\n');
    };

    walk(container);
    return chunks
      .join('')
      .split(/\r?\n/)
      .map(function (ln) { return ln.replace(/\u200b/g, '').trim(); })
      .filter(Boolean)
      .join('\n');
  }

  function findResponseToolbars() {
    const toolbars = [];
    const seen = new Set();
    const add = function (el) {
      if (!el || seen.has(el) || !isVisible(el) || isInNavigation(el)) return;
      seen.add(el);
      toolbars.push(el);
    };

    for (const tb of queryAllDeep('[role="toolbar"]', document)) {
      if (!isVisible(tb) || isInNavigation(tb)) continue;
      const aria = norm(tb.getAttribute('aria-label') || '');
      if (RESPONSE_TOOLBAR_RE.test(aria)) {
        add(tb);
        continue;
      }
      const btns = queryButtons(tb);
      if (btns.some(function (b) { return RESPONSE_ACTION_BTN_RE.test(getButtonAccessibleLabel(b)); })) {
        add(tb);
      }
    }

    if (toolbars.length) return toolbars;

    // Fallback: locate response action button bars even without role="toolbar"
    for (const btn of queryButtons(document)) {
      if (isInNavigation(btn)) continue;
      const lbl = getButtonAccessibleLabel(btn);
      if (/^(?:good\s*response|copy\s*response|好回答|复制回答)$/i.test(lbl)) {
        const bar = btn.parentElement;
        if (bar && bar !== document.body) add(bar);
      }
    }
    return toolbars;
  }

  /**
   * Framework-agnostic latest assistant response resolver:
   * 1) Legacy <model-response>
   * 2) W3C ARIA Response-actions toolbar anchor (React/StyleX & general chat UIs)
   * 3) Main-region visible text fallback above the prompt editor
   */
  function getLastResponseContext(confContainers, editor) {
    // Tier 1: Legacy Angular <model-response>
    const respEls = queryAllDeep('model-response', document);
    if (respEls.length > 0) {
      const lastResp = respEls[respEls.length - 1];
      const ansNodes = queryAllDeep('message-content, .model-response-text', lastResp)
        .filter(function (el) {
          if (!isVisible(el)) return false;
          if (el.closest && el.closest(THOUGHT_CLOSEST_SELECTOR)) return false;
          return !confContainers.some(function (c) { return c === el || c.contains(el); });
        });
      const topAns = ansNodes.filter(function (el) {
        return !ansNodes.some(function (o) { return o !== el && o.contains(el); });
      });
      const text = topAns.length
        ? topAns.map(function (el) { return (el.innerText || el.textContent || '').trim(); }).filter(Boolean).join('\n\n')
        : extractCleanText(lastResp, confContainers, []);
      return { el: lastResp, text: text, key: 'legacy:' + respEls.length, source: 'model-response' };
    }

    // Tier 2: W3C ARIA Response toolbar anchor (New React/StyleX UI)
    const toolbars = findResponseToolbars();
    if (toolbars.length > 0) {
      const lastTb = toolbars[toolbars.length - 1];
      const prevTb = toolbars.length >= 2 ? toolbars[toolbars.length - 2] : null;
      let cur = lastTb.parentElement;
      let bestEl = null;
      let bestText = '';

      for (let depth = 0; depth < 9 && cur && cur !== document.body && cur !== document.documentElement; depth++) {
        if (cur.tagName === 'MAIN' || cur.getAttribute('role') === 'main') break;
        if (editor && cur.contains(editor)) break;
        if (prevTb && cur.contains(prevTb)) break;

        const txt = extractCleanText(cur, confContainers, [lastTb]);
        if (txt.length > 0) {
          bestEl = cur;
          bestText = txt;
          // Prefer the tightest ancestor that holds the response text + its toolbar
          if (txt.length >= 10 || txt.indexOf(AUTO_CONTINUE_MARKER) !== -1) {
            break;
          }
        }
        cur = cur.parentElement;
      }

      if (bestEl && bestText) {
        return { el: bestEl, text: bestText, key: 'toolbar:' + toolbars.length, source: 'aria-toolbar' };
      }
    }

    // Tier 3: Pure main-region text walker above the composer
    const mainRoot = document.querySelector('main, [role="main"]') || document.body;
    const composer = findComposerContainer(editor);
    const maxBottomY = (!isLayoutCollapsed() && editor) ? (editor.getBoundingClientRect().top + 8) : null;
    const rawText = extractCleanText(mainRoot, confContainers, [composer, editor], maxBottomY);
    if (!rawText) return null;
    const tailLines = rawText.split(/\r?\n/).slice(-40).join('\n');
    return {
      el: null,
      text: tailLines,
      key: 'walker:' + location.pathname + ':' + tailLines.slice(-240),
      source: 'tree-walker'
    };
  }

  function stripTrailingStatusNoise(lines) {
    const out = lines.slice();
    let stripped = 0;
    while (out.length > 1 && stripped < 4) {
      const tail = out[out.length - 1].replace(/^[`*\s]+|[`*\s]+$/g, '').trim();
      if (tail.length <= 24 && TRAILING_STATUS_NOISE_RE.test(tail)) {
        out.pop();
        stripped++;
      } else {
        break;
      }
    }
    return out;
  }

  function hasExplicitAutoContinueMarker(answerText) {
    if (!answerText) return false;
    const tailWindow = answerText.slice(-TAIL_MARKER_WINDOW_CHARS);
    const rawLines = tailWindow
      .split(/\r?\n/)
      .map(function (ln) { return ln.trim(); })
      .filter(Boolean);
    if (!rawLines.length) return false;
    const cleanedLines = stripTrailingStatusNoise(rawLines);
    const candidates = cleanedLines.slice(-6);
    return candidates.some(function (ln) {
      const cleaned = ln.replace(/^[`*\s>]+|[`*\s]+$/g, '').trim();
      return cleaned === AUTO_CONTINUE_MARKER || EXPLICIT_MARKER_RE.test(cleaned);
    });
  }

  function shouldAutoContinue(answerText) {
    if (!answerText) return false;
    if (hasExplicitAutoContinueMarker(answerText)) return true;

    const rawLines = answerText
      .split(/\r?\n/)
      .map(function (ln) { return ln.trim(); })
      .filter(Boolean);
    if (!rawLines.length) return false;
    const lines = stripTrailingStatusNoise(rawLines);
    const tail = lines.slice(-6).join('\n');
    if (FINAL_DONE_TAIL_RE.test(tail)) return false;
    return SMART_CONTINUE_TAIL_RE.test(tail);
  }

  function isSendButton(btn) {
    if (!btn || !isVisible(btn) || isDisabled(btn) || isInNavigation(btn)) return false;
    if (btn.classList && (btn.classList.contains('send-button') || btn.classList.contains('submit'))) {
      return true;
    }
    const lbl = getButtonAccessibleLabel(btn);
    if (lbl && NON_SEND_LABEL_RE.test(lbl)) return false;
    if (SEND_LABEL_RE.test(lbl)) return true;
    if (/(?:send\s+message|发送消息)/i.test(lbl)) return true;
    const icon = btn.querySelector('mat-icon[fonticon="send"], mat-icon[data-mat-icon-name="send"], .send-button-icon');
    return Boolean(icon && isVisible(icon));
  }

  function findSendButton(editor, beforeButtons) {
    const composer = editor ? findComposerContainer(editor) : null;

    // Tier 1: State-diff newly enabled button inside composer (framework & label agnostic)
    if (composer && beforeButtons) {
      const afterBtns = queryButtons(composer).filter(function (b) {
        const lbl = getButtonAccessibleLabel(b);
        return !NON_SEND_LABEL_RE.test(lbl);
      });
      const newlyReady = afterBtns.filter(function (b) { return !beforeButtons.has(b); });
      if (newlyReady.length > 0) {
        return newlyReady[newlyReady.length - 1];
      }
    }

    // Tier 2: Semantic selectors & accessible labels (with Shadow DOM traversal)
    const direct = queryAllDeep(
      'button.send-button, [role="button"].send-button, ' +
      'button[aria-label*="Send"], [role="button"][aria-label*="Send"], ' +
      'button[aria-label*="Submit"], [role="button"][aria-label*="Submit"], ' +
      'button[aria-label*="发送"], [role="button"][aria-label*="发送"], ' +
      'button[mattooltip*="Send"], button[mattooltip*="发送"]',
      document
    );
    for (const btn of direct) {
      if (isSendButton(btn)) return btn;
    }
    for (const btn of queryButtons(document)) {
      if (isSendButton(btn)) return btn;
    }

    // Tier 3: Spatial fallback - rightmost non-excluded button inside composer near editor
    if (composer && editor && !isLayoutCollapsed()) {
      const edRect = editor.getBoundingClientRect();
      const spatial = queryButtons(composer).filter(function (b) {
        const lbl = getButtonAccessibleLabel(b);
        if (NON_SEND_LABEL_RE.test(lbl)) return false;
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.left >= edRect.left + edRect.width * 0.4;
      });
      if (spatial.length > 0) {
        spatial.sort(function (a, b) {
          return b.getBoundingClientRect().right - a.getBoundingClientRect().right;
        });
        return spatial[0];
      }
    }
    return null;
  }

  function placeCaretAtStart(el) {
    try {
      const sel = window.getSelection();
      if (!sel) return;
      const target = (el && el.querySelector && el.querySelector('p')) || el;
      const range = document.createRange();
      range.selectNodeContents(target);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) {}
  }

  function placeCaretAtEnd(el) {
    try {
      const sel = window.getSelection();
      if (!sel) return;
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) {}
  }

  function selectAllInEditor(el) {
    try {
      const sel = window.getSelection();
      if (!sel) return;
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) {}
  }

  function setNativeInputValue(editor, text) {
    try {
      const proto = editor.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const desc = Object.getOwnPropertyDescriptor(proto, 'value');
      const prevVal = editor.value;
      if (desc && desc.set) {
        desc.set.call(editor, text);
      } else {
        editor.value = text;
      }
      if (editor._valueTracker && typeof editor._valueTracker.setValue === 'function') {
        editor._valueTracker.setValue(prevVal);
      }
      try {
        editor.dispatchEvent(new InputEvent('input', {
          bubbles: true,
          cancelable: true,
          composed: true,
          inputType: 'insertText',
          data: text
        }));
      } catch (e) {
        editor.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
      }
      editor.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    } catch (e) {
      return false;
    }
  }

  function editorAlreadyHasText(editor, targetNorm) {
    const cur = getEditorText(editor);
    return Boolean(cur && (cur === targetNorm || cur.indexOf(targetNorm) !== -1));
  }

  function insertTextIntoEditor(editor, text) {
    const targetNorm = norm(text);
    if (editorAlreadyHasText(editor, targetNorm)) {
      return true;
    }

    try { editor.focus({ preventScroll: true }); } catch (e) {
      try { editor.focus(); } catch (e2) {}
    }
    try {
      editor.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
      editor.dispatchEvent(new Event('focus', { bubbles: false }));
    } catch (e) {}

    // Native <textarea> / <input> (React controlled inputs)
    if (isInputEl(editor)) {
      if (setNativeInputValue(editor, text) && editorAlreadyHasText(editor, targetNorm)) {
        return true;
      }
    }

    // Universal contenteditable Strategy 1: Blink native execCommand('insertText') (Lexical/Slate/ProseMirror/Quill)
    let filled = false;
    if (!getEditorText(editor)) {
      try {
        selectAllInEditor(editor);
        if (typeof document.execCommand === 'function') {
          document.execCommand('insertText', false, text);
        }
        filled = editorAlreadyHasText(editor, targetNorm);
      } catch (e) {}
    }

    // Strategy 2: Synthetic ClipboardEvent('paste') - ONLY if editor is still empty
    if (!filled && !getEditorText(editor)) {
      try {
        selectAllInEditor(editor);
        const dt = new DataTransfer();
        dt.setData('text/plain', text);
        editor.dispatchEvent(new ClipboardEvent('paste', {
          bubbles: true,
          cancelable: true,
          composed: true,
          clipboardData: dt
        }));
        filled = editorAlreadyHasText(editor, targetNorm);
      } catch (e) {}
    }

    // Strategy 3: Direct DOM + non-duplicating input/change events - ONLY if still empty
    if (!filled && !getEditorText(editor)) {
      try {
        editor.classList.remove('ql-blank');
        let p = editor.querySelector('p');
        if (!p) {
          p = document.createElement('p');
          editor.textContent = '';
          editor.appendChild(p);
        }
        p.textContent = text;
        placeCaretAtEnd(p);
        editor.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
        editor.dispatchEvent(new Event('change', { bubbles: true }));
        filled = editorAlreadyHasText(editor, targetNorm);
      } catch (e) {}
    }

    return filled || editorAlreadyHasText(editor, targetNorm);
  }

  function replaceEditorText(editor, text) {
    if (!editor) return false;
    const targetNorm = norm(text);
    if (isInputEl(editor)) {
      return insertTextIntoEditor(editor, text);
    }
    try { editor.focus({ preventScroll: true }); } catch (e) {
      try { editor.focus(); } catch (e2) {}
    }
    let replaced = false;
    try {
      selectAllInEditor(editor);
      if (typeof document.execCommand === 'function') {
        document.execCommand('insertText', false, text);
      }
      replaced = editorAlreadyHasText(editor, targetNorm);
    } catch (e) {}
    if (!replaced) {
      try {
        editor.classList.remove('ql-blank');
        let p = editor.querySelector('p');
        if (!p) {
          p = document.createElement('p');
          editor.textContent = '';
          editor.appendChild(p);
        }
        p.textContent = text;
        placeCaretAtEnd(p);
        editor.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
        editor.dispatchEvent(new Event('change', { bubbles: true }));
        replaced = editorAlreadyHasText(editor, targetNorm);
      } catch (e) {}
    }
    return replaced;
  }

  function isBlankNewChatPage() {
    if (!NEW_CHAT_PATH_RE.test(location.pathname || '')) return false;
    const toolbars = findResponseToolbars();
    if (toolbars.length > 0) return false;
    const userMsgs = queryAllDeep(
      'user-query, .user-query, [data-message-author-role="user"], model-response, .model-response',
      document
    ).filter(isVisible);
    if (userMsgs.length > 0) return false;
    return true;
  }

  function sleepMs(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function hasTextCaseInsensitive(editor, targetNorm) {
    const cur = getEditorText(editor);
    const tLow = norm(targetNorm).toLowerCase();
    return Boolean(cur && tLow && cur.toLowerCase().indexOf(tLow) !== -1);
  }

  function startsWithTokenCaseInsensitive(text, token) {
    const cur = norm(text).toLowerCase();
    const tLow = norm(token).toLowerCase();
    if (!cur || !tLow) return false;
    if (cur === tLow) return true;
    return cur.indexOf(tLow) === 0 && /\s/.test(cur.charAt(tLow.length));
  }

  function findLeadingTokenRange(editor, token) {
    try {
      const tLow = norm(token).toLowerCase();
      if (!editor || !tLow) return null;
      const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
      let started = false;
      let matchedLen = 0;
      let startNode = null;
      let startOffset = 0;
      let node;
      while ((node = walker.nextNode())) {
        const val = node.nodeValue || '';
        for (let i = 0; i < val.length; i++) {
          const ch = val.charAt(i);
          if (!started) {
            if (/\s/.test(ch)) continue;
            started = true;
            startNode = node;
            startOffset = i;
          }
          if (ch.toLowerCase() !== tLow.charAt(matchedLen)) {
            return null;
          }
          matchedLen += 1;
          if (matchedLen === tLow.length) {
            const range = document.createRange();
            range.setStart(startNode, startOffset);
            range.setEnd(node, i + 1);
            return range;
          }
        }
      }
    } catch (e) {}
    return null;
  }

  function composeMcpTriggerText(connectorName, skillTrigger) {
    const trigger = norm(skillTrigger);
    const name = norm(connectorName);
    return [trigger, name].filter(Boolean).join(' ');
  }

  async function insertMcpTextAsync(editor, text) {
    const targetNorm = norm(text);
    if (hasTextCaseInsensitive(editor, targetNorm)) {
      return { ok: true, method: 'existing' };
    }

    try { editor.focus({ preventScroll: true }); } catch (e) {
      try { editor.focus(); } catch (e2) {}
    }
    try {
      editor.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
      editor.dispatchEvent(new Event('focus', { bubbles: false }));
    } catch (e) {}

    // Native <textarea> / <input>
    if (isInputEl(editor)) {
      const ok = insertTextIntoEditor(editor, text);
      return { ok: ok, method: 'input' };
    }

    // Strategy 1: Blink native execCommand('insertText') — wait briefly before fallback
    // so editors that commit beforeinput asynchronously (e.g. Quill/Angular) do not get double-inserted.
    if (!getEditorText(editor)) {
      try {
        selectAllInEditor(editor);
        if (typeof document.execCommand === 'function') {
          document.execCommand('insertText', false, text);
        }
        if (hasTextCaseInsensitive(editor, targetNorm)) {
          return { ok: true, method: 'execCommand' };
        }
        await sleepMs(120);
        const cur1 = getEditorText(editor);
        if (cur1) {
          return { ok: hasTextCaseInsensitive(editor, targetNorm), method: 'execCommand' };
        }
      } catch (e) {}
    }

    // Strategy 2: Synthetic ClipboardEvent('paste') — ONLY if still completely empty after waiting
    if (!getEditorText(editor)) {
      try {
        selectAllInEditor(editor);
        const dt = new DataTransfer();
        dt.setData('text/plain', text);
        editor.dispatchEvent(new ClipboardEvent('paste', {
          bubbles: true,
          cancelable: true,
          composed: true,
          clipboardData: dt
        }));
        if (hasTextCaseInsensitive(editor, targetNorm)) {
          return { ok: true, method: 'paste' };
        }
        await sleepMs(120);
        const cur2 = getEditorText(editor);
        if (cur2) {
          return { ok: hasTextCaseInsensitive(editor, targetNorm), method: 'paste' };
        }
      } catch (e) {}
    }

    // Strategy 3: Direct DOM write — ONLY if still completely empty after waiting
    if (!getEditorText(editor)) {
      try {
        editor.classList.remove('ql-blank');
        let p = editor.querySelector('p');
        if (!p) {
          p = document.createElement('p');
          editor.textContent = '';
          editor.appendChild(p);
        }
        p.textContent = text;
        placeCaretAtEnd(p);
        editor.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
        editor.dispatchEvent(new Event('change', { bubbles: true }));
        await sleepMs(60);
        return { ok: hasTextCaseInsensitive(editor, targetNorm), method: 'dom' };
      } catch (e) {}
    }

    return { ok: hasTextCaseInsensitive(editor, targetNorm), method: 'unknown' };
  }

  async function replaceMcpTextAsync(editor, text) {
    const targetNorm = norm(text);
    if (isInputEl(editor)) {
      const ok = setNativeInputValue(editor, text) && hasTextCaseInsensitive(editor, targetNorm);
      return { ok: ok, method: 'input' };
    }
    try { editor.focus({ preventScroll: true }); } catch (e) {
      try { editor.focus(); } catch (e2) {}
    }
    try {
      selectAllInEditor(editor);
      if (typeof document.execCommand === 'function') {
        document.execCommand('insertText', false, text);
      }
      if (hasTextCaseInsensitive(editor, targetNorm)) {
        return { ok: true, method: 'replace-execCommand' };
      }
      await sleepMs(120);
      if (hasTextCaseInsensitive(editor, targetNorm)) {
        return { ok: true, method: 'replace-execCommand' };
      }
    } catch (e) {}
    try {
      editor.classList.remove('ql-blank');
      let p = editor.querySelector('p');
      if (!p) {
        p = document.createElement('p');
        editor.textContent = '';
        editor.appendChild(p);
      }
      p.textContent = text;
      placeCaretAtEnd(p);
      editor.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
      editor.dispatchEvent(new Event('change', { bubbles: true }));
      await sleepMs(60);
      return { ok: hasTextCaseInsensitive(editor, targetNorm), method: 'replace-dom' };
    } catch (e) {}
    return { ok: hasTextCaseInsensitive(editor, targetNorm), method: 'replace-unknown' };
  }

  async function prependMcpTextAsync(editor, prefixText, expectedToken) {
    const checkToken = norm(expectedToken || prefixText);
    if (startsWithTokenCaseInsensitive(getEditorText(editor), checkToken)) {
      return { ok: true, method: 'existing' };
    }

    try { editor.focus({ preventScroll: true }); } catch (e) {
      try { editor.focus(); } catch (e2) {}
    }
    try {
      editor.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
      editor.dispatchEvent(new Event('focus', { bubbles: false }));
    } catch (e) {}

    if (isInputEl(editor)) {
      const curVal = String(editor.value || '');
      const nextVal = prefixText + curVal.replace(/^[ \t]+/, '');
      setNativeInputValue(editor, nextVal);
      return { ok: startsWithTokenCaseInsensitive(getEditorText(editor), checkToken), method: 'prepend-input' };
    }

    const beforeText = getEditorText(editor);

    // Strategy 1: Place caret at start and insert via execCommand('insertText')
    try {
      placeCaretAtStart(editor);
      if (typeof document.execCommand === 'function') {
        document.execCommand('insertText', false, prefixText);
      }
      if (startsWithTokenCaseInsensitive(getEditorText(editor), checkToken)) {
        return { ok: true, method: 'prepend-execCommand' };
      }
      await sleepMs(120);
      const after1 = getEditorText(editor);
      if (startsWithTokenCaseInsensitive(after1, checkToken)) {
        return { ok: true, method: 'prepend-execCommand' };
      }
      if (after1 !== beforeText) {
        return { ok: false, method: 'prepend-execCommand' };
      }
    } catch (e) {}

    // Strategy 2: Synthetic ClipboardEvent('paste') at start — ONLY if editor text is unchanged
    if (getEditorText(editor) === beforeText) {
      try {
        placeCaretAtStart(editor);
        const dt = new DataTransfer();
        dt.setData('text/plain', prefixText);
        editor.dispatchEvent(new ClipboardEvent('paste', {
          bubbles: true,
          cancelable: true,
          composed: true,
          clipboardData: dt
        }));
        if (startsWithTokenCaseInsensitive(getEditorText(editor), checkToken)) {
          return { ok: true, method: 'prepend-paste' };
        }
        await sleepMs(120);
        const after2 = getEditorText(editor);
        if (startsWithTokenCaseInsensitive(after2, checkToken)) {
          return { ok: true, method: 'prepend-paste' };
        }
        if (after2 !== beforeText) {
          return { ok: false, method: 'prepend-paste' };
        }
      } catch (e) {}
    }

    // Strategy 3: Direct DOM prepend — ONLY if editor text is still unchanged
    if (getEditorText(editor) === beforeText) {
      try {
        editor.classList.remove('ql-blank');
        const firstP = editor.querySelector('p');
        const target = firstP || editor;
        target.insertBefore(document.createTextNode(prefixText), target.firstChild);
        placeCaretAtEnd(editor);
        editor.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
        editor.dispatchEvent(new Event('change', { bubbles: true }));
        await sleepMs(60);
        return { ok: startsWithTokenCaseInsensitive(getEditorText(editor), checkToken), method: 'prepend-dom' };
      } catch (e) {}
    }

    return { ok: startsWithTokenCaseInsensitive(getEditorText(editor), checkToken), method: 'prepend-unknown' };
  }

  async function replaceLeadingTriggerAsync(editor, triggerToken, replacementText) {
    const checkToken = norm(replacementText);
    if (startsWithTokenCaseInsensitive(getEditorText(editor), checkToken)) {
      return { ok: true, method: 'existing' };
    }

    try { editor.focus({ preventScroll: true }); } catch (e) {
      try { editor.focus(); } catch (e2) {}
    }
    try {
      editor.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
      editor.dispatchEvent(new Event('focus', { bubbles: false }));
    } catch (e) {}

    if (isInputEl(editor)) {
      const curVal = String(editor.value || '');
      const escaped = triggerToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp('^(\\s*)' + escaped + '(?=\\s|$)', 'i');
      const nextVal = re.test(curVal)
        ? curVal.replace(re, '$1' + replacementText)
        : (replacementText + ' ' + curVal.replace(/^[ \t]+/, ''));
      setNativeInputValue(editor, nextVal);
      return { ok: startsWithTokenCaseInsensitive(getEditorText(editor), checkToken), method: 'upgrade-trigger-input' };
    }

    const beforeText = getEditorText(editor);
    const range = findLeadingTokenRange(editor, triggerToken);
    if (!range) {
      return prependMcpTextAsync(editor, replacementText + ' ', checkToken);
    }

    try {
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
      if (typeof document.execCommand === 'function') {
        document.execCommand('insertText', false, replacementText);
      }
      if (startsWithTokenCaseInsensitive(getEditorText(editor), checkToken)) {
        return { ok: true, method: 'upgrade-trigger-execCommand' };
      }
      await sleepMs(120);
      const after1 = getEditorText(editor);
      if (startsWithTokenCaseInsensitive(after1, checkToken)) {
        return { ok: true, method: 'upgrade-trigger-execCommand' };
      }
      if (after1 !== beforeText) {
        return { ok: false, method: 'upgrade-trigger-execCommand' };
      }
    } catch (e) {}

    if (getEditorText(editor) === beforeText) {
      try {
        const range2 = findLeadingTokenRange(editor, triggerToken);
        if (range2) {
          range2.deleteContents();
          range2.insertNode(document.createTextNode(replacementText));
          editor.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
          editor.dispatchEvent(new Event('change', { bubbles: true }));
          await sleepMs(60);
          return { ok: startsWithTokenCaseInsensitive(getEditorText(editor), checkToken), method: 'upgrade-trigger-dom' };
        }
      } catch (e) {}
    }

    return { ok: startsWithTokenCaseInsensitive(getEditorText(editor), checkToken), method: 'upgrade-trigger-unknown' };
  }

  async function mountMcpConnector(connectorName, skillTrigger, source) {
    const cleanName = norm(connectorName !== undefined ? connectorName : config.mcpName);
    const cleanTrigger = norm(skillTrigger !== undefined ? skillTrigger : config.skillTrigger);
    const fullText = composeMcpTriggerText(cleanName, cleanTrigger);
    if (!fullText) return { ok: false, reason: 'no_config' };
    if (mcpMountInProgress) return { ok: false, reason: 'busy' };

    const editor = findPromptEditor();
    if (!editor) return { ok: false, reason: 'no_editor' };

    const nowTs = Date.now();
    const fullLow = fullText.toLowerCase();
    if (
      lastMcpInsertText === fullLow &&
      (nowTs - lastMcpInsertTs) < 1500 &&
      startsWithTokenCaseInsensitive(getEditorText(editor), fullText)
    ) {
      return {
        ok: true,
        alreadyPresent: true,
        triggerInserted: true,
        draftPreserved: false,
        text: fullText,
        method: 'cooldown'
      };
    }

    mcpMountInProgress = true;
    try {
      const existing = getEditorText(editor);
      const triggerLow = cleanTrigger.toLowerCase();
      let inserted = false;
      let alreadyPresent = false;
      let draftPreserved = false;
      let method = 'none';

      if (!existing) {
        const res = await insertMcpTextAsync(editor, fullText + ' ');
        inserted = Boolean(res && res.ok);
        method = (res && res.method) || 'unknown';
      } else if (startsWithTokenCaseInsensitive(existing, fullText)) {
        alreadyPresent = true;
        inserted = true;
        method = 'existing';
      } else if (cleanTrigger && existing.toLowerCase() === triggerLow) {
        const res = await replaceMcpTextAsync(editor, fullText + ' ');
        inserted = Boolean(res && res.ok);
        method = (res && res.method) || 'replace-unknown';
      } else if (source === 'auto') {
        draftPreserved = true;
      } else if (cleanTrigger && cleanName && startsWithTokenCaseInsensitive(existing, cleanTrigger)) {
        const res = await replaceLeadingTriggerAsync(editor, cleanTrigger, fullText);
        inserted = Boolean(res && res.ok);
        method = (res && res.method) || 'upgrade-trigger-unknown';
      } else if (cleanTrigger && cleanName && startsWithTokenCaseInsensitive(existing, cleanName)) {
        const res = await prependMcpTextAsync(editor, cleanTrigger + ' ', fullText);
        inserted = Boolean(res && res.ok);
        method = (res && res.method) || 'prepend-unknown';
      } else {
        const res = await prependMcpTextAsync(editor, fullText + ' ', fullText);
        inserted = Boolean(res && res.ok);
        method = (res && res.method) || 'prepend-unknown';
      }

      if (inserted && !alreadyPresent) {
        lastMcpInsertTs = Date.now();
        lastMcpInsertText = fullLow;
        placeCaretAtEnd(editor);
      }

      lastMcpInsertMeta = {
        ts: new Date().toISOString(),
        source: source || 'manual',
        method: method,
        alreadyPresent: alreadyPresent,
        inserted: inserted,
        draftPreserved: draftPreserved,
        text: fullText,
        resultEditorText: getEditorText(editor).slice(0, 160)
      };

      if (!inserted && !draftPreserved) {
        setDiag('填入失败（' + method + '），请手动输入：' + fullText);
        return { ok: false, reason: 'insert_failed', text: fullText, method: method };
      }

      const labelPrefix = source === 'auto' ? '新会话自动填入：' : '已填入：';
      const statusText = alreadyPresent
        ? '输入框已含：' + fullText
        : (draftPreserved ? ('保留现有草稿，未填入：' + fullText) : (labelPrefix + fullText + ' [' + method + ']'));
      stats.lastEvent = new Date().toLocaleTimeString() + ' · ' + statusText;
      setDiag(statusText);
      persistStats();

      return {
        ok: true,
        alreadyPresent: alreadyPresent,
        triggerInserted: inserted,
        draftPreserved: draftPreserved,
        text: fullText,
        method: method
      };
    } catch (e) {
      setDiag('填入异常，请手动输入');
      return { ok: false, reason: String(e && e.message ? e.message : e) };
    } finally {
      mcpMountInProgress = false;
    }
  }

  function maybeAutoMountMcp() {
    if (tornDown || !config.autoMountMcp || !(config.mcpName || config.skillTrigger) || mcpMountInProgress) return;
    const curPath = location.pathname || '';
    if (curPath !== lastMountObservedUrl) {
      const wasBlank = NEW_CHAT_PATH_RE.test(lastMountObservedUrl);
      const nowBlank = NEW_CHAT_PATH_RE.test(curPath);
      lastMountObservedUrl = curPath;
      if (nowBlank && !wasBlank) {
        blankPageEnteredTs = Date.now();
        autoMountedBlankSession = false;
        autoMountAttempts = 0;
      }
    }
    if (autoMountedBlankSession || autoMountAttempts >= MAX_AUTO_MOUNT_ATTEMPTS) return;
    if (!isBlankNewChatPage()) return;
    const now = Date.now();
    if (now - blankPageEnteredTs < AUTO_MOUNT_SETTLE_MS) return;
    if (now - lastAutoMountAttemptTs < 2500) return;
    if (now - lastMcpInsertTs < 1500) return;

    const editor = findPromptEditor();
    if (!editor) return;
    // Never interrupt when the user already started typing
    const existing = getEditorText(editor);
    const triggerNorm = norm(config.skillTrigger);
    const fullNorm = composeMcpTriggerText(config.mcpName, config.skillTrigger);
    if (
      existing &&
      (!triggerNorm || existing.toLowerCase() !== triggerNorm.toLowerCase()) &&
      (!fullNorm || existing.toLowerCase().indexOf(fullNorm.toLowerCase()) !== 0)
    ) {
      autoMountedBlankSession = true;
      return;
    }

    lastAutoMountAttemptTs = now;
    autoMountAttempts += 1;
    mountMcpConnector(config.mcpName, config.skillTrigger, 'auto').then(function (res) {
      if (res && (res.ok || res.reason === 'no_config' || res.reason === 'insert_failed')) {
        if (res.ok || autoMountAttempts >= MAX_AUTO_MOUNT_ATTEMPTS) {
          autoMountedBlankSession = true;
        }
      }
    });
  }

  function markHandled(respCtx) {
    if (respCtx.el) handledResponses.add(respCtx.el);
    if (respCtx.sig) {
      handledSignatures.add(respCtx.sig);
      if (handledSignatures.size > 100) {
        const first = handledSignatures.values().next().value;
        handledSignatures.delete(first);
      }
    }
  }

  function isHandled(respCtx) {
    if (respCtx.el && handledResponses.has(respCtx.el)) return true;
    if (respCtx.sig && handledSignatures.has(respCtx.sig)) return true;
    return false;
  }

  function verifyContinueSubmitted(respCtx, maxStreak, methodTag) {
    setTimeout(function () {
      try {
        const currentEditor = findPromptEditor();
        const cleared = !currentEditor || getEditorText(currentEditor) === '';
        const gen = isGeneratingNow(respCtx.el);
        if (cleared || gen.generating) {
          markHandled(respCtx);
          stats.autoContinues += 1;
          stats.autoContinueStreak += 1;
          stats.lastEvent = new Date().toLocaleTimeString()
            + ' · 自动续跑 (' + stats.autoContinueStreak + '/' + maxStreak + ')';
          setDiag('已自动发送续跑消息');
          persistStats();
        } else {
          lastAutoContinueTs = Date.now();
          setDiag('发送未生效，稍后自动重试');
        }
      } finally {
        clearAutoSending();
      }
    }, 550);
  }

  function fillAndSendContinueDom(editor, respCtx, textToSend, maxStreak) {
    try {
      const targetNorm = norm(textToSend);
      const hadEmpty = !getEditorText(editor);
      const composer = findComposerContainer(editor);
      const beforeButtons = hadEmpty ? new Set(composer ? queryButtons(composer) : []) : null;
      if (!editorAlreadyHasText(editor, targetNorm)) {
        insertTextIntoEditor(editor, textToSend);
      }

      let attempts = 0;
      const maxAttempts = 12;
      const startedAt = Date.now();
      const trySend = function () {
        attempts += 1;
        const sendBtn = findSendButton(editor, beforeButtons);
        if (sendBtn) {
          dispatchRealClick(sendBtn);
          verifyContinueSubmitted(respCtx, maxStreak, 'dom-click');
          return;
        }
        if (attempts < maxAttempts && (Date.now() - startedAt) < 2500) {
          setTimeout(trySend, 100);
          return;
        }
        placeCaretAtEnd(editor);
        ['keydown', 'keypress', 'keyup'].forEach(function (evType) {
          editor.dispatchEvent(new KeyboardEvent(evType, {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true,
            cancelable: true,
            composed: true
          }));
        });
        verifyContinueSubmitted(respCtx, maxStreak, 'dom-enter');
      };

      setTimeout(trySend, 120);
    } catch (e) {
      setDiag('自动发送异常，请稍后重试');
      clearAutoSending();
    }
  }

  function fillAndSendContinue(editor, respCtx) {
    const textToSend = norm(config.continueText) || DEFAULT_AUTO_CONTINUE_TEXT;
    const maxStreak = Number(config.maxAutoContinueStreak) || DEFAULT_MAX_AUTO_CONTINUE_STREAK;

    isAutoSending = true;
    autoSendingSinceTs = Date.now();
    lastAutoContinueTs = autoSendingSinceTs;
    stableCandidateKey = '';
    stableCandidateText = '';
    stableSinceTs = 0;

    if (isRuntimeAlive() && chrome.runtime.sendMessage) {
      try {
        chrome.runtime.sendMessage({ type: 'GAA_MAIN_SEND', text: textToSend }, function (res) {
          if (res && res.reason === 'send_locked') {
            setDiag('防重复发送冷却中');
            clearAutoSending();
            return;
          }
          if (chrome.runtime.lastError || !res || !res.ok) {
            fillAndSendContinueDom(editor, respCtx, textToSend, maxStreak);
            return;
          }
          verifyContinueSubmitted(respCtx, maxStreak, 'main-' + (res.method || 'ok'));
        });
        return;
      } catch (e) {}
    }

    fillAndSendContinueDom(editor, respCtx, textToSend, maxStreak);
  }

  function maybeAutoContinue(confContainers) {
    if (!config.enabled) {
      setDiag('已暂停自动运行');
      return false;
    }

    const now = Date.now();
    if (isAutoSending) {
      if (autoSendingSinceTs && (now - autoSendingSinceTs > AUTO_SENDING_TIMEOUT_MS)) {
        clearAutoSending();
      } else {
        setDiag('正在自动发送续跑消息...');
        return false;
      }
    }
    if (confContainers.length > 0) {
      setDiag('检测到工具授权请求，准备放行');
      return false;
    }

    if (location.pathname !== lastObservedUrl) {
      lastObservedUrl = location.pathname;
      if (stats.autoContinueStreak > 0) {
        resetStreak('');
      }
      stableCandidateKey = '';
      stableCandidateText = '';
      stableSinceTs = 0;
    }

    const maxStreak = Number(config.maxAutoContinueStreak) || DEFAULT_MAX_AUTO_CONTINUE_STREAK;
    if (stats.autoContinueStreak >= maxStreak) {
      setDiag('已达上限（' + maxStreak + ' 轮），请手动重置');
      return false;
    }
    if (now - lastAutoContinueTs < MIN_CONTINUE_INTERVAL_MS) {
      setDiag('发送间隔冷却中...');
      return false;
    }

    const editor = findPromptEditor();
    const respCtx = getLastResponseContext(confContainers, editor);
    if (!respCtx || !respCtx.text) {
      setDiag('待命中，等待对话回复');
      return false;
    }
    respCtx.sig = location.pathname + '|' + respCtx.text.slice(-260);

    if (isHandled(respCtx)) {
      setDiag('当前回复已续跑，等待下一轮');
      return false;
    }

    const gen = isGeneratingNow(respCtx.el);
    if (gen.generating) {
      stableCandidateKey = '';
      stableCandidateText = '';
      stableSinceTs = 0;
      setDiag('Gemini 正在回复中...');
      return false;
    }

    if (!shouldAutoContinue(respCtx.text)) {
      stableCandidateKey = '';
      stableCandidateText = '';
      stableSinceTs = 0;
      setDiag(FINAL_DONE_TAIL_RE.test(respCtx.text.slice(-300)) ? '任务已完成，等待新指令' : '待命中，等待新回复或续跑信号');
      return false;
    }

    if (stableCandidateKey !== respCtx.key || stableCandidateText !== respCtx.text) {
      stableCandidateKey = respCtx.key;
      stableCandidateText = respCtx.text;
      stableSinceTs = now;
      setDiag('检测到续跑信号，准备发送...');
      return false;
    }

    if (now - stableSinceTs < STABLE_MS_BEFORE_CONTINUE) {
      setDiag('检测到续跑信号，准备发送...');
      return false;
    }

    if (!editor) {
      setDiag('未检测到对话框输入框');
      return false;
    }
    const editorText = getEditorText(editor);
    const continueTextNorm = norm(config.continueText) || DEFAULT_AUTO_CONTINUE_TEXT;
    if (editorText !== '' && editorText !== continueTextNorm) {
      setDiag('输入框有草稿，已跳过续跑');
      return false;
    }

    fillAndSendContinue(editor, respCtx);
    return true;
  }

  function scanAndApprove() {
    if (tornDown) return 0;
    if (!isRuntimeAlive()) {
      teardown();
      return 0;
    }
    maybeAutoMountMcp();
    if (!config.enabled) {
      setDiag('已暂停自动运行');
      return 0;
    }

    const cards = findPendingCardContainers();
    let approved = 0;

    for (const card of cards) {
      const buttons = queryButtons(card);
      if (buttons.length < 2) continue;

      let candidate = null;
      for (const btn of buttons) {
        const label = getButtonLabel(btn);
        if (isAlwaysAllowLabel(label)) {
          candidate = btn;
          break;
        }
        if (!candidate && isAllowLabel(label)) {
          candidate = btn;
        }
      }

      if (!candidate || clickedButtons.has(candidate)) continue;
      if (!canClickNow()) break;

      clickedButtons.add(candidate);
      clickTimestamps.push(Date.now());
      const labelTxt = getButtonLabel(candidate);
      dispatchRealClick(candidate);
      approved++;
      stats.clicks += 1;
      stats.lastEvent = new Date().toLocaleTimeString() + ' · 已允许：' + labelTxt;
      setDiag('已自动允许：' + labelTxt);
      persistStats();
    }

    if (approved === 0) {
      maybeAutoContinue(cards);
    }
    return approved;
  }

  function onManualKeydown(ev) {
    if (tornDown || isAutoSending || !ev.isTrusted) return;
    if (ev.key !== 'Enter' || ev.shiftKey || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    const editor = findPromptEditor();
    if (editor && (ev.target === editor || editor.contains(ev.target)) && getEditorText(editor)) {
      if (stats.autoContinueStreak > 0) resetStreak('');
    }
  }

  function onManualClick(ev) {
    if (tornDown || isAutoSending || !ev.isTrusted) return;
    const btn = ev.target && ev.target.closest ? ev.target.closest(BUTTON_SELECTOR) : null;
    if (btn && isSendButton(btn) && stats.autoContinueStreak > 0) {
      resetStreak('');
    }
  }

  function bindManualSendResetListeners() {
    document.addEventListener('keydown', onManualKeydown, true);
    document.addEventListener('click', onManualClick, true);
  }

  function onStorageChanged(changes, area) {
    if (tornDown || area !== 'local') return;
    if (changes.aa_enabled) config.enabled = !!changes.aa_enabled.newValue;
    if (changes.aa_continue_text && typeof changes.aa_continue_text.newValue === 'string') {
      config.continueText = changes.aa_continue_text.newValue.trim() || DEFAULT_AUTO_CONTINUE_TEXT;
    }
    if (changes.aa_max_streak && typeof changes.aa_max_streak.newValue === 'number') {
      config.maxAutoContinueStreak = changes.aa_max_streak.newValue > 0
        ? changes.aa_max_streak.newValue
        : DEFAULT_MAX_AUTO_CONTINUE_STREAK;
    }
    if (changes.aa_auto_continue_streak && typeof changes.aa_auto_continue_streak.newValue === 'number') {
      stats.autoContinueStreak = changes.aa_auto_continue_streak.newValue;
    }
    if (changes.aa_mcp_name && typeof changes.aa_mcp_name.newValue === 'string') {
      config.mcpName = changes.aa_mcp_name.newValue.trim();
    }
    if (changes.aa_skill_trigger && typeof changes.aa_skill_trigger.newValue === 'string') {
      config.skillTrigger = changes.aa_skill_trigger.newValue.trim();
    }
    if (changes.aa_auto_mount_mcp) {
      const nextAuto = changes.aa_auto_mount_mcp.newValue === true;
      if (nextAuto && !config.autoMountMcp) {
        autoMountedBlankSession = false;
        autoMountAttempts = 0;
        blankPageEnteredTs = Date.now() - AUTO_MOUNT_SETTLE_MS;
      }
      config.autoMountMcp = nextAuto;
    }
    syncKeepAwakeFlag();
    if (config.enabled || config.autoMountMcp) scanAndApprove();
  }

  function onRuntimeMessage(msg, _sender, sendResponse) {
    if (tornDown || !msg || typeof msg !== 'object') return;
    if (msg.type === 'GAA_MOUNT_MCP') {
      mountMcpConnector(msg.connectorName, msg.skillTrigger, msg.source || 'manual').then(sendResponse);
      return true;
    }
    if (msg.type === 'GAA_INSERT_TEXT') {
      const editor = findPromptEditor();
      if (!editor) {
        sendResponse({ ok: false, reason: 'no_editor' });
        return true;
      }
      const text = String(msg.text || '');
      const existing = getEditorText(editor);
      const triggerNorm = norm(msg.skillTrigger || config.skillTrigger || '');
      if (existing && (!triggerNorm || existing.toLowerCase() !== triggerNorm.toLowerCase())) {
        sendResponse({ ok: false, reason: 'draft_exists' });
        return true;
      }
      const ok = existing ? replaceEditorText(editor, text) : insertTextIntoEditor(editor, text);
      if (ok) {
        placeCaretAtEnd(editor);
        setDiag('已填入自检指令，请确认发送');
      }
      sendResponse({ ok: ok, reason: ok ? '' : 'insert_failed' });
      return true;
    }
    if (msg.type === 'GAA_SCAN') {
      const count = scanAndApprove();
      sendResponse({ ok: true, approved: count, stats: stats, enabled: config.enabled });
      return true;
    }
    if (msg.type === 'GAA_RESET_STREAK') {
      resetStreak('已重置连续计数');
      sendResponse({ ok: true, stats: stats });
      return true;
    }
    if (msg.type === 'GAA_STATUS') {
      sendResponse({
        ok: true,
        stats: stats,
        enabled: config.enabled,
        autoContinueMode: 'smart',
        continueText: config.continueText,
        maxAutoContinueStreak: config.maxAutoContinueStreak
      });
      return true;
    }
    if (msg.type === 'GAA_DIAG_SNAPSHOT') {
      try {
        const cards = findPendingCardContainers();
        const editor = findPromptEditor();
        const composer = editor ? findComposerContainer(editor) : null;
        const respCtx = getLastResponseContext(cards, editor);
        const gen = isGeneratingNow(respCtx ? respCtx.el : null);
        const rawLines = respCtx && respCtx.text
          ? respCtx.text.split(/\r?\n/).map(function (ln) { return ln.trim(); }).filter(Boolean)
          : [];
        const cleanedLines = stripTrailingStatusNoise(rawLines);
        const ds = (document.documentElement && document.documentElement.dataset) || {};
        const composerBtns = composer ? queryButtons(composer).slice(0, 12).map(function (b) {
          return {
            tag: b.tagName,
            label: getButtonAccessibleLabel(b).slice(0, 60),
            disabled: isDisabled(b)
          };
        }) : [];
        const extVersion = (function () {
          try {
            return (chrome.runtime && typeof chrome.runtime.getManifest === 'function' && chrome.runtime.getManifest().version) || 'unknown';
          } catch (e) {
            return 'unknown';
          }
        })();
        sendResponse({
          ok: true,
          snapshot: {
            ts: new Date().toISOString(),
            url: location.href,
            version: extVersion,
            mode: 'smart',
            config: config,
            stats: stats,
            mcpDiag: {
              isBlankNewChat: isBlankNewChatPage(),
              composeText: composeMcpTriggerText(config.mcpName, config.skillTrigger),
              autoMountedBlankSession: autoMountedBlankSession,
              autoMountAttempts: autoMountAttempts,
              lastInsert: lastMcpInsertMeta
            },
            layoutCollapsed: isLayoutCollapsed(),
            pendingCardsCount: cards.length,
            pendingCardButtons: cards.slice(0, 4).map(function (c) {
              return queryButtons(c).map(function (b) { return getButtonLabel(b).slice(0, 50); });
            }),
            generating: gen,
            netDataset: {
              aaNetActive: ds.aaNetActive || null,
              aaNetLastActivityAgeMs: ds.aaNetLastActivity ? (Date.now() - Number(ds.aaNetLastActivity)) : null,
              aaKeepAwake: ds.aaKeepAwake || null
            },
            editor: editor ? {
              tag: editor.tagName,
              role: editor.getAttribute('role') || '',
              textLen: getEditorText(editor).length
            } : null,
            composerButtons: composerBtns,
            response: respCtx ? {
              source: respCtx.source,
              key: respCtx.key,
              textLen: respCtx.text.length,
              hasMarker: hasExplicitAutoContinueMarker(respCtx.text),
              shouldContinue: shouldAutoContinue(respCtx.text),
              handled: isHandled(Object.assign({}, respCtx, {
                sig: location.pathname + '|' + respCtx.text.slice(-260)
              })),
              rawTailLines: rawLines.slice(-8),
              cleanedTailLines: cleanedLines.slice(-8)
            } : null
          }
        });
      } catch (e) {
        sendResponse({ ok: false, error: String(e && e.message ? e.message : e) });
      }
      return true;
    }
  }

  function teardown() {
    if (tornDown) return;
    tornDown = true;
    root.__GEMINI_ALWAYS_ALLOW__ = false;
    try { if (observer) observer.disconnect(); } catch (e) {}
    try { if (scanTimer) clearInterval(scanTimer); } catch (e) {}
    try { if (reconnectTimer) clearTimeout(reconnectTimer); } catch (e) {}
    try { if (activePort) activePort.disconnect(); } catch (e) {}
    try { document.removeEventListener('keydown', onManualKeydown, true); } catch (e) {}
    try { document.removeEventListener('click', onManualClick, true); } catch (e) {}
    try {
      if (isRuntimeAlive()) {
        chrome.storage.onChanged.removeListener(onStorageChanged);
        chrome.runtime.onMessage.removeListener(onRuntimeMessage);
      }
    } catch (e) {}
  }

  root.__GEMINI_ALWAYS_ALLOW_TEARDOWN__ = teardown;

  function loadSettings() {
    if (!isRuntimeAlive()) {
      teardown();
      return;
    }
    try {
      chrome.storage.local.get([
        'aa_enabled',
        'aa_continue_text',
        'aa_max_streak',
        'aa_clicks',
        'aa_auto_continues',
        'aa_auto_continue_streak',
        'aa_last_event',
        'aa_mcp_name',
        'aa_skill_trigger',
        'aa_auto_mount_mcp'
      ], function (res) {
        if (tornDown || !res) return;
        if (typeof res.aa_enabled === 'boolean') config.enabled = res.aa_enabled;
        if (typeof res.aa_continue_text === 'string' && res.aa_continue_text.trim()) {
          config.continueText = res.aa_continue_text.trim();
        }
        if (typeof res.aa_max_streak === 'number' && res.aa_max_streak > 0) {
          config.maxAutoContinueStreak = res.aa_max_streak;
        }
        if (typeof res.aa_mcp_name === 'string') config.mcpName = res.aa_mcp_name.trim();
        if (typeof res.aa_skill_trigger === 'string') config.skillTrigger = res.aa_skill_trigger.trim();
        config.autoMountMcp = res.aa_auto_mount_mcp === true;
        if (typeof res.aa_clicks === 'number') stats.clicks = res.aa_clicks;
        if (typeof res.aa_auto_continues === 'number') stats.autoContinues = res.aa_auto_continues;
        if (typeof res.aa_auto_continue_streak === 'number') stats.autoContinueStreak = res.aa_auto_continue_streak;
        if (typeof res.aa_last_event === 'string') stats.lastEvent = res.aa_last_event;
        syncKeepAwakeFlag();
        scanAndApprove();
      });
    } catch (e) {
      syncKeepAwakeFlag();
    }
  }

  try {
    if (isRuntimeAlive()) {
      chrome.storage.onChanged.addListener(onStorageChanged);
      chrome.runtime.onMessage.addListener(onRuntimeMessage);
    }
  } catch (e) {}

  function connectKeepAlivePort() {
    if (tornDown) return;
    if (!isRuntimeAlive()) {
      teardown();
      return;
    }
    try {
      const port = chrome.runtime.connect({ name: 'gaa-keepalive' });
      activePort = port;
      port.onMessage.addListener(function (msg) {
        if (tornDown) return;
        if (msg && msg.type === 'GAA_TICK') {
          try { port.postMessage({ type: 'GAA_PONG', ts: Date.now() }); } catch (e) {}
          scanAndApprove();
        }
      });
      port.onDisconnect.addListener(function () {
        activePort = null;
        if (tornDown) return;
        if (!isRuntimeAlive()) {
          teardown();
          return;
        }
        reconnectTimer = setTimeout(connectKeepAlivePort, 2000);
      });
    } catch (e) {
      if (!isRuntimeAlive()) teardown();
    }
  }

  bindManualSendResetListeners();
  loadSettings();
  connectKeepAlivePort();
  observer = new MutationObserver(function () {
    scanAndApprove();
  });
  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
  }
  scanTimer = setInterval(scanAndApprove, 400);
})(typeof globalThis !== 'undefined' ? globalThis : window);
