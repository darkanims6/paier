import type { PaymentLink, Student, Transaction } from "./types";

export const initialPaymentLinks: PaymentLink[] = [
  {
    id: "link-leo-brand-kit",
    handle: "leo",
    creatorName: "Leo Okafor",
    description: "Brand identity design — final delivery",
    amountKobo: 185_000_00,
    escrowAvailable: true,
  },
  {
    id: "link-jade-catering",
    handle: "jade",
    creatorName: "Jade Adebayo",
    description: "Weekend small-chops platter",
    amountKobo: 72_500_00,
    escrowAvailable: false,
  },
];

export const students: Student[] = [
  {
    id: "ELR-2026-001",
    name: "Amara Okonkwo",
    className: "SS2",
    fees: [
      { id: "tuition", label: "Tuition", amountKobo: 1_250_000_00, status: "pending" },
      { id: "pta", label: "PTA levy", amountKobo: 45_000_00, status: "pending" },
      { id: "ict-lab", label: "ICT laboratory", amountKobo: 35_000_00, status: "pending" },
      { id: "science-lab", label: "Science laboratory", amountKobo: 55_000_00, status: "paid" },
    ],
  },
  {
    id: "ELR-2026-002",
    name: "Tunde Balogun",
    className: "SS1",
    fees: [
      { id: "tuition", label: "Tuition", amountKobo: 1_250_000_00, status: "paid" },
      { id: "pta", label: "PTA levy", amountKobo: 45_000_00, status: "paid" },
      { id: "ict-lab", label: "ICT laboratory", amountKobo: 35_000_00, status: "paid" },
      { id: "science-lab", label: "Science laboratory", amountKobo: 55_000_00, status: "paid" },
    ],
  },
  {
    id: "ELR-2026-003",
    name: "Zainab Musa",
    className: "SS3",
    fees: [
      { id: "tuition", label: "Tuition", amountKobo: 1_350_000_00, status: "pending" },
      { id: "pta", label: "PTA levy", amountKobo: 45_000_00, status: "paid" },
      { id: "ict-lab", label: "ICT laboratory", amountKobo: 35_000_00, status: "pending" },
      { id: "science-lab", label: "Science laboratory", amountKobo: 55_000_00, status: "pending" },
    ],
  },
  {
    id: "ELR-2026-004",
    name: "Chidi Eze",
    className: "JSS3",
    fees: [
      { id: "tuition", label: "Tuition", amountKobo: 980_000_00, status: "pending" },
      { id: "pta", label: "PTA levy", amountKobo: 45_000_00, status: "pending" },
      { id: "ict-lab", label: "ICT laboratory", amountKobo: 28_000_00, status: "pending" },
      { id: "science-lab", label: "Science laboratory", amountKobo: 40_000_00, status: "paid" },
    ],
  },
];

export const initialTransactions: Transaction[] = [
  {
    id: "txn-demo-001",
    reference: "PAI-2026-7F3A9C",
    amountKobo: 95_000_00,
    status: "confirmed",
    escrowStatus: "settled",
    description: "Social media content package",
    createdAt: "2026-06-18T10:15:00.000Z",
    paymentLinkId: "link-leo-brand-kit",
  },
  {
    id: "txn-demo-002",
    reference: "PAI-2026-2B8D14",
    amountKobo: 42_500_00,
    status: "confirmed",
    escrowStatus: "none",
    description: "Custom birthday cake",
    createdAt: "2026-06-16T13:40:00.000Z",
    paymentLinkId: "link-jade-catering",
  },
];
