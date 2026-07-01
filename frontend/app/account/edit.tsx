import { useRouter } from "expo-router";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { GhostButton, LabeledInput, OptionRow, PrimaryButton } from "@/src/components/Form";
import { FormScreen } from "@/src/components/Form";
import { toast } from "@/src/components/Toast";
import { dataBus } from "@/src/db/bus";
import { createAccount } from "@/src/db/repository";
import { spacing } from "@/src/theme/colors";

const TYPES = [
  { value: "savings", label: "Savings" },
  { value: "current", label: "Current" },
  { value: "credit", label: "Credit Card" },
  { value: "cash", label: "Cash" },
  { value: "wallet", label: "Wallet" },
];

const COLORS = ["#00D084", "#F59E0B", "#EF4444", "#8B5CF6", "#3B82F6", "#EC4899"];

export default function AccountEdit() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [bank, setBank] = useState("");
  const [type, setType] = useState("savings");
  const [opening, setOpening] = useState("");
  const [color, setColor] = useState(COLORS[0]);

  const save = async () => {
    if (!name.trim()) return toast.error("Enter account name");
    const bal = parseFloat(opening) || 0;
    await createAccount({ name: name.trim(), bank: bank.trim() || null, type, opening_balance: bal, color });
    dataBus.emit();
    toast.success("Account added");
    router.back();
  };

  return (
    <FormScreen title="New Account" testID="account-edit-screen">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ gap: spacing.md, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <LabeledInput label="Account Name" testID="acc-name" value={name} onChangeText={setName} placeholder="e.g. HDFC Salary" />
          <LabeledInput label="Bank / Provider" testID="acc-bank" value={bank} onChangeText={setBank} placeholder="e.g. HDFC Bank" />
          <OptionRow label="Type" value={type} onChange={setType} options={TYPES} testIDPrefix="acc-type" />
          <LabeledInput label="Opening Balance" testID="acc-opening" value={opening} onChangeText={setOpening} keyboardType="decimal-pad" placeholder="0" />
          <OptionRow label="Color" value={color} onChange={setColor} options={COLORS.map((c) => ({ value: c, label: c }))} testIDPrefix="acc-color" />
          <View style={{ height: spacing.md }} />
          <PrimaryButton label="Save Account" onPress={save} testID="save-account-btn" />
          <GhostButton label="Cancel" onPress={() => router.back()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </FormScreen>
  );
}
