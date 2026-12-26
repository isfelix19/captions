'use strict';

// A button under each caption that names a Bible reference, and the chapter it opens. The text is
// the public-domain World English Bible or Reina-Valera 1909, one file per book, loaded on demand.
(() => {
  const NAMES = {
    en: 'Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,Ruth,1 Samuel,2 Samuel,1 Kings,2 Kings,1 Chronicles,2 Chronicles,Ezra,Nehemiah,Esther,Job,Psalm,Proverbs,Ecclesiastes,Song of Songs,Isaiah,Jeremiah,Lamentations,Ezekiel,Daniel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Matthew,Mark,Luke,John,Acts,Romans,1 Corinthians,2 Corinthians,Galatians,Ephesians,Philippians,Colossians,1 Thessalonians,2 Thessalonians,1 Timothy,2 Timothy,Titus,Philemon,Hebrews,James,1 Peter,2 Peter,1 John,2 John,3 John,Jude,Revelation',
    es: 'Génesis,Éxodo,Levítico,Números,Deuteronomio,Josué,Jueces,Rut,1 Samuel,2 Samuel,1 Reyes,2 Reyes,1 Crónicas,2 Crónicas,Esdras,Nehemías,Ester,Job,Salmo,Proverbios,Eclesiastés,Cantares,Isaías,Jeremías,Lamentaciones,Ezequiel,Daniel,Oseas,Joel,Amós,Abdías,Jonás,Miqueas,Nahúm,Habacuc,Sofonías,Hageo,Zacarías,Malaquías,Mateo,Marcos,Lucas,Juan,Hechos,Romanos,1 Corintios,2 Corintios,Gálatas,Efesios,Filipenses,Colosenses,1 Tesalonicenses,2 Tesalonicenses,1 Timoteo,2 Timoteo,Tito,Filemón,Hebreos,Santiago,1 Pedro,2 Pedro,1 Juan,2 Juan,3 Juan,Judas,Apocalipsis'
  };
  for (const code of Object.keys(NAMES)) NAMES[code] = NAMES[code].split(',');
  const UI = {
    en: { version: 'World English Bible', previous: 'Previous chapter', next: 'Next chapter', expand: 'Full screen verse', loading: 'Loading…', missing: 'This chapter has no verse',
      failed: 'The verse text could not be loaded. Try again.' },
    es: { version: 'Reina-Valera 1909', previous: 'Capítulo anterior', next: 'Capítulo siguiente', expand: 'Versículo en pantalla completa', loading: 'Cargando…', missing: 'Este capítulo no tiene el versículo',
      failed: 'No se pudo cargar el texto. Intenta otra vez.' }
  };

  const $ = (id) => document.getElementById(id);
  // Only Spanish has its own text. Every other language reads the English one.
  const bibleLanguage = () => (document.documentElement.lang.startsWith('es') ? 'es' : 'en');
  const label = (lang, { book, chapter, verse, end }) =>
    `${NAMES[lang][book - 1]} ${chapter}${verse ? `:${verse}${end ? `-${end}` : ''}` : ''}`;

  const policy = window.trustedTypes?.createPolicy('bible', {
    createScriptURL: (url) => {
      if (!/^bible\/(en|es)\/\d{1,2}\.js$/.test(url)) throw new TypeError('not a Bible file');
      return url;
    }
  });
  const books = new Map();
  const waiting = new Map();
  Object.defineProperty(window, 'bibleBook', {
    value: (lang, number, chapters) => books.set(`${lang}/${number}`, chapters)
  });
  const isBook = (chapters) => Array.isArray(chapters) && chapters.length > 0 &&
    chapters.every((verses) => verses && typeof verses === 'object' &&
      Object.values(verses).every((text) => typeof text === 'string'));
  const load = (lang, number) => {
    const key = `${lang}/${number}`;
    if (books.has(key)) return Promise.resolve(books.get(key));
    if (!waiting.has(key)) {
      waiting.set(key, new Promise((resolve, reject) => {
        const script = document.createElement('script');
        const url = `bible/${key}.js`;
        script.src = policy ? policy.createScriptURL(url) : url;
        // A file that is not Bible text is forgotten, so that the next press loads it again.
        const fail = () => {
          books.delete(key);
          waiting.delete(key);
          script.remove();
          reject(new Error(url));
        };
        script.onload = () => (isBook(books.get(key)) ? resolve(books.get(key)) : fail());
        script.onerror = fail;
        document.head.append(script);
      }));
    }
    return waiting.get(key);
  };

  let open = null;
  const draw = async () => {
    const shown = open;
    const lang = bibleLanguage();
    const ui = UI[lang];
    const body = $('verse-text');
    $('verse-title').textContent = `${NAMES[lang][shown.book - 1]} ${shown.chapter}`;
    $('verse-version').textContent = ui.version;
    $('verse-previous').setAttribute('aria-label', ui.previous);
    $('verse-next').setAttribute('aria-label', ui.next);
    $('verse-expand').setAttribute('aria-label', ui.expand);
    body.textContent = ui.loading;
    // The Bible text keeps its own language and direction inside an Arabic or Chinese page.
    for (const part of [body, $('verse-title'), $('verse-version')]) {
      part.lang = lang;
      part.dir = 'ltr';
    }
    $('verse-previous').disabled = true;
    $('verse-next').disabled = true;
    let chapters;
    try {
      chapters = await load(lang, shown.book);
    } catch {
      if (open === shown) body.textContent = ui.failed;
      return;
    }
    if (open !== shown) return;
    $('verse-previous').disabled = shown.chapter <= 1;
    $('verse-next').disabled = shown.chapter >= chapters.length;
    let first = null;
    body.replaceChildren(...Object.entries(chapters[shown.chapter - 1] ?? {})
      // A verse this translation leaves out is blank in the file.
      .filter(([, text]) => text.trim()).map(([number, text]) => {
      const p = document.createElement('p');
      const n = document.createElement('sup');
      n.textContent = `${number} `;
      p.append(n, text);
      if (shown.verse && Number(number) >= shown.verse && Number(number) <= (shown.end ?? shown.verse)) {
        p.className = 'said';
        first ??= p;
      }
      return p;
    }));
    if (first) {
      first.scrollIntoView({ block: 'center' });
      return;
    }
    if (shown.verse) {
      const note = document.createElement('p');
      note.className = 'said';
      note.textContent = `${ui.missing} ${shown.verse}.`;
      body.prepend(note);
    }
    body.scrollTop = 0;
  };

  const turn = (step) => {
    open = { book: open.book, chapter: open.chapter + step, verse: null, end: null };
    draw();
  };

  // Called by app.js each time it writes a caption's text.
  const addVerseButtons = (node, text) => {
    let refs = window.findReferences(text.en);
    if (!refs.length) refs = window.findReferences(text.es);
    const lang = bibleLanguage();
    for (const ref of refs) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ref';
      button.lang = lang;
      button.textContent = label(lang, ref);
      button.addEventListener('click', () => {
        open = ref;
        // Split screen is not modal, so the captions keep running. The listener may choose a window.
        const panel = $('verse');
        if (document.documentElement.dataset.verse !== 'window') panel.show();
        else if (!panel.open) panel.showModal();
        draw();
        window.dispatchEvent(new Event('resize'));
      });
      node.append(' ', button);
    }
  };
  Object.defineProperty(window, 'addVerseButtons', { value: addVerseButtons });
  // Called by app.js when the language changes, which can happen with the panel open.
  Object.defineProperty(window, 'redrawVerse', { value: () => { if (open && $('verse').open) draw(); } });

  const setFull = (full) => {
    $('verse').toggleAttribute('data-full', full);
    $('verse-expand').setAttribute('aria-pressed', String(full));
    // Tells app.js to put the captions back on the newest line.
    window.dispatchEvent(new Event('resize'));
  };
  $('verse-expand').addEventListener('click', () => setFull(!$('verse').hasAttribute('data-full')));
  $('verse-close').addEventListener('click', () => $('verse').close());
  $('verse').addEventListener('close', () => setFull(false));
  // Only a modal dialog closes on Escape by itself.
  $('verse').addEventListener('keydown', (event) => { if (event.key === 'Escape') $('verse').close(); });
  $('verse-previous').addEventListener('click', () => turn(-1));
  $('verse-next').addEventListener('click', () => turn(1));
})();
