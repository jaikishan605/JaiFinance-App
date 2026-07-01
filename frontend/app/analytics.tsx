import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { BarChart, PieChart } from "react-native-gifted-charts";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { ScreenHeader } from "@/src/components/Form";
import { EmptyState, Pill } from "@/src/components/UI";
import { useDataRefresh } from "@/src/db/bus";
import { categoryBreakdown, computeNetWorth, monthlyTrend, totalsForRange } from "@/src/db/repository";
import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";
import { formatINR, todayISO } from "@/src/utils/format";

type Range = "1M" | "3M" | "6M" | "1Y";
const RANGE_MONTHS: Record<Range, number> = { "1M": 1, "3M": 3, "6M": 6, "1Y": 12 };
const PIE_COLORS = ["#00D084", "#F59E0B", "#EF4444", "#8B5CF6", "#3B82F6", "#EC4899", "#22D3EE", "#A3E635"];

export default function Analytics() {
  const { theme } = useTheme();
  const _router = useRouter();
  const tick = useDataRefresh();
  const [range, setRange] = useState<Range>("3M");
  const [totals, setTotals] = useState({ income: 0, expense: 0 });
  const [expenseBreakdown, setExpenseBreakdown] = useState<{ label: string; value: number; color: string }[]>([]);
  const [trend, setTrend] = useState<{ month: string; income: number; expense: number }[]>([]);
  const [assetMix, setAssetMix] = useState<{ label: string; value: number; color: string }[]>([]);

  const load = useCallback(async () => {
    const months = RANGE_MONTHS[range];
    const to = todayISO();
    const d = new Date();
    d.setMonth(d.getMonth() - months);
    const from = d.toISOString().slice(0, 10);
    const t = await totalsForRange(from, to);
    setTotals(t);

    const breakdown = await categoryBreakdown("expense", from, to);
    setExpenseBreakdown(
      breakdown
        .filter((b) => b.s > 0)
        .slice(0, 8)
        .map((b, i) => ({
          label: b.category_name || "Uncategorized",
          value: b.s,
          color: PIE_COLORS[i % PIE_COLORS.length],
        })),
    );

    const raw = await monthlyTrend(months + 1);
    const byMonth: Record<string, { income: number; expense: number }> = {};
    for (const r of raw) {
      if (!byMonth[r.m]) byMonth[r.m] = { income: 0, expense: 0 };
      if (r.kind === "income") byMonth[r.m].income = r.s;
      if (r.kind === "expense") byMonth[r.m].expense = r.s;
    }
    setTrend(
      Object.keys(byMonth)
        .sort()
        .map((m) => ({ month: m.slice(5), income: byMonth[m].income, expense: byMonth[m].expense })),
    );

    const nw = await computeNetWorth();
    const mix = [
      { label: "Bank", value: nw.bankBalance, color: PIE_COLORS[0] },
      { label: "Investments", value: nw.investments, color: PIE_COLORS[1] },
      { label: "Other Assets", value: nw.otherAssets, color: PIE_COLORS[2] },
      { label: "Receivables", value: nw.receivables, color: PIE_COLORS[3] },
    ].filter((m) => m.value > 0);
    setAssetMix(mix);
  }, [range]);

  useEffect(() => { load(); }, [load, tick]);

  const netFlow = totals.income - totals.expense;
  const barData = trend.flatMap((t, i) => [
    { value: Math.round(t.income), label: i % 2 === 0 ? t.month : "", frontColor: theme.brand, spacing: 2 },
    { value: Math.round(t.expense), frontColor: theme.error },
  ]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title="Analytics" />
      <View style={{ height: 56, justifyContent: "center" }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}>
          {(["1M", "3M", "6M", "1Y"] as Range[]).map((r) => (
            <Pill key={r} label={r} active={r === range} onPress={() => setRange(r)} testID={`range-${r}`} />
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Cash flow */}
        <GlassCard padded>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>CASH FLOW</Text>
          <Text style={{ color: netFlow >= 0 ? theme.brand : theme.error, fontSize: 32, fontWeight: "500", marginTop: 4 }}>{formatINR(netFlow, { sign: true })}</Text>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: spacing.md }}>
            <View><Text style={{ color: theme.textMuted, fontSize: font.sm }}>Income</Text><Text style={{ color: theme.brand, fontSize: font.lg }}>{formatINR(totals.income, { compact: true })}</Text></View>
            <View style={{ alignItems: "flex-end" }}><Text style={{ color: theme.textMuted, fontSize: font.sm }}>Expense</Text><Text style={{ color: theme.error, fontSize: font.lg }}>{formatINR(totals.expense, { compact: true })}</Text></View>
          </View>
        </GlassCard>

        {/* Monthly trend */}
        <GlassCard padded>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>MONTHLY TREND</Text>
          {barData.length === 0 ? (
            <EmptyState title="Not enough data" />
          ) : (
            <View style={{ marginTop: spacing.md, marginHorizontal: -6 }}>
              <BarChart
                data={barData}
                height={160}
                barWidth={12}
                spacing={10}
                initialSpacing={10}
                yAxisColor="transparent"
                xAxisColor={theme.border}
                yAxisTextStyle={{ color: theme.textMuted, fontSize: 10 }}
                xAxisLabelTextStyle={{ color: theme.textMuted, fontSize: 10 }}
                noOfSections={4}
                rulesColor={theme.divider}
                rulesType="solid"
                barBorderRadius={4}
                hideRules={false}
                showFractionalValues={false}
                adjustToWidth
                disableScroll
              />
              <View style={{ flexDirection: "row", justifyContent: "center", gap: 16, marginTop: 8 }}>
                <LegendDot color={theme.brand} label="Income" />
                <LegendDot color={theme.error} label="Expense" />
              </View>
            </View>
          )}
        </GlassCard>

        {/* Category donut */}
        <GlassCard padded>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>EXPENSE BREAKDOWN</Text>
          {expenseBreakdown.length === 0 ? (
            <EmptyState title="No expenses yet" />
          ) : (
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: spacing.md }}>
              <PieChart
                data={expenseBreakdown.map((b) => ({ value: b.value, color: b.color }))}
                donut
                radius={70}
                innerRadius={44}
                backgroundColor={theme.bgSecondary}
                centerLabelComponent={() => (
                  <View style={{ alignItems: "center" }}>
                    <Text style={{ color: theme.textMuted, fontSize: 10 }}>Total</Text>
                    <Text style={{ color: theme.text, fontSize: font.base, fontWeight: "500" }}>{formatINR(totals.expense, { compact: true })}</Text>
                  </View>
                )}
              />
              <View style={{ flex: 1, marginLeft: spacing.md, gap: 6 }}>
                {expenseBreakdown.map((b) => (
                  <View key={b.label} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: b.color }} />
                    <Text style={{ color: theme.textSecondary, fontSize: font.sm, flex: 1 }} numberOfLines={1}>{b.label}</Text>
                    <Text style={{ color: theme.text, fontSize: font.sm, fontWeight: "500" }}>{formatINR(b.value, { compact: true })}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </GlassCard>

        {/* Asset allocation */}
        <GlassCard padded>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>ASSET ALLOCATION</Text>
          {assetMix.length === 0 ? (
            <EmptyState title="No assets yet" />
          ) : (
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: spacing.md }}>
              <PieChart
                data={assetMix.map((b) => ({ value: b.value, color: b.color }))}
                donut
                radius={70}
                innerRadius={44}
                backgroundColor={theme.bgSecondary}
              />
              <View style={{ flex: 1, marginLeft: spacing.md, gap: 6 }}>
                {assetMix.map((b) => (
                  <View key={b.label} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: b.color }} />
                    <Text style={{ color: theme.textSecondary, fontSize: font.sm, flex: 1 }} numberOfLines={1}>{b.label}</Text>
                    <Text style={{ color: theme.text, fontSize: font.sm, fontWeight: "500" }}>{formatINR(b.value, { compact: true })}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </GlassCard>
      </ScrollView>
    </SafeAreaView>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  const { theme } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ color: theme.textMuted, fontSize: font.sm }}>{label}</Text>
    </View>
  );
}
