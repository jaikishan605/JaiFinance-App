import { Feather } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { LabeledInput, OptionRow, PrimaryButton, ScreenHeader } from "@/src/components/Form";
import { toast } from "@/src/components/Toast";
import { dataBus, useDataRefresh } from "@/src/db/bus";
import { Category, createCategory, deleteCategory, listCategories } from "@/src/db/repository";
import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";

export default function CategoriesScreen() {
  const { theme } = useTheme();
  const tick = useDataRefresh();
  const [cats, setCats] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"income" | "expense">("expense");

  const load = useCallback(async () => setCats(await listCategories()), []);
  useEffect(() => { load(); }, [load, tick]);

  const add = async () => {
    if (!name.trim()) return toast.error("Enter category name");
    await createCategory({ name: name.trim(), kind, icon: null, color: null });
    setName("");
    dataBus.emit();
    toast.success("Added");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title="Categories" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <GlassCard padded>
            <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>NEW CATEGORY</Text>
            <View style={{ height: spacing.sm }} />
            <OptionRow label="Kind" value={kind} onChange={setKind} testIDPrefix="cat-kind" options={[{ value: "expense", label: "Expense" }, { value: "income", label: "Income" }]} />
            <View style={{ height: spacing.sm }} />
            <LabeledInput label="Name" testID="cat-name" value={name} onChangeText={setName} placeholder="e.g. Fuel" />
            <View style={{ height: spacing.sm }} />
            <PrimaryButton label="Add Category" onPress={add} testID="add-category-btn" />
          </GlassCard>

          <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1 }}>EXISTING</Text>
          {cats.map((c) => (
            <View key={c.id} style={{ padding: spacing.md, borderRadius: radius.md, borderColor: theme.border, borderWidth: 1, backgroundColor: theme.bgSecondary, flexDirection: "row", alignItems: "center", gap: spacing.md }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: theme.brandTint, alignItems: "center", justifyContent: "center" }}>
                <Feather name={(c.icon as any) || "circle"} size={16} color={theme.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontSize: font.base, fontWeight: "500" }}>{c.name}</Text>
                <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 2 }}>{c.kind}</Text>
              </View>
              <Pressable testID={`del-cat-${c.id}`} onPress={async () => { await deleteCategory(c.id); dataBus.emit(); toast.success("Deleted"); }}>
                <Feather name="trash-2" size={18} color={theme.error} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
