import type {
  EscrowStatus,
  Transaction,
  TransactionStatus,
} from "./types";

export interface MockCheckoutOptions {
  amountKobo: number;
  description: string;
  escrow?: boolean;
  paymentLinkId?: string;
  referencePrefix?: string;
  studentId?: string;
  shouldFail?: boolean;
  onStatus?: (status: TransactionStatus) => void;
}

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

export async function checkoutMock(
  options: MockCheckoutOptions,
): Promise<Transaction> {
  if (!Number.isSafeInteger(options.amountKobo) || options.amountKobo <= 0) {
    throw new RangeError("Checkout amount must be a positive integer in kobo.");
  }

  options.onStatus?.("pending");
  await wait(750);
  options.onStatus?.("verifying");
  await wait(750);

  const status: TransactionStatus = options.shouldFail ? "failed" : "confirmed";
  const escrowStatus: EscrowStatus =
    status === "confirmed" && options.escrow ? "held" : "none";
  const now = new Date();
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();

  options.onStatus?.(status);

  return {
    id: `txn-${now.getTime()}-${suffix.toLowerCase()}`,
    reference: `${options.referencePrefix ?? "PAI"}-${now.getFullYear()}-${suffix}`,
    amountKobo: options.amountKobo,
    status,
    escrowStatus,
    description: options.description,
    createdAt: now.toISOString(),
    paymentLinkId: options.paymentLinkId,
    studentId: options.studentId,
  };
}
