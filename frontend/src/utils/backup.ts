// Backup / Restore / Export utilities. Everything writes to a local file
// and shares it via the system share sheet.

import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";
import * as Print from "expo-print";
import * as XLSX from "xlsx";
import { Platform } from "react-native";

import { getDB } from "@/src/db/database";
import {
  listAccounts,
  listAssets,
  listCategories,
  listGoals,
  listInvestments,
  listLiabilities,
  listLoans,
  listRelatives,
  listTransactions,
} from "@/src/db/repository";
import { formatDate, formatINR } from "@/src/utils/format";
import { dataBus } from "@/src/db/bus";

async function writeAndShare(filename: string, content: string, mime: string): Promise<string> {
  const path = FileSystem.documentDirectory + filename;
  await FileSystem.writeAsStringAsync(path, content, { encoding: FileSystem.EncodingType.UTF8 });
  if (Platform.OS !== "web") {
    const available = await Sharing.isAvailableAsync();
    if (available) await Sharing.shareAsync(path, { mimeType: mime, dialogTitle: "Save file" });
  }
  return path;
}

async function writeBase64AndShare(filename: string, base64: string, mime: string): Promise<string> {
  const path = FileSystem.documentDirectory + filename;
  await FileSystem.writeAsStringAsync(path, base64, { encoding: FileSystem.EncodingType.Base64 });
  if (Platform.OS !== "web") {
    const available = await Sharing.isAvailableAsync();
    if (available) await Sharing.shareAsync(path, { mimeType: mime });
  }
  return path;
}

// ---------- Backup / Restore ----------

export async function exportBackup(): Promise<string> {
  const [accounts, categories, transactions, assets, liabilities, investments, loans, relatives, goals] = await Promise.all([
    listAccounts(), listCategories(), listTransactions(), listAssets(), listLiabilities(), listInvestments(), listLoans(), listRelatives(), listGoals(),
  ]);
  const payload = {
    version: 1, exportedAt: new Date().toISOString(),
    accounts, categories, transactions, assets, liabilities, investments, loans, relatives, goals,
  };
  const filename = `finvault-backup-${new Date().toISOString().slice(0, 10)}.json`;
  return await writeAndShare(filename, JSON.stringify(payload, null, 2), "application/json");
}

