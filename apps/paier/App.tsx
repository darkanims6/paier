import { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  checkoutMock,
  formatNaira,
  initialPaymentLinks,
  initialTransactions,
  parseNairaToKobo,
} from "@paier/core";
import type {
  PaymentLink,
  Receipt,
  Transaction,
  TransactionStatus,
} from "@paier/core";
import {
  Card,
  FieldLabel,
  PrimaryButton,
  ReceiptCard,
  ScreenFrame,
  StatusPill,
} from "@paier/ui";

type Page = "home" | "checkout" | "receipt";

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [links, setLinks] = useState(initialPaymentLinks);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [activeLink, setActiveLink] = useState<PaymentLink>(initialPaymentLinks[1]);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [escrow, setEscrow] = useState(false);
  const [shouldFail, setShouldFail] = useState(false);
  const [paying, setPaying] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<TransactionStatus | null>(
    null,
  );
  const [paymentError, setPaymentError] = useState("");
  const [createVisible, setCreateVisible] = useState(false);
  const [newDescription, setNewDescription] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [createError, setCreateError] = useState("");

  function openCheckout(link: PaymentLink) {
    setActiveLink(link);
    setEscrow(false);
    setPaymentStatus(null);
    setPaymentError("");
    setPage("checkout");
  }

  function createLink() {
    const description = newDescription.trim();
    const amountKobo = parseNairaToKobo(newAmount);

    if (!description || amountKobo === null || amountKobo <= 0) {
      setCreateError("Add a description and a valid amount greater than ₦0.");
      return;
    }

    const link: PaymentLink = {
      id: `link-${Date.now()}`,
      handle: "jade",
      creatorName: "Jade Adebayo",
      description,
      amountKobo,
      escrowAvailable: true,
    };
    setLinks((current) => [link, ...current]);
    setNewDescription("");
    setNewAmount("");
    setCreateError("");
    setCreateVisible(false);
    openCheckout(link);
  }

  async function payNow() {
    if (paying) return;
    setPaying(true);
    setPaymentError("");
    try {
      const transaction = await checkoutMock({
        amountKobo: activeLink.amountKobo,
        description: activeLink.description,
        paymentLinkId: activeLink.id,
        escrow,
        shouldFail,
        onStatus: setPaymentStatus,
      });
      setTransactions((current) => [transaction, ...current]);
      setReceipt({
        reference: transaction.reference,
        transactionId: transaction.id,
        amountKobo: transaction.amountKobo,
        description: transaction.description,
        status: transaction.status,
        escrowStatus: transaction.escrowStatus,
        paidAt: transaction.createdAt,
        payerName: "You",
      });
      setPage("receipt");
    } catch (error) {
      setPaymentError(
        error instanceof Error ? error.message : "Checkout could not be completed.",
      );
    } finally {
      setPaying(false);
    }
  }

  function markDelivered() {
    if (!receipt || receipt.escrowStatus !== "held") return;
    setReceipt({ ...receipt, escrowStatus: "settled" });
    setTransactions((current) =>
      current.map((transaction) =>
        transaction.reference === receipt.reference
          ? { ...transaction, escrowStatus: "settled" }
          : transaction,
      ),
    );
  }

  if (page === "checkout") {
    return (
      <ScreenFrame
        eyebrow="Secure checkout · Demo"
        title="Review payment"
        subtitle="Check the details before continuing. This prototype never charges a card."
      >
        <Card>
          <Text style={styles.creator}>{activeLink.creatorName}</Text>
          <Text style={styles.description}>{activeLink.description}</Text>
          <Text style={styles.amount}>{formatNaira(activeLink.amountKobo)}</Text>
          <Text style={styles.linkText}>paier.me/{activeLink.handle}</Text>
        </Card>

        {activeLink.escrowAvailable ? (
          <Card style={styles.optionCard}>
            <View style={styles.rowBetween}>
              <View style={styles.optionCopy}>
                <Text style={styles.optionTitle}>Escrow Protection</Text>
                <Text style={styles.muted}>
                  Funds are held until you confirm delivery.
                </Text>
              </View>
              <Switch
                accessibilityLabel="Escrow Protection"
                value={escrow}
                onValueChange={setEscrow}
                trackColor={{ false: "#d8ded7", true: "#a9cf61" }}
              />
            </View>
          </Card>
        ) : null}

        <Card style={styles.optionCard}>
          <View style={styles.rowBetween}>
            <View style={styles.optionCopy}>
              <Text style={styles.optionTitle}>Test failed payment</Text>
              <Text style={styles.muted}>Try the mock failure state.</Text>
            </View>
            <Switch
              accessibilityLabel="Test failed payment"
              value={shouldFail}
              onValueChange={setShouldFail}
            />
          </View>
        </Card>
        {paymentStatus ? (
          <View style={styles.statusLine}>
            <Text style={styles.muted}>Checkout status</Text>
            <StatusPill status={paymentStatus} />
          </View>
        ) : null}
        {paymentError ? <Text style={styles.error}>{paymentError}</Text> : null}
        <PrimaryButton
          label={paying ? "Processing mock payment…" : "Pay Now (Mock)"}
          onPress={payNow}
          disabled={paying}
        />
        <PrimaryButton
          label="Back to home"
          variant="secondary"
          onPress={() => setPage("home")}
          disabled={paying}
        />
      </ScreenFrame>
    );
  }

  if (page === "receipt" && receipt) {
    const successful = receipt.status === "confirmed";
    return (
      <ScreenFrame
        eyebrow="Paier · Verified activity"
        title={successful ? "Payment complete" : "Payment not completed"}
        subtitle={
          successful
            ? "Your demo receipt is ready. Keep the reference for your records."
            : "No successful payment was recorded. You can try again from checkout."
        }
      >
        <ReceiptCard
          receipt={receipt}
          extra={
            receipt.escrowStatus === "held" ? (
              <PrimaryButton
                label="Mark Job Delivered"
                onPress={markDelivered}
              />
            ) : receipt.escrowStatus === "settled" ? (
              <StatusPill status="settled" />
            ) : null
          }
        />
        {!successful ? (
          <PrimaryButton
            label="Try payment again"
            onPress={() => openCheckout(activeLink)}
          />
        ) : null}
        <PrimaryButton
          label="Back to Paier"
          variant="secondary"
          onPress={() => setPage("home")}
        />
      </ScreenFrame>
    );
  }

  return (
    <ScreenFrame
      eyebrow="Paier · Pay with confidence"
      title="Your money, your terms."
      subtitle="A simple way for independent creators to get paid."
    >
      <Card style={styles.handleCard}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.smallLabel}>YOUR PAYMENT HANDLE</Text>
            <Text style={styles.handle}>paier.me/jade</Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>J</Text>
          </View>
        </View>
        <Text style={styles.handleCaption}>
          Jade Adebayo · Lagos, Nigeria
        </Text>
        <PrimaryButton
          label="+ Create Payment Link"
          onPress={() => setCreateVisible(true)}
        />
      </Card>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Payment links</Text>
        <Text style={styles.muted}>Tap to preview</Text>
      </View>
      {links.map((link) => (
        <Pressable key={link.id} onPress={() => openCheckout(link)}>
          <Card style={styles.linkCard}>
            <View style={styles.rowBetween}>
              <View style={styles.flex}>
                <Text style={styles.linkTitle}>{link.description}</Text>
                <Text style={styles.muted}>paier.me/{link.handle}</Text>
              </View>
              <Text style={styles.linkAmount}>{formatNaira(link.amountKobo)}</Text>
            </View>
            {link.escrowAvailable ? (
              <Text style={styles.escrowAvailable}>Escrow available</Text>
            ) : null}
          </Card>
        </Pressable>
      ))}

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Recent activity</Text>
        <Text style={styles.muted}>Demo transactions</Text>
      </View>
      {transactions.slice(0, 4).map((transaction: Transaction) => (
        <Card key={transaction.id} style={styles.activityCard}>
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <Text style={styles.linkTitle}>{transaction.description}</Text>
              <Text style={styles.muted}>
                {new Date(transaction.createdAt).toLocaleDateString("en-NG")}
              </Text>
            </View>
            <Text style={styles.linkAmount}>
              {formatNaira(transaction.amountKobo)}
            </Text>
          </View>
          <View style={styles.activityStatus}>
            <StatusPill status={transaction.status} />
            {transaction.escrowStatus !== "none" ? (
              <StatusPill status={transaction.escrowStatus} />
            ) : null}
          </View>
        </Card>
      ))}

      <Modal
        visible={createVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setCreateVisible(false)}
      >
        <ScreenFrame
          eyebrow="New payment link"
          title="What are you charging for?"
          subtitle="Create a shareable demo link for your next job or order."
        >
          <Card>
            <FieldLabel>Description</FieldLabel>
            <TextInput
              accessibilityLabel="Payment description"
              value={newDescription}
              onChangeText={setNewDescription}
              placeholder="e.g. Logo design deposit"
              placeholderTextColor="#8b958d"
              style={styles.input}
              maxLength={70}
            />
            <FieldLabel>Amount (NGN)</FieldLabel>
            <TextInput
              accessibilityLabel="Payment amount in naira"
              value={newAmount}
              onChangeText={setNewAmount}
              placeholder="25000.00"
              placeholderTextColor="#8b958d"
              style={styles.input}
              keyboardType="decimal-pad"
            />
            {createError ? <Text style={styles.error}>{createError}</Text> : null}
            <PrimaryButton label="Create link" onPress={createLink} />
            <PrimaryButton
              label="Cancel"
              variant="secondary"
              onPress={() => {
                setCreateVisible(false);
                setCreateError("");
              }}
            />
          </Card>
        </ScreenFrame>
      </Modal>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  handleCard: {
    backgroundColor: "#e5f3d0",
    borderColor: "#d9e8c1",
    padding: 20,
  },
  rowBetween: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  smallLabel: {
    color: "#496a45",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  handle: {
    color: "#17231e",
    fontSize: 22,
    fontWeight: "900",
    marginTop: 4,
  },
  handleCaption: {
    color: "#577251",
    fontSize: 13,
    marginTop: 8,
  },
  avatar: {
    alignItems: "center",
    backgroundColor: "#d8f56a",
    borderRadius: 20,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  avatarText: {
    color: "#17231e",
    fontSize: 21,
    fontWeight: "900",
  },
  sectionHeading: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 26,
  },
  sectionTitle: {
    color: "#17231e",
    fontSize: 18,
    fontWeight: "800",
  },
  muted: {
    color: "#77827b",
    fontSize: 12,
    lineHeight: 18,
  },
  linkCard: {
    padding: 16,
  },
  linkTitle: {
    color: "#17231e",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
  },
  linkAmount: {
    color: "#17231e",
    fontSize: 14,
    fontWeight: "800",
    flexShrink: 0,
  },
  escrowAvailable: {
    color: "#1d654d",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 10,
  },
  activityCard: {
    padding: 15,
  },
  activityStatus: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 12,
  },
  creator: {
    color: "#17231e",
    fontSize: 14,
    fontWeight: "800",
  },
  description: {
    color: "#77827b",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 7,
  },
  amount: {
    color: "#17231e",
    fontSize: 36,
    fontWeight: "900",
    letterSpacing: -1,
    marginTop: 20,
  },
  linkText: {
    color: "#1d654d",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  optionCard: {
    padding: 16,
  },
  optionCopy: {
    flex: 1,
    gap: 4,
  },
  optionTitle: {
    color: "#17231e",
    fontSize: 14,
    fontWeight: "800",
  },
  statusLine: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },
  error: {
    color: "#a23b32",
    fontSize: 13,
    marginTop: 10,
  },
  input: {
    backgroundColor: "#f6f7f2",
    borderColor: "#e5e9e1",
    borderRadius: 14,
    borderWidth: 1,
    color: "#17231e",
    fontSize: 15,
    marginBottom: 16,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  flex: {
    flex: 1,
    gap: 3,
  },
});
