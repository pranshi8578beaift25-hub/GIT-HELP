import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Keyboard,
  Puzzle,
  SearchCode,
  ShieldAlert,
  CalendarCheck,
  ArrowRight,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { selectGameSummary, selectTodayDailyChallenge } from "@/features/gitquest/selectors";

const ICON_MAP = {
  Keyboard,
  Puzzle,
  SearchCode,
  ShieldAlert,
  CalendarCheck,
};

export default function GameModeCard({ game }) {
  const summary = useSelector(selectGameSummary(game.id));
  const daily = useSelector(selectTodayDailyChallenge);
  const Icon = ICON_MAP[game.icon] || Puzzle;
  const isDaily = game.isOptionalBonus;

  const isAllComplete = !isDaily && summary.total > 0 && summary.quizzesPassed === summary.total;

  let statusLabel = "Ready";
  let statusClass = "";
  if (isDaily) {
    statusLabel = daily.completedToday ? "Completed Today" : "Optional Bonus";
    statusClass = daily.completedToday ? "done" : "bonus";
  } else if (isAllComplete) {
    statusLabel = "Mastered";
    statusClass = "done";
  } else if (summary.quizzesPassed > 0) {
    statusLabel = `${summary.quizzesPassed}/${summary.total} Passed`;
  }

  let ctaLabel = "Explore Levels";
  if (isDaily) {
    ctaLabel = daily.completedToday ? "View Today's Bonus" : "Play Daily Bonus";
  } else if (isAllComplete) {
    ctaLabel = "Replay Levels";
  } else if (summary.completed > 0 || summary.quizzesPassed > 0) {
    ctaLabel = "Continue";
  }

  return (
    <article
      className={`gq-mode-card ${isDaily ? "gq-mode-daily" : ""}`}
      data-testid={`gq-mode-card-${game.id}`}
    >
      <div className="gq-mode-top">
        <div className={`gq-mode-icon ${game.accentColor}`} aria-hidden="true">
          <Icon size={24} />
        </div>
        <span className={`gq-status-tag ${statusClass}`}>
          {statusClass === "done" && <CheckCircle2 size={13} aria-hidden="true" />}
          {isDaily && !daily.completedToday && <Sparkles size={13} aria-hidden="true" />}
          {statusLabel}
        </span>
      </div>

      <div>
        <h3>{game.title}</h3>
        <p className="gq-mode-desc" style={{ marginTop: 6 }}>
          {game.description}
        </p>
      </div>

      {!isDaily ? (
        <div>
          <div
            className="bar"
            role="progressbar"
            aria-valuenow={summary.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${game.title} completion`}
          >
            <div style={{ width: `${summary.percent}%` }} />
          </div>
          <div className="gq-mode-foot">
            <span className="muted-note">
              {summary.quizzesPassed} of {summary.total} levels passed ({summary.percent}%)
            </span>
            <Link
              to={`/gitquest/${game.id}`}
              className="btn btn-primary btn-sm"
              data-testid={`gq-enter-${game.id}`}
            >
              {ctaLabel} <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="gq-mode-foot">
          <span className="muted-note">
            Today: <strong>{daily.challenge?.title || "Daily Challenge"}</strong> ·{" "}
            {daily.totalCompleted} total completed · Does not block main progression
          </span>
          <Link
            to="/gitquest/daily"
            className="btn btn-accent btn-sm"
            data-testid="gq-enter-daily"
          >
            {ctaLabel} <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      )}
    </article>
  );
}
