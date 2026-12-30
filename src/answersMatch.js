function normalizeAnswer(text) {
  // Only a sentence-ending period after a word, closing bracket or quote is optional.
  return text.trim().toLowerCase().replace(/([\p{L}\p{M}\p{N}\p{Pe}\p{Pf}'"])\.$/u, '$1');
}

export function answersMatch(input, expected) {
  return normalizeAnswer(input) === normalizeAnswer(expected);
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
