'use strict';

(() => {
  const MAX_LINES = 5000;
  const TEXT = window.LANGUAGE_TEXT;
  const LANGUAGES = Object.keys(TEXT);
  // A sender must supply these. Any other language falls back to English when it is missing.
  const REQUIRED = ['en', 'es'];
  const THEMES = ['auto', 'light', 'dark'];
  const LAYOUTS = ['lines', 'paragraph'];
  const VIEWS = ['split', 'window'];

  const $ = (id) => document.getElementById(id);
  const log = $('log');
  const latest = $('latest');
  const status = $('status');
  const menu = $('menu');

  const lines = [];
  const seen = new Set();
  // Only the display settings are kept on the phone, never captions.
  const recall = (key, allowed) => {
    try {
      const value = localStorage.getItem(key);
      return allowed.includes(value) ? value : null;
    } catch {
      return null;
    }
  };
  const remember = (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Private windows may refuse storage. The page works without it.
    }
  };

  const phoneLanguage = () => {
    const tag = String(navigator.language || '').toLowerCase();
    if (/^(yue|zh-(hant-)?(hk|mo))/.test(tag)) return 'yue';
    // Indonesian is 'ind' because a caption already uses 'id' for its number.
    const base = tag.split('-')[0].replace(/^(id|in)$/, 'ind');
    return LANGUAGES.includes(base) ? base : 'en';
  };
  let lang = recall('lang', LANGUAGES) || phoneLanguage();
  let size = Number(recall('size', ['0', '1', '2', '3', '4']) ?? 1);
  let lock = null;
  let locking = false;
  let awake = false;
  let atBottom = true;
  let statusKey = '';
  let expiresAt = 0;
  let lastAt = 0;
  let liveTimer = 0;
  let muted = false;
  const waiting = [];

  const toBottom = () => {
    log.scrollTop = log.scrollHeight;
    atBottom = true;
    latest.hidden = true;
  };

  const keepPosition = () => {
    if (atBottom) toBottom();
  };

  // Keeps the screen on while the talk runs, where the browser allows it.
  const keepAwake = async () => {
    awake = true;
    if (lock || locking || !navigator.wakeLock || document.visibilityState !== 'visible') return;
    locking = true;
    try {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
      if (!awake) lock.release();
    } catch {
      // Refused, for example in battery saving mode.
    }
    locking = false;
  };

  const letSleep = () => {
    awake = false;
    if (lock) lock.release();
  };

  const setStatus = (key) => {
    statusKey = key;
    let message = key ? TEXT[lang][key] : '';
    if (key === 'ending') {
      const when = new Intl.DateTimeFormat(TEXT[lang].locale, {
        timeZone: 'Australia/Sydney', weekday: 'long', hour: 'numeric', minute: '2-digit'
      });
      const until = clearAt(expiresAt, lastAt);
      // Midnight needs no date. A later time means the talk ran close to or past midnight.
      if (until === expiresAt) message = TEXT[lang].midnight;
      else message += ` ${when.format(until)}`;
    }
    status.textContent = message;
    keepPosition();
  };

  const addCaption = (caption) => {
    if (caption === null || typeof caption !== 'object') return false;
    checkExpiry();
    const { id } = caption;
    if (!Number.isSafeInteger(id) || id < 0 || seen.has(id)) return false;
    const text = {};
    for (const code of LANGUAGES) {
      text[code] = cleanCaption(caption[code]);
      if (text[code] === null && REQUIRED.includes(code)) return false;
    }
    const missing = LANGUAGES.filter((code) => text[code] === null);
    for (const code of missing) text[code] = text.en;

    lastAt = Date.now();
    // The caption's number is the time it was made, which may be before the midnight just passed.
    if (!expiresAt) expiresAt = expiryAfter(id);
    if (statusKey) setStatus('');
    keepAwake();

    const node = document.createElement('p');
    seen.add(id);
    const line = { id, text, node, missing };
    // While the screen reader is silenced, hold new captions so they are still announced.
    // An open menu or verse window makes the captions inert, so they are held until it
    // closes. The split screen verse sits beside them and holds nothing.
    waiting.push(line);
    release();
    return true;
  };

  // Text standing in for a missing language is marked as English, for direction and screen readers.
  const paint = (line) => {
    line.node.textContent = line.text[lang];
    window.addVerseButtons?.(line.node, line.text);
    if (line.missing.includes(lang)) {
      line.node.lang = 'en-AU';
      line.node.dir = 'ltr';
    } else {
      line.node.removeAttribute('lang');
      line.node.removeAttribute('dir');
    }
  };

  const show = (line) => {
    paint(line);
    lines.push(line);
    log.append(line.node);
    while (lines.length > MAX_LINES) lines.shift().node.remove();

    if (atBottom) toBottom();
    else latest.hidden = false;
  };

  const unmute = () => {
    muted = false;
    log.setAttribute('aria-live', 'polite');
    release();
  };

  const release = () => {
    const covered = menu.open || ($('verse')?.open && document.documentElement.dataset.verse === 'window');
    if (!muted && !covered) waiting.splice(0).forEach(show);
  };

  // Languages that arrive after their caption, which showed English in the meantime.
  const updateCaption = (id, texts) => {
    const line = lines.find((l) => l.id === id) || waiting.find((l) => l.id === id);
    if (!line) return;
    for (const code of [...line.missing]) {
      const text = cleanCaption(texts[code]);
      if (text === null) continue;
      line.text[code] = text;
      line.missing.splice(line.missing.indexOf(code), 1);
    }
    if (lines.includes(line)) {
      paint(line);
      keepPosition();
    }
  };

  // One caption taken back by the Mac, whether on screen or still held behind the menu. Its
  // number stays seen, so that it cannot come back.
  const removeCaption = (id) => {
    if (!Number.isSafeInteger(id)) return;
    seen.add(id);
    for (const list of [lines, waiting]) {
      const at = list.findIndex((l) => l.id === id);
      if (at >= 0) list.splice(at, 1)[0].node.remove();
    }
    keepPosition();
  };

  const clearCaptions = () => {
    expiresAt = 0;
    lines.length = 0;
    waiting.length = 0;
    seen.clear();
    letSleep();
    log.replaceChildren();
    toBottom();
    setStatus('cleared');
  };

  const checkExpiry = () => {
    // A lost connection must not hold the screen on all day.
    if (awake && Date.now() - lastAt > 30 * 60 * 1000) letSleep();
    if (expiresAt && Date.now() >= clearAt(expiresAt, lastAt)) clearCaptions();
  };

  const endTalk = () => {
    checkExpiry();
    letSleep();
    if (expiresAt) setStatus('ending');
  };

  const setVerseView = (next) => {
    // An open verse keeps the shape it was opened in, so close it first.
    if (next !== document.documentElement.dataset.verse && $('verse').open) $('verse').close();
    document.documentElement.dataset.verse = next;
    remember('verse', next);
    for (const view of VIEWS) $(`verse-view-${view}`).setAttribute('aria-pressed', String(view === next));
  };

  const draw = () => {
    const t = TEXT[lang];
    document.documentElement.lang = t.locale;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t.title;
    log.setAttribute('aria-label', t.captions);
    $('quick-lang').setAttribute('aria-label', t.language);
    $('menu-lang').value = lang;
    $('quick-lang').value = lang;
    $('menu-open').setAttribute('aria-label', t.menu);
    $('menu-title').textContent = t.menu;
    $('menu-close').textContent = t.close;
    if ($('verse-close')) $('verse-close').textContent = t.close;
    $('language-title').textContent = t.language;
    $('size-group').setAttribute('aria-label', t.size);
    $('size-down').setAttribute('aria-label', t.smaller);
    $('size-up').setAttribute('aria-label', t.larger);
    $('theme-title').textContent = t.theme;
    for (const theme of THEMES) $(`theme-${theme}`).textContent = t[theme];
    $('layout-title').textContent = t.layout;
    for (const layout of LAYOUTS) $(`layout-${layout}`).textContent = t[layout];
    $('verse-view-title').textContent = t.verseView;
    for (const view of VIEWS) $(`verse-view-${view}`).textContent = t[view];
    $('about-title').textContent = t.aboutTitle;
    $('about').textContent = t.about;
    latest.textContent = t.latest;
    lines.forEach(paint);
    window.redrawVerse?.();
    setStatus(statusKey);
  };

  const setLanguage = (next) => {
    if (next === lang) return;
    lang = next;
    remember('lang', next);
    // Silence the live region so a screen reader does not repeat the history.
    clearTimeout(liveTimer);
    muted = true;
    log.setAttribute('aria-live', 'off');
    draw();
    liveTimer = setTimeout(unmute, 250);
  };

  const setSize = (next) => {
    size = Math.min(4, Math.max(0, next));
    document.documentElement.dataset.size = String(size);
    remember('size', String(size));
    // aria-disabled keeps keyboard focus on a button that has reached its limit.
    $('size-down').setAttribute('aria-disabled', String(size === 0));
    $('size-up').setAttribute('aria-disabled', String(size === 4));
    keepPosition();
  };

  const setTheme = (next) => {
    document.documentElement.dataset.theme = next;
    remember('theme', next);
    for (const theme of THEMES) $(`theme-${theme}`).setAttribute('aria-pressed', String(theme === next));
  };

  const setLayout = (next) => {
    log.dataset.layout = next;
    remember('layout', next);
    // Text that now fits the screen fires no scroll event, so follow it again here.
    if (log.scrollHeight <= log.clientHeight) toBottom();
    for (const layout of LAYOUTS) $(`layout-${layout}`).setAttribute('aria-pressed', String(layout === next));
    keepPosition();
  };

  for (const select of [$('quick-lang'), $('menu-lang')]) {
    for (const code of LANGUAGES) {
      const option = new Option(TEXT[code].name, code);
      option.lang = TEXT[code].locale;
      select.append(option);
    }
    select.addEventListener('change', () => setLanguage(select.value));
  }
  for (const theme of THEMES) $(`theme-${theme}`).addEventListener('click', () => setTheme(theme));
  for (const layout of LAYOUTS) $(`layout-${layout}`).addEventListener('click', () => setLayout(layout));
  for (const view of VIEWS) $(`verse-view-${view}`).addEventListener('click', () => setVerseView(view));
  $('verse').addEventListener('close', release);
  $('menu-open').addEventListener('click', () => menu.showModal());
  $('menu-close').addEventListener('click', () => menu.close());
  menu.addEventListener('close', release);
  $('size-down').addEventListener('click', () => setSize(size - 1));
  $('size-up').addEventListener('click', () => setSize(size + 1));
  latest.addEventListener('click', () => {
    toBottom();
    log.focus();
  });
  log.addEventListener('scroll', () => {
    atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 24;
    if (atBottom) latest.hidden = true;
  });
  window.addEventListener('resize', keepPosition);
  // The verse panel opening or closing resizes the captions without a window resize.
  if (window.ResizeObserver) new ResizeObserver(keepPosition).observe(log);
  document.addEventListener('visibilitychange', () => {
    checkExpiry();
    // The browser drops the wake lock when the page is hidden.
    if (awake) keepAwake();
  });
  setInterval(checkExpiry, 1000);

  statusKey = 'waiting';
  draw();
  setSize(size);
  setTheme(recall('theme', THEMES) || 'auto');
  setLayout(recall('layout', LAYOUTS) || 'lines');
  setVerseView(recall('verse', VIEWS) || 'split');

  Object.defineProperties(window, {
    addCaption: { value: addCaption },
    updateCaption: { value: updateCaption },
    removeCaption: { value: removeCaption },
    endTalk: { value: endTalk }
  });
})();
