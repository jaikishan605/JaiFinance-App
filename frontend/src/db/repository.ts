// Repository / DAO layer. All screens read/write via these functions so
// UI stays decoupled from SQL.

import { getDB, uid } from "./database";

export type Account = {
  id: string;
  name: string;
  bank: string | null;
  type: string;
  opening_balance: number;
  color: string | null;
  created_at: string;
};

export type Transaction = {
  id: string;
  kind: "income" | "expense" | "transfer";
  amount: number;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  tags: string | null;
  note: string | null;
  date: string;
  created_at: string;
  // Joined convenience
  account_name?: string;
  to_account_name?: string;
  category_name?: string;
};

export type Category = { id: string; name: string; kind: string; icon: string | null; color: string | null };
export type Asset = { id: string; name: string; type: string; value: number; note: string | null; created_at: string };
export type Liability = { id: string; name: string; type: string; value: number; note: string | null; created_at: string };
export type Investment = {
  id: string;
  kind: "stock" | "mf";
  name: string;
  units: number;
  invested: number;
  current_value: number;
  account_id: string | null;
  note: string | null;
  created_at: string;
};
export type Loan = {
  id: string;
  name: string;
  principal: number;
  outstanding: number;
  interest_rate: number;
  emi: number;
  next_due: string | null;
  account_id: string | null;
  note: string | null;
  created_at: string;
};
export type Relative = {
  id: string;
  name: string;
  direction: "given" | "borrowed";
  amount: number;
  outstanding: number;
  due_date: string | null;
  account_id: string | null;
  note: string | null;
  created_at: string;
};
export type Goal = { id: string; name: string; target: number; saved: number; target_date: string | null; icon: string | null; created_at: string };

// ================ Accounts ================
export async function listAccounts(): Promise<Account[]> {
  const db = await getDB();
  return await db.getAllAsync<Account>("SELECT * FROM accounts ORDER BY created_at ASC");
}
export async function createAccount(input: Omit<Account, "id" | "created_at">): Promise<Account> {
  const db = await getDB();
  const acc: Account = { ...input, id: uid("acc"), created_at: new Date().toISOString() };
  await db.runAsync(
    "INSERT INTO accounts (id, name, bank, type, opening_balance, color, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [acc.id, acc.name, acc.bank, acc.type, acc.opening_balance, acc.color, acc.created_at],
  );
  return acc;
}
export async function updateAccount(id: string, patch: Partial<Account>) {
  const db = await getDB();
  const cur = await db.getFirstAsync<Account>("SELECT * FROM accounts WHERE id = ?", [id]);
  if (!cur) return;
  const next = { ...cur, ...patch };
  await db.runAsync(
    "UPDATE accounts SET name=?, bank=?, type=?, opening_balance=?, color=? WHERE id=?",
    [next.name, next.bank, next.type, next.opening_balance, next.color, id],
  );
}
export async function deleteAccount(id: string) {
  const db = await getDB();
  await db.runAsync("DELETE FROM accounts WHERE id = ?", [id]);
}
export async function getAccountBalance(id: string): Promise<number> {
  const db = await getDB();
  const acc = await db.getFirstAsync<Account>("SELECT * FROM accounts WHERE id = ?", [id]);
  if (!acc) return 0;
  const inc = await db.getFirstAsync<{ s: number }>(
    "SELECT COALESCE(SUM(amount),0) as s FROM transactions WHERE account_id=? AND kind='income'",
    [id],
  );
  const exp = await db.getFirstAsync<{ s: number }>(
    "SELECT COALESCE(SUM(amount),0) as s FROM transactions WHERE account_id=? AND kind='expense'",
    [id],
  );
  const outT = await db.getFirstAsync<{ s: number }>(
    "SELECT COALESCE(SUM(amount),0) as s FROM transactions WHERE account_id=? AND kind='transfer'",
    [id],
  );
  const inT = await db.getFirstAsync<{ s: number }>(
    "SELECT COALESCE(SUM(amount),0) as s FROM transactions WHERE to_account_id=? AND kind='transfer'",
    [id],
  );
  return (
    (acc.opening_balance || 0) +
    (inc?.s || 0) -
    (exp?.s || 0) -
    (outT?.s || 0) +
    (inT?.s || 0)
  );
}

