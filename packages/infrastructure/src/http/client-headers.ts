// Some public APIs (the IMF) answer 403 to Node's default User-Agent and to any value that is
// not a `product/version` token, so every adapter identifies itself the same way.
export const MERID_HEADERS = { "user-agent": "Merid/1.0" } as const;
