import { useState } from "react";
import { useSelector } from "react-redux";
import {
  Flag,
  GraduationCap,
  Sparkles,
  Zap,
  Puzzle,
  SearchCode,
  ShieldCheck,
  Flame,
  Trophy,
  Lock,
  CheckCircle2,
} from "lucide-react";
import { selectUnlockedBadges, selectAchievementsList } from "@/features/gitquest/selectors";

const BADGE_ICONS = {
  Flag,
  GraduationCap,
  Sparkles,
  Zap,
  Puzzle,
  SearchCode,
  ShieldCheck,
  Flame,
  Trophy,
};

export default function BadgesAndAchievements() {
  const [tab, setTab] = useState("badges");
  const badges = useSelector(selectUnlockedBadges);
  const achievements = useSelector(selectAchievementsList);

  const unlockedBadgeCount = badges.filter((b) => b.unlocked).length;
  const unlockedAchCount = achievements.filter((a) => a.unlocked).length;

  return (
    <section aria-label="Badges and Achievements" data-testid="gq-rewards-section">
      <div className="gq-section-head">
        <div>
          <h2>Badges &amp; Achievements</h2>
          <p>
            {unlockedBadgeCount}/{badges.length} badges unlocked · {unlockedAchCount}/
            {achievements.length} achievements completed
          </p>
        </div>

        <div className="gq-tabs" role="tablist" aria-label="Reward categories">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "badges"}
            className={`gq-tab-btn ${tab === "badges" ? "active" : ""}`}
            onClick={() => setTab("badges")}
            data-testid="gq-tab-badges"
          >
            Badges ({unlockedBadgeCount}/{badges.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "achievements"}
            className={`gq-tab-btn ${tab === "achievements" ? "active" : ""}`}
            onClick={() => setTab("achievements")}
            data-testid="gq-tab-achievements"
          >
            Achievements ({unlockedAchCount}/{achievements.length})
          </button>
        </div>
      </div>

      {tab === "badges" ? (
        <div className="gq-badges-grid" role="tabpanel" data-testid="gq-badges-panel">
          {badges.map((badge) => {
            const Icon = BADGE_ICONS[badge.icon] || Trophy;
            return (
              <article
                key={badge.id}
                className={`gq-badge-card ${badge.unlocked ? "unlocked" : "locked"}`}
                data-testid={`gq-badge-${badge.id}`}
              >
                <div className="gq-badge-icon" aria-hidden="true">
                  {badge.unlocked ? <Icon size={20} /> : <Lock size={18} />}
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <strong>{badge.name}</strong>
                    {badge.unlocked && (
                      <CheckCircle2 size={14} className="gq-icon-green" aria-label="Unlocked" />
                    )}
                  </div>
                  <p className="muted-note" style={{ margin: "4px 0 0", fontSize: "0.85rem" }}>
                    {badge.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="gq-ach-list" role="tabpanel" data-testid="gq-achievements-panel">
          {achievements.map((ach) => (
            <article
              key={ach.id}
              className="gq-ach-card"
              data-testid={`gq-achievement-${ach.id}`}
            >
              <div className="gq-ach-top">
                <div>
                  <strong>{ach.name}</strong>
                  <p className="muted-note" style={{ margin: "4px 0 0", fontSize: "0.86rem" }}>
                    {ach.description}
                  </p>
                </div>
                <span className="gq-ach-reward">
                  +{ach.xpBonus} XP · +{ach.coinBonus} Coins
                </span>
              </div>
              <div
                className="bar"
                role="progressbar"
                aria-valuenow={ach.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${ach.name} progress`}
              >
                <div style={{ width: `${ach.percent}%` }} />
              </div>
              <div className="muted-note" style={{ display: "flex", justifyContent: "space-between" }}>
                <span>
                  {ach.progress} / {ach.target}
                </span>
                <span>{ach.unlocked ? "Completed" : `${ach.percent}%`}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
