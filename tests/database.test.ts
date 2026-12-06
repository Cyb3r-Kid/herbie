import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { refundSchema, validateRefund } from "../src/lib/refund-validation";

async function createSeededDb() {
  const db = new PGlite();
  await db.exec(
    `create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create schema storage; create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}'); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]); create table storage.objects(id uuid default gen_random_uuid(),bucket_id text); alter table storage.objects enable row level security;`,
  );
  for (const file of [
    "001_store.sql",
    "002_admin_orders.sql",
    "003_catalog_and_metrics.sql",
    "004_gallery.sql",
    "005_refund_reconciliation.sql",
  ])
    await db.exec(
      readFileSync(`supabase/migrations/${file}`, "utf8").replace(
        "create extension if not exists pgcrypto;",
        "",
      ),
    );
  return db;
}

test("PostgreSQL migrations enforce RLS, transactional stock, idempotency and payment integrity", async (t) => {
  const db = await createSeededDb();
  try {
    await t.test(
      "API grants deny direct public order access and role assignment",
      async () => {
        const row = (
          await db.query<{
            orders: boolean;
            roles: boolean;
            checkout: boolean;
          }>(
            `select has_table_privilege('anon','orders','select') orders,has_table_privilege('authenticated','admin_roles','insert') roles,has_function_privilege('authenticated','create_checkout(uuid,uuid,jsonb,jsonb)','execute') checkout`,
          )
        ).rows[0];
        assert.deepEqual(row, { orders: false, roles: false, checkout: false });
      },
    );
    // Give test roles broad table grants to verify RLS independently of the tighter production grants.
    await db.exec(
      `grant usage on schema public,auth,storage to anon,authenticated,service_role; grant all on all tables in schema public to anon,authenticated,service_role; grant execute on function auth.uid() to anon,authenticated,service_role;`,
    );
    await db.exec(readFileSync("supabase/seed.sql", "utf8"));
    const a = "11111111-1111-4111-8111-111111111111",
      b = "22222222-2222-4222-8222-222222222222",
      admin = "33333333-3333-4333-8333-333333333333",
      key = "44444444-4444-4444-8444-444444444444";
    await db.query(`insert into auth.users(id) values($1),($2),($3)`, [
      a,
      b,
      admin,
    ]);
    await db.query("insert into admin_roles(user_id) values($1)", [admin]);
    const role = async (id: string) => {
      await db.exec(`reset role; set role authenticated;`);
      await db.query(`select set_config('request.jwt.claim.sub',$1,false)`, [
        id,
      ]);
    };
    await t.test(
      "customer cannot read another profile or grant admin permissions",
      async () => {
        await role(a);
        assert.equal((await db.query("select * from profiles")).rows.length, 1);
        await assert.rejects(
          db.query("insert into admin_roles(user_id) values($1)", [a]),
          /row-level security/,
        );
        await assert.rejects(
          db.query(`select create_checkout($1,$2,'[]'::jsonb,'{}'::jsonb)`, [
            a,
            key,
          ]),
          /permission denied/,
        );
        assert.equal(
          (
            await db.query(
              `update products set stock=1000 where id='microgreens-starter' returning id`,
            )
          ).rows.length,
          0,
        );
        assert.equal(
          (
            await db.query(
              `select stock from products where id='microgreens-starter'`,
            )
          ).rows[0] &&
            Number(
              (
                await db.query<{ stock: number }>(
                  `select stock from products where id='microgreens-starter'`,
                )
              ).rows[0].stock,
            ),
          24,
        );
      },
    );
    await db.exec("reset role");
    let orderId = "";
    const items = JSON.stringify([
      { productId: "microgreens-starter", quantity: 2 },
    ]);
    await t.test(
      "checkout calculates actual prices and reserves stock exactly once",
      async () => {
        const first = await db.query<{
          o: { id: string; total: number; shipping: number };
        }>("select create_checkout($1,$2,$3,$4) as o", [
          a,
          key,
          items,
          JSON.stringify({ name: "Asha" }),
        ]);
        orderId = first.rows[0].o.id;
        assert.equal(first.rows[0].o.total, 159800);
        assert.equal(first.rows[0].o.shipping, 0);
        await db.query("select create_checkout($1,$2,$3,$4)", [
          a,
          key,
          items,
          "{}",
        ]);
        const { rows } = await db.query<{ stock: number }>(
          `select stock from products where id='microgreens-starter'`,
        );
        assert.equal(rows[0].stock, 22);
        assert.equal((await db.query("select * from orders")).rows.length, 1);
      },
    );
    await t.test(
      "insufficient stock and duplicate IDs roll back without new orders",
      async () => {
        await assert.rejects(
          db.query("select create_checkout($1,gen_random_uuid(),$2,$3)", [
            a,
            JSON.stringify([{ productId: "beginner-bundle", quantity: 20 }]),
            "{}",
          ]),
          /Insufficient stock/,
        );
        await assert.rejects(
          db.query("select create_checkout($1,gen_random_uuid(),$2,$3)", [
            a,
            JSON.stringify([
              { productId: "basil-seeds", quantity: 1 },
              { productId: "basil-seeds", quantity: 1 },
            ]),
            "{}",
          ]),
          /Duplicate items/,
        );
        assert.equal((await db.query("select * from orders")).rows.length, 1);
      },
    );
    await t.test(
      "customers cannot see each other’s orders or protected payments",
      async () => {
        await role(b);
        assert.equal((await db.query("select * from orders")).rows.length, 0);
        assert.equal(
          (await db.query("select * from order_items")).rows.length,
          0,
        );
        assert.equal((await db.query("select * from payments")).rows.length, 0);
        await role(a);
        assert.equal((await db.query("select * from orders")).rows.length, 1);
        assert.equal(
          (await db.query("select * from order_items")).rows.length,
          1,
        );
        await db.exec("reset role");
      },
    );
    await t.test(
      "amount mismatch is rejected; capture replay never duplicates payment",
      async () => {
        await db.query(
          `update orders set razorpay_order_id='order_test',payment_setup_status='ready' where id=$1`,
          [orderId],
        );
        await assert.rejects(
          db.query(
            `select confirm_payment($1,'order_test','pay_test',1,'INR')`,
            [orderId],
          ),
          /Payment does not match/,
        );
        await assert.rejects(
          db.query(
            `select confirm_payment($1,'order_wrong','pay_test',159800,'INR')`,
            [orderId],
          ),
          /Payment does not match/,
        );
        await db.query(
          `select confirm_payment($1,'order_test','pay_test',159800,'INR')`,
          [orderId],
        );
        await db.query(
          `select confirm_payment($1,'order_test','pay_test',159800,'INR')`,
          [orderId],
        );
        assert.equal((await db.query("select * from payments")).rows.length, 1);
        await assert.rejects(
          db.query(
            `select confirm_payment($1,'order_test','pay_other',159800,'INR')`,
            [orderId],
          ),
          /already assigned/,
        );
      },
    );
    await t.test(
      "admin transitions are enforced and paid cancellation restores stock once",
      async () => {
        await assert.rejects(
          db.query(`select admin_order_update($1,$2,'delivered','','')`, [
            orderId,
            admin,
          ]),
          /Invalid order/,
        );
        await assert.rejects(
          db.query(`select admin_order_update($1,$2,'processing','','')`, [
            orderId,
            a,
          ]),
          /Forbidden/,
        );
        await db.query(`select admin_order_update($1,$2,'processing','','')`, [
          orderId,
          admin,
        ]);
        await db.query(`select admin_order_update($1,$2,'cancelled','','')`, [
          orderId,
          admin,
        ]);
        await db.query(`select admin_order_update($1,$2,'cancelled','','')`, [
          orderId,
          admin,
        ]);
        assert.equal(
          (
            await db.query<{ stock: number }>(
              `select stock from products where id='microgreens-starter'`,
            )
          ).rows[0].stock,
          24,
        );
        assert.equal(
          (
            await db.query<{ payment_status: string }>(
              "select payment_status from orders where id=$1",
              [orderId],
            )
          ).rows[0].payment_status,
          "refund_required",
        );
        await db.query(
          `select confirm_payment($1,'order_test','pay_test',159800,'INR')`,
          [orderId],
        );
        assert.equal((await db.query("select * from payments")).rows.length, 1);
      },
    );
    await t.test("addresses and wishlist records remain private", async () => {
      await role(a);
      await db.query(
        `insert into addresses(user_id,name,email,phone,line1,city,state,pincode) values($1,'Asha','asha@example.com','9876543210','12 Green Street','Hyderabad','Telangana','500001')`,
        [a],
      );
      await assert.rejects(
        db.query(
          `insert into addresses(user_id,name,email,phone,line1,city,state,pincode) values($1,'Other','other@example.com','9876543210','12 Green Street','Hyderabad','Telangana','500001')`,
          [b],
        ),
        /row-level security/,
      );
      await db.query(
        `insert into wishlist_items(wishlist_id,product_id) select id,'basil-seeds' from wishlists where user_id=$1`,
        [a],
      );
      assert.equal(
        (await db.query("select * from wishlist_items")).rows.length,
        1,
      );
      await role(b);
      assert.equal((await db.query("select * from addresses")).rows.length, 0);
      assert.equal(
        (await db.query("select * from wishlist_items")).rows.length,
        0,
      );
      await db.exec("reset role");
    });
    await t.test(
      "admin product updates preserve stock concurrency and normalize galleries",
      async () => {
        const p = (
          await db.query<Record<string, unknown>>(
            `select * from products where id='basil-seeds'`,
          )
        ).rows[0];
        const input = {
          ...p,
          stock: 45,
          price: 9900,
          compare_at_price: 12900,
          images: ["/media/basil.webp", "/media/seed.webp"],
          expected_updated_at: p.updated_at,
        };
        await db.query("select admin_product_save($1,$2)", [
          JSON.stringify(input),
          admin,
        ]);
        assert.equal(
          (
            await db.query<{ stock: number }>(
              `select stock from products where id='basil-seeds'`,
            )
          ).rows[0].stock,
          45,
        );
        assert.equal(
          (
            await db.query(
              `select * from product_images where product_id='basil-seeds'`,
            )
          ).rows.length,
          2,
        );
        await assert.rejects(
          db.query("select admin_product_save($1,$2)", [
            JSON.stringify(input),
            admin,
          ]),
          /product changed/,
        );
        await assert.rejects(
          db.query("select admin_product_save($1,$2)", [
            JSON.stringify(input),
            a,
          ]),
          /Forbidden/,
        );
        await role(admin);
        const stats = (
          await db.query<{ stats: { orders: number; customers: number } }>(
            "select dashboard_stats() stats",
          )
        ).rows[0].stats;
        assert.equal(stats.orders, 1);
        assert.equal(stats.customers, 3);
        await role(a);
        await assert.rejects(db.query("select dashboard_stats()"), /Forbidden/);
        await db.exec("reset role");
      },
    );
    await t.test(
      "refund reconciliation is private, exact and replay safe",
      async () => {
        await role(a);
        await assert.rejects(
          db.query(
            `select record_refund($1,'rfnd_a','pay_test',100,'INR','processed')`,
            [orderId],
          ),
          /permission denied/,
        );
        assert.equal((await db.query("select * from refunds")).rows.length, 0);
        await db.exec("reset role");
        await assert.rejects(
          db.query(
            `select record_refund($1,'rfnd_a','pay_wrong',100,'INR','processed')`,
            [orderId],
          ),
          /does not match/,
        );
        await assert.rejects(
          db.query(
            `select record_refund($1,'rfnd_a','pay_test',999999,'INR','processed')`,
            [orderId],
          ),
          /does not match/,
        );
        await db.query(
          `select record_refund($1,'rfnd_a','pay_test',79800,'INR','pending')`,
          [orderId],
        );
        assert.equal(
          (
            await db.query<{ payment_status: string }>(
              "select payment_status from orders where id=$1",
              [orderId],
            )
          ).rows[0].payment_status,
          "refund_required",
        );
        await db.query(
          `select record_refund($1,'rfnd_a','pay_test',79800,'INR','processed')`,
          [orderId],
        );
        await db.query(
          `select record_refund($1,'rfnd_a','pay_test',79800,'INR','processed')`,
          [orderId],
        );
        await db.query(
          `select record_refund($1,'rfnd_b','pay_test',80000,'INR','processed')`,
          [orderId],
        );
        assert.equal((await db.query("select * from refunds")).rows.length, 2);
        assert.equal(
          (
            await db.query<{ payment_status: string }>(
              "select payment_status from orders where id=$1",
              [orderId],
            )
          ).rows[0].payment_status,
          "refunded",
        );
        await assert.rejects(
          db.query(
            `select record_refund($1,'rfnd_extra','pay_test',1,'INR','processed')`,
            [orderId],
          ),
          /exceeds captured/,
        );
        await db.query(
          `select record_refund($1,'rfnd_a','pay_test',79800,'INR','pending')`,
          [orderId],
        );
        assert.equal(
          (
            await db.query<{ status: string }>(
              `select status from refunds where provider_refund_id='rfnd_a'`,
            )
          ).rows[0].status,
          "processed",
        );
        await role(admin);
        assert.equal((await db.query("select * from refunds")).rows.length, 2);
        await db.exec("reset role");
      },
    );
    await t.test(
      "Storage policies allow public product reads and admin-only uploads",
      async () => {
        await db.exec(
          "grant select,insert,update,delete on storage.objects to authenticated,anon",
        );
        await role(a);
        await assert.rejects(
          db.query(
            `insert into storage.objects(bucket_id) values('product-images')`,
          ),
          /row-level security/,
        );
        await role(admin);
        await db.query(
          `insert into storage.objects(bucket_id) values('product-images')`,
        );
        await db.exec(
          "reset role; set role anon; select set_config('request.jwt.claim.sub','',false)",
        );
        assert.equal(
          (
            await db.query(
              `select * from storage.objects where bucket_id='product-images'`,
            )
          ).rows.length,
          1,
        );
        await db.exec("reset role");
      },
    );
    await t.test(
      "admin catalogue and content CRUD obey visibility and role policies",
      async () => {
        await role(admin);
        await db.query(
          `insert into categories(id,slug,name,image) values('qa-category','qa-category','QA category','/media/kit.webp')`,
        );
        await db.exec("reset role");
        const source = (
          await db.query<Record<string, unknown>>(
            `select * from products where id='basil-seeds'`,
          )
        ).rows[0];
        await db.query("select admin_product_save($1,$2)", [
          JSON.stringify({
            ...source,
            id: "qa-product",
            slug: "qa-product",
            name: "QA product",
            category_id: "qa-category",
            stock: 3,
            featured: false,
            visible: true,
            expected_updated_at: null,
          }),
          admin,
        ]);
        assert.equal(
          (
            await db.query<{ delta: number }>(
              `select delta from inventory_events where product_id='qa-product'`,
            )
          ).rows[0].delta,
          3,
        );
        await role(a);
        assert.equal(
          (
            await db.query(
              `update products set stock=999 where id='qa-product' returning id`,
            )
          ).rows.length,
          0,
        );
        await assert.rejects(
          db.query(
            `insert into articles(id,slug,title,excerpt,image,body) values('qa-article','qa-article','QA article','Test','/media/kit.webp','Testing content management')`,
          ),
          /row-level security/,
        );
        await role(admin);
        await db.query(
          `update products set visible=false where id='qa-product'`,
        );
        await db.query(
          `insert into articles(id,slug,title,excerpt,image,body) values('qa-article','qa-article','QA article','Test','/media/kit.webp','Testing content management')`,
        );
        await db.query(
          `insert into site_content(key,value) values('qa-content','QA announcement')`,
        );
        assert.equal((await db.query("select * from profiles")).rows.length, 3);
        await db.exec(
          "reset role; set role anon; select set_config('request.jwt.claim.sub','',false)",
        );
        assert.equal(
          (await db.query(`select * from products where id='qa-product'`)).rows
            .length,
          0,
        );
        assert.equal(
          (await db.query(`select * from articles where id='qa-article'`)).rows
            .length,
          0,
        );
        await role(admin);
        await db.query(
          `update articles set published=true where id='qa-article'`,
        );
        await db.exec(
          "reset role; set role anon; select set_config('request.jwt.claim.sub','',false)",
        );
        assert.equal(
          (await db.query(`select * from articles where id='qa-article'`)).rows
            .length,
          1,
        );
        assert.equal(
          (
            await db.query<{ value: string }>(
              `select value from site_content where key='qa-content'`,
            )
          ).rows[0].value,
          "QA announcement",
        );
        await db.exec("reset role");
      },
    );
    await t.test(
      "cancelled keys remain closed and a fresh checkout uses server prices",
      async () => {
        const original = (
          await db.query<{ o: { id: string; status: string } }>(
            "select create_checkout($1,$2,$3,$4) o",
            [
              a,
              key,
              JSON.stringify([
                { productId: "microgreens-starter", quantity: 2, price: 1 },
              ]),
              "{}",
            ],
          )
        ).rows[0].o;
        assert.equal(original.id, orderId);
        assert.equal(original.status, "cancelled");
        const fresh = (
          await db.query<{ o: { id: string; total: number } }>(
            "select create_checkout($1,gen_random_uuid(),$2,$3) o",
            [
              a,
              JSON.stringify([
                { productId: "microgreens-starter", quantity: 1, price: 1 },
              ]),
              "{}",
            ],
          )
        ).rows[0].o;
        assert.notEqual(fresh.id, orderId);
        assert.equal(fresh.total, 87800);
      },
    );
  } finally {
    await db.close();
  }
});

