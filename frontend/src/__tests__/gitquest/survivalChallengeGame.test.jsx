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
import { SURVIVAL_LEVELS, LEVEL_QUIZZES } from "@/data/gitQuest";
import {
  computeRepoHealth,
  evaluateSurvivalWave,
  calculateSurvivalAccuracy,
} from "@/utils/gitQuest/survivalEngine";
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

describe("survivalEngine unit tests", () => {
  test("computes repository health from remaining lives", () => {
    expect(computeRepoHealth(3, 3)).toBe(100);
    expect(computeRepoHealth(2, 3)).toBe(67);
    expect(computeRepoHealth(1, 3)).toBe(33);
    expect(computeRepoHealth(0, 3)).toBe(0);
  });

  test("evaluates choice and command-order waves, life reduction, game-over, and accuracy", () => {
    const choiceWave = SURVIVAL_LEVELS["level-1"].waves[0];
    const orderWave = SURVIVAL_LEVELS["level-1"].waves[2];

    // Wrong choice reduces life and resets streak
    const wrong = evaluateSurvivalWave({
      wave: choiceWave,
      selectedOption: 0,
      priorStreak: 2,
      bestStreak: 2,
      livesLeft: 1,
      maxLives: 3,
      timeLeft: 100,
      timeLimitSec: 150,
    });
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.nextLives).toBe(0);
    expect(wrong.repoHealth).toBe(0);
    expect(wrong.isGameOver).toBe(true);
    expect(wrong.nextStreak).toBe(0);

    // Correct command-order wave increases streak & points
    const orderedOk = evaluateSurvivalWave({
      wave: orderWave,
      orderedItems: orderWave.correctOrder,
      priorStreak: 1,
      bestStreak: 1,
      livesLeft: 3,
      maxLives: 3,
      timeLeft: 150,
      timeLimitSec: 150,
    });
    expect(orderedOk.isCorrect).toBe(true);
    expect(orderedOk.nextStreak).toBe(2);
    expect(orderedOk.pointsEarned).toBe(130 + 35 + 45);
    expect(orderedOk.isGameOver).toBe(false);

    expect(calculateSurvivalAccuracy(4, 5)).toBe(80);
  });
});

