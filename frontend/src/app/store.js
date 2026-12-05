import { configureStore } from "@reduxjs/toolkit";
import bookmarksReducer from "@/features/bookmarks/bookmarksSlice";
import learningReducer from "@/features/learning/learningSlice";
import gitquestReducer from "@/features/gitquest/gitquestSlice";
import { loadJSON, saveJSON } from "@/utils/storage";
import { storageAdapter } from "@/utils/gitQuest/storageAdapter";

const KEY = "githelp-redux";

// Restore saved state, but only keep the parts we expect (safe against bad data).
function preload() {
  const saved = loadJSON(KEY, {});
  const out = {};
  if (Array.isArray(saved?.bookmarks?.items)) out.bookmarks = { items: saved.bookmarks.items };
  if (saved?.learning && Array.isArray(saved.learning.completedLessons)) out.learning = saved.learning;
  out.gitquest = { ...storageAdapter.loadProgress(), lastRewardEvent: null };
  return out;
}

export const store = configureStore({
  reducer: {
    bookmarks: bookmarksReducer,
    learning: learningReducer,
    gitquest: gitquestReducer,
  },
  preloadedState: preload(),
});

let prevGitQuest = store.getState().gitquest;
store.subscribe(() => {
  const state = store.getState();
  const existing = loadJSON(KEY, {});
  saveJSON(KEY, {
    bookmarks: state.bookmarks,
    learning: state.learning,
    ...(existing?.quiz ? { quiz: existing.quiz } : {}),
  });
  if (state.gitquest !== prevGitQuest) {
    prevGitQuest = state.gitquest;
    storageAdapter.saveProgress(state.gitquest);
  }
});
