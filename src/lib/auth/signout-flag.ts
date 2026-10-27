/**
 * Set just before an intentional sign-out so protected pages don't redirect to /login?next=… while the
 * app is already navigating home.
 */
let at = 0;
export const markSignOut = () => { at = Date.now(); };
export const recentlySignedOut = () => Date.now() - at < 4000;
