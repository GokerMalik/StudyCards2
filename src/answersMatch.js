import { expandAlternative, preferredParts } from './answerExpressions.js';

function normalizeAnswer(text) {
  // Only a sentence-ending period after a word, closing bracket or quote is optional.
  return text.trim().toLowerCase().replace(/([\p{L}\p{M}\p{N}\p{Pe}\p{Pf}'"])\.$/u, '$1');
}

export function answersMatch(input, expected) {
  return normalizeAnswer(input) === normalizeAnswer(expected);
}

export function alternativesFor(card, side) {
  const values = card[side + 'Alternatives'];
  if (!Array.isArray(values)) return [];
  const seen = new Set([normalizeAnswer(card[side])]);
  const alternatives = [];
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const key = normalizeAnswer(value);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    alternatives.push(value.trim());
  }
  return alternatives;
}

export function analyzeAlternatives(card, side) {
  const lines = alternativesFor(card, side);
  const variants = [];
  const errors = [];
  const seen = new Set([normalizeAnswer(card[side])]);
  for (const line of lines) {
    try {
      for (const variant of expandAlternative(line)) {
        const key = normalizeAnswer(variant.text);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        variants.push(variant);
      }
    } catch (error) {
      errors.push(`“${line.slice(0, 40)}” — ${error.message}`);
    }
  }
  return { lines, variants, errors };
}

// Normalized Damerau-Levenshtein similarity. Adjacent swaps cost one edit.
function similarity(a, b) {
  const size = a.length + b.length;
  const rows = Array.from({ length: a.length + 2 }, () => new Uint32Array(b.length + 2));
  for (let i = 0; i <= a.length; i++) {
    rows[i + 1][0] = size;
    rows[i + 1][1] = i;
  }
  for (let j = 0; j <= b.length; j++) {
    rows[0][j + 1] = size;
    rows[1][j + 1] = j;
  }
  const lastRow = new Map();
  for (let i = 1; i <= a.length; i++) {
    let lastColumn = 0;
    for (let j = 1; j <= b.length; j++) {
      const previousRow = lastRow.get(b[j - 1]) ?? 0;
      const previousColumn = lastColumn;
      const equal = a[i - 1] === b[j - 1];
      if (equal) lastColumn = j;
      rows[i + 1][j + 1] = Math.min(
        rows[i][j] + (equal ? 0 : 1),
        rows[i + 1][j] + 1,
        rows[i][j + 1] + 1,
        rows[previousRow][previousColumn] + (i - previousRow - 1) + 1 + (j - previousColumn - 1),
      );
    }
    lastRow.set(a[i - 1], i);
  }
  return 1 - rows[a.length + 1][b.length + 1] / Math.max(a.length, b.length);
}

export function gradeAnswer(input, card, direction) {
  const side = direction === 'front_to_back' ? 'back' : 'front';
  const main = { text: card[side] };
  const candidates = [main, ...analyzeAlternatives(card, side).variants];
  if (candidates.some(answer => answersMatch(input, answer.text))) return { correct: true };

  // Limit feedback work for large pastes. Exact matches above are never capped.
  const typed = normalizeAnswer(input);
  const cells = candidates.reduce((sum, answer) => sum + answer.text.length * typed.length, 0);
  let expected = main;
  if (typed && candidates.length > 1 && cells <= 250000) {
    let best = 0;
    const letters = Array.from(typed);
    for (const answer of candidates) {
      const score = similarity(letters, Array.from(normalizeAnswer(answer.text)));
      // Strict improvement preserves the main answer, then entry order, on ties.
      if (score >= 0.6 && score > best) {
        expected = answer;
        best = score;
      }
    }
  }
  if (expected.preferred && expected.preferred !== expected.text) {
    const parts = preferredParts(feedbackParts(input, expected.text), expected);
    return { correct: false, expected: expected.preferred, parts };
  }
  return { correct: false, expected: expected.text };
}

// Keep the original spelling, spacing and punctuation for display.
export function feedbackParts(input, expected) {
  const tokens = text => text.match(/\S+|\s+/gu) ?? [];
  const typed = tokens(normalizeAnswer(input));
  const answer = tokens(normalizeAnswer(expected));
  const bold = new Set();

  function markGap(index) {
    // An extra word or a spacing error has no visible counterpart to bold.
    for (const step of [-1, 1]) {
      let i = step < 0 ? index - 1 : index;
      while (answer[i] && !answer[i].trim()) i += step;
      if (answer[i]) bold.add(i);
    }
  }

  // Align matching tokens so a missing word doesn't shift the rest of the sentence.
  let start = 0;
  let a = answer.length;
  let b = typed.length;
  while (start < a && start < b && answer[start] === typed[start]) start++;
  while (a > start && b > start && answer[a - 1] === typed[b - 1]) { a--; b--; }

  function markRange(from, to) {
    if (from === to || (to === from + 1 && !answer[from].trim())) markGap(from);
    for (let i = from; i < to; i++) if (answer[i].trim()) bold.add(i);
  }

  // Bound memory for unusually long pasted answers.
  if ((a - start) * (b - start) > 250000 || a === start || b === start) {
    if (a !== b || start < a) markRange(start, a);
  } else {
    const lengths = Array.from({ length: a - start + 1 }, () => new Uint32Array(b - start + 1));
    for (let i = a - 1; i >= start; i--) {
      const row = lengths[i - start];
      const next = lengths[i - start + 1];
      for (let j = b - 1; j >= start; j--) {
        const k = j - start;
        row[k] = answer[i] === typed[j] ? next[k + 1] + 1 : Math.max(next[k], row[k + 1]);
      }
    }
    let i = start, j = start;
    while (i < a || j < b) {
      const from = i, typedFrom = j;
      while (i < a && j < b && answer[i] !== typed[j]) {
        if (lengths[i - start + 1][j - start] >= lengths[i - start][j - start + 1]) i++;
        else j++;
      }
      if (i === a || j === b) {
        markRange(from, a);
        break;
      }
      if (i !== from || j !== typedFrom) markRange(from, i);
      i++;
      j++;
    }
  }

  let index = /^\s/u.test(expected) ? -1 : 0;
  return tokens(expected).map(text => ({ text, bold: bold.has(index++) }));
}
