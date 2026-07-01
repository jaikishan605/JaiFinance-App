import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TransactionRow } from "@/app/tabs/dashboard";
import { ScreenHeader } from "@/src/components/Form";
import { EmptyState } from "@/src/components/UI";
import { listTransactions, Transaction } from "@/src/db/repository";
import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";

export default function GlobalSearch() {
  const { theme } = useTheme();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Transaction[]>([]);

  useEffect(() => {
    let cancel = false;
    (async () => {
      const list = q.trim().length >= 1 ? await listTransactions({ search: q.trim() }) : [];
      if (!cancel) setRows(list);
    })();
    return () => { cancel = true; };
  }, [q]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title="Search" />
      <View style={{ padding: spacing.lg }}>
        <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: theme.bgSecondary, borderColor: theme.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md }}>
          <Feather name="search" size={16} color={theme.textMuted} />
          <TextInput
            testID="global-search-input"
            autoFocus
            value={q}
            onChangeText={setQ}
            placeholder="Search transactions, notes, tags"
            placeholderTextColor={theme.textMuted}
            style={{ flex: 1, color: theme.text, paddingVertical: 10, paddingHorizontal: 8, fontSize: font.base }}
          />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: 40 }}>
        {q.length === 0 ? (
          <EmptyState title="Start typing to search" subtitle="Search notes and tags across all transactions." icon={<Feather name="search" size={28} color={theme.textMuted} />} />
        ) : rows.length === 0 ? (
          <EmptyState title="No results" />
        ) : (
          rows.map((t) => (
            <TransactionRow key={t.id} t={t} onPress={() => router.push({ pathname: "/transaction/[id]", params: { id: t.id } })} />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
