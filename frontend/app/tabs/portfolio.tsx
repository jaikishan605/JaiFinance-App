import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { EmptyState, Pill } from "@/src/components/UI";
import { useDataRefresh } from "@/src/db/bus";
import {
  Goal,
  Investment,
  listGoals,
  listInvestments,
  listLoans,
  listRelatives,
  Loan,
  Relative,
} from "@/src/db/repository";
import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";
import { formatDate, formatINR } from "@/src/utils/format";

type Tab = "stocks" | "mf" | "loans" | "relatives" | "goals";

const TABS: { key: Tab; label: string }[] = [
  { key: "stocks", label: "Stocks" },
  { key: "mf", label: "Mutual Funds" },
  { key: "loans", label: "Loans" },
  { key: "relatives", label: "Relatives" },
  { key: "goals", label: "Goals" },
];

export default function PortfolioTab() {
  const { theme } = useTheme();
  const router = useRouter();
  const tick = useDataRefresh();
  const [active, setActive] = useState<Tab>("stocks");

  const [stocks, setStocks] = useState<Investment[]>([]);
  const [mfs, setMfs] = useState<Investment[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [relatives, setRelatives] = useState<Relative[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);

  const load = useCallback(async () => {
    const [s, m, l, r, g] = await Promise.all([
      listInvestments("stock"),
      listInvestments("mf"),
      listLoans(),
      listRelatives(),
      listGoals(),
    ]);
    setStocks(s); setMfs(m); setLoans(l); setRelatives(r); setGoals(g);
  }, []);

  useEffect(() => { load(); }, [load, tick]);

  const addRoute = useMemo(() => {
    switch (active) {
      case "stocks": return "/investment/edit?kind=stock";
      case "mf": return "/investment/edit?kind=mf";
      case "loans": return "/loan/edit";
      case "relatives": return "/relative/edit";
      case "goals": return "/goal/edit";
    }
  }, [active]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <View style={styles.header}>
        <Text style={{ color: theme.text, fontSize: font["2xl"], fontWeight: "500" }}>Portfolio</Text>
        <Pressable testID="portfolio-add-btn" onPress={() => router.push(addRoute as any)} style={[styles.iconBtn, { backgroundColor: theme.brand }]}>
          <Feather name="plus" size={18} color={theme.onBrand} />
        </Pressable>
      </View>

      {/* Tab chips */}
      <View style={{ height: 56, justifyContent: "center" }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}
        >
          {TABS.map((t) => (
            <Pill key={t.key} label={t.label} active={active === t.key} onPress={() => setActive(t.key)} testID={`portfolio-tab-${t.key}`} />
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        {active === "stocks" && <InvestmentList list={stocks} onPress={(id) => router.push({ pathname: "/investment/[id]", params: { id } })} />}
        {active === "mf" && <InvestmentList list={mfs} onPress={(id) => router.push({ pathname: "/investment/[id]", params: { id } })} />}
        {active === "loans" && <LoanList list={loans} onPress={(id) => router.push({ pathname: "/loan/[id]", params: { id } })} />}
        {active === "relatives" && <RelativeList list={relatives} onPress={(id) => router.push({ pathname: "/relative/[id]", params: { id } })} />}
        {active === "goals" && <GoalList list={goals} onPress={(id) => router.push({ pathname: "/goal/[id]", params: { id } })} />}
      </ScrollView>
    </SafeAreaView>
  );
}

function InvestmentList({ list, onPress }: { list: Investment[]; onPress: (id: string) => void }) {
  const { theme } = useTheme();
  if (list.length === 0) return <EmptyState title="Nothing here yet" subtitle="Add your first holding to track invested vs current value." icon={<Feather name="trending-up" size={28} color={theme.textMuted} />} />;

  const invested = list.reduce((s, i) => s + i.invested, 0);
  const current = list.reduce((s, i) => s + i.current_value, 0);
  const pnl = current - invested;
  const pct = invested ? (pnl / invested) * 100 : 0;

  return (
    <View style={{ gap: spacing.md }}>
      <GlassCard padded>
        <Text style={{ color: theme.textMuted, fontSize: font.sm }}>CURRENT VALUE</Text>
        <Text style={{ color: theme.text, fontSize: 32, fontWeight: "500", marginTop: 4 }}>{formatINR(current)}</Text>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: spacing.md }}>
          <View><Text style={{ color: theme.textMuted, fontSize: font.sm }}>Invested</Text><Text style={{ color: theme.text, fontSize: font.lg }}>{formatINR(invested, { compact: true })}</Text></View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ color: theme.textMuted, fontSize: font.sm }}>P/L</Text>
            <Text style={{ color: pnl >= 0 ? theme.brand : theme.error, fontSize: font.lg, fontWeight: "500" }}>{formatINR(pnl, { compact: true, sign: true })} ({pct.toFixed(2)}%)</Text>
          </View>
        </View>
      </GlassCard>
      {list.map((i) => {
        const p = i.current_value - i.invested;
        const pc = i.invested ? (p / i.invested) * 100 : 0;
        return (
          <Pressable key={i.id} testID={`invest-row-${i.id}`} onPress={() => onPress(i.id)} style={[styles.row, { backgroundColor: theme.bgSecondary, borderColor: theme.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500" }} numberOfLines={1}>{i.name}</Text>
              <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 2 }}>{i.units} units · Inv {formatINR(i.invested, { compact: true })}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ color: theme.text, fontSize: font.base, fontWeight: "500" }}>{formatINR(i.current_value, { compact: true })}</Text>
              <Text style={{ color: p >= 0 ? theme.brand : theme.error, fontSize: font.sm, marginTop: 2 }}>{formatINR(p, { compact: true, sign: true })} ({pc.toFixed(1)}%)</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

function LoanList({ list, onPress }: { list: Loan[]; onPress: (id: string) => void }) {
  const { theme } = useTheme();
  if (list.length === 0) return <EmptyState title="No loans yet" subtitle="Track EMIs, outstanding, and payment history." icon={<Feather name="dollar-sign" size={28} color={theme.textMuted} />} />;
  const outstanding = list.reduce((s, l) => s + l.outstanding, 0);
  const paid = list.reduce((s, l) => s + Math.max(0, l.principal - l.outstanding), 0);
  return (
    <View style={{ gap: spacing.md }}>
      <GlassCard padded>
        <Text style={{ color: theme.textMuted, fontSize: font.sm }}>OUTSTANDING LOANS</Text>
        <Text style={{ color: theme.text, fontSize: 32, fontWeight: "500", marginTop: 4 }}>{formatINR(outstanding)}</Text>
        <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 4 }}>Paid so far {formatINR(paid, { compact: true })}</Text>
      </GlassCard>
      {list.map((l) => {
        const paidPct = l.principal ? Math.min(100, ((l.principal - l.outstanding) / l.principal) * 100) : 0;
        return (
          <Pressable key={l.id} testID={`loan-row-${l.id}`} onPress={() => onPress(l.id)} style={[styles.row, { backgroundColor: theme.bgSecondary, borderColor: theme.border, flexDirection: "column", alignItems: "stretch" }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500" }}>{l.name}</Text>
              <Text style={{ color: theme.error, fontSize: font.lg, fontWeight: "500" }}>{formatINR(l.outstanding, { compact: true })}</Text>
            </View>
            <View style={{ marginTop: 8, height: 6, borderRadius: 3, backgroundColor: theme.divider, overflow: "hidden" }}>
              <View style={{ width: `${paidPct}%`, height: "100%", backgroundColor: theme.brand }} />
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
              <Text style={{ color: theme.textMuted, fontSize: font.sm }}>EMI {formatINR(l.emi, { compact: true })} @ {l.interest_rate}%</Text>
              <Text style={{ color: theme.textMuted, fontSize: font.sm }}>{l.next_due ? "Next: " + formatDate(l.next_due) : ""}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

function RelativeList({ list, onPress }: { list: Relative[]; onPress: (id: string) => void }) {
  const { theme } = useTheme();
  if (list.length === 0) return <EmptyState title="No entries yet" subtitle="Track money given to or borrowed from relatives." icon={<Feather name="users" size={28} color={theme.textMuted} />} />;
  const given = list.filter((r) => r.direction === "given").reduce((s, r) => s + r.outstanding, 0);
  const borrowed = list.filter((r) => r.direction === "borrowed").reduce((s, r) => s + r.outstanding, 0);
  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <GlassCard style={{ flex: 1, padding: spacing.md }}>
          <Text style={{ color: theme.textMuted, fontSize: font.sm }}>You will Receive</Text>
          <Text style={{ color: theme.brand, fontSize: font.xl, fontWeight: "500", marginTop: 4 }}>{formatINR(given, { compact: true })}</Text>
        </GlassCard>
        <GlassCard style={{ flex: 1, padding: spacing.md }}>
          <Text style={{ color: theme.textMuted, fontSize: font.sm }}>You Owe</Text>
          <Text style={{ color: theme.error, fontSize: font.xl, fontWeight: "500", marginTop: 4 }}>{formatINR(borrowed, { compact: true })}</Text>
        </GlassCard>
      </View>
      {list.map((r) => (
        <Pressable key={r.id} testID={`relative-row-${r.id}`} onPress={() => onPress(r.id)} style={[styles.row, { backgroundColor: theme.bgSecondary, borderColor: theme.border }]}>
          <View style={[styles.dot, { backgroundColor: r.direction === "given" ? theme.brand : theme.error }]} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500" }}>{r.name}</Text>
            <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 2 }}>
              {r.direction === "given" ? "Given" : "Borrowed"} · {r.due_date ? "Due " + formatDate(r.due_date) : "No due date"}
            </Text>
          </View>
          <Text style={{ color: r.direction === "given" ? theme.brand : theme.error, fontSize: font.lg, fontWeight: "500" }}>{formatINR(r.outstanding, { compact: true })}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function GoalList({ list, onPress }: { list: Goal[]; onPress: (id: string) => void }) {
  const { theme } = useTheme();
  if (list.length === 0) return <EmptyState title="No savings goals" subtitle="Set targets and track progress towards them." icon={<Feather name="target" size={28} color={theme.textMuted} />} />;
  return (
    <View style={{ gap: spacing.md }}>
      {list.map((g) => {
        const pct = g.target ? Math.min(100, (g.saved / g.target) * 100) : 0;
        return (
          <Pressable key={g.id} testID={`goal-row-${g.id}`} onPress={() => onPress(g.id)} style={[styles.row, { backgroundColor: theme.bgSecondary, borderColor: theme.border, flexDirection: "column", alignItems: "stretch" }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500" }}>{g.name}</Text>
              <Text style={{ color: theme.brand, fontSize: font.base, fontWeight: "500" }}>{pct.toFixed(0)}%</Text>
            </View>
            <View style={{ marginTop: 8, height: 8, borderRadius: 4, backgroundColor: theme.divider, overflow: "hidden" }}>
              <View style={{ width: `${pct}%`, height: "100%", backgroundColor: theme.brand }} />
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
              <Text style={{ color: theme.textMuted, fontSize: font.sm }}>{formatINR(g.saved, { compact: true })} of {formatINR(g.target, { compact: true })}</Text>
              {g.target_date ? <Text style={{ color: theme.textMuted, fontSize: font.sm }}>By {formatDate(g.target_date)}</Text> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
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
