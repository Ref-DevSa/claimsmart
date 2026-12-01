import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// T-A11Y-1 (PRD Q-4, WCAG 2.2 AA): no serious or critical accessibility
// problems on S1 and S11, on a phone and on a desktop.
const pages = [
  { name: "S1 landing", path: "/", heading: "Claims made simple. Decisions made by people." },
  { name: "S11 not found", path: "/no-such-page", heading: "We couldn't find that page." },
];

for (const page of pages) {
  test(`T-A11Y-1 ${page.name} has no serious or critical accessibility problems`, async ({
    page: browser,
  }) => {
    await browser.goto(page.path);
    await expect(browser.getByRole("heading", { level: 1, name: page.heading })).toBeVisible();
    const results = await new AxeBuilder({ page: browser })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const serious = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  });
}

test("S1 has no sideways scrolling on a phone", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
