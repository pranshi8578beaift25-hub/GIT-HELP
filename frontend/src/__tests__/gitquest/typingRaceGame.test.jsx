import { render, screen, fireEvent, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { vi } from "vitest";
import bookmarksReducer from "@/features/bookmarks/bookmarksSlice";
import learningReducer from "@/features/learning/learningSlice";
import quizReducer from "@/features/quiz/quizSlice";
import gitquestReducer from "@/features/gitquest/gitquestSlice";
import { ThemeProvider } from "@/context/ThemeContext";
import { PreferencesProvider } from "@/context/PreferencesContext";
import { TYPING_RACE_LEVELS, LEVEL_QUIZZES } from "@/data/gitQuest";
import {
  formatTimer,
  calculateTaskPoints,
  evaluateTypingSubmission,
} from "@/utils/gitQuest/typingRaceEngine";
import { storageAdapter } from "@/utils/gitQuest/storageAdapter";
import App from "@/App";

function createTestStore() {
  const store = configureStore({
    reducer: {
      bookmarks: bookmarksReducer,
      learning: learningReducer,
      quiz: quizReducer,
      gitquest: gitquestReducer,
    },
    preloadedState: {
      gitquest: { ...storageAdapter.loadProgress(), lastRewardEvent: null },
    },
  });
  store.subscribe(() => {
    storageAdapter.saveProgress(store.getState().gitquest);
  });
  return store;
}

function renderAt(path, testStore = createTestStore()) {
  window.history.pushState({}, "", path);
  return {
    store: testStore,
    ...render(
      <Provider store={testStore}>
        <ThemeProvider>
          <PreferencesProvider>
            <App />
          </PreferencesProvider>
        </ThemeProvider>
      </Provider>,
    ),
  };
}

describe("typingRaceEngine unit tests", () => {
  test("formats timer into MM:SS", () => {
    expect(formatTimer(150)).toBe("02:30");
    expect(formatTimer(9)).toBe("00:09");
    expect(formatTimer(0)).toBe("00:00");
  });

  test("calculates score with streak and speed bonuses", () => {
    const first = calculateTaskPoints({
      basePoints: 100,
      priorStreak: 0,
      timeLeft: 150,
      timeLimitSec: 150,
    });
    expect(first).toEqual({
      basePoints: 100,
      streakBonus: 0,
      speedBonus: 25,
      totalPoints: 125,
    });

    const streaked = calculateTaskPoints({
      basePoints: 100,
      priorStreak: 2,
      timeLeft: 75,
      timeLimitSec: 150,
    });
    expect(streaked.streakBonus).toBe(50);
    expect(streaked.speedBonus).toBe(13);
    expect(streaked.totalPoints).toBe(163);
  });

  test("validates correct and incorrect submissions and resets streak on error", () => {
    const task = TYPING_RACE_LEVELS["level-1"].tasks[0];
    const ok = evaluateTypingSubmission({
      input: "  git   init ",
      task,
      currentStreak: 1,
      bestStreak: 1,
      timeLeft: 120,
      timeLimitSec: 150,
    });
    expect(ok.isCorrect).toBe(true);
    expect(ok.nextStreak).toBe(2);
    expect(ok.nextBestStreak).toBe(2);
    expect(ok.points.totalPoints).toBeGreaterThan(100);

    const bad = evaluateTypingSubmission({
      input: "git start",
      task,
      currentStreak: 2,
      bestStreak: 2,
      timeLeft: 120,
      timeLimitSec: 150,
    });
    expect(bad.isCorrect).toBe(false);
    expect(bad.nextStreak).toBe(0);
    expect(bad.nextBestStreak).toBe(2);
    expect(bad.points.totalPoints).toBe(0);
  });
});

describe("TypingRaceGame gameplay & progression", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("handles timer countdown and timeout without unlocking quiz", async () => {
    vi.useFakeTimers();
    const { store } = renderAt("/gitquest/typing-race/level-1");

    const startBtn = screen.getByTestId("gq-tr-start-btn");
    fireEvent.click(startBtn);
    expect(screen.getByTestId("gq-tr-arena")).toBeInTheDocument();
    expect(screen.getByTestId("gq-tr-timer")).toHaveTextContent("02:30");

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId("gq-tr-timer")).toHaveTextContent("02:25");

    act(() => {
      vi.advanceTimersByTime(145000);
    });
    expect(screen.getByTestId("gq-tr-timeout")).toBeInTheDocument();
    expect(store.getState().gitquest.progress.levels["typing-race:level-1"].gameCompleted).toBe(false);
  });

  test("plays through Level 1, tracks score & streaks, awards XP once, unlocks quiz, unlocks Level 2, and persists", async () => {
    const store = createTestStore();
    renderAt("/gitquest/typing-race/level-1", store);

    fireEvent.click(await screen.findByTestId("gq-tr-start-btn"));
    expect(screen.getByTestId("gq-tr-arena")).toBeInTheDocument();

    const tasks = TYPING_RACE_LEVELS["level-1"].tasks;

    // Wrong answer first on task 1 -> streak stays 0, error feedback appears
    const input = screen.getByTestId("gq-tr-input");
    fireEvent.change(input, { target: { value: "git wrong" } });
    fireEvent.submit(input.closest("form"));
    expect(screen.getByTestId("gq-tr-feedback")).toHaveTextContent(/Not quite/);
    expect(screen.getByTestId("gq-tr-streak")).toHaveTextContent("0");

    // Answer all 6 tasks correctly
    for (let i = 0; i < tasks.length; i += 1) {
      const currentInput = screen.getByTestId("gq-tr-input");
      fireEvent.change(currentInput, { target: { value: tasks[i].acceptedCommands[0] } });
      fireEvent.click(screen.getByTestId("gq-tr-submit"));

      expect(screen.getByTestId("gq-tr-feedback")).toHaveTextContent(tasks[i].explanation.slice(0, 18));
      expect(screen.getByTestId("gq-tr-streak")).toHaveTextContent(String(i + 1));

      fireEvent.click(screen.getByTestId("gq-tr-next"));
    }

    // Level completion screen + XP rewards
    expect(await screen.findByTestId("gq-tr-complete")).toBeInTheDocument();
    const firstScore = Number(screen.getByTestId("gq-tr-final-score").textContent);
    expect(firstScore).toBeGreaterThan(600);

    if (screen.queryByTestId("gq-close-rewards")) {
      fireEvent.click(screen.getByTestId("gq-close-rewards"));
    }

    const xpAfterFirstClear = store.getState().gitquest.player.xp;
    expect(xpAfterFirstClear).toBeGreaterThan(0);
    expect(store.getState().gitquest.progress.levels["typing-race:level-1"].gameCompleted).toBe(true);
    expect(store.getState().gitquest.progress.levels["typing-race:level-2"].unlocked).toBe(false);

    // Replay Level 1 -> must NOT award duplicate XP
    fireEvent.click(screen.getByTestId("gq-tr-retry"));
    for (let i = 0; i < tasks.length; i += 1) {
      const currentInput = screen.getByTestId("gq-tr-input");
      fireEvent.change(currentInput, { target: { value: tasks[i].acceptedCommands[0] } });
      fireEvent.click(screen.getByTestId("gq-tr-submit"));
      fireEvent.click(screen.getByTestId("gq-tr-next"));
    }
    if (screen.queryByTestId("gq-close-rewards")) {
      fireEvent.click(screen.getByTestId("gq-close-rewards"));
    }
    expect(store.getState().gitquest.player.xp).toBe(xpAfterFirstClear);

    // Start & pass Level 1 Topic Quiz (4/5 = 80%) -> unlocks Level 2
    fireEvent.click(screen.getByTestId("gq-start-quiz-btn"));
    expect(await screen.findByTestId("gq-quiz-gate")).toBeInTheDocument();

    const questions = LEVEL_QUIZZES["typing-race:level-1"];
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const choice = i < 4 ? q.answer : (q.answer + 1) % 4;
      fireEvent.click(screen.getByTestId(`gq-quiz-option-${choice}`));
      fireEvent.click(screen.getByTestId(i < questions.length - 1 ? "gq-quiz-next" : "gq-quiz-finish"));
    }

    expect(await screen.findByTestId("gq-quiz-results")).toHaveTextContent("4/5 (80%)");
    expect(store.getState().gitquest.progress.levels["typing-race:level-2"].unlocked).toBe(true);

    // Verify persistence across simulated page reload
    const reloaded = storageAdapter.loadProgress();
    expect(reloaded.progress.levels["typing-race:level-1"].quizPassed).toBe(true);
    expect(reloaded.progress.levels["typing-race:level-2"].unlocked).toBe(true);
    expect(reloaded.player.xp).toBeGreaterThan(xpAfterFirstClear);
  });
});
