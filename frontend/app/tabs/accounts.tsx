import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { EmptyState } from "@/src/components/UI";
import { useDataRefresh } from "@/src/db/bus";
import { Account, computeNetWorth, getAccountBalance, listAccounts } from "@/src/db/repository";
import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";
import { formatINR } from "@/src/utils/format";

export default function AccountsTab() {
  const { theme } = useTheme();
  const router = useRouter();
  const tick = useDataRefresh();
  const [accounts, setAccounts] = useState<(Account & { balance: number })[]>([]);
  const [totalBalance, setTotalBalance] = useState(0);

  const load = useCallback(async () => {
    const accs = await listAccounts();
    const withBal = await Promise.all(accs.map(async (a) => ({ ...a, balance: await getAccountBalance(a.id) })));
    setAccounts(withBal);
    const nw = await computeNetWorth();
    setTotalBalance(nw.bankBalance);
  }, []);

  useEffect(() => { load(); }, [load, tick]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <View style={styles.header}>
        <Text style={{ color: theme.text, fontSize: font["2xl"], fontWeight: "500" }}>Accounts</Text>
        <Pressable testID="accounts-add-btn" onPress={() => router.push("/account/edit")} style={[styles.iconBtn, { backgroundColor: theme.brand }]}>
          <Feather name="plus" size={18} color={theme.onBrand} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <GlassCard padded>
          <Text style={{ color: theme.textMuted, fontSize: font.sm }}>TOTAL BALANCE</Text>
          <Text testID="total-balance" style={{ color: theme.text, fontSize: 34, fontWeight: "500", marginTop: 4 }}>{formatINR(totalBalance)}</Text>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 4 }}>{accounts.length} account{accounts.length === 1 ? "" : "s"}</Text>
        </GlassCard>

        <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
          {accounts.length === 0 ? (
            <EmptyState
              title="No accounts yet"
              subtitle="Add up to 4+ bank accounts to link every transaction."
              icon={<Feather name="credit-card" size={32} color={theme.textMuted} />}
            />
          ) : (
            accounts.map((a) => (
              <Pressable
                key={a.id}
                testID={`accounts-row-${a.id}`}
                onPress={() => router.push({ pathname: "/account/[id]", params: { id: a.id } })}
                style={[styles.row, { backgroundColor: theme.bgSecondary, borderColor: theme.border }]}
              >
                <View style={[styles.dot, { backgroundColor: a.color || theme.brand }]} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500" }} numberOfLines={1}>{a.name}</Text>
                  <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 2 }}>{a.bank || a.type}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500" }}>{formatINR(a.balance, { compact: true })}</Text>
                </View>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: spacing.lg },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.md,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
