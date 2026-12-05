import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Lock, CheckCircle2, Play, RotateCcw, ClipboardCheck, ArrowLeft } from "lucide-react";
import { selectGameLevelsWithProgress } from "@/features/gitquest/selectors";
import { QUIZ_PASS_CONFIG } from "@/data/gitQuest";

export default function LevelSelector({ game, onStartLevel, onStartQuiz }) {
  const levels = useSelector(selectGameLevelsWithProgress(game.id));

  return (
    <section aria-label={`${game.title} levels`} data-testid={`gq-level-selector-${game.id}`}>
      <div className="gq-section-head">
        <div>
          <span className="eyebrow">{game.title}</span>
          <h1 style={{ marginTop: 12 }}>Choose a level</h1>
          <p>{game.subtitle}</p>
        </div>
        <Link to="/gitquest" className="btn btn-ghost btn-sm">
          <ArrowLeft size={15} aria-hidden="true" /> All game modes
        </Link>
      </div>

      <div className="gq-levels-list">
        {levels.map((lvl) => {
          const { unlocked, gameCompleted, quizPassed, bestGameScore, bestQuizScore, bestQuizPercent } =
            lvl.status;
          const cardStateClass = !unlocked
            ? "is-locked"
            : quizPassed
              ? "is-completed"
              : "is-unlocked";

          let quizLabel = "Locked";
          if (unlocked && !gameCompleted) quizLabel = "Complete level to unlock quiz";
          else if (gameCompleted && !quizPassed)
            quizLabel = `Quiz pending (${QUIZ_PASS_CONFIG.minCorrectToPass}/${QUIZ_PASS_CONFIG.questionsPerQuiz} required)`;
          else if (quizPassed)
            quizLabel = `Quiz passed (${bestQuizScore}/${QUIZ_PASS_CONFIG.questionsPerQuiz} · ${bestQuizPercent}%)`;

          return (
            <article
              key={lvl.id}
              className={`gq-level-card ${cardStateClass}`}
              data-testid={`gq-level-card-${lvl.id}`}
            >
              <div className="gq-level-num" aria-hidden="true">
                {!unlocked ? <Lock size={20} /> : quizPassed ? <CheckCircle2 size={22} /> : `0${lvl.levelNumber}`}
              </div>

              <div className="gq-level-info">
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span className="cmd-cat">{lvl.difficulty}</span>
                  <span className="muted-note">· {lvl.topic}</span>
                </div>
                <h3 style={{ marginTop: 4 }}>{lvl.title}</h3>
                <p className="muted-note" style={{ margin: "4px 0 0" }}>
                  {lvl.description}
                </p>

                <div className="gq-level-meta-row">
                  <span>
                    Status:{" "}
                    <strong>
                      {!unlocked ? "Locked" : quizPassed ? "Completed" : gameCompleted ? "Quiz Ready" : "Unlocked"}
                    </strong>
                  </span>
                  {unlocked && (
                    <>
                      <span>· Best game score: <strong>{bestGameScore}</strong></span>
                      <span>· {quizLabel}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="gq-level-actions">
                {!unlocked ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled
                    aria-disabled="true"
                    data-testid={`gq-play-${lvl.id}`}
                  >
                    <Lock size={14} aria-hidden="true" /> Locked
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className={`btn ${quizPassed ? "btn-ghost" : "btn-primary"} btn-sm`}
                      onClick={() => onStartLevel(lvl.id)}
                      data-testid={`gq-play-${lvl.id}`}
                    >
                      {gameCompleted ? (
                        <>
                          <RotateCcw size={14} aria-hidden="true" /> Replay Level
                        </>
                      ) : (
                        <>
                          <Play size={14} aria-hidden="true" /> Play Level
                        </>
                      )}
                    </button>

                    {gameCompleted && (
                      <button
                        type="button"
                        className={`btn ${quizPassed ? "btn-ghost" : "btn-accent"} btn-sm`}
                        onClick={() => onStartQuiz(lvl.id)}
                        data-testid={`gq-quiz-btn-${lvl.id}`}
                      >
                        <ClipboardCheck size={14} aria-hidden="true" />
                        {quizPassed ? "Retake Quiz" : "Take Quiz"}
                      </button>
                    )}
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
