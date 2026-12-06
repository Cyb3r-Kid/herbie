import { chromium } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    deviceScaleFactor: 2,
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(() => {
    window.__herbieInteractions = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        if (entry.interactionId)
          window.__herbieInteractions.push({
            id: entry.interactionId,
            duration: entry.duration,
          });
    }).observe({ type: "event", buffered: true, durationThreshold: 16 });
  });
  await page.goto("http://localhost:3000/shop");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Add to bag: Basil Seeds" }).click();
  await page.getByRole("dialog", { name: "Your bag (1)" }).waitFor();
  await page.getByRole("button", { name: "Increase quantity" }).click();
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Search products", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Search products", exact: true })
    .pressSequentially("basil", { delay: 45 });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page
    .getByRole("dialog", { name: "Explore HERBIE" })
    .getByRole("link", { name: "Shop", exact: true })
    .click();
  await page.waitForTimeout(300);
  const entries = await page.evaluate(() => window.__herbieInteractions);
  const durations = new Map();
  for (const entry of entries)
    durations.set(
      entry.id,
      Math.max(entry.duration, durations.get(entry.id) || 0),
    );
  const result = {
    kind: "Local Event Timing observations, not field INP",
    cpuSlowdownMultiplier: 4,
    interactionCount: durations.size,
    maxDurationMs: durations.size ? Math.max(...durations.values()) : null,
    durationsMs: [...durations.values()],
  };
  mkdirSync("artifacts", { recursive: true });
  writeFileSync(
    "artifacts/interaction-lab.json",
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
}
