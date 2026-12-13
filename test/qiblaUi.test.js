import test from 'node:test';
import assert from 'node:assert/strict';
import { signedTurn, qiblaInstruction } from '../src/qiblaUi.js';

test('qibla burilishi shimol chegarasini to‘g‘ri kesib o‘tadi', () => {
  assert.equal(signedTurn(5, 355), 10);
  assert.equal(signedTurn(355, 5), -10);
  assert.equal(qiblaInstruction(5, 355, 3), '10° o‘ngga buriling');
  assert.equal(qiblaInstruction(355, 5, 3), '10° chapga buriling');
  assert.equal(qiblaInstruction(5, 3, 3), 'Qiblaga qarab turibsiz');
  assert.match(qiblaInstruction(5, 3, 1), /kompasni sozlang/);
});
