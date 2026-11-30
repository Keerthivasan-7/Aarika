// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { LanguageChoices } from "../apps/web/src/components/Shell";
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
  expect(screen.getAllByRole("button")).toHaveLength(4);
});
