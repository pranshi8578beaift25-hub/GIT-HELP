import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { CheckCircle2, XCircle, RotateCcw, ArrowRight, ArrowLeft, Award } from "lucide-react";
import { QUIZ_PASS_CONFIG, getQuizForLevel, getNextLevelConfig } from "@/data/gitQuest";
import { submitLevelQuiz } from "@/features/gitquest/gitquestSlice";
import { selectLevelStatus } from "@/features/gitquest/selectors";
import { evaluateQuizAttempt } from "@/utils/gitQuest/progressionEngine";
import GameStateShell from "./GameStateShell";

export default function LevelQuizGate({ game, level, onBackToLevels, onGoToNextLevel }) {
  const dispatch = useDispatch();
  const questions = getQuizForLevel(game.id, level.id);
  const levelStatus = useSelector(selectLevelStatus(game.id, level.id));
  const nextLevel = getNextLevelConfig(game.id, level.id);

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { [questionId]: { choice, correct } }
  const [finished, setFinished] = useState(false);

  if (!questions.length) {
    return (
      <GameStateShell
        status="empty"
        title="Quiz unavailable"
        message="No questions were found for this level."
        actionLabel="Back to levels"
        onAction={onBackToLevels}
      />
    );
  }

  const answeredCount = Object.keys(answers).length;
  const correctCount = Object.values(answers).filter((a) => a.correct).length;
  const evaluation = evaluateQuizAttempt({
    correctCount,
    totalQuestions: questions.length,
  });

  const handleChoose = (choiceIndex) => {
    const q = questions[index];
    if (answers[q.id]) return;
    setAnswers((prev) => ({
      ...prev,
      [q.id]: { choice: choiceIndex, correct: choiceIndex === q.answer },
    }));
  };

  const handleFinish = () => {
    setFinished(true);
    dispatch(
      submitLevelQuiz({
        gameId: game.id,
        levelId: level.id,
        correctCount,
        totalQuestions: questions.length,
      }),
    );
  };

  const handleRetry = () => {
    setIndex(0);
    setAnswers({});
    setFinished(false);
  };

  if (finished) {
    return (
      <section className="gq-quiz-shell" data-testid="gq-quiz-results" aria-label="Quiz results">
        <div className="gq-quiz-rule-banner">
          <span>
            {evaluation.passed ? "Quiz Passed!" : "Quiz Not Passed Yet"} · Score:{" "}
            <strong>
              {evaluation.correctCount}/{evaluation.totalQuestions} ({evaluation.percent}%)
            </strong>
          </span>
          <span>
            Passing requirement: {QUIZ_PASS_CONFIG.minCorrectToPass}/{QUIZ_PASS_CONFIG.questionsPerQuiz} (
            {QUIZ_PASS_CONFIG.passingPercent}%)
          </span>
        </div>

        <div>
          <h2>
            {evaluation.passed
              ? `Great work on ${level.title}!`
              : "Review the explanations and try again"}
          </h2>
          <p className="muted-note" style={{ marginTop: 6 }}>
            {evaluation.passed
              ? nextLevel
                ? `You unlocked Level ${nextLevel.levelNumber}: ${nextLevel.title}.`
                : `You have mastered all levels in ${game.title}!`
              : `You need at least ${QUIZ_PASS_CONFIG.minCorrectToPass} correct answers (${QUIZ_PASS_CONFIG.passingPercent}%) to unlock the next level. Unlimited retries are available.`}
          </p>
        </div>

        <div className="gq-quiz-review-list">
          {questions.map((q, idx) => {
            const ans = answers[q.id];
            const isCorrect = Boolean(ans?.correct);
            return (
              <article key={q.id} className="gq-quiz-review-item">
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  {isCorrect ? (
                    <CheckCircle2 size={16} className="gq-icon-green" aria-hidden="true" />
                  ) : (
                    <XCircle size={16} className="gq-icon-orange" aria-hidden="true" />
                  )}
                  <strong>
                    Q{idx + 1}: {q.question}
                  </strong>
                </div>
                <p style={{ margin: "4px 0", fontSize: "0.9rem" }}>
                  Your answer: <strong>{ans ? q.options[ans.choice] : "Not answered"}</strong>{" "}
                  {!isCorrect && (
                    <span className="muted-note">
                      (Correct: <strong>{q.options[q.answer]}</strong>)
                    </span>
                  )}
                </p>
                <p className="muted-note" style={{ margin: "4px 0 0" }}>
                  {q.explanation}
                </p>
              </article>
            );
          })}
        </div>

        <div className="hero-cta">
          <button
            type="button"
            className={`btn ${evaluation.passed ? "btn-ghost" : "btn-primary"}`}
            onClick={handleRetry}
            data-testid="gq-quiz-retry"
          >
            <RotateCcw size={15} aria-hidden="true" /> Retry Quiz
          </button>
          {evaluation.passed && nextLevel && onGoToNextLevel && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onGoToNextLevel(nextLevel.id)}
              data-testid="gq-next-level-btn"
            >
              Next: Level {nextLevel.levelNumber} <ArrowRight size={15} aria-hidden="true" />
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onBackToLevels}>
            <ArrowLeft size={15} aria-hidden="true" /> Back to Levels
          </button>
        </div>
      </section>
    );
  }

  const currentQuestion = questions[index];
  const currentAnswer = answers[currentQuestion.id];
  const isLast = index === questions.length - 1;
  const progressPercent = Math.round((answeredCount / questions.length) * 100);

  return (
    <section className="gq-quiz-shell" data-testid="gq-quiz-gate" aria-label="Topic-specific level quiz">
      <div className="gq-quiz-rule-banner" data-testid="gq-quiz-requirement">
        <span>
          <Award size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} aria-hidden="true" />
          Topic Quiz: <strong>{level.topic}</strong>
        </span>
        <span>
          Pass requirement: <strong>{QUIZ_PASS_CONFIG.minCorrectToPass} / {QUIZ_PASS_CONFIG.questionsPerQuiz} ({QUIZ_PASS_CONFIG.passingPercent}%)</strong>
          {levelStatus?.quizPassed ? " · Previously passed (replay practice)" : ""}
        </span>
      </div>

      <div>
        <div
          className="bar"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Level quiz progress"
        >
          <div style={{ width: `${progressPercent}%` }} />
        </div>
        <p className="muted-note" style={{ margin: "6px 0 12px" }}>
          Question {index + 1} of {questions.length} · {answeredCount} answered
        </p>
        <h2 style={{ fontSize: "1.3rem", lineHeight: 1.35 }}>{currentQuestion.question}</h2>
      </div>

      <div className="opts" role="radiogroup" aria-label="Answer options">
        {currentQuestion.options.map((optText, i) => {
          const stateClass = !currentAnswer
            ? ""
            : i === currentQuestion.answer
              ? "right"
              : i === currentAnswer.choice
                ? "wrong"
                : "";
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={currentAnswer?.choice === i}
              className={`opt ${stateClass}`}
              disabled={Boolean(currentAnswer) && !stateClass}
              onClick={() => handleChoose(i)}
              data-testid={`gq-quiz-option-${i}`}
            >
              {optText}
            </button>
          );
        })}
      </div>

      {currentAnswer && (
        <div
          className={`feedback ${currentAnswer.correct ? "ok" : "bad"}`}
          role="status"
          data-testid="gq-quiz-feedback"
        >
          <div>
            <strong>{currentAnswer.correct ? "Correct." : "Not quite."}</strong>{" "}
            {currentQuestion.explanation}
          </div>
        </div>
      )}

      <div className="hero-cta">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={index === 0}
          onClick={() => setIndex((i) => i - 1)}
        >
          Previous
        </button>
        {!isLast ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!currentAnswer}
            onClick={() => setIndex((i) => i + 1)}
            data-testid="gq-quiz-next"
          >
            Next
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={answeredCount < questions.length}
            onClick={handleFinish}
            data-testid="gq-quiz-finish"
          >
            See Results
          </button>
        )}
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBackToLevels}>
          Back to Levels
        </button>
      </div>
    </section>
  );
}
