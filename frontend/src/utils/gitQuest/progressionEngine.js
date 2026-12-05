// Reusable progression, quiz gating, XP/coin, streak, badge & achievement engine.
// Pure functions only — zero UI or storage side effects.

import {
  GAME_MODES,
  LINEAR_GAME_MODES,
  QUIZ_PASS_CONFIG,
  PLAYER_LEVELS,
  BADGES,
  ACHIEVEMENTS,
  DAILY_CHALLENGES,
  getLevelConfig,
  getNextLevelConfig,
  getLevelKey,
} from "@/data/gitQuest";
import {
  getLocalDateKey,
  daysBetweenLocalDates,
  selectDailyChallenge,
} from "./dailySelector";

export const SCHEMA_VERSION = 1;

/**
 * Computes player level & progress toward the next level from total XP.
 */
export function calculatePlayerLevel(xp = 0) {
  const safeXp = Math.max(0, Number(xp) || 0);
  let current = PLAYER_LEVELS[0];
  let next = PLAYER_LEVELS[1] || null;

  for (let i = 0; i < PLAYER_LEVELS.length; i += 1) {
    if (safeXp >= PLAYER_LEVELS[i].minXp) {
      current = PLAYER_LEVELS[i];
      next = PLAYER_LEVELS[i + 1] || null;
    }
  }

  if (!next) {
    return {
      level: current.level,
      title: current.title,
      xp: safeXp,
      currentLevelMinXp: current.minXp,
      nextLevelMinXp: null,
      xpIntoLevel: safeXp - current.minXp,
      xpNeededForNext: 0,
      percentToNext: 100,
    };
  }

  const span = next.minXp - current.minXp;
  const xpIntoLevel = safeXp - current.minXp;
  return {
    level: current.level,
    title: current.title,
    xp: safeXp,
    currentLevelMinXp: current.minXp,
    nextLevelMinXp: next.minXp,
    xpIntoLevel,
    xpNeededForNext: next.minXp - safeXp,
    percentToNext: Math.min(100, Math.round((xpIntoLevel / span) * 100)),
  };
}

/**
 * Evaluates a topic-specific quiz attempt.
 * Requires >= 4/5 correct answers (80%) to pass.
 */
export function evaluateQuizAttempt({ correctCount, totalQuestions = QUIZ_PASS_CONFIG.questionsPerQuiz }) {
  const safeTotal = Math.max(1, Number(totalQuestions) || QUIZ_PASS_CONFIG.questionsPerQuiz);
  const safeCorrect = Math.max(0, Math.min(safeTotal, Number(correctCount) || 0));
  const percent = Math.round((safeCorrect / safeTotal) * 100);
  const passed =
    safeCorrect >= QUIZ_PASS_CONFIG.minCorrectToPass &&
    percent >= QUIZ_PASS_CONFIG.passingPercent;

  return {
    correctCount: safeCorrect,
    totalQuestions: safeTotal,
    percent,
    passed,
    minRequired: QUIZ_PASS_CONFIG.minCorrectToPass,
    passingPercent: QUIZ_PASS_CONFIG.passingPercent,
  };
}

function createDefaultLevelRecord(unlocked = false) {
  return {
    unlocked,
    gameCompleted: false,
    quizPassed: false,
    bestGameScore: 0,
    bestQuizScore: 0,
    bestQuizPercent: 0,
    attempts: 0,
    quizAttempts: 0,
    firstClearedAt: null,
  };
}

/**
 * Builds the canonical initial GitQuest state.
 * Level 1 of each linear game mode is unlocked by default; all higher levels start locked.
 */
export function createInitialProgressionState(legacyQuizResults = null) {
  const levels = {};
  for (const game of LINEAR_GAME_MODES) {
    for (const lvl of game.levels) {
      const key = getLevelKey(game.id, lvl.id);
      levels[key] = createDefaultLevelRecord(lvl.levelNumber === 1);
    }
  }

  const achievements = {};
  for (const ach of ACHIEVEMENTS) {
    achievements[ach.id] = {
      unlocked: false,
      progress: 0,
      target: ach.target,
      unlockedAt: null,
    };
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    player: {
      xp: 0,
      coins: 0,
      level: 1,
      title: PLAYER_LEVELS[0].title,
    },
    streak: {
      current: 0,
      best: 0,
      lastCompletedDate: null,
    },
    progress: {
      levels,
    },
    daily: {
      activeDate: null,
      activeChallengeId: null,
      completedDates: [],
      usedChallengeIds: [],
    },
    rewards: {
      unlockedBadges: [],
      achievements,
    },
    legacyQuizResults: legacyQuizResults && typeof legacyQuizResults === "object"
      ? { ...legacyQuizResults }
      : {},
  };
}

