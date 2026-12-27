import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import en from "@/messages/en.json";
import { ApiError } from "@/lib/api/errors";

const mocks = vi.hoisted(() => ({ send: vi.fn(), ok: vi.fn(), fail: vi.fn() }));
vi.mock("@/lib/api", () => ({ api: { sendContact: mocks.send } }));
vi.mock("sonner", () => ({ toast: { success: mocks.ok, error: mocks.fail } }));

import { ContactForm } from "./contact-form";
const view = () => render(<NextIntlClientProvider locale="en" messages={en}><ContactForm /></NextIntlClientProvider>);
const fillAndSend = async () => {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Full name"), "Sam Visitor");
  await user.type(screen.getByLabelText("Email address"), "sam@example.com");
  await user.type(screen.getByLabelText("Message"), "Hello, I have a question about a course.");
  await user.click(screen.getByRole("button", { name: "Send message" }));
};

beforeEach(() => { mocks.send.mockReset(); mocks.ok.mockReset(); mocks.fail.mockReset(); });

describe("contact form", () => {
  it("sends the message through the api", async () => {
    mocks.send.mockResolvedValue(undefined);
    view();
    await fillAndSend();
    await waitFor(() => expect(mocks.send).toHaveBeenCalledWith({ name: "Sam Visitor", email: "sam@example.com", message: "Hello, I have a question about a course." }));
    expect(mocks.ok).toHaveBeenCalled();
  });
  it("the hidden trap field is not reachable by a person (inert, aria-hidden, not tabbable)", () => {
    const { container } = view();
    const trap = container.querySelector('input[name="company_website"]') as HTMLInputElement;
    expect(trap).toBeTruthy();
    expect(trap.tabIndex).toBe(-1);
    expect(trap.closest("[aria-hidden='true']")).not.toBeNull();
    expect(trap.closest("[inert]")).not.toBeNull();
  });
  it("a bot that fills the trap sees a success but nothing is sent", async () => {
    const { container } = view();
    (container.querySelector('input[name="company_website"]') as HTMLInputElement).value = "http://spam.example";
    await fillAndSend();
    await waitFor(() => expect(mocks.ok).toHaveBeenCalled());
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it("a rate-limit answer (429) is shown as 'too many attempts', not as success", async () => {
    mocks.send.mockRejectedValue(new ApiError("tooManyRequests", { status: 429 }));
    view();
    await fillAndSend();
    await waitFor(() => expect(mocks.fail).toHaveBeenCalledWith("Too many attempts. Please wait a moment and try again."));
    expect(mocks.ok).not.toHaveBeenCalled();
  });
  it("a server error shows the reference id", async () => {
    mocks.send.mockRejectedValue(new ApiError("internal", { status: 500, requestId: "req-7" }));
    view();
    await fillAndSend();
    await waitFor(() => expect(mocks.fail).toHaveBeenCalledWith("Something went wrong. Please try again. Reference: req-7"));
  });
});
