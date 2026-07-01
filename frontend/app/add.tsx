import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { GhostButton, LabeledInput, OptionRow, PrimaryButton, ScreenHeader } from "@/src/components/Form";
import { toast } from "@/src/components/Toast";
import { dataBus } from "@/src/db/bus";
import {
  Account,
  Category,
  createTransaction,
  listAccounts,
  listCategories,
} from "@/src/db/repository";
import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";
import { formatDate, todayISO } from "@/src/utils/format";

type Kind = "income" | "expense" | "transfer";

export default function AddTransaction() {
  const { theme } = useTheme();
  const router = useRouter();

  const [kind, setKind] = useState<Kind>("expense");
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState<string | null>(null);
  const [toAccountId, setToAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [date, setDate] = useState(todayISO());
  const [tags, setTags] = useState("");

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    (async () => {
      const [a, c] = await Promise.all([listAccounts(), listCategories()]);
      setAccounts(a);
      setCategories(c);
      if (a.length && !accountId) setAccountId(a[0].id);
    })();
  }, []);

  const currentCats = categories.filter((c) => c.kind === kind);

  const save = useCallback(async () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return toast.error("Enter a valid amount");
    if (!accountId) return toast.error("Select an account");
    if (kind === "transfer" && (!toAccountId || toAccountId === accountId)) return toast.error("Choose a different destination account");

    await createTransaction({
      kind,
      amount: amt,
      account_id: accountId,
      to_account_id: kind === "transfer" ? toAccountId : null,
      category_id: kind === "transfer" ? null : categoryId,
      tags: tags || null,
      note: note || null,
      date,
    });
    dataBus.emit();
    toast.success("Transaction added");
    router.back();
  }, [amount, accountId, kind, toAccountId, categoryId, tags, note, date, router]);

  const noAccounts = accounts.length === 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title="New Transaction" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <OptionRow
            label="Type"
            value={kind}
            onChange={setKind}
            testIDPrefix="kind"
            options={[
              { value: "expense", label: "Expense" },
              { value: "income", label: "Income" },
              { value: "transfer", label: "Transfer" },
            ]}
          />

          <GlassCard padded>
            <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>AMOUNT (\u20B9)</Text>
            <LabeledInput
              label=""
              testID="amount-input"
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
              placeholder="0"
              style={{ fontSize: 28, backgroundColor: "transparent", borderColor: "transparent", padding: 0 }}
            />
          </GlassCard>

          {noAccounts ? (
            <View style={{ padding: spacing.md, borderWidth: 1, borderColor: theme.error, borderRadius: radius.md }}>
              <Text style={{ color: theme.error, fontSize: font.sm }}>Please add a bank account first.</Text>
              <Pressable testID="go-add-account" onPress={() => router.replace("/account/edit")} style={{ marginTop: 8 }}>
                <Text style={{ color: theme.brand, fontSize: font.sm, fontWeight: "500" }}>Add Account →</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <OptionRow
                label={kind === "transfer" ? "From Account" : "Account"}
                value={accountId || ""}
                onChange={(v) => setAccountId(v || null)}
                testIDPrefix="account"
                options={accounts.map((a) => ({ value: a.id, label: a.name }))}
              />

              {kind === "transfer" && (
                <OptionRow
                  label="To Account"
                  value={toAccountId || ""}
                  onChange={(v) => setToAccountId(v || null)}
                  testIDPrefix="to-account"
                  options={accounts.filter((a) => a.id !== accountId).map((a) => ({ value: a.id, label: a.name }))}
                />
              )}

              {kind !== "transfer" && (
                <OptionRow
                  label="Category"
                  value={categoryId || ""}
                  onChange={(v) => setCategoryId(v || null)}
                  testIDPrefix="category"
                  options={currentCats.map((c) => ({ value: c.id, label: c.name }))}
                />
              )}
            </>
          )}

          <LabeledInput label="Date (YYYY-MM-DD)" testID="date-input" value={date} onChangeText={setDate} placeholder="2025-01-01" hint={"Preview: " + formatDate(date)} />
          <LabeledInput label="Note" testID="note-input" value={note} onChangeText={setNote} placeholder="Optional description" />
          <LabeledInput label="Tags" testID="tags-input" value={tags} onChangeText={setTags} placeholder="e.g. work, urgent" />

          <View style={{ height: spacing.md }} />
          <PrimaryButton label="Save Transaction" onPress={save} testID="save-transaction-btn" disabled={noAccounts} />
          <GhostButton label="Cancel" onPress={() => router.back()} testID="cancel-btn" />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
