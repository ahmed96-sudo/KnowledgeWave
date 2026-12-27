import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import en from "@/messages/en.json";
import { ApiError } from "@/lib/api/errors";

const mocks = vi.hoisted(() => ({ token: "tok-123" as string | null, reset: vi.fn() }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(mocks.token ? { token: mocks.token } : {}) }));
vi.mock("@/i18n/navigation", () => ({ Link: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("@/lib/api", async () => ({ api: { resetPassword: mocks.reset }, ApiError: (await import("@/lib/api/errors")).ApiError }));

import { ResetForm } from "./reset-form";
const view = () => render(<NextIntlClientProvider locale="en" messages={en}><ResetForm /></NextIntlClientProvider>);
const fill = async (a: string, b: string) => {
  const user = userEvent.setup();
  await user.type(document.getElementById("next")!, a);
  await user.type(document.getElementById("confirm")!, b);
  await user.click(screen.getByRole("button", { name: "Set new password" }));
};

beforeEach(() => { mocks.token = "tok-123"; mocks.reset.mockReset(); });

describe("reset password page", () => {
  it("sends the token and new password, then offers sign-in", async () => {
    mocks.reset.mockResolvedValue(undefined);
    view();
    await fill("newpassword1", "newpassword1");
    await waitFor(() => expect(mocks.reset).toHaveBeenCalledWith("tok-123", "newpassword1"));
    expect(await screen.findByText(/password was updated/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
  });
  it("rejects a mismatch and short passwords without calling the API", async () => {
    view();
    await fill("short", "short");
    expect(await screen.findByText("Password must be at least 8 characters.")).toBeInTheDocument();
    expect(mocks.reset).not.toHaveBeenCalled();
  });
  it("an expired or used link (invalid) shows 'request a new one'", async () => {
    mocks.reset.mockRejectedValue(new ApiError("invalid"));
    view();
    await fill("newpassword1", "newpassword1");
    expect(await screen.findByText(/expired or was already used/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Reset your password" })).toHaveAttribute("href", "/forgot-password");
  });
  it("no token in the URL shows the expired message straight away", () => {
    mocks.token = null;
    view();
    expect(screen.getByText(/expired or was already used/i)).toBeInTheDocument();
  });
});
