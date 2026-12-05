import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Sparkles, Coins, Trophy, Award, X, ArrowUpCircle } from "lucide-react";
import { clearLastRewardEvent } from "@/features/gitquest/gitquestSlice";
import { selectLastRewardEvent } from "@/features/gitquest/selectors";

export default function RewardsSummaryModal() {
  const dispatch = useDispatch();
  const event = useSelector(selectLastRewardEvent);

  useEffect(() => {
    if (!event) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") dispatch(clearLastRewardEvent());
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [event, dispatch]);

  if (!event) return null;

  const hasNewRewards =
    event.xpEarned > 0 ||
    event.coinsEarned > 0 ||
    event.leveledUp ||
    event.newlyUnlockedBadges?.length > 0 ||
    event.newlyUnlockedAchievements?.length > 0;

  if (!hasNewRewards && !event.isReplay) return null;

  const close = () => dispatch(clearLastRewardEvent());

  let heading = "Progress Saved";
  if (event.type === "level_complete") {
    heading = event.isReplay ? "Replay Complete" : "Level Stage Complete!";
  } else if (event.type === "quiz_result") {
    heading = event.passed
      ? event.isReplay
        ? "Quiz Replay Complete"
        : "Quiz Passed!"
      : "Quiz Attempt Recorded";
  } else if (event.type === "daily_complete") {
    heading = event.alreadyCompletedToday ? "Already Completed Today" : "Daily Bonus Claimed!";
  }

  return (
    <div
      className="gq-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      data-testid="gq-rewards-modal"
    >
      <div
        className="gq-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gq-rewards-modal-title"
      >
        <div className="gq-modal-head">
          <div>
            <span className="eyebrow">
              <Sparkles size={13} aria-hidden="true" /> Rewards Summary
            </span>
            <h2 id="gq-rewards-modal-title" style={{ marginTop: 10 }}>
              {heading}
            </h2>
          </div>
          <button
            type="button"
            className="icon-round"
            aria-label="Close rewards summary"
            onClick={close}
            data-testid="gq-close-rewards"
          >
            <X size={18} />
          </button>
        </div>

        {event.isReplay && event.xpEarned === 0 && event.coinsEarned === 0 ? (
          <p className="muted-note" style={{ margin: 0 }}>
            Practice replay recorded (high scores updated if beaten). First-completion XP and coins
            are awarded once per level/quiz.
          </p>
        ) : (
          <div className="gq-reward-pills">
            <div className="gq-reward-pill">
              <Trophy size={18} className="gq-icon-blue" aria-hidden="true" />
              <span>+{event.xpEarned} XP</span>
            </div>
            <div className="gq-reward-pill">
              <Coins size={18} className="gq-icon-orange" aria-hidden="true" />
              <span>+{event.coinsEarned} Coins</span>
            </div>
          </div>
        )}

        {event.leveledUp && (
          <div className="feedback ok" data-testid="gq-level-up-banner">
            <ArrowUpCircle size={18} aria-hidden="true" />
            <span>
              Level Up! You reached <strong>Level {event.newPlayerLevel}: {event.newPlayerTitle}</strong>
            </span>
          </div>
        )}

        {event.newlyUnlockedBadges?.length > 0 && (
          <div>
            <strong style={{ fontSize: "0.9rem" }}>New Badges Unlocked</strong>
            <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
              {event.newlyUnlockedBadges.map((b) => (
                <div key={b.id} className="feedback ok">
                  <Award size={16} aria-hidden="true" />
                  <span>
                    <strong>{b.name}</strong> — {b.description}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {event.newlyUnlockedAchievements?.length > 0 && (
          <div>
            <strong style={{ fontSize: "0.9rem" }}>Achievements Completed</strong>
            <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
              {event.newlyUnlockedAchievements.map((a) => (
                <div key={a.id} className="feedback ok">
                  <Trophy size={16} aria-hidden="true" />
                  <span>
                    <strong>{a.name}</strong> (+{a.xpBonus} XP, +{a.coinBonus} Coins)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={close}>
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
