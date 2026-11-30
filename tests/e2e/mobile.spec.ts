import { test, expect, type Page } from "@playwright/test";
async function completeOnboarding(page: Page, language = "English") {
  const startBtn = page.getByRole("button", {
    name: "Let's Start",
    exact: true,
  });
  if (await startBtn.isVisible()) {
    await startBtn.click();
    await page.getByRole("button", { name: language, exact: true }).click();
    await page.getByRole("button", { name: /Continue|தொடரவும்/ }).click();
  }
}
async function demo(page: Page, name: string) {
  await page.goto("/");
  await completeOnboarding(page);
  await page.getByRole("button", { name: "Try a demo" }).first().click();
  await page.getByRole("button", { name, exact: true }).click();
}
test("guides new users through welcome and language selection and skips onboarding on return", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Healthcare Made Simple. Care Made Accessible.",
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Let's Start", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Choose Your Language" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "தமிழ்", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "தொடரவும்", exact: true }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "தொடரவும்", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "அனைவருக்கும் சுகாதார வழிகாட்டல். தடையற்ற பராமரிப்பு.",
    }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "அனைவருக்கும் சுகாதார வழிகாட்டல். தடையற்ற பராமரிப்பு.",
    }),
  ).toBeVisible();
});
test("navigates hash pages, mobile menu, and global emergency dialog", async ({
  page,
}) => {
  await page.goto("/");
  await completeOnboarding(page);
  await page
    .getByRole("button", { name: "Open navigation menu", exact: true })
    .click();
  await page
    .locator("#mobile-nav-drawer")
    .getByRole("link", { name: "About", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "About Aarika" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/#\/about$/);
  await page.goBack();
  await expect(
    page.getByRole("heading", {
      name: "Healthcare for Everyone. Care Without Barriers.",
    }),
  ).toBeVisible();
  const emergencyBtn = page.getByRole("button", {
    name: "Emergency help",
    exact: true,
  });
  await emergencyBtn.click();
  await expect(
    page.getByRole("heading", { name: "Emergency Help" }),
  ).toBeVisible();
  await expect(
    page.getByText("Stay calm and move to a safe place."),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(emergencyBtn).toBeFocused();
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
    page
      .getByRole("article", { name: "Doctor handoff card" })
      .getByText("Chest pain or heaviness", { exact: true }),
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
  await completeOnboarding(page);
  await page
    .getByRole("button", { name: "Get Started", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Sign in", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Continue as guest" }).click();
  await expect(
    page.getByRole("checkbox", { name: /Allow external voice processing/ }),
  ).not.toBeChecked();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Cough or cold", exact: true })
    .click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Myself", exact: true }).click();
  await expect(page.locator(".site-header .brand")).toBeVisible();
  await page.getByRole("spinbutton", { name: "Age (in years)" }).fill("32");
  await expect(page.getByText("18–59 years")).toBeVisible();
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
  await page.getByRole("button", { name: "Back to Home", exact: true }).click();
  await page
    .getByRole("button", { name: "Open navigation menu", exact: true })
    .click();
  await page
    .locator("#mobile-nav-drawer")
    .getByRole("button", { name: "History", exact: true })
    .click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No saved summaries yet.")).toBeVisible();
});
test("displays expandable health assessment report sections and starts a new conversation cleanly", async ({
  page,
}) => {
  await demo(page, "Fever and headache");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Myself", exact: true }).click();
  await expect(page.locator(".site-header .brand")).toBeVisible();
  await page.getByRole("spinbutton", { name: "Age (in years)" }).fill("32");
  await expect(page.getByText("18–59 years")).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  for (let i = 0; i < 4; i++)
    await page.getByRole("button", { name: "No", exact: true }).click();
  await page.getByRole("button", { name: "Doctor handoff card" }).click();
  await expect(
    page.getByRole("heading", { name: "Your Health Assessment Report" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Download Report", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      /intended for informational purposes only and is not a substitute for professional medical diagnosis/,
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Your health matters. Aarika is here to support you on your healthcare journey.",
    ),
  ).toBeVisible();
  const conditionsBtn = page.getByRole("button", {
    name: "Possible Conditions",
  });
  await expect(conditionsBtn).toHaveAttribute("aria-expanded", "true");
  await conditionsBtn.click();
  await expect(conditionsBtn).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "Expand all", exact: true }).click();
  await expect(conditionsBtn).toHaveAttribute("aria-expanded", "true");
  await page
    .getByRole("button", { name: "Start New Conversation", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Before we start" }),
  ).toBeVisible();
});
test("switches through six mobile languages without horizontal overflow", async ({
  page,
}) => {
  await page.goto("/");
  await completeOnboarding(page);
  for (const language of [
    "தமிழ்",
    "हिन्दी",
    "తెలుగు",
    "മലയാളം",
    "ಕನ್ನಡ",
    "English",
  ]) {
    await page
      .getByRole("button", {
        name: /Language|மொழி|भाषा|భాష|ഭാഷ|ಭಾಷೆ/,
      })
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
  await completeOnboarding(page);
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
  await completeOnboarding(page);
  await page
    .getByRole("button", { name: "Get Started", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Continue as guest" }).click();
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
