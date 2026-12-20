import assert from "node:assert/strict";
import test from "node:test";
import { formatNaira, parseNairaToKobo } from "./money.ts";

test("formats integer kobo with exact naira and kobo digits", () => {
  assert.equal(formatNaira(500000), "₦5,000.00");
  assert.equal(formatNaira(72105), "₦721.05");
});

test("parses decimal naira input without floating-point arithmetic", () => {
  assert.equal(parseNairaToKobo("1250"), 125000);
  assert.equal(parseNairaToKobo("1250.4"), 125040);
  assert.equal(parseNairaToKobo("1250.45"), 125045);
  assert.equal(parseNairaToKobo("1.234"), null);
});

test("rejects unsafe or invalid amounts", () => {
  assert.equal(parseNairaToKobo("90071992547409.92"), null);
  assert.throws(() => formatNaira(-1), RangeError);
  assert.throws(() => formatNaira(1.5), RangeError);
});
