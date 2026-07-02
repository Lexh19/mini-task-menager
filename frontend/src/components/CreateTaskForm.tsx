import { useState } from "react";

interface Props {
  onCreate: (title: string, description: string) => Promise<void>;
}

export function CreateTaskForm({ onCreate }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onCreate(title, description);
      setTitle("");
      setDescription("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="create-task-form">
      <div className="form-row">
        <input
          id="task-title-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs to be done?"
          className="form-input"
          autoComplete="off"
        />
        <input
          id="task-description-input"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (optional)"
          className="form-input"
          autoComplete="off"
        />
        <button
          id="create-task-btn"
          type="submit"
          disabled={submitting}
          className="btn btn-primary"
        >
          {submitting ? (
            <span className="btn-loading">
              <span className="spinner"></span> Adding...
            </span>
          ) : (
            <>
              <span className="btn-icon">+</span> Add Task
            </>
          )}
        </button>
      </div>
      {error && <p className="error-text">{error}</p>}
    </form>
  );
}
