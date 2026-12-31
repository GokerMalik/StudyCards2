// Each group lists the preferred spelling first. An empty last option
// means the learner can leave that group out.
function parseGroups(source) {
  const tokens = source.match(/\\.|[()[\]|\\]|[^()[\]|\\]+/gu) ?? [];
  let index = 0;
  const groups = [];
  const take = symbol => {
    if (tokens[index] !== symbol) return false;
    index++;
    return true;
  };
  function literal() {
    let text = '';
    while (index < tokens.length) {
      const token = tokens[index];
      if (token.startsWith('\\')) {
        if (token.length !== 2 || !'()[]|\\='.includes(token[1])) {
          throw new Error('Use a backslash only before a special character.');
        }
        text += token[1];
      } else if ('()[]|'.includes(token)) break;
      else text += token;
      index++;
    }
    return text;
  }
  while (index < tokens.length) {
    const optional = take('[');
    const choice = take('(');
    const options = [literal()];
    if (choice) {
      while (take('|')) options.push(literal());
      if (!take(')') || options.length < 2) throw new Error('Use (first|second) for a choice.');
      for (let i = 0; i < options.length; i++) options[i] = options[i].trim();
    }
    if (optional && !take(']')) throw new Error('Use [text] or [(first|second)] for an optional part.');
    if (optional || choice) {
      if (options.some(value => !value.trim())) throw new Error('Optional parts and choices need text.');
    } else if (!options[0]) {
      throw new Error('Unexpected symbol. Escape literal brackets, parentheses and pipes with a backslash.');
    }
    if (optional) options.push('');
    groups.push(options);
  }
  return groups;
}

// Keep offsets into the preferred sentence. Omitted groups have no span,
// so they cannot be highlighted as missing words.
function render(groups, combination) {
  let text = '';
  let preferredStart = 0;
  let omitted = false;
  const spans = [];
  for (const options of groups) {
    const preferred = options[0];
    const selected = options[combination % options.length];
    let value = selected;
    combination = Math.floor(combination / options.length);
    if (value && (!text || (omitted && /\s$/u.test(text)))) {
      value = value.replace(/^\s+/u, '');
      if (/^[.,!?;:]/u.test(value)) {
        text = text.trimEnd();
        if (spans.length) spans[spans.length - 1].end = text.length;
      }
    }
    if (value) {
      spans.push({ start: text.length, end: text.length + value.length,
        preferredStart: preferredStart + (selected === preferred ? selected.length - value.length : 0),
        preferredEnd: preferredStart + preferred.length, same: selected === preferred });
      text += value;
    }
    omitted = !value;
    preferredStart += preferred.length;
  }
  return { text: text.trim(), spans };
}

export function expandAlternative(line) {
  if (!line.startsWith('=')) return [{ text: line.replace(/^\\=/u, '=') }];
  const source = line.slice(1).trim();
  if (!source) throw new Error('Enter an expression after =.');
  const groups = parseGroups(source);
  const count = groups.reduce((product, options) => product * options.length, 1);
  if (count > 256) throw new Error('More than 256 combinations. Split this expression across lines.');
  if (count * source.length > 65536) throw new Error('Expression too long. Split it across lines.');
  const preferred = groups.map(options => options[0]).join('').trimEnd();
  const variants = [];
  for (let i = 0; i < count; i++) {
    const { text, spans } = render(groups, i);
    if (text) variants.push({ text, preferred, spans });
  }
  return variants;
}

// Transfer only errors in the closest expansion to the preferred wording.
// A changed choice can cover a different number of words.
export function preferredParts(parts, variant) {
  const ranges = [];
  let offset = 0;
  for (const part of parts) {
    const end = offset + part.text.length;
    if (part.bold) {
      for (const span of variant.spans) {
        if (span.start >= end || span.end <= offset) continue;
        // Punctuation can move to a different word when an optional
        // ending is restored. Keep the error on the word that was typed.
        const overlap = variant.text.slice(Math.max(offset, span.start), Math.min(end, span.end));
        if (/^\p{P}+$/u.test(overlap) && /[\p{L}\p{N}]/u.test(part.text)) continue;
        const { preferredStart, preferredEnd } = span;
        ranges.push(span.same ? [
          preferredStart + Math.max(0, offset - span.start),
          preferredStart + Math.min(end, span.end) - span.start,
        ] : [preferredStart, preferredEnd]);
      }
    }
    offset = end;
  }
  offset = 0;
  return variant.preferred.match(/\S+|\s+/gu).map(text => {
    const end = offset + text.length;
    const bold = Boolean(text.trim()) && ranges.some(([a, b]) => a < end && b > offset);
    offset = end;
    return { text, bold };
  });
}
