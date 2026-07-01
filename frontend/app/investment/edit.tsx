import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { FormScreen, GhostButton, LabeledInput, OptionRow, PrimaryButton } from "@/src/components/Form";
import { toast } from "@/src/components/Toast";
import { dataBus } from "@/src/db/bus";
import { Account, createInvestment, listAccounts } from "@/src/db/repository";
import { spacing } from "@/src/theme/colors";

export default function InvestmentEdit() {
  const router = useRouter();
  const { kind: kindParam } = useLocalSearchParams<{ kind: string }>();
  const [kind, setKind] = useState<"stock" | "mf">(kindParam === "mf" ? "mf" : "stock");
  const [name, setName] = useState("");
  const [units, setUnits] = useState("");
  const [invested, setInvested] = useState("");
  const [current, setCurrent] = useState("");
  const [accountId, setAccountId] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [note, setNote] = useState("");

  useEffect(() => {
    listAccounts().then((a) => {
      setAccounts(a);
      if (a.length && !accountId) setAccountId(a[0].id);
    });
  }, []);

  const save = async () => {
    if (!name.trim()) return toast.error("Enter investment name");
    const inv = parseFloat(invested) || 0;
    const cur = parseFloat(current) || inv;
    const un = parseFloat(units) || 0;
    if (inv <= 0) return toast.error("Enter invested amount");
    await createInvestment({ kind, name: name.trim(), units: un, invested: inv, current_value: cur, account_id: accountId, note: note || null });
    dataBus.emit();
    toast.success("Investment added");
    router.back();
  };

  return (
    <FormScreen title="New Investment">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ gap: spacing.md, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <OptionRow label="Type" value={kind} onChange={setKind} testIDPrefix="inv-kind" options={[{ value: "stock", label: "Stock" }, { value: "mf", label: "Mutual Fund" }]} />
          <LabeledInput label="Name" testID="inv-name" value={name} onChangeText={setName} placeholder="e.g. INFY / HDFC Flexi Cap" />
          <LabeledInput label="Units / Quantity" testID="inv-units" value={units} onChangeText={setUnits} keyboardType="decimal-pad" placeholder="0" />
          <LabeledInput label="Invested Amount" testID="inv-invested" value={invested} onChangeText={setInvested} keyboardType="decimal-pad" placeholder="0" />
          <LabeledInput label="Current Value" testID="inv-current" value={current} onChangeText={setCurrent} keyboardType="decimal-pad" placeholder="0" />
          {accounts.length > 0 && (
            <OptionRow label="Linked Account" value={accountId || ""} onChange={(v) => setAccountId(v || null)} testIDPrefix="inv-account" options={accounts.map((a) => ({ value: a.id, label: a.name }))} />
          )}
          <LabeledInput label="Note" testID="inv-note" value={note} onChangeText={setNote} placeholder="Optional" />
          <View style={{ height: spacing.md }} />
          <PrimaryButton label="Save Investment" onPress={save} testID="save-investment-btn" />
          <GhostButton label="Cancel" onPress={() => router.back()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </FormScreen>
  );
}
