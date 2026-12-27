import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import en from "@/messages/en.json";

const entries = Array.from({ length: 45 }, (_, i) => ({
  id: `e${i}`, at: "2026-12-01T10:00:00.000Z", actorId: "a", actorName: i % 2 ? "Admin" : "Other Admin", action: "update", entity: i % 3 === 0 ? "course" : "account",
  summary: `Change ${i}`, table: i % 3 === 0 ? "courses" : "accounts", key: `k${i}`, before: {}, after: {},
}));
vi.mock("@/lib/api/admin-hooks", () => ({ useAdminAudit: () => ({ data: entries }) }));
vi.mock("@/lib/api/admin", () => ({ adminApi: { revert: vi.fn() } }));
vi.mock("@/lib/api/instructor-hooks", () => ({ useCatalogAction: () => ({ run: vi.fn(), isPending: false }) }));
vi.mock("@/lib/api", async () => ({ ApiError: (await import("@/lib/api/errors")).ApiError, isHttpMode: false }));

import { AdminAudit } from "./audit";
const view = () => render(
  <QueryClientProvider client={new QueryClient()}><NextIntlClientProvider locale="en" messages={en}><AdminAudit /></NextIntlClientProvider></QueryClientProvider>,
);
const rows = () => screen.getAllByTestId("audit-row");

describe("audit log filters and paging", () => {
  it("shows 20 entries per page and pages forwards and back", async () => {
    view();
    expect(rows()).toHaveLength(20);
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    expect(within(rows()[0]).getByText("Change 20")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(rows()).toHaveLength(5);
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });
  it("filters by data type and by person, and goes back to page 1 when a filter changes", async () => {
    view();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.selectOptions(screen.getByLabelText("Filter by data type"), "courses"); // 15 entries: one page, so no pager
    expect(rows()).toHaveLength(15);
    expect(screen.queryByText(/Page \d of/)).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText("Filter by data type"), "");
    await userEvent.selectOptions(screen.getByLabelText("Filter by person"), "Other Admin");
    expect(rows().length).toBeLessThanOrEqual(20);
    for (const r of rows()) expect(r).toHaveTextContent("Other Admin");
  });
  it("the entity filter still works", async () => {
    view();
    await userEvent.selectOptions(screen.getByLabelText("Filter by type"), "account");
    for (const r of rows()) expect(r).toHaveTextContent("account");
  });
});
