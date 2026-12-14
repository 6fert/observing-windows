import {
  Observer, Equator, Horizon, Illumination, MoonPhase, Spherical, VectorFromSphere,
  RotateVector, Rotation_EQJ_EQD, EquatorFromVector, SearchRiseSet, SearchSunLongitude,
} from 'astronomy-engine';
import { moonPhaseName } from './moon.js';
import { epochToCivil, civilToEpoch } from './time.js';

const MINUTE = 60000;
const HOUR = 3600000;
const DAY = 86400000;
const rad = (deg) => (deg * Math.PI) / 180;

function checkLocation(location) {
  if (!location || !Number.isFinite(location.lat) || !Number.isFinite(location.lon) ||
      Math.abs(location.lat) > 90 || Math.abs(location.lon) > 180) {
    throw new RangeError('location must have a numeric lat (-90..90) and lon (-180..180).');
  }
}

function checkShower(shower) {
  if (!shower || !Number.isFinite(shower.raDeg) || !Number.isFinite(shower.decDeg) ||
      shower.raDeg < 0 || shower.raDeg >= 360 || Math.abs(shower.decDeg) > 90) {
    throw new RangeError('shower must have raDeg (0..360) and decDeg (-90..90), J2000.');
  }
}

/**
 * Turn raw sky positions into a quality verdict and a relative score.
 * The score ranks moments against each other; it is NOT a predicted meteor rate.
 * Moonlight only counts while the Moon is above the horizon.
 * @param {{sunAltitude:number, radiantAltitude:number, moonAltitude:number, moonIllumination:number}} s
 */
export function assessConditions(s) {
  const favorable = s.sunAltitude <= -18 && s.radiantAltitude >= 15;
  const usable = favorable || (s.sunAltitude <= -14 && s.radiantAltitude >= 12);
  const quality = favorable ? 'favorable' : usable ? 'moderate' : 'poor';
  const moonImpact = s.moonAltitude <= 0
    ? 0
    : s.moonIllumination * Math.sin(rad(Math.min(90, s.moonAltitude)));
  const score = usable
    ? Math.sin(rad(s.radiantAltitude)) * (1 - 0.75 * moonImpact) * (favorable ? 1 : 0.65)
    : 0;
  return { ...s, usable, quality, moonImpact, score };
}

/**
 * Sample the sky at one instant: Sun, Moon and radiant positions for an observer.
 * The radiant's J2000 coordinates are precessed to the date; its daily drift
 * away from the maximum is not modelled.
 * @param {{raDeg:number, decDeg:number}} shower
 * @param {{lat:number, lon:number}} location
 * @param {number} epochMs
 */
export function sampleSky(shower, location, epochMs) {
  checkShower(shower);
  checkLocation(location);
  const date = new Date(epochMs);
  const observer = new Observer(location.lat, location.lon, 0);
  const horizontal = (body) => {
    const eq = Equator(body, date, observer, true, true);
    return Horizon(date, observer, eq.ra, eq.dec);
  };
  const j2000 = VectorFromSphere(new Spherical(shower.decDeg, shower.raDeg, 1), date);
  const ofDate = EquatorFromVector(RotateVector(Rotation_EQJ_EQD(date), j2000));
  const radiant = Horizon(date, observer, ofDate.ra, ofDate.dec);
  const moon = horizontal('Moon');
  return assessConditions({
    epochMs,
    sunAltitude: horizontal('Sun').altitude,
    radiantAltitude: radiant.altitude,
    radiantAzimuth: radiant.azimuth,
    moonAltitude: moon.altitude,
    moonAzimuth: moon.azimuth,
    moonIllumination: Illumination('Moon', date).phase_fraction,
    moonPhase: moonPhaseName(MoonPhase(date)),
  });
}

/**
 * Find the instant of the Sun's apparent ecliptic longitude, e.g. to locate a
 * shower's maximum from its published solar longitude.
 * @param {number} solarLongitudeDeg
 * @param {number|Date} searchFromMs search starts here and looks up to 366 days ahead
 * @returns {number} epoch milliseconds
 */
export function peakFromSolarLongitude(solarLongitudeDeg, searchFromMs) {
  const hit = SearchSunLongitude(solarLongitudeDeg, new Date(searchFromMs), 366);
  if (!hit) throw new Error('Solar longitude not found.');
  return hit.date.getTime();
}

/**
 * Find practical observing windows for a meteor shower around its maximum.
 *
 * A moment is "usable" when the Sun is below -18 deg and the radiant above 15 deg
 * (favorable), or Sun below -14 deg and radiant above 12 deg (moderate).
 * Samples are grouped into contiguous windows; `recommended` is the best
 * stretch whose score stays within 75% of the best moment.
 *
 * @param {object} options
 * @param {{raDeg:number, decDeg:number}} options.shower radiant, J2000 degrees
 * @param {number} options.peakMs instant of the maximum, epoch ms
 * @param {{lat:number, lon:number}} options.location
 * @param {number} [options.startMs] default: peak - 36 h
 * @param {number} [options.endMs] default: peak + 36 h
 * @param {number} [options.stepMinutes=10]
 * @param {number} [options.after] ignore samples before this instant (e.g. Date.now())
 */
