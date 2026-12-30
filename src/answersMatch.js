function normalizeAnswer(text) {
  // Only a sentence-ending period after a word, closing bracket or quote is optional.
  return text.trim().toLowerCase().replace(/([\p{L}\p{M}\p{N}\p{Pe}\p{Pf}'"])\.$/u, '$1');
}

export function answersMatch(input, expected) {
  return normalizeAnswer(input) === normalizeAnswer(expected);
}
