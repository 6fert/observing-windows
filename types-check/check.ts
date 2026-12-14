import { findMeteorWindows, observingNight, peakFromSolarLongitude, civilToEpoch } from '../src/index.js';
const peak: number = peakFromSolarLongitude(262.2, Date.now());
const r = findMeteorWindows({ shower: { raDeg: 112, decDeg: 33 }, peakMs: peak, location: { lat: 1, lon: 2 } });
const q: 'favorable' | 'moderate' | 'poor' | undefined = r.recommended?.best.quality;
const n = observingNight({ shower: { raDeg: 1, decDeg: 2 }, location: { lat: 1, lon: 2, tz: 'UTC' }, epochMs: civilToEpoch('2026-01-01', '00:00', 'UTC') });
n.radiantRises.map((x: number) => x);
// @ts-expect-error tz is required
observingNight({ shower: { raDeg: 1, decDeg: 2 }, location: { lat: 1, lon: 2 }, epochMs: 0 });
export { q };
