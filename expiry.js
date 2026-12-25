'use strict';

(() => {
  const format = new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Sydney',
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric'
  });

  // The Sydney clock reading at an instant.
  const wall = (ms) => {
    const p = {};
    for (const { type, value } of format.formatToParts(ms)) p[type] = Number(value);
    return p;
  };

  const offset = (ms) => {
    const p = wall(ms);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
  };

  // The first midnight in Australia/Sydney after the given instant, in epoch milliseconds.
  const expiryAfter = (ms) => {
    const p = wall(ms);
    const target = Date.UTC(p.year, p.month - 1, p.day + 1);
    return target - offset(target - offset(target));
  };

  // A talk that runs past midnight is not cleared until it has been quiet for 30 minutes.
  const clearAt = (expiresAt, lastAt) => Math.max(expiresAt, lastAt + 30 * 60 * 1000);

  if (typeof module === 'object') module.exports = Object.assign(expiryAfter, { clearAt });
  else {
    Object.defineProperty(window, 'expiryAfter', { value: expiryAfter });
    Object.defineProperty(window, 'clearAt', { value: clearAt });
  }
})();
