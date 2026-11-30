import { expect, test, type Page } from "@playwright/test";

async function openCare(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Let's Start" }).click();
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("main")
    .getByRole("link", { name: "Find care nearby" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Find care nearby" }),
  ).toBeFocused();
}

test("guest hospital search uses a rounded position and lets a city replace it", async ({
  page,
  context,
}) => {
  await context.setGeolocation({ latitude: 12.34567, longitude: 77.23456 });
  await context.grantPermissions(["geolocation"]);
  await page.setViewportSize({ width: 320, height: 760 });
  await openCare(page);
  const maps = page.getByRole("link", { name: "Search in Google Maps" });
  await expect(maps).toHaveAttribute("href", /hospitals\+near\+me/);
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(
    page.getByText("Location ready.", { exact: false }),
  ).toBeVisible();
  await expect(maps).toHaveAttribute("href", /12\.35%2C77\.23$/);
  await page.getByLabel("City, neighbourhood or PIN code").fill("Chennai");
  await expect(maps).toHaveAttribute("href", /hospitals\+near\+Chennai$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await expect(page).toHaveURL(/\/#\/care$/);
});

test("location denial keeps the Maps and manual search available", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_success, failure) => {
      failure?.({ code: 1 } as GeolocationPositionError);
    };
  });
  await openCare(page);
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(
    page.getByText("Location unavailable.", { exact: false }),
  ).toBeVisible();
  await page.getByLabel("City, neighbourhood or PIN code").fill("600001");
  await expect(
    page.getByRole("link", { name: "Search in Google Maps" }),
  ).toHaveAttribute("href", /hospitals\+near\+600001$/);
});

test("fictional voice chooses a booking provider and waits for confirmation", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let attempts = 0;
    class FictionalSpeech extends EventTarget {
      start() {
        this.dispatchEvent(new Event("start"));
        this.dispatchEvent(
          Object.assign(new Event("result"), {
            results: [
              {
                isFinal: true,
                0: {
                  transcript: attempts++ ? "O R S" : "Maps or Practo",
                  confidence: 0.9,
                },
              },
            ],
          }),
        );
      }
      abort() {}
    }
    Object.defineProperty(window, "SpeechRecognition", {
      value: FictionalSpeech,
    });
  });
  await openCare(page);
  await page.getByRole("button", { name: "Choose by voice" }).click();
  await expect(page.getByText("Try saying", { exact: false })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^Open (ORS|Practo|Google Maps)$/ }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Choose by voice" }).click();
  await expect(page.getByRole("radio", { name: /^ORS/ })).toBeChecked();
  await expect(page.getByRole("link", { name: "Open ORS" })).toHaveAttribute(
    "href",
    "https://ors.nic.in/",
  );
  await expect(page).toHaveURL(/\/#\/care$/);
  await page.getByRole("radio", { name: /^Practo/ }).check();
  await expect(page.getByRole("link", { name: "Open Practo" })).toHaveAttribute(
    "href",
    "https://www.practo.com/",
  );
});
