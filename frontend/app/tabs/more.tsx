import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";

type ItemProps = { icon: any; label: string; sub?: string; onPress?: () => void; right?: React.ReactNode; testID?: string };

export default function MoreTab() {
  const { theme, mode, toggle } = useTheme();
  const router = useRouter();

  const Item = ({ icon, label, sub, onPress, right, testID }: ItemProps) => (
    <Pressable testID={testID} onPress={onPress} style={[styles.row, { backgroundColor: theme.bgSecondary, borderColor: theme.border }]}>
      <View style={[styles.iconBox, { backgroundColor: theme.brandTint }]}>
        <Feather name={icon} size={18} color={theme.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.text, fontSize: font.base, fontWeight: "500" }}>{label}</Text>
        {sub ? <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 2 }}>{sub}</Text> : null}
      </View>
      {right ?? <Feather name="chevron-right" size={20} color={theme.textMuted} />}
    </Pressable>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <View style={{ padding: spacing.lg }}>
        <Text style={{ color: theme.text, fontSize: font["2xl"], fontWeight: "500" }}>More</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 140, gap: spacing.md }} showsVerticalScrollIndicator={false}>
        <GlassCard padded>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>APPEARANCE</Text>
          <Item
            icon="moon"
            label="Dark Mode"
            testID="toggle-dark-mode"
            right={<Switch testID="dark-mode-switch" value={mode === "dark"} onValueChange={toggle} thumbColor={theme.brand} trackColor={{ false: theme.border, true: theme.brandTint }} />}
          />
        </GlassCard>

        <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1, marginTop: spacing.md }}>MANAGE</Text>
        <Item icon="pie-chart" label="Analytics" sub="Trends, cash flow, category breakdown" onPress={() => router.push("/analytics")} testID="nav-analytics" />
        <Item icon="list" label="All Transactions" sub="Search & advanced filters" onPress={() => router.push("/transactions")} testID="nav-transactions" />
        <Item icon="briefcase" label="Assets & Liabilities" sub="Non-bank net worth items" onPress={() => router.push("/net-worth")} testID="nav-net-worth" />
        <Item icon="repeat" label="Recurring & Reminders" sub="Auto-EMIs, income, expenses" onPress={() => router.push("/recurring")} testID="nav-recurring" />
        <Item icon="tag" label="Categories" sub="Custom categories & icons" onPress={() => router.push("/categories")} testID="nav-categories" />

        <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1, marginTop: spacing.md }}>DATA</Text>
        <Item icon="download" label="Backup & Restore" sub="Local JSON backup file" onPress={() => router.push("/backup")} testID="nav-backup" />
        <Item icon="file-text" label="Export Reports" sub="PDF & Excel formats" onPress={() => router.push("/export")} testID="nav-export" />

        <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1, marginTop: spacing.md }}>ABOUT</Text>
        <GlassCard padded>
          <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500" }}>FinVault</Text>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 4 }}>100% offline personal finance tracker · v1.0</Text>
        </GlassCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.md,
  },
  iconBox: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
});
