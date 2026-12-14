import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SunPosition } from 'astronomy-engine';
import {
  assessConditions, findMeteorWindows, observingNight, peakFromSolarLongitude, sampleSky, civilToEpoch,
} from '../src/index.js';

const { showers } = JSON.parse(readFileSync(new URL('../examples/showers.json', import.meta.url)));
const shower = (id) => showers.find((s) => s.id === id);
const mdp = { lat: -38.0055, lon: -57.5426, tz: 'America/Argentina/Buenos_Aires' };
const london = { lat: 51.5074, lon: -0.1278, tz: 'Europe/London' };
const equatorialPeak = () => peakFromSolarLongitude(shower('synthetic-equatorial').solarLongitude, Date.parse('2026-10-01T00:00Z'));

test('bright Moon below the horizon does not penalise the score', () => {
  const base = { sunAltitude: -25, radiantAltitude: 50, moonIllumination: 1 };
  const below = assessConditions({ ...base, moonAltitude: -10 });
  const above = assessConditions({ ...base, moonAltitude: 65 });
  assert.equal(below.moonImpact, 0);
  assert.ok(below.score > above.score * 2);
});

test('twilight and low radiants are not usable', () => {
  const base = { moonAltitude: -10, moonIllumination: 0 };
  assert.equal(assessConditions({ ...base, sunAltitude: -12, radiantAltitude: 60 }).usable, false);
  assert.equal(assessConditions({ ...base, sunAltitude: -25, radiantAltitude: 5 }).usable, false);
  assert.equal(assessConditions({ ...base, sunAltitude: -25, radiantAltitude: 60 }).quality, 'favorable');
  assert.equal(assessConditions({ ...base, sunAltitude: -15, radiantAltitude: 13 }).quality, 'moderate');
});

test('peakFromSolarLongitude returns the instant the Sun reaches that ecliptic longitude', () => {
  const ms = peakFromSolarLongitude(shower('synthetic-north').solarLongitude, Date.parse('2026-07-01T00:00Z'));
  const lon = SunPosition(new Date(ms)).elon;
  assert.ok(Math.abs(lon - 120) < 0.01, 'solar longitude ' + lon);
  assert.equal(new Date(ms).getUTCFullYear(), 2026);
});

test('Synthetic windows use real dark sky, radiant and Moon positions in both hemispheres', () => {
  const peakMs = equatorialPeak();
  for (const city of [mdp, london]) {
    const r = findMeteorWindows({ shower: shower('synthetic-equatorial'), peakMs, location: city });
    assert.ok(r.recommended, `expected a window for ${city.tz}`);
    const { best } = r.recommended;
    assert.ok(best.sunAltitude <= -18 && best.radiantAltitude >= 15);
    assert.ok(r.recommended.startMs >= peakMs - 36 * 3600000 && r.recommended.endMs <= peakMs + 36 * 3600000);
    assert.ok(best.moonIllumination >= 0 && best.moonIllumination <= 1);
    if (best.moonAltitude <= 0) {
      for (const s of r.samples.filter((x) => x.epochMs >= r.recommended.startMs && x.epochMs <= r.recommended.endMs)) {
        assert.ok(s.moonAltitude <= 0);
      }
    }
  }
});

test('`after` excludes samples that already passed', () => {
  const peakMs = equatorialPeak();
  const all = findMeteorWindows({ shower: shower('synthetic-equatorial'), peakMs, location: london });
  const later = findMeteorWindows({ shower: shower('synthetic-equatorial'), peakMs, location: london, after: all.recommended.endMs + 3600000 });
  assert.ok(!later.recommended || later.recommended.startMs > all.recommended.endMs);
  const none = findMeteorWindows({ shower: shower('synthetic-equatorial'), peakMs, location: london, after: peakMs + 365 * 86400000 });
  assert.equal(none.recommended, null);
});

test('a radiant that never rises yields no recommendation', () => {
  // A radiant at Dec +80 never rises for an observer at 89 deg south.
  const southPole = { lat: -89, lon: 0 };
  const polar = { raDeg: 0, decDeg: 80 };
  const r = findMeteorWindows({ shower: polar, peakMs: Date.parse('2026-06-01T00:00Z'), location: southPole });
  assert.equal(r.recommended, null);
  assert.deepEqual(r.windows, []);
});

test('observingNight spans sunset to sunrise and reports radiant rise', () => {
  const location = { lat: 40.4168, lon: -3.7038, tz: 'Europe/Madrid' };
  const epochMs = civilToEpoch('2026-10-13', '20:00', location.tz);
  const night = observingNight({ shower: shower('synthetic-equatorial'), location, epochMs, stepMinutes: 15 });
  const hours = (night.endMs - night.startMs) / 3600000;
  assert.ok(hours > 10 && hours < 14, `night length ${hours}`);
  assert.equal(night.samples[0].epochMs, night.startMs);
  assert.equal(night.samples.at(-1).epochMs, night.endMs);
  assert.equal(night.radiantRises.length, 1);
  const rise = night.radiantRises[0];
  assert.ok(rise > night.startMs && rise < night.endMs);
});

test('sampleSky is deterministic for the same inputs', () => {
  const ms = Date.parse('2026-07-22T03:00:00Z');
  assert.deepEqual(sampleSky(shower('synthetic-north'), london, ms), sampleSky(shower('synthetic-north'), london, ms));
});

test('invalid inputs throw clear errors', () => {
  assert.throws(() => sampleSky({ raDeg: 400, decDeg: 0 }, london, 0), /raDeg/);
  assert.throws(() => sampleSky(shower('synthetic-north'), { lat: 95, lon: 0 }, 0), /lat/);
  assert.throws(() => findMeteorWindows({ shower: shower('synthetic-north'), location: london, peakMs: NaN }), /peakMs/);
  assert.throws(() => observingNight({ shower: shower('synthetic-north'), location: { lat: 1, lon: 1 }, epochMs: 0 }), /tz/);
});

test('bundled example catalogue is well formed and marked synthetic', () => {
  assert.equal(showers.length, 3);
  for (const s of showers) {
    assert.match(s.id, /^synthetic-/);
    assert.ok(s.raDeg >= 0 && s.raDeg < 360 && Math.abs(s.decDeg) <= 90 && s.solarLongitude >= 0 && s.solarLongitude < 360, s.id);
  }
});
