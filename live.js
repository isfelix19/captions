'use strict';

// Receives captions from the relay and shows only those signed by the Mac. Loaded instead of
// demo.js, after app.js. Connection and pause notices get their own line under the captions.
(async () => {
  const NOTICES = {
    en: {
      paused: 'Captions are paused.', interrupted: 'Captions are interrupted.',
      offline: 'No connection to the church. Retrying.', nokey: 'Scan the QR code again.',
      cleared: 'Captions were removed.',
    },
    es: {
      paused: 'Subtítulos en pausa.', interrupted: 'Subtítulos interrumpidos.',
      offline: 'Sin conexión con la iglesia. Reintentando.', nokey: 'Escanea el código QR otra vez.',
      cleared: 'Se borraron los subtítulos.',
    },
  };
  const line = document.createElement('p');
  line.setAttribute('role', 'status');
  line.style.padding = '0 1rem';
  document.querySelector('main').after(line);
  let shown = '';
  const paint = () => {
    const words = NOTICES[document.documentElement.lang.startsWith('es') ? 'es' : 'en'];
    const text = shown ? words[shown] : '';
    if (line.textContent !== text) line.textContent = text;
    line.hidden = !shown;
  };
  const notice = (key) => { shown = key; paint(); };
  new MutationObserver(paint).observe(document.documentElement, { attributeFilter: ['lang'] });
  notice('');

  // A new QR code opened in the same tab changes only the part after #.
  window.addEventListener('hashchange', () => location.reload());
  const key = new URLSearchParams(location.hash.slice(1)).get('v');
  const relay = document.querySelector('meta[name="relay"]').content;
  if (!key) {
    notice('nokey');
    return;
  }
  const bytes = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  let publicKey;
  try {
    publicKey = await crypto.subtle.importKey('raw', bytes(key), { name: 'ECDSA', namedCurve: 'P-384' }, false, ['verify']);
  } catch {
    notice('nokey');
    return;
  }

  // Numbers are the time each message was made, so an old talk played again is dropped.
  const MAX_AGE_MS = 12 * 60 * 60 * 1000;
  // The Mac says it is alive every 10 s.
  const QUIET_MS = 35_000;
  let clearedAt = 0;
  let stateAt = 0;
  let onScreen = false;
  let ended = false;
  let heardAt = Date.now();
  let order = Promise.resolve();

  const receive = async (data) => {
    const { m, s } = JSON.parse(data);
    const signed = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-384' }, publicKey,
      bytes(s), new TextEncoder().encode(m));
    if (!signed) return;
    const message = JSON.parse(m);
    if (!(Date.now() - message.id < MAX_AGE_MS)) return;
    if (message.type === 'caption' && message.id > clearedAt) {
      if (window.addCaption(message)) {
        onScreen = true;
        ended = false;
        if (shown !== 'paused') notice('');
      }
    }
    if (message.type === 'more' && message.of > clearedAt) window.updateCaption(message.of, message);
    if (message.type === 'clear' && message.id > clearedAt) {
      clearedAt = message.id;
      // Reloading is what surely drops captions still waiting behind an open menu. After it
      // the server has nothing from before the removal, and nothing is on screen yet.
      if (onScreen) return location.reload();
      notice('cleared');
    }
    if (message.type === 'state' && message.id > stateAt) {
      stateAt = message.id;
      heardAt = Date.now();
      if (message.state === 'ended') {
        if (!ended) window.endTalk();
        ended = true;
        notice('');
      } else {
        ended = false;
        if (message.state === 'paused' || message.state === 'interrupted') notice(message.state);
        else if (shown !== 'cleared') notice('');
      }
    }
  };

  let source;
  // The last caption received, so that a new connection is not sent everything again.
  let after = '';
  let retry = 0;
  // The language on screen goes with the connection, so that only languages in use are translated.
  const chosen = () => document.getElementById?.('quick-lang')?.value ?? '';
  let told = '';
  const connect = () => {
    clearTimeout(retry);
    retry = 0;
    source?.close();
    heardAt = Date.now();
    told = chosen();
    const query = new URLSearchParams({ ...(after && { after }), ...(told && { lang: told }) }).toString();
    source = new EventSource(query ? `${relay}/events?${query}` : `${relay}/events`);
    source.onmessage = ({ data, lastEventId }) => {
      if (lastEventId) after = lastEventId;
      order = order.then(() => receive(data)).catch(() => {});
    };
    // The browser retries by itself unless the server refused the connection.
    source.onerror = () => {
      if (!ended) notice('offline');
      if (source.readyState === EventSource.CLOSED && !retry) retry = setTimeout(connect, 5000);
    };
  };
  connect();
  new MutationObserver(() => { if (chosen() !== told) connect(); })
    .observe(document.documentElement, { attributeFilter: ['lang'] });
  // A phone that slept or changed network can hold a dead connection without knowing.
  const check = () => {
    if (Date.now() - heardAt <= QUIET_MS) return;
    // After the talk it still reconnects, in case the Mac is started again.
    if (!ended) notice('offline');
    connect();
  };
  setInterval(check, 5000);
  for (const name of ['pageshow', 'online']) window.addEventListener(name, check);
  document.addEventListener('visibilitychange', check);
})();
