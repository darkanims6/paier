(function () {
  const { checkoutMock, escapeHtml, formatNaira, initialPaymentLinks, initialTransactions, parseNairaToKobo, receiptCard, statusPill } = window.PaierCore;
  const root = document.getElementById("app");
  const state = {
    page: "home",
    links: initialPaymentLinks.map((link) => ({ ...link })),
    transactions: initialTransactions.map((transaction) => ({ ...transaction })),
    activeLink: initialPaymentLinks[1],
    receipt: null,
    escrow: false,
    shouldFail: false,
    paying: false,
    paymentStatus: null,
    error: "",
  };

  function shell(eyebrow, title, subtitle, content) {
    return `<a class="footer-link" href="../index.html">← All demos</a>
      <p class="eyebrow">${eyebrow}</p><h1>${title}</h1>
      <p class="subtitle">${subtitle}</p>${content}`;
  }

  function renderHome() {
    const links = state.links.map((link) => `<button class="card link-card wide" type="button" data-action="checkout" data-link="${escapeHtml(link.id)}">
      <span class="row"><span class="row-main"><span class="link-title">${escapeHtml(link.description)}</span><span class="muted">paier.me/${escapeHtml(link.handle)}</span></span><span class="amount">${formatNaira(link.amountKobo)}</span></span>
      ${link.escrowAvailable ? '<span class="tag">Escrow available</span>' : ""}
    </button>`).join("");
    const activity = state.transactions.slice(0, 4).map((transaction) => `<article class="card transaction-card">
      <div class="row"><span class="row-main"><span class="link-title">${escapeHtml(transaction.description)}</span><span class="muted">${escapeHtml(new Date(transaction.createdAt).toLocaleDateString("en-NG"))}</span></span><span class="amount">${formatNaira(transaction.amountKobo)}</span></div>
      <div class="button-row">${statusPill(transaction.status)}${transaction.escrowStatus !== "none" ? statusPill(transaction.escrowStatus) : ""}</div>
    </article>`).join("");
    return shell("Paier · Pay with confidence", "Your money, your terms.", "A simple way for independent creators to get paid.", `
      <section class="card handle-card">
        <div class="row"><div><p class="eyebrow">Your payment handle</p><p class="handle">paier.me/jade</p></div><div class="avatar" aria-hidden="true">J</div></div>
        <p class="muted">Jade Adebayo · Lagos, Nigeria</p>
        <button class="button wide" type="button" data-action="create">+ Create Payment Link</button>
      </section>
      <div class="section-heading"><h2>Payment links</h2><span class="muted">Tap to preview</span></div>
      ${links || '<p class="muted">No links yet.</p>'}
      <div class="section-heading"><h2>Recent activity</h2><span class="muted">Demo transactions</span></div>
      ${activity || '<p class="muted">No activity yet.</p>'}
      <p class="notice">Testing only: no real payments are processed.</p>`);
  }

  function renderCreate() {
    return shell("New payment link", "What are you charging for?", "Create a shareable demo link for your next job or order.", `
      <form class="card" data-form="create-link">
        <label class="form-field"><span>Description</span><input class="input" name="description" maxlength="70" placeholder="e.g. Logo design deposit" required></label>
        <label class="form-field"><span>Amount (NGN)</span><input class="input" name="amount" inputmode="decimal" placeholder="25000.00" required></label>
        ${state.error ? `<p class="error" role="alert">${escapeHtml(state.error)}</p>` : ""}
        <button class="button wide" type="submit">Create link</button>
        <button class="button secondary wide" type="button" data-action="home">Cancel</button>
      </form>`);
  }

  function renderCheckout() {
    const link = state.activeLink;
    return shell("Secure checkout · Demo", "Review payment", "Check the details before continuing. This prototype never charges a card.", `
      <section class="card">
        <h2>${escapeHtml(link.creatorName)}</h2><p class="muted">${escapeHtml(link.description)}</p>
        <p class="amount large">${formatNaira(link.amountKobo)}</p><p class="tag">paier.me/${escapeHtml(link.handle)}</p>
      </section>
      ${link.escrowAvailable ? `<section class="card switch-row"><span><strong>Escrow Protection</strong><br><span class="muted">Funds are held until you confirm delivery.</span></span><input aria-label="Escrow Protection" type="checkbox" data-setting="escrow" ${state.escrow ? "checked" : ""}></section>` : ""}
      <section class="card switch-row"><span><strong>Test failed payment</strong><br><span class="muted">Try the mock failure state.</span></span><input aria-label="Test failed payment" type="checkbox" data-setting="shouldFail" ${state.shouldFail ? "checked" : ""}></section>
      ${state.paymentStatus ? `<div class="status-line"><span class="muted">Checkout status</span>${statusPill(state.paymentStatus)}</div>` : ""}
      ${state.error ? `<p class="error" role="alert">${escapeHtml(state.error)}</p>` : ""}
      <button class="button wide" type="button" data-action="pay" ${state.paying ? "disabled" : ""}>${state.paying ? "Processing mock payment…" : "Pay Now (Mock)"}</button>
      <button class="button secondary wide" type="button" data-action="home" ${state.paying ? "disabled" : ""}>Back to home</button>`);
  }

  function renderReceipt() {
    const receipt = state.receipt;
    const successful = receipt.status === "confirmed";
    const extra = receipt.escrowStatus === "held"
      ? '<button class="button wide" type="button" data-action="delivered">Mark Job Delivered</button>'
      : receipt.escrowStatus === "settled" ? statusPill("settled") : "";
    return shell("Paier · Verified activity", successful ? "Payment complete" : "Payment not completed", successful ? "Your demo receipt is ready. Keep the reference for your records." : "No successful payment was recorded. You can try again from checkout.", `
      ${receiptCard(receipt, { extra })}
      ${!successful ? '<button class="button wide" type="button" data-action="retry">Try payment again</button>' : ""}
      <button class="button secondary wide" type="button" data-action="home">Back to Paier</button>`);
  }

  function render() {
    root.innerHTML = state.page === "checkout" ? renderCheckout()
      : state.page === "receipt" ? renderReceipt()
        : state.page === "create" ? renderCreate()
          : renderHome();
  }

  root.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    if (action === "home") {
      state.page = "home";
      state.error = "";
    } else if (action === "create") {
      state.page = "create";
      state.error = "";
    } else if (action === "checkout") {
      state.activeLink = state.links.find((link) => link.id === button.dataset.link);
      state.escrow = false;
      state.paymentStatus = null;
      state.error = "";
      state.page = "checkout";
    } else if (action === "retry") {
      state.paymentStatus = null;
      state.error = "";
      state.page = "checkout";
    } else if (action === "delivered" && state.receipt?.escrowStatus === "held") {
      state.receipt.escrowStatus = "settled";
      state.transactions = state.transactions.map((transaction) =>
        transaction.reference === state.receipt.reference ? { ...transaction, escrowStatus: "settled" } : transaction);
    } else if (action === "pay") {
      await payNow();
      return;
    }
    render();
  });

  root.addEventListener("change", (event) => {
    const setting = event.target.dataset.setting;
    if (setting) state[setting] = event.target.checked;
  });

  root.addEventListener("submit", (event) => {
    if (event.target.dataset.form !== "create-link") return;
    event.preventDefault();
    const values = new FormData(event.target);
    const description = String(values.get("description") || "").trim();
    const amountKobo = parseNairaToKobo(values.get("amount"));
    if (!description || amountKobo === null || amountKobo <= 0) {
      state.error = "Add a description and a valid amount greater than ₦0.";
      render();
      return;
    }
    const link = {
      id: `link-${Date.now()}`,
      handle: "jade",
      creatorName: "Jade Adebayo",
      description,
      amountKobo,
      escrowAvailable: true,
    };
    state.links.unshift(link);
    state.activeLink = link;
    state.escrow = false;
    state.paymentStatus = null;
    state.error = "";
    state.page = "checkout";
    render();
  });

  async function payNow() {
    if (state.paying) return;
    state.paying = true;
    state.error = "";
    render();
    try {
      const transaction = await checkoutMock({
        amountKobo: state.activeLink.amountKobo,
        description: state.activeLink.description,
        paymentLinkId: state.activeLink.id,
        escrow: state.escrow,
        shouldFail: state.shouldFail,
        onStatus(status) {
          state.paymentStatus = status;
          render();
        },
      });
      state.transactions.unshift(transaction);
      state.receipt = {
        reference: transaction.reference,
        transactionId: transaction.id,
        amountKobo: transaction.amountKobo,
        description: transaction.description,
        status: transaction.status,
        escrowStatus: transaction.escrowStatus,
        paidAt: transaction.createdAt,
        payerName: "You",
      };
      state.page = "receipt";
    } catch (error) {
      state.error = error instanceof Error ? error.message : "Checkout could not be completed.";
    } finally {
      state.paying = false;
      render();
    }
  }

  render();
})();
