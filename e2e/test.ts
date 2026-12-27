import { expect, test as base, type BrowserContext } from "@playwright/test";

/**
 * Specs import `test` from here instead of "@playwright/test". Every browser context then runs OFFLINE: the app never reaches the
 * real internet, so a result cannot depend on YouTube, an image CDN or the network of the machine (or of CI) it runs on.
 *   - the YouTube IFrame API is replaced by a tiny local fake (the app only needs the player object, its events and an iframe),
 *   - YouTube/ytimg thumbnails get a 1x1 picture, the embedded player page an empty document,
 *   - any other request to a host that is not localhost is refused.
 * Set E2E_REAL_NETWORK=1 to switch this off and use the real internet (for example to check the real YouTube player once in a while).
 * Contexts a test creates itself with `browser.newContext()` are not covered (only http-flows.spec.ts does that; it needs the real backend anyway).
 */
const FAKE_YOUTUBE_API = `
(() => {
  const STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2 };
  class Player {
    constructor(el, opts) {
      this.t = 0;
      this.frame = document.createElement("iframe");
      this.frame.src = "https://www.youtube.com/embed/" + opts.videoId;
      this.frame.title = "YouTube video player (test double)";
      el.replaceWith(this.frame);
      setTimeout(() => opts.events && opts.events.onReady && opts.events.onReady(), 30);
    }
    getCurrentTime() { return this.t; }
    seekTo(s) { this.t = s; }
    playVideo() {}
    pauseVideo() {}
    destroy() { this.frame.remove(); }
  }
  window.YT = { Player, PlayerState: STATE };
  if (window.onYouTubeIframeAPIReady) window.onYouTubeIframeAPIReady();
})();`;

// 1x1 transparent PNG
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");
const isLocal = (url: URL) => !/^https?:$/.test(url.protocol) || url.hostname === "localhost" || url.hostname === "127.0.0.1";

export async function goOffline(context: BrowserContext) {
  // Playwright runs the most recently added matching route first, so the catch-all goes in before the specific stubs.
  await context.route((url) => !isLocal(url), (route) => {
    if (process.env.E2E_LOG_BLOCKED) console.log(`[offline] blocked ${route.request().method()} ${route.request().url()}`);
    return route.abort("blockedbyclient");
  });
  await context.route("https://www.youtube.com/iframe_api", (route) => {
    if (process.env.E2E_LOG_BLOCKED) console.log("[offline] served the fake YouTube player API");
    return route.fulfill({ contentType: "application/javascript", body: FAKE_YOUTUBE_API });
  });
  await context.route(/^https:\/\/www\.youtube(-nocookie)?\.com\/embed\//, (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>video</title>" }));
  await context.route(/^https:\/\/(img\.youtube\.com|i\.ytimg\.com)\//, (route) => route.fulfill({ contentType: "image/png", body: PIXEL }));
}

export const test = base.extend({
  context: async ({ context }, provide) => {
    if (!process.env.E2E_REAL_NETWORK) await goOffline(context);
    await provide(context); // Playwright's fixture callback (not a React hook)
  },
});
export { expect };
