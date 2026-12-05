import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  Timer,
  Flame,
  Trophy,
  Play,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  ClipboardCheck,
  Lightbulb,
  CheckCircle2,
  XCircle,
  SkipForward,
  Keyboard,
} from "lucide-react";
import { QUIZ_PASS_CONFIG, getLevelPlayData } from "@/data/gitQuest";
import { completeGameLevel } from "@/features/gitquest/gitquestSlice";
import { selectLevelStatus } from "@/features/gitquest/selectors";
import {
  evaluateTypingSubmission,
  formatTimer,
} from "@/utils/gitQuest/typingRaceEngine";
import GameStateShell from "@/components/gitquest/GameStateShell";

export default function TypingRaceGame({ game, level, onStartQuiz, onBackToLevels }) {
  const dispatch = useDispatch();
  const levelStatus = useSelector(selectLevelStatus(game.id, level.id));
  const playData = getLevelPlayData(game.id, level.id);

  const tasks = playData?.tasks || [];
  const timeLimitSec = playData?.timeLimitSec || 120;

  const [status, setStatus] = useState("ready"); // "ready" | "playing" | "timeout" | "completed"
  const [taskIndex, setTaskIndex] = useState(0);
  const [input, setInput] = useState("");
  const [timeLeft, setTimeLeft] = useState(timeLimitSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: "correct" | "incorrect" | "skipped", text, explanation, expected }

  const inputRef = useRef(null);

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

  useEffect(() => {
    if (status === "playing") {
      inputRef.current?.focus();
    }
  }, [status, taskIndex]);

  if (!playData || tasks.length === 0) {
    return (
      <GameStateShell
        status="empty"
        title="No typing challenges found"
        message="This level has no challenges configured."
        actionLabel="Back to Levels"
        onAction={onBackToLevels}
      />
    );
  }

  const startRace = () => {
    setStatus("playing");
    setTaskIndex(0);
    setInput("");
    setTimeLeft(timeLimitSec);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setSolvedCount(0);
    setAttemptsCount(0);
    setShowHint(false);
    setFeedback(null);
  };

  const currentTask = tasks[taskIndex];
  const isResolved = feedback?.type === "correct" || feedback?.type === "skipped";
  const isLastTask = taskIndex === tasks.length - 1;

  const finishLevel = (finalScore) => {
    setStatus("completed");
    dispatch(
      completeGameLevel({
        gameId: game.id,
        levelId: level.id,
        score: finalScore,
      }),
    );
  };

  const advanceNext = () => {
    if (isLastTask) {
      finishLevel(score);
      return;
    }
    setTaskIndex((i) => i + 1);
    setInput("");
    setShowHint(false);
    setFeedback(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (status !== "playing") return;

    if (isResolved) {
      advanceNext();
      return;
    }

    if (!input.trim()) return;

    setAttemptsCount((a) => a + 1);
    const result = evaluateTypingSubmission({
      input,
      task: currentTask,
      currentStreak: streak,
      bestStreak,
      timeLeft,
      timeLimitSec,
    });

    if (result.isCorrect) {
      const nextScore = score + result.points.totalPoints;
      setScore(nextScore);
      setStreak(result.nextStreak);
      setBestStreak(result.nextBestStreak);
      setSolvedCount((c) => c + 1);
      setFeedback({
        type: "correct",
        text: `+${result.points.totalPoints} pts${
          result.points.streakBonus > 0 ? ` (+${result.points.streakBonus} streak bonus)` : ""
        }${result.points.speedBonus > 0 ? ` (+${result.points.speedBonus} speed)` : ""}`,
        explanation: result.explanation,
        expected: result.expectedSample,
      });
    } else {
      setStreak(0);
      setFeedback({
        type: "incorrect",
        text: "Not quite — consecutive streak reset. Check your syntax or try the hint.",
        explanation: "",
        expected: "",
      });
    }
  };

  const handleSkip = () => {
    if (status !== "playing" || isResolved) return;
    setStreak(0);
    setFeedback({
      type: "skipped",
      text: `Expected command: ${currentTask.acceptedCommands[0]}`,
      explanation: currentTask.explanation,
      expected: currentTask.acceptedCommands[0],
    });
  };

  // 1) Ready / Start Screen
  if (status === "ready") {
    return (
      <motion.section
        className="gq-tr-shell"
        data-testid="gq-tr-ready"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <span className="eyebrow">
              <Keyboard size={14} aria-hidden="true" /> {game.title} · Level {level.levelNumber}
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
            <span className="gq-tr-hud-val">{tasks.length}</span>
            <span className="gq-tr-hud-lbl">Git challenges</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{formatTimer(timeLimitSec)}</span>
            <span className="gq-tr-hud-lbl">Countdown timer</span>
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
            onClick={startRace}
            data-testid="gq-tr-start-btn"
          >
            <Play size={16} aria-hidden="true" />{" "}
            {levelStatus?.gameCompleted ? "Replay Race" : "Start Race"}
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
      <section className="gq-tr-shell" data-testid="gq-tr-timeout">
        <span className="eyebrow">Time&apos;s Up</span>
        <h1>Clock ran out!</h1>
        <p className="muted-note" style={{ margin: 0 }}>
          You solved {solvedCount} of {tasks.length} commands with a score of{" "}
          <strong>{score}</strong>. Complete all {tasks.length} challenges before time expires to
          unlock the topic quiz.
        </p>

        <div className="hero-cta">
          <button
            type="button"
            className="btn btn-primary"
            onClick={startRace}
            data-testid="gq-tr-retry"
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

  // 3) Level Completion Screen
  if (status === "completed") {
    const accuracy = attemptsCount > 0 ? Math.round((solvedCount / attemptsCount) * 100) : 100;
    return (
      <motion.section
        className="gq-tr-shell"
        data-testid="gq-tr-complete"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
      >
        <span className="eyebrow">
          <CheckCircle2 size={14} aria-hidden="true" /> Level {level.levelNumber} Complete
        </span>
        <h1>Race Finished!</h1>
        <p className="muted-note" style={{ margin: 0 }}>
          {levelStatus?.quizPassed
            ? "You already passed this level's quiz. You can replay the race or retake the quiz anytime."
            : `Next step: pass the ${QUIZ_PASS_CONFIG.questionsPerQuiz}-question topic quiz (${QUIZ_PASS_CONFIG.minCorrectToPass}/${QUIZ_PASS_CONFIG.questionsPerQuiz} required) to unlock the next level.`}
        </p>

        <div className="gq-tr-summary-grid">
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val" data-testid="gq-tr-final-score">
              {score}
            </span>
            <span className="gq-tr-hud-lbl">Final score</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">
              {solvedCount}/{tasks.length}
            </span>
            <span className="gq-tr-hud-lbl">Solved without skip</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{bestStreak}</span>
            <span className="gq-tr-hud-lbl">Best streak</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{accuracy}%</span>
            <span className="gq-tr-hud-lbl">Command accuracy</span>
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
            onClick={startRace}
            data-testid="gq-tr-retry"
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

  // 4) Active Playing Arena
  const progressPercent = Math.round(
    ((taskIndex + (isResolved ? 1 : 0)) / tasks.length) * 100,
  );
  const timerLow = timeLeft <= 20;

  return (
    <section className="gq-tr-shell" data-testid="gq-tr-arena" aria-label="Command Typing Race arena">
      <div className="gq-tr-hud">
        <div className="gq-tr-hud-item">
          <span className="gq-tr-hud-val">
            {taskIndex + 1} / {tasks.length}
          </span>
          <span className="gq-tr-hud-lbl">Challenge</span>
        </div>

        <div className="gq-tr-hud-item">
          <span
            className={`gq-tr-hud-val ${timerLow ? "is-low" : ""}`}
            data-testid="gq-tr-timer"
            aria-live="off"
          >
            <Timer size={17} aria-hidden="true" />
            {formatTimer(timeLeft)}
          </span>
          <span className="gq-tr-hud-lbl">Time left</span>
        </div>

        <div className="gq-tr-hud-item">
          <span className="gq-tr-hud-val" data-testid="gq-tr-score">
            <Trophy size={17} className="gq-icon-blue" aria-hidden="true" />
            {score}
          </span>
          <span className="gq-tr-hud-lbl">Score</span>
        </div>

        <div className="gq-tr-hud-item">
          <span
            className={`gq-tr-hud-val ${streak >= 2 ? "is-hot" : ""}`}
            data-testid="gq-tr-streak"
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
        aria-label="Typing Race progress"
      >
        <div style={{ width: `${progressPercent}%` }} />
      </div>

      <motion.div
        key={currentTask.id}
        className="gq-tr-prompt-card"
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
      >
        <div className="gq-tr-prompt-top">
          <span className="cmd-cat">
            {currentTask.topic} · {currentTask.basePoints} base pts
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowHint((h) => !h)}
            data-testid="gq-tr-hint-btn"
          >
            <Lightbulb size={14} aria-hidden="true" /> {showHint ? "Hide Hint" : "Show Hint"}
          </button>
        </div>

        <p className="gq-tr-prompt-text" data-testid="gq-tr-prompt">
          {currentTask.prompt}
        </p>

        {showHint && (
          <div className="gq-tr-hint-box" data-testid="gq-tr-hint">
            Hint: {currentTask.hint}
          </div>
        )}
      </motion.div>

      <form className="gq-tr-terminal-form" onSubmit={handleSubmit}>
        <label htmlFor="gq-tr-command-input" className="sr-only">
          Type the Git command
        </label>
        <div className="gq-tr-input-wrap">
          <span className="gq-tr-prompt-prefix" aria-hidden="true">
            ~/project $
          </span>
          <input
            id="gq-tr-command-input"
            ref={inputRef}
            type="text"
            className="gq-tr-input"
            value={input}
            readOnly={isResolved}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type git command and press Enter..."
            autoComplete="off"
            spellCheck="false"
            data-testid="gq-tr-input"
          />
        </div>

        <div className="gq-tr-actions">
          {!isResolved ? (
            <>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                data-testid="gq-tr-submit"
              >
                Submit
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleSkip}
                data-testid="gq-tr-skip"
              >
                <SkipForward size={14} aria-hidden="true" /> Skip &amp; Reveal
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-accent btn-sm"
              onClick={advanceNext}
              data-testid="gq-tr-next"
            >
              {isLastTask ? "Finish Level" : "Next Challenge"}{" "}
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </form>

      {feedback && (
        <motion.div
          key={`${feedback.type}-${taskIndex}`}
          className={`feedback ${feedback.type === "correct" ? "ok" : "bad"}`}
          role="status"
          data-testid="gq-tr-feedback"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          style={{ maxWidth: "100%" }}
        >
          {feedback.type === "correct" ? (
            <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          ) : (
            <XCircle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          )}
          <div>
            <strong>{feedback.text}</strong>
            {feedback.explanation && (
              <div className="muted-note" style={{ marginTop: 4 }}>
                {feedback.explanation}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </section>
  );
}
