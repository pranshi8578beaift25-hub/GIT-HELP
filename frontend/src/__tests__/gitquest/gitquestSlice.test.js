import { configureStore } from "@reduxjs/toolkit";
import gitquestReducer, {
  completeGameLevel,
  submitLevelQuiz,
  ensureDailyChallenge,
  completeDailyChallenge,
  clearLastRewardEvent,
  resetGitQuestProgress,
} from "@/features/gitquest/gitquestSlice";
import {
  selectPlayerStats,
  selectOverallProgress,
  selectGameLevelsWithProgress,
  selectUnlockedBadges,
  selectAchievementsList,
  selectTodayDailyChallenge,
} from "@/features/gitquest/selectors";

const makeStore = () =>
  configureStore({
    reducer: { gitquest: gitquestReducer },
  });

describe("gitquestSlice & selectors", () => {
  test("tracks full level -> quiz -> unlock flow and updates selectors", () => {
    const store = makeStore();

    expect(selectOverallProgress(store.getState())).toMatchObject({
      levelsCompleted: 0,
      quizzesPassed: 0,
      percent: 0,
    });

    store.dispatch(completeGameLevel({ gameId: "typing-race", levelId: "level-1", score: 450 }));
    expect(selectPlayerStats(store.getState()).xp).toBeGreaterThan(0);

    store.dispatch(submitLevelQuiz({ gameId: "typing-race", levelId: "level-1", correctCount: 4 }));
    const levels = selectGameLevelsWithProgress("typing-race")(store.getState());
    expect(levels[0].status.quizPassed).toBe(true);
    expect(levels[1].status.unlocked).toBe(true);
    expect(levels[2].status.unlocked).toBe(false);

    const badges = selectUnlockedBadges(store.getState());
    expect(badges.find((b) => b.id === "first-quest")?.unlocked).toBe(true);

    const achievements = selectAchievementsList(store.getState());
    expect(achievements.find((a) => a.id === "ach-first-clear")?.unlocked).toBe(true);

    store.dispatch(clearLastRewardEvent());
    expect(store.getState().gitquest.lastRewardEvent).toBeNull();
  });

  test("handles daily challenge actions and resets cleanly", () => {
    const store = makeStore();
    store.dispatch(ensureDailyChallenge({ date: "2026-12-06T12:00:00" }));
    const today = selectTodayDailyChallenge(store.getState());
    expect(today.challenge).toBeTruthy();

    store.dispatch(
      completeDailyChallenge({
        challengeId: today.challenge.id,
        date: "2026-12-06T12:00:00",
      }),
    );
    expect(store.getState().gitquest.streak.current).toBe(1);

    store.dispatch(resetGitQuestProgress());
    expect(selectPlayerStats(store.getState()).xp).toBe(0);
    expect(store.getState().gitquest.streak.current).toBe(0);
  });
});
