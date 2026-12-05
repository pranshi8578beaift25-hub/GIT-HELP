// Pure game logic for Command Typing Race (scoring, streak bonuses, evaluation, timer formatting).

import { validateCommandInput } from "./commandValidator";

/**
 * Formats seconds into MM:SS.
 */
export function formatTimer(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Computes points earned for a correctly answered challenge:
 * - basePoints from difficulty/challenge
 * - streakBonus: +25 per prior consecutive correct answer (capped at +100)
 * - speedBonus: up to +25% of basePoints based on remaining time ratio
 */
export function calculateTaskPoints({
  basePoints = 100,
  priorStreak = 0,
  timeLeft = 0,
  timeLimitSec = 120,
}) {
  const safeBase = Math.max(0, Number(basePoints) || 100);
  const cappedStreak = Math.min(4, Math.max(0, Number(priorStreak) || 0));
  const streakBonus = cappedStreak * 25;
  const ratio =
    timeLimitSec > 0 ? Math.max(0, Math.min(1, timeLeft / timeLimitSec)) : 0;
  const speedBonus = Math.round(safeBase * 0.25 * ratio);

  return {
    basePoints: safeBase,
    streakBonus,
    speedBonus,
    totalPoints: safeBase + streakBonus + speedBonus,
  };
}

/**
 * Evaluates a player's typed command against the current Typing Race task.
 */
export function evaluateTypingSubmission({
  input,
  task,
  currentStreak = 0,
  bestStreak = 0,
  timeLeft = 0,
  timeLimitSec = 120,
}) {
  if (!task) {
    return {
      isCorrect: false,
      nextStreak: 0,
      nextBestStreak: bestStreak,
      points: { basePoints: 0, streakBonus: 0, speedBonus: 0, totalPoints: 0 },
      expectedSample: "",
      explanation: "",
    };
  }

  const validation = validateCommandInput(input, task.acceptedCommands);
  if (validation.valid) {
    const points = calculateTaskPoints({
      basePoints: task.basePoints,
      priorStreak: currentStreak,
      timeLeft,
      timeLimitSec,
    });
    const nextStreak = currentStreak + 1;
    return {
      isCorrect: true,
      nextStreak,
      nextBestStreak: Math.max(bestStreak, nextStreak),
      points,
      matchedCommand: validation.matchedCommand,
      expectedSample: task.acceptedCommands[0],
      explanation: task.explanation,
    };
  }

  return {
    isCorrect: false,
    nextStreak: 0,
    nextBestStreak: bestStreak,
    points: { basePoints: 0, streakBonus: 0, speedBonus: 0, totalPoints: 0 },
    matchedCommand: null,
    expectedSample: task.acceptedCommands[0],
    explanation: task.explanation,
  };
}
