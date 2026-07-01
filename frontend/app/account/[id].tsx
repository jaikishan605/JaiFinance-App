import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { ScreenHeader } from "@/src/components/Form";
import { EmptyState } from "@/src/components/UI";
import { toast } from "@/src/components/Toast";
import { TransactionRow } from "@/app/tabs/dashboard";
import { dataBus, useDataRefresh } from "@/src/db/bus";
import {
  Account,
  deleteAccount,
  getAccountBalance,
  listAccounts,
  listTransactions,
  Transaction,
} from "@/src/db/repository";
import { font, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";
import { formatINR } from "@/src/utils/format";

export default function AccountDetail() {
  const { theme } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tick = useDataRefresh();
  const [acc, setAcc] = useState<Account | null>(null);
  const [balance, setBalance] = useState(0);
  const [txns, setTxns] = useState<Transaction[]>([]);

  const load = useCallback(async () => {
    if (!id) return;
    const all = await listAccounts();
    setAcc(all.find((a) => a.id === id) || null);
    setBalance(await getAccountBalance(id));
    setTxns(await listTransactions({ accountId: id }));
  }, [id]);

  useEffect(() => { load(); }, [load, tick]);

  const onDelete = async () => {
    if (!id) return;
    await deleteAccount(id);
    dataBus.emit();
    toast.success("Account deleted");
    router.back();
  };

  if (!acc) return <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader
        title={acc.name}
        right={
          <Pressable testID="delete-account-btn" onPress={onDelete}>
            <Feather name="trash-2" size={20} color={theme.error} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}>
        <GlassCard padded>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>{(acc.bank || acc.type).toUpperCase()}</Text>
          <Text style={{ color: theme.text, fontSize: 32, fontWeight: "500", marginTop: 4 }}>{formatINR(balance)}</Text>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 8 }}>Opening balance {formatINR(acc.opening_balance)}</Text>
        </GlassCard>

        <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: spacing.xl, marginBottom: spacing.md }}>TRANSACTIONS</Text>
        {txns.length === 0 ? (
          <EmptyState title="No transactions on this account" />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {txns.map((t) => (
              <TransactionRow key={t.id} t={t} onPress={() => router.push({ pathname: "/transaction/[id]", params: { id: t.id } })} />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const _styles = StyleSheet.create({});
