(function () {
  const initialPaymentLinks = [
    {
      id: "link-leo-brand-kit",
      handle: "leo",
      creatorName: "Leo Okafor",
      description: "Brand identity design — final delivery",
      amountKobo: 18500000,
      escrowAvailable: true,
    },
    {
      id: "link-jade-catering",
      handle: "jade",
      creatorName: "Jade Adebayo",
      description: "Weekend small-chops platter",
      amountKobo: 7250000,
      escrowAvailable: false,
    },
  ];

  const students = [
    {
      id: "ELR-2026-001",
      name: "Amara Okonkwo",
      className: "SS2",
      fees: [
        { id: "tuition", label: "Tuition", amountKobo: 125000000, status: "pending" },
        { id: "pta", label: "PTA levy", amountKobo: 4500000, status: "pending" },
        { id: "ict-lab", label: "ICT laboratory", amountKobo: 3500000, status: "pending" },
        { id: "science-lab", label: "Science laboratory", amountKobo: 5500000, status: "paid" },
      ],
    },
    {
      id: "ELR-2026-002",
      name: "Tunde Balogun",
      className: "SS1",
      fees: [
        { id: "tuition", label: "Tuition", amountKobo: 125000000, status: "paid" },
        { id: "pta", label: "PTA levy", amountKobo: 4500000, status: "paid" },
        { id: "ict-lab", label: "ICT laboratory", amountKobo: 3500000, status: "paid" },
        { id: "science-lab", label: "Science laboratory", amountKobo: 5500000, status: "paid" },
      ],
    },
    {
      id: "ELR-2026-003",
      name: "Zainab Musa",
      className: "SS3",
      fees: [
        { id: "tuition", label: "Tuition", amountKobo: 135000000, status: "pending" },
        { id: "pta", label: "PTA levy", amountKobo: 4500000, status: "paid" },
        { id: "ict-lab", label: "ICT laboratory", amountKobo: 3500000, status: "pending" },
        { id: "science-lab", label: "Science laboratory", amountKobo: 5500000, status: "pending" },
      ],
    },
    {
      id: "ELR-2026-004",
      name: "Chidi Eze",
      className: "JSS3",
      fees: [
        { id: "tuition", label: "Tuition", amountKobo: 98000000, status: "pending" },
        { id: "pta", label: "PTA levy", amountKobo: 4500000, status: "pending" },
        { id: "ict-lab", label: "ICT laboratory", amountKobo: 2800000, status: "pending" },
        { id: "science-lab", label: "Science laboratory", amountKobo: 4000000, status: "paid" },
      ],
    },
  ];

  const initialTransactions = [
    {
      id: "txn-demo-001",
      reference: "PAI-2026-7F3A9C",
      amountKobo: 9500000,
      status: "confirmed",
      escrowStatus: "settled",
      description: "Social media content package",
      createdAt: "2026-06-18T10:15:00.000Z",
      paymentLinkId: "link-leo-brand-kit",
    },
    {
      id: "txn-demo-002",
      reference: "PAI-2026-2B8D14",
      amountKobo: 4250000,
      status: "confirmed",
      escrowStatus: "none",
      description: "Custom birthday cake",
      createdAt: "2026-06-16T13:40:00.000Z",
      paymentLinkId: "link-jade-catering",
    },
  ];

  function formatNaira(amountKobo) {
    if (!Number.isSafeInteger(amountKobo) || amountKobo < 0) {
      throw new RangeError("Amount must be a non-negative safe integer in kobo.");
    }
    const naira = Math.floor(amountKobo / 100);
    const kobo = String(amountKobo % 100).padStart(2, "0");
    return `₦${new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 }).format(naira)}.${kobo}`;
  }

  function parseNairaToKobo(input) {
    const match = /^(\d+)(?:\.(\d{0,2}))?$/.exec(String(input).trim());
    if (!match) return null;
    const amount = BigInt(match[1]) * 100n + BigInt((match[2] || "").padEnd(2, "0") || "0");
    return amount > BigInt(Number.MAX_SAFE_INTEGER) ? null : Number(amount);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);
  }

  function statusPill(status) {
    const labels = {
      pending: "Pending",
      verifying: "Verifying",
      confirmed: "Confirmed",
      failed: "Failed",
      none: "No escrow",
      held: "Held in Escrow",
      settled: "Settled",
    };
    return `<span class="status status-${escapeHtml(status)}">${labels[status] || escapeHtml(status)}</span>`;
  }

  function receiptCard(receipt, options = {}) {
    const heading = options.heading || "PAYMENT RECEIPT";
    const brand = options.brand || "Paier";
    const fees = receipt.feeItems?.length
      ? `<div class="receipt-fees">${receipt.feeItems.map((fee) => `<div><span>${escapeHtml(fee.label)}</span><strong>${formatNaira(fee.amountKobo)}</strong></div>`).join("")}</div>`
      : "";
    return `<section class="card receipt-card">
      <div class="receipt-heading"><div><p class="eyebrow">${escapeHtml(heading)}</p><h2>${escapeHtml(brand)}</h2></div>${statusPill(receipt.status)}</div>
      <div class="receipt-total">${formatNaira(receipt.amountKobo)}</div>
      <p class="muted">${escapeHtml(receipt.description)}</p>
      ${fees}
      <dl class="receipt-details">
        ${receipt.studentId ? `<div><dt>Student</dt><dd>${escapeHtml(receipt.studentName)} · ${escapeHtml(receipt.studentId)}</dd></div>` : ""}
        <div><dt>Paid by</dt><dd>${escapeHtml(receipt.payerName)}</dd></div>
        <div><dt>Reference</dt><dd>${escapeHtml(receipt.reference)}</dd></div>
        <div><dt>Date</dt><dd>${escapeHtml(new Date(receipt.paidAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }))}</dd></div>
        ${receipt.escrowStatus !== "none" ? `<div><dt>Escrow</dt><dd>${statusPill(receipt.escrowStatus)}</dd></div>` : ""}
      </dl>
      ${options.extra || ""}
    </section>`;
  }

  async function checkoutMock(options) {
    if (!Number.isSafeInteger(options.amountKobo) || options.amountKobo <= 0) {
      throw new RangeError("Checkout amount must be a positive integer in kobo.");
    }
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    options.onStatus?.("pending");
    await wait(750);
    options.onStatus?.("verifying");
    await wait(750);
    const status = options.shouldFail ? "failed" : "confirmed";
    const now = new Date();
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    const transaction = {
      id: `txn-${now.getTime()}-${suffix.toLowerCase()}`,
      reference: `${options.referencePrefix || "PAI"}-${now.getFullYear()}-${suffix}`,
      amountKobo: options.amountKobo,
      status,
      escrowStatus: status === "confirmed" && options.escrow ? "held" : "none",
      description: options.description,
      createdAt: now.toISOString(),
      paymentLinkId: options.paymentLinkId,
      studentId: options.studentId,
    };
    options.onStatus?.(status);
    return transaction;
  }

  window.PaierCore = {
    checkoutMock,
    escapeHtml,
    formatNaira,
    initialPaymentLinks,
    initialTransactions,
    parseNairaToKobo,
    receiptCard,
    statusPill,
    students,
  };
})();
