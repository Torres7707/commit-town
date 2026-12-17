import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import Home from "./page";

test("home page shows the commit-town heading", () => {
  render(<Home />);
  expect(
    screen.getByRole("heading", { level: 1, name: "commit-town" }),
  ).toBeDefined();
});
