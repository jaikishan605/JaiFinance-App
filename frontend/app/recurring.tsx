import { Feather } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { LabeledInput, OptionRow, PrimaryButton, ScreenHeader } from "@/src/components/Form";
import { EmptyState } from "@/src/components/UI";
import { toast } from "@/src/components/Toast";
import { getDB, uid } from "@/src/db/database";
import { Account, listAccounts, listCategories, Category } from "@/src/db/repository";
import { cancelReminder, scheduleReminder } from "@/src/utils/notifications";
import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";
import { formatDate, formatINR, todayISO } from "@/src/utils/format";

type Recurring = {
  id: string;
  kind: "income" | "expense" | "emi";
  amount: number;
  account_id: string;
  category_id: string | null;
  frequency: "daily" | "weekly" | "monthly";
  next_run: string;
  note: string | null;
  notification_id: string | null;
  active: number;
  created_at: string;
};

export default function RecurringScreen() {
  const { theme } = useTheme();
  const [items, setItems] = useState<Recurring[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [kind, setKind] = useState<Recurring["kind"]>("expense");
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState<string | null>(null);
  const [freq, setFreq] = useState<Recurring["frequency"]>("monthly");
  const [nextRun, setNextRun] = useState(todayISO());
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    const db = await getDB();
    const [rows, accs, cats] = await Promise.all([
      db.getAllAsync<Recurring>("SELECT * FROM recurring ORDER BY next_run ASC"),
      listAccounts(),
      listCategories(),
    ]);
    setItems(rows);
    setAccounts(accs);
    setCategories(cats);
    if (accs.length && !accountId) setAccountId(accs[0].id);
  }, [accountId]);

  useEffect(() => { load(); }, [load]);

  const add = async () => {
    const amt = parseFloat(amount) || 0;
    if (amt <= 0) return toast.error("Enter amount");
    if (!accountId) return toast.error("Add an account first");
    const db = await getDB();
    const id = uid("rec");
    const label = kind === "emi" ? "EMI Reminder" : kind === "income" ? "Income Reminder" : "Expense Reminder";
    const notif = await scheduleReminder(label, `\u20B9${amt} on ${formatDate(nextRun)}`, nextRun);
    await db.runAsync(
      "INSERT INTO recurring (id, kind, amount, account_id, category_id, frequency, next_run, note, notification_id, active, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
      [id, kind, amt, accountId, null, freq, nextRun, note || null, notif, 1, new Date().toISOString()],
    );
    setAmount(""); setNote("");
    toast.success("Reminder saved");
    load();
  };

  const remove = async (r: Recurring) => {
    const db = await getDB();
    if (r.notification_id) await cancelReminder(r.notification_id);
    await db.runAsync("DELETE FROM recurring WHERE id=?", [r.id]);
    load();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title="Recurring & Reminders" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <GlassCard padded>
            <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>NEW REMINDER</Text>
            <View style={{ height: spacing.sm }} />
            <OptionRow label="Kind" value={kind} onChange={setKind} testIDPrefix="rec-kind" options={[{ value: "expense", label: "Expense" }, { value: "income", label: "Income" }, { value: "emi", label: "EMI" }]} />
            <View style={{ height: spacing.sm }} />
            <LabeledInput label="Amount" testID="rec-amt" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
            <View style={{ height: spacing.sm }} />
            <OptionRow label="Frequency" value={freq} onChange={setFreq} testIDPrefix="rec-freq" options={[{ value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }]} />
            <View style={{ height: spacing.sm }} />
            <LabeledInput label="Next Run (YYYY-MM-DD)" testID="rec-next" value={nextRun} onChangeText={setNextRun} hint={"Preview: " + formatDate(nextRun)} />
            <View style={{ height: spacing.sm }} />
            {accounts.length > 0 && (
              <OptionRow label="Account" value={accountId || ""} onChange={(v) => setAccountId(v || null)} testIDPrefix="rec-account" options={accounts.map((a) => ({ value: a.id, label: a.name }))} />
            )}
            <View style={{ height: spacing.sm }} />
            <LabeledInput label="Note" testID="rec-note" value={note} onChangeText={setNote} placeholder="Optional" />
            <View style={{ height: spacing.sm }} />
            <PrimaryButton label="Save Reminder" onPress={add} testID="rec-save-btn" />
          </GlassCard>

          <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>SCHEDULED</Text>
          {items.length === 0 ? (
            <EmptyState title="No reminders" subtitle="Add EMIs and monthly bills to be reminded on time." icon={<Feather name="bell" size={26} color={theme.textMuted} />} />
          ) : items.map((r) => (
            <View key={r.id} style={{ padding: spacing.md, borderRadius: radius.md, borderColor: theme.border, borderWidth: 1, backgroundColor: theme.bgSecondary, flexDirection: "row", alignItems: "center", gap: spacing.md }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: theme.brandTint, alignItems: "center", justifyContent: "center" }}>
                <Feather name="bell" size={16} color={theme.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontSize: font.base, fontWeight: "500" }}>{r.kind.toUpperCase()} {formatINR(r.amount, { compact: true })} · {r.frequency}</Text>
                <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 2 }}>Next: {formatDate(r.next_run)}{r.note ? " · " + r.note : ""}</Text>
              </View>
              <Pressable testID={`rec-del-${r.id}`} onPress={() => remove(r)}>
                <Feather name="trash-2" size={18} color={theme.error} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
