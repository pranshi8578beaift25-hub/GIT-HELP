import { DAILY_CHALLENGES } from "@/data/gitQuest";
import {
  getLocalDateKey,
  daysBetweenLocalDates,
  selectDailyChallenge,
} from "@/utils/gitQuest/dailySelector";
import {
  createInitialProgressionState,
  applyDailyChallengeCompletion,
} from "@/utils/gitQuest/progressionEngine";

describe("dailySelector", () => {
  test("formats local dates as YYYY-MM-DD and computes day diffs", () => {
    const d1 = new Date(2026, 11, 5, 23, 50); // Dec 5 local
    const d2 = new Date(2026, 11, 6, 0, 10);  // Dec 6 local
    expect(getLocalDateKey(d1)).toBe("2026-12-05");
    expect(getLocalDateKey(d2)).toBe("2026-12-06");
    expect(daysBetweenLocalDates("2026-12-05", "2026-12-06")).toBe(1);
    expect(daysBetweenLocalDates("2026-12-05", "2026-12-08")).toBe(3);
  });

  test("returns the same challenge on same-day reload and avoids repeats across pool", () => {
    const first = selectDailyChallenge({
      dateKey: "2026-12-06",
      pool: DAILY_CHALLENGES,
      usedChallengeIds: [],
    });
    expect(first.challenge).toBeTruthy();

    const reloadSameDay = selectDailyChallenge({
      dateKey: "2026-12-06",
      pool: DAILY_CHALLENGES,
      usedChallengeIds: [first.challenge.id],
      activeDate: "2026-12-06",
      activeChallengeId: first.challenge.id,
    });
    expect(reloadSameDay.challenge.id).toBe(first.challenge.id);

    // Exhaust pool without repeats
    const seen = new Set();
    let used = [];
    for (let i = 0; i < DAILY_CHALLENGES.length; i += 1) {
      const dateKey = `2026-12-${String(i + 1).padStart(2, "0")}`;
      const picked = selectDailyChallenge({
        dateKey,
        pool: DAILY_CHALLENGES,
        usedChallengeIds: used,
      });
      expect(seen.has(picked.challenge.id)).toBe(false);
      seen.add(picked.challenge.id);
      used = [...picked.nextUsedIds, picked.challenge.id];
    }
    expect(seen.size).toBe(DAILY_CHALLENGES.length);

    // Once exhausted, cycle resets and avoids immediate back-to-back repeat
    const afterExhaust = selectDailyChallenge({
      dateKey: "2026-12-20",
      pool: DAILY_CHALLENGES,
      usedChallengeIds: used,
    });
    expect(afterExhaust.cycleReset).toBe(true);
    expect(afterExhaust.challenge.id).not.toBe(used[used.length - 1]);
  });

  test("maintains consecutive local streaks, resets on missed day, and prevents same-day duplicate rewards", () => {
    let state = createInitialProgressionState();

    // Day 1
    const day1 = applyDailyChallengeCompletion(state, {
      challengeId: "daily-01",
      date: new Date(2026, 11, 6),
    });
    state = day1.state;
    expect(state.streak).toEqual({
      current: 1,
      best: 1,
      lastCompletedDate: "2026-12-06",
    });

    // Duplicate on Day 1 -> 0 XP/coins
    const dupDay1 = applyDailyChallengeCompletion(state, {
      challengeId: "daily-01",
      date: new Date(2026, 11, 6),
    });
    expect(dupDay1.rewardEvent.alreadyCompletedToday).toBe(true);
    expect(dupDay1.rewardEvent.xpEarned).toBe(0);
    expect(dupDay1.rewardEvent.coinsEarned).toBe(0);

    // Consecutive Day 2 -> streak increments to 2
    const day2 = applyDailyChallengeCompletion(state, {
      challengeId: "daily-02",
      date: new Date(2026, 11, 7),
    });
    state = day2.state;
    expect(state.streak).toEqual({
      current: 2,
      best: 2,
      lastCompletedDate: "2026-12-07",
    });

    // Skip Day 3, complete on Day 4 -> current resets to 1, best remains 2
    const day4 = applyDailyChallengeCompletion(state, {
      challengeId: "daily-03",
      date: new Date(2026, 11, 9),
    });
    state = day4.state;
    expect(state.streak).toEqual({
      current: 1,
      best: 2,
      lastCompletedDate: "2026-12-09",
    });
  });
});
