import type { User } from "@/lib/schemas";
import { useSession } from "@/stores/session";
import type { ChangeContext } from "@/lib/data/audit";

/**
 * Who is calling the mock API. In a real backend this comes from the session cookie on the server;
 * here it is read from the client session store.
 */
export function currentUsers(): { user: User | null; realUser: User | null } {
  const { user, realUser } = useSession.getState();
  return { user, realUser };
}

/** Context for audited changes: the real admin as actor, and the impersonated user if any. */
export function changeContext(): ChangeContext | null {
  const { user, realUser } = currentUsers();
  if (realUser) return { actor: realUser, actingAs: user ?? undefined };
  return user ? { actor: user } : null;
}
