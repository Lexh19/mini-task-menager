# Mini Task Manager

A simple application for managing internal team tasks, with automatic audit logging for every status change. Built as a take-home test for a Full Stack Developer position.

**Tech stack:** React + TypeScript (frontend), Node.js + Express + TypeScript (backend), JSON file as storage.

---

## 1. How to Run

### Prerequisites
- Node.js version 18 or newer
- npm

### Backend
```bash
cd backend
npm install
npm run dev
```
Backend runs at `http://localhost:4000`. The `db.json` file will be automatically created on first server start (no external database setup needed).

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173` (Vite default) and automatically connects to the backend on port 4000.

> Start the backend first before the frontend, so initial requests (`GET /tasks`, `GET /actors`) don't fail.

---

## 2. Architecture Overview

```
[React (Vite + TS)]  --HTTP/JSON-->  [Express API]  -->  [Service Layer]  -->  [db.json]
```

- **Frontend**: Simple React components without external state-management libraries. State is handled with `useState` + refetch from API after every mutation (create/update/delete), to keep the frontend always displaying data consistent with the backend (single source of truth is on the server, not the client).
- **Backend**: Separated into 3 layers:
  - **Routes** (`routes/tasks.ts`) — Only handles HTTP request/response & error-to-status-code mapping.
  - **Service** (`taskService.ts`) — All business logic (status transition validation, idempotency, audit log writing) is centralized here.
  - **Storage** (`storage.ts`) — The only module that touches `db.json`, so if we later switch to a real database, only this file needs to change.
- **Data consistency (status & audit log)**: Task status and audit log are written in the same service function (`updateTaskStatus`), synchronously, before a single `writeDb()` call. This prevents conditions where status changes but the log fails to record, or vice versa.

---

## 3. Assumptions Made

1. **Status order is linear and cannot skip or go backward**: `to_do → pending → in_progress → done`. The requirement states "only follows the order", so `to_do → done` directly, or `done → pending`, is considered invalid and rejected by the backend with HTTP 409.
2. **Task creation always starts with status `to_do`** — users cannot create tasks with a different initial status.
3. **Task creation is also recorded as the first audit log entry** (with `fromStatus: null`), so the task's history is truly complete from birth to completion/deletion. The actor for this log is set as `"system"` since the requirement doesn't ask for actor input during task creation (only during status updates).
4. **Actor is selected from a dropdown, not free text input**, per the requirement, with 4 example users hardcoded in `constants.ts` (backend) and served via `GET /api/actors` so the frontend doesn't need to hardcode them separately.
5. **Delete is a hard delete for the task**, but **audit logs belonging to the deleted task are preserved** in storage (not deleted along with it), because the requirement explicitly states audit logs must not be deleted under any circumstances. Implication: there may be audit logs referencing a `taskId` whose task no longer exists — this is considered correct behavior (history stays intact), not a bug.
6. **Audit logs are displayed ascending (oldest to newest)**, following chronological order, so they read like a story from beginning to end.
7. **Idempotent updates are treated as "success", not errors.** Sending the same status as the current status returns HTTP 200 with `auditLog: null`, without any error — not a 4xx.

---

## 4. Trade-offs Made

| Decision | Reason | Known trade-off |
|---|---|---|
| JSON file storage instead of a real database | Per requirement ("persistence is flexible") and avoids overengineering for this small scope | Not atomic for concurrent writes; race conditions possible with many simultaneous requests (see §5.2) |
| Status transition validation only on backend; frontend only provides "next status" button (no free dropdown) | Backend remains the single source of validation truth (per requirement: "validation must be done on backend") | Frontend doesn't explain *why* a transition is rejected beyond the API error message — UX could be improved with tooltip explanations |
| No state-management library (Redux/Zustand) on frontend | Small app, `useState` + refetch is sufficient | Full refetch after every mutation is slightly more network-heavy than optimistic local state updates |
| Status & audit log written in one service function, not two separate DB transactions | Simple for single-process Node.js; "practically atomic" for this scope | Not truly atomic in theory if the system scales to multi-instance/multi-process |
| `types.ts` manually duplicated in frontend & backend, not a shared package/monorepo | Monorepo setup (workspaces) considered overengineering for 2 small folders | Risk of drift if one side is changed but the other is forgotten — mitigated by being noted here so reviewers know it's a conscious choice |
| Task title cannot be edited after creation (only status can be changed) | Requirement only asks for "create, update status, delete, list" — editing other fields is out of scope | Less flexible for typo corrections |

---

## 5. If Given More Time, What Would Be Improved

1. **Concurrency safety on storage** — Replace read-modify-write on JSON file with simple file-locking (e.g., `proper-lockfile` library), or directly migrate to SQLite with real transactions.
2. **Optimistic UI updates on frontend** — So status buttons feel instant, then rollback if API rejects, instead of waiting for full refetch.
3. **Unit tests** for `isValidTransition()` and `updateTaskStatus()` (especially edge cases for idempotency and invalid transitions), using Jest/Vitest.
4. **More refined loading & error states** in UI (skeleton loaders, toast notifications instead of plain red text).
5. **Filter/search tasks by status** on frontend, for convenience when the number of tasks grows.
6. **Stricter actor & status format validation** with a schema validator (Zod) on backend, instead of manual if-checks, for more consistent and type-safe request-to-response handling.

---

## 6. Reflective Questions

### 6.1 How to ensure audit logs cannot be modified?

Audit logs cannot be changed or deleted because **by design the API does not provide endpoints for it** — there is no `PUT /audit-logs/:id` or `DELETE /audit-logs/:id` route at all. At the service/storage level, the only operation on `auditLogs` is `push()` (append); there is never an operation that finds a log by id then modifies/deletes it — including when a task is deleted (`deleteTask` only filters the `tasks` array, the `auditLogs` array is not touched).

If this system later uses a real database, this protection layer would be further strengthened at the database level: the application user/role for the `audit_logs` table would only be granted `INSERT` and `SELECT` privileges, without `UPDATE` or `DELETE` — so protection doesn't depend solely on "well-behaved application code" but is also guaranteed at the infrastructure level.

### 6.2 Which part of this solution is most risky if used by many concurrent users?

**The storage layer (JSON file with read-modify-write pattern)** is the riskiest point. When two requests arrive almost simultaneously (e.g., two users changing status of two different tasks at nearly the same time), both could read the same `db.json` contents before either writes their changes — so the slower write would overwrite the faster one, and one change could be "lost" (lost update). This is the classic risk of file-based storage without locking or transactions, and the main reason this choice is only suitable for small/internal scale — not high traffic.

### 6.3 If this task grows into a large system, which part would be refactored first and why?

**The storage layer**, in order of priority:

1. Migrate from JSON file to a relational database (PostgreSQL/MySQL) with real **transactions**, so writing task status + audit log is truly atomic at the database level (no longer "coincidentally atomic" because Node.js happens to be single-process).
2. Consider a **lightweight event-sourced** approach: make the `audit_logs` table the source of truth, and the `status` column in the `tasks` table purely a denormalized cache that is refreshed within the same transaction. This makes the task status always reconstructable from its log history, strengthening the consistency guarantee required by the requirement.
3. After storage is secure, then consider other refactors like adding indexing for per-task audit log queries (if data is large), and separating the service layer into separate domain modules if features increase.

Storage is chosen as the first priority because it is the **foundation of data consistency** — if this layer isn't solid, new issues on top (UI, additional features) will only amplify the impact of data inconsistency that has existed from the start.

### 6.4 AI Usage

Parts assisted by AI (described transparently):

- **AI-assisted**: Drafting initial boilerplate code (Express routes structure, basic TypeScript types, React component scaffolding), and preparing PRD/documentation.
- **Not taken verbatim, validated by**:
  - Running all endpoints manually via curl/Postman to ensure status codes and response bodies match documentation, including idempotent update and invalid transition scenarios.
  - Reading through `isValidTransition` and `updateTaskStatus` logic line by line to ensure the order "validate → check idempotency → write log → write status → save" truly matches requirements, especially that no log is created when status doesn't change.
  - Manually checking `db.json` contents after deleting a task to verify the claim "audit logs are not deleted along with the task" actually happens in the data, not just assumed from code.

---

## 7. API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tasks` | List all tasks |
| GET | `/api/tasks/:id` | Single task detail |
| POST | `/api/tasks` | Create new task (`{ title, description? }`) |
| PUT | `/api/tasks/:id/status` | Update status (`{ status, actor }`), idempotent |
| DELETE | `/api/tasks/:id` | Delete task (audit logs are preserved) |
| GET | `/api/tasks/:id/audit-logs` | Status change history, chronologically ordered |
| GET | `/api/actors` | List predefined actors for dropdown |
#   m i n i - t a s k - m e n a g e r  
 #   m i n i - t a s k - m e n a g e r  
 