export async function importBackup(): Promise<{ ok: boolean; message: string }> {
  const res = await DocumentPicker.getDocumentAsync({ type: "application/json", copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.[0]) return { ok: false, message: "Cancelled" };
  const uri = res.assets[0].uri;
  const raw = await FileSystem.readAsStringAsync(uri);
  let data: any;
  try { data = JSON.parse(raw); } catch { return { ok: false, message: "Invalid JSON" }; }
  if (!data || typeof data !== "object" || !Array.isArray(data.accounts)) return { ok: false, message: "Not a FinVault backup" };

  const db = await getDB();
  // Wipe existing tables and restore.
  await db.execAsync(`
    DELETE FROM transactions;
    DELETE FROM accounts;
    DELETE FROM categories;
    DELETE FROM assets;
    DELETE FROM liabilities;
    DELETE FROM investments;
    DELETE FROM loans;
    DELETE FROM loan_payments;
    DELETE FROM relatives;
    DELETE FROM relative_payments;
    DELETE FROM goals;
    DELETE FROM goal_contributions;
  `);

  const insert = async (table: string, cols: string[], rows: any[]) => {
    if (!rows?.length) return;
    const placeholders = cols.map(() => "?").join(",");
    for (const r of rows) {
      await db.runAsync(`INSERT INTO ${table} (${cols.join(",")}) VALUES (${placeholders})`, cols.map((c) => r[c] ?? null));
    }
  };

  await insert("accounts", ["id", "name", "bank", "type", "opening_balance", "color", "created_at"], data.accounts);
  await insert("categories", ["id", "name", "kind", "icon", "color"], data.categories ?? []);
  await insert("transactions", ["id", "kind", "amount", "account_id", "to_account_id", "category_id", "tags", "note", "date", "created_at"], (data.transactions ?? []).map((t: any) => ({
    ...t,
    // strip joined columns if present
    account_name: undefined, to_account_name: undefined, category_name: undefined,
  })));
  await insert("assets", ["id", "name", "type", "value", "note", "created_at"], data.assets ?? []);
  await insert("liabilities", ["id", "name", "type", "value", "note", "created_at"], data.liabilities ?? []);
  await insert("investments", ["id", "kind", "name", "units", "invested", "current_value", "account_id", "note", "created_at"], data.investments ?? []);
  await insert("loans", ["id", "name", "principal", "outstanding", "interest_rate", "emi", "next_due", "account_id", "note", "created_at"], data.loans ?? []);
  await insert("relatives", ["id", "name", "direction", "amount", "outstanding", "due_date", "account_id", "note", "created_at"], data.relatives ?? []);
  await insert("goals", ["id", "name", "target", "saved", "target_date", "icon", "created_at"], data.goals ?? []);

  dataBus.emit();
  return { ok: true, message: "Backup restored" };
}

// ---------- Export PDF ----------

export async function exportPDF(): Promise<string> {
  const [accounts, txns, invest, loans, rels, goals] = await Promise.all([
    listAccounts(), listTransactions({ limit: 500 }), listInvestments(), listLoans(), listRelatives(), listGoals(),
  ]);

  const tableRow = (cols: string[]) => `<tr>${cols.map((c) => `<td>${escape(c)}</td>`).join("")}</tr>`;
  const escape = (s: string) => String(s ?? "").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const html = `
  <html><head><style>
    body { font-family: -apple-system, Helvetica, Arial; padding: 24px; color: #111; }
    h1 { font-size: 22px; margin: 0 0 4px; }
    h2 { font-size: 15px; margin: 24px 0 6px; color: #059669; letter-spacing: 1px; text-transform: uppercase; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #e5e5e5; }
    th { background: #f5f5f5; font-weight: 600; }
    .muted { color: #737373; font-size: 11px; }
  </style></head><body>
    <h1>FinVault Report</h1>
    <div class="muted">Generated ${formatDate(new Date().toISOString())}</div>

    <h2>Accounts</h2>
    <table><thead><tr><th>Name</th><th>Bank</th><th>Type</th><th>Opening</th></tr></thead>
    <tbody>${accounts.map((a) => tableRow([a.name, a.bank || "-", a.type, formatINR(a.opening_balance)])).join("")}</tbody></table>

    <h2>Transactions</h2>
    <table><thead><tr><th>Date</th><th>Type</th><th>Account</th><th>Category</th><th>Amount</th><th>Note</th></tr></thead>
    <tbody>${txns.map((t) => tableRow([formatDate(t.date), t.kind, t.account_name || "", t.category_name || "-", formatINR(t.amount), t.note || ""])).join("")}</tbody></table>

    <h2>Investments</h2>
    <table><thead><tr><th>Kind</th><th>Name</th><th>Invested</th><th>Current</th><th>P/L</th></tr></thead>
    <tbody>${invest.map((i) => tableRow([i.kind, i.name, formatINR(i.invested), formatINR(i.current_value), formatINR(i.current_value - i.invested)])).join("")}</tbody></table>

    <h2>Loans</h2>
    <table><thead><tr><th>Name</th><th>Principal</th><th>Outstanding</th><th>EMI</th><th>Rate</th><th>Due</th></tr></thead>
    <tbody>${loans.map((l) => tableRow([l.name, formatINR(l.principal), formatINR(l.outstanding), formatINR(l.emi), `${l.interest_rate}%`, l.next_due ? formatDate(l.next_due) : "-"])).join("")}</tbody></table>

    <h2>Relatives</h2>
    <table><thead><tr><th>Name</th><th>Direction</th><th>Amount</th><th>Outstanding</th></tr></thead>
    <tbody>${rels.map((r) => tableRow([r.name, r.direction, formatINR(r.amount), formatINR(r.outstanding)])).join("")}</tbody></table>

    <h2>Goals</h2>
    <table><thead><tr><th>Name</th><th>Target</th><th>Saved</th></tr></thead>
    <tbody>${goals.map((g) => tableRow([g.name, formatINR(g.target), formatINR(g.saved)])).join("")}</tbody></table>
  </body></html>`;

  const { uri } = await Print.printToFileAsync({ html });
  if (Platform.OS !== "web") {
    const available = await Sharing.isAvailableAsync();
    if (available) await Sharing.shareAsync(uri, { mimeType: "application/pdf" });
  }
  return uri;
}

// ---------- Export Excel ----------

export async function exportExcel(): Promise<string> {
  const [accounts, txns, invest, loans, rels, goals, assets, liabs] = await Promise.all([
    listAccounts(), listTransactions({ limit: 5000 }), listInvestments(), listLoans(), listRelatives(), listGoals(), listAssets(), listLiabilities(),
  ]);

  const wb = XLSX.utils.book_new();
  const add = (name: string, rows: any[]) => XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), name);

  add("Accounts", accounts);
  add("Transactions", txns.map((t) => ({
    date: formatDate(t.date), kind: t.kind, amount: t.amount,
    account: t.account_name || "", to_account: t.to_account_name || "",
    category: t.category_name || "", tags: t.tags || "", note: t.note || "",
  })));
  add("Investments", invest);
  add("Loans", loans);
  add("Relatives", rels);
  add("Goals", goals);
  add("Assets", assets);
  add("Liabilities", liabs);

  const base64 = XLSX.write(wb, { type: "base64", bookType: "xlsx" });
  const filename = `finvault-report-${new Date().toISOString().slice(0, 10)}.xlsx`;
  return await writeBase64AndShare(filename, base64, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}
