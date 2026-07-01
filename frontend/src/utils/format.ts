// Formatting helpers. Currency locked to INR per user choice.
// Date format DD/MM/YYYY.

export function formatINR(amount: number, opts?: { compact?: boolean; sign?: boolean }): string {
  const value = Number.isFinite(amount) ? amount : 0;
  if (opts?.compact) {
    const abs = Math.abs(value);
    let out = "";
    if (abs >= 1_00_00_000) out = (value / 1_00_00_000).toFixed(2) + " Cr";
    else if (abs >= 1_00_000) out = (value / 1_00_000).toFixed(2) + " L";
    else if (abs >= 1_000) out = (value / 1_000).toFixed(1) + " K";
    else out = value.toFixed(0);
    return "\u20B9" + (opts.sign && value > 0 ? "+" : "") + out;
  }
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(Math.abs(value));
  const prefix = value < 0 ? "-" : opts?.sign && value > 0 ? "+" : "";
  return prefix + "\u20B9" + formatted;
}

export function formatDate(iso: string): string {
  // Expect ISO YYYY-MM-DD or datetime; return DD/MM/YYYY
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = d.getFullYear();
  return `${dd}/${mm}/${yy}`;
}

export function todayISO(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = d.getFullYear();
  return `${yy}-${mm}-${dd}`;
}

export function monthLabel(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-IN", { month: "short", year: "numeric" });
}
