import assert from 'node:assert/strict';
import test from 'node:test';
import { alternativesFor, analyzeAlternatives, answersMatch, feedbackParts, gradeAnswer } from '../src/answersMatch.js';

const legacy = { front: 'Beautiful', back: 'Güzel' };
const card = { ...legacy, frontAlternatives: ['Pretty', 'Lovely'], backAlternatives: ['Hoş'] };

const expressionCard = {
  front: 'Bu kitabı seviyorum.', back: 'I adore this book.',
  backAlternatives: ['=I [really] (love|like) this book.', 'I enjoy this book.'],
};

test('preview and grading agree, including after a JSON round trip', () => {
  const saved = JSON.parse(JSON.stringify(expressionCard));
  const { variants, errors } = analyzeAlternatives(saved, 'back');
  assert.deepEqual(errors, []);
  assert.deepEqual(variants.map(v => v.text), [
    'I really love this book.', 'I love this book.',
    'I really like this book.', 'I like this book.', 'I enjoy this book.',
  ]);
  for (const { text } of variants) {
    assert.ok(gradeAnswer(text, saved, 'front_to_back').correct);
    assert.ok(!gradeAnswer(text, saved, 'back_to_front').correct);
  }
  assert.ok(gradeAnswer(' i LIKE this book ', saved, 'front_to_back').correct);
  assert.ok(!gradeAnswer(saved.backAlternatives[0], saved, 'front_to_back').correct);
});

test('preferred feedback highlights the error while respecting valid omissions and choices', () => {
  for (const [input, word] of [
    ['I lik this book.', 'love'],
    ['I like ths book.', 'this'],
    ['I really like this bok.', 'book.'],
  ]) {
    const result = gradeAnswer(input, expressionCard, 'front_to_back');
    assert.equal(result.correct, false);
    assert.equal(result.expected, 'I really love this book.');
    assert.equal(result.parts.map(p => p.text).join(''), result.expected);
    assert.deepEqual(result.parts.filter(p => p.bold).map(p => p.text), [word]);
  }
  assert.equal(gradeAnswer('xyz', expressionCard, 'front_to_back').expected, expressionCard.back);
});

test('optional choices, word fragments, multiword choices and punctuation', () => {
  const sample = { ...legacy, frontAlternatives: [
    '=colo[u]r', '=[(Please|Kindly)] (go|come back) [now]!', '=I [(really|truly)] care.',
  ] };
  for (const input of ['color', 'colour', 'go!', 'Kindly come back now!', 'Please go!',
    'I care', 'I really care.', 'I truly care']) {
    assert.ok(gradeAnswer(input, sample, 'back_to_front').correct, input);
  }
  assert.ok(!gradeAnswer('I  care', sample, 'back_to_front').correct);
  const result = gradeAnswer('come backk!', sample, 'back_to_front');
  assert.equal(result.expected, 'Please go now!');
  assert.deepEqual(result.parts.filter(p => p.bold).map(p => p.text), ['go']);
});

test('ordinary text stays literal and special characters can be escaped', () => {
  const sample = { front: '=a[b]', frontAlternatives: ['a(b|c)', 'a[b]', '\\=x', '=\\[a\\] \\(b\\|c\\) \\\\'] };
  for (const input of ['=a[b]', 'a(b|c)', 'a[b]', '=x', '[a] (b|c) \\']) {
    assert.ok(gradeAnswer(input, sample, 'back_to_front').correct, input);
  }
  assert.ok(!gradeAnswer('ab', sample, 'back_to_front').correct);
});

test('empty expansions and normalized duplicates never become additional answers', () => {
  const sample = { back: 'Cat', backAlternatives: ['=[cat]', '=([invalid]|cat)', '=(cat|Dog|dog.)', 'DOG'] };
  const { variants, errors } = analyzeAlternatives(sample, 'back');
  assert.equal(errors.length, 1);
  assert.deepEqual(variants.map(v => v.text), ['Dog']);
  assert.ok(!gradeAnswer(' ', sample, 'front_to_back').correct);
});

test('invalid and oversized expressions report errors without losing valid lines', () => {
  for (const line of ['=', '=a[', '=a]', '=()', '=(a|)', '=[[]]', '=(a|(b|c))', '=a\\', '=' + '[x]'.repeat(9)]) {
    const result = analyzeAlternatives({ back: 'A', backAlternatives: [line, 'B'] }, 'back');
    assert.equal(result.errors.length, 1, line);
    assert.deepEqual(result.variants.map(v => v.text), ['B']);
  }
  const many = { back: 'A', backAlternatives: ['=I [really] (like|love|enjoy) (reading|writing) [books].'] };
  assert.equal(analyzeAlternatives(many, 'back').variants.length, 24);
});

