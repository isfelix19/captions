'use strict';

// The church computer's page: takes the chosen audio input, encrypts it and sends it to the
// relay. Nothing is recorded.
(() => {
  const $ = (id) => document.getElementById(id);
  const say = (text) => { $('state').textContent = text; };
  const relay = document.querySelector('meta[name="relay"]').content;
  // A link pasted into this tab changes only the part after #.
  window.addEventListener('hashchange', () => location.reload());
  // The password and key arrive after # (never sent to a server) and leave the address bar.
  const secrets = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', location.pathname);
  const password = secrets.get('p');
  // A link cut short or mistyped must say so, not leave a page that does nothing.
  let raw = null;
  try {
    const text = (secrets.get('k') ?? '').replace(/-/g, '+').replace(/_/g, '/');
    raw = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  } catch { /* said below */ }
  if (!password || raw?.length !== 32) {
    $('start').disabled = true;
    say('Open the full private link you were given.');
    return;
  }
  const keyReady = crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);

  let running = null;

  const listInputs = async () => {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const chosen = $('device').value;
    $('device').replaceChildren(...devices.filter((d) => d.kind === 'audioinput')
      .map((d, i) => new Option(d.label || `Input ${i + 1}`, d.deviceId)));
    if ([...$('device').options].some((o) => o.value === chosen)) $('device').value = chosen;
  };

  const seal = async (key, session, sequence, captured, pcm) => {
    const head = new Uint8Array(20);
    head.set(session);
    const view = new DataView(head.buffer);
    view.setUint32(8, sequence);
    view.setBigUint64(12, BigInt(captured));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: head }, key, pcm));
    const frame = new Uint8Array(32 + sealed.length);
    frame.set(head);
    frame.set(iv, 20);
    frame.set(sealed, 32);
    return frame;
  };

  const stop = (message) => {
    if (running) {
      const { stream, context, lock, watch } = running;
      running = null;
      clearInterval(watch);
      stream.getTracks().forEach((t) => t.stop());
      context.close();
      lock?.release().catch(() => {});
    }
    $('start').disabled = false;
    $('stop').disabled = true;
    $('device').disabled = false;
    $('level').value = 0;
    say(message || 'Stopped.');
  };

  const start = async () => {
    $('start').disabled = true;
    $('device').disabled = true;
    let stream;
    // Made and started before anything is waited for: Safari only allows it from the press.
    const context = new AudioContext();
    context.resume();
    try {
      const device = $('device').value;
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: device ? { exact: device } : undefined,
          echoCancellation: false, noiseSuppression: false, autoGainControl: false,
        },
      });
      await listInputs();
      await context.audioWorklet.addModule('worklet.js');
      const node = new AudioWorkletNode(context, 'pcm');
      context.createMediaStreamSource(stream).connect(node);
      node.connect(context.destination);
      context.resume();
      const run = { stream, context, lock: null };
      running = run;
      $('stop').disabled = false;
      say('Connecting...');

      const takeLock = async () => {
        const lock = await navigator.wakeLock?.request('screen').catch(() => null);
        // Stop may have been pressed while waiting.
        if (running === run) run.lock = lock;
        else lock?.release().catch(() => {});
      };
      await takeLock();
      document.addEventListener('visibilitychange', () => {
        if (running === run && document.visibilityState === 'visible') takeLock();
      });

      const key = await keyReady;
      if (running !== run) return;
      const session = crypto.getRandomValues(new Uint8Array(8));
      let sequence = 0;
      let waiting = 0;
      let line = Promise.resolve();
      let blockAt = Date.now();
      // A browser can stop the sound without saying so.
      run.watch = setInterval(() => {
        if (Date.now() - blockAt < 3000) return;
        say(`No sound is coming from the input (audio ${context.state}). Press Stop, then Start.`);
        context.resume();
      }, 1000);
      stream.getAudioTracks()[0].onended = () => stop('The audio input was unplugged.');
      node.port.onmessage = ({ data }) => {
        if (running !== run) return;
        // Stamped here, when heard, not when sent.
        const captured = Date.now();
        blockAt = captured;
        let sum = 0;
        for (const v of data) sum += (v / 32768) ** 2;
        $('level').value = Math.sqrt(sum / data.length);
        // Ten seconds of sound waiting means the network is too slow: drop, do not fall behind.
        if (waiting >= 20) return say('Network too slow, some sound was lost.');
        waiting += 1;
        const number = sequence;
        sequence += 1;
        line = line.then(async () => {
          try {
            if (running !== run) return;
            const res = await fetch(`${relay}/audio`, {
              method: 'POST',
              headers: { authorization: `Bearer ${password}` },
              body: await seal(key, session, number, captured, data),
              signal: AbortSignal.timeout(5000),
            });
            if (running !== run) return;
            if (res.status === 401) stop('This private link is no longer valid.');
            else say(res.ok ? 'Sending.' : 'The captioning computer is not connected. Still trying.');
          } catch {
            if (running === run) say('No connection. Still trying.');
          } finally {
            waiting -= 1;
          }
        });
      };
    } catch (error) {
      stream?.getTracks().forEach((t) => t.stop());
      context.close();
      stop(`Could not start: ${error.name}. Allow the microphone for this page, then press Start. If it still fails, open your private link again.`);
    }
  };

  $('start').addEventListener('click', start);
  $('stop').addEventListener('click', () => stop());
  navigator.mediaDevices.addEventListener('devicechange', listInputs);
  // Asking once at the start makes the input names visible.
  navigator.mediaDevices.getUserMedia({ audio: true })
    .then((s) => s.getTracks().forEach((t) => t.stop()))
    .catch(() => say('Allow the microphone for this page, then press Start. If it still fails, open your private link again.'))
    .finally(listInputs);
})();
