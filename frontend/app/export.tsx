import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { PrimaryButton, ScreenHeader } from "@/src/components/Form";
import { toast } from "@/src/components/Toast";
import { exportExcel, exportPDF } from "@/src/utils/backup";
import { font, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";

export default function ExportScreen() {
  const { theme } = useTheme();
  const [busy, setBusy] = useState(false);

  const doPDF = async () => {
    setBusy(true);
    try { await exportPDF(); toast.success("PDF exported"); }
    catch (e: any) { toast.error(e?.message || "Failed"); }
    finally { setBusy(false); }
  };
  const doXLS = async () => {
    setBusy(true);
    try { await exportExcel(); toast.success("Excel exported"); }
    catch (e: any) { toast.error(e?.message || "Failed"); }
    finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title="Export Reports" />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <GlassCard padded>
          <Feather name="file-text" size={22} color={theme.brand} />
          <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500", marginTop: 6 }}>PDF Report</Text>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 4 }}>A ready-to-share PDF with your accounts, transactions, investments, loans, relatives and goals.</Text>
          <View style={{ height: spacing.md }} />
          <PrimaryButton label={busy ? "Working..." : "Generate PDF"} onPress={doPDF} testID="export-pdf-btn" disabled={busy} />
        </GlassCard>

        <GlassCard padded>
          <Feather name="grid" size={22} color={theme.brand} />
          <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500", marginTop: 6 }}>Excel Workbook</Text>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 4 }}>Multi-sheet .xlsx you can open in Excel or Google Sheets for deeper analysis.</Text>
          <View style={{ height: spacing.md }} />
          <PrimaryButton label={busy ? "Working..." : "Generate Excel"} onPress={doXLS} testID="export-excel-btn" disabled={busy} />
        </GlassCard>
      </ScrollView>
    </SafeAreaView>
  );
}
