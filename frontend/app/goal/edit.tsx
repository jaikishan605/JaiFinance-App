import { useRouter } from "expo-router";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { FormScreen, GhostButton, LabeledInput, PrimaryButton } from "@/src/components/Form";
import { toast } from "@/src/components/Toast";
import { dataBus } from "@/src/db/bus";
import { createGoal } from "@/src/db/repository";
import { spacing } from "@/src/theme/colors";
import { formatDate } from "@/src/utils/format";

export default function GoalEdit() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [saved, setSaved] = useState("");
  const [date, setDate] = useState("");

  const save = async () => {
    if (!name.trim()) return toast.error("Enter goal name");
    const t = parseFloat(target) || 0;
    if (t <= 0) return toast.error("Enter target amount");
    await createGoal({ name: name.trim(), target: t, saved: parseFloat(saved) || 0, target_date: date || null, icon: null });
    dataBus.emit();
    toast.success("Goal added");
    router.back();
  };

  return (
    <FormScreen title="New Savings Goal">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ gap: spacing.md, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <LabeledInput label="Goal Name" testID="goal-name" value={name} onChangeText={setName} placeholder="e.g. Emergency Fund" />
          <LabeledInput label="Target Amount" testID="goal-target" value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="0" />
          <LabeledInput label="Already Saved" testID="goal-saved" value={saved} onChangeText={setSaved} keyboardType="decimal-pad" placeholder="0" />
          <LabeledInput label="Target Date (optional, YYYY-MM-DD)" testID="goal-date" value={date} onChangeText={setDate} hint={date ? "Preview: " + formatDate(date) : undefined} />
          <View style={{ height: spacing.md }} />
          <PrimaryButton label="Save Goal" onPress={save} testID="save-goal-btn" />
          <GhostButton label="Cancel" onPress={() => router.back()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </FormScreen>
  );
}
