import { expect, test } from "@playwright/test";

test("Get Started opens Google sign-in and returns to private contact setup", async ({
  page,
  baseURL,
}) => {
  const origin = new URL(baseURL!).origin;
  const user = {
    id: "00000000-0000-4000-8000-000000000031",
    email: "fictional@example.com",
    aud: "authenticated",
  };
  const encoded = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const accessToken = `${encoded({ alg: "HS256", typ: "JWT" })}.${encoded({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600 })}.fictional`;
  await page.route("**/api/v1/capabilities", (route) =>
    route.fulfill({
      json: {
        wispr: false,
        supabase: { url: origin, publishableKey: "sb_publishable_fictional" },
      },
    }),
  );
  await page.route("**/auth/v1/authorize?*", async (route) => {
    const url = new URL(route.request().url());
    expect(url.searchParams.get("provider")).toBe("google");
    expect(url.searchParams.get("redirect_to")).toBe(`${origin}/settings`);
    expect(url.searchParams.get("code_challenge_method")).toBe("s256");
    await route.fulfill({
      status: 302,
      headers: { location: `${origin}/settings?code=fictional-code` },
    });
  });
  await page.route("**/auth/v1/token?grant_type=pkce", async (route) => {
    const payload = route.request().postDataJSON();
    expect(payload.auth_code).toBe("fictional-code");
    expect(payload.code_verifier).toBeTruthy();
    await route.fulfill({
      json: {
        access_token: accessToken,
        refresh_token: "fictional-refresh",
        expires_in: 3600,
        token_type: "bearer",
        user,
      },
    });
  });
  const contacts = {
    mobile: "+12025550101",
    emergency_primary: "+12025550102",
    emergency_secondary: "+12025550103",
  };
  let stored: typeof contacts | undefined;
  await page.route(/\/rest\/v1\/account_contacts(?:\?|$)/, async (route) => {
    expect(route.request().headers().authorization).toBe(
      `Bearer ${accessToken}`,
    );
    if (route.request().method() === "GET") {
      await route.fulfill({ json: stored ? [stored] : [] });
    } else if (route.request().method() === "DELETE") {
      stored = undefined;
      await route.fulfill({ status: 204 });
    } else {
      expect(route.request().postDataJSON()).toEqual({
        user_id: user.id,
        ...contacts,
      });
      stored = contacts;
      await route.fulfill({ status: 201 });
    }
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Let's Start" }).click();
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Get Started", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Sign in", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(
    page.getByRole("heading", { name: "Complete your account" }),
  ).toBeFocused();
  await expect(page).toHaveURL(`${origin}/settings`);
  await page.getByLabel("Mobile or WhatsApp number").fill("+1 (202) 555-0101");
  await page
    .getByLabel("Emergency contact number", { exact: true })
    .fill(contacts.mobile);
  await page.getByRole("button", { name: "Save contact details" }).click();
  await expect(
    page.getByText("Use a different number for each contact."),
  ).toBeVisible();
  expect(stored).toBeUndefined();
  await page
    .getByLabel("Emergency contact number", { exact: true })
    .fill(contacts.emergency_primary);
  await page
    .getByLabel("Second emergency contact number (optional)")
    .fill(contacts.emergency_secondary);
  await page.getByRole("button", { name: "Save contact details" }).click();
  await expect(
    page.getByRole("heading", { name: "Contact details", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Mobile or WhatsApp number")).toHaveValue(
    contacts.mobile,
  );
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Remove contact details" }).click();
  await expect(page.getByText("Contact details removed.")).toBeVisible();
  expect(stored).toBeUndefined();
  await page
    .getByRole("button", { name: "Start health check", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Before we start" }),
  ).toBeFocused();
});