export function findMeteorWindows(options) {
  const { shower, peakMs, location } = options;
  checkShower(shower);
  checkLocation(location);
  if (!Number.isFinite(peakMs)) throw new RangeError('peakMs must be a finite epoch in milliseconds.');
  const step = (options.stepMinutes ?? 10) * MINUTE;
  if (!(step >= MINUTE)) throw new RangeError('stepMinutes must be at least 1.');
  const startMs = options.startMs ?? peakMs - 36 * HOUR;
  const endMs = options.endMs ?? peakMs + 36 * HOUR;
  const after = options.after ?? -Infinity;

  const samples = [];
  for (let ms = Math.ceil(startMs / step) * step; ms <= endMs; ms += step) {
    const s = sampleSky(shower, location, ms);
    // Moments close to the maximum are slightly preferred.
    s.score *= 0.65 + 0.35 * Math.exp(-Math.abs(ms - peakMs) / (36 * HOUR));
    samples.push(s);
  }

  const windows = [];
  for (const s of samples.filter((x) => x.usable)) {
    let w = windows[windows.length - 1];
    if (!w || s.epochMs - w.endMs > step * 1.1) {
      w = { startMs: s.epochMs, endMs: s.epochMs, samples: [] };
      windows.push(w);
    }
    w.endMs = s.epochMs;
    w.samples.push(s);
  }

  const candidates = samples.filter((s) => s.usable && s.epochMs >= after);
  const favorable = candidates.filter((s) => s.quality === 'favorable');
  const best = (favorable.length ? favorable : candidates)
    .reduce((a, b) => (!a || b.score > a.score ? b : a), null);

  let recommended = null;
  if (best) {
    const w = windows.find((x) => best.epochMs >= x.startMs && best.epochMs <= x.endMs);
    const i = w.samples.indexOf(best);
    const good = (s) => s.quality === best.quality && s.score >= best.score * 0.75 &&
      s.epochMs >= after && (best.moonAltitude > 0 || s.moonAltitude <= 0);
    let left = i, right = i;
    while (left > 0 && good(w.samples[left - 1])) left--;
    while (right < w.samples.length - 1 && good(w.samples[right + 1])) right++;
    recommended = { startMs: w.samples[left].epochMs, endMs: w.samples[right].epochMs, best };
  }
  return { samples, windows, recommended };
}

/**
 * Describe the night around an instant: from sunset to the next sunrise at the
 * location, sampled at a fixed step, plus the instants the radiant rises.
 * "Night" is the civil night containing `epochMs` (before noon belongs to the
 * previous evening's night).
 * @param {object} options
 * @param {{raDeg:number, decDeg:number}} options.shower
 * @param {{lat:number, lon:number, tz:string}} options.location tz is an IANA zone
 * @param {number} options.epochMs
 * @param {number} [options.stepMinutes=10]
 */
export function observingNight(options) {
  const { shower, location, epochMs } = options;
  checkShower(shower);
  checkLocation(location);
  if (!location.tz) throw new RangeError('location.tz (IANA time zone) is required.');
  const step = (options.stepMinutes ?? 10) * MINUTE;
  const { date, time } = epochToCivil(epochMs, location.tz);
  const shift = (days) => new Date(Date.parse(`${date}T12:00Z`) + days * DAY).toISOString().slice(0, 10);
  const before = civilToEpoch(shift(time < '12:00' ? -1 : 0), '12:00', location.tz);
  const after = civilToEpoch(shift(time < '12:00' ? 0 : 1), '12:00', location.tz);
  const observer = new Observer(location.lat, location.lon, 0);
  const sunset = SearchRiseSet('Sun', observer, -1, new Date(before), 1)?.date.getTime();
  const sunrise = SearchRiseSet('Sun', observer, 1, new Date(sunset ?? before), 1)?.date.getTime();
  const startMs = sunset >= before && sunset < after ? sunset : before;
  const endMs = sunrise > startMs && sunrise <= after ? sunrise : after;

  const times = [startMs];
  for (let ms = Math.ceil((startMs + 1) / step) * step; ms < endMs; ms += step) times.push(ms);
  times.push(endMs);
  const samples = times.map((ms) => sampleSky(shower, location, ms));

  const radiantRises = [];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    if (a.radiantAltitude < 0 && b.radiantAltitude >= 0) {
      radiantRises.push(a.epochMs + (b.epochMs - a.epochMs) * (-a.radiantAltitude) /
        (b.radiantAltitude - a.radiantAltitude));
    }
  }
  return { startMs, endMs, samples, radiantRises };
}
