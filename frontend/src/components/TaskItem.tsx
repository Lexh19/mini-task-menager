import { useState } from "react";
import { Task, STATUS_LABELS, NEXT_STATUS } from "@/services/types";

interface Props {
  task: Task;
  actors: string[];
  onAdvanceStatus: (taskId: string, actor: string) => Promise<void>;
  onDelete: (taskId: string) => Promise<void>;
  onViewLogs: (taskId: string) => void;
}

export function TaskItem({ task, actors, onAdvanceStatus, onDelete, onViewLogs }: Props) {
  const [actor, setActor] = useState(actors[0] ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const nextStatus = NEXT_STATUS[task.status];
  const isDone = task.status === "done";

  async function handleAdvance() {
    if (!nextStatus) return;
    setBusy(true);
    setError(null);
    try {
      await onAdvanceStatus(task.id, actor);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      // Auto-cancel confirmation after 3 seconds
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    setBusy(true);
    try {
      await onDelete(task.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred");
      setBusy(false);
    }
  }

  // Calculate the progress percentage based on status
  const progressMap: Record<string, number> = {
    to_do: 0,
    pending: 33,
    in_progress: 66,
    done: 100,
  };
  const progress = progressMap[task.status] ?? 0;

  return (
    <div className={`task-card ${isDone ? "task-done" : ""}`} id={`task-${task.id}`}>
      {/* Progress bar */}
      <div className="task-progress-bar">
        <div
          className={`task-progress-fill status-${task.status}`}
          style={{ width: `${progress}%` }}
        ></div>
      </div>

      <div className="task-header">
        <div className="task-info">
          <h3 className={`task-title ${isDone ? "title-done" : ""}`}>{task.title}</h3>
          {task.description && (
            <p className="task-description">{task.description}</p>
          )}
        </div>
        <span className={`status-badge status-${task.status}`}>
          {STATUS_LABELS[task.status]}
        </span>
      </div>

      <div className="task-meta">
        <span className="meta-item" title="Created at">
          📅 {new Date(task.createdAt).toLocaleDateString()}
        </span>
        {task.updatedAt !== task.createdAt && (
          <span className="meta-item" title="Last updated">
            🔄 {new Date(task.updatedAt).toLocaleString()}
          </span>
        )}
      </div>

      <div className="task-actions">
        <div className="action-left">
          <select
            id={`actor-select-${task.id}`}
            value={actor}
            onChange={(e) => setActor(e.target.value)}
            className="actor-select"
            disabled={isDone}
          >
            {actors.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>

          <button
            id={`advance-btn-${task.id}`}
            onClick={handleAdvance}
            disabled={!nextStatus || busy}
            className={`btn btn-advance status-btn-${nextStatus || "done"}`}
          >
            {busy ? (
              <span className="spinner"></span>
            ) : nextStatus ? (
              `→ ${STATUS_LABELS[nextStatus]}`
            ) : (
              "✓ Completed"
            )}
          </button>
        </div>

        <div className="action-right">
          <button
            id={`logs-btn-${task.id}`}
            onClick={() => onViewLogs(task.id)}
            className="btn btn-ghost"
            title="View audit log"
          >
            📋 History
          </button>
          <button
            id={`delete-btn-${task.id}`}
            onClick={handleDelete}
            className={`btn btn-danger ${confirmDelete ? "btn-confirm" : ""}`}
            disabled={busy}
          >
            {confirmDelete ? "Confirm?" : "🗑️ Delete"}
          </button>
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
