/** Observer location. `tz` (IANA zone, e.g. "Europe/London") is only needed by `observingNight`. */
export interface Location {
  /** Latitude in degrees, -90..90 (north positive). */
  lat: number;
  /** Longitude in degrees, -180..180 (east positive). */
  lon: number;
  tz?: string;
}

/** Meteor shower radiant, equatorial coordinates (J2000) in degrees. */
export interface Shower {
  raDeg: number;
  decDeg: number;
}

export type Quality = 'favorable' | 'moderate' | 'poor';

/** Sky state at one instant. Altitudes and azimuths are in degrees. */
export interface SkySample {
  epochMs: number;
  sunAltitude: number;
  radiantAltitude: number;
  radiantAzimuth: number;
  moonAltitude: number;
  moonAzimuth: number;
  /** Illuminated fraction of the Moon, 0..1. */
  moonIllumination: number;
  moonPhase: string;
  /** True when the Sun is low enough and the radiant high enough to observe. */
  usable: boolean;
  quality: Quality;
  /** 0 (no interference) .. 1 (full, high Moon). */
  moonImpact: number;
  /** Relative ranking score, 0..1. Not a predicted meteor rate. */
  score: number;
}

export interface ObservingWindow {
  startMs: number;
  endMs: number;
  samples: SkySample[];
}

export interface Recommendation {
  startMs: number;
  endMs: number;
  /** The single best sample inside the recommended stretch. */
  best: SkySample;
}

export interface MeteorWindowsOptions {
  shower: Shower;
  /** Instant of the shower maximum, epoch milliseconds. */
  peakMs: number;
  location: Location;
  /** Default: peakMs - 36 h. */
  startMs?: number;
  /** Default: peakMs + 36 h. */
  endMs?: number;
  /** Sampling step, default 10. */
  stepMinutes?: number;
  /** Ignore samples before this instant (e.g. `Date.now()`). */
  after?: number;
}

export interface MeteorWindows {
  samples: SkySample[];
  /** All contiguous usable stretches. */
  windows: ObservingWindow[];
  /** Best stretch, or null when no usable moment exists for this location. */
  recommended: Recommendation | null;
}

export interface ObservingNightOptions {
  shower: Shower;
  location: Location & { tz: string };
  epochMs: number;
  stepMinutes?: number;
}

export interface ObservingNight {
  startMs: number;
  endMs: number;
  samples: SkySample[];
  /** Instants (epoch ms) at which the radiant crosses the horizon upward. */
  radiantRises: number[];
}

export function findMeteorWindows(options: MeteorWindowsOptions): MeteorWindows;
export function observingNight(options: ObservingNightOptions): ObservingNight;
export function sampleSky(shower: Shower, location: Location, epochMs: number): SkySample;
export function assessConditions(sample: {
  sunAltitude: number;
  radiantAltitude: number;
  moonAltitude: number;
  moonIllumination: number;
}): { usable: boolean; quality: Quality; moonImpact: number; score: number };
export function peakFromSolarLongitude(solarLongitudeDeg: number, searchFromMs: number): number;
export function moonPhaseName(elongationDeg: number): string;
export function civilToEpoch(date: string, time: string, timeZone: string): number;
export function epochToCivil(epochMs: number, timeZone: string): { date: string; time: string; second: string };
