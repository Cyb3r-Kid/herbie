import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";
import desktopConfig from "lighthouse/core/config/desktop-config.js";
import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync("artifacts", { recursive: true });
const runs = Math.max(
  1,
  Math.min(
    5,
    Number(
      process.argv.find((arg) => arg.startsWith("--runs="))?.split("=")[1],
    ) || 1,
  ),
);
const modes = process.argv.includes("--mobile-only")
  ? ["mobile"]
  : ["mobile", "desktop"];
const summarize = (mode, result) => ({
  mode,
  scores: Object.fromEntries(
    Object.entries(result.lhr.categories).map(([id, c]) => [
      id,
      Math.round(c.score * 100),
    ]),
  ),
  metrics: Object.fromEntries(
    [
      "first-contentful-paint",
      "largest-contentful-paint",
      "total-blocking-time",
      "cumulative-layout-shift",
    ].map((id) => [id, result.lhr.audits[id].displayValue]),
  ),
  warnings: result.lhr.runWarnings,
});
for (const mode of modes) {
  const results = [];
  let invalidRuns = 0;
  for (let run = 1; run <= runs; run++) {
    // Fresh Chrome for each cold run avoids retained renderer state and trace-stream errors.
    const chrome = await chromeLauncher.launch({
      chromeFlags: [
        "--headless=new",
        "--no-sandbox",
        "--disable-dev-shm-usage",
      ],
    });
    try {
      const result = await lighthouse(
        "http://localhost:3000",
        {
          port: chrome.port,
          output: ["html", "json"],
          logLevel: "error",
          onlyCategories: [
            "performance",
            "accessibility",
            "best-practices",
            "seo",
          ],
        },
        mode === "desktop" ? desktopConfig : undefined,
      );
      writeFileSync(
        `artifacts/lighthouse-${mode}-${run}.html`,
        result.report[0],
      );
      writeFileSync(
        `artifacts/lighthouse-${mode}-${run}.json`,
        result.report[1],
      );
      if (
        result.lhr.runtimeError ||
        Object.values(result.lhr.categories).some(
          (c) => typeof c.score !== "number",
        )
      ) {
        invalidRuns++;
        console.log(
          JSON.stringify({
            run,
            mode,
            invalid: true,
            error: result.lhr.runtimeError || "Incomplete category metrics",
          }),
        );
        continue;
      }
      results.push(result);
      console.log(JSON.stringify({ run, ...summarize(mode, result) }));
    } catch (error) {
      invalidRuns++;
      console.log(
        JSON.stringify({
          run,
          mode,
          invalid: true,
          error: error instanceof Error ? error.message : "Audit failed",
        }),
      );
    } finally {
      await chrome.kill();
    }
  }
  if (invalidRuns) process.exitCode = 1;
  if (!results.length) {
    console.log(
      JSON.stringify({
        mode,
        validRuns: 0,
        invalidRuns,
        error: "No valid measurements. Check Chrome and available disk/memory.",
      }),
    );
    continue;
  }
  results.sort(
    (a, b) =>
      a.lhr.categories.performance.score - b.lhr.categories.performance.score,
  );
  const median = results[Math.floor(results.length / 2)];
  writeFileSync(`artifacts/lighthouse-${mode}.html`, median.report[0]);
  writeFileSync(`artifacts/lighthouse-${mode}.json`, median.report[1]);
  const summary = {
    selected: "median of valid performance runs",
    requestedRuns: runs,
    validRuns: results.length,
    invalidRuns,
    ...summarize(mode, median),
  };
  writeFileSync(
    `artifacts/lighthouse-${mode}-summary.json`,
    JSON.stringify(summary, null, 2),
  );
  console.log(JSON.stringify(summary));
}
