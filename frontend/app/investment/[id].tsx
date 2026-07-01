import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { ScreenHeader, LabeledInput, PrimaryButton } from "@/src/components/Form";
import { toast } from "@/src/components/Toast";
import { dataBus } from "@/src/db/bus";
import { deleteInvestment, Investment, listInvestments, updateInvestment } from "@/src/db/repository";
import { font, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";
import { formatINR } from "@/src/utils/format";

export default function InvestmentDetail() {
  const { theme } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [inv, setInv] = useState<Investment | null>(null);
  const [current, setCurrent] = useState("");

  useEffect(() => {
    (async () => {
      const all = await listInvestments();
      const i = all.find((x) => x.id === id) || null;
      setInv(i);
      if (i) setCurrent(String(i.current_value));
    })();
  }, [id]);

  if (!inv) return <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} />;
  const pnl = inv.current_value - inv.invested;
  const pct = inv.invested ? (pnl / inv.invested) * 100 : 0;

  const updateVal = async () => {
    const v = parseFloat(current);
    if (Number.isNaN(v) || v < 0) return toast.error("Enter valid value");
    await updateInvestment(inv.id, { current_value: v });
    dataBus.emit();
    toast.success("Updated");
    router.back();
  };

  const onDelete = async () => {
    await deleteInvestment(inv.id);
    dataBus.emit();
    toast.success("Deleted");
    router.back();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title={inv.name} right={<Pressable testID="delete-inv-btn" onPress={onDelete}><Feather name="trash-2" size={20} color={theme.error} /></Pressable>} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <GlassCard padded>
          <Text style={{ color: theme.textMuted, fontSize: font.sm }}>{inv.kind === "stock" ? "STOCK" : "MUTUAL FUND"}</Text>
          <Text style={{ color: theme.text, fontSize: 32, fontWeight: "500", marginTop: 4 }}>{formatINR(inv.current_value)}</Text>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: spacing.md }}>
            <View><Text style={{ color: theme.textMuted, fontSize: font.sm }}>Invested</Text><Text style={{ color: theme.text, fontSize: font.lg }}>{formatINR(inv.invested)}</Text></View>
            <View><Text style={{ color: theme.textMuted, fontSize: font.sm }}>Units</Text><Text style={{ color: theme.text, fontSize: font.lg }}>{inv.units}</Text></View>
            <View style={{ alignItems: "flex-end" }}><Text style={{ color: theme.textMuted, fontSize: font.sm }}>P/L</Text><Text style={{ color: pnl >= 0 ? theme.brand : theme.error, fontSize: font.lg, fontWeight: "500" }}>{formatINR(pnl, { sign: true })} ({pct.toFixed(2)}%)</Text></View>
          </View>
        </GlassCard>
        <LabeledInput label="Update Current Value" testID="update-value-input" value={current} onChangeText={setCurrent} keyboardType="decimal-pad" />
        <PrimaryButton label="Save" onPress={updateVal} testID="update-value-btn" />
      </ScrollView>
    </SafeAreaView>
  );
}
