// Local-date daily challenge selection & streak helper.
// Uses local calendar dates (YYYY-MM-DD) to avoid UTC midnight shift issues.

/**
 * Returns local calendar date formatted as "YYYY-MM-DD".
 */
export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Parses a "YYYY-MM-DD" string into a local midnight Date object, or null if invalid.
 */
export function parseLocalDateKey(dateKey) {
  if (typeof dateKey !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    return null;
  }
  const [y, m, d] = dateKey.split("-").map(Number);
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return null;
  }
  return parsed;
}

/**
 * Whole calendar days elapsed from prevDateKey to currentDateKey in local time.
 */
export function daysBetweenLocalDates(prevDateKey, currentDateKey) {
  const prev = parseLocalDateKey(prevDateKey);
  const curr = parseLocalDateKey(currentDateKey);
  if (!prev || !curr) return null;
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  return Math.round((curr.getTime() - prev.getTime()) / MS_PER_DAY);
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Selects today's daily challenge without repeating until the pool is exhausted.
 * If already selected for `dateKey`, returns the same challenge stably.
 */
export function selectDailyChallenge({
  dateKey,
  pool,
  usedChallengeIds = [],
  activeDate = null,
  activeChallengeId = null,
}) {
  if (!Array.isArray(pool) || pool.length === 0) {
    return { challenge: null, nextUsedIds: usedChallengeIds, cycleReset: false };
  }

  if (activeDate === dateKey && activeChallengeId) {
    const existing = pool.find((c) => c.id === activeChallengeId);
    if (existing) {
      return { challenge: existing, nextUsedIds: usedChallengeIds, cycleReset: false };
    }
  }

  let available = pool.filter((c) => !usedChallengeIds.includes(c.id));
  let nextUsedIds = [...usedChallengeIds];
  let cycleReset = false;

  if (available.length === 0) {
    // Pool exhausted: start a fresh cycle, avoiding immediate repeat of the most recent item if pool > 1
    const lastId = usedChallengeIds[usedChallengeIds.length - 1];
    available = pool.length > 1 && lastId ? pool.filter((c) => c.id !== lastId) : [...pool];
    nextUsedIds = [];
    cycleReset = true;
  }

  const index = hashString(dateKey) % available.length;
  const challenge = available[index];

  return {
    challenge,
    nextUsedIds,
    cycleReset,
  };
}
