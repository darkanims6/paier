(function () {
  const { checkoutMock, escapeHtml, formatNaira, parseNairaToKobo, receiptCard, students: startingStudents, statusPill } = window.PaierCore;
  const root = document.getElementById("app");
  const storageKey = "elora-school-pay.students.v1";
  const convenienceFeeKobo = 40000;
  const classOptions = ["All", "JSS1", "JSS2", "JSS3", "SS1", "SS2", "SS3"];
  const state = {
    page: "lookup",
    students: cloneStudents(startingStudents),
    studentIdInput: "",
    activeStudentId: null,
    selectedFeeIds: [],
    lookupError: "",
    checkoutError: "",
    adminError: "",
    receipt: null,
    paymentStatus: null,
    paying: false,
    shouldFail: false,
    classFilter: "All",
    statusFilter: "all",
    storageError: "",
    storageWritable: true,
    newStudentId: "",
    newStudentName: "",
    newStudentClass: "",
    editingStudentId: null,
    editStudentName: "",
    editStudentClass: "",
    addingFeeFor: null,
    newFeeLabel: "",
    newFeeAmount: "",
  };

  function cloneStudents(list) {
    return list.map((student) => ({ ...student, fees: student.fees.map((fee) => ({ ...fee })) }));
  }

  function validFee(fee) {
    return fee && typeof fee.id === "string" && fee.id.length > 0
      && typeof fee.label === "string" && fee.label.length > 0
      && Number.isSafeInteger(fee.amountKobo) && fee.amountKobo > 0
      && (fee.status === "pending" || fee.status === "paid");
  }

  function validStudent(student) {
    return student && typeof student.id === "string" && student.id.length > 0
      && typeof student.name === "string" && student.name.length > 0
      && typeof student.className === "string" && student.className.length > 0
      && Array.isArray(student.fees) && student.fees.every(validFee)
      && new Set(student.fees.map((fee) => fee.id)).size === student.fees.length;
  }

  function loadSavedStudents() {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === null) return;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed) || !parsed.every(validStudent)
        || new Set(parsed.map((student) => student.id)).size !== parsed.length) {
        state.storageError = "Saved demo records are invalid. Review them before saving new changes.";
        state.storageWritable = false;
        return;
      }
      state.students = parsed;
    } catch (error) {
      state.storageError = `Could not read saved demo records: ${error instanceof Error ? error.message : "The browser storage is unavailable."}`;
      state.storageWritable = false;
    }
  }

  function persistStudents() {
    if (!state.storageWritable) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state.students));
      state.storageError = "";
    } catch (error) {
      state.storageError = `Could not save demo records: ${error instanceof Error ? error.message : "The browser storage is unavailable."}`;
    }
  }

  function updateStudents(updater) {
    state.students = updater(state.students);
    state.storageWritable = true;
    persistStudents();
  }

  function activeStudent() {
    return state.students.find((student) => student.id === state.activeStudentId) || null;
  }

  function isStudentPaid(student) {
    return student.fees.length > 0 && student.fees.every((fee) => fee.status === "paid");
  }

  function pendingFees(student) {
    return student ? student.fees.filter((fee) => fee.status === "pending") : [];
  }

  function selectedFees(student) {
    return student ? student.fees.filter((fee) => state.selectedFeeIds.includes(fee.id)) : [];
  }

  function feeSubtotal(student) {
    return selectedFees(student).reduce((sum, fee) => sum + fee.amountKobo, 0);
  }

  function totalKobo(student) {
    return selectedFees(student).length ? feeSubtotal(student) + convenienceFeeKobo : 0;
  }

  function shell(eyebrow, title, subtitle, content) {
    return `<a class="footer-link" href="../index.html">← All demos</a>
      <p class="eyebrow">${eyebrow}</p><h1>${title}</h1>
      <p class="subtitle">${subtitle}</p>${tabs()}${content}`;
  }

  function tabs() {
    return `<nav class="tabs" aria-label="School Pay sections">
      <button type="button" data-action="lookup-tab" ${state.page !== "admin" ? 'aria-current="page"' : ""}>Pay fees</button>
      <button type="button" data-action="admin-tab" ${state.page === "admin" ? 'aria-current="page"' : ""}>Bursar</button>
    </nav>`;
  }

  function renderLookup() {
    const student = activeStudent();
    const content = `<form class="card" data-form="lookup">
      <div class="school-brand"><div class="school-mark" aria-hidden="true">E</div><div><h2>Elora College</h2><p class="muted">Student fee portal</p></div></div>
      <label class="form-field"><span>Student ID</span><input class="input" name="studentId" value="${escapeHtml(state.studentIdInput)}" placeholder="e.g. ELR-2026-001" autocomplete="off" required></label>
      ${state.lookupError ? `<p class="error" role="alert">${escapeHtml(state.lookupError)}</p>` : ""}
      <button class="button wide" type="submit">Find student</button>
    </form>
    ${student ? `<section class="card">
      <div class="student-header"><div class="school-mark" aria-hidden="true">${escapeHtml(student.name.charAt(0))}</div><div class="row-main"><h2>${escapeHtml(student.name)}</h2><p class="muted">${escapeHtml(student.id)} · ${escapeHtml(student.className)}</p></div>${statusPill(isStudentPaid(student) ? "confirmed" : "pending")}</div>
    </section>
    <section class="card">
      <div class="section-heading"><h2>Fee breakdown</h2><span class="muted">2026 / 2027</span></div>
      ${student.fees.map((fee) => `<div class="fee-row"><div class="row-main"><p class="fee-name">${escapeHtml(fee.label)}</p><p class="fee-state ${fee.status === "paid" ? "paid" : ""}">${fee.status === "paid" ? "Paid" : "Outstanding"}</p></div><strong class="amount">${formatNaira(fee.amountKobo)}</strong></div>`).join("") || '<p class="muted">No fee items have been assigned yet.</p>'}
      <button class="button wide" type="button" data-action="continue" ${pendingFees(student).length ? "" : "disabled"}>${pendingFees(student).length ? `Continue · ${pendingFees(student).length} outstanding` : student.fees.length ? "All fees paid" : "No fees assigned"}</button>
    </section>` : `<section class="card"><h2>Try a demo student</h2><p class="muted">ELR-2026-001 · SS2</p><p class="muted">ELR-2026-002 · SS1 · Paid</p></section>`}`;
    return shell("Elora College · School Pay", "School fees, made simple.", "Look up a student to view and pay outstanding fees.", content);
  }

  function renderCheckout() {
    const student = activeStudent();
    if (!student) {
      state.page = "lookup";
      return renderLookup();
    }
    const selected = selectedFees(student);
    const allPending = pendingFees(student).length > 0 && pendingFees(student).every((fee) => state.selectedFeeIds.includes(fee.id));
    const content = `<section class="card">
      <div class="section-heading"><h2>Fee items</h2><button class="text-button" type="button" data-action="toggle-all">${allPending ? "Clear selection" : "Select all pending"}</button></div>
      ${student.fees.map((fee) => `<div class="fee-row"><label><input type="checkbox" data-fee="${escapeHtml(fee.id)}" ${state.selectedFeeIds.includes(fee.id) ? "checked" : ""} ${fee.status === "paid" ? "disabled" : ""}><span><span class="fee-name">${escapeHtml(fee.label)}</span>${fee.status === "paid" ? '<span class="fee-state paid">Already paid</span>' : ""}</span></label><strong class="amount">${formatNaira(fee.amountKobo)}</strong></div>`).join("")}
      <div class="dashed-rule"></div>
      <div class="total-row"><span class="muted">Selected fees</span><strong>${formatNaira(feeSubtotal(student))}</strong></div>
      <div class="total-row"><span class="muted">Convenience fee</span><strong>${formatNaira(selected.length ? convenienceFeeKobo : 0)}</strong></div>
      <div class="total-row total"><span><strong>Total</strong></span><strong>${formatNaira(totalKobo(student))}</strong></div>
    </section>
    <section class="card switch-row"><span><strong>Test failed payment</strong><br><span class="muted">Preview the failed checkout state.</span></span><input aria-label="Test failed payment" type="checkbox" data-setting="shouldFail" ${state.shouldFail ? "checked" : ""}></section>
    ${state.paymentStatus ? `<div class="status-line"><span class="muted">Checkout status</span>${statusPill(state.paymentStatus)}</div>` : ""}
    ${state.checkoutError ? `<p class="error" role="alert">${escapeHtml(state.checkoutError)}</p>` : ""}
    <button class="button wide" type="button" data-action="pay" ${!selected.length || state.paying ? "disabled" : ""}>${state.paying ? "Processing mock payment…" : "Pay fees (Mock)"}</button>
    <button class="button secondary wide" type="button" data-action="lookup-tab" ${state.paying ? "disabled" : ""}>Back to student</button>`;
    return shell("Elora College · Secure checkout", "Review your fees", `${escapeHtml(student.name)} · ${escapeHtml(student.id)} · ${escapeHtml(student.className)}`, content);
  }

  function renderReceipt() {
    const receipt = state.receipt;
    if (!receipt) {
      state.page = "lookup";
      return renderLookup();
    }
    const success = receipt.status === "confirmed";
    const content = `${receiptCard(receipt, {
      heading: "OFFICIAL FEE RECEIPT",
      brand: "Elora College",
      extra: '<button class="button secondary wide" type="button" data-action="print">Save receipt</button>',
    })}
      ${!success ? '<button class="button wide" type="button" data-action="retry">Try payment again</button>' : ""}
      <button class="button wide" type="button" data-action="new-student">Look up another student</button>`;
    return shell("Elora College · Student accounts", success ? "Payment received" : "Payment not completed", success ? "Your digital receipt is ready. Save the reference for your records." : "No fee items were marked as paid. You can try checkout again.", content);
  }

  function filteredStudents() {
    return state.students.filter((student) => {
      const matchesClass = state.classFilter === "All" || student.className === state.classFilter;
      const status = isStudentPaid(student) ? "paid" : "pending";
      return matchesClass && (state.statusFilter === "all" || state.statusFilter === status);
    });
  }

  function renderAdminStudent(student) {
    const editing = state.editingStudentId === student.id;
    const addingFee = state.addingFeeFor === student.id;
    return `<article class="card">
      <div class="student-header"><div class="row-main"><h2>${escapeHtml(student.name)}</h2><p class="muted">${escapeHtml(student.id)} · ${escapeHtml(student.className)}</p></div>${statusPill(isStudentPaid(student) ? "confirmed" : "pending")}</div>
      <div class="admin-actions">
        <button class="text-button" type="button" data-action="edit-student" data-id="${escapeHtml(student.id)}">${editing ? "Cancel edit" : "Edit student"}</button>
        <button class="text-button" type="button" data-action="add-fee" data-id="${escapeHtml(student.id)}">${addingFee ? "Cancel fee" : "Add fee"}</button>
        <button class="text-button danger-text" type="button" data-action="remove-student" data-id="${escapeHtml(student.id)}">Remove student</button>
      </div>
      ${editing ? `<form class="admin-form" data-form="edit-student" data-id="${escapeHtml(student.id)}">
        <label class="form-field"><span>Name</span><input class="input" name="name" value="${escapeHtml(state.editStudentName)}" required></label>
        <label class="form-field"><span>Class</span><input class="input" name="className" value="${escapeHtml(state.editStudentClass)}" required></label>
        ${state.adminError ? `<p class="error" role="alert">${escapeHtml(state.adminError)}</p>` : ""}
        <button class="button" type="submit">Save student</button>
      </form>` : ""}
      <div class="admin-fees">${student.fees.length ? student.fees.map((fee) => `<div class="admin-fee-row"><span><strong>${escapeHtml(fee.label)}</strong><br><span class="muted">${formatNaira(fee.amountKobo)} · ${escapeHtml(fee.status)}</span></span><span class="admin-actions"><button class="text-button" type="button" data-action="toggle-fee" data-id="${escapeHtml(student.id)}" data-fee="${escapeHtml(fee.id)}">Mark ${fee.status === "paid" ? "pending" : "paid"}</button><button class="text-button danger-text" type="button" data-action="remove-fee" data-id="${escapeHtml(student.id)}" data-fee="${escapeHtml(fee.id)}">Remove</button></span></div>`).join("") : '<p class="muted">No fees have been added.</p>'}</div>
      ${addingFee ? `<form class="admin-form" data-form="add-fee" data-id="${escapeHtml(student.id)}">
        <label class="form-field"><span>Fee name</span><input class="input" name="label" placeholder="e.g. Sports levy" value="${escapeHtml(state.newFeeLabel)}" required></label>
        <label class="form-field"><span>Amount (NGN)</span><input class="input" name="amount" inputmode="decimal" placeholder="25000.00" value="${escapeHtml(state.newFeeAmount)}" required></label>
        ${state.adminError ? `<p class="error" role="alert">${escapeHtml(state.adminError)}</p>` : ""}
        <button class="button" type="submit">Save fee</button>
      </form>` : ""}
    </article>`;
  }

  function renderAdmin() {
    const shown = filteredStudents();
    const paidCount = state.students.filter(isStudentPaid).length;
    const classSelect = classOptions.map((name) => `<option value="${name}" ${state.classFilter === name ? "selected" : ""}>${name}</option>`).join("");
    const content = `<section class="card notice"><strong>Demo admin · no secure sign-in</strong><br>Changes are saved only in this browser. Payments are simulated and records are not shared with other devices.</section>
      ${state.storageError ? `<section class="card"><p class="error">${escapeHtml(state.storageError)}</p><button class="button secondary" type="button" data-action="reset">Reset to starting demo data</button></section>` : ""}
      <form class="card" data-form="create-student">
        <h2>Add a student</h2>
        <label class="form-field"><span>Student ID</span><input class="input" name="id" placeholder="e.g. ELR-2026-005" value="${escapeHtml(state.newStudentId)}" required></label>
        <label class="form-field"><span>Student name</span><input class="input" name="name" placeholder="Full name" value="${escapeHtml(state.newStudentName)}" required></label>
        <label class="form-field"><span>Class</span><input class="input" name="className" placeholder="e.g. SS1" value="${escapeHtml(state.newStudentClass)}" required></label>
        ${state.adminError ? `<p class="error" role="alert">${escapeHtml(state.adminError)}</p>` : ""}
        <button class="button wide" type="submit">Add student</button>
      </form>
      <div class="metrics"><section class="card metric"><strong>${paidCount}</strong><span class="muted">Fully paid</span></section><section class="card metric"><strong>${state.students.length - paidCount}</strong><span class="muted">With balance</span></section></div>
      <div class="filters"><label><span class="field-label">Class</span><select class="select" data-filter="class">${classSelect}</select></label><label><span class="field-label">Payment status</span><select class="select" data-filter="status"><option value="all" ${state.statusFilter === "all" ? "selected" : ""}>All</option><option value="paid" ${state.statusFilter === "paid" ? "selected" : ""}>Paid</option><option value="pending" ${state.statusFilter === "pending" ? "selected" : ""}>Pending</option></select></label></div>
      <div class="section-heading"><h2>Students</h2><span class="muted">${shown.length} shown</span></div>
      ${shown.map(renderAdminStudent).join("") || '<section class="card"><p class="muted">No students match these filters.</p></section>'}`;
    return shell("Elora College · Admin", "Bursar dashboard", "A quick view of fee payment status by class.", content);
  }

  function render() {
    root.innerHTML = state.page === "admin" ? renderAdmin()
      : state.page === "checkout" ? renderCheckout()
        : state.page === "receipt" ? renderReceipt()
          : renderLookup();
  }

  function lookupStudent(id) {
    const normalizedId = id.trim().toUpperCase();
    const student = state.students.find((item) => item.id === normalizedId);
    if (!student) {
      state.activeStudentId = null;
      state.lookupError = "We couldn't find that Student ID. Check it and try again.";
      return;
    }
    state.activeStudentId = student.id;
    state.selectedFeeIds = pendingFees(student).map((fee) => fee.id);
    state.lookupError = "";
    state.checkoutError = "";
    state.receipt = null;
    state.page = "lookup";
  }

  root.addEventListener("submit", (event) => {
    const form = event.target;
    const values = new FormData(form);
    if (form.dataset.form === "lookup") {
      event.preventDefault();
      state.studentIdInput = String(values.get("studentId") || "");
      lookupStudent(state.studentIdInput);
    } else if (form.dataset.form === "create-student") {
      event.preventDefault();
      const id = String(values.get("id") || "").trim().toUpperCase();
      const name = String(values.get("name") || "").trim();
      const className = String(values.get("className") || "").trim().toUpperCase();
      if (state.students.some((student) => student.id.toUpperCase() === id)) {
        state.adminError = "That Student ID is already in use.";
      } else {
        updateStudents((list) => [{ id, name, className, fees: [] }, ...list]);
        state.adminError = "";
        state.newStudentId = "";
        state.newStudentName = "";
        state.newStudentClass = "";
      }
    } else if (form.dataset.form === "edit-student") {
      event.preventDefault();
      const name = String(values.get("name") || "").trim();
      const className = String(values.get("className") || "").trim().toUpperCase();
      if (!name || !className) {
        state.adminError = "Enter a student name and class.";
      } else {
        const id = form.dataset.id;
        updateStudents((list) => list.map((student) => student.id === id ? { ...student, name, className } : student));
        state.editingStudentId = null;
        state.adminError = "";
      }
    } else if (form.dataset.form === "add-fee") {
      event.preventDefault();
      const label = String(values.get("label") || "").trim();
      const amountKobo = parseNairaToKobo(values.get("amount"));
      if (!label || amountKobo === null || amountKobo <= 0) {
        state.adminError = "Enter a fee name and a valid amount greater than ₦0.";
      } else {
        const id = form.dataset.id;
        const fee = { id: `fee-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, label, amountKobo, status: "pending" };
        updateStudents((list) => list.map((student) => student.id === id ? { ...student, fees: [...student.fees, fee] } : student));
        state.addingFeeFor = null;
        state.newFeeLabel = "";
        state.newFeeAmount = "";
        state.adminError = "";
      }
    } else {
      return;
    }
    render();
  });

  root.addEventListener("input", (event) => {
    const field = event.target.name;
    if (field === "studentId") {
      state.studentIdInput = event.target.value;
      state.lookupError = "";
    } else if (field === "id") state.newStudentId = event.target.value;
    else if (field === "name" && event.target.form?.dataset.form === "create-student") state.newStudentName = event.target.value;
    else if (field === "className" && event.target.form?.dataset.form === "create-student") state.newStudentClass = event.target.value;
    else if (field === "name") state.editStudentName = event.target.value;
    else if (field === "className") state.editStudentClass = event.target.value;
    else if (field === "label") state.newFeeLabel = event.target.value;
    else if (field === "amount") state.newFeeAmount = event.target.value;
  });

  root.addEventListener("change", (event) => {
    if (event.target.dataset.setting === "shouldFail") state.shouldFail = event.target.checked;
    if (event.target.dataset.filter === "class") state.classFilter = event.target.value;
    if (event.target.dataset.filter === "status") state.statusFilter = event.target.value;
    if (event.target.dataset.fee) {
      const feeId = event.target.dataset.fee;
      state.selectedFeeIds = event.target.checked
        ? [...new Set([...state.selectedFeeIds, feeId])]
        : state.selectedFeeIds.filter((id) => id !== feeId);
    }
    render();
  });

  root.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const { action, id, fee } = button.dataset;
    if (action === "admin-tab") {
      state.page = "admin";
      state.adminError = "";
    } else if (action === "lookup-tab") {
      state.page = "lookup";
    } else if (action === "continue") {
      const student = activeStudent();
      state.selectedFeeIds = pendingFees(student).map((item) => item.id);
      state.paymentStatus = null;
      state.page = "checkout";
    } else if (action === "toggle-all") {
      const pending = pendingFees(activeStudent()).map((item) => item.id);
      const allSelected = pending.length > 0 && pending.every((item) => state.selectedFeeIds.includes(item));
      state.selectedFeeIds = allSelected ? [] : pending;
    } else if (action === "pay") {
      await payFees();
      return;
    } else if (action === "retry") {
      state.paymentStatus = null;
      state.page = "checkout";
    } else if (action === "new-student") {
      state.receipt = null;
      state.activeStudentId = null;
      state.studentIdInput = "";
      state.page = "lookup";
    } else if (action === "print") {
      window.print();
    } else if (action === "reset") {
      state.students = cloneStudents(startingStudents);
      state.storageWritable = true;
      state.storageError = "";
      persistStudents();
    } else if (action === "edit-student") {
      const student = state.students.find((item) => item.id === id);
      state.editingStudentId = state.editingStudentId === id ? null : id;
      state.editStudentName = student?.name || "";
      state.editStudentClass = student?.className || "";
      state.adminError = "";
    } else if (action === "add-fee") {
      state.addingFeeFor = state.addingFeeFor === id ? null : id;
      state.newFeeLabel = "";
      state.newFeeAmount = "";
      state.adminError = "";
    } else if (action === "remove-student") {
      updateStudents((list) => list.filter((student) => student.id !== id));
      if (state.activeStudentId === id) {
        state.activeStudentId = null;
        state.selectedFeeIds = [];
      }
    } else if (action === "toggle-fee") {
      updateStudents((list) => list.map((student) => student.id === id ? {
        ...student,
        fees: student.fees.map((item) => item.id === fee ? { ...item, status: item.status === "paid" ? "pending" : "paid" } : item),
      } : student));
    } else if (action === "remove-fee") {
      updateStudents((list) => list.map((student) => student.id === id ? { ...student, fees: student.fees.filter((item) => item.id !== fee) } : student));
    }
    render();
  });

  async function payFees() {
    const student = activeStudent();
    const fees = selectedFees(student);
    if (!student || !fees.length || state.paying) return;
    state.paying = true;
    state.checkoutError = "";
    render();
    try {
      const description = `School fees · ${student.id}`;
      const transaction = await checkoutMock({
        amountKobo: totalKobo(student),
        description,
        studentId: student.id,
        referencePrefix: "ELR",
        shouldFail: state.shouldFail,
        onStatus(status) {
          state.paymentStatus = status;
          render();
        },
      });
      state.receipt = {
        reference: transaction.reference,
        transactionId: transaction.id,
        amountKobo: transaction.amountKobo,
        description,
        status: transaction.status,
        escrowStatus: transaction.escrowStatus,
        paidAt: transaction.createdAt,
        payerName: "Parent / Guardian",
        studentId: student.id,
        studentName: student.name,
        className: student.className,
        feeItems: [
          ...fees.map((fee) => ({ ...fee })),
          { id: "convenience-fee", label: "Convenience fee", amountKobo: convenienceFeeKobo, status: "paid" },
        ],
      };
      if (transaction.status === "confirmed") {
        const paidIds = new Set(state.selectedFeeIds);
        updateStudents((list) => list.map((item) => item.id === student.id ? {
          ...item,
          fees: item.fees.map((fee) => paidIds.has(fee.id) ? { ...fee, status: "paid" } : fee),
        } : item));
      }
      state.page = "receipt";
    } catch (error) {
      state.checkoutError = error instanceof Error ? error.message : "Checkout could not be completed.";
    } finally {
      state.paying = false;
      render();
    }
  }

  loadSavedStudents();
  render();
})();
