import { render, screen, fireEvent } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import bookmarksReducer from "@/features/bookmarks/bookmarksSlice";
import learningReducer from "@/features/learning/learningSlice";
import quizReducer from "@/features/quiz/quizSlice";
import gitquestReducer, { completeGameLevel, resetGitQuestProgress } from "@/features/gitquest/gitquestSlice";
import { ThemeProvider } from "@/context/ThemeContext";
import { PreferencesProvider } from "@/context/PreferencesContext";
import { LEVEL_QUIZZES } from "@/data/gitQuest";
import App from "@/App";

function createTestStore() {
  return configureStore({
    reducer: {
      bookmarks: bookmarksReducer,
      learning: learningReducer,
      quiz: quizReducer,
      gitquest: gitquestReducer,
    },
  });
}

function renderGitQuestAt(path, testStore = createTestStore()) {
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

describe("GitQuest Hub, Level Progression & Integrated Quiz Gate", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.dataset.theme = "light";
  });

  test("renders GitQuest hub with header stats, 5 game cards, and badges/achievements tabs", async () => {
    renderGitQuestAt("/gitquest");

    expect(await screen.findByTestId("gitquest-page")).toBeInTheDocument();
    expect(screen.getByTestId("gq-header")).toBeInTheDocument();
    expect(screen.getByTestId("gq-xp-text")).toHaveTextContent("0 XP");
    expect(screen.getByTestId("gq-coins-val")).toHaveTextContent("0");
    expect(screen.getByTestId("gq-streak-val")).toHaveTextContent("0d");
    expect(screen.getByTestId("gq-overall-val")).toHaveTextContent("0%");

    // 5 game mode cards
    expect(screen.getByTestId("gq-mode-card-typing-race")).toBeInTheDocument();
    expect(screen.getByTestId("gq-mode-card-word-match")).toBeInTheDocument();
    expect(screen.getByTestId("gq-mode-card-mystery-puzzles")).toBeInTheDocument();
    expect(screen.getByTestId("gq-mode-card-survival")).toBeInTheDocument();
    expect(screen.getByTestId("gq-mode-card-daily")).toBeInTheDocument();

    // Badges & Achievements toggle
    expect(screen.getByTestId("gq-badges-panel")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("gq-tab-achievements"));
    expect(screen.getByTestId("gq-achievements-panel")).toBeInTheDocument();
  });

  test("shows 3 levels with locked protection and blocks direct URL to locked level", async () => {
    renderGitQuestAt("/gitquest/typing-race");

    expect(await screen.findByTestId("gq-level-selector-typing-race")).toBeInTheDocument();
    expect(screen.getByTestId("gq-play-level-1")).toBeEnabled();
    expect(screen.getByTestId("gq-play-level-2")).toBeDisabled();
    expect(screen.getByTestId("gq-play-level-3")).toBeDisabled();

    // Direct navigation to locked level-2 shows locked state
    renderGitQuestAt("/gitquest/typing-race/level-2");
    expect(await screen.findByTestId("gq-locked-level")).toBeInTheDocument();
  });

  test("completes stage -> fails quiz (3/5) -> retries -> passes (4/5 = 80%) -> unlocks level 2 without duplicate rewards", async () => {
    const store = createTestStore();
    store.dispatch(resetGitQuestProgress());
    store.dispatch(completeGameLevel({ gameId: "survival", levelId: "level-1", score: 100 }));
    renderGitQuestAt("/gitquest/survival/level-1?view=quiz", store);

    if (screen.queryByTestId("gq-close-rewards")) {
      fireEvent.click(screen.getByTestId("gq-close-rewards"));
    }

    const xpAfterStage = store.getState().gitquest.player.xp;
    expect(xpAfterStage).toBeGreaterThan(0);

    // Quiz gate opens
    expect(await screen.findByTestId("gq-quiz-gate")).toBeInTheDocument();
    expect(screen.getByTestId("gq-quiz-requirement")).toHaveTextContent("4 / 5 (80%)");

    const questions = LEVEL_QUIZZES["survival:level-1"];

    // Attempt 1: answer only 3 correctly (fail)
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const choice = i < 3 ? q.answer : (q.answer + 1) % 4;
      fireEvent.click(screen.getByTestId(`gq-quiz-option-${choice}`));
      expect(screen.getByTestId("gq-quiz-feedback")).toHaveTextContent(q.explanation.slice(0, 20));
      fireEvent.click(screen.getByTestId(i < questions.length - 1 ? "gq-quiz-next" : "gq-quiz-finish"));
    }

    expect(await screen.findByTestId("gq-quiz-results")).toHaveTextContent("3/5 (60%)");
    expect(store.getState().gitquest.progress.levels["survival:level-2"].unlocked).toBe(false);
    expect(screen.queryByTestId("gq-next-level-btn")).not.toBeInTheDocument();

    // Retry and pass with 4/5 (80%)
    fireEvent.click(screen.getByTestId("gq-quiz-retry"));
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const choice = i < 4 ? q.answer : (q.answer + 1) % 4;
      fireEvent.click(screen.getByTestId(`gq-quiz-option-${choice}`));
      fireEvent.click(screen.getByTestId(i < questions.length - 1 ? "gq-quiz-next" : "gq-quiz-finish"));
    }

    expect(await screen.findByTestId("gq-quiz-results")).toHaveTextContent("4/5 (80%)");
    expect(store.getState().gitquest.progress.levels["survival:level-2"].unlocked).toBe(true);
    expect(screen.getByTestId("gq-next-level-btn")).toBeInTheDocument();

    if (screen.queryByTestId("gq-close-rewards")) {
      fireEvent.click(screen.getByTestId("gq-close-rewards"));
    }

    const xpAfterFirstPass = store.getState().gitquest.player.xp;
    expect(xpAfterFirstPass).toBeGreaterThan(xpAfterStage);

    // Retry and pass again with 4/5 -> no duplicate XP rewards
    fireEvent.click(screen.getByTestId("gq-quiz-retry"));
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const choice = i < 4 ? q.answer : (q.answer + 1) % 4;
      fireEvent.click(screen.getByTestId(`gq-quiz-option-${choice}`));
      fireEvent.click(screen.getByTestId(i < questions.length - 1 ? "gq-quiz-next" : "gq-quiz-finish"));
    }
    expect(store.getState().gitquest.player.xp).toBe(xpAfterFirstPass);
  });

  test("renders cleanly in dark theme as well as light theme", async () => {
    localStorage.setItem("githelp-theme", JSON.stringify("dark"));
    renderGitQuestAt("/gitquest");
    expect(await screen.findByTestId("gitquest-page")).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});
