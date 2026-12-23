(function () {
  'use strict';
  if (window.__GAA_KEEP_AWAKE__) return;
  window.__GAA_KEEP_AWAKE__ = true;

  function shouldKeepAwake() {
    try {
      const root = document.documentElement;
      return !root || root.dataset.aaKeepAwake !== '0';
    } catch (e) {
      return true;
    }
  }

  // CSP / Trusted-Types safe sleep helper (avoids Blob Worker which triggers TrustedScriptURL blocks on Gemini)
  function unthrottledTimeout(cb, ms) {
    const delay = Math.max(0, Number(ms) || 0);
    return window.setTimeout(cb, delay);
  }

  window.__GAA_SLEEP__ = function (ms) {
    return new Promise(function (resolve) {
      unthrottledTimeout(resolve, ms);
    });
  };

  // Zero-traffic local WebRTC loopback to keep tab eligible for Chromium anti-freeze exemptions
  let rtcPc1 = null;
  let rtcPc2 = null;
  let rtcActive = false;

  function teardownRtcLoopback() {
    rtcActive = false;
    try { if (rtcPc1) rtcPc1.close(); } catch (e) {}
    try { if (rtcPc2) rtcPc2.close(); } catch (e) {}
    rtcPc1 = null;
    rtcPc2 = null;
  }

  function ensureRtcLoopback() {
    if (!shouldKeepAwake()) {
      if (rtcActive) teardownRtcLoopback();
      return;
    }
    if (rtcActive || typeof window.RTCPeerConnection !== 'function') return;
    rtcActive = true;
    try {
      const pc1 = new RTCPeerConnection();
      const pc2 = new RTCPeerConnection();
      rtcPc1 = pc1;
      rtcPc2 = pc2;

      pc1.onicecandidate = function (ev) {
        if (ev.candidate && pc2.signalingState !== 'closed') {
          pc2.addIceCandidate(ev.candidate).catch(function () {});
        }
      };
      pc2.onicecandidate = function (ev) {
        if (ev.candidate && pc1.signalingState !== 'closed') {
          pc1.addIceCandidate(ev.candidate).catch(function () {});
        }
      };
      pc1.onconnectionstatechange = function () {
        if (pc1.connectionState === 'failed' || pc1.connectionState === 'closed') {
          teardownRtcLoopback();
        }
      };

      pc1.createDataChannel('gaa-keepalive', { ordered: false });
      pc1.createOffer()
        .then(function (offer) {
          return pc1.setLocalDescription(offer).then(function () { return offer; });
        })
        .then(function (offer) {
          return pc2.setRemoteDescription(offer);
        })
        .then(function () {
          return pc2.createAnswer();
        })
        .then(function (answer) {
          return pc2.setLocalDescription(answer).then(function () { return answer; });
        })
        .then(function (answer) {
          return pc1.setRemoteDescription(answer);
        })
        .catch(function () {
          teardownRtcLoopback();
        });
    } catch (e) {
      teardownRtcLoopback();
    }
  }

  try {
    const docProto = Document.prototype;
    const origHidden = Object.getOwnPropertyDescriptor(docProto, 'hidden');
    const origVis = Object.getOwnPropertyDescriptor(docProto, 'visibilityState');

    if (origHidden && origHidden.configurable) {
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: function () {
          if (shouldKeepAwake()) return false;
          return origHidden.get ? origHidden.get.call(document) : false;
        }
      });
    }
    if (origVis && origVis.configurable) {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: function () {
          if (shouldKeepAwake()) return 'visible';
          return origVis.get ? origVis.get.call(document) : 'visible';
        }
      });
    }

    document.addEventListener('visibilitychange', function (evt) {
      if (shouldKeepAwake()) {
        evt.stopImmediatePropagation();
      }
    }, true);

    const origHasFocus = docProto.hasFocus;
    if (typeof origHasFocus === 'function') {
      Object.defineProperty(document, 'hasFocus', {
        configurable: true,
        value: function () {
          if (shouldKeepAwake()) return true;
          return origHasFocus.call(document);
        }
      });
    }

    const origRAF = window.requestAnimationFrame;
    if (typeof origRAF === 'function') {
      window.requestAnimationFrame = function (cb) {
        const nativelyHidden = origHidden && origHidden.get ? origHidden.get.call(document) : false;
        if (shouldKeepAwake() && nativelyHidden) {
          return unthrottledTimeout(function () {
            cb(performance.now());
          }, 16);
        }
        return origRAF.call(window, cb);
      };
    }

    const syncState = function () {
      if (shouldKeepAwake()) {
        ensureRtcLoopback();
      } else {
        teardownRtcLoopback();
      }
    };

    if (document.documentElement) {
      new MutationObserver(syncState).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-aa-keep-awake']
      });
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', syncState, { once: true });
    } else {
      syncState();
    }
    window.addEventListener('pagehide', teardownRtcLoopback);
  } catch (e) {
    /* ignore if environment prevents property override */
  }

  // Passive same-origin generation stream observer (framework-agnostic, never mutates traffic)
  try {
    const origFetch = window.fetch;
    if (typeof origFetch === 'function' && !window.__GAA_FETCH_HOOKED__) {
      window.__GAA_FETCH_HOOKED__ = true;
      const STREAM_URL_RE = /(?:StreamGenerate|GenerateContent|generate|stream|assistant|conversation|chat|prompt)/i;
      const IGNORE_URL_RE = /(?:\/log\b|log_event|metrics|telemetry|analytics|csp|heartbeat|ping|feedback|upload|image)/i;
      let activeStreams = 0;

      const updateNetDataset = function (isEnd) {
        try {
          const root = document.documentElement;
          if (!root) return;
          root.dataset.aaNetActive = String(activeStreams);
          const nowStr = String(Date.now());
          root.dataset.aaNetLastActivity = nowStr;
          if (isEnd) root.dataset.aaNetLastEnd = nowStr;
        } catch (e) {}
      };

      const isTrackedRequest = function (input, init) {
        try {
          const rawUrl = typeof input === 'string'
            ? input
            : (input && typeof input.url === 'string' ? input.url : '');
          if (!rawUrl) return false;
          const urlObj = new URL(rawUrl, location.href);
          if (urlObj.origin !== location.origin) return false;
          const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
          if (method !== 'POST') return false;
          const full = urlObj.pathname + urlObj.search;
          if (IGNORE_URL_RE.test(full)) return false;
          return STREAM_URL_RE.test(full);
        } catch (e) {
          return false;
        }
      };

      window.fetch = function (input, init) {
        const tracked = isTrackedRequest(input, init);
        const promise = origFetch.apply(this, arguments);
        if (!tracked || !promise || typeof promise.then !== 'function') {
          return promise;
        }

        activeStreams += 1;
        updateNetDataset(false);
        let settled = false;
        const finish = function () {
          if (settled) return;
          settled = true;
          activeStreams = Math.max(0, activeStreams - 1);
          updateNetDataset(true);
        };

        promise.then(function (res) {
          try {
            if (!res || !res.body || typeof res.clone !== 'function') {
              finish();
              return;
            }
            const cloned = res.clone();
            const reader = cloned.body && typeof cloned.body.getReader === 'function'
              ? cloned.body.getReader()
              : null;
            if (!reader) {
              finish();
              return;
            }
            const pump = function () {
              reader.read().then(function (step) {
                if (!step || step.done) {
                  finish();
                  return;
                }
                updateNetDataset(false);
                pump();
              }).catch(finish);
            };
            pump();
          } catch (e) {
            finish();
          }
        }, finish);

        return promise;
      };
    }
  } catch (e) {
    /* ignore if fetch cannot be wrapped */
  }
})();
