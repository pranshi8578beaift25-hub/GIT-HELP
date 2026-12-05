import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  SearchCode,
  Timer,
  Trophy,
  Flame,
  Play,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  ClipboardCheck,
  Lightbulb,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { QUIZ_PASS_CONFIG, getLevelPlayData } from "@/data/gitQuest";
import { completeGameLevel } from "@/features/gitquest/gitquestSlice";
import { selectLevelStatus } from "@/features/gitquest/selectors";
import { formatTimer } from "@/utils/gitQuest/typingRaceEngine";
import {
  evaluateMysteryAnswer,
  calculateMysteryAccuracy,
} from "@/utils/gitQuest/mysteryPuzzlesEngine";
import GameStateShell from "@/components/gitquest/GameStateShell";

export default function MysteryPuzzlesGame({ game, level, onStartQuiz, onBackToLevels }) {
  const dispatch = useDispatch();
  const levelStatus = useSelector(selectLevelStatus(game.id, level.id));
  const playData = getLevelPlayData(game.id, level.id);

  const cases = playData?.cases || [];
  const timeLimitSec = playData?.timeLimitSec || 150;

  const [status, setStatus] = useState("ready"); // "ready" | "playing" | "timeout" | "completed"
  const [caseIndex, setCaseIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(timeLimitSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [hintsShown, setHintsShown] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [lastResult, setLastResult] = useState(null);

  useEffect(() => {
    if (status !== "playing") return undefined;
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setStatus("timeout");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [status]);

  if (!playData || cases.length === 0) {
    return (
      <GameStateShell
        status="empty"
        title="No mystery cases found"
        message="This level has no mystery scenarios configured."
        actionLabel="Back to Levels"
        onAction={onBackToLevels}
      />
    );
  }

  const startGame = () => {
    setStatus("playing");
    setCaseIndex(0);
    setTimeLeft(timeLimitSec);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setHintsShown(0);
    setSelectedOption(null);
    setLastResult(null);
  };

  const currentCase = cases[caseIndex];
  const isLastCase = caseIndex === cases.length - 1;

  const handleChoose = (optionIndex) => {
    if (selectedOption !== null) return;
    const evaluation = evaluateMysteryAnswer({
      selectedIndex: optionIndex,
      puzzle: currentCase,
      priorStreak: streak,
      bestStreak,
      hintsUsedCount: hintsShown,
      timeLeft,
      timeLimitSec,
    });

    setSelectedOption(optionIndex);
    setAnsweredCount((a) => a + 1);
    setStreak(evaluation.nextStreak);
    setBestStreak(evaluation.nextBestStreak);
    if (evaluation.isCorrect) {
      setCorrectCount((c) => c + 1);
      setScore((s) => s + evaluation.pointsEarned);
    }
    setLastResult(evaluation);
  };

  const handleNext = () => {
    if (isLastCase) {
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
    setCaseIndex((i) => i + 1);
    setHintsShown(0);
    setSelectedOption(null);
    setLastResult(null);
  };

  // 1) Ready Screen
  if (status === "ready") {
    return (
      <motion.section
        className="gq-tr-shell"
        data-testid="gq-mp-ready"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <span className="eyebrow">
              <SearchCode size={14} aria-hidden="true" /> {game.title} · Level {level.levelNumber}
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
            <span className="gq-tr-hud-val">{cases.length}</span>
            <span className="gq-tr-hud-lbl">Mystery cases</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{formatTimer(timeLimitSec)}</span>
            <span className="gq-tr-hud-lbl">Investigation timer</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">+{level.rewards.firstClearXp} XP</span>
            <span className="gq-tr-hud-lbl">
              {levelStatus?.gameCompleted ? "Already cleared (replay)" : "First-clear reward"}
            </span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{levelStatus?.bestGameScore || 0}</span>
            <span className="gq-tr-hud-lbl">Personal best score</span>
          </div>
        </div>

        <div className="hero-cta">
          <button
            type="button"
            className="btn btn-primary"
            onClick={startGame}
            data-testid="gq-mp-start-btn"
          >
            <Play size={16} aria-hidden="true" />{" "}
            {levelStatus?.gameCompleted ? "Replay Investigation" : "Start Investigation"}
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

  // 2) Timeout Screen
  if (status === "timeout") {
    return (
      <section className="gq-tr-shell" data-testid="gq-mp-timeout">
        <span className="eyebrow">Time&apos;s Up</span>
        <h1>Investigation timer expired!</h1>
        <p className="muted-note" style={{ margin: 0 }}>
          You reviewed {answeredCount} of {cases.length} cases with a score of{" "}
          <strong>{score}</strong>. Complete all {cases.length} mystery cases before time runs out
          to unlock the topic quiz.
        </p>

        <div className="hero-cta">
          <button
            type="button"
            className="btn btn-primary"
            onClick={startGame}
            data-testid="gq-mp-retry"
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
    const accuracy = calculateMysteryAccuracy(correctCount, cases.length);
    return (
      <motion.section
        className="gq-tr-shell"
        data-testid="gq-mp-complete"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
      >
        <span className="eyebrow">
          <CheckCircle2 size={14} aria-hidden="true" /> Level {level.levelNumber} Complete
        </span>
        <h1>All Mysteries Solved!</h1>
        <p className="muted-note" style={{ margin: 0 }}>
          {levelStatus?.quizPassed
            ? "You already passed this level's quiz. Replay anytime or retake the quiz."
            : `Next step: pass the ${QUIZ_PASS_CONFIG.questionsPerQuiz}-question topic quiz (${QUIZ_PASS_CONFIG.minCorrectToPass}/${QUIZ_PASS_CONFIG.questionsPerQuiz} required) to unlock the next level.`}
        </p>

        <div className="gq-tr-summary-grid">
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val" data-testid="gq-mp-final-score">
              {score}
            </span>
            <span className="gq-tr-hud-lbl">Final score</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">
              {correctCount}/{cases.length}
            </span>
            <span className="gq-tr-hud-lbl">Solved correctly</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{bestStreak}</span>
            <span className="gq-tr-hud-lbl">Best streak</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val" data-testid="gq-mp-accuracy">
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
            data-testid="gq-mp-retry"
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

  // 4) Active Mystery Case View
  const progressPercent = Math.round(
    ((caseIndex + (selectedOption !== null ? 1 : 0)) / cases.length) * 100,
  );
  const timerLow = timeLeft <= 20;
  const accuracyNow = calculateMysteryAccuracy(correctCount, answeredCount);
  const totalHints = currentCase.hints?.length || 0;

  return (
    <section
      className="gq-tr-shell"
      data-testid="gq-mp-arena"
      aria-label="Git Mystery Puzzles investigation"
    >
      <div className="gq-tr-hud">
        <div className="gq-tr-hud-item">
          <span className="gq-tr-hud-val">
            {caseIndex + 1} / {cases.length}
          </span>
          <span className="gq-tr-hud-lbl">Case</span>
        </div>

        <div className="gq-tr-hud-item">
          <span className={`gq-tr-hud-val ${timerLow ? "is-low" : ""}`} data-testid="gq-mp-timer">
            <Timer size={17} aria-hidden="true" />
            {formatTimer(timeLeft)}
          </span>
          <span className="gq-tr-hud-lbl">Time left</span>
        </div>

        <div className="gq-tr-hud-item">
          <span className="gq-tr-hud-val" data-testid="gq-mp-score">
            <Trophy size={17} className="gq-icon-blue" aria-hidden="true" />
            {score}
          </span>
          <span className="gq-tr-hud-lbl">Score ({accuracyNow}% acc)</span>
        </div>

        <div className="gq-tr-hud-item">
          <span
            className={`gq-tr-hud-val ${streak >= 2 ? "is-hot" : ""}`}
            data-testid="gq-mp-streak"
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
        aria-label="Mystery Puzzles progress"
      >
        <div style={{ width: `${progressPercent}%` }} />
      </div>

      <motion.article
        key={currentCase.id}
        className="gq-mp-case"
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
      >
        <div className="gq-mp-case-head">
          <div>
            <span className="cmd-cat">{currentCase.category}</span>
            <h2 style={{ fontSize: "1.22rem", marginTop: 4 }} data-testid="gq-mp-case-title">
              {currentCase.title}
            </h2>
          </div>

          {totalHints > 0 && selectedOption === null && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={hintsShown >= totalHints}
              onClick={() => setHintsShown((h) => Math.min(totalHints, h + 1))}
              data-testid="gq-mp-hint-btn"
            >
              <Lightbulb size={14} aria-hidden="true" />
              {hintsShown >= totalHints
                ? "All Hints Shown"
                : `Reveal Hint (${hintsShown}/${totalHints})`}
            </button>
          )}
        </div>

        <p style={{ margin: 0, lineHeight: 1.55 }} data-testid="gq-mp-situation">
          {currentCase.situation}
        </p>

        {currentCase.terminalOutput && (
          <pre className="gq-mp-terminal" data-testid="gq-mp-terminal">
            <code>{currentCase.terminalOutput}</code>
          </pre>
        )}

        {hintsShown > 0 && (
          <div className="gq-mp-hints" data-testid="gq-mp-hints">
            {currentCase.hints.slice(0, hintsShown).map((hint, idx) => (
              <div key={idx} className="gq-mp-hint-item">
                <strong>Hint {idx + 1}:</strong> {hint}
              </div>
            ))}
          </div>
        )}

        <p style={{ margin: "4px 0 0", fontWeight: 700 }} data-testid="gq-mp-question">
          {currentCase.question}
        </p>
      </motion.article>

      <div className="opts" role="radiogroup" aria-label="Mystery solutions" style={{ maxWidth: "100%" }}>
        {currentCase.options.map((optText, i) => {
          const stateClass =
            selectedOption === null
              ? ""
              : i === currentCase.answer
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
              disabled={selectedOption !== null && !stateClass}
              onClick={() => handleChoose(i)}
              data-testid={`gq-mp-option-${i}`}
            >
              {optText}
            </button>
          );
        })}
      </div>

      {lastResult && (
        <motion.div
          key={`res-${currentCase.id}`}
          className={`feedback ${lastResult.isCorrect ? "ok" : "bad"}`}
          role="status"
          data-testid="gq-mp-feedback"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ maxWidth: "100%" }}
        >
          {lastResult.isCorrect ? (
            <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          ) : (
            <XCircle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          )}
          <div>
            <strong>
              {lastResult.isCorrect
                ? `Case Solved! +${lastResult.pointsEarned} pts`
                : `Not quite — correct solution: ${currentCase.options[currentCase.answer]}`}
            </strong>
            <div className="muted-note" style={{ marginTop: 4 }}>
              {currentCase.explanation}
            </div>
          </div>
        </motion.div>
      )}

      {selectedOption !== null && (
        <div className="hero-cta">
          <button
            type="button"
            className="btn btn-accent"
            onClick={handleNext}
            data-testid="gq-mp-next"
          >
            {isLastCase ? "Finish Investigation" : "Next Mystery"}{" "}
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