describe("SurvivalChallengeGame gameplay & progression", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("triggers game over when all 3 lives are lost", async () => {
    const { store } = renderAt("/gitquest/survival/level-1");
    fireEvent.click(await screen.findByTestId("gq-sv-start-btn"));

    const waves = SURVIVAL_LEVELS["level-1"].waves;
    expect(screen.getByTestId("gq-sv-health")).toHaveTextContent("100%");

    // Wave 1 wrong -> 2 lives (67%)
    fireEvent.click(screen.getByTestId(`gq-sv-option-${(waves[0].answer + 1) % 4}`));
    expect(screen.getByTestId("gq-sv-health")).toHaveTextContent("67%");
    fireEvent.click(screen.getByTestId("gq-sv-next"));

    // Wave 2 wrong -> 1 life (33%)
    fireEvent.click(screen.getByTestId(`gq-sv-option-${(waves[1].answer + 1) % 4}`));
    expect(screen.getByTestId("gq-sv-health")).toHaveTextContent("33%");
    fireEvent.click(screen.getByTestId("gq-sv-next"));

    // Wave 3 (command-order) wrong order -> 0 lives -> Game Over
    const wrongOrder = [...waves[2].correctOrder].reverse();
    for (const cmd of wrongOrder) {
      const idx = waves[2].items.indexOf(cmd);
      fireEvent.click(screen.getByTestId(`gq-sv-pool-${idx}`));
    }
    fireEvent.click(screen.getByTestId("gq-sv-submit-order"));
    expect(screen.getByTestId("gq-sv-health")).toHaveTextContent("0%");
    fireEvent.click(screen.getByTestId("gq-sv-next"));

    expect(await screen.findByTestId("gq-sv-gameover")).toBeInTheDocument();
    expect(store.getState().gitquest.progress.levels["survival:level-1"].gameCompleted).toBe(false);
  });

  test("handles timer expiration as game over without completing level", () => {
    vi.useFakeTimers();
    const { store } = renderAt("/gitquest/survival/level-1");

    fireEvent.click(screen.getByTestId("gq-sv-start-btn"));
    expect(screen.getByTestId("gq-sv-timer")).toHaveTextContent("02:30");

    act(() => {
      vi.advanceTimersByTime(150000);
    });
    expect(screen.getByTestId("gq-sv-gameover")).toBeInTheDocument();
    expect(store.getState().gitquest.progress.levels["survival:level-1"].gameCompleted).toBe(false);
  });

  test("completes all waves including Boss, protects replay XP, unlocks Level 2 via quiz, and persists", async () => {
    const store = createTestStore();
    renderAt("/gitquest/survival/level-1", store);

    fireEvent.click(await screen.findByTestId("gq-sv-start-btn"));
    const waves = SURVIVAL_LEVELS["level-1"].waves;

    for (let w = 0; w < waves.length; w += 1) {
      const wave = waves[w];
      if (Array.isArray(wave.correctOrder)) {
        for (const cmd of wave.correctOrder) {
          const idx = wave.items.indexOf(cmd);
          fireEvent.click(screen.getByTestId(`gq-sv-pool-${idx}`));
        }
        fireEvent.click(screen.getByTestId("gq-sv-submit-order"));
      } else {
        fireEvent.click(screen.getByTestId(`gq-sv-option-${wave.answer}`));
      }
      expect(screen.getByTestId("gq-sv-feedback")).toHaveTextContent(/Wave Cleared!/);
      fireEvent.click(screen.getByTestId("gq-sv-next"));
    }

    expect(await screen.findByTestId("gq-sv-complete")).toBeInTheDocument();
    expect(screen.getByTestId("gq-sv-final-health")).toHaveTextContent("100%");
    expect(screen.getByTestId("gq-sv-accuracy")).toHaveTextContent("100%");

    if (screen.queryByTestId("gq-close-rewards")) {
      fireEvent.click(screen.getByTestId("gq-close-rewards"));
    }

    const xpAfterFirstClear = store.getState().gitquest.player.xp;
    expect(xpAfterFirstClear).toBeGreaterThan(0);

    // Replay -> 0 duplicate XP
    fireEvent.click(screen.getByTestId("gq-sv-retry"));
    for (let w = 0; w < waves.length; w += 1) {
      const wave = waves[w];
      if (Array.isArray(wave.correctOrder)) {
        for (const cmd of wave.correctOrder) {
          const idx = wave.items.indexOf(cmd);
          fireEvent.click(screen.getByTestId(`gq-sv-pool-${idx}`));
        }
        fireEvent.click(screen.getByTestId("gq-sv-submit-order"));
      } else {
        fireEvent.click(screen.getByTestId(`gq-sv-option-${wave.answer}`));
      }
      fireEvent.click(screen.getByTestId("gq-sv-next"));
    }
    if (screen.queryByTestId("gq-close-rewards")) {
      fireEvent.click(screen.getByTestId("gq-close-rewards"));
    }
    expect(store.getState().gitquest.player.xp).toBe(xpAfterFirstClear);

    // Pass Topic Quiz (4/5 = 80%) -> unlocks Level 2 and persists
    fireEvent.click(screen.getByTestId("gq-start-quiz-btn"));
    const questions = LEVEL_QUIZZES["survival:level-1"];
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const choice = i < 4 ? q.answer : (q.answer + 1) % 4;
      fireEvent.click(screen.getByTestId(`gq-quiz-option-${choice}`));
      fireEvent.click(screen.getByTestId(i < questions.length - 1 ? "gq-quiz-next" : "gq-quiz-finish"));
    }

    expect(await screen.findByTestId("gq-quiz-results")).toHaveTextContent("4/5 (80%)");
    expect(store.getState().gitquest.progress.levels["survival:level-2"].unlocked).toBe(true);
    expect(storageAdapter.loadProgress().progress.levels["survival:level-2"].unlocked).toBe(true);
  });
});
