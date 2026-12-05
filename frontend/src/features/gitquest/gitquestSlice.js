import { createSlice } from "@reduxjs/toolkit";
import {
  createInitialProgressionState,
  applyGameLevelCompletion,
  applyQuizResult,
  applyDailyChallengeCompletion,
  ensureDailyChallengeInState,
} from "@/utils/gitQuest/progressionEngine";

const initialState = {
  ...createInitialProgressionState(),
  lastRewardEvent: null,
};

const gitquestSlice = createSlice({
  name: "gitquest",
  initialState,
  reducers: {
    completeGameLevel(state, action) {
      const { gameId, levelId, score, nowIso } = action.payload;
      const { state: nextState, rewardEvent } = applyGameLevelCompletion(state, {
        gameId,
        levelId,
        score,
        nowIso,
      });
      return { ...nextState, lastRewardEvent: rewardEvent };
    },
    submitLevelQuiz(state, action) {
      const { gameId, levelId, correctCount, totalQuestions, nowIso } = action.payload;
      const { state: nextState, rewardEvent } = applyQuizResult(state, {
        gameId,
        levelId,
        correctCount,
        totalQuestions,
        nowIso,
      });
      return { ...nextState, lastRewardEvent: rewardEvent };
    },
    ensureDailyChallenge(state, action) {
      const date = action.payload?.date ? new Date(action.payload.date) : new Date();
      const nextState = ensureDailyChallengeInState(state, date);
      return { ...nextState, lastRewardEvent: state.lastRewardEvent };
    },
    completeDailyChallenge(state, action) {
      const { challengeId, date, nowIso } = action.payload;
      const parsedDate = date ? new Date(date) : new Date();
      const { state: nextState, rewardEvent } = applyDailyChallengeCompletion(state, {
        challengeId,
        date: parsedDate,
        nowIso,
      });
      return { ...nextState, lastRewardEvent: rewardEvent };
    },
    clearLastRewardEvent(state) {
      state.lastRewardEvent = null;
    },
    resetGitQuestProgress(state) {
      return {
        ...createInitialProgressionState(state.legacyQuizResults),
        lastRewardEvent: null,
      };
    },
  },
});

export const {
  completeGameLevel,
  submitLevelQuiz,
  ensureDailyChallenge,
  completeDailyChallenge,
  clearLastRewardEvent,
  resetGitQuestProgress,
} = gitquestSlice.actions;

export default gitquestSlice.reducer;
