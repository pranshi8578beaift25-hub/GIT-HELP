import { useSelector } from "react-redux";
import { Coins, Flame, Trophy } from "lucide-react";
import {
  selectPlayerStats,
  selectPlayerLevelInfo,
  selectDailyStreak,
  selectOverallProgress,
} from "@/features/gitquest/selectors";

export default function GitQuestHeader() {
  const player = useSelector(selectPlayerStats);
  const levelInfo = useSelector(selectPlayerLevelInfo);
  const streak = useSelector(selectDailyStreak);
  const overall = useSelector(selectOverallProgress);

  return (
    <section className="gq-header-card" aria-label="GitQuest player progress" data-testid="gq-header">
      <div className="gq-level-row">
        <div className="gq-level-badge" aria-label={`Level ${levelInfo.level}`}>
          L{levelInfo.level}
        </div>
        <div className="gq-level-meta">
          <div className="gq-level-title">
            <h2>{levelInfo.title}</h2>
            <span className="gq-xp-caption" data-testid="gq-xp-text">
              {player.xp} XP
              {levelInfo.nextLevelMinXp !== null ? ` / ${levelInfo.nextLevelMinXp} XP` : " (Max Level)"}
            </span>
          </div>
          <div
            className="bar"
            role="progressbar"
            aria-valuenow={levelInfo.percentToNext}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="XP progress to next level"
          >
            <div style={{ width: `${levelInfo.percentToNext}%` }} />
          </div>
          <span className="muted-note">
            {levelInfo.nextLevelMinXp !== null
              ? `${levelInfo.xpNeededForNext} XP until Level ${levelInfo.level + 1}`
              : "Highest rank achieved"}
          </span>
        </div>
      </div>

      <div className="gq-stats-strip">
        <div className="gq-stat-pill">
          <span className="gq-stat-val" data-testid="gq-coins-val">
            <Coins size={18} className="gq-icon-orange" aria-hidden="true" />
            {player.coins}
          </span>
          <span className="gq-stat-lbl">Coins earned</span>
        </div>

        <div className="gq-stat-pill">
          <span className="gq-stat-val" data-testid="gq-streak-val">
            <Flame size={18} className="gq-icon-orange" aria-hidden="true" />
            {streak.current}d
          </span>
          <span className="gq-stat-lbl">Daily streak (best {streak.best}d)</span>
        </div>

        <div className="gq-stat-pill">
          <span className="gq-stat-val" data-testid="gq-overall-val">
            <Trophy size={18} className="gq-icon-green" aria-hidden="true" />
            {overall.percent}%
          </span>
          <span className="gq-stat-lbl">
            {overall.quizzesPassed}/{overall.totalLevels} levels passed
          </span>
        </div>
      </div>
    </section>
  );
}
