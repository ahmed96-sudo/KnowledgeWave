"use client";

import { useSyncExternalStore } from "react";
import { THEME_INIT_SCRIPT } from "./theme";

const noop = () => () => {};

/**
 * Sets the theme class before first paint, with no flash.
 *
 * The `[locale]` layout remounts when the language changes, and React 19 warns when the client creates a
 * <script>. So the tag is rendered only for the server HTML and hydration (server snapshot = true);
 * any client-side (re)mount gets `false` and renders nothing. The script has already done its job by then.
 */
export function ThemeScript() {
  const isServerRender = useSyncExternalStore(noop, () => false, () => true);
  if (!isServerRender) return null;
  return <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />;
}
