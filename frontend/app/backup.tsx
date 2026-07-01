import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { PrimaryButton, ScreenHeader } from "@/src/components/Form";
import { toast } from "@/src/components/Toast";
import { exportBackup, importBackup } from "@/src/utils/backup";
import { font, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";

export default function BackupScreen() {
  const { theme } = useTheme();
  const [busy, setBusy] = useState(false);

  const doExport = async () => {
    setBusy(true);
    try { await exportBackup(); toast.success("Backup exported"); }
    catch (e: any) { toast.error(e?.message || "Failed"); }
    finally { setBusy(false); }
  };

  const doImport = async () => {
    setBusy(true);
    try {
      const r = await importBackup();
      r.ok ? toast.success(r.message) : toast.error(r.message);
    } catch (e: any) { toast.error(e?.message || "Failed"); }
    finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title="Backup & Restore" />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <GlassCard padded>
          <Feather name="download" size={22} color={theme.brand} />
          <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500", marginTop: 6 }}>Export Backup</Text>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 4 }}>Creates a JSON file with your accounts, transactions and everything else. Store it safely — this is the only copy.</Text>
          <View style={{ height: spacing.md }} />
          <PrimaryButton label={busy ? "Working..." : "Export JSON Backup"} onPress={doExport} testID="backup-export-btn" disabled={busy} />
        </GlassCard>

        <GlassCard padded>
          <Feather name="upload" size={22} color={theme.warning} />
          <Text style={{ color: theme.text, fontSize: font.lg, fontWeight: "500", marginTop: 6 }}>Restore</Text>
          <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 4 }}>Restores a FinVault backup. This will replace all current data.</Text>
          <View style={{ height: spacing.md }} />
          <PrimaryButton label={busy ? "Working..." : "Import Backup"} onPress={doImport} testID="backup-import-btn" disabled={busy} danger />
        </GlassCard>
      </ScrollView>
    </SafeAreaView>
  );
}
