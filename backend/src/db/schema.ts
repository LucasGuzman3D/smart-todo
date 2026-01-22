import Database from 'better-sqlite3';
import { nanoid } from 'nanoid';

const db = new Database('todo.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS time_blocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#3b82f6',
    days_of_week TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#10b981',
    time_block_ids TEXT NOT NULL DEFAULT '[]',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    category_id INTEGER,
    estimated_minutes INTEGER DEFAULT 30,
    scheduled_at TEXT,
    completed_at TEXT,
    priority INTEGER DEFAULT 2,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
  );

  CREATE INDEX IF NOT EXISTS idx_time_blocks_user ON time_blocks(user_id);
  CREATE INDEX IF NOT EXISTS idx_categories_user ON categories(user_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_user ON tasks(user_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_scheduled ON tasks(scheduled_at);
`);

export function generateUserId(): string {
  return nanoid(8);
}

export function createUser(id?: string): string {
  const userId = id || generateUserId();
  const stmt = db.prepare('INSERT OR IGNORE INTO users (id) VALUES (?)');
  stmt.run(userId);
  return userId;
}

export function userExists(id: string): boolean {
  const stmt = db.prepare('SELECT id FROM users WHERE id = ?');
  return !!stmt.get(id);
}

// Time Blocks
export function getTimeBlocks(userId: string) {
  const stmt = db.prepare('SELECT * FROM time_blocks WHERE user_id = ? ORDER BY start_time');
  return stmt.all(userId).map((row: any) => ({
    ...row,
    days_of_week: JSON.parse(row.days_of_week)
  }));
}

export function createTimeBlock(userId: string, data: {
  name: string;
  color: string;
  days_of_week: number[];
  start_time: string;
  end_time: string;
}) {
  const stmt = db.prepare(`
    INSERT INTO time_blocks (user_id, name, color, days_of_week, start_time, end_time)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(userId, data.name, data.color, JSON.stringify(data.days_of_week), data.start_time, data.end_time);
  return { id: result.lastInsertRowid, user_id: userId, ...data };
}

export function updateTimeBlock(id: number, userId: string, data: Partial<{
  name: string;
  color: string;
  days_of_week: number[];
  start_time: string;
  end_time: string;
}>) {
  const fields: string[] = [];
  const values: any[] = [];

  if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
  if (data.color !== undefined) { fields.push('color = ?'); values.push(data.color); }
  if (data.days_of_week !== undefined) { fields.push('days_of_week = ?'); values.push(JSON.stringify(data.days_of_week)); }
  if (data.start_time !== undefined) { fields.push('start_time = ?'); values.push(data.start_time); }
  if (data.end_time !== undefined) { fields.push('end_time = ?'); values.push(data.end_time); }

  if (fields.length === 0) return null;

  values.push(id, userId);
  const stmt = db.prepare(`UPDATE time_blocks SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`);
  stmt.run(...values);

  return db.prepare('SELECT * FROM time_blocks WHERE id = ?').get(id);
}

export function deleteTimeBlock(id: number, userId: string) {
  const stmt = db.prepare('DELETE FROM time_blocks WHERE id = ? AND user_id = ?');
  return stmt.run(id, userId);
}

// Categories
export function getCategories(userId: string) {
  const stmt = db.prepare('SELECT * FROM categories WHERE user_id = ? ORDER BY name');
  return stmt.all(userId).map((row: any) => ({
    ...row,
    time_block_ids: JSON.parse(row.time_block_ids)
  }));
}

export function createCategory(userId: string, data: {
  name: string;
  color: string;
  time_block_ids: number[];
}) {
  const stmt = db.prepare(`
    INSERT INTO categories (user_id, name, color, time_block_ids)
    VALUES (?, ?, ?, ?)
  `);
  const result = stmt.run(userId, data.name, data.color, JSON.stringify(data.time_block_ids));
  return { id: result.lastInsertRowid, user_id: userId, ...data };
}

export function updateCategory(id: number, userId: string, data: Partial<{
  name: string;
  color: string;
  time_block_ids: number[];
}>) {
  const fields: string[] = [];
  const values: any[] = [];

  if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
  if (data.color !== undefined) { fields.push('color = ?'); values.push(data.color); }
  if (data.time_block_ids !== undefined) { fields.push('time_block_ids = ?'); values.push(JSON.stringify(data.time_block_ids)); }

  if (fields.length === 0) return null;

  values.push(id, userId);
  const stmt = db.prepare(`UPDATE categories SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`);
  stmt.run(...values);

  return db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
}

export function deleteCategory(id: number, userId: string) {
  const stmt = db.prepare('DELETE FROM categories WHERE id = ? AND user_id = ?');
  return stmt.run(id, userId);
}

// Tasks
export function getTasks(userId: string) {
  const stmt = db.prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY scheduled_at, priority DESC, created_at');
  return stmt.all(userId);
}

export function getTask(id: number, userId: string) {
  const stmt = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?');
  return stmt.get(id, userId);
}

export function createTask(userId: string, data: {
  title: string;
  description?: string;
  category_id?: number;
  estimated_minutes?: number;
  scheduled_at?: string;
  priority?: number;
}) {
  const stmt = db.prepare(`
    INSERT INTO tasks (user_id, title, description, category_id, estimated_minutes, scheduled_at, priority)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(
    userId,
    data.title,
    data.description || '',
    data.category_id || null,
    data.estimated_minutes || 30,
    data.scheduled_at || null,
    data.priority || 2
  );
  return { id: result.lastInsertRowid, user_id: userId, ...data, completed_at: null };
}

export function updateTask(id: number, userId: string, data: Partial<{
  title: string;
  description: string;
  category_id: number | null;
  estimated_minutes: number;
  scheduled_at: string | null;
  completed_at: string | null;
  priority: number;
}>) {
  const fields: string[] = [];
  const values: any[] = [];

  if (data.title !== undefined) { fields.push('title = ?'); values.push(data.title); }
  if (data.description !== undefined) { fields.push('description = ?'); values.push(data.description); }
  if (data.category_id !== undefined) { fields.push('category_id = ?'); values.push(data.category_id); }
  if (data.estimated_minutes !== undefined) { fields.push('estimated_minutes = ?'); values.push(data.estimated_minutes); }
  if (data.scheduled_at !== undefined) { fields.push('scheduled_at = ?'); values.push(data.scheduled_at); }
  if (data.completed_at !== undefined) { fields.push('completed_at = ?'); values.push(data.completed_at); }
  if (data.priority !== undefined) { fields.push('priority = ?'); values.push(data.priority); }

  if (fields.length === 0) return null;

  values.push(id, userId);
  const stmt = db.prepare(`UPDATE tasks SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`);
  stmt.run(...values);

  return db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
}

export function deleteTask(id: number, userId: string) {
  const stmt = db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?');
  return stmt.run(id, userId);
}

export function getMissedTasks(userId: string) {
  const stmt = db.prepare(`
    SELECT * FROM tasks
    WHERE user_id = ?
      AND scheduled_at IS NOT NULL
      AND scheduled_at < datetime('now')
      AND completed_at IS NULL
    ORDER BY scheduled_at
  `);
  return stmt.all(userId);
}

export default db;
