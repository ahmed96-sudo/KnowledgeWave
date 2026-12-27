import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import en from "@/messages/en.json";

const quiz = vi.hoisted(() => ({ data: { questions: [] as unknown[] } as { questions: unknown[] } | undefined }));

vi.mock("@/i18n/navigation", () => ({ Link: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("@/components/student/require-user", () => ({ RequireUser: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/components/layout/logo", () => ({ LogoMark: () => null }));
vi.mock("@/components/layout/theme-toggle", () => ({ ThemeToggle: () => null }));
vi.mock("@/components/layout/locale-switcher", () => ({ LocaleSwitcher: () => null }));
vi.mock("@/lib/api/hooks", () => ({ useCourse: () => ({ data: { slug: "c1", title: { en: "C", ar: "C" }, sections: [{ id: "s", title: { en: "S", ar: "S" }, lessons: [{ id: "l1", title: { en: "L", ar: "L" }, durationSec: 10 }] }] }, isError: false }) }));
vi.mock("@/lib/api/student-hooks", () => ({
  useUserData: () => ({ data: { enrollments: [{ slug: "c1", at: "2026-01-01" }], progress: { l1: { completed: true, positionSec: 0 } }, lastLesson: {}, quizAttempts: [], certificates: [] } }),
  useQuiz: () => ({ data: quiz.data, isError: false }),
  useAction: () => ({ run: vi.fn(), isPending: false }),
}));

import { QuizPage } from "./quiz-page";
const view = () => render(<NextIntlClientProvider locale="en" messages={en}><QuizPage slug="c1" /></NextIntlClientProvider>);

describe("quiz page", () => {
  it("shows a 'no quiz' state (no crash, no start button) when the course has zero questions", () => {
    quiz.data = { questions: [] };
    view();
    expect(screen.getByText("This course has no quiz")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /start/i })).toBeNull();
    expect(screen.getByRole("link", { name: "Continue learning" })).toHaveAttribute("href", "/learn/c1");
  });
  it("shows the intro when there are questions", () => {
    quiz.data = { questions: [{ id: "q1", q: { en: "Q?", ar: "س؟" }, options: [{ en: "a", ar: "أ" }, { en: "b", ar: "ب" }, { en: "c", ar: "ج" }, { en: "d", ar: "د" }] }] };
    view();
    expect(screen.getByRole("heading", { name: "Course quiz" })).toBeInTheDocument();
  });
});
