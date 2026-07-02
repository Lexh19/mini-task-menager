import { Request, Response } from "express";
import {
  listTasks,
  getTaskById,
  createTask,
  deleteTask,
  updateTaskStatus,
  getAuditLogsForTask,
  DomainError,
} from "../services/taskService";

function handleError(res: Response, err: unknown) {
  if (err instanceof DomainError) {
    const statusMap: Record<string, number> = {
      VALIDATION_ERROR: 400,
      NOT_FOUND: 404,
      INVALID_TRANSITION: 409,
    };
    const code = statusMap[err.code] ?? 400;
    return res.status(code).json({ error: err.code, message: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: "INTERNAL_ERROR", message: "Unexpected error" });
}

export const getAllTasks = (_req: Request, res: Response) => {
  res.json(listTasks());
};

export const getTask = (req: Request, res: Response) => {
  const task = getTaskById(req.params.id as string);
  if (!task) return res.status(404).json({ error: "NOT_FOUND", message: "Task not found" });
  res.json(task);
};

export const createNewTask = (req: Request, res: Response) => {
  try {
    const { title, description } = req.body;
    const task = createTask(title, description);
    res.status(201).json(task);
  } catch (err) {
    handleError(res, err);
  }
};

export const changeTaskStatus = (req: Request, res: Response) => {
  try {
    const { status, actor } = req.body;
    const result = updateTaskStatus(req.params.id as string, status, actor);
    if (result.auditLog === null) {
      return res.status(200).json({
        task: result.task,
        auditLog: null,
        message: "Status unchanged, no audit log created",
      });
    }
    res.status(200).json(result);
  } catch (err) {
    handleError(res, err);
  }
};

export const removeTask = (req: Request, res: Response) => {
  try {
    deleteTask(req.params.id as string);
    res.status(204).send();
  } catch (err) {
    handleError(res, err);
  }
};

export const getTaskAuditLogs = (req: Request, res: Response) => {
  res.json(getAuditLogsForTask(req.params.id as string));
};