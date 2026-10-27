import { Star } from "lucide-react";

/** Five stars filled to the nearest half. Decorative; pair with a text rating. */
export function RatingStars({ value, className = "size-4" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative inline-block">
            <Star className={`${className} text-border`} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className={`${className} fill-warning text-warning`} />
            </span>
          </span>
        );
      })}
    </span>
  );
}
