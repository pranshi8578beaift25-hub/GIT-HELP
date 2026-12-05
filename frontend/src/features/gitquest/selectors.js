import { createSelector } from "@reduxjs/toolkit";
import {
  LINEAR_GAME_MODES,
  BADGES,
  ACHIEVEMENTS,
  DAILY_CHALLENGES,
  getGameById,
  getLevelKey,
} from "@/data/gitQuest";
import { calculatePlayerLevel, computeProgressionMetrics } from "@/utils/gitQuest/progressionEngine";
import { getLocalDateKey, selectDailyChallenge } from "@/utils/gitQuest/dailySelector";

export const selectGitQuest = (s) => s.gitquest;
export const selectPlayerStats = (s) => s.gitquest.player;
export const selectDailyStreak = (s) => s.gitquest.streak;
export const selectLevelProgressMap = (s) => s.gitquest.progress.levels;
export const selectDailyState = (s) => s.gitquest.daily;
export const selectRewardsState = (s) => s.gitquest.rewards;
export const selectLastRewardEvent = (s) => s.gitquest.lastRewardEvent;
export const selectLegacyQuizResults = (s) => s.gitquest.legacyQuizResults;

export const selectPlayerLevelInfo = createSelector(
  [selectPlayerStats],
  (player) => calculatePlayerLevel(player.xp),
);

export const selectOverallProgress = createSelector(
  [selectGitQuest],
  (gitquest) => {
    const metrics = computeProgressionMetrics(gitquest);
    const total = metrics.totalLinearLevels || 1;
    return {
      levelsCompleted: metrics.levelsCompleted,
      quizzesPassed: metrics.quizzesPassed,
      perfectQuizzes: metrics.perfectQuizzes,
      totalLevels: metrics.totalLinearLevels,
      percent: Math.round((metrics.quizzesPassed / total) * 100),
      completedGameIds: Array.from(metrics.completedGameIds),
    };
  },
);

export const selectGameLevelsWithProgress = (gameId) =>
  createSelector([selectLevelProgressMap], (levelsMap) => {
    const game = getGameById(gameId);
    if (!game) return [];
    return game.levels.map((lvl) => {
      const key = getLevelKey(gameId, lvl.id);
      const status = levelsMap[key] || {
        unlocked: lvl.levelNumber === 1,
        gameCompleted: false,
        quizPassed: false,
        bestGameScore: 0,
        bestQuizScore: 0,
        bestQuizPercent: 0,
        attempts: 0,
        quizAttempts: 0,
        firstClearedAt: null,
      };
      return { ...lvl, status };
    });
  });

export const selectLevelStatus = (gameId, levelId) =>
  createSelector([selectLevelProgressMap], (levelsMap) => {
    const key = getLevelKey(gameId, levelId);
    return levelsMap[key] || null;
  });

export const selectGameSummary = (gameId) =>
  createSelector([selectLevelProgressMap], (levelsMap) => {
    const game = getGameById(gameId);
    if (!game) return { total: 0, completed: 0, quizzesPassed: 0, percent: 0 };
    const total = game.levels.length;
    if (total === 0) return { total: 0, completed: 0, quizzesPassed: 0, percent: 0 };
    let completed = 0;
    let quizzesPassed = 0;
    for (const lvl of game.levels) {
      const rec = levelsMap[getLevelKey(gameId, lvl.id)];
      if (rec?.gameCompleted) completed += 1;
      if (rec?.quizPassed) quizzesPassed += 1;
    }
    return {
      total,
      completed,
      quizzesPassed,
      percent: Math.round((quizzesPassed / total) * 100),
    };
  });

export const selectUnlockedBadges = createSelector(
  [selectRewardsState],
  (rewards) =>
    BADGES.map((badge) => ({
      ...badge,
      unlocked: rewards.unlockedBadges.includes(badge.id),
    })),
);

export const selectAchievementsList = createSelector(
  [selectRewardsState],
  (rewards) =>
    ACHIEVEMENTS.map((ach) => {
      const rec = rewards.achievements[ach.id] || {
        unlocked: false,
        progress: 0,
        target: ach.target,
        unlockedAt: null,
      };
      return {
        ...ach,
        ...rec,
        percent: Math.min(100, Math.round((rec.progress / ach.target) * 100)),
      };
    }),
);

export const selectTodayDailyChallenge = createSelector(
  [selectDailyState],
  (daily) => {
    const todayKey = getLocalDateKey();
    const { challenge } = selectDailyChallenge({
      dateKey: todayKey,
      pool: DAILY_CHALLENGES,
      usedChallengeIds: daily.usedChallengeIds,
      activeDate: daily.activeDate,
      activeChallengeId: daily.activeChallengeId,
    });
    return {
      dateKey: todayKey,
      challenge,
      completedToday: daily.completedDates.includes(todayKey),
      totalCompleted: daily.completedDates.length,
    };
  },
);

export const selectLinearModesProgress = createSelector(
  [selectLevelProgressMap],
  (levelsMap) =>
    LINEAR_GAME_MODES.map((game) => {
      const total = game.levels.length;
      const cleared = game.levels.filter(
        (lvl) => levelsMap[getLevelKey(game.id, lvl.id)]?.quizPassed,
      ).length;
      return {
        gameId: game.id,
        title: game.title,
        total,
        cleared,
        percent: total ? Math.round((cleared / total) * 100) : 0,
      };
    }),
);
