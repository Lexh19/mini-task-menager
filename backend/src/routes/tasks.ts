import { Router } from "express";
import * as taskController from "../controllers/taskController"; 

const router = Router();

router.get("/", taskController.getAllTasks);
router.get("/:id", taskController.getTask);
router.post("/", taskController.createNewTask);
router.put("/:id/status", taskController.changeTaskStatus);
router.delete("/:id", taskController.removeTask);
router.get("/:id/audit-logs", taskController.getTaskAuditLogs);

export default router;