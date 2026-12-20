import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const source = await readFile(new URL("../assets/core.js", import.meta.url), "utf8");
const context = {
  window: {},
  Intl,
  BigInt,
  Number,
  Math,
  Date,
  Promise,
  setTimeout,
};
vm.runInNewContext(source, context);
const core = context.window.PaierCore;

test("formats and parses naira without floating-point rounding", () => {
  assert.equal(core.formatNaira(500000), "₦5,000.00");
  assert.equal(core.formatNaira(72105), "₦721.05");
  assert.equal(core.parseNairaToKobo("1250"), 125000);
  assert.equal(core.parseNairaToKobo("1250.4"), 125040);
  assert.equal(core.parseNairaToKobo("1.234"), null);
});

test("rejects unsafe values and escapes user-provided HTML", () => {
  assert.throws(() => core.formatNaira(-1), (error) => error.name === "RangeError");
  assert.equal(core.parseNairaToKobo("90071992547409.92"), null);
  assert.equal(core.escapeHtml(`<a x="y">'&</a>`), "&lt;a x=&quot;y&quot;&gt;&#39;&amp;&lt;/a&gt;");
});

test("mock checkout reports progress and fails without escrow", async () => {
  const statuses = [];
  const transaction = await core.checkoutMock({
    amountKobo: 250000,
    description: "Design deposit",
    escrow: true,
    shouldFail: true,
    onStatus: (status) => statuses.push(status),
  });
  assert.deepEqual(statuses, ["pending", "verifying", "failed"]);
  assert.equal(transaction.status, "failed");
  assert.equal(transaction.escrowStatus, "none");
  assert.match(transaction.reference, /^PAI-\d{4}-[A-Z0-9]{6}$/);
});
