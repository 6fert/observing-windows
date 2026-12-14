const formatters = new Map();

function formatter(timeZone) {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hourCycle: 'h23',
    });
    if (formatters.size >= 32) formatters.delete(formatters.keys().next().value);
    formatters.set(timeZone, f);
  }
  return f;
}

/**
 * Break an instant into civil date/time parts in an IANA time zone.
 * @param {number} epochMs
 * @param {string} timeZone
 * @returns {{date: string, time: string, second: string}}
 */
export function epochToCivil(epochMs, timeZone) {
  const out = {};
  for (const p of formatter(timeZone).formatToParts(new Date(epochMs))) out[p.type] = p.value;
  return { date: `${out.year}-${out.month}-${out.day}`, time: `${out.hour}:${out.minute}`, second: out.second };
}

/**
 * Convert a civil date ("YYYY-MM-DD") and time ("HH:MM") in an IANA time zone
 * to a UTC epoch in milliseconds. Throws when the local time does not exist
 * (spring-forward gap) or occurs twice (fall-back overlap) instead of guessing.
 * @param {string} date
 * @param {string} time
 * @param {string} timeZone
 * @returns {number}
 */
export function civilToEpoch(date, time, timeZone) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    throw new Error('Expected date as YYYY-MM-DD and time as HH:MM.');
  }
  const nominal = Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(nominal)) throw new Error(`Invalid date or time: ${date} ${time}`);
  const candidates = new Set();
  // Sample both sides of any offset transition, then keep only the instants
  // that round-trip to the requested civil time.
  for (const deltaHours of [-36, -12, 0, 12, 36]) {
    const probe = nominal + deltaHours * 3600000;
    const p = epochToCivil(probe, timeZone);
    const offset = Date.parse(`${p.date}T${p.time}:${p.second}Z`) - probe;
    const candidate = nominal - offset;
    const back = epochToCivil(candidate, timeZone);
    if (back.date === date && back.time === time) candidates.add(candidate);
  }
  if (candidates.size === 0) throw new Error(`${date} ${time} does not exist in ${timeZone} (clock change).`);
  if (candidates.size > 1) throw new Error(`${date} ${time} occurs twice in ${timeZone} (clock change).`);
  return [...candidates][0];
}
