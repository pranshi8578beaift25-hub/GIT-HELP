import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Lock, Inbox } from "lucide-react";

/**
 * Reusable shell for loading, empty, error, locked, and completion states in GitQuest.
 */
export default function GameStateShell({
  status, // "loading" | "empty" | "error" | "locked" | "completed"
  title,
  message,
  actionLabel,
  onAction,
  actionTo,
  testId,
}) {
  if (status === "loading") {
    return (
      <div className="state panel" role="status" aria-live="polite" data-testid={testId || "gq-loading"}>
        <div className="spinner" aria-hidden="true" />
        <h3>{title || "Loading challenge..."}</h3>
        {message && <p>{message}</p>}
      </div>
    );
  }

  const icons = {
    empty: <Inbox size={28} />,
    error: <AlertTriangle size={28} />,
    locked: <Lock size={28} />,
    completed: <CheckCircle2 size={28} />,
  };

  return (
    <div className="state panel" data-testid={testId || `gq-state-${status}`}>
      <div className="state-icon" aria-hidden="true">
        {icons[status] || <Inbox size={28} />}
      </div>
      <h3>{title}</h3>
      {message && <p style={{ maxWidth: 480, margin: "0 auto 18px" }}>{message}</p>}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary btn-sm" onClick={onAction}>
          {actionLabel}
        </button>
      )}
      {actionLabel && actionTo && !onAction && (
        <Link to={actionTo} className="btn btn-primary btn-sm">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
