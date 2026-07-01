import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/src/components/GlassCard";
import { GhostButton as _GhostButton, LabeledInput, PrimaryButton, ScreenHeader } from "@/src/components/Form";
import { EmptyState } from "@/src/components/UI";
import { toast } from "@/src/components/Toast";
import { dataBus, useDataRefresh } from "@/src/db/bus";
import { deleteLoan, listLoans, Loan, loanPayments, payLoan } from "@/src/db/repository";
import { font, radius, spacing } from "@/src/theme/colors";
import { useTheme } from "@/src/theme/ThemeProvider";
import { formatDate, formatINR, todayISO } from "@/src/utils/format";

export default function LoanDetail() {
  const { theme } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tick = useDataRefresh();
  const [loan, setLoan] = useState<Loan | null>(null);
  const [payments, setPayments] = useState<{ id: string; amount: number; date: string }[]>([]);
  const [payAmt, setPayAmt] = useState("");
  const [payDate, setPayDate] = useState(todayISO());

  const load = useCallback(async () => {
    if (!id) return;
    const all = await listLoans();
    const l = all.find((x) => x.id === id) || null;
    setLoan(l);
    if (l) {
      if (!payAmt) setPayAmt(String(l.emi || ""));
      setPayments(await loanPayments(l.id));
    }
  }, [id]);

  useEffect(() => { load(); }, [load, tick]);

  if (!loan) return <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} />;
  const paid = Math.max(0, loan.principal - loan.outstanding);
  const paidPct = loan.principal ? (paid / loan.principal) * 100 : 0;

  const doPay = async () => {
    const amt = parseFloat(payAmt) || 0;
    if (amt <= 0) return toast.error("Enter valid amount");
    await payLoan(loan.id, amt, loan.account_id, payDate);
    dataBus.emit();
    toast.success("Payment recorded");
    setPayAmt("");
  };

  const onDelete = async () => {
    await deleteLoan(loan.id);
    dataBus.emit();
    toast.success("Loan deleted");
    router.back();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={["top"]}>
      <ScreenHeader title={loan.name} right={<Pressable testID="delete-loan-btn" onPress={onDelete}><Feather name="trash-2" size={20} color={theme.error} /></Pressable>} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 40 }}>
        <GlassCard padded>
          <Text style={{ color: theme.textMuted, fontSize: font.sm }}>OUTSTANDING</Text>
          <Text style={{ color: theme.error, fontSize: 32, fontWeight: "500", marginTop: 4 }}>{formatINR(loan.outstanding)}</Text>
          <View style={{ marginTop: spacing.md, height: 8, borderRadius: 4, backgroundColor: theme.divider, overflow: "hidden" }}>
            <View style={{ width: `${paidPct}%`, height: "100%", backgroundColor: theme.brand }} />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
            <Text style={{ color: theme.textMuted, fontSize: font.sm }}>Paid {formatINR(paid, { compact: true })}</Text>
            <Text style={{ color: theme.textMuted, fontSize: font.sm }}>EMI {formatINR(loan.emi, { compact: true })} @ {loan.interest_rate}%</Text>
          </View>
          {loan.next_due && (
            <Text style={{ color: theme.textMuted, fontSize: font.sm, marginTop: 6 }}>Next due: {formatDate(loan.next_due)}</Text>
          )}
        </GlassCard>

        <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1, marginTop: spacing.md }}>PAY EMI</Text>
        <LabeledInput label="Amount" testID="pay-amt" value={payAmt} onChangeText={setPayAmt} keyboardType="decimal-pad" placeholder="0" />
        <LabeledInput label="Date (YYYY-MM-DD)" testID="pay-date" value={payDate} onChangeText={setPayDate} />
        <PrimaryButton label="Record Payment" onPress={doPay} testID="record-payment-btn" />

        <Text style={{ color: theme.textMuted, fontSize: font.sm, letterSpacing: 1, marginTop: spacing.md }}>PAYMENT HISTORY</Text>
        {payments.length === 0 ? (
          <EmptyState title="No payments yet" />
        ) : (
          payments.map((p) => (
            <View key={p.id} style={{ padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.bgSecondary, flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: theme.text, fontSize: font.base }}>{formatDate(p.date)}</Text>
              <Text style={{ color: theme.brand, fontSize: font.base, fontWeight: "500" }}>{formatINR(p.amount, { compact: true })}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