test("cancellation guards, reservation expiry and failed/retry refund reconciliation", async (t) => {
  const db = await createSeededDb();
  const customerId = "11111111-1111-4111-8111-111111111111";
  const adminId = "33333333-3333-4333-8333-333333333333";

  try {
    await db.exec(readFileSync("supabase/seed.sql", "utf8"));
    await db.query(`insert into auth.users(id) values($1),($2)`, [
      customerId,
      adminId,
    ]);
    await db.query(`insert into admin_roles(user_id) values($1)`, [adminId]);

    await t.test(
      "unstarted unpaid reservations can be cancelled and restore stock once",
      async () => {
        const order = (
          await db.query<{ o: { id: string; status: string } }>(
            "select create_checkout($1,$2,$3,$4) as o",
            [
              customerId,
              "55555555-5555-4555-8555-555555555551",
              JSON.stringify([{ productId: "basil-seeds", quantity: 3 }]),
              JSON.stringify({ name: "Asha" }),
            ],
          )
        ).rows[0].o;

        assert.equal(
          (
            await db.query<{ stock: number }>(
              `select stock from products where id='basil-seeds'`,
            )
          ).rows[0].stock,
          37,
        );

        await db.query(`select admin_order_update($1,$2,'cancelled','','')`, [
          order.id,
          adminId,
        ]);

        const row = (
          await db.query<{
            status: string;
            payment_status: string;
            reservation_released: boolean;
          }>(
            `select status, payment_status, reservation_released from orders where id=$1`,
            [order.id],
          )
        ).rows[0];
        assert.deepEqual(row, {
          status: "cancelled",
          payment_status: "pending",
          reservation_released: true,
        });
        assert.equal(
          (
            await db.query<{ stock: number }>(
              `select stock from products where id='basil-seeds'`,
            )
          ).rows[0].stock,
          40,
        );

        await db.query(
          `update orders set razorpay_order_id='order_late' where id=$1`,
          [order.id],
        );
        await assert.rejects(
          db.query(
            `select confirm_payment($1,'order_late','pay_late',37600,'INR')`,
            [order.id],
          ),
          /Cancelled order requires manual refund review/,
        );
      },
    );

    await t.test(
      "provider-linked unpaid orders and dispatched orders block direct cancellation",
      async () => {
        const linked = (
          await db.query<{ o: { id: string } }>(
            "select create_checkout($1,$2,$3,$4) as o",
            [
              customerId,
              "55555555-5555-4555-8555-555555555552",
              JSON.stringify([{ productId: "radish-seeds", quantity: 2 }]),
              "{}",
            ],
          )
        ).rows[0].o;

        await db.query(
          `update orders set razorpay_order_id='order_pending_1', payment_setup_status='ready' where id=$1`,
          [linked.id],
        );

        await assert.rejects(
          db.query(`select admin_order_update($1,$2,'cancelled','','')`, [
            linked.id,
            adminId,
          ]),
          /Reconcile the pending provider order before cancellation/,
        );

        await db.query(
          `select confirm_payment($1,'order_pending_1','pay_ok_1',37700,'INR')`,
          [linked.id],
        );
        await db.query(`select admin_order_update($1,$2,'processing','','')`, [
          linked.id,
          adminId,
        ]);
        await db.query(
          `select admin_order_update($1,$2,'shipped','TRK-1','https://track.example.com/1')`,
          [linked.id, adminId],
        );

        await assert.rejects(
          db.query(`select admin_order_update($1,$2,'cancelled','','')`, [
            linked.id,
            adminId,
          ]),
          /Dispatched orders cannot be cancelled here/,
        );
      },
    );

    await t.test(
      "release_unstarted_reservations only expires stale idle orders and prunes old rate limits",
      async () => {
        const staleIdle = (
          await db.query<{ o: { id: string } }>(
            "select create_checkout($1,$2,$3,$4) as o",
            [
              customerId,
              "55555555-5555-4555-8555-555555555553",
              JSON.stringify([{ productId: "sunflower-seeds", quantity: 4 }]),
              "{}",
            ],
          )
        ).rows[0].o;
        const staleLinked = (
          await db.query<{ o: { id: string } }>(
            "select create_checkout($1,$2,$3,$4) as o",
            [
              customerId,
              "55555555-5555-4555-8555-555555555554",
              JSON.stringify([{ productId: "sunflower-seeds", quantity: 1 }]),
              "{}",
            ],
          )
        ).rows[0].o;
        const freshIdle = (
          await db.query<{ o: { id: string } }>(
            "select create_checkout($1,$2,$3,$4) as o",
            [
              customerId,
              "55555555-5555-4555-8555-555555555555",
              JSON.stringify([{ productId: "sunflower-seeds", quantity: 1 }]),
              "{}",
            ],
          )
        ).rows[0].o;

        await db.query(
          `update orders set created_at = now() - interval '31 minutes' where id in ($1, $2)`,
          [staleIdle.id, staleLinked.id],
        );
        await db.query(
          `update orders set payment_setup_status='reconcile' where id=$1`,
          [staleLinked.id],
        );
        await db.query(
          `insert into rate_limits(key,hits,window_start) values('old-key',2,now() - interval '3 days'),('new-key',1,now())`,
        );

        const releasedCount = (
          await db.query<{ release_unstarted_reservations: number }>(
            `select release_unstarted_reservations()`,
          )
        ).rows[0].release_unstarted_reservations;
        assert.equal(releasedCount, 1);

        const orders = (
          await db.query<{
            id: string;
            status: string;
            reservation_released: boolean;
          }>(
            `select id, status, reservation_released from orders where id in ($1,$2,$3)`,
            [staleIdle.id, staleLinked.id, freshIdle.id],
          )
        ).rows;
        const byId = Object.fromEntries(orders.map((o) => [o.id, o]));
        assert.equal(byId[staleIdle.id].status, "cancelled");
        assert.equal(byId[staleIdle.id].reservation_released, true);
        assert.equal(byId[staleLinked.id].status, "reserved");
        assert.equal(byId[staleLinked.id].reservation_released, false);
        assert.equal(byId[freshIdle.id].status, "reserved");
        assert.equal(byId[freshIdle.id].reservation_released, false);

        assert.equal(
          (
            await db.query<{ stock: number }>(
              `select stock from products where id='sunflower-seeds'`,
            )
          ).rows[0].stock,
          48,
        );
        assert.deepEqual(
          (
            await db.query<{ key: string }>(
              `select key from rate_limits order by key`,
            )
          ).rows.map((r) => r.key),
          ["new-key"],
        );
      },
    );

    await t.test(
      "failed refunds keep refund_required until a valid processed retry completes",
      async () => {
        const order = (
          await db.query<{ o: { id: string; total: number } }>(
            "select create_checkout($1,$2,$3,$4) as o",
            [
              customerId,
              "55555555-5555-4555-8555-555555555556",
              JSON.stringify([{ productId: "cocopeat", quantity: 1 }]),
              "{}",
            ],
          )
        ).rows[0].o;
        assert.equal(order.total, 25800);

        await db.query(
          `update orders set razorpay_order_id='order_reftest', payment_setup_status='ready' where id=$1`,
          [order.id],
        );
        await db.query(
          `select confirm_payment($1,'order_reftest','pay_reftest',25800,'INR')`,
          [order.id],
        );
        await db.query(`select admin_order_update($1,$2,'cancelled','','')`, [
          order.id,
          adminId,
        ]);

        const failedRefund = refundSchema.parse({
          id: "rfnd_failed1",
          payment_id: "pay_reftest",
          amount: 25800,
          currency: "INR",
          status: "failed",
        });
        validateRefund(
          failedRefund,
          {
            id: "pay_reftest",
            order_id: "order_reftest",
            amount: 25800,
            currency: "INR",
            captured: true,
            status: "captured",
          },
          {
            razorpay_payment_id: "pay_reftest",
            razorpay_order_id: "order_reftest",
            total: 25800,
          },
        );

        const failedRes = (
          await db.query<{
            r: { processed: number; total: number; complete: boolean };
          }>(
            `select record_refund($1,'rfnd_failed1','pay_reftest',25800,'INR','failed') as r`,
            [order.id],
          )
        ).rows[0].r;
        assert.deepEqual(failedRes, {
          processed: 0,
          total: 25800,
          complete: false,
        });
        assert.equal(
          (
            await db.query<{ payment_status: string }>(
              `select payment_status from orders where id=$1`,
              [order.id],
            )
          ).rows[0].payment_status,
          "refund_required",
        );

        const retryRes = (
          await db.query<{
            r: { processed: number; total: number; complete: boolean };
          }>(
            `select record_refund($1,'rfnd_retry1','pay_reftest',25800,'INR','processed') as r`,
            [order.id],
          )
        ).rows[0].r;
        assert.deepEqual(retryRes, {
          processed: 25800,
          total: 25800,
          complete: true,
        });
        assert.equal(
          (
            await db.query<{ payment_status: string }>(
              `select payment_status from orders where id=$1`,
              [order.id],
            )
          ).rows[0].payment_status,
          "refunded",
        );
      },
    );
  } finally {
    await db.close();
  }
});
