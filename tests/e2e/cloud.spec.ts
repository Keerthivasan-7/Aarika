import { test, expect } from "@playwright/test";
test("an authenticated account can explicitly save, read and delete a handoff with symptom timelines", async ({
  request,
}) => {
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_PUBLISHABLE_KEY,
    email = process.env.AARIKA_TEST_EMAIL,
    password = process.env.AARIKA_TEST_PASSWORD;
  test.skip(
    !url || !key || !email || !password,
    "Requires credentials for an isolated synthetic Supabase test account.",
  );
  const login = await request.post(url + "/auth/v1/token?grant_type=password", {
    headers: { apikey: key! },
    data: { email, password },
  });
  expect(login.ok()).toBeTruthy();
  const { access_token } = await login.json();
  const headers = { Authorization: "Bearer " + access_token };
  const path = "/api/v1/consultations";
  const record = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    language: "en",
    patient: "mother",
    age: "adult",
    symptoms: ["cough_cold", "fever"],
    symptomDurations: {
      cough_cold: { value: 3, unit: "day" },
      fever: { value: 1, unit: "day" },
    },
    warningSigns: [],
    answers: { warning: "no" },
    uncertain: [],
    unsupported: false,
    outcome: "DOCTOR_FEW_DAYS",
    version: "1.4.0",
    demo: true,
  };
  const previous = await request.get("/api/v1/consents/cloud", { headers });
  expect(previous.ok()).toBeTruthy();
  const { granted } = await previous.json();
  const records = [
    record,
    ...["ta", "te", "hi", "ml", "kn"].map((language) => ({
      ...record,
      id: crypto.randomUUID(),
      language,
    })),
  ];
  try {
    expect(
      (
        await request.put("/api/v1/consents/cloud", {
          headers,
          data: { granted: true },
        })
      ).ok(),
    ).toBeTruthy();
    for (const handoff of records) {
      const recordPath = path + "/" + handoff.id;
      expect(
        (await request.post(path, { headers, data: handoff })).status(),
      ).toBe(204);
      expect(
        (await request.post(path, { headers, data: handoff })).status(),
      ).toBe(204);
      const saved = await request.get(recordPath + "/handoff", { headers });
      expect(saved.ok()).toBeTruthy();
      expect(await saved.json()).toEqual(handoff);
      expect((await request.delete(recordPath, { headers })).status()).toBe(
        204,
      );
      expect((await request.get(recordPath, { headers })).status()).toBe(404);
    }
  } finally {
    for (const handoff of records)
      await request.delete(path + "/" + handoff.id, { headers });
    if (!granted)
      await request.put("/api/v1/consents/cloud", {
        headers,
        data: { granted: false },
      });
  }
});
