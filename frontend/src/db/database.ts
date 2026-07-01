// SQLite (expo-sqlite) database bootstrap for FinVault.
// Clean Architecture: this file is the data layer. Repositories consume it.

import * as SQLite from "expo-sqlite";

let _db: SQLite.SQLiteDatabase | null = null;

export async function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (_db) return _db;
  _db = await SQLite.openDatabaseAsync("finvault.db");
  await _db.execAsync("PRAGMA journal_mode = WAL;");
  await _db.execAsync("PRAGMA foreign_keys = ON;");
  await migrate(_db);
  return _db;
}

async function migrate(db: SQLite.SQLiteDatabase) {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      bank TEXT,
      type TEXT NOT NULL DEFAULT 'savings',
      opening_balance REAL NOT NULL DEFAULT 0,
      color TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      kind TEXT NOT NULL,
      icon TEXT,
      color TEXT
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      kind TEXT NOT NULL,
      amount REAL NOT NULL,
      account_id TEXT NOT NULL,
      to_account_id TEXT,
      category_id TEXT,
      tags TEXT,
      note TEXT,
      date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_txn_date ON transactions(date);
    CREATE INDEX IF NOT EXISTS idx_txn_account ON transactions(account_id);
    CREATE INDEX IF NOT EXISTS idx_txn_kind ON transactions(kind);

    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      value REAL NOT NULL DEFAULT 0,
      note TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS liabilities (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      value REAL NOT NULL DEFAULT 0,
      note TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS investments (
      id TEXT PRIMARY KEY NOT NULL,
      kind TEXT NOT NULL,
      name TEXT NOT NULL,
      units REAL NOT NULL DEFAULT 0,
      invested REAL NOT NULL DEFAULT 0,
      current_value REAL NOT NULL DEFAULT 0,
      account_id TEXT,
      note TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS loans (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      principal REAL NOT NULL DEFAULT 0,
      outstanding REAL NOT NULL DEFAULT 0,
      interest_rate REAL NOT NULL DEFAULT 0,
      emi REAL NOT NULL DEFAULT 0,
      next_due TEXT,
      account_id TEXT,
      note TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS loan_payments (
      id TEXT PRIMARY KEY NOT NULL,
      loan_id TEXT NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      account_id TEXT,
      note TEXT,
      FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS relatives (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      direction TEXT NOT NULL,
      amount REAL NOT NULL DEFAULT 0,
      outstanding REAL NOT NULL DEFAULT 0,
      due_date TEXT,
      account_id TEXT,
      note TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS relative_payments (
      id TEXT PRIMARY KEY NOT NULL,
      relative_id TEXT NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      account_id TEXT,
      note TEXT,
      FOREIGN KEY (relative_id) REFERENCES relatives(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      target REAL NOT NULL,
      saved REAL NOT NULL DEFAULT 0,
      target_date TEXT,
      icon TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goal_contributions (
      id TEXT PRIMARY KEY NOT NULL,
      goal_id TEXT NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      account_id TEXT,
      FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS recurring (
      id TEXT PRIMARY KEY NOT NULL,
      kind TEXT NOT NULL,
      amount REAL NOT NULL,
      account_id TEXT NOT NULL,
      category_id TEXT,
      frequency TEXT NOT NULL,
      next_run TEXT NOT NULL,
      note TEXT,
      notification_id TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS net_worth_history (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL UNIQUE,
      assets REAL NOT NULL,
      liabilities REAL NOT NULL,
      net_worth REAL NOT NULL
    );
  `);
}

// Seed default categories on first launch.
export async function seedDefaultsIfEmpty() {
  const db = await getDB();
  const row = await db.getFirstAsync<{ c: number }>(
    "SELECT COUNT(*) as c FROM categories",
  );
  if ((row?.c ?? 0) > 0) return;

  const defaults: [string, string, string, string][] = [
    // [id, name, kind, icon]
    ["c-salary", "Salary", "income", "briefcase"],
    ["c-business", "Business", "income", "storefront"],
    ["c-interest", "Interest", "income", "percent"],
    ["c-gift", "Gift", "income", "gift"],
    ["c-food", "Food & Dining", "expense", "utensils"],
    ["c-grocery", "Groceries", "expense", "shopping-cart"],
    ["c-transport", "Transport", "expense", "car"],
    ["c-shopping", "Shopping", "expense", "shopping-bag"],
    ["c-bills", "Bills & Utilities", "expense", "file-text"],
    ["c-rent", "Rent", "expense", "home"],
    ["c-health", "Health", "expense", "heart"],
    ["c-entertain", "Entertainment", "expense", "film"],
    ["c-education", "Education", "expense", "book"],
    ["c-other", "Other", "expense", "circle"],
  ];
  for (const [id, name, kind, icon] of defaults) {
    await db.runAsync(
      "INSERT INTO categories (id, name, kind, icon) VALUES (?, ?, ?, ?)",
      [id, name, kind, icon],
    );
  }
}

export function uid(prefix = "id"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