test('old cards with only front and back still grade in either direction', () => {
  assert.deepEqual(alternativesFor(legacy, 'front'), []);
  assert.ok(gradeAnswer(' güzel. ', legacy, 'front_to_back').correct);
  assert.ok(gradeAnswer('Beautiful', legacy, 'back_to_front').correct);
  assert.deepEqual(gradeAnswer('Pretty', legacy, 'back_to_front'),
    { correct: false, expected: 'Beautiful' });
});

test('all answers on the requested side use the existing matching rules', () => {
  for (const answer of ['Beautiful', ' PRETTY. ', 'Lovely']) {
    assert.ok(gradeAnswer(answer, card, 'back_to_front').correct);
    assert.ok(!gradeAnswer(answer, card, 'front_to_back').correct);
  }
  assert.ok(gradeAnswer('hoş', card, 'front_to_back').correct);
  assert.ok(!gradeAnswer('hos', card, 'front_to_back').correct);
  assert.ok(!gradeAnswer('Hoş', card, 'back_to_front').correct);
});

test('blank and duplicate alternatives are dropped without splitting punctuation', () => {
  const values = [' beautiful. ', '', '  Pretty ', 'pretty.', 'Yes, really!', null];
  assert.deepEqual(alternativesFor({ ...legacy, frontAlternatives: values }, 'front'),
    ['Pretty', 'Yes, really!']);
});

test('a close miss returns only the selected answer for feedback', () => {
  assert.deepEqual(gradeAnswer('Prety', card, 'back_to_front'),
    { correct: false, expected: 'Pretty' });
  const short = { front: 'word', back: 'other', backAlternatives: ['cat'] };
  assert.equal(gradeAnswer('cta', short, 'front_to_back').expected, 'cat');
  assert.equal(gradeAnswer('cabinet', short, 'front_to_back').expected, 'other');
  assert.equal(gradeAnswer('', short, 'front_to_back').expected, 'other');
});

test('similarity ties prefer the main answer and then entry order', () => {
  const words = { back: 'bat', backAlternatives: ['cat', 'sat'] };
  assert.equal(gradeAnswer('hat', words, 'front_to_back').expected, 'bat');
  assert.equal(gradeAnswer('hat', { ...words, back: 'dog' }, 'front_to_back').expected, 'cat');
});

test('feedback preserves the exact answer and bolds only affected words', () => {
  for (const [input, expected, marked] of [
    ['ik heb een boek', 'Ik heb één boek.', ['één']],
    ['Ik lees boek', 'Ik lees een boek.', ['een']],
    ['Ik lees nu een boek', 'Ik lees een boek.', ['lees', 'een']],
    ['Ja natuurlijk', 'Ja, natuurlijk.', ['Ja,']],
    ['Ik kom Ik blijf', 'Ik kom. Ik blijf.', ['kom.']],
    ['ik  kom', 'Ik kom.', ['Ik', 'kom.']],
    ['ik ben thusi', '  Ik ben thuis. ', ['thuis.']],
    ['De kat zit op een dak', 'De hond zit op het dak.', ['hond', 'het']],
    ['IK KOM', 'Ik kom.', []],
    ['', 'Ik kom.', ['Ik', 'kom.']],
  ]) {
    const parts = feedbackParts(input, expected);
    assert.equal(parts.map(part => part.text).join(''), expected);
    assert.deepEqual(parts.filter(part => part.bold).map(part => part.text), marked, input);
  }
});

test('only the final sentence can omit its period on either side', () => {
  assert.ok(answersMatch('  ÉÉN. Twee  ', 'Één. Twee.'));
  assert.ok(answersMatch('Één. Twee.', 'Één. Twee'));
  assert.ok(!answersMatch('Één Twee.', 'Één. Twee.'));
  assert.ok(!answersMatch('Één Twee', 'Één. Twee.'));
});

test('accents, other punctuation and repeated periods stay significant', () => {
  for (const [input, expected] of [
    ['een', 'één.'], ['Ja natuurlijk', 'Ja, natuurlijk.'],
    ['Hoe gaat het.', 'Hoe gaat het?'], ['Goed', 'Goed!'],
    ['auto’s', 'autos'], ['35', '3.5'], ['Wacht..', 'Wacht.'],
    ['Wacht...', 'Wacht..'], ['Wacht...', 'Wacht'], ['', '.'],
  ]) {
    assert.equal(answersMatch(input, expected), false, input);
  }
  assert.ok(answersMatch('Wacht...', 'Wacht...'));
});
