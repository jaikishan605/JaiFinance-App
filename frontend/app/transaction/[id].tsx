import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { ScreenHeader } from "@/src/components/Form";
import { toast } from "@/src/components/Toast";
import { dataBus } from "@/src/db/bus";
import { deleteTransaction, listTransactions, Transaction } from "@/src/db/repository";
import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";
import { formatDate, formatINR } from "@/src/utils/format";

export default function TxnDetail() {
  const { theme } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [t, setT] = useState<Transaction | null>(null);

  useEffect(() => {
    (async () => {
      const all = await listTransactions();
      setT(all.find((x) => x.id === id) || null);
    })();
  }, [id]);

  if (!t) return <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} />;
  const onDelete = async () => {
    await deleteTransaction(t.id);
    dataBus.emit();
    toast.success("Deleted");
    router.back();
  };

  const rows = [
    ["Type", t.kind.toUpperCase()],
    ["Amount", formatINR(t.amount)],
    ["Date", formatDate(t.date)],
    ["Account", t.account_name || "-"],
    ...(t.to_account_name ? [["To Account", t.to_account_name]] : []),
    ...(t.category_name ? [["Category", t.category_name]] : []),
    ...(t.tags ? [["Tags", t.tags]] : []),
    ...(t.note ? [["Note", t.note]] : []),
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader
        title="Transaction"
        right={
          <Pressable testID="delete-txn-btn" onPress={onDelete}>
            <Feather name="trash-2" size={20} color={theme.error} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <GlassCard padded>
          {rows.map(([k, v]) => (
            <View key={k as string} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 8 }}>
              <Text style={{ color: theme.textMuted, fontSize: font.sm }}>{k}</Text>
              <Text style={{ color: theme.text, fontSize: font.base, fontWeight: "500", maxWidth: "70%", textAlign: "right" }}>{v}</Text>
            </View>
          ))}
        </GlassCard>
      </ScrollView>
    </SafeAreaView>
  );
}