/**
 * Computes aggregate metrics from state for badges, achievements, and summary UI.
 */
export function computeProgressionMetrics(state) {
  const levelEntries = Object.entries(state.progress?.levels || {});
  const levelsCompleted = levelEntries.filter(([, rec]) => rec.gameCompleted).length;
  const quizzesPassed = levelEntries.filter(([, rec]) => rec.quizPassed).length;
  const perfectQuizzes = levelEntries.filter(([, rec]) => rec.bestQuizPercent === 100).length;
  const completedGameIds = new Set();

  for (const game of LINEAR_GAME_MODES) {
    const allPassed = game.levels.every((lvl) => {
      const rec = state.progress?.levels?.[getLevelKey(game.id, lvl.id)];
      return Boolean(rec?.gameCompleted && rec?.quizPassed);
    });
    if (allPassed && game.levels.length > 0) {
      completedGameIds.add(game.id);
    }
  }

  return {
    levelsCompleted,
    quizzesPassed,
    perfectQuizzes,
    bestStreak: state.streak?.best || 0,
    currentStreak: state.streak?.current || 0,
    dailyCompletedCount: state.daily?.completedDates?.length || 0,
    completedGameIds,
    totalLinearLevels: levelEntries.length,
  };
}

/**
 * Evaluates badges and achievements against current state, unlocking new items once
 * and crediting achievement XP/coin bonuses once.
 */
export function evaluateRewards(state, nowIso = new Date().toISOString()) {
  const metrics = computeProgressionMetrics(state);
  const unlockedBadges = [...(state.rewards?.unlockedBadges || [])];
  const newlyUnlockedBadges = [];

  for (const badge of BADGES) {
    if (unlockedBadges.includes(badge.id)) continue;
    const { rule } = badge;
    let met = false;
    if (rule.metric === "gameCompleted") {
      met = metrics.completedGameIds.has(rule.gameId);
    } else {
      met = (metrics[rule.metric] || 0) >= rule.threshold;
    }
    if (met) {
      unlockedBadges.push(badge.id);
      newlyUnlockedBadges.push(badge);
    }
  }

  const nextAchievements = { ...(state.rewards?.achievements || {}) };
  const newlyUnlockedAchievements = [];
  let bonusXp = 0;
  let bonusCoins = 0;

  for (const ach of ACHIEVEMENTS) {
    const existing = nextAchievements[ach.id] || {
      unlocked: false,
      progress: 0,
      target: ach.target,
      unlockedAt: null,
    };
    const rawValue = metrics[ach.metric] || 0;
    const clampedProgress = Math.min(ach.target, rawValue);
    const shouldUnlock = !existing.unlocked && rawValue >= ach.target;

    if (shouldUnlock) {
      nextAchievements[ach.id] = {
        unlocked: true,
        progress: ach.target,
        target: ach.target,
        unlockedAt: nowIso,
      };
      newlyUnlockedAchievements.push(ach);
      bonusXp += ach.xpBonus;
      bonusCoins += ach.coinBonus;
    } else {
      nextAchievements[ach.id] = {
        ...existing,
        progress: existing.unlocked ? ach.target : clampedProgress,
      };
    }
  }

  const totalXp = (state.player?.xp || 0) + bonusXp;
  const totalCoins = (state.player?.coins || 0) + bonusCoins;
  const levelInfo = calculatePlayerLevel(totalXp);

  const nextState = {
    ...state,
    player: {
      xp: totalXp,
      coins: totalCoins,
      level: levelInfo.level,
      title: levelInfo.title,
    },
    rewards: {
      unlockedBadges,
      achievements: nextAchievements,
    },
  };

  return {
    state: nextState,
    newlyUnlockedBadges,
    newlyUnlockedAchievements,
    bonusXp,
    bonusCoins,
  };
}

/**
 * Ensures today's Daily Git Challenge is selected and stored in state.
 */
export function ensureDailyChallengeInState(state, date = new Date()) {
  const dateKey = getLocalDateKey(date);
  const { challenge, nextUsedIds } = selectDailyChallenge({
    dateKey,
    pool: DAILY_CHALLENGES,
    usedChallengeIds: state.daily?.usedChallengeIds || [],
    activeDate: state.daily?.activeDate || null,
    activeChallengeId: state.daily?.activeChallengeId || null,
  });

  return {
    ...state,
    daily: {
      ...state.daily,
      activeDate: dateKey,
      activeChallengeId: challenge ? challenge.id : null,
      usedChallengeIds: nextUsedIds,
    },
  };
}

