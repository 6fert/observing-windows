// Run: npm run example (uses synthetic shower data)
import { readFileSync } from 'node:fs';
import { findMeteorWindows, peakFromSolarLongitude, civilToEpoch } from '../src/index.js';

const { showers } = JSON.parse(readFileSync(new URL('./showers.json', import.meta.url)));
const shower = showers.find((s) => s.id === 'synthetic-equatorial');

// Find the maximum from its solar longitude, searching from 1 October 2026.
const peakMs = peakFromSolarLongitude(shower.solarLongitude, Date.parse('2026-10-01T00:00Z'));

const cities = [
  { name: 'Mar del Plata', lat: -38.0055, lon: -57.5426, tz: 'America/Argentina/Buenos_Aires' },
  { name: 'London', lat: 51.5074, lon: -0.1278, tz: 'Europe/London' },
];

const clock = (ms, tz) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: tz, dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23' })
    .format(new Date(ms));

for (const city of cities) {
  const { recommended } = findMeteorWindows({ shower, peakMs, location: city });
  if (!recommended) {
    console.log(`${city.name}: no usable window near the maximum.`);
    continue;
  }
  const b = recommended.best;
  console.log(
    `${city.name}: ${clock(recommended.startMs, city.tz)} -> ${clock(recommended.endMs, city.tz)}` +
    ` | radiant ${b.radiantAltitude.toFixed(0)} deg high | ${b.moonPhase},` +
    ` Moon ${b.moonAltitude > 0 ? 'up' : 'down'} | quality: ${b.quality}`,
  );
}

// Civil time helper: a local wall-clock time to an instant, DST-safe.
console.log('\n22:30 on 13 Oct 2026 in London =', new Date(civilToEpoch('2026-10-13', '22:30', 'Europe/London')).toISOString());
