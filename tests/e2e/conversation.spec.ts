import { expect, test, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block" });

type MockVoice = {
  said: string[];
  overlaps: number;
  reply: (text: string, confidence?: number, keepListening?: boolean) => void;
};
declare global {
  interface Window {
    aarikaVoiceTest: MockVoice;
  }
}

async function openConversation(
  page: Page,
  allowRecording = false,
  playbackMs = 30,
) {
  if (!allowRecording)
    await page.route("**/aarika-intro-*.wav", (route) => route.abort());
  await page.addInitScript((playbackMs) => {
    let talking = false;
    let timer = 0;
    const recognition: { active?: FakeRecognition } = {};
    class FakeRecognition extends EventTarget {
      continuous = false;
      results: {
        isFinal: true;
        0: { transcript: string; confidence: number };
      }[] = [];
      start() {
        if (talking) mock.overlaps++;
        recognition.active = this;
        this.dispatchEvent(new Event("start"));
      }
      abort() {
        if (recognition.active === this) recognition.active = undefined;
      }
      stop() {
        this.dispatchEvent(new Event("end"));
      }
    }
    const mock: MockVoice = {
      said: [],
      overlaps: 0,
      reply(text, confidence = 0.94, keepListening = false) {
        const active = recognition.active;
        if (!active)
          throw new Error(
            "Expected the app to listen before delivering a fictional reply",
          );
        active.results.push({
          isFinal: true,
          0: { transcript: text, confidence },
        });
        active.dispatchEvent(
          Object.assign(new Event("result"), {
            results: active.results,
          }),
        );
        if (
          active.continuous &&
          !keepListening &&
          recognition.active === active
        )
          active.stop();
      },
    };
    window.aarikaVoiceTest = mock;
    Object.defineProperty(window, "SpeechRecognition", {
      value: FakeRecognition,
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(readonly text: string) {}
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [
          {
            name: "Fictional fixture voice",
            lang: "en-IN",
            localService: true,
          },
        ],
        cancel: () => {
          window.clearTimeout(timer);
          talking = false;
        },
        speak(utterance: { text: string; onend?: () => void }) {
          if (recognition.active) mock.overlaps++;
          talking = true;
          mock.said.push(utterance.text);
          timer = window.setTimeout(() => {
            talking = false;
            utterance.onend?.();
          }, playbackMs);
        },
      },
    });
    Object.defineProperty(window, "Audio", {
      value: class {
        onended?: () => void;
        onplaying?: () => void;
        async play() {
          if (recognition.active) mock.overlaps++;
          talking = true;
          this.onplaying?.();
          timer = window.setTimeout(() => {
            talking = false;
            this.onended?.();
          }, playbackMs);
        }
        pause() {
          window.clearTimeout(timer);
          talking = false;
        }
        removeAttribute() {}
      },
    });
  }, playbackMs);
  await page.goto("/");
  await page.getByRole("button", { name: "Let's Start", exact: true }).click();
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Get Started", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Continue as guest" }).click();
  await page
    .getByRole("checkbox", { name: /Allow external voice processing/ })
    .check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Use microphone", exact: true })
    .click();
}
async function reply(page: Page, text: string, confidence?: number) {
  await expect(page.getByText("Listening…", { exact: true })).toBeVisible();
  await page.evaluate(
    ({ text, confidence }) => window.aarikaVoiceTest.reply(text, confidence),
    { text, confidence },
  );
}
test("uses spoken multi-turn replies and reads back a symptom correction", async ({
  page,
}) => {
  await openConversation(page);
  await reply(page, "I have fever and headache for two days");
  await reply(page, "That's all");
  await expect(
    page.getByRole("heading", { name: "Who is this for?" }),
  ).toBeVisible();
  await reply(page, "I am 32 years old.");
  await expect(page.getByText(/I heard Fever and Headache/)).toBeVisible();
  await reply(page, "No headache, I also have a cough.");
  await expect(page.getByText(/I heard Fever and Cough or cold/)).toBeVisible();
  await reply(page, "Yes");
  await expect(
    page.getByRole("heading", { name: "Is any urgent warning sign present?" }),
  ).toBeVisible();
  await reply(page, "No");
  await expect(
    page.getByRole("heading", { name: "Are the symptoms severe?" }),
  ).toBeVisible();
  await reply(page, "No");
  await expect(
    page.getByRole("heading", { name: "Are the symptoms getting worse?" }),
  ).toBeVisible();
  await reply(page, "It's getting worse.");
  await reply(page, "It started today.");
  await expect(
    page.getByRole("heading", { name: "Seek medical care today" }),
  ).toBeVisible();
  const speech = await page.evaluate(() => window.aarikaVoiceTest);
  expect(speech.said.some((text) => text.includes("in your own words"))).toBe(
    true,
  );
  expect(
    speech.said.some((text) => text.includes("Fever, Cough or cold")),
  ).toBe(true);
  expect(speech.overlaps).toBe(0);
});
test("uses the bundled calm recording when ElevenLabs is unavailable", async ({
  page,
}) => {
  await page.route("**/api/v1/capabilities", (route) =>
    route.fulfill({
      json: { wispr: false, supabase: null, naturalVoice: true },
    }),
  );
  let attempts = 0;
  await page.route("**/api/v1/voice/prompt", (route) => {
    attempts++;
    return route.fulfill({
      status: 503,
      json: { error: { code: "UPSTREAM_UNAVAILABLE" } },
    });
  });
  const audio = page.waitForResponse((response) =>
    response.url().endsWith("/aarika-intro-en.wav"),
  );
  await openConversation(page, true);
  const intro = await audio;
  expect(intro.ok()).toBe(true);
  expect((await intro.body()).subarray(0, 4).toString("ascii")).toBe("RIFF");
  await reply(page, "I am coughing");
  await expect(page.getByText("Listening…", { exact: true })).toBeVisible();
  expect(attempts).toBe(1);
  expect(await page.evaluate(() => window.aarikaVoiceTest.overlaps)).toBe(0);
});
test("clarifies an unclear reply inside the same conversation without sharing symptoms", async ({
  page,
}) => {
  await page.route("**/api/v1/capabilities", (route) =>
    route.fulfill({
      json: { wispr: false, supabase: null, conversationHelp: true },
    }),
  );
  const requested: unknown[] = [];
  await page.route("**/api/v1/conversation/repair", (route) => {
    requested.push(route.request().postDataJSON());
    return route.fulfill({ json: { style: "one_detail" } });
  });
  await openConversation(page);
  await reply(page, "I am coughing");
  await reply(page, "That's all");
  await reply(page, "Words I am making up for the scenario");
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          window.aarikaVoiceTest.said.filter((text) =>
            text.includes("Tell me just one detail"),
          ).length,
      ),
    )
    .toBe(1);
  expect(requested).toEqual([{ interaction: "open_reply" }]);
  await reply(page, "I am 32 years old");
  await expect(page.getByText(/I heard Cough or cold/)).toBeVisible();
});
test("asks a relevant question after a spoken depression concern", async ({
  page,
}) => {
  await openConversation(page);
  await reply(page, "dep");
  await expect(page.getByText(/Did you mean depression/)).toBeVisible();
  await reply(page, "I think I have depression");
  await expect(
    page.getByText(/thinking about suicide or hurting yourself/),
  ).toBeVisible();
  await reply(page, "No");
  await expect(
    page.getByText(/How long have you been feeling this way/),
  ).toBeVisible();
});

