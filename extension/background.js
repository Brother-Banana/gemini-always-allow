(function () {
  'use strict';

  const ALARM_NAME = 'gaa_keepalive';
  const OFFSCREEN_PATH = 'offscreen.html';
  const MIN_BROADCAST_INTERVAL_MS = 1000;
  const REINJECT_COOLDOWN_MS = 30000;
  const GEMINI_URL_PATTERNS = [
    'https://gemini.google.com/*',
    'https://*.gemini.google.com/*',
    'https://*.gemini.google/*'
  ];

  const activePorts = new Map(); // tabId -> Set<port>
  const lastReinjectByTab = new Map(); // tabId -> timestamp
  let enabled = true;
  let lastBroadcastTs = 0;
  let creatingOffscreenPromise = null;

  function reinjectTab(tabId, force) {
    if (!tabId || !chrome.scripting || typeof chrome.scripting.executeScript !== 'function') return;
    const now = Date.now();
    const prevTs = lastReinjectByTab.get(tabId) || 0;
    if (!force && (now - prevTs < REINJECT_COOLDOWN_MS)) return;
    lastReinjectByTab.set(tabId, now);
    try {
      chrome.scripting.executeScript({
        target: { tabId: tabId },
        world: 'MAIN',
        files: ['keep-awake.js']
      }, function () { void chrome.runtime.lastError; });
      chrome.scripting.executeScript({
        target: { tabId: tabId },
        files: ['content.js']
      }, function () { void chrome.runtime.lastError; });
    } catch (e) {}
  }

  function isGeminiUrl(url) {
    return typeof url === 'string' && /^https:\/\/([^/]+\.)?gemini\.google(\.com)?\//i.test(url);
  }

  function protectTabFromDiscard(tabId) {
    if (!tabId || !enabled) return;
    try {
      chrome.tabs.update(tabId, { autoDiscardable: false }, function () {
        void chrome.runtime.lastError;
      });
    } catch (e) {}
  }

  function protectAllGeminiTabs() {
    if (!enabled) return;
    try {
      chrome.tabs.query({ url: GEMINI_URL_PATTERNS }, function (tabs) {
        if (chrome.runtime.lastError || !Array.isArray(tabs)) return;
        for (const tab of tabs) {
          if (tab && tab.id && tab.autoDiscardable !== false) {
            protectTabFromDiscard(tab.id);
          }
        }
      });
    } catch (e) {}
  }

  async function ensureOffscreenDocument() {
    if (!enabled || !chrome.offscreen) return;
    try {
      const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_PATH);
      if (typeof chrome.runtime.getContexts === 'function') {
        const contexts = await chrome.runtime.getContexts({
          contextTypes: ['OFFSCREEN_DOCUMENT'],
          documentUrls: [offscreenUrl]
        });
        if (Array.isArray(contexts) && contexts.length > 0) {
          return;
        }
      }
      if (creatingOffscreenPromise) {
        await creatingOffscreenPromise;
        return;
      }
      creatingOffscreenPromise = chrome.offscreen.createDocument({
        url: OFFSCREEN_PATH,
        reasons: ['WORKERS'],
        justification: 'Drive background tab scan ticks for Gemini auto-approve and auto-continue without debugger API.'
      });
      await creatingOffscreenPromise;
    } catch (e) {
      // Ignore if already created or offscreen unavailable
    } finally {
      creatingOffscreenPromise = null;
    }
  }

  async function closeOffscreenDocumentIfOpen() {
    if (!chrome.offscreen) return;
    try {
      const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_PATH);
      if (typeof chrome.runtime.getContexts === 'function') {
        const contexts = await chrome.runtime.getContexts({
          contextTypes: ['OFFSCREEN_DOCUMENT'],
          documentUrls: [offscreenUrl]
        });
        if (!Array.isArray(contexts) || contexts.length === 0) return;
      }
      await chrome.offscreen.closeDocument();
    } catch (e) {}
  }

  function loadSettings() {
    try {
      chrome.storage.local.get(['aa_enabled'], function (res) {
        enabled = res.aa_enabled !== false;
        if (enabled) {
          ensureOffscreenDocument();
          protectAllGeminiTabs();
        } else {
          closeOffscreenDocumentIfOpen();
        }
      });
    } catch (e) {}
  }

  function broadcastTickToGeminiTabs() {
    if (!enabled) return;
    const now = Date.now();
    if (now - lastBroadcastTs < MIN_BROADCAST_INTERVAL_MS) return;
    lastBroadcastTs = now;

    const notifiedTabIds = new Set();
    for (const [tabId, ports] of activePorts.entries()) {
      for (const port of ports) {
        try {
          port.postMessage({ type: 'GAA_TICK', ts: now });
          if (tabId) notifiedTabIds.add(tabId);
        } catch (e) {
          ports.delete(port);
        }
      }
      if (ports.size === 0) {
        activePorts.delete(tabId);
      }
    }

    try {
      chrome.tabs.query({ url: GEMINI_URL_PATTERNS }, function (tabs) {
        if (chrome.runtime.lastError || !Array.isArray(tabs)) return;
        for (const tab of tabs) {
          if (!tab || !tab.id) continue;
          if (tab.autoDiscardable !== false) {
            protectTabFromDiscard(tab.id);
          }
          if (!notifiedTabIds.has(tab.id)) {
            try {
              chrome.tabs.sendMessage(tab.id, { type: 'GAA_SCAN' }, function () {
                if (chrome.runtime.lastError && tab.status !== 'loading' && isGeminiUrl(tab.url || '')) {
                  reinjectTab(tab.id, false);
                }
              });
            } catch (e) {}
          }
        }
      });
    } catch (e) {}
  }

  /**
   * Executed in MAIN world via chrome.scripting.executeScript so React/Lexical/Quill/Angular
   * state updates work even when the tab is backgrounded or unfocused without debugger banners.
   */
  async function mainWorldInsertAndSend(textToSend) {
    const norm = function (s) {
      return String(s || '').replace(/\s+/g, ' ').trim();
    };
    const sleep = function (ms) {
      if (typeof window.__GAA_SLEEP__ === 'function') {
        return window.__GAA_SLEEP__(ms);
      }
      return new Promise(function (resolve) { setTimeout(resolve, ms); });
    };
    const isInputEl = function (el) {
      return Boolean(el && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT'));
    };
    const getEditorText = function (el) {
      if (!el) return '';
      if (isInputEl(el)) return norm(el.value || '');
      return norm(el.innerText || el.textContent || '');
    };
    const isLayoutCollapsed = function () {
      try {
        if (!document.body) return false;
        const r = document.body.getBoundingClientRect();
        return r.width === 0 || r.height === 0;
      } catch (e) {
        return false;
      }
    };
    const isVisible = function (el) {
      if (!el || !el.isConnected) return false;
      if (el.hidden || (el.closest && el.closest('[hidden], [aria-hidden="true"]'))) return false;
      const st = window.getComputedStyle(el);
      if (!st || st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') return false;
      if (isLayoutCollapsed()) return true;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const isInNav = function (el) {
      return Boolean(el && el.closest && el.closest('nav, [role="navigation"], aside, header'));
    };
    const isBtnDisabled = function (btn) {
      if (!btn || !btn.isConnected || !isVisible(btn)) return true;
      if (btn.disabled || btn.readOnly) return true;
      if (norm(btn.getAttribute('aria-disabled')) === 'true') return true;
      if (btn.classList && (btn.classList.contains('mat-mdc-button-disabled') || btn.classList.contains('lm-disabled'))) {
        return true;
      }
      const st = window.getComputedStyle(btn);
      return Boolean(st && st.pointerEvents === 'none');
    };
    const getBtnLabel = function (btn) {
      let txt = '';
      try {
        const clone = btn.cloneNode(true);
        if (clone.querySelectorAll) {
          clone.querySelectorAll('mat-icon, svg, .mat-icon, [aria-hidden="true"]').forEach(function (n) { n.remove(); });
        }
        txt = norm(clone.textContent);
      } catch (e) {}
      return norm(
        btn.getAttribute('aria-label') ||
        btn.getAttribute('mattooltip') ||
        btn.getAttribute('title') ||
        txt
      );
    };

    const editorSelector = [
      'rich-textarea div.ql-editor[contenteditable="true"]',
      'div.ql-editor[contenteditable="true"]',
      'rich-textarea [contenteditable="true"]',
      '[role="textbox"][contenteditable="true"]',
      '[contenteditable="true"]',
      'textarea',
      '[role="textbox"]'
    ].join(', ');
    const preferRe = /(?:ask|gemini|prompt|message|enter|chat|问|输入|消息|提问)/i;
    const excludeRe = /(?:search|filter|find|搜索|筛选|查找)/i;
    const collapsed = isLayoutCollapsed();

    const queryAllDeep = function (selector, scope) {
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
    };

    const rawEditors = queryAllDeep(editorSelector, document).filter(function (el) {
      if (!isVisible(el) || isBtnDisabled(el) || isInNav(el)) return false;
      const meta = norm(
        (el.getAttribute('aria-label') || '') + ' ' +
        (el.getAttribute('placeholder') || '') + ' ' +
        (el.getAttribute('data-placeholder') || '')
      );
      if (meta && excludeRe.test(meta)) return false;
      if (!collapsed) {
        const r = el.getBoundingClientRect();
        if (r.width < 80 || r.height < 14) return false;
      }
      return true;
    });
    const leafEditors = rawEditors.filter(function (el) {
      return !rawEditors.some(function (other) { return other !== el && el.contains(other); });
    });
    leafEditors.sort(function (a, b) {
      const aMeta = norm((a.getAttribute('aria-label') || '') + ' ' + (a.getAttribute('placeholder') || ''));
      const bMeta = norm((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('placeholder') || ''));
      const aPref = preferRe.test(aMeta) ? 1 : 0;
      const bPref = preferRe.test(bMeta) ? 1 : 0;
      if (aPref !== bPref) return bPref - aPref;
      if (!collapsed) return b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom;
      return 0;
    });

    const editor = leafEditors[0] || null;
    if (!editor) {
      return { ok: false, reason: 'editor_not_found' };
    }

    const targetNorm = norm(textToSend);
    const nowTs = Date.now();
    if (window.__GAA_MAIN_SEND_LOCK_TS__ && (nowTs - window.__GAA_MAIN_SEND_LOCK_TS__ < 3000)) {
      return { ok: false, reason: 'send_locked' };
    }
    window.__GAA_MAIN_SEND_LOCK_TS__ = nowTs;

    const currentNorm = getEditorText(editor);
    if (currentNorm && currentNorm !== targetNorm) {
      // If editor already contains duplicated/partial target text, do not append again
      if (currentNorm.indexOf(targetNorm) === -1) {
        return { ok: false, reason: 'editor_has_user_text' };
      }
    }

    const queryBtns = function (scope) {
      const raw = queryAllDeep('button, [role="button"]', scope || document);
      return raw.filter(function (b) {
        if (isBtnDisabled(b) || isInNav(b)) return false;
        const p = b.parentElement && b.parentElement.closest ? b.parentElement.closest('button, [role="button"]') : null;
        if (p && p !== b && (!scope || scope.contains(p)) && !isBtnDisabled(p)) return false;
        return true;
      });
    };

    const findComposer = function (ed) {
      let best = ed.parentElement;
      let cur = ed.parentElement;
      for (let d = 0; d < 7 && cur && cur !== document.body && cur !== document.documentElement; d++) {
        if (cur.tagName === 'MAIN' || cur.getAttribute('role') === 'main') break;
        const r = cur.getBoundingClientRect();
        if (collapsed || (r.height > 0 && r.height <= 360)) {
          best = cur;
        } else {
          break;
        }
        cur = cur.parentElement;
      }
      return best;
    };

    const composer = findComposer(editor);
    const beforeButtons = new Set(composer ? queryBtns(composer) : []);

    const placeCaretAtEnd = function (el) {
      try {
        const sel = window.getSelection();
        if (!sel) return;
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      } catch (e) {}
    };

    const selectAllInEditor = function (el) {
      try {
        const sel = window.getSelection();
        if (!sel) return;
        const range = document.createRange();
        range.selectNodeContents(el);
        sel.removeAllRanges();
        sel.addRange(range);
      } catch (e) {}
    };

    const hasInsertedText = function () {
      const cur = getEditorText(editor);
      return Boolean(cur && (cur === targetNorm || cur.indexOf(targetNorm) !== -1));
    };

    const hadEmptyEditor = !currentNorm;
    let insertMethod = 'already_filled';
    if (!hasInsertedText()) {
      try { editor.focus({ preventScroll: true }); } catch (e) {
        try { editor.focus(); } catch (e2) {}
      }
      try {
        editor.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
        editor.dispatchEvent(new Event('focus', { bubbles: false }));
      } catch (e) {}

      let filled = false;

      // Strategy 0: Native <textarea> / <input> (React controlled inputs)
      if (isInputEl(editor)) {
        try {
          const proto = editor.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
          const desc = Object.getOwnPropertyDescriptor(proto, 'value');
          const prevVal = editor.value;
          if (desc && desc.set) {
            desc.set.call(editor, textToSend);
          } else {
            editor.value = textToSend;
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
              data: textToSend
            }));
          } catch (e) {
            editor.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
          }
          editor.dispatchEvent(new Event('change', { bubbles: true }));
          await sleep(60);
          filled = hasInsertedText();
          if (filled) insertMethod = 'textarea';
        } catch (e) {}
      }

      // Strategy 1: Quill instance directly if present (legacy Angular UI)
      if (!filled && !isInputEl(editor) && !getEditorText(editor)) {
        try {
          const container = editor.closest ? editor.closest('.ql-container') : null;
          const quill = editor.__quill || (container && container.__quill) || null;
          if (quill && typeof quill.setText === 'function') {
            quill.setText(textToSend, 'user');
            await sleep(60);
            filled = hasInsertedText();
            if (filled) insertMethod = 'quill';
          }
        } catch (e) {}
      }

      // Strategy 2: Blink native execCommand('insertText') (React Lexical/Slate/ProseMirror/Quill)
      if (!filled && !isInputEl(editor) && !getEditorText(editor)) {
        try {
          selectAllInEditor(editor);
          if (typeof document.execCommand === 'function') {
            document.execCommand('insertText', false, textToSend);
          }
          await sleep(80);
          filled = hasInsertedText();
          if (filled) insertMethod = 'execCommand';
        } catch (e) {}
      }

      // Strategy 3: Synthetic paste event (only if editor is STILL completely empty after Strategy 2)
      if (!filled && !isInputEl(editor) && !getEditorText(editor)) {
        try {
          selectAllInEditor(editor);
          const dt = new DataTransfer();
          dt.setData('text/plain', textToSend);
          editor.dispatchEvent(new ClipboardEvent('paste', {
            bubbles: true,
            cancelable: true,
            composed: true,
            clipboardData: dt
          }));
          await sleep(80);
          filled = hasInsertedText();
          if (filled) insertMethod = 'paste';
        } catch (e) {}
      }

      // Strategy 4: Direct DOM + non-duplicating input/change notification (only if STILL empty)
      if (!filled && !isInputEl(editor) && !getEditorText(editor)) {
        try {
          editor.classList.remove('ql-blank');
          let p = editor.querySelector('p');
          if (!p) {
            p = document.createElement('p');
            editor.textContent = '';
            editor.appendChild(p);
          }
          p.textContent = textToSend;
          placeCaretAtEnd(p);
          editor.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
          editor.dispatchEvent(new Event('change', { bubbles: true }));
          await sleep(60);
          filled = hasInsertedText();
          if (filled) insertMethod = 'dom';
        } catch (e) {}
      }

      if (!filled && !hasInsertedText()) {
        return { ok: false, reason: 'insert_failed' };
      }
    }

    const sendLabelRe = /^(?:send(?:\s+(?:message|prompt))?|submit(?:\s+prompt)?|发送(?:消息)?|提交)$/i;
    const nonSendRe = /(?:dictate|mic|microphone|voice|record|stop|cancel|upload|attach|file|image|photo|tool|menu|model|mode|picker|settings|close|search|copy|edit|good|bad|redo|share|more|notebook|sidebar|语音|麦克风|听写|停止|取消|上传|附件|工具|菜单|模型|模式|设置|关闭|搜索|复制|编辑)/i;

    const findSendBtn = function () {
      // Tier 1: State-diff newly enabled button inside composer (framework & label agnostic)
      if (composer && hadEmptyEditor) {
        const newlyReady = queryBtns(composer).filter(function (b) {
          return !beforeButtons.has(b) && !nonSendRe.test(getBtnLabel(b));
        });
        if (newlyReady.length > 0) return newlyReady[newlyReady.length - 1];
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
        if (isBtnDisabled(btn) || isInNav(btn)) continue;
        const lbl = getBtnLabel(btn);
        if (!nonSendRe.test(lbl)) return btn;
      }
      for (const btn of queryBtns(document)) {
        const lbl = getBtnLabel(btn);
        if (nonSendRe.test(lbl)) continue;
        if (sendLabelRe.test(lbl) || /(?:send\s+message|发送消息)/i.test(lbl)) return btn;
        const icon = btn.querySelector('mat-icon[fonticon="send"], mat-icon[data-mat-icon-name="send"], .send-button-icon');
        if (icon && isVisible(icon)) return btn;
      }

      // Tier 3: Spatial fallback - rightmost non-excluded button inside composer near editor
      if (composer && !collapsed) {
        const edRect = editor.getBoundingClientRect();
        const spatial = queryBtns(composer).filter(function (b) {
          const lbl = getBtnLabel(b);
          if (nonSendRe.test(lbl)) return false;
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
    };

    const triggerClick = function (btn) {
      const rect = btn.getBoundingClientRect();
      const base = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
        button: 0,
        buttons: 1
      };
      try { btn.dispatchEvent(new PointerEvent('pointerdown', Object.assign({}, base, { pointerType: 'mouse', isPrimary: true }))); } catch (e) {}
      try { btn.dispatchEvent(new MouseEvent('mousedown', base)); } catch (e) {}
      try { btn.dispatchEvent(new PointerEvent('pointerup', Object.assign({}, base, { pointerType: 'mouse', isPrimary: true, buttons: 0 }))); } catch (e) {}
      try { btn.dispatchEvent(new MouseEvent('mouseup', Object.assign({}, base, { buttons: 0 }))); } catch (e) {}
      btn.click();
    };

    // Wait briefly via unthrottled Worker sleep for React/Angular to enable the Send button
    for (let attempt = 0; attempt < 15; attempt++) {
      const sendBtn = findSendBtn();
      if (sendBtn) {
        triggerClick(sendBtn);
        return { ok: true, method: insertMethod + '+click', attempts: attempt + 1 };
      }
      await sleep(80);
    }

    // Fallback: dispatch Enter key sequence directly on editor
    if (!isInputEl(editor)) placeCaretAtEnd(editor);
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
    return { ok: true, method: insertMethod + '+enter' };
  }

  async function executeMainWorldSend(tabId, text) {
    if (!tabId || !chrome.scripting || typeof chrome.scripting.executeScript !== 'function') {
      return { ok: false, reason: 'scripting_unavailable' };
    }
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tabId },
        world: 'MAIN',
        func: mainWorldInsertAndSend,
        args: [text]
      });
      const first = Array.isArray(results) && results[0] ? results[0].result : null;
      return first || { ok: false, reason: 'empty_result' };
    } catch (e) {
      return { ok: false, reason: String(e && e.message ? e.message : e) };
    }
  }

  /**
   * Executed in MAIN world on Gemini's Skill / Gem creation page to auto-fill
   * Name, Description (required on Skills), and Instructions, then click Create/Save.
   */
  async function mainWorldAutoCreateSkill(skillName, skillDescription, skillInstructions, lang) {
    const isEn = lang === 'en';
    const norm = function (s) {
      return String(s || '').replace(/\s+/g, ' ').trim();
    };
    const sleep = function (ms) {
      return new Promise(function (resolve) { setTimeout(resolve, ms); });
    };

    const showToast = function (kind, title, detail, autoHideMs) {
      try {
        const TOAST_ID = 'gaa-skill-installer-toast';
        let box = document.getElementById(TOAST_ID);
        if (!box) {
          box = document.createElement('div');
          box.id = TOAST_ID;
          box.style.cssText = [
            'position:fixed',
            'top:16px',
            'right:16px',
            'z-index:2147483647',
            'max-width:340px',
            'padding:12px 14px',
            'border-radius:12px',
            'border:1px solid #d5d1c6',
            'background:#ffffff',
            'color:#2c2a26',
            'box-shadow:0 8px 24px rgba(20,18,14,0.14)',
            'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif',
            'font-size:12.5px',
            'line-height:1.5',
            'transition:opacity 0.2s ease'
          ].join(';');
          document.body.appendChild(box);
        }
        const palette = kind === 'ok'
          ? { border: '#a7f3d0', bg: '#f0fdf4', accent: '#047857' }
          : kind === 'warn'
            ? { border: '#fde68a', bg: '#fffbeb', accent: '#b45309' }
            : { border: '#bae6fd', bg: '#f8fafc', accent: '#0f766e' };
        box.style.borderColor = palette.border;
        box.style.background = palette.bg;
        box.innerHTML = '';

        const header = document.createElement('div');
        header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;font-weight:700;color:' + palette.accent + ';margin-bottom:4px;';
        const titleSpan = document.createElement('span');
        titleSpan.textContent = title;
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.textContent = '×';
        closeBtn.style.cssText = 'border:none;background:transparent;color:#6f6a60;font-size:16px;line-height:1;cursor:pointer;padding:0 2px;';
        closeBtn.onclick = function () { box.remove(); };
        header.appendChild(titleSpan);
        header.appendChild(closeBtn);
        box.appendChild(header);

        if (detail) {
          const body = document.createElement('div');
          body.style.cssText = 'color:#3f3c36;font-size:12px;word-break:break-word;';
          body.textContent = detail;
          box.appendChild(body);
        }

        if (box._gaaTimer) clearTimeout(box._gaaTimer);
        if (autoHideMs && autoHideMs > 0) {
          box._gaaTimer = setTimeout(function () {
            if (box && box.isConnected) box.remove();
          }, autoHideMs);
        }
      } catch (e) {}
    };

    const queryAllDeep = function (selector, root) {
      const results = [];
      const seen = new Set();
      const stack = [root || document];
      const visited = new Set();
      while (stack.length > 0) {
        const cur = stack.pop();
        if (!cur || visited.has(cur)) continue;
        visited.add(cur);
        if (typeof cur.querySelectorAll === 'function') {
          let matched = [];
          try { matched = cur.querySelectorAll(selector); } catch (e) {}
          for (const el of matched) {
            if (!seen.has(el)) {
              seen.add(el);
              results.push(el);
            }
          }
          let all = [];
          try { all = cur.querySelectorAll('*'); } catch (e) {}
          for (const node of all) {
            if (node && node.shadowRoot && !visited.has(node.shadowRoot)) {
              stack.push(node.shadowRoot);
            }
          }
        }
      }
      return results;
    };

    const isVisible = function (el) {
      if (!el || !el.isConnected) return false;
      if (el.hidden || (el.closest && el.closest('[hidden], [aria-hidden="true"]'))) return false;
      const st = window.getComputedStyle(el);
      if (!st || st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') return false;
      const r = el.getBoundingClientRect();
      return r.width > 8 && r.height > 8;
    };

    const isBtnDisabled = function (btn) {
      if (!btn || !btn.isConnected || !isVisible(btn)) return true;
      if (btn.disabled || btn.readOnly) return true;
      if (norm(btn.getAttribute('aria-disabled')) === 'true') return true;
      if (btn.classList && (btn.classList.contains('mat-mdc-button-disabled') || btn.classList.contains('lm-disabled'))) {
        return true;
      }
      const st = window.getComputedStyle(btn);
      return Boolean(st && st.pointerEvents === 'none');
    };

    const getBtnLabel = function (btn) {
      let txt = '';
      try {
        const clone = btn.cloneNode(true);
        if (clone.querySelectorAll) {
          clone.querySelectorAll('mat-icon, svg, .mat-icon, [aria-hidden="true"]').forEach(function (n) { n.remove(); });
        }
        txt = norm(clone.textContent);
      } catch (e) {}
      return norm(
        txt ||
        btn.getAttribute('aria-label') ||
        btn.getAttribute('mattooltip') ||
        btn.getAttribute('title')
      );
    };

    const triggerClick = function (btn) {
      const rect = btn.getBoundingClientRect();
      const base = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
        button: 0,
        buttons: 1
      };
      try { btn.dispatchEvent(new PointerEvent('pointerdown', Object.assign({}, base, { pointerType: 'mouse', isPrimary: true }))); } catch (e) {}
      try { btn.dispatchEvent(new MouseEvent('mousedown', base)); } catch (e) {}
      try { btn.dispatchEvent(new PointerEvent('pointerup', Object.assign({}, base, { pointerType: 'mouse', isPrimary: true, buttons: 0 }))); } catch (e) {}
      try { btn.dispatchEvent(new MouseEvent('mouseup', Object.assign({}, base, { buttons: 0 }))); } catch (e) {}
      btn.click();
    };

    const getFieldHint = function (el) {
      const parts = [];
      const pushAttr = function (v) {
        const s = norm(v);
        if (s) parts.push(s);
      };
      pushAttr(el.getAttribute('aria-label'));
      pushAttr(el.getAttribute('placeholder'));
      pushAttr(el.getAttribute('data-placeholder'));
      pushAttr(el.getAttribute('name'));

      const labelledBy = norm(el.getAttribute('aria-labelledby'));
      if (labelledBy) {
        labelledBy.split(/\s+/).forEach(function (id) {
          const node = document.getElementById(id);
          if (node) pushAttr(node.textContent);
        });
      }
      if (el.id) {
        try {
          const lbl = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
          if (lbl) pushAttr(lbl.textContent);
        } catch (e) {}
      }
      const container = el.closest && el.closest(
        'mat-form-field, [class*="form-field"], [class*="input-container"], [class*="field"], [class*="editor-container"], section, fieldset'
      );
      if (container) {
        try {
          const labels = container.querySelectorAll('label, mat-label, .mat-mdc-floating-label, h2, h3, [class*="label"], [class*="heading"]');
          for (const l of labels) {
            if (!l || l === el || (l.contains && l.contains(el))) continue;
            const t = norm(l.textContent);
            if (t && t.length <= 120) parts.push(t);
          }
        } catch (e) {}
      }
      return norm(parts.join(' '));
    };

    const isPreviewComposer = function (el, hint) {
      if (el.closest && el.closest('[class*="preview"], [data-test-id*="preview"], chat-window, infinite-scroller, .chat-container')) {
        return true;
      }
      if (/(?:ask\s+gemini|enter\s+a\s+prompt|message\s+gemini|preview|问问|向\s*gemini|预览|输入提示|发消息|发送消息)/i.test(hint)) {
        return true;
      }
      const r = el.getBoundingClientRect();
      if (window.innerWidth >= 900 && r.left >= window.innerWidth * 0.55 && r.bottom >= window.innerHeight * 0.72) {
        return true;
      }
      return false;
    };

    const setFieldValue = function (el, text) {
      if (!el) return false;
      try { el.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch (e) {}
      try { el.focus(); } catch (e) {}

      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        const proto = el.tagName === 'TEXTAREA'
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value') &&
          Object.getOwnPropertyDescriptor(proto, 'value').set;
        if (setter) {
          setter.call(el, text);
        } else {
          el.value = text;
        }
        try {
          el.dispatchEvent(new InputEvent('beforeinput', {
            bubbles: true, cancelable: true, composed: true, inputType: 'insertText', data: text
          }));
        } catch (e) {}
        try {
          el.dispatchEvent(new InputEvent('input', {
            bubbles: true, composed: true, inputType: 'insertText', data: text
          }));
        } catch (e) {
          el.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        }
        el.dispatchEvent(new Event('change', { bubbles: true }));
        el.dispatchEvent(new Event('blur', { bubbles: true }));
        return norm(el.value).length > 0;
      }

      // contenteditable / rich editor
      try {
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(el);
        sel.removeAllRanges();
        sel.addRange(range);
        document.execCommand('selectAll', false);
        document.execCommand('insertText', false, text);
      } catch (e) {}

      if (norm(el.innerText || el.textContent).length < Math.min(8, text.length)) {
        el.textContent = text;
      }
      try {
        el.dispatchEvent(new InputEvent('input', {
          bubbles: true, composed: true, inputType: 'insertText', data: text
        }));
      } catch (e) {
        el.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      }
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.dispatchEvent(new Event('blur', { bubbles: true }));
      return norm(el.innerText || el.textContent).length > 0;
    };

    const findFormFields = function () {
      const raw = queryAllDeep(
        'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="submit"]):not([type="button"]), ' +
        'textarea, ' +
        'rich-textarea [contenteditable="true"], ' +
        'div.ql-editor[contenteditable="true"], ' +
        '[role="textbox"][contenteditable="true"]',
        document
      );

      const candidates = [];
      for (const el of raw) {
        if (!isVisible(el)) continue;
        if (el.disabled || el.readOnly) continue;
        if (el.closest && el.closest('nav, [role="navigation"], aside, header')) continue;
        const hint = getFieldHint(el);
        if (/(?:search|filter|搜索|筛选)/i.test(hint)) continue;
        if (isPreviewComposer(el, hint)) continue;
        const rect = el.getBoundingClientRect();
        candidates.push({ el: el, hint: hint, rect: rect, tag: el.tagName });
      }

      candidates.sort(function (a, b) { return a.rect.top - b.rect.top; });

      if (candidates.length === 0) return { nameEl: null, descEl: null, instrEl: null, count: 0 };

      const descRe = /(?:description|describe\s+what\s+your\s+skill|when\s+to\s+use|skill\s+description|简介|描述|说明)/i;
      const instrRe = /(?:instruction|指令|system\s*prompt|规则|behavior|行为|what\s+does\s+this\s+gem|此\s*gem)/i;
      const nameRe = /(?:^|\b)(?:name|title)(?:\b|$)|名称|命名|标题/i;

      let nameEl = null;
      let bestNameScore = -999;
      for (const c of candidates) {
        let s = 0;
        if (nameRe.test(c.hint)) s += 100;
        if (instrRe.test(c.hint)) s -= 80;
        if (descRe.test(c.hint)) s -= 80;
        if (c.tag === 'INPUT') s += 45;
        if (c.rect.height <= 68) s += 15;
        if (s > bestNameScore) {
          bestNameScore = s;
          nameEl = c.el;
        }
      }

      let instrEl = null;
      let bestInstrScore = -999;
      for (const c of candidates) {
        if (c.el === nameEl) continue;
        let s = 0;
        if (instrRe.test(c.hint)) s += 130;
        if (descRe.test(c.hint)) s -= 90;
        if (c.tag === 'TEXTAREA' || c.el.isContentEditable) s += 40;
        if (c.rect.height >= 120) s += 25;
        if (c.rect.height >= 180) s += 20;
        if (c === candidates[candidates.length - 1]) s += 15;
        if (s > bestInstrScore) {
          bestInstrScore = s;
          instrEl = c.el;
        }
      }

      let descEl = null;
      let bestDescScore = -999;
      const nameRect = nameEl ? nameEl.getBoundingClientRect() : null;
      const instrRect = instrEl ? instrEl.getBoundingClientRect() : null;
      for (const c of candidates) {
        if (c.el === nameEl || c.el === instrEl) continue;
        let s = 0;
        if (descRe.test(c.hint)) s += 130;
        if (instrRe.test(c.hint)) s -= 80;
        if (nameRect && instrRect && c.rect.top >= nameRect.top && c.rect.top <= instrRect.top) {
          s += 40;
        }
        if (c.tag === 'TEXTAREA' || c.tag === 'INPUT' || c.el.isContentEditable) s += 15;
        if (s > bestDescScore) {
          bestDescScore = s;
          descEl = c.el;
        }
      }
      if (bestDescScore <= 0) descEl = null;

      return { nameEl: nameEl, descEl: descEl, instrEl: instrEl, count: candidates.length };
    };

    const findNewSkillButton = function () {
      const btns = queryAllDeep('button, a, [role="button"]', document);
      for (const btn of btns) {
        if (isBtnDisabled(btn)) continue;
        const lbl = getBtnLabel(btn);
        if (/^(?:\+?\s*)?(?:new\s+skill|create\s+skill|new\s+gem|create\s+gem|新建\s*skill|创建\s*skill|新建\s*gem|创建\s*gem)$/i.test(lbl)) {
          return btn;
        }
      }
      return null;
    };

    const findSaveButton = function () {
      const denyRe = /(?:cancel|discard|delete|remove|close|preview|share|copy|back|add\s+files|upload|new\s+skill|new\s+gem|取消|放弃|删除|关闭|预览|分享|复制|返回|添加文件|上传|新建)/i;
      const saveRe = /^(?:create|create\s+skill|save|save\s+skill|save\s+gem|create\s+gem|update|创建|创建\s*skill|保存|保存\s*skill|保存\s*gem|更新)$/i;
      const btns = queryAllDeep('button, [role="button"]', document);
      let fallback = null;
      for (const btn of btns) {
        if (isBtnDisabled(btn)) continue;
        const lbl = getBtnLabel(btn);
        if (!lbl || denyRe.test(lbl)) continue;
        if (saveRe.test(lbl)) return btn;
        const aria = norm(btn.getAttribute('aria-label') || '');
        const testId = norm(btn.getAttribute('data-test-id') || '');
        if (!fallback && (/(?:create|save|创建|保存)/i.test(aria) || /(?:create|save)/i.test(testId)) && !denyRe.test(aria)) {
          fallback = btn;
        }
      }
      return fallback;
    };

    showToast(
      'info',
      'Gemini Always Allow',
      isEn ? 'Waiting for the Skill creation form to load...' : '正在等待 Skill 创建页面加载并自动填写...',
      0
    );

    let fields = { nameEl: null, descEl: null, instrEl: null, count: 0 };
    let clickedNew = false;
    const deadline = Date.now() + 15000;

    while (Date.now() < deadline) {
      fields = findFormFields();
      if (fields.nameEl && fields.instrEl) break;
      if (!clickedNew && Date.now() > deadline - 11500) {
        const newBtn = findNewSkillButton();
        if (newBtn) {
          clickedNew = true;
          triggerClick(newBtn);
        }
      }
      await sleep(350);
    }

    if (!fields.nameEl || !fields.instrEl) {
      showToast(
        'warn',
        isEn ? 'Skill form not found automatically' : '未能自动定位 Skill 表单',
        isEn
          ? 'Skills may not be enabled on this page or the layout changed. Full SKILL.md was copied to your clipboard, or you can upload skills/SKILL.md manually.'
          : '页面可能尚未开放 Skills 功能或布局已改版。完整 SKILL.md 已复制到剪贴板，也可在 Skills 页面手动上传插件包内 skills/SKILL.md。',
        0
      );
      return {
        ok: false,
        stage: 'locate_form',
        foundName: Boolean(fields.nameEl),
        foundDesc: Boolean(fields.descEl),
        foundInstr: Boolean(fields.instrEl),
        url: location.href
      };
    }

    showToast(
      'info',
      'Gemini Always Allow',
      isEn ? ('Form located. Filling Skill "' + skillName + '"...') : ('已定位表单，正在填入 Skill「' + skillName + '」...'),
      0
    );

    const nameOk = setFieldValue(fields.nameEl, skillName);
    await sleep(220);

    let descOk = true;
    if (fields.descEl && skillDescription) {
      descOk = setFieldValue(fields.descEl, skillDescription);
      await sleep(220);
    }

    const instrOk = setFieldValue(fields.instrEl, skillInstructions);
    await sleep(500);

    if (!nameOk || !descOk || !instrOk) {
      showToast(
        'warn',
        isEn ? 'Some fields could not be filled' : '部分字段未成功写入',
        isEn
          ? 'Please review Name / Description / Instructions (full SKILL.md is copied to your clipboard), then click "Create / Save".'
          : '请检查 Name / Description / Instructions 内容，完整 SKILL.md 已复制到剪贴板，确认无误后点击「Create / 保存」。',
        0
      );
      return {
        ok: false,
        stage: 'fill_fields',
        nameOk: nameOk,
        descOk: descOk,
        instrOk: instrOk,
        url: location.href
      };
    }

    const beforeUrl = location.href;
    let saveBtn = null;
    for (let i = 0; i < 14; i++) {
      saveBtn = findSaveButton();
      if (saveBtn) break;
      await sleep(250);
    }

    if (!saveBtn) {
      showToast(
        'warn',
        isEn ? 'Form filled — please click "Create / Save"' : '已自动填入，请手动点击「Create / 保存」',
        isEn
          ? 'Name, Description, and Instructions are filled (SKILL.md is also copied to clipboard). Review and click the top-right button to create.'
          : 'Name、Description 与完整协议均已填好（剪贴板也保留了 SKILL.md 备份），请确认后点击右上角按钮完成创建。',
        0
      );
      return { ok: true, saved: false, stage: 'filled_only', url: location.href };
    }

    triggerClick(saveBtn);
    await sleep(1800);

    const urlChanged = location.href !== beforeUrl;
    const saveStillEnabled = Boolean(saveBtn && saveBtn.isConnected && !isBtnDisabled(saveBtn));
    const hasValidationErr = /enter\s+a\s+skill\s+(?:name|description|instruction)/i.test(document.body ? (document.body.innerText || '') : '');
    const savedLikely = !hasValidationErr && (urlChanged || !saveStillEnabled);

    if (savedLikely) {
      showToast(
        'ok',
        isEn ? 'Skill installed' : 'Skill 安装完成',
        isEn
          ? ('Created Skill "' + skillName + '". It triggers automatically for MCP tasks, or type /' + skillName + ' to invoke manually.')
          : ('已自动创建 Skill「' + skillName + '」。对话时会自动按场景触发，也可输入 /' + skillName + ' 手动调用！'),
        12000
      );
      return { ok: true, saved: true, stage: 'saved', url: location.href };
    }

    showToast(
      'warn',
      isEn ? 'Filled and attempted submit' : '已自动填入并尝试提交',
      isEn
        ? 'If the page is still in edit mode, verify there are no validation errors and click "Create / Save" (SKILL.md is copied to clipboard).'
        : '若页面仍停留在编辑状态，请确认表单无报错后手动点击「Create / 保存」（完整 SKILL.md 已复制到剪贴板）。',
      0
    );
    return { ok: true, saved: false, stage: 'clicked_save_unconfirmed', url: location.href };
  }

  function extractGeminiAccountPrefix(url) {
    if (typeof url !== 'string') return '';
    const m = url.match(/^https:\/\/gemini\.google\.com(\/u\/\d+)(?:\/|$)/i);
    return m ? m[1] : '';
  }

  function waitForTabComplete(tabId, timeoutMs) {
    return new Promise(function (resolve) {
      let settled = false;
      const done = function (status) {
        if (settled) return;
        settled = true;
        try { chrome.tabs.onUpdated.removeListener(onUpdated); } catch (e) {}
        clearTimeout(timer);
        resolve(status);
      };
      const onUpdated = function (updatedTabId, info) {
        if (updatedTabId === tabId && info && info.status === 'complete') {
          done('complete');
        }
      };
      const timer = setTimeout(function () { done('timeout'); }, timeoutMs || 15000);
      chrome.tabs.onUpdated.addListener(onUpdated);
      try {
        chrome.tabs.get(tabId, function (tab) {
          if (chrome.runtime.lastError) return;
          if (tab && tab.status === 'complete') done('complete');
        });
      } catch (e) {}
    });
  }

  async function installBundledSkill(options) {
    const skillName = String((options && (options.skillName || options.gemName)) || 'auto-continue');
    const skillDescription = String((options && options.skillDescription) || '');
    const skillInstructions = String((options && (options.skillInstructions || options.gemInstructions)) || '');
    const lang = (options && options.lang === 'en') ? 'en' : 'zh';
    if (!skillInstructions) {
      return { ok: false, reason: 'empty_instructions' };
    }
    if (!chrome.scripting || typeof chrome.scripting.executeScript !== 'function') {
      return { ok: false, reason: 'scripting_unavailable' };
    }

    let uPrefix = extractGeminiAccountPrefix(options && options.sourceUrl);
    if (!uPrefix) {
      try {
        const tabs = await chrome.tabs.query({ url: GEMINI_URL_PATTERNS });
        if (Array.isArray(tabs)) {
          for (const t of tabs) {
            const p = extractGeminiAccountPrefix(t && t.url);
            if (p) {
              uPrefix = p;
              break;
            }
          }
        }
      } catch (e) {}
    }

    const createUrl = 'https://gemini.google.com' + uPrefix + '/gems/create';
    let createdTab = null;
    try {
      createdTab = await chrome.tabs.create({ url: createUrl, active: true });
    } catch (e) {
      return { ok: false, reason: String(e && e.message ? e.message : e) };
    }
    if (!createdTab || !createdTab.id) {
      return { ok: false, reason: 'tab_create_failed' };
    }

    await waitForTabComplete(createdTab.id, 15000);
    await new Promise(function (resolve) { setTimeout(resolve, 800); });

    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: createdTab.id },
        world: 'MAIN',
        func: mainWorldAutoCreateSkill,
        args: [skillName, skillDescription, skillInstructions, lang]
      });
      const res = (Array.isArray(results) && results[0] && results[0].result)
        ? results[0].result
        : { ok: false, reason: 'empty_result' };
      const label = res.saved
        ? (lang === 'en' ? ('Skill installed: ' + skillName) : ('已自动安装 Skill：' + skillName))
        : (res.ok
          ? (lang === 'en' ? 'Skill form filled, please confirm' : '已自动填写 Skill，请确认创建')
          : (lang === 'en' ? 'Auto-fill incomplete (copied to clipboard)' : 'Skill 自动填写未完成，已复制兜底'));
      try {
        chrome.storage.local.set({ aa_last_event: label });
      } catch (e) {}
      return res;
    } catch (e) {
      return { ok: false, reason: String(e && e.message ? e.message : e) };
    }
  }

  function ensureAlarm() {
    try {
      chrome.alarms.get(ALARM_NAME, function (alarm) {
        if (!alarm) {
          chrome.alarms.create(ALARM_NAME, { periodInMinutes: 0.5 });
        }
      });
    } catch (e) {}
  }

  chrome.tabs.onRemoved.addListener(function (tabId) {
    activePorts.delete(tabId);
    lastReinjectByTab.delete(tabId);
  });

  chrome.tabs.onUpdated.addListener(function (tabId, changeInfo, tab) {
    const url = (changeInfo && changeInfo.url) || (tab && tab.url) || '';
    if (isGeminiUrl(url)) {
      protectTabFromDiscard(tabId);
      if (enabled) {
        ensureOffscreenDocument();
      }
    }
  });

  chrome.runtime.onConnect.addListener(function (port) {
    if (!port || port.name !== 'gaa-keepalive') return;
    const tab = port.sender && port.sender.tab;
    const tabId = tab && tab.id ? tab.id : 0;

    if (!activePorts.has(tabId)) {
      activePorts.set(tabId, new Set());
    }
    activePorts.get(tabId).add(port);
    ensureAlarm();
    if (enabled) {
      ensureOffscreenDocument();
      if (tabId && isGeminiUrl(tab.url)) {
        protectTabFromDiscard(tabId);
      }
    }

    port.onMessage.addListener(function (msg) {
      if (msg && msg.type === 'GAA_PONG') {
        // Keepalive ack from content script
      }
    });

    port.onDisconnect.addListener(function () {
      const set = activePorts.get(tabId);
      if (set) {
        set.delete(port);
        if (set.size === 0) activePorts.delete(tabId);
      }
    });
  });

  chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'GAA_OFFSCREEN_TICK') {
      broadcastTickToGeminiTabs();
      sendResponse({ ok: true });
      return true;
    }

    if (msg.type === 'GAA_REINJECT_TAB') {
      const targetTabId = Number(msg.tabId) || (sender && sender.tab && sender.tab.id) || 0;
      if (!targetTabId) {
        sendResponse({ ok: false, reason: 'no_tab_id' });
        return true;
      }
      reinjectTab(targetTabId, true);
      sendResponse({ ok: true });
      return true;
    }

    if (msg.type === 'GAA_MAIN_SEND') {
      const tabId = sender && sender.tab && sender.tab.id;
      if (!tabId || !enabled) {
        sendResponse({ ok: false, reason: 'unavailable' });
        return true;
      }
      protectTabFromDiscard(tabId);
      executeMainWorldSend(tabId, String(msg.text || '继续')).then(sendResponse);
      return true;
    }

    if (msg.type === 'GAA_INSTALL_SKILL' || msg.type === 'GAA_INSTALL_GEM') {
      installBundledSkill({
        skillName: msg.skillName || msg.gemName,
        skillDescription: msg.skillDescription || '',
        skillInstructions: msg.skillInstructions || msg.gemInstructions,
        sourceUrl: msg.sourceUrl,
        lang: msg.lang
      }).then(sendResponse);
      return true;
    }
  });

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== 'local') return;
    if (changes.aa_enabled) {
      loadSettings();
    }
  });

  chrome.alarms.onAlarm.addListener(function (alarm) {
    if (!alarm || alarm.name !== ALARM_NAME) return;
    if (enabled) {
      ensureOffscreenDocument();
      broadcastTickToGeminiTabs();
    }
  });

  function reinjectAllGeminiTabs() {
    if (!chrome.scripting || typeof chrome.scripting.executeScript !== 'function') return;
    try {
      chrome.tabs.query({ url: GEMINI_URL_PATTERNS }, function (tabs) {
        if (chrome.runtime.lastError || !Array.isArray(tabs)) return;
        for (const tab of tabs) {
          if (!tab || !tab.id) continue;
          reinjectTab(tab.id, true);
        }
      });
    } catch (e) {}
  }

  loadSettings();
  chrome.runtime.onInstalled.addListener(function () {
    ensureAlarm();
    loadSettings();
    reinjectAllGeminiTabs();
  });
  chrome.runtime.onStartup.addListener(function () {
    ensureAlarm();
    loadSettings();
  });
  ensureAlarm();
})();
