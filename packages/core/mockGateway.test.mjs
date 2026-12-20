import assert from "node:assert/strict";
import test from "node:test";
import { checkoutMock } from "./mockGateway.ts";

test("mock checkout exposes pending, verifying, and confirmed states", async () => {
  const statuses = [];
  const transaction = await checkoutMock({
    amountKobo: 250_000,
    description: "Design deposit",
    escrow: true,
    onStatus: (status) => statuses.push(status),
  });

  assert.deepEqual(statuses, ["pending", "verifying", "confirmed"]);
  assert.equal(transaction.status, "confirmed");
  assert.equal(transaction.escrowStatus, "held");
  assert.match(transaction.reference, /^PAI-\d{4}-[A-Z0-9]{6}$/);
});

test("mock checkout can be toggled to fail without holding escrow", async () => {
  const statuses = [];
  const transaction = await checkoutMock({
    amountKobo: 250_000,
    description: "Design deposit",
    escrow: true,
    shouldFail: true,
    onStatus: (status) => statuses.push(status),
  });

  assert.deepEqual(statuses, ["pending", "verifying", "failed"]);
  assert.equal(transaction.status, "failed");
  assert.equal(transaction.escrowStatus, "none");
});