/**
 * Records completion of a linear game level (before quiz).
 * Awards first-clear XP/coins ONLY on the first completion to prevent replay farming.
 */
export function applyGameLevelCompletion(
  state,
  { gameId, levelId, score = 0, nowIso = new Date().toISOString() },
) {
  const levelConfig = getLevelConfig(gameId, levelId);
  if (!levelConfig) {
    return { state, rewardEvent: null };
  }

  const key = getLevelKey(gameId, levelId);
  const currentRec = state.progress?.levels?.[key] || createDefaultLevelRecord(true);
  if (!currentRec.unlocked) {
    return { state, rewardEvent: null };
  }

  const isFirstClear = !currentRec.gameCompleted;
  const xpEarned = isFirstClear ? levelConfig.rewards.firstClearXp : 0;
  const coinsEarned = isFirstClear ? levelConfig.rewards.firstClearCoins : 0;
  const safeScore = Math.max(0, Number(score) || 0);

  const updatedRec = {
    ...currentRec,
    gameCompleted: true,
    attempts: currentRec.attempts + 1,
    bestGameScore: Math.max(currentRec.bestGameScore, safeScore),
  };

  const prevLevel = state.player.level;
  const baseXp = state.player.xp + xpEarned;
  const baseCoins = state.player.coins + coinsEarned;
  const baseLevelInfo = calculatePlayerLevel(baseXp);

  const intermediateState = {
    ...state,
    player: {
      xp: baseXp,
      coins: baseCoins,
      level: baseLevelInfo.level,
      title: baseLevelInfo.title,
    },
    progress: {
      ...state.progress,
      levels: {
        ...state.progress.levels,
        [key]: updatedRec,
      },
    },
  };

  const evaluated = evaluateRewards(intermediateState, nowIso);

  return {
    state: evaluated.state,
    rewardEvent: {
      type: "level_complete",
      gameId,
      levelId,
      isReplay: !isFirstClear,
      score: safeScore,
      xpEarned: xpEarned + evaluated.bonusXp,
      coinsEarned: coinsEarned + evaluated.bonusCoins,
      leveledUp: evaluated.state.player.level > prevLevel,
      newPlayerLevel: evaluated.state.player.level,
      newPlayerTitle: evaluated.state.player.title,
      newlyUnlockedBadges: evaluated.newlyUnlockedBadges,
      newlyUnlockedAchievements: evaluated.newlyUnlockedAchievements,
      unlockedNextLevelId: null,
    },
  };
}

/**
 * Records a topic-specific level quiz submission.
 * Passing (>= 4/5 = 80%) unlocks the next level and grants quiz rewards on first pass only.
 */
export function applyQuizResult(
  state,
  { gameId, levelId, correctCount, totalQuestions = QUIZ_PASS_CONFIG.questionsPerQuiz, nowIso = new Date().toISOString() },
) {
  const levelConfig = getLevelConfig(gameId, levelId);
  if (!levelConfig) {
    return { state, rewardEvent: null };
  }

  const key = getLevelKey(gameId, levelId);
  const currentRec = state.progress?.levels?.[key] || createDefaultLevelRecord(true);
  if (!currentRec.unlocked || !currentRec.gameCompleted) {
    return { state, rewardEvent: null };
  }

  const evaluation = evaluateQuizAttempt({ correctCount, totalQuestions });
  const isFirstPass = evaluation.passed && !currentRec.quizPassed;
  const xpEarned = isFirstPass ? levelConfig.rewards.quizPassXp : 0;
  const coinsEarned = isFirstPass ? levelConfig.rewards.quizPassCoins : 0;

  const updatedRec = {
    ...currentRec,
    quizPassed: currentRec.quizPassed || evaluation.passed,
    quizAttempts: currentRec.quizAttempts + 1,
    bestQuizScore: Math.max(currentRec.bestQuizScore, evaluation.correctCount),
    bestQuizPercent: Math.max(currentRec.bestQuizPercent, evaluation.percent),
    firstClearedAt: currentRec.firstClearedAt || (evaluation.passed ? nowIso : null),
  };

  const nextLevels = {
    ...state.progress.levels,
    [key]: updatedRec,
  };

  let unlockedNextLevelId = null;
  if (evaluation.passed) {
    const nextConfig = getNextLevelConfig(gameId, levelId);
    if (nextConfig) {
      const nextKey = getLevelKey(gameId, nextConfig.id);
      const nextRec = nextLevels[nextKey] || createDefaultLevelRecord(true);
      if (!nextRec.unlocked) {
        unlockedNextLevelId = nextConfig.id;
      }
      nextLevels[nextKey] = { ...nextRec, unlocked: true };
    }
  }

  const prevLevel = state.player.level;
  const baseXp = state.player.xp + xpEarned;
  const baseCoins = state.player.coins + coinsEarned;
  const baseLevelInfo = calculatePlayerLevel(baseXp);

  const intermediateState = {
    ...state,
    player: {
      xp: baseXp,
      coins: baseCoins,
      level: baseLevelInfo.level,
      title: baseLevelInfo.title,
    },
    progress: {
      ...state.progress,
      levels: nextLevels,
    },
  };

  const evaluated = evaluateRewards(intermediateState, nowIso);

  return {
    state: evaluated.state,
    rewardEvent: {
      type: "quiz_result",
      gameId,
      levelId,
      ...evaluation,
      isReplay: currentRec.quizPassed,
      xpEarned: xpEarned + evaluated.bonusXp,
      coinsEarned: coinsEarned + evaluated.bonusCoins,
      leveledUp: evaluated.state.player.level > prevLevel,
      newPlayerLevel: evaluated.state.player.level,
      newPlayerTitle: evaluated.state.player.title,
      newlyUnlockedBadges: evaluated.newlyUnlockedBadges,
      newlyUnlockedAchievements: evaluated.newlyUnlockedAchievements,
      unlockedNextLevelId,
    },
  };
}

