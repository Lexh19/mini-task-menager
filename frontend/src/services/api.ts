import { Task, AuditLog, TaskStatus } from "./types";

const BASE_URL = "http://localhost:4000/api";

async function handleResponse(res: Response) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `Request failed with status ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  getTasks: (): Promise<Task[]> =>
    fetch(`${BASE_URL}/tasks`).then(handleResponse),

  createTask: (title: string, description?: string): Promise<Task> =>
    fetch(`${BASE_URL}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description }),
    }).then(handleResponse),

  updateStatus: (id: string, status: TaskStatus, actor: string) =>
    fetch(`${BASE_URL}/tasks/${id}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, actor }),
    }).then(handleResponse),

  deleteTask: (id: string): Promise<null> =>
    fetch(`${BASE_URL}/tasks/${id}`, { method: "DELETE" }).then(handleResponse),

  getAuditLogs: (id: string): Promise<AuditLog[]> =>
    fetch(`${BASE_URL}/tasks/${id}/audit-logs`).then(handleResponse),

  getActors: (): Promise<string[]> =>
    fetch(`${BASE_URL}/actors`).then(handleResponse),
};
