/** Optional last argument of mutating api calls. The key makes a retry of the same user intention safe (see use-idempotency-key.ts). */
export type CallOpts = { idempotencyKey?: string };