// ================ Categories ================
export async function listCategories(kind?: "income" | "expense"): Promise<Category[]> {
  const db = await getDB();
  if (kind) return await db.getAllAsync<Category>("SELECT * FROM categories WHERE kind = ? ORDER BY name", [kind]);
  return await db.getAllAsync<Category>("SELECT * FROM categories ORDER BY kind, name");
}
export async function createCategory(input: Omit<Category, "id">): Promise<Category> {
  const db = await getDB();
  const c: Category = { ...input, id: uid("cat") };
  await db.runAsync(
    "INSERT INTO categories (id, name, kind, icon, color) VALUES (?, ?, ?, ?, ?)",
    [c.id, c.name, c.kind, c.icon, c.color],
  );
  return c;
}
export async function deleteCategory(id: string) {
  const db = await getDB();
  await db.runAsync("DELETE FROM categories WHERE id = ?", [id]);
}

// ================ Transactions ================
export async function listTransactions(filter?: {
  kind?: string;
  accountId?: string;
  from?: string;
  to?: string;
  search?: string;
  limit?: number;
}): Promise<Transaction[]> {
  const db = await getDB();
  const clauses: string[] = [];
  const params: (string | number)[] = [];
  if (filter?.kind) {
    clauses.push("t.kind = ?");
    params.push(filter.kind);
  }
  if (filter?.accountId) {
    clauses.push("(t.account_id = ? OR t.to_account_id = ?)");
    params.push(filter.accountId, filter.accountId);
  }
  if (filter?.from) {
    clauses.push("t.date >= ?");
    params.push(filter.from);
  }
  if (filter?.to) {
    clauses.push("t.date <= ?");
    params.push(filter.to);
  }
  if (filter?.search) {
    clauses.push("(t.note LIKE ? OR t.tags LIKE ?)");
    params.push(`%${filter.search}%`, `%${filter.search}%`);
  }
  const where = clauses.length ? "WHERE " + clauses.join(" AND ") : "";
  const limit = filter?.limit ? `LIMIT ${filter.limit}` : "";
  const sql = `
    SELECT t.*, a.name as account_name, b.name as to_account_name, c.name as category_name
    FROM transactions t
    LEFT JOIN accounts a ON a.id = t.account_id
    LEFT JOIN accounts b ON b.id = t.to_account_id
    LEFT JOIN categories c ON c.id = t.category_id
    ${where}
    ORDER BY t.date DESC, t.created_at DESC
    ${limit}
  `;
  return await db.getAllAsync<Transaction>(sql, params);
}
export async function createTransaction(input: Omit<Transaction, "id" | "created_at">) {
  const db = await getDB();
  const t: Transaction = { ...input, id: uid("txn"), created_at: new Date().toISOString() };
  await db.runAsync(
    "INSERT INTO transactions (id, kind, amount, account_id, to_account_id, category_id, tags, note, date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [t.id, t.kind, t.amount, t.account_id, t.to_account_id, t.category_id, t.tags, t.note, t.date, t.created_at],
  );
  return t;
}
export async function updateTransaction(id: string, patch: Partial<Transaction>) {
  const db = await getDB();
  const cur = await db.getFirstAsync<Transaction>("SELECT * FROM transactions WHERE id = ?", [id]);
  if (!cur) return;
  const n = { ...cur, ...patch };
  await db.runAsync(
    "UPDATE transactions SET kind=?, amount=?, account_id=?, to_account_id=?, category_id=?, tags=?, note=?, date=? WHERE id=?",
    [n.kind, n.amount, n.account_id, n.to_account_id, n.category_id, n.tags, n.note, n.date, id],
  );
}
export async function deleteTransaction(id: string) {
  const db = await getDB();
  await db.runAsync("DELETE FROM transactions WHERE id = ?", [id]);
}

