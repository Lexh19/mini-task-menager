import { TaskStatus } from "../types/types";

export const PREDEFINED_ACTORS = [
  "Iqbaal.h",
  "Dhani.p",
  "alex.wijaya",
  "Reyhan.p",
] as const;

export const STATUS_ORDER: TaskStatus[] = ["to_do", "pending", "in_progress", "done"];

// Valid transition map: key = current status, value = allowed next status
export const VALID_NEXT_STATUS: Record<TaskStatus, TaskStatus | null> = {
  to_do: "pending",
  pending: "in_progress",
  in_progress: "done",
  done: null, 
};

/**
 * Checks whether a transition from `from` to `to` is valid.
 * Rules:
 * - to === from -> valid (idempotent, no-op, handled specially in service)
 * - to === immediate next status after from -> valid
 * - otherwise -> invalid (including backward and skip transitions)
 */
export function isValidTransition(from: TaskStatus, to: TaskStatus): boolean {
  if (from === to) return true;
  return VALID_NEXT_STATUS[from] === to;
}
