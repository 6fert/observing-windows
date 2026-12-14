import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moonPhaseName } from '../src/index.js';

test('principal phases are named only near their exact angle', () => {
  assert.equal(moonPhaseName(0), 'New Moon');
  assert.equal(moonPhaseName(359), 'New Moon');
  assert.equal(moonPhaseName(90), 'First Quarter');
  assert.equal(moonPhaseName(180), 'Full Moon');
  assert.equal(moonPhaseName(270), 'Last Quarter');
});

test('intermediate phases cover the whole circle', () => {
  assert.equal(moonPhaseName(45), 'Waxing Crescent');
  assert.equal(moonPhaseName(135), 'Waxing Gibbous');
  assert.equal(moonPhaseName(225), 'Waning Gibbous');
  assert.equal(moonPhaseName(315), 'Waning Crescent');
  assert.equal(moonPhaseName(-45), 'Waning Crescent');
  assert.equal(moonPhaseName(405), 'Waxing Crescent');
});

test('non-finite input is reported, not thrown', () => {
  assert.equal(moonPhaseName(NaN), 'Unknown');
});
