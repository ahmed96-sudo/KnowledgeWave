import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import en from "@/messages/en.json";

// A fresh server: no categories, courses, roadmaps, testimonials or instructors.
vi.mock("@/i18n/navigation", () => ({ Link: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("@/lib/api/hooks", () => ({
  useCategories: () => ({ data: [] }),
  useCourses: () => ({ data: { items: [], total: 0, page: 1, pageCount: 1, facets: { category: {}, level: {} } } }),
  useInstructors: () => ({ data: [] }),
  useRoadmaps: () => ({ data: [] }),
  useTestimonials: () => ({ data: [] }),
  useRecommended: () => ({ data: [] }),
}));

import { Categories } from "@/components/home/categories";
import { PopularCourses } from "@/components/home/popular-courses";
import { Recommended } from "@/components/home/recommended";
import { RoadmapsTeaser } from "@/components/home/roadmaps-teaser";
import { Testimonials } from "@/components/home/testimonials";
import { Stats } from "@/components/home/stats";
import { RoadmapsList } from "@/components/roadmaps/roadmaps-list";
import { InstructorsList } from "@/components/instructors/instructors-list";

const wrap = (ui: React.ReactNode) => render(<NextIntlClientProvider locale="en" messages={en}>{ui}</NextIntlClientProvider>);

describe("a fresh server (everything empty)", () => {
  it.each([["categories", <Categories key="c" />], ["popular courses", <PopularCourses key="p" />], ["recommended", <Recommended key="r" />], ["roadmaps teaser", <RoadmapsTeaser key="t" />], ["testimonials", <Testimonials key="x" />]])(
    "the home page hides the %s section instead of showing an empty frame", (_name, ui) => {
      const { container } = wrap(ui);
      expect(container).toBeEmptyDOMElement();
    },
  );
  it("home stats show dashes, not zeros or a crash", () => {
    wrap(<Stats />);
    expect(screen.getAllByText("–").length).toBeGreaterThanOrEqual(2);
  });
  it("the roadmaps and instructors pages explain that there are none yet", () => {
    wrap(<RoadmapsList />);
    expect(screen.getByText("No roadmaps yet")).toBeInTheDocument();
    wrap(<InstructorsList />);
    expect(screen.getByText("No instructors yet")).toBeInTheDocument();
  });
});
