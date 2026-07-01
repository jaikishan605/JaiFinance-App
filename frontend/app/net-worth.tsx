import { Feather } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { LabeledInput, OptionRow, PrimaryButton, ScreenHeader } from "@/src/components/Form";
import { EmptyState } from "@/src/components/UI";
import { toast } from "@/src/components/Toast";
import { dataBus, useDataRefresh } from "@/src/db/bus";
import {
  Asset,
  computeNetWorth,
  createAsset,
  createLiability,
  deleteAsset,
  deleteLiability,
  Liability,
  listAssets,
  listLiabilities,
} from "@/src/db/repository";
import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";
import { formatINR } from "@/src/utils/format";

export default function NetWorth() {
  const { theme } = useTheme();
  const tick = useDataRefresh();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [liabs, setLiabs] = useState<Liability[]>([]);
  const [nw, setNw] = useState<Awaited<ReturnType<typeof computeNetWorth>> | null>(null);

  const [aName, setAName] = useState("");
  const [aType, setAType] = useState<"asset" | "liability">("asset");
  const [aValue, setAValue] = useState("");

  const load = useCallback(async () => {
    const [a, l, n] = await Promise.all([listAssets(), listLiabilities(), computeNetWorth()]);
    setAssets(a); setLiabs(l); setNw(n);
  }, []);
  useEffect(() => { load(); }, [load, tick]);

  const add = async () => {
    if (!aName.trim()) return toast.error("Enter name");
    const v = parseFloat(aValue) || 0;
    if (v <= 0) return toast.error("Enter value");
    if (aType === "asset") {
      await createAsset({ name: aName.trim(), type: "other", value: v, note: null });
    } else {
      await createLiability({ name: aName.trim(), type: "other", value: v, note: null });
    }
    setAName(""); setAValue("");
    dataBus.emit();
    toast.success("Added");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title="Net Worth" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <GlassCard padded>
            <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>NET WORTH</Text>
            <Text style={{ color: theme.text, fontSize: 32, fontWeight: "500", marginTop: 4 }}>{formatINR(nw?.netWorth ?? 0)}</Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: spacing.md }}>
              <View><Text style={{ color: theme.textMuted, fontSize: font.sm }}>Total Assets</Text><Text style={{ color: theme.brand, fontSize: font.lg }}>{formatINR(nw?.totalAssets ?? 0, { compact: true })}</Text></View>
              <View style={{ alignItems: "flex-end" }}><Text style={{ color: theme.textMuted, fontSize: font.sm }}>Total Liabilities</Text><Text style={{ color: theme.error, fontSize: font.lg }}>{formatINR(nw?.totalLiabilities ?? 0, { compact: true })}</Text></View>
            </View>
          </GlassCard>

          <GlassCard padded>
            <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>ADD ASSET / LIABILITY</Text>
            <View style={{ height: spacing.sm }} />
            <OptionRow label="Type" value={aType} onChange={setAType} testIDPrefix="nw-type" options={[{ value: "asset", label: "Asset" }, { value: "liability", label: "Liability" }]} />
            <View style={{ height: spacing.sm }} />
            <LabeledInput label="Name" testID="nw-name" value={aName} onChangeText={setAName} placeholder="e.g. Car / Credit Card Debt" />
            <View style={{ height: spacing.sm }} />
            <LabeledInput label="Value" testID="nw-value" value={aValue} onChangeText={setAValue} keyboardType="decimal-pad" placeholder="0" />
            <View style={{ height: spacing.sm }} />
            <PrimaryButton label="Add" onPress={add} testID="nw-add-btn" />
          </GlassCard>

          <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>ASSETS</Text>
          {assets.length === 0 ? <EmptyState title="No manual assets" /> : assets.map((a) => (
            <Row key={a.id} left={<View style={[styles.dot, { backgroundColor: theme.brand }]} />} label={a.name} value={a.value} onDelete={async () => { await deleteAsset(a.id); dataBus.emit(); }} testID={`asset-row-${a.id}`} />
          ))}
          <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1, marginTop: spacing.md }}>LIABILITIES</Text>
          {liabs.length === 0 ? <EmptyState title="No liabilities" /> : liabs.map((l) => (
            <Row key={l.id} left={<View style={[styles.dot, { backgroundColor: theme.error }]} />} label={l.name} value={l.value} onDelete={async () => { await deleteLiability(l.id); dataBus.emit(); }} testID={`liab-row-${l.id}`} />
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Row({ left, label, value, onDelete, testID }: { left?: React.ReactNode; label: string; value: number; onDelete: () => void; testID?: string }) {
  const { theme } = useTheme();
  return (
    <View testID={testID} style={{ flexDirection: "row", alignItems: "center", padding: spacing.md, borderRadius: radius.md, borderColor: theme.border, borderWidth: 1, backgroundColor: theme.bgSecondary, gap: spacing.md }}>
      {left}
      <Text style={{ color: theme.text, fontSize: font.base, fontWeight: "500", flex: 1 }} numberOfLines={1}>{label}</Text>
      <Text style={{ color: theme.text, fontSize: font.base, fontWeight: "500" }}>{formatINR(value, { compact: true })}</Text>
      <Pressable onPress={onDelete}><Feather name="trash-2" size={18} color={theme.error} /></Pressable>
    </View>
  );
}

const styles = { dot: { width: 10, height: 10, borderRadius: 5 } } as const;
