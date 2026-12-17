import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { en } from "@/lib/i18n/en";
import Home from "./page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

test("home page shows the commit-town heading and the username form", () => {
  render(<Home />);
  expect(
    screen.getByRole("heading", { level: 1, name: "commit-town" }),
  ).toBeDefined();
  expect(screen.getByLabelText(en.form.label)).toBeDefined();
});
