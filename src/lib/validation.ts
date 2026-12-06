import { z } from "zod";
export const states = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;
export const addressSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(254),
  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  line1: z
    .string()
    .trim()
    .min(8, "Enter your building and street address")
    .max(250),
  line2: z.string().trim().max(150).optional(),
  city: z.string().trim().min(2).max(100),
  state: z.enum(states),
  pincode: z.string().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN code"),
});
export const cartSchema = z
  .array(
    z.object({
      productId: z.string().min(1).max(100),
      quantity: z.number().int().min(1).max(20),
    }),
  )
  .min(1)
  .max(50)
  .refine(
    (items) => new Set(items.map((i) => i.productId)).size === items.length,
    "Duplicate cart items",
  );
export const checkoutSchema = z.object({
  items: cartSchema,
  address: addressSchema,
  idempotencyKey: z.uuid(),
});
export const emailSchema = z.object({ email: z.email().max(254) });
export const checkoutQuoteSchema = z
  .object({
    orderId: z.uuid(),
    amount: z.number().int().positive(),
    subtotal: z.number().int().nonnegative(),
    shipping: z.number().int().nonnegative(),
    items: z
      .array(
        z.object({
          product_id: z.string(),
          name: z.string(),
          image: z.string(),
          price: z.number().int().positive(),
          quantity: z.number().int().min(1).max(20),
        }),
      )
      .min(1)
      .max(50),
  })
  .refine(
    (q) =>
      q.amount === q.subtotal + q.shipping &&
      q.items.reduce((sum, item) => sum + item.price * item.quantity, 0) ===
        q.subtotal,
    "Order summary totals do not match",
  );
export type CheckoutQuote = z.infer<typeof checkoutQuoteSchema>;
export const productSchema = z
  .object({
    id: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .max(100),
    slug: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .max(150),
    name: z.string().trim().min(2).max(150),
    category_id: z.string().min(1),
    description: z.string().min(10).max(5000),
    price: z.number().int().min(100).max(100000000),
    compare_at_price: z.number().int().positive().nullable().optional(),
    stock: z.number().int().min(0).max(100000),
    image: z.string().startsWith("/media/").or(z.url().startsWith("https://")),
    images: z.array(z.string()).max(10),
    highlights: z.array(z.string()).max(20),
    included: z.array(z.string()).max(30),
    instructions: z.array(z.string()).max(30),
    timeline: z.string().max(200),
    difficulty: z.string().max(100),
    featured: z.boolean(),
    visible: z.boolean(),
    activation_type: z.string().nullable(),
  })
  .refine((p) => !p.compare_at_price || p.compare_at_price > p.price, {
    message: "The original price must be greater than the current price.",
    path: ["compare_at_price"],
  });
