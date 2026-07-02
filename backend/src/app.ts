import express from "express";
import cors from "cors";
import tasksRouter from "./routes/tasks";
import { PREDEFINED_ACTORS } from "./config/constants";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/actors", (_req, res) => res.json(PREDEFINED_ACTORS));
app.use("/api/tasks", tasksRouter);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

export default app;
