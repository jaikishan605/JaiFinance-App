import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { FormScreen, GhostButton, LabeledInput, OptionRow, PrimaryButton } from "@/src/components/Form";
import { toast } from "@/src/components/Toast";
import { dataBus } from "@/src/db/bus";
import { Account, createLoan, listAccounts } from "@/src/db/repository";
import { spacing } from "@/src/theme/colors";
import { formatDate, todayISO } from "@/src/utils/format";
import { scheduleReminder } from "@/src/utils/notifications";

export default function LoanEdit() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [principal, setPrincipal] = useState("");
  const [outstanding, setOutstanding] = useState("");
  const [emi, setEmi] = useState("");
  const [rate, setRate] = useState("");
  const [due, setDue] = useState(todayISO());
  const [accountId, setAccountId] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [note, setNote] = useState("");

  useEffect(() => { listAccounts().then(setAccounts); }, []);

  const save = async () => {
    if (!name.trim()) return toast.error("Enter loan name");
    const p = parseFloat(principal) || 0;
    const o = parseFloat(outstanding) || p;
    const e = parseFloat(emi) || 0;
    const r = parseFloat(rate) || 0;
    if (p <= 0) return toast.error("Enter principal");
    const loan = await createLoan({ name: name.trim(), principal: p, outstanding: o, interest_rate: r, emi: e, next_due: due || null, account_id: accountId, note: note || null });
    // Offline reminder for EMI due (mobile only, silently ignored on web)
    if (due && e > 0) {
      scheduleReminder(`EMI due: ${loan.name}`, `Pay \u20B9${e} on ${formatDate(due)}`, due).catch(() => {});
    }
    dataBus.emit();
    toast.success("Loan added");
    router.back();
  };

  return (
    <FormScreen title="New Loan">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ gap: spacing.md, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <LabeledInput label="Loan Name" testID="loan-name" value={name} onChangeText={setName} placeholder="e.g. Home Loan" />
          <LabeledInput label="Principal" testID="loan-principal" value={principal} onChangeText={setPrincipal} keyboardType="decimal-pad" placeholder="0" />
          <LabeledInput label="Outstanding" testID="loan-outstanding" value={outstanding} onChangeText={setOutstanding} keyboardType="decimal-pad" placeholder="Same as principal if fresh" />
          <LabeledInput label="EMI Amount" testID="loan-emi" value={emi} onChangeText={setEmi} keyboardType="decimal-pad" placeholder="0" />
          <LabeledInput label="Interest Rate (%)" testID="loan-rate" value={rate} onChangeText={setRate} keyboardType="decimal-pad" placeholder="0" />
          <LabeledInput label="Next Due (YYYY-MM-DD)" testID="loan-due" value={due} onChangeText={setDue} hint={"Preview: " + formatDate(due)} />
          {accounts.length > 0 && (
            <OptionRow label="EMI From Account" value={accountId || ""} onChange={(v) => setAccountId(v || null)} testIDPrefix="loan-account" options={accounts.map((a) => ({ value: a.id, label: a.name }))} />
          )}
          <LabeledInput label="Note" testID="loan-note" value={note} onChangeText={setNote} placeholder="Optional" />
          <View style={{ height: spacing.md }} />
          <PrimaryButton label="Save Loan" onPress={save} testID="save-loan-btn" />
          <GhostButton label="Cancel" onPress={() => router.back()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </FormScreen>
  );
}
