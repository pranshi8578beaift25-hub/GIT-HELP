// Pure game logic for Git Word Match (shuffling, match evaluation, combos, accuracy).

/**
 * Deterministic Fisher-Yates shuffle based on a string seed, ensuring meanings
 * do not trivially align 1:1 with commands while remaining predictable.
 */
export function shuffleItems(items, seed = "gitquest") {
  const list = [...items];
  if (list.length <= 1) return list;

  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = (h >>> 0) || 1;

  for (let i = list.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }

  // Guarantee at least one position differs from original order if length > 1
  const identical = list.every((item, idx) => item === items[idx]);
  if (identical && list.length > 1) {
    [list[0], list[1]] = [list[1], list[0]];
  }
  return list;
}

/**
 * Evaluates a round's player assignments: { [meaningPairId]: assignedCommandPairId }.
 * Returns matched/mismatched pair IDs, combo/speed points, and per-pair status.
 */
export function evaluateRoundMatches({
  pairs = [],
  assignments = {},
  priorCombo = 0,
  bestCombo = 0,
  timeLeft = 0,
  roundTimeSec = 75,
}) {
  const correctPairIds = [];
  const incorrectPairIds = [];
  const pairResults = {};

  for (const pair of pairs) {
    const chosenCommandId = assignments[pair.id];
    const isCorrect = Boolean(chosenCommandId && chosenCommandId === pair.id);
    pairResults[pair.id] = isCorrect;
    if (isCorrect) {
      correctPairIds.push(pair.id);
    } else {
      incorrectPairIds.push(pair.id);
    }
  }

  const allCorrect = pairs.length > 0 && incorrectPairIds.length === 0;
  const nextCombo = allCorrect ? priorCombo + 1 : 0;
  const nextBestCombo = Math.max(bestCombo, nextCombo);

  const basePoints = correctPairIds.length * 40;
  const comboBonus = allCorrect ? Math.min(3, priorCombo) * 35 + 40 : 0;
  const timeRatio =
    roundTimeSec > 0 ? Math.max(0, Math.min(1, timeLeft / roundTimeSec)) : 0;
  const speedBonus = allCorrect ? Math.round(60 * timeRatio) : 0;

  return {
    allCorrect,
    correctPairIds,
    incorrectPairIds,
    pairResults,
    nextCombo,
    nextBestCombo,
    basePoints,
    comboBonus,
    speedBonus,
    roundPoints: allCorrect ? basePoints + comboBonus + speedBonus : 0,
  };
}

/**
 * Computes accuracy percentage from total matched checks vs total checks submitted.
 */
export function calculateMatchAccuracy(correctChecks, totalChecks) {
  if (!totalChecks || totalChecks <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((correctChecks / totalChecks) * 100)));
}
