import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import en from "@/messages/en.json";
import { useSession } from "@/stores/session";

const state = vi.hoisted(() => ({ instructors: undefined as { id: string; name: { en: string; ar: string } }[] | undefined }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a>,
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/lib/api/hooks", () => ({ useInstructors: () => ({ data: state.instructors, isPending: state.instructors === undefined }) }));
vi.mock("@/lib/api/instructor-hooks", () => ({
  useCourseForEdit: () => ({ data: undefined, isPending: false, isError: false }),
  useCatalogAction: () => ({ run: vi.fn(), isPending: false }),
}));
// The steps are heavy (drag and drop, editors); only the draft's owner matters here.
vi.mock("./builder/steps", () => ({
  BasicsStep: ({ draft }: { draft: { instructorId: string } }) => <div data-testid="owner">{draft.instructorId}</div>,
  CurriculumStep: () => null, QuizStep: () => null, PricingStep: () => null,
}));

import { CourseBuilder } from "./course-builder";
const view = () => render(<NextIntlClientProvider locale="en" messages={en}><CourseBuilder /></NextIntlClientProvider>);
const admin = { id: "u-admin", name: "Admin", email: "a@x.co", role: "admin" as const };

beforeEach(() => { state.instructors = undefined; useSession.setState({ user: admin, realUser: null }); });

describe("new course as an admin (who has no instructor profile of their own)", () => {
  it("asks to create an instructor first when there are none, with a way to do it", () => {
    state.instructors = [];
    view();
    expect(screen.getByText("Create an instructor first")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to users" })).toHaveAttribute("href", "/admin/users");
    expect(screen.queryByTestId("owner")).toBeNull(); // no form to save by mistake
  });
  it("waits for the instructor list instead of guessing a name", () => {
    state.instructors = undefined;
    view();
    expect(screen.queryByTestId("owner")).toBeNull();
    expect(screen.queryByText("Create an instructor first")).toBeNull();
  });
  it("starts the draft with the first real instructor (never a hard-coded one)", () => {
    state.instructors = [{ id: "sara-lee", name: { en: "Sara Lee", ar: "سارة" } }, { id: "other", name: { en: "Other", ar: "آخر" } }];
    view();
    expect(screen.getByTestId("owner")).toHaveTextContent("sara-lee");
  });
  it("an instructor keeps their own profile, whatever the list holds", () => {
    state.instructors = [{ id: "someone-else", name: { en: "X", ar: "X" } }];
    useSession.setState({ user: { id: "u1", name: "Omar", email: "o@x.co", role: "instructor", instructorId: "omar-haddad" }, realUser: null });
    view();
    expect(screen.getByTestId("owner")).toHaveTextContent("omar-haddad");
  });
});
