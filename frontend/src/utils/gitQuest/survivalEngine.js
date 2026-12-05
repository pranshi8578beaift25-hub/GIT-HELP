// Pure game logic for Git Survival Challenge (repo health, lives, wave evaluation, scoring, accuracy).

export const DEFAULT_MAX_LIVES = 3;

/**
 * Computes repository stability/health percentage (0..100) from remaining lives.
 */
export function computeRepoHealth(livesRemaining, maxLives = DEFAULT_MAX_LIVES) {
  if (maxLives <= 0) return 0;
  const clamped = Math.max(0, Math.min(maxLives, Number(livesRemaining) || 0));
  return Math.round((clamped / maxLives) * 100);
}

/**
 * Evaluates a single Survival wave (supports both multiple-choice and command-order waves).
 */
export function evaluateSurvivalWave({
  wave,
  selectedOption = null,
  orderedItems = [],
  priorStreak = 0,
  bestStreak = 0,
  livesLeft = DEFAULT_MAX_LIVES,
  maxLives = DEFAULT_MAX_LIVES,
  timeLeft = 0,
  timeLimitSec = 150,
}) {
  if (!wave) {
    return {
      isCorrect: false,
      pointsEarned: 0,
      nextStreak: 0,
      nextBestStreak: bestStreak,
      nextLives: livesLeft,
      repoHealth: computeRepoHealth(livesLeft, maxLives),
      isGameOver: livesLeft <= 0,
    };
  }

  let isCorrect = false;
  if (Array.isArray(wave.correctOrder)) {
    isCorrect =
      orderedItems.length === wave.correctOrder.length &&
      wave.correctOrder.every((cmd, idx) => orderedItems[idx] === cmd);
  } else {
    isCorrect = selectedOption === wave.answer;
  }

  if (isCorrect) {
    const base = wave.isBoss ? 220 : 130;
    const streakBonus = Math.min(3, Math.max(0, priorStreak)) * 35;
    const ratio =
      timeLimitSec > 0 ? Math.max(0, Math.min(1, timeLeft / timeLimitSec)) : 0;
    const speedBonus = Math.round(45 * ratio);
    const nextStreak = priorStreak + 1;
    return {
      isCorrect: true,
      pointsEarned: base + streakBonus + speedBonus,
      streakBonus,
      speedBonus,
      nextStreak,
      nextBestStreak: Math.max(bestStreak, nextStreak),
      nextLives: livesLeft,
      repoHealth: computeRepoHealth(livesLeft, maxLives),
      isGameOver: false,
    };
  }

  const nextLives = Math.max(0, livesLeft - 1);
  return {
    isCorrect: false,
    pointsEarned: 0,
    streakBonus: 0,
    speedBonus: 0,
    nextStreak: 0,
    nextBestStreak: bestStreak,
    nextLives,
    repoHealth: computeRepoHealth(nextLives, maxLives),
    isGameOver: nextLives <= 0,
  };
}

export function calculateSurvivalAccuracy(correctCount, answeredCount) {
  if (!answeredCount || answeredCount <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((correctCount / answeredCount) * 100)));
}
