import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { LabeledInput, OptionRow, PrimaryButton, ScreenHeader } from "@/src/components/Form";
import { toast } from "@/src/components/Toast";
import { dataBus, useDataRefresh } from "@/src/db/bus";
import { Account, contributeToGoal, deleteGoal, Goal, listAccounts, listGoals } from "@/src/db/repository";
import { font, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";
import { formatINR, todayISO } from "@/src/utils/format";

export default function GoalDetail() {
  const { theme } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tick = useDataRefresh();
  const [goal, setGoal] = useState<Goal | null>(null);
  const [amt, setAmt] = useState("");
  const [date, setDate] = useState(todayISO());
  const [accountId, setAccountId] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);

  const load = useCallback(async () => {
    if (!id) return;
    const [all, accs] = await Promise.all([listGoals(), listAccounts()]);
    setGoal(all.find((g) => g.id === id) || null);
    setAccounts(accs);
    if (accs.length && !accountId) setAccountId(accs[0].id);
  }, [id, accountId]);

  useEffect(() => { load(); }, [load, tick]);

  if (!goal) return <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} />;
  const pct = goal.target ? Math.min(100, (goal.saved / goal.target) * 100) : 0;

  const contribute = async () => {
    const v = parseFloat(amt) || 0;
    if (v <= 0) return toast.error("Enter amount");
    await contributeToGoal(goal.id, v, accountId, date);
    dataBus.emit();
    toast.success("Contribution recorded");
    setAmt("");
  };
  const onDelete = async () => {
    await deleteGoal(goal.id);
    dataBus.emit();
    router.back();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title={goal.name} right={<Pressable testID="delete-goal-btn" onPress={onDelete}><Feather name="trash-2" size={20} color={theme.error} /></Pressable>} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <GlassCard padded>
          <Text style={{ color: theme.textMuted, fontSize: font.sm }}>PROGRESS</Text>
          <Text style={{ color: theme.text, fontSize: 32, fontWeight: "500", marginTop: 4 }}>{formatINR(goal.saved)}</Text>
          <Text style={{ color: theme.textMuted, fontSize: font.sm }}>of {formatINR(goal.target)}</Text>
          <View style={{ marginTop: spacing.md, height: 10, borderRadius: 5, backgroundColor: theme.divider, overflow: "hidden" }}>
            <View style={{ width: `${pct}%`, height: "100%", backgroundColor: theme.brand }} />
          </View>
          <Text style={{ color: theme.brand, fontSize: font.sm, marginTop: 8 }}>{pct.toFixed(1)}% complete</Text>
        </GlassCard>
        <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>ADD CONTRIBUTION</Text>
        <LabeledInput label="Amount" testID="goal-contrib-amt" value={amt} onChangeText={setAmt} keyboardType="decimal-pad" />
        <LabeledInput label="Date" testID="goal-contrib-date" value={date} onChangeText={setDate} />
        {accounts.length > 0 && (
          <OptionRow label="From Account" value={accountId || ""} onChange={(v) => setAccountId(v || null)} testIDPrefix="goal-account" options={accounts.map((a) => ({ value: a.id, label: a.name }))} />
        )}
        <PrimaryButton label="Contribute" onPress={contribute} testID="goal-contribute-btn" />
      </ScrollView>
    </SafeAreaView>
  );
}
