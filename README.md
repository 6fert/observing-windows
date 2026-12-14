# observing-windows

Find **when to actually go outside** for a meteor shower: a practical observing window for any place on Earth, based on how dark the sky is, how high the radiant is, and how much the Moon gets in the way.

```js
import { findMeteorWindows, peakFromSolarLongitude } from 'observing-windows';

// Your shower: radiant in J2000 degrees plus the solar longitude of its maximum.
// (These numbers are synthetic; use values from a source you trust.)
const shower = { raDeg: 30, decDeg: 10 };
const peakMs = peakFromSolarLongitude(200, Date.parse('2026-10-01T00:00Z'));

const { recommended } = findMeteorWindows({
  shower,
  peakMs,
  location: { lat: 51.5074, lon: -0.1278 },             // London
});

recommended.startMs;  // 2026-10-12 21:40 UTC
recommended.endMs;    // 2026-10-13 03:40 UTC
recommended.best;     // { radiantAltitude: 49, moonPhase: 'Waxing Crescent', quality: 'favorable', ... }
```

Under the hood it uses [`astronomy-engine`](https://github.com/cosinekitty/astronomy) for all positions. There is no network access, no API key and no browser dependency; it runs in Node.js ≥ 20 and in bundlers.

## Why

Published meteor shower calendars give a date. They do not tell you that from *your* latitude the radiant only rises at 01:00, or that a bright Moon will wash out the peak. This library answers that for a given place and time by sampling the real positions of the Sun, the Moon and the radiant.

## Install

```sh
npm install observing-windows
```

ESM only. TypeScript types are included.

## API

All times are UTC epoch **milliseconds**. All angles are degrees. Altitudes are above the horizon; azimuths are measured clockwise from north.

### `findMeteorWindows(options)`

| Option | Description |
|---|---|
| `shower` | `{ raDeg, decDeg }` — radiant in J2000 equatorial coordinates |
| `peakMs` | instant of the shower maximum |
| `location` | `{ lat, lon }` in degrees (east and north positive) |
| `startMs`, `endMs` | search range; default `peakMs ± 36 h` |
| `stepMinutes` | sampling step, default `10` |
| `after` | ignore earlier samples, e.g. `Date.now()` to get only what is still ahead |

Returns `{ samples, windows, recommended }`:

- `samples` — a `SkySample` for every step.
- `windows` — every contiguous usable stretch.
- `recommended` — `{ startMs, endMs, best }`, the best stretch (a run of moments scoring at least 75 % of the best one, keeping the Moon below the horizon when the best moment has it there), or `null` if this location has no usable moment (for example the radiant never gets high enough).

### `observingNight({ shower, location, epochMs, stepMinutes })`

Samples one night from sunset to sunrise (`location.tz`, an IANA zone, is required) and returns `{ startMs, endMs, samples, radiantRises }`. Good for drawing a timeline. See [`examples/night-chart.js`](examples/night-chart.js).

### `sampleSky(shower, location, epochMs)`

One `SkySample`: `sunAltitude`, `radiantAltitude`, `radiantAzimuth`, `moonAltitude`, `moonAzimuth`, `moonIllumination` (0–1), `moonPhase`, plus `usable`, `quality`, `moonImpact`, `score`.

### Other helpers

- `peakFromSolarLongitude(longitudeDeg, searchFromMs)` — instant the Sun reaches a given ecliptic longitude, for turning a published "solar longitude of maximum" into a time.
- `assessConditions(sample)` — apply the rules below to your own numbers.
- `moonPhaseName(elongationDeg)` — "Waxing Gibbous", "Full Moon"…
- `civilToEpoch('2026-12-13', '22:30', 'Europe/London')` / `epochToCivil(ms, tz)` — wall-clock time to instant and back. It **throws** for times skipped or repeated by daylight-saving changes instead of silently guessing.

## How conditions are judged

| Quality | Sun | Radiant |
|---|---|---|
| `favorable` | ≤ −18° (astronomical night) | ≥ 15° |
| `moderate` | ≤ −14° | ≥ 12° |
| `poor` | anything else | |

The `score` ranks moments *against each other* (radiant height, Moon interference, closeness to the maximum). Moonlight counts only while the Moon is above the horizon, weighted by its illuminated fraction and height.

## Limitations

- The score is a **relative ranking, not a prediction of meteors per hour**.
- The radiant is treated as fixed (precessed from J2000 to the date); its daily drift away from the maximum is not modelled.
- No weather, light pollution, horizon obstructions, atmospheric extinction or angular distance between the Moon and the radiant.
- Shower maxima vary between predictions; treat the window as guidance.
- The package ships **no real shower catalogue**: you supply the radiant and the time of maximum. `examples/showers.json` contains three *synthetic* showers for demos and tests only; see [DATA.md](DATA.md).

## Examples and tests

```sh
npm ci
npm run example            # window for a synthetic shower in two cities
node examples/night-chart.js
npm run check              # unit tests + TypeScript type check
```

## Origin

This project comes from [Universo Inédito](https://universoinedito.com), a platform for astronomy outreach and sky observation. Its observing-window calculations were originally written for the Universo Inédito app; this repository contains only the standalone, general-purpose part, rewritten in English and independent of the app. No application code, user data, credentials or commercial features are included.

## Licence

[MIT](LICENSE) © Agustín Seifert (Universo Inédito). Positions are computed by [astronomy-engine](https://github.com/cosinekitty/astronomy) (MIT, Don Cross). Provenance of the example data is in [DATA.md](DATA.md).