/**
 * Records completion of today's optional Daily Git Challenge.
 * Awards bonus XP/coins once per local calendar date and updates local-date streaks.
 */
export function applyDailyChallengeCompletion(
  state,
  { challengeId, date = new Date(), nowIso = new Date().toISOString() },
) {
  const dateKey = getLocalDateKey(date);
  const challenge = DAILY_CHALLENGES.find((c) => c.id === challengeId);
  if (!challenge) {
    return { state, rewardEvent: null };
  }

  const completedDates = state.daily?.completedDates || [];
  if (completedDates.includes(dateKey)) {
    return {
      state,
      rewardEvent: {
        type: "daily_complete",
        challengeId,
        dateKey,
        alreadyCompletedToday: true,
        xpEarned: 0,
        coinsEarned: 0,
        streakCurrent: state.streak.current,
        streakBest: state.streak.best,
        leveledUp: false,
        newlyUnlockedBadges: [],
        newlyUnlockedAchievements: [],
      },
    };
  }

  const dayDiff = daysBetweenLocalDates(state.streak?.lastCompletedDate, dateKey);
  const nextStreakCurrent = dayDiff === 1 ? (state.streak?.current || 0) + 1 : 1;
  const nextStreakBest = Math.max(state.streak?.best || 0, nextStreakCurrent);
  const streakBonusXp = Math.min(50, (nextStreakCurrent - 1) * 10);

  const xpEarned = challenge.bonusXp + streakBonusXp;
  const coinsEarned = challenge.bonusCoins;

  const usedIds = state.daily?.usedChallengeIds || [];
  const nextUsedIds = usedIds.includes(challengeId) ? usedIds : [...usedIds, challengeId];

  const prevLevel = state.player.level;
  const baseXp = state.player.xp + xpEarned;
  const baseCoins = state.player.coins + coinsEarned;
  const baseLevelInfo = calculatePlayerLevel(baseXp);

  const intermediateState = {
    ...state,
    player: {
      xp: baseXp,
      coins: baseCoins,
      level: baseLevelInfo.level,
      title: baseLevelInfo.title,
    },
    streak: {
      current: nextStreakCurrent,
      best: nextStreakBest,
      lastCompletedDate: dateKey,
    },
    daily: {
      ...state.daily,
      activeDate: dateKey,
      activeChallengeId: challengeId,
      completedDates: [...completedDates, dateKey],
      usedChallengeIds: nextUsedIds,
    },
  };

  const evaluated = evaluateRewards(intermediateState, nowIso);

  return {
    state: evaluated.state,
    rewardEvent: {
      type: "daily_complete",
      challengeId,
      dateKey,
      alreadyCompletedToday: false,
      xpEarned: xpEarned + evaluated.bonusXp,
      coinsEarned: coinsEarned + evaluated.bonusCoins,
      streakBonusXp,
      streakCurrent: nextStreakCurrent,
      streakBest: nextStreakBest,
      leveledUp: evaluated.state.player.level > prevLevel,
      newPlayerLevel: evaluated.state.player.level,
      newPlayerTitle: evaluated.state.player.title,
      newlyUnlockedBadges: evaluated.newlyUnlockedBadges,
      newlyUnlockedAchievements: evaluated.newlyUnlockedAchievements,
    },
  };
}

export { GAME_MODES };
