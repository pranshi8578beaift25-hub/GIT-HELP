// Backend-ready persistence adapter for GitQuest.
// Wraps localStorage safely via src/utils/storage.js and preserves legacy quiz data.

import { loadJSON, saveJSON } from "@/utils/storage";
import { LINEAR_GAME_MODES, getLevelKey } from "@/data/gitQuest";
import {
  SCHEMA_VERSION,
  calculatePlayerLevel,
  createInitialProgressionState,
} from "./progressionEngine";

export const GITQUEST_STORAGE_KEY = "githelp-gitquest-v1";
export const LEGACY_REDUX_KEY = "githelp-redux";

/**
 * Reads legacy standalone quiz results from "githelp-redux" (read-only)
 * so existing user quiz progress is safely preserved during transition.
 */
export function readLegacyQuizSnapshot() {
  const legacy = loadJSON(LEGACY_REDUX_KEY, null);
  if (legacy?.quiz?.results && typeof legacy.quiz.results === "object") {
    return legacy.quiz.results;
  }
  return {};
}

/**
 * Validates and normalizes persisted GitQuest state against the current schema.
 * Always guarantees level-1 of every linear game mode remains unlocked.
 */
export function sanitizeGitQuestState(raw, legacyQuizResults = {}) {
  const base = createInitialProgressionState(legacyQuizResults);
  if (!raw || typeof raw !== "object") {
    return base;
  }

  const safeXp = Math.max(0, Number(raw?.player?.xp) || 0);
  const safeCoins = Math.max(0, Number(raw?.player?.coins) || 0);
  const levelInfo = calculatePlayerLevel(safeXp);

  const sanitizedLevels = { ...base.progress.levels };
  const rawLevels = raw?.progress?.levels;
  if (rawLevels && typeof rawLevels === "object") {
    for (const game of LINEAR_GAME_MODES) {
      for (const lvl of game.levels) {
        const key = getLevelKey(game.id, lvl.id);
        const rec = rawLevels[key];
        if (rec && typeof rec === "object") {
          sanitizedLevels[key] = {
            unlocked: lvl.levelNumber === 1 ? true : Boolean(rec.unlocked),
            gameCompleted: Boolean(rec.gameCompleted),
            quizPassed: Boolean(rec.quizPassed),
            bestGameScore: Math.max(0, Number(rec.bestGameScore) || 0),
            bestQuizScore: Math.max(0, Number(rec.bestQuizScore) || 0),
            bestQuizPercent: Math.max(0, Math.min(100, Number(rec.bestQuizPercent) || 0)),
            attempts: Math.max(0, Number(rec.attempts) || 0),
            quizAttempts: Math.max(0, Number(rec.quizAttempts) || 0),
            firstClearedAt: typeof rec.firstClearedAt === "string" ? rec.firstClearedAt : null,
          };
        }
      }
    }
  }

  const sanitizedAchievements = { ...base.rewards.achievements };
  const rawAchievements = raw?.rewards?.achievements;
  if (rawAchievements && typeof rawAchievements === "object") {
    for (const [id, baseAch] of Object.entries(sanitizedAchievements)) {
      const savedAch = rawAchievements[id];
      if (savedAch && typeof savedAch === "object") {
        sanitizedAchievements[id] = {
          unlocked: Boolean(savedAch.unlocked),
          progress: Math.max(0, Math.min(baseAch.target, Number(savedAch.progress) || 0)),
          target: baseAch.target,
          unlockedAt: typeof savedAch.unlockedAt === "string" ? savedAch.unlockedAt : null,
        };
      }
    }
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    player: {
      xp: safeXp,
      coins: safeCoins,
      level: levelInfo.level,
      title: levelInfo.title,
    },
    streak: {
      current: Math.max(0, Number(raw?.streak?.current) || 0),
      best: Math.max(0, Number(raw?.streak?.best) || 0),
      lastCompletedDate:
        typeof raw?.streak?.lastCompletedDate === "string" ? raw.streak.lastCompletedDate : null,
    },
    progress: {
      levels: sanitizedLevels,
    },
    daily: {
      activeDate: typeof raw?.daily?.activeDate === "string" ? raw.daily.activeDate : null,
      activeChallengeId:
        typeof raw?.daily?.activeChallengeId === "string" ? raw.daily.activeChallengeId : null,
      completedDates: Array.isArray(raw?.daily?.completedDates)
        ? raw.daily.completedDates.filter((d) => typeof d === "string")
        : [],
      usedChallengeIds: Array.isArray(raw?.daily?.usedChallengeIds)
        ? raw.daily.usedChallengeIds.filter((id) => typeof id === "string")
        : [],
    },
    rewards: {
      unlockedBadges: Array.isArray(raw?.rewards?.unlockedBadges)
        ? raw.rewards.unlockedBadges.filter((id) => typeof id === "string")
        : [],
      achievements: sanitizedAchievements,
    },
    legacyQuizResults:
      raw?.legacyQuizResults && typeof raw.legacyQuizResults === "object" && Object.keys(raw.legacyQuizResults).length > 0
        ? raw.legacyQuizResults
        : legacyQuizResults,
  };
}

/**
 * Strips transient UI fields (like lastRewardEvent) before persisting.
 */
function pickPersistableState(state) {
  return {
    schemaVersion: state.schemaVersion ?? SCHEMA_VERSION,
    player: state.player,
    streak: state.streak,
    progress: state.progress,
    daily: state.daily,
    rewards: state.rewards,
    legacyQuizResults: state.legacyQuizResults,
  };
}

export const storageAdapter = {
  loadProgress() {
    const legacySnapshot = readLegacyQuizSnapshot();
    const raw = loadJSON(GITQUEST_STORAGE_KEY, null);
    return sanitizeGitQuestState(raw, legacySnapshot);
  },

  saveProgress(state) {
    if (!state || typeof state !== "object") return;
    saveJSON(GITQUEST_STORAGE_KEY, pickPersistableState(state));
  },

  resetProgress() {
    const legacySnapshot = readLegacyQuizSnapshot();
    const fresh = createInitialProgressionState(legacySnapshot);
    saveJSON(GITQUEST_STORAGE_KEY, fresh);
    return fresh;
  },
};
