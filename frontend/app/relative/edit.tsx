import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { FormScreen, GhostButton, LabeledInput, OptionRow, PrimaryButton } from "@/src/components/Form";
import { toast } from "@/src/components/Toast";
import { dataBus } from "@/src/db/bus";
import { Account, createRelative, listAccounts } from "@/src/db/repository";
import { spacing } from "@/src/theme/colors";
import { formatDate, todayISO } from "@/src/utils/format";

export default function RelativeEdit() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [direction, setDirection] = useState<"given" | "borrowed">("given");
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");
  const [accountId, setAccountId] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [note, setNote] = useState("");

  useEffect(() => {
    listAccounts().then((a) => { setAccounts(a); if (a.length) setAccountId(a[0].id); });
  }, []);

  const save = async () => {
    if (!name.trim()) return toast.error("Enter person's name");
    const a = parseFloat(amount) || 0;
    if (a <= 0) return toast.error("Enter amount");
    await createRelative({
      name: name.trim(),
      direction,
      amount: a,
      outstanding: a,
      due_date: due || null,
      account_id: accountId,
      note: note || null,
    });
    dataBus.emit();
    toast.success("Saved");
    router.back();
  };

  return (
    <FormScreen title="Relative / Friend">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ gap: spacing.md, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <OptionRow label="Direction" value={direction} onChange={setDirection} testIDPrefix="rel-dir" options={[{ value: "given", label: "Money Given" }, { value: "borrowed", label: "Money Borrowed" }]} />
          <LabeledInput label="Person Name" testID="rel-name" value={name} onChangeText={setName} placeholder="e.g. Rahul" />
          <LabeledInput label="Amount" testID="rel-amount" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" />
          <LabeledInput label="Due Date (optional, YYYY-MM-DD)" testID="rel-due" value={due} onChangeText={setDue} placeholder="" hint={due ? "Preview: " + formatDate(due) : undefined} />
          {accounts.length > 0 && (
            <OptionRow label="Bank Account" value={accountId || ""} onChange={(v) => setAccountId(v || null)} testIDPrefix="rel-account" options={accounts.map((a) => ({ value: a.id, label: a.name }))} />
          )}
          <LabeledInput label="Note" testID="rel-note" value={note} onChangeText={setNote} placeholder="Optional" />
          <View style={{ height: spacing.md }} />
          <PrimaryButton label="Save" onPress={save} testID="save-relative-btn" />
          <GhostButton label="Cancel" onPress={() => router.back()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </FormScreen>
  );
}
