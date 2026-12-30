import assert from 'node:assert/strict';
import test from 'node:test';
import { answersMatch, feedbackParts } from '../src/answersMatch.js';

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
