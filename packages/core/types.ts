export type TransactionStatus =
  | "pending"
  | "verifying"
  | "confirmed"
  | "failed";

export type EscrowStatus = "none" | "held" | "settled";

export interface Transaction {
  id: string;
  reference: string;
  amountKobo: number;
  status: TransactionStatus;
  escrowStatus: EscrowStatus;
  description: string;
  createdAt: string;
  paymentLinkId?: string;
  studentId?: string;
}

export interface PaymentLink {
  id: string;
  handle: string;
  creatorName: string;
  description: string;
  amountKobo: number;
  escrowAvailable: boolean;
}

export interface StudentFee {
  id: string;
  label: string;
  amountKobo: number;
  status: "pending" | "paid";
}

export interface Student {
  id: string;
  name: string;
  className: string;
  fees: StudentFee[];
}

export interface Receipt {
  reference: string;
  transactionId: string;
  amountKobo: number;
  description: string;
  status: TransactionStatus;
  escrowStatus: EscrowStatus;
  paidAt: string;
  payerName: string;
  studentId?: string;
  studentName?: string;
  className?: string;
  feeItems?: StudentFee[];
}
