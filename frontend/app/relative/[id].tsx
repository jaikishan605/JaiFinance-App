import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { LabeledInput, PrimaryButton, ScreenHeader } from "@/src/components/Form";
import { toast } from "@/src/components/Toast";
import { dataBus, useDataRefresh } from "@/src/db/bus";
import { deleteRelative, listRelatives, Relative, repayRelative } from "@/src/db/repository";
import { font, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";
import { formatINR, todayISO } from "@/src/utils/format";

export default function RelativeDetail() {
  const { theme } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tick = useDataRefresh();
  const [rel, setRel] = useState<Relative | null>(null);
  const [amt, setAmt] = useState("");
  const [date, setDate] = useState(todayISO());

  const load = useCallback(async () => {
    if (!id) return;
    const all = await listRelatives();
    setRel(all.find((x) => x.id === id) || null);
  }, [id]);

  useEffect(() => { load(); }, [load, tick]);

  if (!rel) return <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} />;
  const pct = rel.amount ? ((rel.amount - rel.outstanding) / rel.amount) * 100 : 0;

  const doRepay = async () => {
    const v = parseFloat(amt) || 0;
    if (v <= 0) return toast.error("Enter amount");
    await repayRelative(rel.id, v, rel.account_id, date);
    dataBus.emit();
    toast.success("Recorded");
    setAmt("");
  };
  const onDelete = async () => {
    await deleteRelative(rel.id);
    dataBus.emit();
    toast.success("Deleted");
    router.back();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title={rel.name} right={<Pressable testID="delete-rel-btn" onPress={onDelete}><Feather name="trash-2" size={20} color={theme.error} /></Pressable>} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <GlassCard padded>
          <Text style={{ color: theme.textMuted, fontSize: font.sm }}>{rel.direction === "given" ? "MONEY GIVEN" : "MONEY BORROWED"}</Text>
          <Text style={{ color: rel.direction === "given" ? theme.brand : theme.error, fontSize: 32, fontWeight: "500", marginTop: 4 }}>{formatINR(rel.outstanding)}</Text>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 4 }}>of {formatINR(rel.amount)} total · {pct.toFixed(0)}% settled</Text>
        </GlassCard>
        <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>{rel.direction === "given" ? "RECORD REPAYMENT RECEIVED" : "RECORD REPAYMENT PAID"}</Text>
        <LabeledInput label="Amount" testID="rel-repay-amt" value={amt} onChangeText={setAmt} keyboardType="decimal-pad" />
        <LabeledInput label="Date" testID="rel-repay-date" value={date} onChangeText={setDate} />
        <PrimaryButton label="Record" onPress={doRepay} testID="rel-repay-btn" />
      </ScrollView>
    </SafeAreaView>
  );
}
