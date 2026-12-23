import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLocalizedNumber } from './numberInput.js';

test('parseLocalizedNumber supports decimal comma and dot', () => {
  assert.equal(parseLocalizedNumber('1,5'), 1.5);
  assert.equal(parseLocalizedNumber('1.5'), 1.5);
  assert.equal(parseLocalizedNumber('1.234,56'), 1234.56);
  assert.equal(parseLocalizedNumber(' 0,25 '), 0.25);
});

test('parseLocalizedNumber rejects empty and malformed input', () => {
  assert.ok(Number.isNaN(parseLocalizedNumber('')));
  assert.ok(Number.isNaN(parseLocalizedNumber('1,2abc')));
});
