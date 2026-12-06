import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  addressSchema,
  cartSchema,
  checkoutQuoteSchema,
} from "../src/lib/validation";
test("checkout quotes require exact line, shipping and order totals", () => {
  const quote = {
    orderId: "11111111-1111-4111-8111-111111111111",
    amount: 87800,
    subtotal: 79900,
    shipping: 7900,
    items: [
      {
        product_id: "kit",
        name: "Kit",
        image: "/media/kit.webp",
        price: 79900,
        quantity: 1,
      },
    ],
  };
  assert.equal(checkoutQuoteSchema.safeParse(quote).success, true);
  assert.equal(
    checkoutQuoteSchema.safeParse({ ...quote, amount: 1 }).success,
    false,
  );
  assert.equal(
    checkoutQuoteSchema.safeParse({
      ...quote,
      items: [{ ...quote.items[0], quantity: 2 }],
    }).success,
    false,
  );
});
import { money, shippingFor } from "../src/lib/catalog";
import { validSignature } from "../src/lib/signature";
import { canTakePayments } from "../src/lib/configuration";
test("demo mode permits test keys and blocks live payment keys", () => {
  const config = {
    RAZORPAY_KEY_ID: "rzp_test_example",
    RAZORPAY_KEY_SECRET: "test",
    SUPABASE_SERVICE_ROLE_KEY: "server",
    HERBIE_CATALOG_MODE: "demo",
  };
  assert.equal(canTakePayments(config), true);
  assert.equal(
    canTakePayments({ ...config, RAZORPAY_KEY_ID: "rzp_live_example" }),
    false,
  );
  assert.equal(
    canTakePayments({
      ...config,
      RAZORPAY_KEY_ID: "rzp_live_example",
      HERBIE_CATALOG_MODE: "live",
    }),
    true,
  );
  assert.equal(canTakePayments({ ...config, RAZORPAY_KEY_SECRET: "" }), false);
});
test("Indian address validation rejects malformed phone and PIN values", () => {
  const address = {
    name: "Asha Rao",
    email: "asha@example.com",
    phone: "9876543210",
    line1: "12 Green Street",
    city: "Hyderabad",
    state: "Telangana",
    pincode: "500001",
  };
  assert.ok(addressSchema.safeParse(address).success);
  for (const mutation of [
    { phone: "1234567890" },
    { pincode: "000001" },
    { state: "Unknown" },
    { line1: "x" },
    { email: "invalid" },
  ])
    assert.equal(
      addressSchema.safeParse({ ...address, ...mutation }).success,
      false,
    );
});
test("cart rejects duplicate IDs, fractional, negative and excessive quantities", () => {
  assert.ok(cartSchema.safeParse([{ productId: "kit", quantity: 2 }]).success);
  for (const quantity of [0, -1, 1.5, 21, Infinity])
    assert.equal(
      cartSchema.safeParse([{ productId: "kit", quantity }]).success,
      false,
    );
  assert.equal(
    cartSchema.safeParse([
      { productId: "kit", quantity: 1 },
      { productId: "kit", quantity: 1 },
    ]).success,
    false,
  );
});
test("shipping threshold and paise formatting preserve exact amounts", () => {
  assert.equal(shippingFor(149899), 7900);
  assert.equal(shippingFor(149900), 0);
  assert.equal(money(79900), "₹799");
  assert.equal(money(14999), "₹149.99");
  assert.equal(money(123456789), "₹12,34,567.89");
  assert.equal(money(123450), "₹1,234.5");
  assert.equal(money(-109), "-₹1.09");
  assert.equal(money(0), "₹0");
});
test("Razorpay HMAC accepts only the exact body, secret and constant-size signature", () => {
  const data = "order_demo|pay_demo",
    secret = "test-secret",
    signature = createHmac("sha256", secret).update(data).digest("hex");
  assert.ok(validSignature(data, signature, secret));
  assert.equal(validSignature(data + "tamper", signature, secret), false);
  assert.equal(validSignature(data, signature, "wrong-secret"), false);
  assert.equal(validSignature(data, "bad", secret), false);
  assert.equal(validSignature(data, "z".repeat(64), secret), false);
});
