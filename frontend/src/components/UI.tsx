import React from "react";
import { StyleSheet, Text, View, ViewStyle, Pressable } from "react-native";
import { useTheme } from "@/src/theme/ThemeProvider";
import { font, radius, spacing } from "@/src/theme/colors";

// Reusable UI atoms so screens stay short and consistent.

export function Screen({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const { theme } = useTheme();
  return (
    <View style={[{ flex: 1, backgroundColor: theme.bg }, style]}>{children}</View>
  );
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={styles.sectionTitle}>
      <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1.2, textTransform: "uppercase" }}>
        {children}
      </Text>
      {right}
    </View>
  );
}

export function EmptyState({ title, subtitle, icon }: { title: string; subtitle?: string; icon?: React.ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={styles.empty}>
      {icon}
      <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500", marginTop: spacing.md }}>{title}</Text>
      {subtitle ? (
        <Text style={{ color: theme.textMuted, fontSize: font.base, textAlign: "center", marginTop: spacing.xs }}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function Divider() {
  const { theme } = useTheme();
  return <View style={{ height: 1, backgroundColor: theme.divider, marginVertical: spacing.sm }} />;
}

export function Pill({ label, active, onPress, testID }: { label: string; active?: boolean; onPress?: () => void; testID?: string }) {
  const { theme } = useTheme();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      style={{
        paddingHorizontal: 14,
        height: 36,
        borderRadius: radius.pill,
        borderWidth: 1,
        alignItems: "center",
        justifyContent: "center",
        borderColor: active ? theme.brand : theme.border,
        backgroundColor: active ? theme.brandTint : "transparent",
        flexShrink: 0,
      }}
    >
      <Text style={{ color: active ? theme.brand : theme.textSecondary, fontSize: font.sm, fontWeight: "500" }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
    marginTop: spacing.lg,
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing["2xl"],
    paddingHorizontal: spacing.xl,
  },
});
