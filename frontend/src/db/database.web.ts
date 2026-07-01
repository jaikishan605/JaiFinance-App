// Web fallback for the database module. Real SQLite (via expo-sqlite) doesn't
// bundle out-of-the-box for web without wasm setup, and the target platform
// per the product spec is mobile (Android/iOS). On the web preview we return
// an in-memory shim so the app boots and non-SQL screens work.

type Row = Record<string, any>;

const tables: Record<string, Row[]> = {
  accounts: [], categories: [], transactions: [], assets: [], liabilities: [],
  investments: [], loans: [], loan_payments: [], relatives: [], relative_payments: [],
  goals: [], goal_contributions: [], recurring: [], net_worth_history: [],
};

// Extremely small SQL dispatcher — enough to keep the UI functional in the
// browser preview. Not a real database.
function matchInsert(sql: string) {
  const m = sql.match(/INSERT (OR REPLACE )?INTO (\w+)\s*\(([^)]+)\)\s*VALUES/i);
  if (!m) return null;
  const cols = m[3].split(",").map((s) => s.trim());
  return { table: m[2], cols, replace: !!m[1] };
}
function matchSelectAll(sql: string) {
  const m = sql.match(/FROM\s+(\w+)/i);
  return m ? m[1] : null;
}
function matchDelete(sql: string) {
  const m = sql.match(/DELETE FROM\s+(\w+)(?:\s+WHERE\s+(\w+)\s*=\s*\?)?/i);
  return m ? { table: m[1], whereCol: m[2] || null } : null;
}
function matchUpdate(sql: string) {
  const m = sql.match(/UPDATE\s+(\w+)\s+SET\s+(.+?)\s+WHERE\s+(\w+)\s*=\s*\?/i);
  if (!m) return null;
  const sets = m[2].split(",").map((p) => p.trim().replace(/=\s*\?$/, "").trim());
  return { table: m[1], sets, whereCol: m[3] };
}

const db = {
  async execAsync(_sql: string) { /* ignore CREATE TABLE / PRAGMA / DROP etc */ },

  async runAsync(sql: string, params: any[] = []) {
    const ins = matchInsert(sql);
    if (ins) {
      const row: Row = {};
      ins.cols.forEach((c, i) => { row[c] = params[i] ?? null; });
      const arr = tables[ins.table] || (tables[ins.table] = []);
      if (ins.replace && row.id != null) {
        const idx = arr.findIndex((r) => r.id === row.id);
        if (idx >= 0) { arr[idx] = row; return; }
      }
      arr.push(row);
      return;
    }
    const del = matchDelete(sql);
    if (del) {
      const arr = tables[del.table];
      if (!arr) return;
      if (del.whereCol) {
        const v = params[0];
        tables[del.table] = arr.filter((r) => r[del.whereCol!] !== v);
      } else {
        tables[del.table] = [];
      }
      return;
    }
    const upd = matchUpdate(sql);
    if (upd) {
      const arr = tables[upd.table] || [];
      const target = params[params.length - 1];
      for (const r of arr) {
        if (r[upd.whereCol] === target) {
          upd.sets.forEach((k, i) => { r[k] = params[i]; });
        }
      }
      return;
    }
  },

  async getFirstAsync<T = Row>(sql: string, params: any[] = []): Promise<T | undefined> {
    const rows = await this.getAllAsync<T>(sql, params);
    return rows[0];
  },

  async getAllAsync<T = Row>(sql: string, params: any[] = []): Promise<T[]> {
    // Special case: COUNT(*)
    const cnt = sql.match(/SELECT COUNT\(\*\)\s+as\s+c\s+FROM\s+(\w+)/i);
    if (cnt) return [{ c: (tables[cnt[1]] || []).length } as any];

    // Special case: SUM(...) as s FROM table [WHERE ...]
    const sum = sql.match(/SELECT COALESCE\(SUM\((\w+)\),0\) as s FROM (\w+)(?:\s+WHERE\s+(.+))?$/i);
    if (sum) {
      const [, col, table, whereClause] = sum;
      let arr = tables[table] || [];
      if (whereClause) {
        // Parse simple conditions: col=? OR col='literal' joined by AND
        const conds = whereClause.split(/\s+AND\s+/i);
        let pi = 0;
        for (const cond of conds) {
          const eqParam = cond.match(/^(\w+)\s*=\s*\?$/);
          const eqLit = cond.match(/^(\w+)\s*=\s*'([^']*)'$/);
          if (eqParam) {
            const v = params[pi++];
            arr = arr.filter((r) => r[eqParam[1]] === v);
          } else if (eqLit) {
            arr = arr.filter((r) => r[eqLit[1]] === eqLit[2]);
          }
        }
      }
      const total = arr.reduce((s, r) => s + (Number(r[col]) || 0), 0);
      return [{ s: total } as any];
    }

    const table = matchSelectAll(sql);
    if (!table) return [];
    let rows = [...(tables[table] || [])];
    // very naive WHERE id=? support
    const wid = sql.match(/WHERE\s+(\w+)\s*=\s*\?/i);
    if (wid && params.length) rows = rows.filter((r) => r[wid[1]] === params[0]);
    // Support SELECT t.*, joins for transactions listing
    if (/SELECT t\.\*, a\.name as account_name/i.test(sql) && table === "transactions") {
      rows = (tables.transactions || []).map((t) => {
        const a = (tables.accounts || []).find((x) => x.id === t.account_id);
        const b = (tables.accounts || []).find((x) => x.id === t.to_account_id);
        const c = (tables.categories || []).find((x) => x.id === t.category_id);
        return { ...t, account_name: a?.name, to_account_name: b?.name, category_name: c?.name };
      });
      // Sort desc by date, created_at
      rows.sort((x, y) => (y.date > x.date ? 1 : y.date < x.date ? -1 : (y.created_at > x.created_at ? 1 : -1)));
      const lim = sql.match(/LIMIT\s+(\d+)/i);
      if (lim) rows = rows.slice(0, parseInt(lim[1], 10));
    }
    return rows as any;
  },
};

export async function getDB() { return db as any; }
export async function seedDefaultsIfEmpty() {
  if ((tables.categories || []).length > 0) return;
  const defaults: [string, string, string, string][] = [
    ["c-salary", "Salary", "income", "briefcase"],
    ["c-food", "Food & Dining", "expense", "utensils"],
    ["c-transport", "Transport", "expense", "car"],
    ["c-bills", "Bills & Utilities", "expense", "file-text"],
    ["c-shopping", "Shopping", "expense", "shopping-bag"],
    ["c-other", "Other", "expense", "circle"],
  ];
  for (const [id, name, kind, icon] of defaults) {
    tables.categories.push({ id, name, kind, icon, color: null });
  }
}

export function uid(prefix = "id"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
