import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  Gamepad2,
  ChevronRight,
  CheckCircle2,
  ClipboardCheck,
  Sparkles,
  ArrowLeft,
  CalendarCheck,
  Play,
} from "lucide-react";
import {
  GAME_MODES,
  GAME_IDS,
  QUIZ_PASS_CONFIG,
  getGameById,
  getLevelConfig,
} from "@/data/gitQuest";
import {
  completeGameLevel,
  ensureDailyChallenge,
} from "@/features/gitquest/gitquestSlice";
import {
  selectLevelStatus,
  selectTodayDailyChallenge,
  selectDailyStreak,
} from "@/features/gitquest/selectors";
import GitQuestHeader from "@/components/gitquest/GitQuestHeader";
import GameModeCard from "@/components/gitquest/GameModeCard";
import LevelSelector from "@/components/gitquest/LevelSelector";
import LevelQuizGate from "@/components/gitquest/LevelQuizGate";
import BadgesAndAchievements from "@/components/gitquest/BadgesAndAchievements";
import RewardsSummaryModal from "@/components/gitquest/RewardsSummaryModal";
import GameStateShell from "@/components/gitquest/GameStateShell";
import TypingRaceGame from "@/components/gitquest/games/TypingRaceGame";
import WordMatchGame from "@/components/gitquest/games/WordMatchGame";
import MysteryPuzzlesGame from "@/components/gitquest/games/MysteryPuzzlesGame";
import SurvivalChallengeGame from "@/components/gitquest/games/SurvivalChallengeGame";
import "@/components/gitquest/gitquest.css";

export default function GitQuest() {
  const { gameId, levelId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(ensureDailyChallenge());
  }, [dispatch]);

  const game = gameId ? getGameById(gameId) : null;
  const level = game && levelId ? getLevelConfig(game.id, levelId) : null;

  return (
    <div className="page container" data-testid="gitquest-page">
      <div className="gq-root">
        {gameId && (
          <nav className="gq-breadcrumb" aria-label="GitQuest breadcrumb">
            <Link to="/gitquest">GitQuest</Link>
            {game && (
              <>
                <ChevronRight size={14} aria-hidden="true" />
                {level ? (
                  <Link to={`/gitquest/${game.id}`}>{game.title}</Link>
                ) : (
                  <span>{game.title}</span>
                )}
              </>
            )}
            {level && (
              <>
                <ChevronRight size={14} aria-hidden="true" />
                <span>
                  Level {level.levelNumber}: {level.title}
                </span>
              </>
            )}
          </nav>
        )}

        <GitQuestHeader />

        {!gameId && <GitQuestHub />}

        {gameId === GAME_IDS.DAILY && <DailyBonusPreview />}

        {gameId && gameId !== GAME_IDS.DAILY && !game && (
          <GameStateShell
            status="empty"
            title="Game mode not found"
            message="That GitQuest game mode does not exist. Return to the hub to choose a mode."
            actionLabel="Back to GitQuest Hub"
            actionTo="/gitquest"
          />
        )}

        {game && game.id !== GAME_IDS.DAILY && !levelId && (
          <LevelSelector
            game={game}
            onStartLevel={(targetLevelId) => navigate(`/gitquest/${game.id}/${targetLevelId}`)}
            onStartQuiz={(targetLevelId) =>
              navigate(`/gitquest/${game.id}/${targetLevelId}?view=quiz`)
            }
          />
        )}

        {game && game.id !== GAME_IDS.DAILY && levelId && (
          <LevelStageView
            key={`${game.id}-${levelId}-${searchParams.get("view") || "stage"}`}
            game={game}
            level={level}
            initialView={searchParams.get("view")}
            onClearViewParam={() => setSearchParams({}, { replace: true })}
            onBackToLevels={() => navigate(`/gitquest/${game.id}`)}
            onGoToLevel={(nextId) => navigate(`/gitquest/${game.id}/${nextId}`)}
          />
        )}

        <RewardsSummaryModal />
      </div>
    </div>
  );
}

