import { test } from 'node:test';
import assert from 'node:assert/strict';

test('smoke: the test runner executes and asserts', () => {
  assert.equal(1 + 1, 2);
});