// ================ Assets / Liabilities ================
export async function listAssets(): Promise<Asset[]> {
  const db = await getDB();
  return await db.getAllAsync<Asset>("SELECT * FROM assets ORDER BY created_at DESC");
}
export async function listLiabilities(): Promise<Liability[]> {
  const db = await getDB();
  return await db.getAllAsync<Liability>("SELECT * FROM liabilities ORDER BY created_at DESC");
}
export async function createAsset(input: Omit<Asset, "id" | "created_at">) {
  const db = await getDB();
  const a: Asset = { ...input, id: uid("ast"), created_at: new Date().toISOString() };
  await db.runAsync("INSERT INTO assets (id,name,type,value,note,created_at) VALUES (?,?,?,?,?,?)", [
    a.id, a.name, a.type, a.value, a.note, a.created_at,
  ]);
  return a;
}
export async function createLiability(input: Omit<Liability, "id" | "created_at">) {
  const db = await getDB();
  const l: Liability = { ...input, id: uid("lia"), created_at: new Date().toISOString() };
  await db.runAsync("INSERT INTO liabilities (id,name,type,value,note,created_at) VALUES (?,?,?,?,?,?)", [
    l.id, l.name, l.type, l.value, l.note, l.created_at,
  ]);
  return l;
}
export async function deleteAsset(id: string) { const db = await getDB(); await db.runAsync("DELETE FROM assets WHERE id=?", [id]); }
export async function deleteLiability(id: string) { const db = await getDB(); await db.runAsync("DELETE FROM liabilities WHERE id=?", [id]); }

// ================ Investments ================
export async function listInvestments(kind?: "stock" | "mf"): Promise<Investment[]> {
  const db = await getDB();
  if (kind) return await db.getAllAsync<Investment>("SELECT * FROM investments WHERE kind=? ORDER BY created_at DESC", [kind]);
  return await db.getAllAsync<Investment>("SELECT * FROM investments ORDER BY created_at DESC");
}
export async function createInvestment(input: Omit<Investment, "id" | "created_at">) {
  const db = await getDB();
  const i: Investment = { ...input, id: uid("inv"), created_at: new Date().toISOString() };
  await db.runAsync(
    "INSERT INTO investments (id,kind,name,units,invested,current_value,account_id,note,created_at) VALUES (?,?,?,?,?,?,?,?,?)",
    [i.id, i.kind, i.name, i.units, i.invested, i.current_value, i.account_id, i.note, i.created_at],
  );
  return i;
}
export async function updateInvestment(id: string, patch: Partial<Investment>) {
  const db = await getDB();
  const cur = await db.getFirstAsync<Investment>("SELECT * FROM investments WHERE id=?", [id]);
  if (!cur) return;
  const n = { ...cur, ...patch };
  await db.runAsync(
    "UPDATE investments SET name=?, units=?, invested=?, current_value=?, note=? WHERE id=?",
    [n.name, n.units, n.invested, n.current_value, n.note, id],
  );
}
export async function deleteInvestment(id: string) { const db = await getDB(); await db.runAsync("DELETE FROM investments WHERE id=?", [id]); }

// ================ Loans ================
export async function listLoans(): Promise<Loan[]> {
  const db = await getDB();
  return await db.getAllAsync<Loan>("SELECT * FROM loans ORDER BY next_due ASC");
}
export async function createLoan(input: Omit<Loan, "id" | "created_at">) {
  const db = await getDB();
  const l: Loan = { ...input, id: uid("loan"), created_at: new Date().toISOString() };
  await db.runAsync(
    "INSERT INTO loans (id,name,principal,outstanding,interest_rate,emi,next_due,account_id,note,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
    [l.id, l.name, l.principal, l.outstanding, l.interest_rate, l.emi, l.next_due, l.account_id, l.note, l.created_at],
  );
  return l;
}
export async function deleteLoan(id: string) { const db = await getDB(); await db.runAsync("DELETE FROM loans WHERE id=?", [id]); }
export async function payLoan(loanId: string, amount: number, accountId: string | null, date: string) {
  const db = await getDB();
  await db.runAsync(
    "INSERT INTO loan_payments (id, loan_id, amount, date, account_id) VALUES (?,?,?,?,?)",
    [uid("lp"), loanId, amount, date, accountId],
  );
  // Fetch → compute → simple SET so it works uniformly across native SQLite
  // and our lightweight web shim (which does not evaluate SQL expressions).
  const cur = await db.getFirstAsync<Loan>("SELECT * FROM loans WHERE id = ?", [loanId]);
  if (cur) {
    const next = Math.max(0, (cur.outstanding || 0) - amount);
    await db.runAsync("UPDATE loans SET outstanding = ? WHERE id = ?", [next, loanId]);
  }
  if (accountId) {
    // Also record an expense against the linked bank account.
    await db.runAsync(
      "INSERT INTO transactions (id, kind, amount, account_id, to_account_id, category_id, tags, note, date, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
      [uid("txn"), "expense", amount, accountId, null, null, "loan-emi", "Loan EMI Payment", date, new Date().toISOString()],
    );
  }
}
export async function loanPayments(loanId: string) {
  const db = await getDB();
  return await db.getAllAsync<{ id: string; amount: number; date: string; account_id: string | null }>(
    "SELECT * FROM loan_payments WHERE loan_id=? ORDER BY date DESC", [loanId],
  );
}

