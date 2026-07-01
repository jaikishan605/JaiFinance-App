import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LineChart } from "react-native-gifted-charts";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { EmptyState, SectionTitle } from "@/src/components/UI";
import { useDataRefresh } from "@/src/db/bus";
import {
  Account,
  computeNetWorth,
  getAccountBalance,
  listAccounts,
  listTransactions,
  netWorthHistory,
  Transaction,
  totalsForRange,
} from "@/src/db/repository";
import { snapshotNetWorth } from "@/src/db/repository";
import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";
import { formatDate, formatINR, todayISO } from "@/src/utils/format";

export default function Dashboard() {
  const { theme } = useTheme();
  const router = useRouter();
  const tick = useDataRefresh();

  const [nw, setNw] = useState<Awaited<ReturnType<typeof computeNetWorth>> | null>(null);
  const [accounts, setAccounts] = useState<(Account & { balance: number })[]>([]);
  const [recent, setRecent] = useState<Transaction[]>([]);
  const [monthTotals, setMonthTotals] = useState<{ income: number; expense: number }>({ income: 0, expense: 0 });
  const [nwHistory, setNwHistory] = useState<{ date: string; net_worth: number }[]>([]);

  const load = useCallback(async () => {
    const [n, accs, txns, hist] = await Promise.all([
      computeNetWorth(),
      listAccounts(),
      listTransactions({ limit: 6 }),
      netWorthHistory(30),
    ]);
    setNw(n);
    const withBal = await Promise.all(
      accs.map(async (a) => ({ ...a, balance: await getAccountBalance(a.id) })),
    );
    setAccounts(withBal);
    setRecent(txns);
    const today = todayISO();
    const monthStart = today.slice(0, 7) + "-01";
    setMonthTotals(await totalsForRange(monthStart, today));
    setNwHistory(hist);
    // snapshot in background
    snapshotNetWorth().catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load, tick]);

  const chartData =
    nwHistory.length >= 2
      ? nwHistory.map((h) => ({ value: h.net_worth }))
      : [{ value: nw?.netWorth ?? 0 }, { value: nw?.netWorth ?? 0 }];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140, paddingHorizontal: spacing.lg }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={{ color: theme.textMuted, fontSize: font.sm }}>FinVault</Text>
            <Text style={{ color: theme.text, fontSize: font.xl, fontWeight: "500" }}>Your Financial Vault</Text>
          </View>
          <Pressable testID="header-search-btn" onPress={() => router.push("/search")} style={[styles.iconBtn, { borderColor: theme.border }]}>
            <Feather name="search" size={18} color={theme.text} />
          </Pressable>
        </View>

        {/* Hero: Net Worth */}
        <GlassCard style={{ marginTop: spacing.md }} padded>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>NET WORTH</Text>
          <Text testID="net-worth-value" style={{ color: theme.text, fontSize: 40, fontWeight: "500", marginTop: 4 }}>
            {formatINR(nw?.netWorth ?? 0)}
          </Text>
          <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.md }}>
            <View style={[styles.pill, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}>
              <Text style={{ color: theme.brand, fontSize: font.sm }}>Assets {formatINR(nw?.totalAssets ?? 0, { compact: true })}</Text>
            </View>
            <View style={[styles.pill, { backgroundColor: "rgba(239,68,68,0.12)", borderColor: theme.error }]}>
              <Text style={{ color: theme.error, fontSize: font.sm }}>Liabilities {formatINR(nw?.totalLiabilities ?? 0, { compact: true })}</Text>
            </View>
          </View>

          <View style={{ marginTop: spacing.lg, marginHorizontal: -8 }}>
            <LineChart
              data={chartData}
              height={90}
              hideDataPoints
              curved
              thickness={2}
              color={theme.brand}
              startFillColor={theme.brand}
              endFillColor={theme.brand}
              startOpacity={0.35}
              endOpacity={0.02}
              areaChart
              hideRules
              hideYAxisText
              xAxisColor="transparent"
              yAxisColor="transparent"
              initialSpacing={4}
              adjustToWidth
              disableScroll
            />
          </View>
        </GlassCard>

        {/* Quick stats */}
        <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.md }}>
          <StatCard label="This Month Income" value={monthTotals.income} positive testID="stat-income" />
          <StatCard label="This Month Expense" value={monthTotals.expense} testID="stat-expense" />
        </View>

        {/* Accounts */}
        <SectionTitle right={<Pressable onPress={() => router.push("/tabs/accounts")}><Text style={{ color: theme.brand, fontSize: font.sm }}>View all</Text></Pressable>}>
          Bank Accounts
        </SectionTitle>
        {accounts.length === 0 ? (
          <GlassCard padded>
            <EmptyState
              title="Add your first bank account"
              subtitle="Every transaction gets linked to a specific account for accurate tracking."
              icon={<Feather name="credit-card" size={32} color={theme.textMuted} />}
            />
            <Pressable testID="add-first-account-btn" onPress={() => router.push("/account/edit")} style={[styles.primaryBtn, { backgroundColor: theme.brand }]}>
              <Text style={{ color: theme.onBrand, fontWeight: "500" }}>Add Account</Text>
            </Pressable>
          </GlassCard>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
            {accounts.map((a) => (
              <Pressable key={a.id} testID={`account-card-${a.id}`} onPress={() => router.push({ pathname: "/account/[id]", params: { id: a.id } })}>
                <GlassCard style={{ width: 220, padding: spacing.lg }}>
                  <Text style={{ color: theme.textMuted, fontSize: font.sm }}>{a.bank || a.type.toUpperCase()}</Text>
                  <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500", marginTop: 4 }} numberOfLines={1}>{a.name}</Text>
                  <Text style={{ color: theme.brand, fontSize: font["2xl"], marginTop: spacing.md, fontWeight: "500" }}>{formatINR(a.balance, { compact: true })}</Text>
                </GlassCard>
              </Pressable>
            ))}
            <Pressable testID="add-account-inline" onPress={() => router.push("/account/edit")}>
              <GlassCard style={{ width: 100, padding: spacing.lg, alignItems: "center", justifyContent: "center" }}>
                <Feather name="plus" size={24} color={theme.brand} />
                <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 4 }}>Add</Text>
              </GlassCard>
            </Pressable>
          </ScrollView>
        )}

        {/* Recent transactions */}
        <SectionTitle right={<Pressable onPress={() => router.push("/transactions")}><Text style={{ color: theme.brand, fontSize: font.sm }}>See all</Text></Pressable>}>
          Recent Transactions
        </SectionTitle>
        {recent.length === 0 ? (
          <EmptyState title="No transactions yet" subtitle="Tap the + button to add income, expense or transfer." icon={<Feather name="file-text" size={28} color={theme.textMuted} />} />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {recent.map((t) => (
              <TransactionRow key={t.id} t={t} onPress={() => router.push({ pathname: "/transaction/[id]", params: { id: t.id } })} />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({ label, value, positive, testID }: { label: string; value: number; positive?: boolean; testID?: string }) {
  const { theme } = useTheme();
  return (
    <GlassCard testID={testID} style={{ flex: 1, padding: spacing.md }}>
      <Text style={{ color: theme.textMuted, fontSize: font.sm }}>{label}</Text>
      <Text style={{ color: positive ? theme.brand : theme.text, fontSize: font.xl, fontWeight: "500", marginTop: 4 }}>
        {formatINR(value, { compact: true })}
      </Text>
    </GlassCard>
  );
}

export function TransactionRow({ t, onPress }: { t: Transaction; onPress?: () => void }) {
  const { theme } = useTheme();
  const sign = t.kind === "income" ? "+" : t.kind === "expense" ? "-" : "";
  const color = t.kind === "income" ? theme.brand : t.kind === "expense" ? theme.text : theme.textSecondary;
  const iconName = t.kind === "income" ? "arrow-down-left" : t.kind === "expense" ? "arrow-up-right" : "repeat";
  return (
    <Pressable testID={`txn-row-${t.id}`} onPress={onPress} style={[styles.txnRow, { backgroundColor: theme.bgSecondary, borderColor: theme.border }]}>
      <View style={[styles.txnIcon, { backgroundColor: theme.brandTint }]}>
        <Feather name={iconName as any} size={18} color={theme.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.text, fontSize: font.base, fontWeight: "500" }} numberOfLines={1}>
          {t.note || t.category_name || t.kind}
        </Text>
        <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 2 }} numberOfLines={1}>
          {formatDate(t.date)} · {t.account_name || ""}
          {t.to_account_name ? ` → ${t.to_account_name}` : ""}
        </Text>
      </View>
      <Text style={{ color, fontSize: font.lg, fontWeight: "500" }}>
        {sign}
        {formatINR(t.amount, { compact: true }).replace("\u20B9", "\u20B9")}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: spacing.md },
  iconBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1 },
  primaryBtn: { marginTop: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.md, alignItems: "center" },
  txnRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  txnIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
});
