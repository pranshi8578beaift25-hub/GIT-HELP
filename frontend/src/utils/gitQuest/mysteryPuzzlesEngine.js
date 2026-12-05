// Pure game logic for Git Mystery Puzzles (scoring, streaks, accuracy).

/**
 * Evaluates a player's multiple-choice diagnosis on a mystery scenario.
 * Calculates points with streak bonus, speed bonus, and small hint penalty.
 */
export function evaluateMysteryAnswer({
  selectedIndex,
  puzzle,
  priorStreak = 0,
  bestStreak = 0,
  hintsUsedCount = 0,
  timeLeft = 0,
  timeLimitSec = 150,
}) {
  if (!puzzle) {
    return {
      isCorrect: false,
      pointsEarned: 0,
      nextStreak: 0,
      nextBestStreak: bestStreak,
    };
  }

  const isCorrect = selectedIndex === puzzle.answer;
  if (!isCorrect) {
    return {
      isCorrect: false,
      pointsEarned: 0,
      nextStreak: 0,
      nextBestStreak: bestStreak,
    };
  }

  const base = Math.max(50, Number(puzzle.basePoints) || 120);
  const streakBonus = Math.min(3, Math.max(0, priorStreak)) * 30;
  const ratio =
    timeLimitSec > 0 ? Math.max(0, Math.min(1, timeLeft / timeLimitSec)) : 0;
  const speedBonus = Math.round(40 * ratio);
  const hintDeduction = Math.max(0, Number(hintsUsedCount) || 0) * 15;
  const pointsEarned = Math.max(60, base + streakBonus + speedBonus - hintDeduction);

  const nextStreak = priorStreak + 1;
  return {
    isCorrect: true,
    pointsEarned,
    streakBonus,
    speedBonus,
    nextStreak,
    nextBestStreak: Math.max(bestStreak, nextStreak),
  };
}

export function calculateMysteryAccuracy(correctCount, totalCases) {
  if (!totalCases || totalCases <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((correctCount / totalCases) * 100)));
}
