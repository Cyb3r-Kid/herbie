import { test } from "node:test";
import assert from "node:assert/strict";
import { refundSchema, validateRefund } from "../src/lib/refund-validation";
test("provider refund data must match the captured payment, order and INR amount", () => {
  const refund = refundSchema.parse({
    id: "rfnd_example",
    payment_id: "pay_example",
    amount: 79900,
    currency: "INR",
    status: "processed",
  });
  const payment = {
    id: "pay_example",
    order_id: "order_example",
    amount: 79900,
    currency: "INR",
    captured: true,
    status: "refunded",
  };
  const order = {
    razorpay_payment_id: "pay_example",
    razorpay_order_id: "order_example",
    total: 79900,
  };
  assert.doesNotThrow(() => validateRefund(refund, payment, order));
  for (const changed of [
    { ...payment, id: "pay_wrong" },
    { ...payment, amount: 1 },
    { ...payment, currency: "USD" },
    { ...payment, captured: false },
    { ...payment, order_id: "order_wrong" },
  ])
    assert.throws(
      () => validateRefund(refund, changed, order),
      /does not match/,
    );
  assert.throws(
    () => validateRefund({ ...refund, amount: 79901 }, payment, order),
    /does not match/,
  );
  assert.equal(
    refundSchema.safeParse({ ...refund, status: "made-up-success" }).success,
    false,
  );
});