function GitQuestHub() {
  return (
    <>
      <motion.div
        className="page-head"
        style={{ marginBottom: 0 }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <span className="eyebrow">
          <Gamepad2 size={14} aria-hidden="true" /> GitQuest
        </span>
        <h1 style={{ marginTop: 14 }}>GitQuest – Learn Git. Play. Conquer.</h1>
        <p>
          Master Git step by step through five interactive game modes. Clear each level, pass its
          5-question topic quiz ({QUIZ_PASS_CONFIG.minCorrectToPass}/
          {QUIZ_PASS_CONFIG.questionsPerQuiz} required), unlock the next stage, and collect XP,
          coins, badges, and streaks.
        </p>
      </motion.div>

      <section aria-label="GitQuest game modes">
        <div className="gq-section-head">
          <div>
            <h2>Choose Your Mode</h2>
            <p>Four progressive campaigns plus an optional Daily Git Challenge bonus.</p>
          </div>
        </div>

        <div className="gq-modes-grid">
          {GAME_MODES.map((mode) => (
            <GameModeCard key={mode.id} game={mode} />
          ))}
        </div>
      </section>

      <BadgesAndAchievements />
    </>
  );
}

function DailyBonusPreview() {
  const daily = useSelector(selectTodayDailyChallenge);
  const streak = useSelector(selectDailyStreak);

  return (
    <section className="gq-stage-placeholder" data-testid="gq-daily-preview">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <span className="eyebrow">
            <CalendarCheck size={14} aria-hidden="true" /> Optional Bonus Activity
          </span>
          <h1 style={{ marginTop: 12 }}>Daily Git Challenge</h1>
          <p className="muted-note" style={{ marginTop: 6 }}>
            Date: <strong>{daily.dateKey}</strong> · Current streak:{" "}
            <strong>{streak.current} day(s)</strong> · Does not block main level progression.
          </p>
        </div>
        <Link to="/gitquest" className="btn btn-ghost btn-sm">
          <ArrowLeft size={15} aria-hidden="true" /> Back to Hub
        </Link>
      </div>

      {daily.challenge ? (
        <div className="panel" style={{ background: "var(--cream)" }}>
          <span className="cmd-cat">{daily.challenge.topic}</span>
          <h3 style={{ marginTop: 6 }}>{daily.challenge.title}</h3>
          <p style={{ margin: "8px 0 12px" }}>{daily.challenge.prompt}</p>
          <div className="gq-level-meta-row">
            <span>
              Bonus reward: <strong>+{daily.challenge.bonusXp} XP</strong> &amp;{" "}
              <strong>+{daily.challenge.bonusCoins} Coins</strong>
            </span>
            <span>
              · Status:{" "}
              <strong>{daily.completedToday ? "Completed today" : "Ready for Phase 3 arena"}</strong>
            </span>
          </div>
        </div>
      ) : (
        <GameStateShell
          status="empty"
          title="No daily challenge available"
          message="Check back soon for the next daily challenge."
          actionLabel="Back to Hub"
          actionTo="/gitquest"
        />
      )}

      <p className="muted-note" style={{ margin: 0 }}>
        Interactive Daily Challenge gameplay will be enabled in Phase 3 while preserving your local
        streak and non-repeating rotation.
      </p>
    </section>
  );
}

function LevelStageView({
  game,
  level,
  initialView,
  onClearViewParam,
  onBackToLevels,
  onGoToLevel,
}) {
  const dispatch = useDispatch();
  const levelStatus = useSelector(selectLevelStatus(game.id, level?.id || ""));
  const [phase, setPhase] = useState(
    initialView === "quiz" && levelStatus?.gameCompleted ? "quiz" : "stage",
  );

  if (!level) {
    return (
      <GameStateShell
        status="empty"
        title="Level not found"
        message="This level does not exist for the selected game mode."
        actionLabel="Back to Levels"
        onAction={onBackToLevels}
      />
    );
  }

  if (!levelStatus?.unlocked) {
    return (
      <GameStateShell
        status="locked"
        title={`Level ${level.levelNumber} is Locked`}
        message={`Complete the previous level and pass its topic quiz (${QUIZ_PASS_CONFIG.minCorrectToPass}/${QUIZ_PASS_CONFIG.questionsPerQuiz} or ${QUIZ_PASS_CONFIG.passingPercent}%) to unlock "${level.title}".`}
        actionLabel="Back to Levels"
        onAction={onBackToLevels}
        testId="gq-locked-level"
      />
    );
  }

  if (phase === "quiz") {
    return (
      <LevelQuizGate
        game={game}
        level={level}
        onBackToLevels={onBackToLevels}
        onGoToNextLevel={(nextId) => {
          onClearViewParam();
          onGoToLevel(nextId);
        }}
      />
    );
  }

  if (game.id === GAME_IDS.TYPING_RACE) {
    return (
      <TypingRaceGame
        game={game}
        level={level}
        onStartQuiz={() => setPhase("quiz")}
        onBackToLevels={onBackToLevels}
      />
    );
  }

  if (game.id === GAME_IDS.WORD_MATCH) {
    return (
      <WordMatchGame
        game={game}
        level={level}
        onStartQuiz={() => setPhase("quiz")}
        onBackToLevels={onBackToLevels}
      />
    );
  }

  if (game.id === GAME_IDS.MYSTERY_PUZZLES) {
    return (
      <MysteryPuzzlesGame
        game={game}
        level={level}
        onStartQuiz={() => setPhase("quiz")}
        onBackToLevels={onBackToLevels}
      />
    );
  }

  if (game.id === GAME_IDS.SURVIVAL) {
    return (
      <SurvivalChallengeGame
        game={game}
        level={level}
        onStartQuiz={() => setPhase("quiz")}
        onBackToLevels={onBackToLevels}
      />
    );
  }

  const handleCompleteStage = () => {
    dispatch(
      completeGameLevel({
        gameId: game.id,
        levelId: level.id,
        score: 100,
      }),
    );
    setPhase("stage_complete");
  };

  return (
    <section className="gq-stage-placeholder" data-testid={`gq-level-stage-${level.id}`}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <span className="eyebrow">
            {game.title} · Level {level.levelNumber}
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

      <div className="panel" style={{ background: "var(--cream)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <Sparkles size={16} className="gq-icon-blue" aria-hidden="true" />
          <strong>
            {phase === "stage_complete" || levelStatus.gameCompleted
              ? "Level Stage Completed — Quiz Unlocked"
              : "Phase 2 Progression Shell"}
          </strong>
        </div>
        <p className="muted-note" style={{ margin: 0 }}>
          {phase === "stage_complete"
            ? `Stage finished! Pass the ${QUIZ_PASS_CONFIG.questionsPerQuiz}-question topic quiz (${QUIZ_PASS_CONFIG.minCorrectToPass}/${QUIZ_PASS_CONFIG.questionsPerQuiz} required) to unlock the next level.`
            : `The interactive ${game.title} mechanics will mount here in Phase 3. Complete this stage checkpoint now to test the progression and topic-quiz gate.`}
        </p>
        <div className="gq-level-meta-row" style={{ marginTop: 10 }}>
          <span>
            First-clear reward: <strong>+{level.rewards.firstClearXp} XP</strong>,{" "}
            <strong>+{level.rewards.firstClearCoins} Coins</strong>
          </span>
          <span>
            · Quiz pass reward: <strong>+{level.rewards.quizPassXp} XP</strong>,{" "}
            <strong>+{level.rewards.quizPassCoins} Coins</strong>
          </span>
        </div>
      </div>

      <div className="hero-cta">
        {phase !== "stage_complete" && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleCompleteStage}
            data-testid="gq-complete-stage-btn"
          >
            {levelStatus.gameCompleted ? (
              <>
                <CheckCircle2 size={16} aria-hidden="true" /> Replay Stage Checkpoint
              </>
            ) : (
              <>
                <Play size={16} aria-hidden="true" /> Complete Level Stage
              </>
            )}
          </button>
        )}

        {(phase === "stage_complete" || levelStatus.gameCompleted) && (
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => setPhase("quiz")}
            data-testid="gq-start-quiz-btn"
          >
            <ClipboardCheck size={16} aria-hidden="true" />{" "}
            {levelStatus.quizPassed ? "Retake Topic Quiz" : "Start Topic Quiz"}
          </button>
        )}
      </div>
    </section>
  );
}