// ================ Relatives ================
export async function listRelatives(): Promise<Relative[]> {
  const db = await getDB();
  return await db.getAllAsync<Relative>("SELECT * FROM relatives ORDER BY created_at DESC");
}
export async function createRelative(input: Omit<Relative, "id" | "created_at">) {
  const db = await getDB();
  const r: Relative = { ...input, id: uid("rel"), created_at: new Date().toISOString() };
  await db.runAsync(
    "INSERT INTO relatives (id,name,direction,amount,outstanding,due_date,account_id,note,created_at) VALUES (?,?,?,?,?,?,?,?,?)",
    [r.id, r.name, r.direction, r.amount, r.outstanding, r.due_date, r.account_id, r.note, r.created_at],
  );
  // Cash flow effect on bank account
  if (r.account_id) {
    const kind = r.direction === "given" ? "expense" : "income";
    await db.runAsync(
      "INSERT INTO transactions (id, kind, amount, account_id, to_account_id, category_id, tags, note, date, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
      [uid("txn"), kind, r.amount, r.account_id, null, null, r.direction === "given" ? "given-relative" : "borrowed-relative", `${r.direction === "given" ? "Given to" : "Borrowed from"} ${r.name}`, r.created_at.slice(0, 10), r.created_at],
    );
  }
  return r;
}
export async function deleteRelative(id: string) { const db = await getDB(); await db.runAsync("DELETE FROM relatives WHERE id=?", [id]); }
export async function repayRelative(relId: string, amount: number, accountId: string | null, date: string) {
  const db = await getDB();
  const r = await db.getFirstAsync<Relative>("SELECT * FROM relatives WHERE id=?", [relId]);
  if (!r) return;
  await db.runAsync("INSERT INTO relative_payments (id, relative_id, amount, date, account_id) VALUES (?,?,?,?,?)", [uid("rp"), relId, amount, date, accountId]);
  const next = Math.max(0, (r.outstanding || 0) - amount);
  await db.runAsync("UPDATE relatives SET outstanding = ? WHERE id=?", [next, relId]);
  if (accountId) {
    const kind = r.direction === "given" ? "income" : "expense";
    await db.runAsync(
      "INSERT INTO transactions (id, kind, amount, account_id, to_account_id, category_id, tags, note, date, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
      [uid("txn"), kind, amount, accountId, null, null, "relative-repay", `Repayment - ${r.name}`, date, new Date().toISOString()],
    );
  }
}

// ================ Goals ================
export async function listGoals(): Promise<Goal[]> {
  const db = await getDB();
  return await db.getAllAsync<Goal>("SELECT * FROM goals ORDER BY created_at DESC");
}
export async function createGoal(input: Omit<Goal, "id" | "created_at">) {
  const db = await getDB();
  const g: Goal = { ...input, id: uid("goal"), created_at: new Date().toISOString() };
  await db.runAsync(
    "INSERT INTO goals (id,name,target,saved,target_date,icon,created_at) VALUES (?,?,?,?,?,?,?)",
    [g.id, g.name, g.target, g.saved, g.target_date, g.icon, g.created_at],
  );
  return g;
}
export async function deleteGoal(id: string) { const db = await getDB(); await db.runAsync("DELETE FROM goals WHERE id=?", [id]); }
export async function contributeToGoal(goalId: string, amount: number, accountId: string | null, date: string) {
  const db = await getDB();
  await db.runAsync("INSERT INTO goal_contributions (id, goal_id, amount, date, account_id) VALUES (?,?,?,?,?)", [uid("gc"), goalId, amount, date, accountId]);
  const g = await db.getFirstAsync<Goal>("SELECT * FROM goals WHERE id=?", [goalId]);
  if (g) {
    const next = (g.saved || 0) + amount;
    await db.runAsync("UPDATE goals SET saved = ? WHERE id=?", [next, goalId]);
  }
  if (accountId) {
    await db.runAsync(
      "INSERT INTO transactions (id, kind, amount, account_id, to_account_id, category_id, tags, note, date, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
      [uid("txn"), "expense", amount, accountId, null, null, "savings-goal", "Savings Goal Contribution", date, new Date().toISOString()],
    );
  }
}

