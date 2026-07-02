import { v4 as uuid } from "uuid";
import { readDb, writeDb } from "../repositories/storage";
import { Task, AuditLog, TaskStatus } from "../types/types";
import { isValidTransition, PREDEFINED_ACTORS } from "../config/constants";

export class DomainError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

export function listTasks(): Task[] {
  return readDb().tasks;
}

export function getTaskById(id: string): Task | undefined {
  return readDb().tasks.find((t: Task) => t.id === id);
}

export function createTask(title: string, description?: string): Task {
  if (!title || !title.trim()) {
    throw new DomainError("VALIDATION_ERROR", "Title is required");
  }

  const db = readDb();
  const now = new Date().toISOString();
  const newTask: Task = {
    id: uuid(),
    title: title.trim(),
    description: description?.trim() || "",
    status: "to_do",
    createdAt: now,
    updatedAt: now,
  };

  db.tasks.push(newTask);

  const creationLog: AuditLog = {
    id: uuid(),
    taskId: newTask.id,
    actor: "system",
    fromStatus: null,
    toStatus: "to_do",
    timestamp: now,
  };
  db.auditLogs.push(creationLog);

  writeDb(db);
  return newTask;
}

export function deleteTask(id: string): void {
  const db = readDb();
  const exists = db.tasks.some((t: Task) => t.id === id);
  if (!exists) {
    throw new DomainError("NOT_FOUND", `Task ${id} not found`);
  }
  db.tasks = db.tasks.filter((t: Task) => t.id !== id);
  writeDb(db);
}

export interface UpdateStatusResult {
  task: Task;
  auditLog: AuditLog | null;
}

export function updateTaskStatus(
  taskId: string,
  newStatus: TaskStatus,
  actor: string
): UpdateStatusResult {
  if (!PREDEFINED_ACTORS.includes(actor as any)) {
    throw new DomainError("VALIDATION_ERROR", `Unknown actor: ${actor}`);
  }

  const db = readDb();
  const task = db.tasks.find((t: Task) => t.id === taskId);
  if (!task) {
    throw new DomainError("NOT_FOUND", `Task ${taskId} not found`);
  }

  if (!isValidTransition(task.status, newStatus)) {
    throw new DomainError(
      "INVALID_TRANSITION",
      `Cannot change status from '${task.status}' to '${newStatus}'`
    );
  }

  if (task.status === newStatus) {
    return { task, auditLog: null };
  }

  const previousStatus = task.status;
  const now = new Date().toISOString();

  task.status = newStatus;
  task.updatedAt = now;

  const log: AuditLog = {
    id: uuid(),
    taskId,
    actor,
    fromStatus: previousStatus,
    toStatus: newStatus,
    timestamp: now,
  };
  db.auditLogs.push(log);

  writeDb(db);

  return { task, auditLog: log };
}

export function getAuditLogsForTask(taskId: string): AuditLog[] {
  const db = readDb();
  return db.auditLogs
    .filter((l: AuditLog) => l.taskId === taskId)
    .sort((a: AuditLog, b: AuditLog) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}