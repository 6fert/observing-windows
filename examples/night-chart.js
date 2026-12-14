// Prints a text chart of one night: Sun/radiant/Moon altitude every 30 minutes.
import { observingNight, civilToEpoch } from '../src/index.js';

const shower = { raDeg: 30, decDeg: 10 }; // synthetic radiant (see examples/showers.json)
const location = { lat: 40.4168, lon: -3.7038, tz: 'Europe/Madrid' };
const night = observingNight({
  shower, location, stepMinutes: 30,
  epochMs: civilToEpoch('2026-10-13', '20:00', location.tz),
});

const t = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: location.tz, timeStyle: 'short', hourCycle: 'h23' }).format(new Date(ms));
console.log('time   sun    radiant moon   quality');
for (const s of night.samples) {
  console.log(`${t(s.epochMs)}  ${s.sunAltitude.toFixed(0).padStart(4)}  ${s.radiantAltitude.toFixed(0).padStart(5)}   ${s.moonAltitude.toFixed(0).padStart(4)}   ${s.quality}`);
}
console.log('Radiant rises at:', night.radiantRises.map(t).join(', ') || 'n/a');
