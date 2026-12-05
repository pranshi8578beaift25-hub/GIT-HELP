import { render, screen, fireEvent, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { vi } from "vitest";
import bookmarksReducer from "@/features/bookmarks/bookmarksSlice";
import learningReducer from "@/features/learning/learningSlice";
import quizReducer from "@/features/quiz/quizSlice";
import gitquestReducer from "@/features/gitquest/gitquestSlice";
import { ThemeProvider } from "@/context/ThemeContext";
import { PreferencesProvider } from "@/context/PreferencesContext";
import { WORD_MATCH_LEVELS, LEVEL_QUIZZES } from "@/data/gitQuest";
import {
  shuffleItems,
  evaluateRoundMatches,
  calculateMatchAccuracy,
} from "@/utils/gitQuest/wordMatchEngine";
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

describe("wordMatchEngine unit tests", () => {
  test("shuffles deterministically without keeping identical order", () => {
    const pairs = WORD_MATCH_LEVELS["level-1"].rounds[0].pairs;
    const s1 = shuffleItems(pairs, "seed-a");
    const s2 = shuffleItems(pairs, "seed-a");
    expect(s1).toEqual(s2);
    expect(s1).toHaveLength(pairs.length);
    expect(s1.every((p, idx) => p.id === pairs[idx].id)).toBe(false);
  });

  test("evaluates correct and incorrect pairs, combos, and accuracy", () => {
    const pairs = WORD_MATCH_LEVELS["level-1"].rounds[0].pairs;

    const badAssignments = {
      [pairs[0].id]: pairs[1].id,
      [pairs[1].id]: pairs[0].id,
      [pairs[2].id]: pairs[2].id,
      [pairs[3].id]: pairs[3].id,
    };
    const badRes = evaluateRoundMatches({
      pairs,
      assignments: badAssignments,
      priorCombo: 1,
      bestCombo: 1,
      timeLeft: 60,
      roundTimeSec: 90,
    });
    expect(badRes.allCorrect).toBe(false);
    expect(badRes.incorrectPairIds).toHaveLength(2);
    expect(badRes.nextCombo).toBe(0);
    expect(badRes.roundPoints).toBe(0);

    const goodAssignments = Object.fromEntries(pairs.map((p) => [p.id, p.id]));
    const goodRes = evaluateRoundMatches({
      pairs,
      assignments: goodAssignments,
      priorCombo: 1,
      bestCombo: 1,
      timeLeft: 90,
      roundTimeSec: 90,
    });
    expect(goodRes.allCorrect).toBe(true);
    expect(goodRes.nextCombo).toBe(2);
    expect(goodRes.nextBestCombo).toBe(2);
    expect(goodRes.roundPoints).toBeGreaterThan(200);

    expect(calculateMatchAccuracy(6, 8)).toBe(75);
  });
});

describe("WordMatchGame interactions & progression", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("handles timer expiration without completing level", () => {
    vi.useFakeTimers();
    const { store } = renderAt("/gitquest/word-match/level-1");

    fireEvent.click(screen.getByTestId("gq-wm-start-btn"));
    expect(screen.getByTestId("gq-wm-arena")).toBeInTheDocument();
    expect(screen.getByTestId("gq-wm-timer")).toHaveTextContent("01:30");

    act(() => {
      vi.advanceTimersByTime(90000);
    });
    expect(screen.getByTestId("gq-wm-timeout")).toBeInTheDocument();
    expect(store.getState().gitquest.progress.levels["word-match:level-1"].gameCompleted).toBe(false);
  });

  test("supports drag-and-drop, click-to-match, mistake correction, multi-round completion, quiz unlock, and replay protection", async () => {
    const store = createTestStore();
    renderAt("/gitquest/word-match/level-1", store);

    fireEvent.click(await screen.findByTestId("gq-wm-start-btn"));
    const rounds = WORD_MATCH_LEVELS["level-1"].rounds;

    // Round 1: intentionally mismatch first two pairs via drag-and-drop and click-to-match
    const r1Pairs = rounds[0].pairs;
    const dataTransfer = {
      data: {},
      setData(k, v) { this.data[k] = v; },
      getData(k) { return this.data[k]; },
    };

    // Drag cmd 0 onto slot 1 (wrong)
    fireEvent.dragStart(screen.getByTestId(`gq-wm-cmd-${r1Pairs[0].id}`), { dataTransfer });
    fireEvent.dragOver(screen.getByTestId(`gq-wm-slot-${r1Pairs[1].id}`));
    fireEvent.drop(screen.getByTestId(`gq-wm-slot-${r1Pairs[1].id}`), { dataTransfer });

    // Click-to-match cmd 1 onto slot 0 (wrong)
    fireEvent.click(screen.getByTestId(`gq-wm-cmd-${r1Pairs[1].id}`));
    fireEvent.click(screen.getByTestId(`gq-wm-meaning-${r1Pairs[0].id}`));

    // Pair 2 & 3 correctly via click-to-match
    fireEvent.click(screen.getByTestId(`gq-wm-cmd-${r1Pairs[2].id}`));
    fireEvent.click(screen.getByTestId(`gq-wm-meaning-${r1Pairs[2].id}`));
    fireEvent.click(screen.getByTestId(`gq-wm-cmd-${r1Pairs[3].id}`));
    fireEvent.click(screen.getByTestId(`gq-wm-meaning-${r1Pairs[3].id}`));

    fireEvent.click(screen.getByTestId("gq-wm-check"));
    expect(screen.getByTestId("gq-wm-feedback")).toHaveTextContent(/2 mismatch/);
    expect(screen.getByTestId("gq-wm-combo")).toHaveTextContent("0x");

    // Correct mistakes using unpair + reassign
    fireEvent.click(screen.getByTestId(`gq-wm-unpair-${r1Pairs[0].id}`));
    fireEvent.click(screen.getByTestId(`gq-wm-unpair-${r1Pairs[1].id}`));
    fireEvent.click(screen.getByTestId(`gq-wm-cmd-${r1Pairs[0].id}`));
    fireEvent.click(screen.getByTestId(`gq-wm-meaning-${r1Pairs[0].id}`));
    fireEvent.click(screen.getByTestId(`gq-wm-cmd-${r1Pairs[1].id}`));
    fireEvent.click(screen.getByTestId(`gq-wm-meaning-${r1Pairs[1].id}`));

    fireEvent.click(screen.getByTestId("gq-wm-check"));
    expect(screen.getByTestId("gq-wm-feedback")).toHaveTextContent(/Round cleared!/);
    expect(screen.getByTestId("gq-wm-combo")).toHaveTextContent("1x");
    fireEvent.click(screen.getByTestId("gq-wm-next"));

    // Round 2: match all correctly
    const r2Pairs = rounds[1].pairs;
    for (const pair of r2Pairs) {
      fireEvent.click(screen.getByTestId(`gq-wm-cmd-${pair.id}`));
      fireEvent.click(screen.getByTestId(`gq-wm-meaning-${pair.id}`));
    }
    fireEvent.click(screen.getByTestId("gq-wm-check"));
    expect(screen.getByTestId("gq-wm-combo")).toHaveTextContent("2x");
    fireEvent.click(screen.getByTestId("gq-wm-next"));

    // Level complete
    expect(await screen.findByTestId("gq-wm-complete")).toBeInTheDocument();
    expect(Number(screen.getByTestId("gq-wm-final-score").textContent)).toBeGreaterThan(400);

    if (screen.queryByTestId("gq-close-rewards")) {
      fireEvent.click(screen.getByTestId("gq-close-rewards"));
    }

    const xpAfterClear = store.getState().gitquest.player.xp;
    expect(xpAfterClear).toBeGreaterThan(0);

    // Replay -> 0 duplicate XP
    fireEvent.click(screen.getByTestId("gq-wm-retry"));
    for (let r = 0; r < rounds.length; r += 1) {
      for (const pair of rounds[r].pairs) {
        fireEvent.click(screen.getByTestId(`gq-wm-cmd-${pair.id}`));
        fireEvent.click(screen.getByTestId(`gq-wm-meaning-${pair.id}`));
      }
      fireEvent.click(screen.getByTestId("gq-wm-check"));
      fireEvent.click(screen.getByTestId("gq-wm-next"));
    }
    if (screen.queryByTestId("gq-close-rewards")) {
      fireEvent.click(screen.getByTestId("gq-close-rewards"));
    }
    expect(store.getState().gitquest.player.xp).toBe(xpAfterClear);

    // Start & pass topic quiz (4/5 = 80%) -> unlocks Level 2 and persists
    fireEvent.click(screen.getByTestId("gq-start-quiz-btn"));
    const questions = LEVEL_QUIZZES["word-match:level-1"];
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const choice = i < 4 ? q.answer : (q.answer + 1) % 4;
      fireEvent.click(screen.getByTestId(`gq-quiz-option-${choice}`));
      fireEvent.click(screen.getByTestId(i < questions.length - 1 ? "gq-quiz-next" : "gq-quiz-finish"));
    }

    expect(await screen.findByTestId("gq-quiz-results")).toHaveTextContent("4/5 (80%)");
    expect(store.getState().gitquest.progress.levels["word-match:level-2"].unlocked).toBe(true);
    expect(storageAdapter.loadProgress().progress.levels["word-match:level-2"].unlocked).toBe(true);
  });

  test("supports keyboard-accessible selection, pairing, and Escape deselection", async () => {
    const user = userEvent.setup();
    renderAt("/gitquest/word-match/level-1");

    await user.click(await screen.findByTestId("gq-wm-start-btn"));
    const firstPair = WORD_MATCH_LEVELS["level-1"].rounds[0].pairs[0];
    const cmdBtn = screen.getByTestId(`gq-wm-cmd-${firstPair.id}`);
    const meaningBtn = screen.getByTestId(`gq-wm-meaning-${firstPair.id}`);

    cmdBtn.focus();
    await user.keyboard("{Enter}");
    expect(cmdBtn).toHaveAttribute("aria-pressed", "true");

    // Escape clears selection
    await user.keyboard("{Escape}");
    expect(cmdBtn).toHaveAttribute("aria-pressed", "false");

    // Select via Space and pair via Enter on meaning button
    cmdBtn.focus();
    await user.keyboard(" ");
    meaningBtn.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByTestId(`gq-wm-assigned-${firstPair.id}`)).toHaveTextContent(firstPair.command);
  });
});
