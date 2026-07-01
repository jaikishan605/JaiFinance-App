import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";

export function ScreenHeader({ title, right, onBack }: { title: string; right?: React.ReactNode; onBack?: () => void }) {
  const { theme } = useTheme();
  const router = useRouter();
  return (
    <View style={[styles.header, { borderColor: theme.divider }]}>
      <Pressable
        testID="header-back-btn"
        onPress={() => (onBack ? onBack() : router.back())}
        style={[styles.iconBtn, { borderColor: theme.border }]}
      >
        <Feather name="chevron-left" size={20} color={theme.text} />
      </Pressable>
      <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500" }}>{title}</Text>
      <View style={{ minWidth: 40, alignItems: "flex-end" }}>{right}</View>
    </View>
  );
}

export function FormScreen({ title, children, footer, testID }: { title: string; children: React.ReactNode; footer?: React.ReactNode; testID?: string }) {
  const { theme } = useTheme();
  return (
    <SafeAreaView testID={testID} style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title={title} />
      <View style={{ flex: 1, padding: spacing.lg, gap: spacing.md }}>{children}</View>
      {footer}
    </SafeAreaView>
  );
}

export function LabeledInput({
  label,
  hint,
  testID,
  ...rest
}: TextInputProps & { label: string; hint?: string }) {
  const { theme } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1, textTransform: "uppercase" }}>{label}</Text>
      <TextInput
        testID={testID}
        placeholderTextColor={theme.textMuted}
        {...rest}
        style={[
          {
            backgroundColor: theme.bgSecondary,
            color: theme.text,
            borderColor: theme.border,
            borderWidth: 1,
            borderRadius: radius.md,
            paddingHorizontal: spacing.md,
            paddingVertical: Platform.OS === "ios" ? spacing.md : spacing.sm,
            fontSize: font.base,
          },
          rest.style as any,
        ]}
      />
      {hint ? <Text style={{ color: theme.textMuted, fontSize: font.sm }}>{hint}</Text> : null}
    </View>
  );
}

export function OptionRow<T extends string>({
  label,
  value,
  onChange,
  options,
  testIDPrefix,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  testIDPrefix?: string;
}) {
  const { theme } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1, textTransform: "uppercase" }}>{label}</Text>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {options.map((o) => {
          const active = o.value === value;
          return (
            <Pressable
              key={o.value}
              testID={testIDPrefix ? `${testIDPrefix}-${o.value}` : undefined}
              onPress={() => onChange(o.value)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: radius.pill,
                borderWidth: 1,
                borderColor: active ? theme.brand : theme.border,
                backgroundColor: active ? theme.brandTint : "transparent",
              }}
            >
              <Text style={{ color: active ? theme.brand : theme.textSecondary, fontSize: font.sm, fontWeight: "500" }}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function PrimaryButton({ label, onPress, testID, disabled, danger }: { label: string; onPress: () => void; testID?: string; disabled?: boolean; danger?: boolean }) {
  const { theme } = useTheme();
  const bg = danger ? theme.error : theme.brand;
  const color = danger ? "#FFFFFF" : theme.onBrand;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          borderRadius: radius.md,
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: spacing.md,
        },
      ]}
    >
      <Text style={{ color, fontSize: font.base, fontWeight: "500" }}>{label}</Text>
    </Pressable>
  );
}

export function GhostButton({ label, onPress, testID }: { label: string; onPress: () => void; testID?: string }) {
  const { theme } = useTheme();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      style={{
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: theme.border,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: spacing.md,
      }}
    >
      <Text style={{ color: theme.text, fontSize: font.base, fontWeight: "500" }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: "center", justifyContent: "center" },
});
