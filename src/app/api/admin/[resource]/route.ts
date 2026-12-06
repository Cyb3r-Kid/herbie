import { z } from "zod";
import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { adminUser, service } from "@/lib/supabase/server";
import { json, failure, body, sameOrigin, HttpError } from "@/lib/http";
import { productSchema } from "@/lib/validation";
import {
  reconcileOrderRefunds,
  reconcileOrderPayment,
} from "@/lib/reconciliation";
import { paymentsConfigured } from "@/lib/payments";
export const runtime = "nodejs";
const categorySchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(100),
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(100),
  name: z.string().min(2).max(100),
  description: z.string().max(500),
  image: z.string().min(1).max(2000),
  visible: z.boolean(),
  position: z.number().int().min(0).max(1000),
});
const articleSchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(100),
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(100),
  title: z.string().min(3).max(200),
  excerpt: z.string().max(500),
  image: z.string().min(1).max(2000),
  body: z.string().min(20).max(30000),
  published: z.boolean(),
});
function supportedImage(url: string) {
  if (
    /^\/media\/[a-zA-Z0-9/_-]+\.(webp|png|jpg|jpeg)$/.test(url) &&
    !url.includes("..")
  )
    return true;
  try {
    const storage = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
    const candidate = new URL(url);
    return (
      candidate.origin === storage.origin &&
      candidate.protocol === "https:" &&
      candidate.pathname.startsWith("/storage/v1/object/public/product-images/")
    );
  } catch {
    return false;
  }
}
export async function POST(
  request: Request,
  { params }: { params: Promise<{ resource: string }> },
) {
  try {
    sameOrigin(request);
    const user = await adminUser();
    if (!user) throw new HttpError(403, "Administrator access required.");
    const db = service(),
      { resource } = await params;
    if (resource === "upload") {
      const form = await request.formData();
      const file = form.get("file");
      if (
        !(file instanceof File) ||
        file.size > 5242880 ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      )
        throw new HttpError(
          400,
          "Choose a JPEG, PNG or WebP image smaller than 5 MB.",
        );
      let buffer;
      try {
        buffer = await sharp(Buffer.from(await file.arrayBuffer()), {
          limitInputPixels: 40000000,
        })
          .rotate()
          .resize(1800, 1800, { fit: "inside", withoutEnlargement: true })
          .webp({ quality: 88 })
          .toBuffer();
      } catch {
        throw new HttpError(
          400,
          "This image could not be read. Please choose another.",
        );
      }
      const path = `products/${crypto.randomUUID()}.webp`;
      const { error } = await db.storage
        .from("product-images")
        .upload(path, buffer, { contentType: "image/webp", upsert: false });
      if (error) throw error;
      return json({
        url: db.storage.from("product-images").getPublicUrl(path).data
          .publicUrl,
      });
    }
    const data = await body(request);
    if (resource === "refund-reconcile" || resource === "payment-reconcile") {
      if (!paymentsConfigured())
        throw new HttpError(
          503,
          "Payment reconciliation awaits Razorpay configuration.",
        );
      const input = z
        .object({
          id: z.uuid(),
          providerOrderId: z
            .string()
            .regex(/^order_[A-Za-z0-9]+$/)
            .optional(),
        })
        .parse(data);
      const result =
        resource === "refund-reconcile"
          ? await reconcileOrderRefunds(input.id)
          : await reconcileOrderPayment(input.id, input.providerOrderId);
      revalidatePath("/account", "layout");
      const message =
        resource === "refund-reconcile"
          ? "complete" in result && result.complete
            ? "Full refund verified with Razorpay."
            : "Refund history checked. A full processed refund has not been confirmed."
          : "confirmed" in result && result.confirmed
            ? "Captured payment verified with Razorpay."
            : "Provider order linked. No captured payment is confirmed yet.";
      return json({ message, ...result });
    }
    if (resource === "products") {
      if (data.action === "archive") {
        const { id } = z.object({ id: z.string().min(1).max(100) }).parse(data);
        const { error } = await db
          .from("products")
          .update({ visible: false })
          .eq("id", id);
        if (error) throw error;
      } else {
        const input = productSchema.parse(data);
        if (
          !supportedImage(input.image) ||
          input.images.some((src) => src && !supportedImage(src))
        )
          throw new HttpError(
            400,
            "Use a /media image path or upload an image to this store’s Supabase Storage.",
          );
        input.images = input.images.filter(Boolean);
        input.highlights = input.highlights.filter(Boolean);
        input.included = input.included.filter(Boolean);
        input.instructions = input.instructions.filter(Boolean);
        const { error } = await db.rpc("admin_product_save", {
          p_data: { ...input, expected_updated_at: data.updated_at || null },
          p_actor: user.id,
        });
        if (error) throw new HttpError(409, error.message);
      }
      revalidatePath("/", "layout");
      return json({ message: "Product saved." });
    }
    if (resource === "categories") {
      const input = categorySchema.parse(data);
      if (!supportedImage(input.image))
        throw new HttpError(
          400,
          "Use a /media image path or an uploaded store image.",
        );
      const { error } = await db.from("categories").upsert(input);
      if (error)
        throw new HttpError(
          409,
          "Category could not be saved. Check the unique ID and slug.",
        );
      revalidatePath("/", "layout");
      return json({ message: "Category saved." });
    }
    if (resource === "articles") {
      const input = articleSchema.parse(data);
      if (!supportedImage(input.image))
        throw new HttpError(
          400,
          "Use a /media image path or an uploaded store image.",
        );
      const { error } = await db.from("articles").upsert(input);
      if (error)
        throw new HttpError(
          409,
          "Article could not be saved. Check the unique ID and slug.",
        );
      revalidatePath("/learn");
      return json({ message: "Journal entry saved." });
    }
    if (resource === "orders") {
      const input = z
        .object({
          id: z.uuid(),
          status: z.enum([
            "reserved",
            "confirmed",
            "processing",
            "shipped",
            "out_for_delivery",
            "delivered",
            "cancelled",
          ]),
          tracking_number: z.string().max(100),
          tracking_url: z.union([
            z.literal(""),
            z.url().startsWith("https://"),
          ]),
        })
        .parse(data);
      const { error } = await db.rpc("admin_order_update", {
        p_order_id: input.id,
        p_actor: user.id,
        p_status: input.status,
        p_tracking_number: input.tracking_number,
        p_tracking_url: input.tracking_url,
      });
      if (error) throw new HttpError(409, error.message);
      revalidatePath("/account", "layout");
      return json({
        message:
          input.status === "cancelled"
            ? "Order cancelled. Paid cancellations require an actual provider refund; check payment status."
            : "Order updated.",
      });
    }
    if (resource === "customers") {
      const input = z
        .object({
          id: z.uuid(),
          full_name: z.string().trim().min(2).max(100),
          phone: z.string().regex(/^$|^[6-9]\d{9}$/),
        })
        .parse(data);
      const { error } = await db
        .from("profiles")
        .update({ full_name: input.full_name, phone: input.phone })
        .eq("id", input.id);
      if (error) throw error;
      return json({ message: "Customer details saved." });
    }
    if (resource === "content") {
      const input = z
        .object({
          key: z.enum([
            "announcement",
            "hero_eyebrow",
            "hero_title",
            "hero_description",
            "faq",
          ]),
          value: z.string().min(1).max(20000),
        })
        .parse(data);
      if (input.key === "faq") {
        try {
          z.array(
            z.object({
              question: z.string().min(1),
              answer: z.string().min(1),
            }),
          )
            .max(30)
            .parse(JSON.parse(input.value));
        } catch {
          throw new HttpError(
            400,
            "FAQ must be a JSON array of question / answer objects.",
          );
        }
      }
      const { error } = await db.from("site_content").upsert(input);
      if (error) throw error;
      revalidatePath("/", "layout");
      return json({ message: "Store content saved." });
    }
    throw new HttpError(404, "Not found.");
  } catch (e) {
    return failure(e);
  }
}
