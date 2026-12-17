import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { en } from "@/lib/i18n/en";
import { UsernameForm } from "./username-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => push.mockReset());
afterEach(cleanup);

function type(value: string) {
  fireEvent.change(screen.getByLabelText(en.form.label), { target: { value } });
}

describe("UsernameForm", () => {
  test("opens the normalised Share Link when the button is pressed", () => {
    render(<UsernameForm />);
    type("  @octocat ");
    fireEvent.click(screen.getByRole("button", { name: en.form.submit }));

    expect(push).toHaveBeenCalledWith("/u/octocat");
  });

  test("submits on Enter too", () => {
    render(<UsernameForm />);
    type("hubot");
    // Pressing Enter in a text input submits its form.
    fireEvent.submit(screen.getByLabelText(en.form.label));

    expect(push).toHaveBeenCalledWith("/u/hubot");
  });

  test("rejects an invalid username with a clear message and goes nowhere", () => {
    render(<UsernameForm />);
    type("octo_cat");
    fireEvent.click(screen.getByRole("button", { name: en.form.submit }));

    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe(en.form.invalid);
  });
});
