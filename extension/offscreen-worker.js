'use strict';

var TICK_MS = 1500;
setInterval(function () {
  self.postMessage(Date.now());
}, TICK_MS);
