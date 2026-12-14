import { test } from 'node:test';
import assert from 'node:assert/strict';
import { civilToEpoch, epochToCivil } from '../src/index.js';

test('civilToEpoch round-trips an ordinary local time', () => {
  const ms = civilToEpoch('2026-07-01', '12:00', 'America/New_York');
  assert.equal(new Date(ms).toISOString(), '2026-07-01T16:00:00.000Z');
  assert.deepEqual(epochToCivil(ms, 'America/New_York'), { date: '2026-07-01', time: '12:00', second: '00' });
});

test('civilToEpoch rejects a time skipped by the spring-forward change', () => {
  assert.throws(() => civilToEpoch('2026-03-08', '02:30', 'America/New_York'), /does not exist/);
});

test('civilToEpoch rejects a time repeated by the fall-back change', () => {
  assert.throws(() => civilToEpoch('2026-11-01', '01:30', 'America/New_York'), /occurs twice/);
});

test('civilToEpoch validates its input format', () => {
  assert.throws(() => civilToEpoch('1/2/2026', '9:00', 'UTC'), /YYYY-MM-DD/);
});

test('time zones without daylight saving work', () => {
  const ms = civilToEpoch('2026-12-14', '01:10', 'America/Argentina/Buenos_Aires');
  assert.equal(new Date(ms).toISOString(), '2026-12-14T04:10:00.000Z');
});
