import { useEffect, useState } from "react";
import { Task, NEXT_STATUS } from "@/services/types";
import { api } from "@/services/api";
import { CreateTaskForm } from "./components/CreateTaskForm";
import { TaskItem } from "./components/TaskItem";
import { AuditLogModal } from "./components/AuditLogModal";

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [actors, setActors] = useState<string[]>([]);
  const [logsFor, setLogsFor] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch all tasks from the backend
  async function refresh() {
    try {
      const data = await api.getTasks();
      setTasks(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load tasks");
    }
  }

  // Initial load: fetch tasks and actors in parallel
  useEffect(() => {
    Promise.all([api.getTasks(), api.getActors()])
      .then(([t, a]) => {
        setTasks(t);
        setActors(a);
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to connect to backend. Make sure it's running on port 4000.");
        setLoading(false);
      });
  }, []);

  async function handleCreate(title: string, description: string) {
    await api.createTask(title, description);
    await refresh();
  }

  // Advance task to the next valid status using the linear state machine
  async function handleAdvance(taskId: string, actor: string) {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const next = NEXT_STATUS[task.status];
    if (!next) return;
    await api.updateStatus(taskId, next, actor);
    await refresh();
  }

  async function handleDelete(taskId: string) {
    await api.deleteTask(taskId);
    await refresh();
  }

  // Count tasks by status for the stats bar
  const stats = {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === "to_do").length,
    pending: tasks.filter((t) => t.status === "pending").length,
    inProgress: tasks.filter((t) => t.status === "in_progress").length,
    done: tasks.filter((t) => t.status === "done").length,
  };

  if (loading) {
    return (
      <div className="app-loading">
        <div className="loading-content">
          <span className="spinner spinner-lg"></span>
          <h2>Mini Task Manager</h2>
          <p>Connecting to backend...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <div className="header-title-row">
            <h1>
              <span className="logo-icon">📋</span> Mini Task Manager
            </h1>
          </div>
          <p className="header-subtitle">
            Track tasks with full audit trail for every status change
          </p>
        </div>
      </header>

      <main className="app-main">
        {/* Error banner */}
        {error && (
          <div className="error-banner" id="error-banner">
            <p>⚠️ {error}</p>
            <button onClick={() => setError(null)} className="btn-dismiss">✕</button>
          </div>
        )}

        {/* Stats bar */}
        {tasks.length > 0 && (
          <div className="stats-bar" id="stats-bar">
            <div className="stat-item">
              <span className="stat-value">{stats.total}</span>
              <span className="stat-label">Total</span>
            </div>
            <div className="stat-item">
              <span className="stat-dot status-to_do"></span>
              <span className="stat-value">{stats.todo}</span>
              <span className="stat-label">To Do</span>
            </div>
            <div className="stat-item">
              <span className="stat-dot status-pending"></span>
              <span className="stat-value">{stats.pending}</span>
              <span className="stat-label">Pending</span>
            </div>
            <div className="stat-item">
              <span className="stat-dot status-in_progress"></span>
              <span className="stat-value">{stats.inProgress}</span>
              <span className="stat-label">In Progress</span>
            </div>
            <div className="stat-item">
              <span className="stat-dot status-done"></span>
              <span className="stat-value">{stats.done}</span>
              <span className="stat-label">Done</span>
            </div>
          </div>
        )}

        {/* Create task form */}
        <CreateTaskForm onCreate={handleCreate} />

        {/* Task list */}
        <div className="task-list" id="task-list">
          {tasks.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">📝</div>
              <h3>No tasks yet</h3>
              <p>Create your first task above to get started!</p>
            </div>
          )}
          {tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              actors={actors}
              onAdvanceStatus={handleAdvance}
              onDelete={handleDelete}
              onViewLogs={() => setLogsFor(task)}
            />
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <p>Mini Task Manager — Built with React + Express + TypeScript</p>
      </footer>

      {/* Audit log modal */}
      {logsFor && (
        <AuditLogModal
          taskId={logsFor.id}
          taskTitle={logsFor.title}
          onClose={() => setLogsFor(null)}
        />
      )}
    </div>
  );
}
