export type TaskStatus = "to_do" | "pending" | "in_progress" | "done";

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  taskId: string;
  actor: string;
  fromStatus: TaskStatus | null;
  toStatus: TaskStatus;
  timestamp: string;
}

export interface DbShape {
  tasks: Task[];
  auditLogs: AuditLog[];
}