// ================ Analytics ================
export async function totalsForRange(fromISO: string, toISO: string) {
  const db = await getDB();
  const inc = await db.getFirstAsync<{ s: number }>(
    "SELECT COALESCE(SUM(amount),0) as s FROM transactions WHERE kind='income' AND date>=? AND date<=?",
    [fromISO, toISO],
  );
  const exp = await db.getFirstAsync<{ s: number }>(
    "SELECT COALESCE(SUM(amount),0) as s FROM transactions WHERE kind='expense' AND date>=? AND date<=?",
    [fromISO, toISO],
  );
  return { income: inc?.s || 0, expense: exp?.s || 0 };
}
export async function categoryBreakdown(kind: "income" | "expense", fromISO: string, toISO: string) {
  const db = await getDB();
  return await db.getAllAsync<{ category_id: string | null; category_name: string | null; s: number }>(
    `SELECT t.category_id, c.name as category_name, COALESCE(SUM(t.amount),0) as s
     FROM transactions t LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.kind=? AND t.date>=? AND t.date<=?
     GROUP BY t.category_id ORDER BY s DESC`,
    [kind, fromISO, toISO],
  );
}
export async function monthlyTrend(months: number) {
  const db = await getDB();
  const rows = await db.getAllAsync<{ m: string; kind: string; s: number }>(
    `SELECT substr(date,1,7) as m, kind, SUM(amount) as s
     FROM transactions
     WHERE date >= date('now', ?)
     GROUP BY m, kind ORDER BY m ASC`,
    [`-${months} months`],
  );
  return rows;
}

// ================ Net Worth ================
export async function computeNetWorth() {
  const db = await getDB();
  const accs = await listAccounts();
  let bankBalance = 0;
  for (const a of accs) bankBalance += await getAccountBalance(a.id);

  const inv = await db.getFirstAsync<{ s: number }>("SELECT COALESCE(SUM(current_value),0) as s FROM investments");
  const ast = await db.getFirstAsync<{ s: number }>("SELECT COALESCE(SUM(value),0) as s FROM assets");
  const rel = await db.getFirstAsync<{ s: number }>(
    "SELECT COALESCE(SUM(outstanding),0) as s FROM relatives WHERE direction='given'",
  );

  const lia = await db.getFirstAsync<{ s: number }>("SELECT COALESCE(SUM(value),0) as s FROM liabilities");
  const loan = await db.getFirstAsync<{ s: number }>("SELECT COALESCE(SUM(outstanding),0) as s FROM loans");
  const bor = await db.getFirstAsync<{ s: number }>(
    "SELECT COALESCE(SUM(outstanding),0) as s FROM relatives WHERE direction='borrowed'",
  );

  const investments = inv?.s || 0;
  const otherAssets = ast?.s || 0;
  const receivables = rel?.s || 0;
  const otherLiab = lia?.s || 0;
  const loans = loan?.s || 0;
  const payables = bor?.s || 0;

  const totalAssets = bankBalance + investments + otherAssets + receivables;
  const totalLiabilities = otherLiab + loans + payables;
  return {
    bankBalance,
    investments,
    otherAssets,
    receivables,
    otherLiab,
    loans,
    payables,
    totalAssets,
    totalLiabilities,
    netWorth: totalAssets - totalLiabilities,
  };
}
export async function snapshotNetWorth() {
  const db = await getDB();
  const nw = await computeNetWorth();
  const today = new Date().toISOString().slice(0, 10);
  await db.runAsync(
    "INSERT OR REPLACE INTO net_worth_history (id, date, assets, liabilities, net_worth) VALUES (?,?,?,?,?)",
    [uid("nwh"), today, nw.totalAssets, nw.totalLiabilities, nw.netWorth],
  );
  return nw;
}
export async function netWorthHistory(days = 30) {
  const db = await getDB();
  return await db.getAllAsync<{ date: string; net_worth: number; assets: number; liabilities: number }>(
    `SELECT date, net_worth, assets, liabilities FROM net_worth_history WHERE date >= date('now', ?) ORDER BY date ASC`,
    [`-${days} days`],
  );
}
