# Mini Task Manager

A simple application for managing internal team tasks, with automatic audit logging whenever a task status changes. This project was developed as a take-home assignment for a Full Stack Developer position.

**Tech Stack:** React + TypeScript (Frontend), Node.js + Express + TypeScript (Backend), JSON file storage.

---

# 1. Getting Started

## Prerequisites

* Node.js 18 or later
* npm

## Backend

```bash
cd backend
npm install
npm run dev
```

The backend runs at `http://localhost:4000`.

The `db.json` file will be automatically created when the server starts for the first time. No external database setup is required.

## Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173` (default Vite port) and automatically connects to the backend running on port 4000.

> Start the backend before running the frontend to avoid initial request failures (`GET /tasks` and `GET /actors`).

## Production Build

```bash
# Backend
cd backend && npm run build && npm start

# Frontend
cd frontend && npm run build
```

Both frontend and backend production builds have been verified successfully without TypeScript errors.

---

# 2. Architecture Overview

```
[React (Vite + TS)] --HTTP/JSON--> [Express API] --> [Service Layer] --> [db.json]
```

### Frontend

* Built with plain React components.
* No external state-management library is used.
* State is managed using `useState`.
* After every create, update, or delete operation, the frontend refetches data from the API to keep the UI synchronized with the server.
* The backend serves as the single source of truth.

### Backend

The backend follows a three-layer architecture:

* **Routes (`routes/tasks.ts`)**

  * Handles HTTP requests and responses.
  * Maps service errors to appropriate HTTP status codes.

* **Service (`services/taskService.ts`)**

  * Contains all business logic.
  * Validates status transitions.
  * Handles idempotent updates.
  * Creates audit log entries.

* **Repository (`repositories/storage.ts`)**

  * The only module responsible for reading and writing `db.json`.
  * Makes future migration to a real database straightforward.

### Data Consistency

Task status updates and audit log creation are performed within the same service function (`updateTaskStatus`) before a single `writeDb()` operation is executed. This prevents situations where a task status changes without recording its audit log, or vice versa.

---

# 3. Assumptions

1. Status transitions are strictly linear:

```
to_do → pending → in_progress → done
```

Skipping or reverting statuses (e.g. `to_do → done` or `done → pending`) is considered invalid and returns HTTP **409 Conflict**.

2. Every new task always starts with the `to_do` status.

3. Task creation also generates the first audit log entry (`fromStatus: null`) to preserve the complete history.

4. The actor is selected from a predefined dropdown instead of free text input. The available actors are hardcoded on the backend and exposed through `GET /api/actors`.

5. Task deletion performs a hard delete, while audit logs remain permanently stored as required. Therefore, some audit logs may reference task IDs that no longer exist.

6. Audit logs are displayed in chronological order (oldest to newest).

7. Idempotent updates are treated as successful operations. Updating a task with its current status returns HTTP **200 OK** with:

```json
{
  "auditLog": null
}
```

---

# 4. Design Trade-offs

| Decision                                     | Reason                                                  | Known Trade-off                                |
| -------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------- |
| JSON file storage instead of a database      | Matches project requirements and avoids overengineering | Not atomic under concurrent writes             |
| Status validation only on the backend        | Backend remains the single source of truth              | Frontend relies on API error messages          |
| No Redux/Zustand                             | `useState` is sufficient for this project size          | Full data refetch after every update           |
| Status update and audit log handled together | Simpler implementation                                  | Not fully atomic in multi-instance deployments |
| Separate frontend/backend type definitions   | Avoids monorepo complexity                              | Types may drift over time                      |
| Task title cannot be edited                  | Outside project scope                                   | Less flexibility                               |

---

# 5. Future Improvements

If more time were available, the following improvements would be implemented:

1. Replace JSON storage with SQLite or PostgreSQL and use proper database transactions.

2. Implement optimistic UI updates to reduce unnecessary refetches.

3. Add unit tests for:

* `isValidTransition()`
* `updateTaskStatus()`

including edge cases.

4. Improve loading and error states with skeleton loaders and toast notifications.

5. Add task filtering and searching by status.

6. Replace manual validation with a schema validator such as **Zod** for stronger type safety and cleaner request validation.

---

# 6. Reflection

## 6.1 How do you ensure audit logs cannot be modified?

The API intentionally exposes no endpoints for updating or deleting audit logs. The only supported operation is appending new entries. Even when a task is deleted, its audit history remains untouched.

If migrated to a relational database, this guarantee could be further strengthened by granting the application only **INSERT** and **SELECT** permissions on the `audit_logs` table.

---

## 6.2 Which part is the most risky under heavy usage?

The storage layer.

Because it uses a read-modify-write pattern on a JSON file, concurrent requests may overwrite each other's changes, leading to lost updates. This limitation is acceptable for a small internal project but would not scale well in production.

---

## 6.3 What would you refactor first if this became a larger system?

The storage layer would be the first priority.

The first step would be migrating from JSON file storage to a relational database such as PostgreSQL or MySQL with transactional support. This would guarantee atomic writes for both task updates and audit log creation.

Afterward, I would consider an event-sourcing approach where audit logs become the source of truth while the task status acts as a denormalized cache.

Once storage reliability is ensured, I would optimize indexing, query performance, and modularize the service layer as the application grows.

---

## 6.4 AI Usage

AI was used transparently for:

* Initial Express route scaffolding
* Basic TypeScript type generation
* React component boilerplate
* Documentation drafting

The generated code was **not accepted blindly**. It was manually validated by:

* Testing every API endpoint with `curl`
* Verifying HTTP status codes and responses
* Reviewing the business logic line by line
* Inspecting `db.json` after operations
* Running production builds for both frontend and backend

---

# 7. API Reference

| Method | Endpoint                    | Description                                   |
| ------ | --------------------------- | --------------------------------------------- |
| GET    | `/api/tasks`                | Retrieve all tasks                            |
| GET    | `/api/tasks/:id`            | Retrieve a single task                        |
| POST   | `/api/tasks`                | Create a new task (`{ title, description? }`) |
| PUT    | `/api/tasks/:id/status`     | Update task status (`{ status, actor }`)      |
| DELETE | `/api/tasks/:id`            | Delete a task (audit logs are preserved)      |
| GET    | `/api/tasks/:id/audit-logs` | Retrieve task audit history                   |
| GET    | `/api/actors`               | Retrieve predefined actors                    |

---

# 8. Project Structure

```
mini-task-manager/
├── backend/
│   ├── src/
│   │   ├── app.ts
│   │   ├── server.ts
│   │   ├── config/constants.ts
│   │   ├── controllers/taskController.ts
│   │   ├── services/taskService.ts
│   │   ├── repositories/storage.ts
│   │   ├── routes/tasks.ts
│   │   └── types/types.ts
│   ├── .gitignore
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── App.tsx
    │   ├── components/
    │   │   ├── CreateTaskForm.tsx
    │   │   ├── TaskItem.tsx
    │   │   └── AuditLogModal.tsx
    │   └── services/
    │       ├── api.ts
    │       └── types.ts
    ├── .gitignore
    └── package.json
```

The repository intentionally excludes `db.json`, `node_modules`, and `dist` (see each folder's `.gitignore`). The `db.json` file is automatically recreated when the backend starts for the first time.
