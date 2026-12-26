'use strict';

// Finds Bible references such as "John 3:16" or "Juan capítulo 3, versículo 16" in a caption.
// Where a reference cannot be told from ordinary speech there is no button: a book and a bare
// number ("Mark 3 times"), except for the Psalms, numbered books and one-chapter books; "Judas 30";
// and a time: "3:30 p.m.", or a person's name with a quarter hour, as in "met John 11:30".
(() => {
  // [chapters, English names, Spanish names], in Bible order. Numbered books carry the number.
  const BOOKS = [
    [50, 'genesis', 'genesis'], [40, 'exodus', 'exodo'], [27, 'leviticus', 'levitico'], [36, 'numbers', 'numeros'],
    [34, 'deuteronomy', 'deuteronomio'], [24, 'joshua', 'josue'], [21, 'judges', 'jueces'], [4, 'ruth', 'rut'],
    [31, '1 samuel', '1 samuel'], [24, '2 samuel', '2 samuel'], [22, '1 kings', '1 reyes'], [25, '2 kings', '2 reyes'],
    [29, '1 chronicles', '1 cronicas'], [36, '2 chronicles', '2 cronicas'], [10, 'ezra', 'esdras'],
    [13, 'nehemiah', 'nehemias'], [10, 'esther', 'ester'], [42, 'job', 'job'], [150, 'psalms|psalm', 'salmos|salmo'],
    [31, 'proverbs', 'proverbios'], [12, 'ecclesiastes', 'eclesiastes'],
    [8, 'song of solomon|song of songs', 'cantares'], [66, 'isaiah', 'isaias'], [52, 'jeremiah', 'jeremias'],
    [5, 'lamentations', 'lamentaciones'], [48, 'ezekiel', 'ezequiel'], [12, 'daniel', 'daniel'], [14, 'hosea', 'oseas'],
    [3, 'joel', 'joel'], [9, 'amos', 'amos'], [1, 'obadiah', 'abdias'], [4, 'jonah', 'jonas'], [7, 'micah', 'miqueas'],
    [3, 'nahum', 'nahum'], [3, 'habakkuk', 'habacuc'], [3, 'zephaniah', 'sofonias'], [2, 'haggai', 'hageo'],
    [14, 'zechariah', 'zacarias'], [4, 'malachi', 'malaquias'], [28, 'matthew', 'mateo'], [16, 'mark', 'marcos'],
    [24, 'luke', 'lucas'], [21, 'john', 'juan'], [28, 'acts', 'hechos'], [16, 'romans', 'romanos'],
    [16, '1 corinthians', '1 corintios'], [13, '2 corinthians', '2 corintios'], [6, 'galatians', 'galatas'],
    [6, 'ephesians', 'efesios'], [4, 'philippians', 'filipenses'], [4, 'colossians', 'colosenses'],
    [5, '1 thessalonians', '1 tesalonicenses'], [3, '2 thessalonians', '2 tesalonicenses'],
    [6, '1 timothy', '1 timoteo'], [4, '2 timothy', '2 timoteo'], [3, 'titus', 'tito'], [1, 'philemon', 'filemon'],
    [13, 'hebrews', 'hebreos'], [5, 'james', 'santiago'], [5, '1 peter', '1 pedro'], [3, '2 peter', '2 pedro'],
    [5, '1 john', '1 juan'], [1, '2 john', '2 juan'], [1, '3 john', '3 juan'], [1, 'jude', 'judas'],
    [22, 'revelation|revelations', 'apocalipsis']
  ];
  const PSALMS = 19;
  const NUMBER = { first: '1', '1st': '1', second: '2', '2nd': '2', third: '3', '3rd': '3',
    primera: '1', primero: '1', primer: '1', segunda: '2', segundo: '2', tercera: '3', tercero: '3', tercer: '3',
    '1ra': '1', '1ro': '1', '1er': '1', '2da': '2', '2do': '2', '3ra': '3', '3ro': '3', '3er': '3', ii: '2', iii: '3' };

  const byName = new Map();
  BOOKS.forEach(([, ...names], i) => {
    for (const name of names.join('|').split('|')) byName.set(name, i + 1);
  });
  // Longest first, so that "1 john" is not read as "john".
  const names = [...byName.keys()].map((n) => n.replace(/^\d /, '')).sort((a, b) => b.length - a.length);
  const PREFIX = `([123]|${Object.keys(NUMBER).join('|')})\\s+(?:(?:letter|epistle|carta|epistola|book|libro)\\s+)?(?:(?:of|to the|to|de|a los|a)\\s+)?`;
  const NAME = `(${[...new Set(names)].join('|')})`;
  const BOOK = `(?:${PREFIX})?${NAME}`;
  // The same patterns where nothing is to be captured.
  const uncaptured = (part) => part.replace(/\((?!\?)/g, '(?:');
  const RANGE = '(?:-|–|to|through|al|a|hasta(?:\\s+el)?)';
  const VERSE_WORD = '(?:verses?|versiculos?|versos?)';
  const PATTERN = new RegExp(
    `\\b${BOOK},?\\s+(chapter\\s+|capitulo\\s+)?(\\d{1,3})` +
    `(?:(?:\\s*(:)\\s*|,?\\s+(?:and\\s+|y\\s+(?:el\\s+)?)?${VERSE_WORD}\\s+(?:(?:del|de|from)\\s+)?)(\\d{1,3})` +
    // A range may end in a later chapter: "1:1-2:3".
    `(?:\\s*${RANGE}\\s*(?:(\\d{1,3})\\s*:\\s*)?(\\d{1,3}))?)?(?![\\d])`, 'g');

  // Numbers said as words are read only where a chapter or verse number is expected.
  const WORDS = new Map();
  const units = 'one two three four five six seven eight nine'.split(' ');
  ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
    .forEach((word, i) => WORDS.set(word, 10 + i));
  units.forEach((word, i) => WORDS.set(word, i + 1));
  ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'].forEach((ten, i) => {
    WORDS.set(ten, 20 + 10 * i);
    units.forEach((word, u) => {
      WORDS.set(`${ten}-${word}`, 21 + 10 * i + u);
      WORDS.set(`${ten} ${word}`, 21 + 10 * i + u);
    });
  });
  const unidades = 'uno dos tres cuatro cinco seis siete ocho nueve'.split(' ');
  unidades.forEach((word, i) => WORDS.set(word, i + 1));
  ('diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos ' +
    'veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve')
    .split(' ').forEach((word, i) => WORDS.set(word, 10 + i));
  ['treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'].forEach((ten, i) => {
    WORDS.set(ten, 30 + 10 * i);
    unidades.forEach((word, u) => WORDS.set(`${ten} y ${word}`, 31 + 10 * i + u));
  });
  // Up to 176, the longest chapter.
  for (const [word, n] of [...WORDS]) {
    if (n <= 76) WORDS.set(`one hundred (?:and )?${word}`, 100 + n);
    if (n <= 76) WORDS.set(`ciento ${word}`, 100 + n);
  }
  WORDS.set('one hundred', 100);
  WORDS.set('cien', 100);
  const SPOKEN = [...WORDS].sort((a, b) => b[0].length - a[0].length);
  const WORD = `(?:${SPOKEN.map(([word]) => word).join('|')})(?![\\w-])`;
  const toNumber = (said) => SPOKEN.find(([word]) => new RegExp(`^${word}$`).test(said))[1];
  const AFTER_WORD = new RegExp(`\\b((?:chapter|capitulo|${VERSE_WORD})\\s+(?:(?:del|de|from)\\s+)?)(${WORD})`, 'g');
  const AFTER_RANGE = new RegExp(`(\\b\\d{1,3}\\s+${RANGE}\\s+)(${WORD})`, 'g');

  // "First Corinthians thirteen", "Psalm twenty three". Not "Psalm one of my favourites".
  const AFTER_BOOK = new RegExp(
    `(?<before>\\b(?:psalm|salmo|${uncaptured(PREFIX + NAME)})\\s+)(?<said>${WORD})` +
    '(?!\\s+(?:of|de|by|por|or|o|more|mas|thing|cosa)\\b)', 'g');
  // "Mateo 5, del 3 al 12". Not "del 3 al 12 de mayo".
  const FROM_TO = new RegExp(
    `(\\b${uncaptured(BOOK)}\\s+(?:(?:chapter|capitulo)\\s+)?\\d{1,3}),?\\s+del\\s+(?=\\d{1,3}\\s+al\\s+\\d{1,3}(?![\\d:])` +
    '(?!\\s+de\\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)))', 'g');

  // Books that are also a person's name.
  const PERSON = /^(?:joshua|josue|ruth|rut|ezra|esdras|nehemiah|nehemias|esther|ester|daniel|joel|amos|jonah|jonas|micah|miqueas|matthew|mateo|mark|marcos|luke|lucas|john|juan|titus|tito|james|santiago|jude|judas)$/;
  // "chapter 2 of Mark Twain": a name followed by a surname is not the book.
  const FULL_NAME = new RegExp(
    '\\b((?:[Cc]hapter|[Cc]apitulo)\\s+[\\w-]+\\s+(?:of|de)\\s+)' +
    '(?:Joshua|Ruth|Ezra|Esther|Daniel|Joel|Amos|Matthew|Mateo|Mark|Marcos|Luke|Lucas|John|Juan|James|Santiago|Jude|Judas)' +
    '(?=\\s+(?!(?:Jesus|Christ|God|Jesucristo|Cristo|Dios)\\b)\\p{Lu}\\p{Ll})', 'gu');

  // "chapter 3 of John" is turned round to "John chapter 3".
  const REVERSED = new RegExp(
    '\\b(chapter|capitulo)\\s+(\\d{1,3})\\s+(?:of|de|del)\\s+(?:(?:the|el)\\s+)?' +
    '(?:(?:book|gospel|libro|evangelio)\\s+(?:(?:of|according to|de|segun)\\s+)?)?(?:san\\s+)?' +
    `(${uncaptured(BOOK)})\\b`, 'g');

  // Words that make the number before them a count, not a chapter or verse.
  const COUNTED = '(?!\\s*(?:times?|veces|vez|years?|anos?|days?|dias?|weeks?|semanas?|months?|mes(?:es)?|hours?|horas?|minutes?|minutos?|people|personas|things|cosas)\\b)';
  // One-chapter books: the bare number is the verse. Not "Judas", who is also a man.
  const SINGLE = new RegExp(
    '\\b(jude|obadiah|abdias|philemon|filemon|(?:[23]|second|third|2nd|3rd|segunda|segundo|tercera|tercero|tercer|2da|2do|3ra|3ro|3er|ii|iii)\\s+(?:de\\s+)?(?:john|juan)|judas(?=,?\\s+vers))' +
    `,?\\s+(${VERSE_WORD}\\s+)?(\\d{1,3})(?![\\d:])${COUNTED}`, 'g');
  const BARE = new RegExp(`^${COUNTED}`);

  // "met John 11:30" and "Santiago 3:30 de la tarde" are times. "We call John 3:16 the gospel"
  // and "Mark 1:35 in the morning" are not: without "p.m." or the like, only a quarter hour is.
  const MEETING = /\b(?:met|meet|meeting|call|called|phone|phoned|text|texted|saw|visit|visited|conoci a|vi a|llame a|llama a|visite a|quede con|hable con)\s+$/;
  const CLOCK = /^\s*(?:[ap]\.?m\b|o'?clock|hrs\b|horas\b|en punto)/;
  const PART_OF_DAY = /^\s*(?:de la (?:manana|tarde|noche|madrugada)|del dia|in the (?:morning|afternoon|evening))/;

  const findReferences = (text) => {
    const plain = String(text).normalize('NFD').replace(/\p{M}/gu, '')
      .replace(FULL_NAME, '$1someone')
      .toLowerCase()
      .replace(AFTER_WORD, (all, before, said) => before + toNumber(said))
      .replace(AFTER_BOOK, (...match) => match.at(-1).before + toNumber(match.at(-1).said))
      .replace(AFTER_RANGE, (all, before, said) => before + toNumber(said))
      .replace(REVERSED, '$3 $1 $2')
      .replace(FROM_TO, '$1 versiculo ')
      .replace(SINGLE, (all, name, word, number) => (!word && number === '1' ? all : `${name} 1:${number}`));
    const found = [];
    for (const m of plain.matchAll(PATTERN)) {
      const [all, number, name, word, chapter, colon, verse, endChapter, end] = m;
      const n = number ? NUMBER[number] || number : '';
      // "First, John 3:16" is not 1 John, but a missing number never makes "Corinthians" a book.
      const numbered = n ? byName.get(`${n} ${name}`) : undefined;
      const book = numbered || byName.get(name);
      const ch = Number(chapter);
      if (!book || ch < 1 || ch > BOOKS[book - 1][0]) continue;
      const after = plain.slice(m.index + all.length);
      if (!verse && !word) {
        if (book !== PSALMS && !numbered && BOOKS[book - 1][0] !== 1) continue;
        if (!BARE.test(after)) continue;
      }
      if (colon && verse.length === 2 && Number(verse) < 60) {
        if (CLOCK.test(after)) continue;
        if (!numbered && PERSON.test(name) && Number(verse) % 15 === 0 &&
          (PART_OF_DAY.test(after) || MEETING.test(plain.slice(0, m.index)))) continue;
      }
      const v = verse ? Number(verse) : null;
      if (v !== null && (v < 1 || v > 176)) continue;
      const last = end ? Number(end) : null;
      const later = Number(endChapter);
      found.push({ book, chapter: ch, verse: v, end: !later && last > v ? last : null });
      if (later > ch && later <= BOOKS[book - 1][0] && last >= 1 && last <= 176) {
        found.push({ book, chapter: later, verse: 1, end: last > 1 ? last : null });
      }
    }
    return found;
  };

  if (typeof module === 'object') module.exports = { findReferences, BOOKS };
  else Object.defineProperty(window, 'findReferences', { value: findReferences });
})();
