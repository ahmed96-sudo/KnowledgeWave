/** Fake network latency so loading states are real. Disabled under test. */
export const wait = (ms = 250 + Math.random() * 250): Promise<void> =>
  process.env.NODE_ENV === "test" ? Promise.resolve() : new Promise((r) => setTimeout(r, ms));
