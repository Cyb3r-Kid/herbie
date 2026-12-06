import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("browse, filter, quick look, cart quantities and persistence", async ({
  page,
}) => {
  await page.goto("/shop");
  await page
    .locator(".site-header")
    .getByRole("link", { name: "Gifts that grow", exact: false })
    .click();
  await expect(page.locator(".product-card")).toHaveCount(1);
  await expect(page.locator(".product-card h3")).toHaveText(
    "The Little Garden Bundle",
  );
  await page.getByRole("radio", { name: "All the little things" }).check();
  await expect(page.locator(".product-card")).toHaveCount(8);
  await expect(
    page.getByRole("heading", {
      name: "A little green. For every kind of space.",
    }),
  ).toBeVisible();
  await page.getByLabel("Search the shop").fill("radish");
  await expect(page.locator(".product-card")).toHaveCount(1);
  await page.getByLabel("Search the shop").fill("impossibleplant");
  await expect(
    page.getByText("Nothing sprouting here just yet."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Explore everything" }).click();
  await page.getByLabel("Sort products").selectOption("price-asc");
  await expect(page.locator(".product-card h3").first()).toHaveText(
    "Basil Seeds",
  );
  await page.getByRole("button", { name: "Quick look" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close Basil Seeds" }).click();
  await page.getByRole("button", { name: "Quick look" }).first().click();
  await page
    .getByRole("dialog", { name: "Basil Seeds" })
    .getByRole("button", { name: "Add to bag", exact: true })
    .click();
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  await expect(
    page.getByRole("dialog", { name: "Your bag (1)" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Increase quantity" }).click();
  await expect(
    page.getByRole("dialog", { name: "Your bag (2)" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close Your bag (2)" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Shopping bag, 2 items" }).click();
  await expect(page.getByRole("dialog")).toContainText("₹198");
  await page.getByRole("button", { name: "Remove Basil Seeds" }).click();
  await expect(page.getByText("Room for a little green.")).toBeVisible();
});
test("search overlay, product gallery, wishlist and setup checkout validation", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Search products", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Search products", exact: true })
    .fill("microgreens starter");
  await page.locator(".search-results").getByRole("link").first().click();
  await expect(
    page.getByRole("heading", { name: "Microgreens Starter Kit", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Save to wishlist", exact: true })
    .click();
  await page.goto("/wishlist");
  await expect(page.locator(".product-card h3")).toHaveText(
    "Microgreens Starter Kit",
  );
  await page.reload();
  await expect(page.locator(".product-card")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Add to bag: Microgreens Starter Kit" })
    .click();
  await page.getByRole("link", { name: "Continue to checkout" }).click();
  await expect(
    page.getByText("Payments are awaiting configuration.", { exact: false }),
  ).toBeVisible();
  await page.getByLabel("Full name", { exact: true }).fill("Asha Rao");
  await page
    .getByLabel("Email address", { exact: true })
    .fill("asha@example.com");
  await page.getByLabel("Mobile number (India)").fill("9876543210");
  await page.getByLabel("Building / house & street").fill("12 Green Street");
  await page.getByLabel("City", { exact: true }).fill("Hyderabad");
  await page.getByLabel("PIN code", { exact: true }).fill("500001");
  await page
    .getByLabel("State / union territory", { exact: true })
    .selectOption("Telangana");
  await page
    .getByRole("button", { name: "Check your details", exact: true })
    .click();
  await expect(page).toHaveURL(/checkout/);
  await expect(
    page.getByText("no order or charge will be created.", { exact: false }),
  ).toBeVisible();
});
test("auth, admin and APIs never fake configured services", async ({
  page,
  request,
}) => {
  const home = await request.get("/");
  expect(home.headers()["x-content-type-options"]).toBe("nosniff");
  expect(home.headers()["x-frame-options"]).toBe("DENY");
  expect(
    (
      await request.post("/api/admin/refund-reconcile", { data: { id: "bad" } })
    ).status(),
  ).toBe(403);
  await page.goto("/account");
  await expect(page).toHaveURL(/login/);
  await expect(
    page.getByRole("button", { name: "Settle back in" }),
  ).toBeDisabled();
  await page.goto("/admin");
  await expect(
    page.getByText("Admin access awaits Supabase configuration.", {
      exact: false,
    }),
  ).toBeVisible();
  expect(
    (
      await request.post("/api/admin/products", { data: { id: "bad" } })
    ).status(),
  ).toBe(403);
  expect((await request.get("/api/wishlist")).status()).toBe(401);
  expect((await request.post("/api/checkout", { data: {} })).status()).toBe(
    503,
  );
  expect(
    (
      await request.post("/api/newsletter", {
        data: { email: "test@example.com" },
      })
    ).status(),
  ).toBe(503);
  expect(
    (await request.post("/api/payments/webhook", { data: {} })).status(),
  ).toBe(503);
});
test("responsive layouts fit eight target widths and mobile menu works", async ({
  page,
}) => {
  for (const width of [320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const url of [
      "/",
      "/shop",
      "/shop/microgreens-starter-kit",
      "/cart",
      "/login",
    ]) {
      await page.goto(url);
      await page.waitForTimeout(100);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `${url} at ${width}px overflows`).toBeFalsy();
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(
    page.getByRole("dialog", { name: "Explore HERBIE" }),
  ).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Shop", exact: true })
    .click();
  await expect(page).toHaveURL(/shop/);
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Find your kind of green" });
  await sheet.getByRole("radio", { name: "Gift Kits", exact: true }).check();
  await sheet.getByRole("button", { name: "Show 1 products" }).click();
  await expect(page.locator(".product-card h3")).toHaveText(
    "The Little Garden Bundle",
  );
});
test("homepage and product page meet automated WCAG AA checks", async ({
  page,
}) => {
  for (const path of ["/", "/shop/microgreens-starter-kit"]) {
    await page.goto(path);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
  }
});