test("carries a compound spoken reply through to a structured handoff", async ({
  page,
}) => {
  await openConversation(page);
  await reply(page, "dep");
  await expect(page.getByText(/Did you mean depression/)).toBeVisible();
  await reply(page, "Yes");
  await expect(
    page.getByText(/thinking about suicide or hurting yourself/),
  ).toBeVisible();
  await reply(page, "No it's been two weeks");
  await expect(page.getByText(/I heard 2 weeks/)).toBeVisible();
  await reply(page, "That's all");
  await reply(page, "I am 32 years old");
  await reply(page, "Yes");
  await reply(page, "No");
  await expect(
    page.getByRole("heading", { name: /harder to eat, sleep/ }),
  ).toBeVisible();
  await reply(page, "I can barely sleep");
  await reply(page, "No");
  await expect(
    page.getByRole("heading", { name: "Seek medical care today" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Doctor handoff card" }).click();
  const handoffCard = page.getByRole("article", {
    name: "Doctor handoff card",
  });
  await expect(handoffCard.getByText("2 weeks", { exact: true })).toBeVisible();
  await expect(handoffCard.getByText(/manage daily tasks\? Yes/)).toBeVisible();
});

test("keeps caregiver timelines separate through a spoken correction", async ({
  page,
}) => {
  await openConversation(page);
  await reply(
    page,
    "My mother has been coughing for three days and the fever started today",
  );
  await expect(
    page.getByText(/Cough or cold \(3 days\).*Fever \(today\)/),
  ).toBeVisible();
  await reply(page, "Actually, the fever started yesterday");
  await expect(
    page.getByText(/Cough or cold \(3 days\).*Fever \(1 day\)/),
  ).toBeVisible();
  await reply(page, "That's all");
  await reply(page, "55 years old");
  await reply(page, "Yes");
  await reply(page, "No");
  await reply(page, "No");
  await reply(page, "No");
  await page.getByRole("button", { name: "Doctor handoff card" }).click();
  const handoffCard = page.getByRole("article", {
    name: "Doctor handoff card",
  });
  await expect(handoffCard.getByText("Mother", { exact: true })).toBeVisible();
  await expect(
    handoffCard.getByText("Reported duration by symptom"),
  ).toBeVisible();
  await expect(
    handoffCard.getByText(/Cough or cold: 3 days\s+Fever: 1 day/),
  ).toBeVisible();
});

test("asks only about the symptom whose timing is missing", async ({
  page,
}) => {
  await openConversation(page);
  await reply(page, "My mother has been coughing for two days and has a fever");
  await reply(page, "That's all");
  await reply(page, "55 years old");
  await reply(page, "Yes");
  for (let answer = 0; answer < 3; answer++) await reply(page, "No");
  await expect(
    page.getByRole("heading", { name: /For Fever, has it lasted/ }),
  ).toBeVisible();
});

test("lets the user interrupt a prompt without ending guided voice", async ({
  page,
}) => {
  await openConversation(page, false, 1800);
  await page.getByRole("button", { name: "Answer now" }).click();
  await reply(page, "I have a cough");
  await expect(
    page.getByText("When did you first notice the symptoms?"),
  ).toBeVisible();
  expect(await page.evaluate(() => window.aarikaVoiceTest.overlaps)).toBe(0);
});

test("clarifies unknown speech once using Gemini and offers typed input", async ({
  page,
}) => {
  await page.route("**/api/v1/capabilities", (route) =>
    route.fulfill({
      json: { wispr: false, supabase: null, conversationHelp: true },
    }),
  );
  const requests: unknown[] = [];
  await page.route("**/api/v1/conversation/repair", (route) => {
    requests.push(route.request().postDataJSON());
    return route.fulfill({ json: { style: "one_detail" } });
  });
  await openConversation(page);
  await reply(page, "Something feels different");
  await expect(page.getByText(/Tell me just one detail/)).toBeVisible();
  await reply(page, "Something feels different");
  await expect(page.getByRole("textbox")).toBeVisible();
  await expect(
    page.getByText(/still having trouble understanding/),
  ).toBeVisible();
  expect(requests).toEqual([{ interaction: "open_reply" }]);
});

test("does not repeat the depression clarification for the same fragment", async ({
  page,
}) => {
  await openConversation(page);
  await reply(page, "dep");
  await expect(page.getByText(/Did you mean depression/)).toBeVisible();
  await reply(page, "dep");
  await expect(page.getByRole("textbox")).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        window.aarikaVoiceTest.said.filter((text) =>
          text.includes("Did you mean depression"),
        ).length,
    ),
  ).toBe(1);
});

test("gets emergency guidance immediately after a positive mood safety answer", async ({
  page,
}) => {
  await openConversation(page);
  await reply(page, "I feel depressed");
  await expect(
    page.getByText(/thinking about suicide or hurting yourself/),
  ).toBeVisible();
  await reply(page, "Yes");
  await expect(
    page.getByRole("heading", { name: "Get emergency help now" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Call 108", exact: true }),
  ).toHaveAttribute("href", "tel:108");
});

test("intercepts an emergency during a spoken follow-up", async ({ page }) => {
  await openConversation(page);
  await reply(page, "My mother has a cough");
  await reply(page, "That's all");
  await reply(page, "65 years old");
  await reply(page, "Yes");
  await expect(
    page.getByRole("heading", { name: "Is any urgent warning sign present?" }),
  ).toBeVisible();
  await reply(page, "She cannot breathe");
  await expect(
    page.getByRole("heading", { name: "Get emergency help now" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Call 108", exact: true }),
  ).toBeVisible();
});
test("keeps an uncertain reply editable and lets the user switch to taps", async ({
  page,
}) => {
  await openConversation(page);
  await reply(page, "I have fever", 0.25);
  await expect(page.getByRole("textbox")).toHaveValue("I have fever");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Who is this for?" }),
  ).toBeVisible();
});
test("prefers natural audio for standard prompts and uses device speech for symptom readback", async ({
  page,
}) => {
  const requested: unknown[] = [];
  await page.route("**/api/v1/capabilities", (route) =>
    route.fulfill({
      json: { wispr: false, supabase: null, naturalVoice: true },
    }),
  );
  await page.route("**/api/v1/voice/prompt", async (route) => {
    requested.push(route.request().postDataJSON());
    if (requested.length <= 2)
      await route.fulfill({
        contentType: "audio/mpeg",
        body: Buffer.from([1, 2, 3]),
      });
    else
      await route.fulfill({
        status: 503,
        json: { error: { code: "UPSTREAM_UNAVAILABLE" } },
      });
  });
  await openConversation(page);
  await reply(page, "I have fever and headache for two days");
  await reply(page, "That's all");
  await reply(page, "I am 32 years old");
  await expect(page.getByText(/I heard Fever and Headache/)).toBeVisible();
  await expect(page.getByText("Listening…", { exact: true })).toBeVisible();
  const said = await page.evaluate(() => window.aarikaVoiceTest.said);
  expect(requested).toEqual([
    { language: "en", prompt: "intro" },
    { language: "en", prompt: "intake_onset" },
    { language: "en", prompt: "age" },
  ]);
  expect(said.some((text) => text.includes("in your own words"))).toBe(false);
  expect(said.some((text) => text.includes("How old is the person"))).toBe(
    true,
  );
  expect(said.some((text) => text.includes("I heard Fever and Headache"))).toBe(
    true,
  );
});

test("stays in symptom intake after a speech turn", async ({ page }) => {
  await openConversation(page);
  await reply(page, "I have a cough");
  await expect(
    page.getByText("When did you first notice the symptoms?", { exact: true }),
  ).toBeVisible({ timeout: 2500 });
  await expect(
    page.getByRole("heading", { name: "Who is this for?" }),
  ).toHaveCount(0);
  await reply(page, "Two days ago");
  await expect(
    page.getByText(/I heard 2 days. Is there anything else you’ve noticed/),
  ).toBeVisible();
  await reply(page, "I also have a fever");
  await expect(
    page.getByText(/I have a cough.*Two days ago.*I also have a fever/),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Who is this for?" }),
  ).toHaveCount(0);
  await reply(page, "That's all");
  await expect(
    page.getByRole("heading", { name: "Who is this for?" }),
  ).toBeVisible();
});

test("waits through speech fragments and keeps emergency checks active", async ({
  page,
}) => {
  await openConversation(page);
  await expect(page.getByText("Listening…", { exact: true })).toBeVisible();
  await page.evaluate(() =>
    window.aarikaVoiceTest.reply("I have a cough", 0.94, true),
  );
  await expect(page.getByText("I have a cough", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Who is this for?" }),
  ).toHaveCount(0);
  await page.evaluate(() =>
    window.aarikaVoiceTest.reply("and chest pain", 0.94, true),
  );
  await expect(
    page.getByRole("heading", { name: "Get emergency help now" }),
  ).toBeVisible();
});

test("carries patient and age from intake and invites additional details cleanly", async ({
  page,
}) => {
  await openConversation(page);
  await reply(page, "My mother is 55 and has been coughing for a week");
  await expect(
    page.getByText(/I heard 1 week. Is there anything else you’ve noticed/),
  ).toBeVisible();
  await reply(page, "Yes");
  await expect(
    page.getByText("Go ahead, tell me what else you’ve noticed."),
  ).toBeVisible();
  await reply(page, "Fever started last night");
  await expect(
    page.getByText(
      /I heard Cough or cold \(1 week\) and Fever \(1 day\)\. Is there anything else you’ve noticed/,
    ),
  ).toBeVisible();
  await reply(page, "That's all");
  await expect(
    page.getByText("I heard Mother, 18–59 years. Is that right?"),
  ).toBeVisible();
  await reply(page, "Yes");
  await expect(
    page.getByText(/Cough or cold \(1 week\).*Fever \(1 day\)/),
  ).toBeVisible();
});

test("clarifies unclear onset replies once instead of ignoring them", async ({
  page,
}) => {
  await page.route("**/api/v1/capabilities", (route) =>
    route.fulfill({
      json: { wispr: false, supabase: null, conversationHelp: true },
    }),
  );
  await page.route("**/api/v1/conversation/repair", (route) =>
    route.fulfill({ json: { style: "one_detail" } }),
  );
  await openConversation(page);
  await reply(page, "I have a cough");
  await expect(
    page.getByText("When did you first notice the symptoms?", { exact: true }),
  ).toBeVisible();
  await reply(page, "Words that do not name a time");
  await expect(page.getByText(/Tell me just one detail/)).toBeVisible();
  await reply(page, "Two days ago");
  await expect(
    page.getByText(/I heard 2 days. Is there anything else you’ve noticed/),
  ).toBeVisible();
});

test("reads standard prompts aloud in regional languages via cloud voice or browser voice", async ({
  page,
}) => {
  const requested: unknown[] = [];
  await page.route("**/api/v1/capabilities", (route) =>
    route.fulfill({
      json: { wispr: false, supabase: null, naturalVoice: true },
    }),
  );
  await page.route("**/api/v1/voice/prompt", async (route) => {
    requested.push(route.request().postDataJSON());
    await route.fulfill({
      contentType: "audio/wav",
      body: Buffer.from([82, 73, 70, 70]),
    });
  });
  await page.addInitScript(() => {
    Object.defineProperty(window, "Audio", {
      value: class {
        onended?: () => void;
        onplaying?: () => void;
        async play() {
          this.onplaying?.();
          setTimeout(() => this.onended?.(), 20);
        }
        pause() {}
        removeAttribute() {}
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [],
        cancel() {},
      },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Let's Start", exact: true }).click();
  await page.getByRole("button", { name: "தமிழ்", exact: true }).click();
  await page.getByRole("button", { name: "தொடரவும்", exact: true }).click();
  await page
    .getByRole("button", { name: "தொடங்குங்கள்", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "படித்துக் காட்டு" }).click();
  await expect
    .poll(() => requested)
    .toEqual([
      { language: "ta", prompt: "lang" },
      { language: "ta", prompt: "consent" },
    ]);
  await page.getByRole("button", { name: "படித்துக் காட்டு" }).click();
  expect(requested).toHaveLength(2);
  await expect(
    page.getByText("இந்த மொழிக்கு குரல் கிடைக்கவில்லை."),
  ).toHaveCount(0);
});

test("shows speaking wave animation while listening and keeps Aarika logo in header", async ({
  page,
}) => {
  await openConversation(page);
  await expect(page.locator(".site-header .brand")).toBeVisible();
  await expect(page.getByText("Listening…", { exact: true })).toBeVisible();
  await expect(page.locator(".voice-block.is-listening")).toBeVisible();
  await expect(page.locator(".mic-ripple")).toHaveCount(2);
  await expect(page.locator(".waveform-live i")).toHaveCount(7);
});
