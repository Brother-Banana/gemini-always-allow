(function () {
  'use strict';

  const TICK_MS = 1500;
  let fallbackTimer = null;

  function sendTick() {
    try {
      chrome.runtime.sendMessage({ type: 'GAA_OFFSCREEN_TICK', ts: Date.now() }, function () {
        void chrome.runtime.lastError;
      });
    } catch (e) {}
  }

  function startFallbackTimer() {
    if (fallbackTimer !== null) return;
    fallbackTimer = setInterval(sendTick, TICK_MS);
  }

  try {
    const workerUrl = chrome.runtime.getURL('offscreen-worker.js');
    const worker = new Worker(workerUrl);
    worker.onmessage = function () {
      sendTick();
    };
    worker.onerror = function () {
      startFallbackTimer();
    };
  } catch (e) {
    startFallbackTimer();
  }

  sendTick();
})();
