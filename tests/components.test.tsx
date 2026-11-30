// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Handoff } from "../apps/web/src/components/Handoff";
import { LanguageChoices } from "../apps/web/src/components/Shell";
import { translations } from "../packages/localization";
afterEach(cleanup);
it("labels every native language and exposes the selected option", () => {
  render(<LanguageChoices selected="ta" select={() => undefined} />);
  expect(
    screen.getByRole("button", { name: "தமிழ்" }).getAttribute("aria-pressed"),
  ).toBe("true");
  expect(
    screen.getByRole("button", { name: "తెలుగు" }).getAttribute("lang"),
  ).toBe("te-IN");
  expect(
    screen.getByRole("button", { name: "हिन्दी" }).getAttribute("lang"),
  ).toBe("hi-IN");
  expect(
    screen.getByRole("button", { name: "മലയാളം" }).getAttribute("lang"),
  ).toBe("ml-IN");
  expect(
    screen.getByRole("button", { name: "ಕನ್ನಡ" }).getAttribute("lang"),
  ).toBe("kn-IN");
  expect(screen.getAllByRole("button")).toHaveLength(6);
});
it("renders loading, empty, error, and expandable assessment report states safely", () => {
  const copy = translations.en;
  render(<Handoff copy={copy} loading />);
  expect(screen.getByText(copy.report.loading)).toBeTruthy();
  cleanup();

  render(<Handoff copy={copy} />);
  expect(screen.getByText(copy.report.emptyTitle)).toBeTruthy();
  cleanup();

  render(<Handoff copy={copy} error="Failed to load" />);
  expect(screen.getByText("Failed to load")).toBeTruthy();
  cleanup();

  const onStartNew = vi.fn();
  const onBackHome = vi.fn();
  render(
    <Handoff
      copy={copy}
      card={{
        id: "00000000-0000-4000-8000-000000000099",
        createdAt: "2026-11-30T10:00:00.000Z",
        language: "en",
        patient: "mother",
        age: "adult",
        symptoms: ["fever"],
        warningSigns: [],
        duration: { value: 2, unit: "day" },
        answers: {
          warning: "no",
          severe: "no",
          worsening: "no",
          prolonged: "no",
        },
        uncertain: [],
        unsupported: false,
        outcome: "DOCTOR_FEW_DAYS",
        version: "1.4.0",
        demo: true,
      }}
      onStartNew={onStartNew}
      onBackHome={onBackHome}
    />,
  );
  expect(screen.getByText("Your Health Assessment Report")).toBeTruthy();
  expect(screen.getByText(copy.report.conditionsBody)).toBeTruthy();
  expect(screen.getByText(copy.report.medicationBody)).toBeTruthy();
  expect(screen.getByText(copy.report.disclaimer)).toBeTruthy();
  fireEvent.click(
    screen.getByRole("button", { name: "Start New Conversation" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Back to Home" }));
  expect(onStartNew).toHaveBeenCalledTimes(1);
  expect(onBackHome).toHaveBeenCalledTimes(1);
});
