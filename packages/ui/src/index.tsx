import { useRef } from "react";
import type { PropsWithChildren, ReactNode } from "react";
import {
  Animated,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { formatNaira } from "@paier/core";
import type {
  EscrowStatus,
  Receipt,
  TransactionStatus,
} from "@paier/core";

const colors = {
  ink: "#17231e",
  muted: "#77827b",
  paper: "#f6f7f2",
  white: "#ffffff",
  line: "#e5e9e1",
  green: "#1d654d",
  lime: "#d8f56a",
};

export function ScreenFrame({
  eyebrow,
  title,
  subtitle,
  children,
}: PropsWithChildren<{
  eyebrow?: string;
  title: string;
  subtitle?: string;
}>) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.screenContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.screenTitle}>{title}</Text>
        {subtitle ? <Text style={styles.screenSubtitle}>{subtitle}</Text> : null}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
}: PropsWithChildren<{ style?: object }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function FieldLabel({ children }: PropsWithChildren) {
  return <Text style={styles.fieldLabel}>{children}</Text>;
}

export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  variant = "primary",
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary";
  accessibilityLabel?: string;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const animateScale = (toValue: number) =>
    Animated.spring(scale, {
      toValue,
      speed: 28,
      bounciness: 8,
      useNativeDriver: Platform.OS !== "web",
    }).start();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => animateScale(0.975)}
      onPressOut={() => animateScale(1)}
    >
      <Animated.View
        style={[
        styles.button,
        variant === "secondary" ? styles.secondaryButton : styles.primaryButton,
        disabled ? styles.buttonDisabled : null,
          { transform: [{ scale }] },
      ]}
      >
        <Text
          style={[
            styles.buttonText,
            variant === "secondary" ? styles.secondaryButtonText : null,
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const statusLabels: Record<TransactionStatus | EscrowStatus, string> = {
  pending: "Pending",
  verifying: "Verifying",
  confirmed: "Confirmed",
  failed: "Failed",
  none: "No escrow",
  held: "Held in Escrow",
  settled: "Settled",
};

const statusColors: Record<
  TransactionStatus | EscrowStatus,
  { backgroundColor: string; color: string }
> = {
  pending: { backgroundColor: "#fff2d6", color: "#81540b" },
  verifying: { backgroundColor: "#e8efff", color: "#36538b" },
  confirmed: { backgroundColor: "#e0f3e8", color: "#1f684a" },
  failed: { backgroundColor: "#fde8e5", color: "#a23b32" },
  none: { backgroundColor: "#edf0eb", color: "#5e6962" },
  held: { backgroundColor: "#eee7ff", color: "#5c4291" },
  settled: { backgroundColor: "#dff3ea", color: "#1f684a" },
};

export function StatusPill({
  status,
}: {
  status: TransactionStatus | EscrowStatus;
}) {
  return (
    <View style={[styles.statusPill, statusColors[status]]}>
      <Text style={[styles.statusText, { color: statusColors[status].color }]}>
        {statusLabels[status]}
      </Text>
    </View>
  );
}

export function ReceiptCard({
  receipt,
  heading = "PAYMENT RECEIPT",
  brand = "paier",
  extra,
}: {
  receipt: Receipt;
  heading?: string;
  brand?: string;
  extra?: ReactNode;
}) {
  const date = new Date(receipt.paidAt).toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <View style={styles.receipt}>
      <View style={styles.receiptHeader}>
        <View>
          <Text style={styles.receiptEyebrow}>{heading}</Text>
          <Text style={styles.receiptBrand}>{brand}</Text>
        </View>
        <StatusPill
          status={
            receipt.status === "confirmed" && receipt.escrowStatus !== "none"
              ? receipt.escrowStatus
              : receipt.status
          }
        />
      </View>
      <Text style={styles.receiptAmount}>{formatNaira(receipt.amountKobo)}</Text>
      <Text style={styles.receiptDescription}>{receipt.description}</Text>
      <View style={styles.receiptRule} />
      {receipt.studentId ? (
        <>
          <ReceiptRow label="Student" value={receipt.studentName ?? "Student"} />
          <ReceiptRow label="Student ID" value={receipt.studentId} />
          <ReceiptRow label="Class" value={receipt.className ?? "—"} />
        </>
      ) : (
        <ReceiptRow label="Paid by" value={receipt.payerName} />
      )}
      {receipt.feeItems?.map((item) => (
        <ReceiptRow
          key={item.id}
          label={item.label}
          value={formatNaira(item.amountKobo)}
        />
      ))}
      <ReceiptRow label="Date" value={date} />
      <ReceiptRow label="Reference" value={receipt.reference} monospace />
      {extra ? <View style={styles.receiptExtra}>{extra}</View> : null}
      <Text style={styles.receiptFootnote}>
        Demo receipt · No real payment was processed
      </Text>
    </View>
  );
}

function ReceiptRow({
  label,
  value,
  monospace = false,
}: {
  label: string;
  value: string;
  monospace?: boolean;
}) {
  return (
    <View style={styles.receiptRow}>
      <Text style={styles.receiptLabel}>{label}</Text>
      <Text
        style={[styles.receiptValue, monospace ? styles.referenceValue : null]}
        numberOfLines={2}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  screenContent: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 48,
  },
  eyebrow: {
    color: colors.green,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginBottom: 8,
    textTransform: "uppercase",
  },
  screenTitle: {
    color: colors.ink,
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  screenSubtitle: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 7,
    marginBottom: 22,
  },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 16,
    padding: 18,
  },
  fieldLabel: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8,
  },
  button: {
    alignItems: "center",
    borderRadius: 18,
    justifyContent: "center",
    minHeight: 54,
    marginTop: 14,
    paddingHorizontal: 18,
  },
  primaryButton: {
    backgroundColor: colors.ink,
  },
  secondaryButton: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderWidth: 1,
  },
  buttonDisabled: {
    opacity: 0.52,
  },
  buttonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "800",
  },
  secondaryButtonText: {
    color: colors.ink,
  },
  statusPill: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "800",
  },
  receipt: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderRadius: 24,
    borderStyle: "dashed",
    borderWidth: 1,
    marginTop: 18,
    padding: 20,
  },
  receiptHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  receiptEyebrow: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  receiptBrand: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "900",
    marginTop: 3,
  },
  receiptAmount: {
    color: colors.ink,
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: -1,
    marginTop: 22,
  },
  receiptDescription: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  receiptRule: {
    borderTopColor: colors.line,
    borderTopWidth: 1,
    borderStyle: "dashed",
    marginVertical: 18,
  },
  receiptRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 14,
    marginBottom: 13,
  },
  receiptLabel: {
    color: colors.muted,
    flex: 1,
    fontSize: 12,
  },
  receiptValue: {
    color: colors.ink,
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "right",
  },
  referenceValue: {
    fontVariant: ["tabular-nums"],
    letterSpacing: 0.3,
  },
  receiptExtra: {
    marginTop: 6,
  },
  receiptFootnote: {
    borderTopColor: colors.line,
    borderTopWidth: 1,
    color: colors.muted,
    fontSize: 10,
    marginTop: 7,
    paddingTop: 13,
    textAlign: "center",
  },
});
