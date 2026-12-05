import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  Puzzle,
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
  GripVertical,
  X,
} from "lucide-react";
import { QUIZ_PASS_CONFIG, getLevelPlayData } from "@/data/gitQuest";
import { completeGameLevel } from "@/features/gitquest/gitquestSlice";
import { selectLevelStatus } from "@/features/gitquest/selectors";
import { formatTimer } from "@/utils/gitQuest/typingRaceEngine";
import {
  shuffleItems,
  evaluateRoundMatches,
  calculateMatchAccuracy,
} from "@/utils/gitQuest/wordMatchEngine";
import GameStateShell from "@/components/gitquest/GameStateShell";

export default function WordMatchGame({ game, level, onStartQuiz, onBackToLevels }) {
  const dispatch = useDispatch();
  const levelStatus = useSelector(selectLevelStatus(game.id, level.id));
  const playData = getLevelPlayData(game.id, level.id);

  const rounds = playData?.rounds || [];
  const roundTimeSec = playData?.roundTimeSec || 75;

  const [status, setStatus] = useState("ready"); // "ready" | "playing" | "timeout" | "completed"
  const [roundIndex, setRoundIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(roundTimeSec);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [correctChecks, setCorrectChecks] = useState(0);
  const [totalChecks, setTotalChecks] = useState(0);

  const [selectedCmdId, setSelectedCmdId] = useState(null);
  const [draggedCmdId, setDraggedCmdId] = useState(null);
  const [dragOverMeaningId, setDragOverMeaningId] = useState(null);
  const [assignments, setAssignments] = useState({}); // { [meaningPairId]: commandPairId }
  const [roundEval, setRoundEval] = useState(null);

  const currentRound = rounds[roundIndex];

  const shuffledMeanings = useMemo(() => {
    if (!currentRound) return [];
    return shuffleItems(currentRound.pairs, `${level.id}-${currentRound.id}`);
  }, [currentRound, level.id]);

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
  }, [status, roundIndex]);

  useEffect(() => {
    if (status !== "playing") return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setSelectedCmdId(null);
        setDraggedCmdId(null);
        setDragOverMeaningId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [status]);

  if (!playData || rounds.length === 0) {
    return (
      <GameStateShell
        status="empty"
        title="No Word Match rounds found"
        message="This level has no matching rounds configured."
        actionLabel="Back to Levels"
        onAction={onBackToLevels}
      />
    );
  }

  const startGame = () => {
    setStatus("playing");
    setRoundIndex(0);
    setTimeLeft(roundTimeSec);
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setCorrectChecks(0);
    setTotalChecks(0);
    setSelectedCmdId(null);
    setDraggedCmdId(null);
    setDragOverMeaningId(null);
    setAssignments({});
    setRoundEval(null);
  };

  const assignCommandToMeaning = (meaningId, commandId) => {
    if (!commandId || roundEval?.allCorrect) return;
    setAssignments((prev) => {
      const next = {};
      for (const [mId, cId] of Object.entries(prev)) {
        if (cId !== commandId && mId !== meaningId) {
          next[mId] = cId;
        }
      }
      next[meaningId] = commandId;
      return next;
    });
    setSelectedCmdId(null);
    setDraggedCmdId(null);
    setDragOverMeaningId(null);
    if (roundEval && !roundEval.allCorrect) {
      setRoundEval(null);
    }
  };

  const clearMeaningAssignment = (meaningId) => {
    if (roundEval?.allCorrect) return;
    setAssignments((prev) => {
      const next = { ...prev };
      delete next[meaningId];
      return next;
    });
    if (roundEval && !roundEval.allCorrect) {
      setRoundEval(null);
    }
  };

  const handleMeaningClick = (meaningId) => {
    if (roundEval?.allCorrect) return;
    if (selectedCmdId) {
      assignCommandToMeaning(meaningId, selectedCmdId);
      return;
    }
    if (assignments[meaningId]) {
      clearMeaningAssignment(meaningId);
    }
  };

  const handleCheckRound = () => {
    if (!currentRound) return;
    const evaluation = evaluateRoundMatches({
      pairs: currentRound.pairs,
      assignments,
      priorCombo: combo,
      bestCombo,
      timeLeft,
      roundTimeSec,
    });

    setTotalChecks((t) => t + currentRound.pairs.length);
    setCorrectChecks((c) => c + evaluation.correctPairIds.length);
    setCombo(evaluation.nextCombo);
    setBestCombo(evaluation.nextBestCombo);
    if (evaluation.allCorrect) {
      setScore((s) => s + evaluation.roundPoints);
    }
    setRoundEval(evaluation);
  };

  const handleNextRound = () => {
    const isLastRound = roundIndex === rounds.length - 1;
    if (isLastRound) {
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
    setRoundIndex((i) => i + 1);
    setTimeLeft(roundTimeSec);
    setAssignments({});
    setSelectedCmdId(null);
    setDraggedCmdId(null);
    setDragOverMeaningId(null);
    setRoundEval(null);
  };

  // 1) Ready Screen
  if (status === "ready") {
    const totalPairs = rounds.reduce((acc, r) => acc + r.pairs.length, 0);
    return (
      <motion.section
        className="gq-tr-shell"
        data-testid="gq-wm-ready"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <span className="eyebrow">
              <Puzzle size={14} aria-hidden="true" /> {game.title} · Level {level.levelNumber}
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

        <p style={{ margin: 0, lineHeight: 1.6 }}>
          Match each Git command to its accurate meaning by dragging cards onto meanings, clicking
          to pair, or using your keyboard (Tab + Enter/Space).
        </p>

        <div className="gq-tr-summary-grid">
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{rounds.length}</span>
            <span className="gq-tr-hud-lbl">Rounds ({totalPairs} pairs)</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{formatTimer(roundTimeSec)}</span>
            <span className="gq-tr-hud-lbl">Per-round timer</span>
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
            data-testid="gq-wm-start-btn"
          >
            <Play size={16} aria-hidden="true" />{" "}
            {levelStatus?.gameCompleted ? "Replay Word Match" : "Start Matching"}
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
      <section className="gq-tr-shell" data-testid="gq-wm-timeout">
        <span className="eyebrow">Time&apos;s Up</span>
        <h1>Round timer expired!</h1>
        <p className="muted-note" style={{ margin: 0 }}>
          You reached Round {roundIndex + 1} of {rounds.length} with a score of{" "}
          <strong>{score}</strong>. Clear all rounds to unlock the topic quiz.
        </p>

        <div className="hero-cta">
          <button
            type="button"
            className="btn btn-primary"
            onClick={startGame}
            data-testid="gq-wm-retry"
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
    const accuracy = calculateMatchAccuracy(correctChecks, totalChecks);
    return (
      <motion.section
        className="gq-tr-shell"
        data-testid="gq-wm-complete"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
      >
        <span className="eyebrow">
          <CheckCircle2 size={14} aria-hidden="true" /> Level {level.levelNumber} Complete
        </span>
        <h1>All Rounds Matched!</h1>
        <p className="muted-note" style={{ margin: 0 }}>
          {levelStatus?.quizPassed
            ? "You already passed this level's quiz. Replay anytime or jump back into the quiz."
            : `Next step: pass the ${QUIZ_PASS_CONFIG.questionsPerQuiz}-question topic quiz (${QUIZ_PASS_CONFIG.minCorrectToPass}/${QUIZ_PASS_CONFIG.questionsPerQuiz} required) to unlock the next level.`}
        </p>

        <div className="gq-tr-summary-grid">
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val" data-testid="gq-wm-final-score">
              {score}
            </span>
            <span className="gq-tr-hud-lbl">Final score</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">
              {rounds.length}/{rounds.length}
            </span>
            <span className="gq-tr-hud-lbl">Rounds cleared</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val">{bestCombo}</span>
            <span className="gq-tr-hud-lbl">Best combo</span>
          </div>
          <div className="gq-tr-hud-item">
            <span className="gq-tr-hud-val" data-testid="gq-wm-accuracy">
              {accuracy}%
            </span>
            <span className="gq-tr-hud-lbl">Match accuracy</span>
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
            data-testid="gq-wm-retry"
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

  // 4) Active Round Board
  const pairs = currentRound.pairs;
  const pairedCommandIds = new Set(Object.values(assignments));
  const allAssigned = Object.keys(assignments).length === pairs.length;
  const roundCleared = Boolean(roundEval?.allCorrect);
  const progressPercent = Math.round(
    ((roundIndex + (roundCleared ? 1 : 0)) / rounds.length) * 100,
  );
  const timerLow = timeLeft <= 15;
  const accuracyNow = calculateMatchAccuracy(correctChecks, totalChecks);

  return (
    <section className="gq-tr-shell" data-testid="gq-wm-arena" aria-label="Git Word Match board">
      <div className="gq-tr-hud">
        <div className="gq-tr-hud-item">
          <span className="gq-tr-hud-val">
            {roundIndex + 1} / {rounds.length}
          </span>
          <span className="gq-tr-hud-lbl">Round</span>
        </div>

        <div className="gq-tr-hud-item">
          <span className={`gq-tr-hud-val ${timerLow ? "is-low" : ""}`} data-testid="gq-wm-timer">
            <Timer size={17} aria-hidden="true" />
            {formatTimer(timeLeft)}
          </span>
          <span className="gq-tr-hud-lbl">Round timer</span>
        </div>

        <div className="gq-tr-hud-item">
          <span className="gq-tr-hud-val" data-testid="gq-wm-score">
            <Trophy size={17} className="gq-icon-blue" aria-hidden="true" />
            {score}
          </span>
          <span className="gq-tr-hud-lbl">Score ({accuracyNow}% acc)</span>
        </div>

        <div className="gq-tr-hud-item">
          <span
            className={`gq-tr-hud-val ${combo >= 1 ? "is-hot" : ""}`}
            data-testid="gq-wm-combo"
          >
            <Flame size={17} className="gq-icon-orange" aria-hidden="true" />
            {combo}x
          </span>
          <span className="gq-tr-hud-lbl">Combo</span>
        </div>
      </div>

      <div
        className="bar"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Word Match progress"
      >
        <div style={{ width: `${progressPercent}%` }} />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: "1.15rem" }}>{currentRound.title}</h2>
          <p className="muted-note" style={{ margin: "2px 0 0" }}>
            {selectedCmdId
              ? "Command selected — now click or press Enter on its matching meaning."
              : "Drag a command onto a meaning, or click a command then click its meaning."}
          </p>
        </div>
        <span className="muted-note">
          {Object.keys(assignments).length} / {pairs.length} paired
        </span>
      </div>

      <div className="gq-wm-board">
        {/* Left Column: Commands */}
        <div className="gq-wm-col" role="group" aria-label="Git commands">
          <span className="gq-wm-col-label">Git Commands</span>
          {pairs.map((pair) => {
            const isSelected = selectedCmdId === pair.id;
            const isPaired = pairedCommandIds.has(pair.id);
            return (
              <button
                key={pair.id}
                type="button"
                draggable={!roundCleared}
                disabled={roundCleared}
                aria-pressed={isSelected}
                aria-label={`Command ${pair.command}${isPaired ? ", paired" : ""}`}
                className={`gq-wm-cmd-btn ${isSelected ? "is-selected" : ""} ${
                  isPaired ? "is-paired" : ""
                }`}
                onClick={() => setSelectedCmdId((prev) => (prev === pair.id ? null : pair.id))}
                onDragStart={(e) => {
                  e.dataTransfer?.setData("text/plain", pair.id);
                  setDraggedCmdId(pair.id);
                  setSelectedCmdId(pair.id);
                }}
                onDragEnd={() => {
                  setDraggedCmdId(null);
                  setDragOverMeaningId(null);
                }}
                data-testid={`gq-wm-cmd-${pair.id}`}
              >
                <span>{pair.command}</span>
                <GripVertical size={15} className="muted-note" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        {/* Right Column: Shuffled Meanings (Drop / Click Targets) */}
        <div className="gq-wm-col" role="group" aria-label="Command meanings">
          <span className="gq-wm-col-label">Meanings (Drop or Click to Match)</span>
          {shuffledMeanings.map((meaningPair) => {
            const assignedCmdId = assignments[meaningPair.id];
            const assignedPair = assignedCmdId ? pairs.find((p) => p.id === assignedCmdId) : null;
            const evalStatus = roundEval ? roundEval.pairResults[meaningPair.id] : null;
            const slotClass = [
              "gq-wm-meaning-slot",
              dragOverMeaningId === meaningPair.id ? "is-drag-over" : "",
              selectedCmdId ? "is-targetable" : "",
              evalStatus === true ? "is-correct" : "",
              evalStatus === false ? "is-wrong" : "",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <div
                key={meaningPair.id}
                className={slotClass}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!roundCleared) setDragOverMeaningId(meaningPair.id);
                }}
                onDragLeave={() => {
                  if (dragOverMeaningId === meaningPair.id) setDragOverMeaningId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const droppedId = e.dataTransfer?.getData("text/plain") || draggedCmdId;
                  assignCommandToMeaning(meaningPair.id, droppedId);
                }}
                data-testid={`gq-wm-slot-${meaningPair.id}`}
              >
                <button
                  type="button"
                  className="gq-wm-meaning-btn"
                  disabled={roundCleared}
                  onClick={() => handleMeaningClick(meaningPair.id)}
                  aria-label={`Meaning: ${meaningPair.meaning}${
                    assignedPair ? `. Matched with ${assignedPair.command}` : ". Unmatched"
                  }`}
                  data-testid={`gq-wm-meaning-${meaningPair.id}`}
                >
                  <span>{meaningPair.meaning}</span>
                  {evalStatus === true && (
                    <CheckCircle2 size={16} className="gq-icon-green" aria-hidden="true" />
                  )}
                  {evalStatus === false && (
                    <XCircle size={16} className="gq-icon-orange" aria-hidden="true" />
                  )}
                </button>

                {assignedPair && (
                  <div className="gq-wm-assigned-row" data-testid={`gq-wm-assigned-${meaningPair.id}`}>
                    <span>{assignedPair.command}</span>
                    {!roundCleared && (
                      <button
                        type="button"
                        className="gq-wm-clear-btn"
                        aria-label={`Unpair ${assignedPair.command}`}
                        onClick={() => clearMeaningAssignment(meaningPair.id)}
                        data-testid={`gq-wm-unpair-${meaningPair.id}`}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {roundEval && (
        <motion.div
          key={`eval-${roundEval.allCorrect}-${roundEval.incorrectPairIds.length}`}
          className={`feedback ${roundEval.allCorrect ? "ok" : "bad"}`}
          role="status"
          data-testid="gq-wm-feedback"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ maxWidth: "100%", flexDirection: "column", alignItems: "stretch" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {roundEval.allCorrect ? (
              <CheckCircle2 size={18} aria-hidden="true" />
            ) : (
              <XCircle size={18} aria-hidden="true" />
            )}
            <strong>
              {roundEval.allCorrect
                ? `Round cleared! +${roundEval.roundPoints} pts (Combo ${roundEval.nextCombo}x)`
                : `${roundEval.incorrectPairIds.length} mismatch(es) highlighted. Unpair or reassign the orange slots and check again.`}
            </strong>
          </div>

          {roundEval.allCorrect && (
            <div className="gq-wm-explanations">
              {pairs.map((p) => (
                <div key={p.id} className="gq-wm-exp-item">
                  <code>{p.command}</code> — {p.explanation}
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      <div className="hero-cta">
        {!roundCleared ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={!allAssigned}
            onClick={handleCheckRound}
            data-testid="gq-wm-check"
          >
            Check Matches
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-accent"
            onClick={handleNextRound}
            data-testid="gq-wm-next"
          >
            {roundIndex === rounds.length - 1 ? "Finish Level" : "Next Round"}{" "}
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
