import type { FormEvent } from "react";

/** Field name bots tend to fill. It is not a real input of the form, so the schema never sees it. */
export const HONEYPOT = "company_website";

/**
 * A hidden extra field for public forms (contact, newsletter). People never see or reach it (inert + aria-hidden, not focusable);
 * a bot that fills every input does. A filled trap means: pretend it worked and send nothing, so a bot cannot use up the API's rate limit.
 */
export function Honeypot() {
  return (
    <div aria-hidden inert className="pointer-events-none absolute size-px overflow-hidden opacity-0">
      <input name={HONEYPOT} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
    </div>
  );
}

/** True when the trap field of the submitted form was filled. */
export function honeypotFilled(event?: FormEvent | { target?: unknown } | null): boolean {
  const form = event?.target as HTMLFormElement | undefined;
  const field = form?.elements?.namedItem?.(HONEYPOT) as HTMLInputElement | null | undefined;
  return !!field?.value;
}
