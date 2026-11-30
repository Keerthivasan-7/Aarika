import { test, expect, type Page } from "@playwright/test";
async function chooseInitialLanguage(page: Page, language = "English") {
  const dialog = page.getByRole("dialog");
  if (await dialog.isVisible())
    await dialog.getByRole("button", { name: language, exact: true }).click();
}
async function demo(page: Page, name: string) {
  await page.goto("/");
  await chooseInitialLanguage(page);
  await page.getByRole("button", { name: "Try a demo" }).click();
  await page.getByRole("button", { name, exact: true }).click();
}
test("asks for preferred language on first visit and remembers the choice", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Which language do you prefer?" }),
  ).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "தமிழ்", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "இன்று எப்படி இருக்கிறீர்கள்?" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "இன்று எப்படி இருக்கிறீர்கள்?" }),
  ).toBeVisible();
});
test("guest emergency bypasses questions and creates a print-ready handoff", async ({
  page,
}) => {
  await demo(page, "Chest heaviness");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Get emergency help now" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Call 108", exact: true }),
  ).toHaveAttribute("href", "tel:108");
  await page.getByRole("button", { name: "Doctor handoff card" }).click();
  await expect(
    page.getByText("Chest pain or heaviness", { exact: true }),
  ).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(
    page.getByRole("button", { name: "Print / Save PDF" }),
  ).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Doctor handoff card" }),
  ).toBeVisible();
});
test("tap-only guest check supports local consent, history and deletion", async ({
  page,
}) => {
  await page.goto("/");
  await chooseInitialLanguage(page);
  await page.getByRole("button", { name: "Start health check" }).click();
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Cough or cold", exact: true })
    .click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Myself", exact: true }).click();
  await page.getByRole("combobox").selectOption("adult");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  for (let i = 0; i < 4; i++)
    await page.getByRole("button", { name: "No", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Monitor at home" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Doctor handoff card" }).click();
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Save on this device" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Start a new check" }).click();
  await page.getByRole("link", { name: "History", exact: true }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No saved summaries yet.")).toBeVisible();
});
test("switches through four mobile languages without horizontal overflow", async ({
  page,
}) => {
  await page.goto("/");
  await chooseInitialLanguage(page);
  for (const language of ["தமிழ்", "తెలుగు", "हिन्दी", "English"]) {
    await page
      .getByRole("button", { name: /Language|மொழி|భాష|भाषा/ })
      .first()
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: language, exact: true })
      .click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});
test("fictional failure visibly falls back to taps", async ({ page }) => {
  await demo(page, "Recognition failure");
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByText("I could not hear you. Please speak closer."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tap only", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Fever", exact: true }),
  ).toBeVisible();
});
test("offline reload keeps fictional demonstrations and rules available", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await chooseInitialLanguage(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true);
  await context.setOffline(true);
  await demo(page, "Mild cold");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Who is this for?" }),
  ).toBeVisible();
});
test("shows guest capabilities with no configured credentials", async ({
  request,
}) => {
  const health = await request.get("/api/v1/health");
  expect(await health.json()).toEqual({ status: "ok" });
  const caps = await request.get("/api/v1/capabilities");
  expect(await caps.json()).toEqual({ wispr: false, supabase: null });
});
test("permission denial gives a usable typed fallback", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "Audio", {
      value: class {
        onended?: () => void;
        async play() {
          queueMicrotask(() => this.onended?.());
        }
        pause() {}
        removeAttribute() {}
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: { getVoices: () => [], cancel() {} },
    });
    class DeniedRecognition extends EventTarget {
      start() {
        this.dispatchEvent(
          Object.assign(new Event("error"), { error: "not-allowed" }),
        );
      }
      abort() {}
    }
    Object.defineProperty(window, "SpeechRecognition", {
      value: DeniedRecognition,
    });
  });
  await page.goto("/");
  await chooseInitialLanguage(page);
  await page.getByRole("button", { name: "Start health check" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Use microphone", exact: true })
    .click();
  await expect(
    page.getByText("Voice is unavailable. You can tap or type to continue."),
  ).toBeVisible();
  await page.getByRole("textbox").fill("She cannot breathe");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Get emergency help now" }),
  ).toBeVisible();
});
