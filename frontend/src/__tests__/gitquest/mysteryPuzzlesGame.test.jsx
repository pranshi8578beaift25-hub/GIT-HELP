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
import { MYSTERY_PUZZLES_LEVELS, LEVEL_QUIZZES } from "@/data/gitQuest";
import {
  evaluateMysteryAnswer,
  calculateMysteryAccuracy,
} from "@/utils/gitQuest/mysteryPuzzlesEngine";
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

describe("mysteryPuzzlesEngine unit tests", () => {
  test("evaluates correct and incorrect answers, streaks, hints, and accuracy", () => {
    const puzzle = MYSTERY_PUZZLES_LEVELS["level-1"].cases[0];

    const ok = evaluateMysteryAnswer({
      selectedIndex: puzzle.answer,
      puzzle,
      priorStreak: 1,
      bestStreak: 1,
      hintsUsedCount: 1,
      timeLeft: 150,
      timeLimitSec: 150,
    });
    expect(ok.isCorrect).toBe(true);
    expect(ok.nextStreak).toBe(2);
    expect(ok.nextBestStreak).toBe(2);
    expect(ok.pointsEarned).toBe(120 + 30 + 40 - 15);

    const bad = evaluateMysteryAnswer({
      selectedIndex: (puzzle.answer + 1) % 4,
      puzzle,
      priorStreak: 2,
      bestStreak: 2,
      hintsUsedCount: 0,
      timeLeft: 100,
      timeLimitSec: 150,
    });
    expect(bad.isCorrect).toBe(false);
    expect(bad.nextStreak).toBe(0);
    expect(bad.nextBestStreak).toBe(2);
    expect(bad.pointsEarned).toBe(0);

    expect(calculateMysteryAccuracy(3, 4)).toBe(75);
  });
});

describe("MysteryPuzzlesGame gameplay & progression", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("handles timer countdown and expiration without completing level", () => {
    vi.useFakeTimers();
    const { store } = renderAt("/gitquest/mystery-puzzles/level-1");

    fireEvent.click(screen.getByTestId("gq-mp-start-btn"));
    expect(screen.getByTestId("gq-mp-arena")).toBeInTheDocument();
    expect(screen.getByTestId("gq-mp-timer")).toHaveTextContent("02:30");

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId("gq-mp-timer")).toHaveTextContent("02:25");

    act(() => {
      vi.advanceTimersByTime(145000);
    });
    expect(screen.getByTestId("gq-mp-timeout")).toBeInTheDocument();
    expect(store.getState().gitquest.progress.levels["mystery-puzzles:level-1"].gameCompleted).toBe(
      false,
    );
  });

  test("renders scenarios, handles right/wrong answers, hints, explanations, replay protection, quiz unlock, and persistence", async () => {
    const store = createTestStore();
    renderAt("/gitquest/mystery-puzzles/level-1", store);

    fireEvent.click(await screen.findByTestId("gq-mp-start-btn"));
    expect(screen.getByTestId("gq-mp-arena")).toBeInTheDocument();

    const cases = MYSTERY_PUZZLES_LEVELS["level-1"].cases;

    // Case 1: reveal a hint, then answer WRONG -> explanation shown, streak 0
    expect(screen.getByTestId("gq-mp-case-title")).toHaveTextContent(cases[0].title);
    expect(screen.getByTestId("gq-mp-terminal")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("gq-mp-hint-btn"));
    expect(screen.getByTestId("gq-mp-hints")).toHaveTextContent(cases[0].hints[0].slice(0, 20));

    const wrongIdx = (cases[0].answer + 1) % 4;
    fireEvent.click(screen.getByTestId(`gq-mp-option-${wrongIdx}`));
    expect(screen.getByTestId("gq-mp-feedback")).toHaveTextContent(/Not quite/);
    expect(screen.getByTestId("gq-mp-feedback")).toHaveTextContent(cases[0].explanation.slice(0, 25));
    expect(screen.getByTestId("gq-mp-streak")).toHaveTextContent("0");
    fireEvent.click(screen.getByTestId("gq-mp-next"));

    // Remaining cases: answer correctly -> score & streak increase
    for (let i = 1; i < cases.length; i += 1) {
      fireEvent.click(screen.getByTestId(`gq-mp-option-${cases[i].answer}`));
      expect(screen.getByTestId("gq-mp-feedback")).toHaveTextContent(/Case Solved!/);
      expect(screen.getByTestId("gq-mp-feedback")).toHaveTextContent(cases[i].explanation.slice(0, 20));
      expect(screen.getByTestId("gq-mp-streak")).toHaveTextContent(String(i));
      fireEvent.click(screen.getByTestId("gq-mp-next"));
    }

    // Completion screen: 3/4 = 75% accuracy
    expect(await screen.findByTestId("gq-mp-complete")).toBeInTheDocument();
    expect(screen.getByTestId("gq-mp-accuracy")).toHaveTextContent("75%");
    const firstScore = Number(screen.getByTestId("gq-mp-final-score").textContent);
    expect(firstScore).toBeGreaterThan(300);

    if (screen.queryByTestId("gq-close-rewards")) {
      fireEvent.click(screen.getByTestId("gq-close-rewards"));
    }

    const xpAfterFirstClear = store.getState().gitquest.player.xp;
    expect(xpAfterFirstClear).toBeGreaterThan(0);

    // Replay Level 1 -> 100% accuracy, higher best score, but 0 duplicate XP
    fireEvent.click(screen.getByTestId("gq-mp-retry"));
    for (let i = 0; i < cases.length; i += 1) {
      fireEvent.click(screen.getByTestId(`gq-mp-option-${cases[i].answer}`));
      fireEvent.click(screen.getByTestId("gq-mp-next"));
    }
    if (screen.queryByTestId("gq-close-rewards")) {
      fireEvent.click(screen.getByTestId("gq-close-rewards"));
    }
    expect(screen.getByTestId("gq-mp-accuracy")).toHaveTextContent("100%");
    expect(store.getState().gitquest.player.xp).toBe(xpAfterFirstClear);
    expect(store.getState().gitquest.progress.levels["mystery-puzzles:level-1"].bestGameScore).toBeGreaterThan(
      firstScore,
    );

    // Pass Topic Quiz (4/5 = 80%) -> unlocks Level 2 and persists
    fireEvent.click(screen.getByTestId("gq-start-quiz-btn"));
    const questions = LEVEL_QUIZZES["mystery-puzzles:level-1"];
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const choice = i < 4 ? q.answer : (q.answer + 1) % 4;
      fireEvent.click(screen.getByTestId(`gq-quiz-option-${choice}`));
      fireEvent.click(screen.getByTestId(i < questions.length - 1 ? "gq-quiz-next" : "gq-quiz-finish"));
    }

    expect(await screen.findByTestId("gq-quiz-results")).toHaveTextContent("4/5 (80%)");
    expect(store.getState().gitquest.progress.levels["mystery-puzzles:level-2"].unlocked).toBe(true);
    expect(storageAdapter.loadProgress().progress.levels["mystery-puzzles:level-2"].unlocked).toBe(
      true,
    );
  });
});
