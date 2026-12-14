/**
 * Human-readable Moon phase name from the Moon's elongation from the Sun
 * (0 = new, 90 = first quarter, 180 = full, 270 = last quarter), as returned by
 * `MoonPhase()` in astronomy-engine. The four principal phases are reserved for
 * a six-degree neighbourhood (roughly one day), not an exact instant.
 * @param {number} degrees
 * @returns {string}
 */
export function moonPhaseName(degrees) {
  if (!Number.isFinite(degrees)) return 'Unknown';
  const p = ((degrees % 360) + 360) % 360;
  if (p <= 6 || p >= 354) return 'New Moon';
  if (Math.abs(p - 90) <= 6) return 'First Quarter';
  if (Math.abs(p - 180) <= 6) return 'Full Moon';
  if (Math.abs(p - 270) <= 6) return 'Last Quarter';
  if (p < 90) return 'Waxing Crescent';
  if (p < 180) return 'Waxing Gibbous';
  if (p < 270) return 'Waning Gibbous';
  return 'Waning Crescent';
}
