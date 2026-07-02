import fs from "fs";
import path from "path";
import { DbShape } from "../types/types";

const DB_PATH = path.join(__dirname, "..", "db.json");

function ensureDbFile(): void {
  if (!fs.existsSync(DB_PATH)) {
    const initial: DbShape = { tasks: [], auditLogs: [] };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
  }
}

export function readDb(): DbShape {
  ensureDbFile();
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  return JSON.parse(raw) as DbShape;
}

export function writeDb(data: DbShape): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}
