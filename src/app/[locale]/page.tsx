import { setRequestLocale } from "next-intl/server";
import { Hero } from "@/components/home/hero";
import { Stats } from "@/components/home/stats";
import { About } from "@/components/home/about";
import { Categories } from "@/components/home/categories";
import { PopularCourses } from "@/components/home/popular-courses";
import { Recommended } from "@/components/home/recommended";
import { RoadmapsTeaser } from "@/components/home/roadmaps-teaser";
import { Features } from "@/components/home/features";
import { Testimonials } from "@/components/home/testimonials";
import { Cta } from "@/components/home/cta";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <div className="space-y-24 sm:space-y-28">
      <Hero />
      <Stats />
      <About />
      <Categories />
      <PopularCourses />
      <Recommended />
      <RoadmapsTeaser />
      <Features />
      <Testimonials />
      <Cta />
    </div>
  );
}
