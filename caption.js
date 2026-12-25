'use strict';

// Longest caption shown. An unfinished sentence is released after about 6 s, so real ones
// are far shorter. Longer text is cut, so a faulty sender cannot fill the page.
const MAX_CHARS = 2000;

// The text to show, or null when there is none. Line breaks and runs of spaces become one
// space. Unfinished sentences are shown: the recogniser releases them after a long wait.
function cleanCaption(value) {
  if (typeof value !== 'string') return null;
  return value.slice(0, MAX_CHARS).replace(/\s+/g, ' ').trim() || null;
}

if (typeof module === 'object') module.exports = { cleanCaption };
