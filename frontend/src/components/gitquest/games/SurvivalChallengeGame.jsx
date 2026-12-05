import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  ShieldAlert,
  Heart,
  Timer,
  Trophy,
  Flame,
  Play,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Skull,
  X,
} from "lucide-react";
import { QUIZ_PASS_CONFIG, getLevelPlayData } from "@/data/gitQuest";
import { completeGameLevel } from "@/features/gitquest/gitquestSlice";
import { selectLevelStatus } from "@/features/gitquest/selectors";
import { formatTimer } from "@/utils/gitQuest/typingRaceEngine";
import {
  DEFAULT_MAX_LIVES,
  computeRepoHealth,
  evaluateSurvivalWave,
  calculateSurvivalAccuracy,
} from "@/utils/gitQuest/survivalEngine";
import GameStateShell from "@/components/gitquest/GameStateShell";

const WAVE_TYPE_LABELS = {
  "command-id": "Command Identification",
  "output-prediction": "Output Prediction",
  "command-order": "Command Ordering",
  troubleshooting: "Troubleshooting",
  boss: "Boss Challenge",
};

export default function SurvivalChallengeGame({ game, level, onStartQuiz, onBackToLevels }) {
  const dispatch = useDispatch();
  const levelStatus = useSelector(selectLevelStatus(game.id, level.id));
  const playData = getLevelPlayData(game.id, level.id);

  const waves = playData?.waves || [];
  const maxLives = playData?.lives || DEFAULT_MAX_LIVES;
  const timeLimitSec = playData?.timeLimitSec || 150;

  const [status, setStatus] = useState("ready"); // "ready" | "playing" | "gameover" | "completed"
  const [gameOverReason, setGameOverReason] = useState("lives"); // "lives" | "timeout"
  const [waveIndex, setWaveIndex] = useState(0);
  const [lives, setLives] = useState(maxLives);
  const [timeLeft, setTimeLeft] = useState(timeLimitSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [orderedItems, setOrderedItems] = useState([]);
  const [waveResult, setWaveResult] = useState(null);

  useEffect(() => {
    if (status !== "playing") return undefined;
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setGameOverReason("timeout");
          setStatus("gameover");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [status]);

  if (!playData || waves.length === 0) {
    return (
      <GameStateShell
        status="empty"
        title="No survival waves found"
        message="This level has no survival challenges configured."
        actionLabel="Back to Levels"
        onAction={onBackToLevels}
      />
    );
  }

  const startGame = () => {
    setStatus("playing");
    setGameOverReason("lives");
    setWaveIndex(0);
    setLives(maxLives);
    setTimeLeft(timeLimitSec);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setSelectedOption(null);
    setOrderedItems([]);
    setWaveResult(null);
  };

  const currentWave = waves[waveIndex];
  const isOrderWave = Array.isArray(currentWave?.correctOrder);
  const isLastWave = waveIndex === waves.length - 1;
  const repoHealth = computeRepoHealth(lives, maxLives);

  const applyEvaluation = (evaluation) => {
    setAnsweredCount((a) => a + 1);
    setStreak(evaluation.nextStreak);
    setBestStreak(evaluation.nextBestStreak);
    setLives(evaluation.nextLives);
    if (evaluation.isCorrect) {
      setCorrectCount((c) => c + 1);
      setScore((s) => s + evaluation.pointsEarned);
    }
    setWaveResult(evaluation);
  };

  const handleChooseOption = (optionIndex) => {
    if (waveResult) return;
    setSelectedOption(optionIndex);
    const evaluation = evaluateSurvivalWave({
      wave: currentWave,
      selectedOption: optionIndex,
      priorStreak: streak,
      bestStreak,
      livesLeft: lives,
      maxLives,
      timeLeft,
      timeLimitSec,
    });
    applyEvaluation(evaluation);
  };

  const handleAddOrderItem = (cmd) => {
    if (waveResult || orderedItems.includes(cmd)) return;
    setOrderedItems((prev) => [...prev, cmd]);
  };

  const handleRemoveOrderItem = (cmd) => {
    if (waveResult) return;
    setOrderedItems((prev) => prev.filter((item) => item !== cmd));
  };

  const handleSubmitOrder = () => {
    if (waveResult || orderedItems.length !== currentWave.items.length) return;
    const evaluation = evaluateSurvivalWave({
      wave: currentWave,
      orderedItems,
      priorStreak: streak,
      bestStreak,
      livesLeft: lives,
      maxLives,
      timeLeft,
      timeLimitSec,
    });
    applyEvaluation(evaluation);
  };

  const handleAdvance = () => {
    if (waveResult?.isGameOver) {
      setGameOverReason("lives");
      setStatus("gameover");
      return;
    }
    if (isLastWave) {
      setStatus("completed");
      dispatch(
        completeGameLevel({
          gameId: game.id,
          levelId: level.id,
          score,
        }),
      );
      return;
    }
    setWaveIndex((i) => i + 1);
    setSelectedOption(null);
    setOrderedItems([]);
    setWaveResult(null);
  };

  // 1) Ready Screen
  if (status === "ready") {
    return (
      <motion.section
        className="gq-tr-shell"
        data-testid="gq-sv-ready"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <span className="eyebrow">
              <ShieldAlert size={14} aria-hidden="true" /> {game.title} · Level {level.levelNumber}
            </span>
            <h1 style={{ marginTop: 12 }}>{level.title}</h1>
            <p className="muted-note" style={{ marginTop: 6 }}>
              Topic: <strong>{level.topic}</strong> · Difficulty:{" "}
              <strong style={{ textTransform: "capitalize" }}>{level.difficulty}</strong>
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onBackToLevels}>
            <ArrowLeft size={15} aria-hidden="true" /> Back to Levels
          </button>
        </div>

        <p style={{ margin: 0, lineHeight: 1.6 }}>{level.description}</p>

        <div className="gq-tr-summary-grid">
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{waves.length}</span>
            <span className="gq-tr-hud-lbl">Waves (incl. Boss)</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{maxLives} Lives</span>
            <span className="gq-tr-hud-lbl">100% repo stability</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{formatTimer(timeLimitSec)}</span>
            <span className="gq-tr-hud-lbl">Survival timer</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">+{level.rewards.firstClearXp} XP</span>
            <span className="gq-tr-hud-lbl">
              {levelStatus?.gameCompleted ? "Already cleared (replay)" : "First-clear reward"}
            </span>
          </div>
        </div>

        <div className="hero-cta">
          <button
            type="button"
            className="btn btn-primary"
            onClick={startGame}
            data-testid="gq-sv-start-btn"
          >
            <Play size={16} aria-hidden="true" />{" "}
            {levelStatus?.gameCompleted ? "Replay Survival" : "Start Survival"}
          </button>

          {levelStatus?.gameCompleted && (
            <button
              type="button"
              className="btn btn-accent"
              onClick={onStartQuiz}
              data-testid="gq-start-quiz-btn"
            >
              <ClipboardCheck size={16} aria-hidden="true" />{" "}
              {levelStatus.quizPassed ? "Retake Topic Quiz" : "Take Topic Quiz"}
            </button>
          )}
        </div>
      </motion.section>
    );
  }

  // 2) Game Over Screen (lives exhausted or timer expired)
  if (status === "gameover") {
    const accuracy = calculateSurvivalAccuracy(correctCount, answeredCount);
    return (
      <section className="gq-tr-shell" data-testid="gq-sv-gameover">
        <span className="eyebrow">
          <Skull size={14} aria-hidden="true" /> Repository Crashed
        </span>
        <h1>{gameOverReason === "timeout" ? "Time Expired!" : "Out of Lives!"}</h1>
        <p className="muted-note" style={{ margin: 0 }}>
          {gameOverReason === "timeout"
            ? "The survival clock ran out before the repository stabilized."
            : "Repository health dropped to 0% after exhausting all 3 lives. Review the safety tips and try again!"}
        </p>

        <div className="gq-tr-summary-grid">
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{score}</span>
            <span className="gq-tr-hud-lbl">Score reached</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">
              {waveIndex + 1}/{waves.length}
            </span>
            <span className="gq-tr-hud-lbl">Wave reached</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{accuracy}%</span>
            <span className="gq-tr-hud-lbl">Accuracy</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">0%</span>
            <span className="gq-tr-hud-lbl">Repo health</span>
          </div>
        </div>

        <div className="hero-cta">
          <button
            type="button"
            className="btn btn-primary"
            onClick={startGame}
            data-testid="gq-sv-retry"
          >
            <RotateCcw size={15} aria-hidden="true" /> Try Again
          </button>
          <button type="button" className="btn btn-ghost" onClick={onBackToLevels}>
            <ArrowLeft size={15} aria-hidden="true" /> Back to Levels
          </button>
        </div>
      </section>
    );
  }

  // 3) Completion Screen
  if (status === "completed") {
    const accuracy = calculateSurvivalAccuracy(correctCount, waves.length);
    return (
      <motion.section
        className="gq-tr-shell"
        data-testid="gq-sv-complete"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
      >
        <span className="eyebrow">
          <CheckCircle2 size={14} aria-hidden="true" /> Level {level.levelNumber} Survived!
        </span>
        <h1>Repository Stabilized!</h1>
        <p className="muted-note" style={{ margin: 0 }}>
          {levelStatus?.quizPassed
            ? "You already passed this level's quiz. Replay anytime or retake the quiz."
            : `Next step: pass the ${QUIZ_PASS_CONFIG.questionsPerQuiz}-question topic quiz (${QUIZ_PASS_CONFIG.minCorrectToPass}/${QUIZ_PASS_CONFIG.questionsPerQuiz} required) to unlock the next level.`}
        </p>

        <div className="gq-tr-summary-grid">
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val" data-testid="gq-sv-final-score">
              {score}
            </span>
            <span className="gq-tr-hud-lbl">Final score</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val" data-testid="gq-sv-final-health">
              {repoHealth}%
            </span>
            <span className="gq-tr-hud-lbl">Repo health ({lives}/{maxLives} lives)</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{bestStreak}</span>
            <span className="gq-tr-hud-lbl">Best streak</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val" data-testid="gq-sv-accuracy">
              {accuracy}%
            </span>
            <span className="gq-tr-hud-lbl">Accuracy</span>
          </div>
        </div>

        <div className="hero-cta">
          <button
            type="button"
            className="btn btn-accent"
            onClick={onStartQuiz}
            data-testid="gq-start-quiz-btn"
          >
            <ClipboardCheck size={16} aria-hidden="true" />{" "}
            {levelStatus?.quizPassed ? "Retake Topic Quiz" : "Start Topic Quiz"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={startGame}
            data-testid="gq-sv-retry"
          >
            <RotateCcw size={15} aria-hidden="true" /> Play Again
          </button>
          <button type="button" className="btn btn-ghost" onClick={onBackToLevels}>
            <ArrowLeft size={15} aria-hidden="true" /> Back to Levels
          </button>
        </div>
      </motion.section>
    );
  }

  // 4) Active Survival Arena
  const progressPercent = Math.round(
    ((waveIndex + (waveResult ? 1 : 0)) / waves.length) * 100,
  );
  const timerLow = timeLeft <= 20;
  const accuracyNow = calculateSurvivalAccuracy(correctCount, answeredCount);
  const healthClass =
    repoHealth <= 34 ? "is-danger" : repoHealth <= 67 ? "is-warn" : "";

  return (
    <section
      className="gq-tr-shell"
      data-testid="gq-sv-arena"
      aria-label="Git Survival Challenge arena"
    >
      {/* Repository Health + Lives */}
      <div className="gq-sv-status-bar">
        <div>
          <div className="gq-sv-health-top">
            <span>Repository Health</span>
            <span data-testid="gq-sv-health">{repoHealth}%</span>
          </div>
          <div
            className="gq-sv-health-track"
            role="progressbar"
            aria-valuenow={repoHealth}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Repository health"
          >
            <div
              className={`gq-sv-health-fill ${healthClass}`}
              style={{ width: `${repoHealth}%` }}
            />
          </div>
        </div>

        <div className="gq-sv-hearts" aria-label={`${lives} of ${maxLives} lives remaining`} data-testid="gq-sv-lives">
          {Array.from({ length: maxLives }, (_, idx) => {
            const active = idx < lives;
            return (
              <span
                key={idx}
                className={`gq-sv-heart ${active ? "" : "is-lost"}`}
                aria-hidden="true"
              >
                <Heart size={17} fill={active ? "currentColor" : "none"} />
              </span>
            );
          })}
          <span className="muted-note" style={{ fontWeight: 600 }}>
            {lives}/{maxLives} lives
          </span>
        </div>
      </div>

      <div className="gq-tr-hud">
        <div className="gq-tr-hud-item">
          <span className="gq-tr-hud-val">
            {waveIndex + 1} / {waves.length}
          </span>
          <span className="gq-tr-hud-lbl">Wave</span>
        </div>

        <div className="gq-tr-hud-item">
          <span className={`gq-tr-hud-val ${timerLow ? "is-low" : ""}`} data-testid="gq-sv-timer">
            <Timer size={17} aria-hidden="true" />
            {formatTimer(timeLeft)}
          </span>
          <span className="gq-tr-hud-lbl">Time left</span>
        </div>

        <div className="gq-tr-hud-item">
          <span className="gq-tr-hud-val" data-testid="gq-sv-score">
            <Trophy size={17} className="gq-icon-blue" aria-hidden="true" />
            {score}
          </span>
          <span className="gq-tr-hud-lbl">Score ({accuracyNow}% acc)</span>
        </div>

        <div className="gq-tr-hud-item">
          <span
            className={`gq-tr-hud-val ${streak >= 2 ? "is-hot" : ""}`}
            data-testid="gq-sv-streak"
          >
            <Flame size={17} className="gq-icon-orange" aria-hidden="true" />
            {streak}
          </span>
          <span className="gq-tr-hud-lbl">Streak</span>
        </div>
      </div>

      <div
        className="bar"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Survival progress"
      >
        <div style={{ width: `${progressPercent}%` }} />
      </div>

      <motion.article
        key={currentWave.id}
        className={`gq-sv-wave-card ${currentWave.isBoss ? "is-boss" : ""}`}
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span className={currentWave.isBoss ? "gq-sv-boss-tag" : "cmd-cat"}>
            {WAVE_TYPE_LABELS[currentWave.challengeType] || currentWave.challengeType}
          </span>
          <h2 style={{ fontSize: "1.18rem" }} data-testid="gq-sv-wave-title">
            {currentWave.title}
          </h2>
        </div>

        {currentWave.situation && (
          <p className="muted-note" style={{ margin: 0, lineHeight: 1.55 }}>
            {currentWave.situation}
          </p>
        )}

        <p style={{ margin: 0, fontWeight: 700 }} data-testid="gq-sv-prompt">
          {currentWave.prompt}
        </p>
      </motion.article>

      {isOrderWave ? (
        <div className="gq-sv-order-box" data-testid="gq-sv-order-box">
          <div className="gq-sv-order-slots" aria-label="Selected command sequence">
            {orderedItems.length === 0 ? (
              <span className="muted-note">
                Click the command steps below in the correct execution order...
              </span>
            ) : (
              orderedItems.map((cmd, idx) => (
                <button
                  key={cmd}
                  type="button"
                  disabled={Boolean(waveResult)}
                  className="gq-sv-order-step"
                  onClick={() => handleRemoveOrderItem(cmd)}
                  aria-label={`Step ${idx + 1}: ${cmd}. Click to remove`}
                  data-testid={`gq-sv-ordered-${idx}`}
                >
                  <span>
                    {idx + 1}. {cmd}
                  </span>
                  {!waveResult && <X size={13} aria-hidden="true" />}
                </button>
              ))
            )}
          </div>

          <div className="gq-sv-order-pool" aria-label="Available commands">
            {currentWave.items.map((cmd, idx) => {
              const used = orderedItems.includes(cmd);
              return (
                <button
                  key={cmd}
                  type="button"
                  disabled={used || Boolean(waveResult)}
                  className="gq-sv-pool-btn"
                  onClick={() => handleAddOrderItem(cmd)}
                  data-testid={`gq-sv-pool-${idx}`}
                >
                  {cmd}
                </button>
              );
            })}
          </div>

          {!waveResult && (
            <div className="hero-cta">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={orderedItems.length !== currentWave.items.length}
                onClick={handleSubmitOrder}
                data-testid="gq-sv-submit-order"
              >
                Execute Sequence
              </button>
              {orderedItems.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setOrderedItems([])}
                >
                  Clear Order
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="opts" role="radiogroup" aria-label="Survival actions" style={{ maxWidth: "100%" }}>
          {currentWave.options.map((optText, i) => {
            const stateClass = !waveResult
              ? ""
              : i === currentWave.answer
                ? "right"
                : i === selectedOption
                  ? "wrong"
                  : "";
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={selectedOption === i}
                className={`opt ${stateClass}`}
                disabled={Boolean(waveResult) && !stateClass}
                onClick={() => handleChooseOption(i)}
                data-testid={`gq-sv-option-${i}`}
              >
                {optText}
              </button>
            );
          })}
        </div>
      )}

      {waveResult && (
        <motion.div
          key={`sv-res-${currentWave.id}`}
          className={`feedback ${waveResult.isCorrect ? "ok" : "bad"}`}
          role="status"
          data-testid="gq-sv-feedback"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ maxWidth: "100%" }}
        >
          {waveResult.isCorrect ? (
            <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          ) : (
            <XCircle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          )}
          <div>
            <strong>
              {waveResult.isCorrect
                ? `Wave Cleared! +${waveResult.pointsEarned} pts`
                : waveResult.isGameOver
                  ? "Critical Mistake — 0 lives remaining!"
                  : `Unsafe Action — 1 life lost (${waveResult.nextLives} left)`}
            </strong>
            <div className="muted-note" style={{ marginTop: 4 }}>
              {currentWave.explanation}
            </div>
          </div>
        </motion.div>
      )}

      {waveResult && (
        <div className="hero-cta">
          <button
            type="button"
            className="btn btn-accent"
            onClick={handleAdvance}
            data-testid="gq-sv-next"
          >
            {waveResult.isGameOver
              ? "View Post-Mortem"
              : isLastWave
                ? "Complete Survival"
                : "Next Wave"}{" "}
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
