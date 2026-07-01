import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TransactionRow } from "@/app/tabs/dashboard";
import { ScreenHeader } from "@/src/components/Form";
import { EmptyState, Pill } from "@/src/components/UI";
import { useDataRefresh } from "@/src/db/bus";
import { listTransactions, Transaction } from "@/src/db/repository";
import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";

const KINDS: { key: string; label: string }[] = [
  { key: "", label: "All" },
  { key: "income", label: "Income" },
  { key: "expense", label: "Expense" },
  { key: "transfer", label: "Transfer" },
];

export default function TransactionsList() {
  const { theme } = useTheme();
  const router = useRouter();
  const tick = useDataRefresh();
  const [kind, setKind] = useState("");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<Transaction[]>([]);

  const load = useCallback(async () => {
    setRows(await listTransactions({ kind: kind || undefined, search: search || undefined }));
  }, [kind, search]);

  useEffect(() => { load(); }, [load, tick]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title="Transactions" />
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: theme.bgSecondary, borderColor: theme.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md }}>
          <Feather name="search" size={16} color={theme.textMuted} />
          <TextInput
            testID="txn-search-input"
            placeholder="Search note or tags"
            placeholderTextColor={theme.textMuted}
            value={search}
            onChangeText={setSearch}
            style={{ flex: 1, color: theme.text, paddingVertical: 10, paddingHorizontal: 8, fontSize: font.base }}
          />
        </View>
      </View>
      <View style={{ height: 56, justifyContent: "center" }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}
        >
          {KINDS.map((k) => (
            <Pill key={k.key || "all"} label={k.label} active={kind === k.key} onPress={() => setKind(k.key)} testID={`filter-${k.key || "all"}`} />
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 40, gap: spacing.sm }} showsVerticalScrollIndicator={false}>
        {rows.length === 0 ? (
          <EmptyState title="No transactions match" subtitle="Try changing filters or add a new one." icon={<Feather name="file-text" size={28} color={theme.textMuted} />} />
        ) : (
          rows.map((t) => (
            <TransactionRow key={t.id} t={t} onPress={() => router.push({ pathname: "/transaction/[id]", params: { id: t.id } })} />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
