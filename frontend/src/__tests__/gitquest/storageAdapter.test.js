import {
  GITQUEST_STORAGE_KEY,
  LEGACY_REDUX_KEY,
  storageAdapter,
} from "@/utils/gitQuest/storageAdapter";
import { createInitialProgressionState } from "@/utils/gitQuest/progressionEngine";

describe("storageAdapter", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("saves and loads GitQuest progress cleanly", () => {
    const state = createInitialProgressionState();
    state.player.xp = 150;
    state.player.coins = 75;
    state.progress.levels["typing-race:level-2"].unlocked = true;

    storageAdapter.saveProgress(state);
    const loaded = storageAdapter.loadProgress();

    expect(loaded.player.xp).toBe(150);
    expect(loaded.player.level).toBe(2);
    expect(loaded.player.coins).toBe(75);
    expect(loaded.progress.levels["typing-race:level-2"].unlocked).toBe(true);
    expect(loaded.progress.levels["typing-race:level-1"].unlocked).toBe(true);
  });

  test("recovers gracefully from corrupted JSON in localStorage", () => {
    localStorage.setItem(GITQUEST_STORAGE_KEY, "{not-valid-json");
    const loaded = storageAdapter.loadProgress();
    expect(loaded.player.xp).toBe(0);
    expect(loaded.progress.levels["typing-race:level-1"].unlocked).toBe(true);
  });

  test("preserves legacy quiz results without deleting or mutating githelp-redux", () => {
    const legacy = {
      bookmarks: { items: [{ command: "git status", title: "Status", example: "git status" }] },
      learning: { level: "beginner", completedLessons: ["setup"] },
      quiz: {
        level: null,
        index: 0,
        answers: {},
        finished: false,
        results: { beginner: { score: 4, total: 4 } },
      },
    };
    localStorage.setItem(LEGACY_REDUX_KEY, JSON.stringify(legacy));

    const loaded = storageAdapter.loadProgress();
    expect(loaded.legacyQuizResults).toEqual({ beginner: { score: 4, total: 4 } });

    // Legacy storage remains completely intact
    expect(JSON.parse(localStorage.getItem(LEGACY_REDUX_KEY))).toEqual(legacy);
  });
});
