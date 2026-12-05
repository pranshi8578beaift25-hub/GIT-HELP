// Central barrel and lookup helpers for GitQuest data.

import { GAME_IDS, GAME_MODES, LINEAR_GAME_MODES, QUIZ_PASS_CONFIG } from "./gameCatalog";
import { PLAYER_LEVELS, BADGES, ACHIEVEMENTS } from "./rewardsData";
import { LEVEL_QUIZZES } from "./quizzesData";
import { TYPING_RACE_LEVELS } from "./typingRaceData";
import { WORD_MATCH_LEVELS } from "./wordMatchData";
import { MYSTERY_PUZZLES_LEVELS } from "./mysteryPuzzlesData";
import { SURVIVAL_LEVELS } from "./survivalData";
import { DAILY_CHALLENGES } from "./dailyChallengesData";

export {
  GAME_IDS,
  GAME_MODES,
  LINEAR_GAME_MODES,
  QUIZ_PASS_CONFIG,
  PLAYER_LEVELS,
  BADGES,
  ACHIEVEMENTS,
  LEVEL_QUIZZES,
  TYPING_RACE_LEVELS,
  WORD_MATCH_LEVELS,
  MYSTERY_PUZZLES_LEVELS,
  SURVIVAL_LEVELS,
  DAILY_CHALLENGES,
};

export function getLevelKey(gameId, levelId) {
  return `${gameId}:${levelId}`;
}

export function getGameById(gameId) {
  return GAME_MODES.find((g) => g.id === gameId) || null;
}

export function getLevelConfig(gameId, levelId) {
  const game = getGameById(gameId);
  if (!game) return null;
  return game.levels.find((l) => l.id === levelId) || null;
}

export function getNextLevelConfig(gameId, levelId) {
  const game = getGameById(gameId);
  if (!game || !game.levels.length) return null;
  const idx = game.levels.findIndex((l) => l.id === levelId);
  if (idx === -1 || idx + 1 >= game.levels.length) return null;
  return game.levels[idx + 1];
}

export function getQuizForLevel(gameId, levelId) {
  const key = getLevelKey(gameId, levelId);
  return LEVEL_QUIZZES[key] || [];
}

export function getLevelPlayData(gameId, levelId) {
  switch (gameId) {
    case GAME_IDS.TYPING_RACE:
      return TYPING_RACE_LEVELS[levelId] || null;
    case GAME_IDS.WORD_MATCH:
      return WORD_MATCH_LEVELS[levelId] || null;
    case GAME_IDS.MYSTERY_PUZZLES:
      return MYSTERY_PUZZLES_LEVELS[levelId] || null;
    case GAME_IDS.SURVIVAL:
      return SURVIVAL_LEVELS[levelId] || null;
    default:
      return null;
  }
}
