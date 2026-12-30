import assert from 'node:assert/strict';
import test from 'node:test';
import { answersMatch } from '../src/answersMatch.js';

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
