import {
  LINEAR_GAME_MODES,
  QUIZ_PASS_CONFIG,
  getQuizForLevel,
  getLevelKey,
} from "@/data/gitQuest";
import {
  calculatePlayerLevel,
  evaluateQuizAttempt,
  createInitialProgressionState,
  applyGameLevelCompletion,
  applyQuizResult,
  applyDailyChallengeCompletion,
} from "@/utils/gitQuest/progressionEngine";

describe("GitQuest data integrity", () => {
  test("every linear game has multiple levels and every level has a 5-question quiz", () => {
    expect(LINEAR_GAME_MODES.length).toBe(4);
    for (const game of LINEAR_GAME_MODES) {
      expect(game.levels.length).toBeGreaterThanOrEqual(3);
      for (const lvl of game.levels) {
        const quiz = getQuizForLevel(game.id, lvl.id);
        expect(quiz).toHaveLength(QUIZ_PASS_CONFIG.questionsPerQuiz);
        for (const q of quiz) {
          expect(q.options.length).toBe(4);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          expect(q.answer).toBeLessThan(4);
          expect(q.explanation.length).toBeGreaterThan(10);
        }
      }
    }
  });
});

describe("progressionEngine", () => {
  test("initializes level-1 unlocked and higher levels locked across all linear modes", () => {
    const state = createInitialProgressionState();
    for (const game of LINEAR_GAME_MODES) {
      expect(state.progress.levels[getLevelKey(game.id, "level-1")].unlocked).toBe(true);
      expect(state.progress.levels[getLevelKey(game.id, "level-2")].unlocked).toBe(false);
      expect(state.progress.levels[getLevelKey(game.id, "level-3")].unlocked).toBe(false);
    }
  });

  test("quiz requires at least 4/5 (80%) to pass", () => {
    expect(evaluateQuizAttempt({ correctCount: 3, totalQuestions: 5 })).toMatchObject({
      passed: false,
      percent: 60,
      minRequired: 4,
      passingPercent: 80,
    });
    expect(evaluateQuizAttempt({ correctCount: 4, totalQuestions: 5 })).toMatchObject({
      passed: true,
      percent: 80,
    });
    expect(evaluateQuizAttempt({ correctCount: 5, totalQuestions: 5 })).toMatchObject({
      passed: true,
      percent: 100,
    });
  });

  test("enforces Game Level -> Level Complete -> Quiz Pass -> Unlock Next Level with unlimited retries", () => {
    let state = createInitialProgressionState();

    // Cannot submit quiz before completing level-1
    const prematureQuiz = applyQuizResult(state, {
      gameId: "typing-race",
      levelId: "level-1",
      correctCount: 5,
    });
    expect(prematureQuiz.rewardEvent).toBeNull();

    // Complete level-1 gameplay
    const clear1 = applyGameLevelCompletion(state, {
      gameId: "typing-race",
      levelId: "level-1",
      score: 420,
    });
    state = clear1.state;
    expect(clear1.rewardEvent.xpEarned).toBeGreaterThan(0);
    expect(clear1.rewardEvent.coinsEarned).toBeGreaterThan(0);
    expect(state.progress.levels["typing-race:level-1"].gameCompleted).toBe(true);
    expect(state.progress.levels["typing-race:level-2"].unlocked).toBe(false);

    // Fail quiz (3/5 = 60%) -> next level stays locked, 0 quiz rewards
    const fail1 = applyQuizResult(state, {
      gameId: "typing-race",
      levelId: "level-1",
      correctCount: 3,
    });
    state = fail1.state;
    expect(fail1.rewardEvent.passed).toBe(false);
    expect(fail1.rewardEvent.xpEarned).toBe(0);
    expect(state.progress.levels["typing-race:level-2"].unlocked).toBe(false);

    // Retry and pass quiz (4/5 = 80%) -> unlocks level-2 and awards quiz + first-clear achievement rewards
    const pass1 = applyQuizResult(state, {
      gameId: "typing-race",
      levelId: "level-1",
      correctCount: 4,
    });
    state = pass1.state;
    expect(pass1.rewardEvent.passed).toBe(true);
    expect(pass1.rewardEvent.unlockedNextLevelId).toBe("level-2");
    expect(pass1.rewardEvent.xpEarned).toBeGreaterThan(0);
    expect(state.progress.levels["typing-race:level-1"].quizPassed).toBe(true);
    expect(state.progress.levels["typing-race:level-1"].quizAttempts).toBe(2);
    expect(state.progress.levels["typing-race:level-2"].unlocked).toBe(true);
  });

  test("prevents XP and coin farming on level and quiz replays while updating high scores", () => {
    let state = createInitialProgressionState();
    state = applyGameLevelCompletion(state, {
      gameId: "word-match",
      levelId: "level-1",
      score: 300,
    }).state;
    state = applyQuizResult(state, {
      gameId: "word-match",
      levelId: "level-1",
      correctCount: 4,
    }).state;

    const xpBeforeReplay = state.player.xp;
    const coinsBeforeReplay = state.player.coins;

    // Replay gameplay with higher score -> 0 XP/coins
    const replayGame = applyGameLevelCompletion(state, {
      gameId: "word-match",
      levelId: "level-1",
      score: 500,
    });
    state = replayGame.state;
    expect(replayGame.rewardEvent.isReplay).toBe(true);
    expect(replayGame.rewardEvent.xpEarned).toBe(0);
    expect(replayGame.rewardEvent.coinsEarned).toBe(0);
    expect(state.progress.levels["word-match:level-1"].bestGameScore).toBe(500);

    // Retake passed quiz with 5/5 -> 0 base quiz XP/coins (unless first-ever 5/5 triggers badge/achievement)
    const replayQuiz = applyQuizResult(state, {
      gameId: "word-match",
      levelId: "level-1",
      correctCount: 5,
    });
    state = replayQuiz.state;
    expect(replayQuiz.rewardEvent.isReplay).toBe(true);
    expect(state.progress.levels["word-match:level-1"].bestQuizScore).toBe(5);
    expect(state.rewards.unlockedBadges).toContain("perfect-mind");

    // Retake again at 5/5 -> strictly 0 XP & 0 coins
    const secondReplayQuiz = applyQuizResult(state, {
      gameId: "word-match",
      levelId: "level-1",
      correctCount: 5,
    });
    expect(secondReplayQuiz.rewardEvent.xpEarned).toBe(0);
    expect(secondReplayQuiz.rewardEvent.coinsEarned).toBe(0);
    expect(secondReplayQuiz.state.player.xp).toBe(xpBeforeReplay);
    expect(secondReplayQuiz.state.player.coins).toBe(coinsBeforeReplay);
  });

  test("calculates player level ups accurately", () => {
    expect(calculatePlayerLevel(0)).toMatchObject({ level: 1, title: "Git Novice" });
    expect(calculatePlayerLevel(100)).toMatchObject({ level: 2, title: "Stage Apprentice" });
    expect(calculatePlayerLevel(2500)).toMatchObject({ level: 9, title: "Git Grandmaster", percentToNext: 100 });
  });

  test("daily challenge is optional and does not alter linear game unlocks", () => {
    const initial = createInitialProgressionState();
    const res = applyDailyChallengeCompletion(initial, {
      challengeId: "daily-01",
      date: new Date(2026, 11, 6),
    });
    expect(res.rewardEvent.xpEarned).toBeGreaterThan(0);
    expect(res.state.progress.levels["typing-race:level-2"].unlocked).toBe(false);
    expect(res.state.progress.levels["typing-race:level-1"].unlocked).toBe(true);
  });
});
