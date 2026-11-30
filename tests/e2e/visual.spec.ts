import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
test("checks keyboard focus, 320px reflow and common WCAG rules", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  await page.locator(".fade-in-panel").evaluate(async (panel) => {
    await Promise.all(
      panel.getAnimations().map((animation) => animation.finished),
    );
  });
  const welcomeResults = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    welcomeResults.violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map((node) => node.target),
    })),
  ).toEqual([]);
  await page.getByRole("button", { name: "Let's Start", exact: true }).click();
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.reload();
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip-link")).toBeFocused();
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", { name: "Get Started", exact: true })
    .first()
    .focus();
  expect(
    await page
      .getByRole("button", { name: "Get Started", exact: true })
      .first()
      .evaluate((el) => getComputedStyle(el).outlineStyle),
  ).not.toBe("none");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.locator(".fade-in-panel").evaluate(async (panel) => {
    await Promise.all(
      panel.getAnimations().map((animation) => animation.finished),
    );
  });
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map((node) => node.target),
    })),
  ).toEqual([]);
});
test("captures fictional mobile reference screens when requested", async ({
  page,
}) => {
  test.skip(
    !process.env.AARIKA_SCREENSHOTS,
    "Set AARIKA_SCREENSHOTS=1 to refresh README images.",
  );
  await mkdir("docs/screenshots", { recursive: true });
  await page.goto("/");
  await page.getByRole("button", { name: "Let's Start", exact: true }).click();
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .locator(".mascot-scene img")
    .evaluate((image: HTMLImageElement) => image.decode());
  await page.screenshot({
    path: "docs/screenshots/mobile-home.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.getByRole("button", { name: "Try a demo" }).click();
  await page
    .getByRole("button", { name: "Chest heaviness", exact: true })
    .click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.screenshot({
    path: "docs/screenshots/mobile-emergency.png",
    fullPage: true,
    animations: "disabled",
  });
  await page
    .getByRole("button", { name: "Doctor handoff card", exact: true })
    .click();
  await page.screenshot({
    path: "docs/screenshots/mobile-handoff.png",
    fullPage: true,
    animations: "disabled",
  });
});
