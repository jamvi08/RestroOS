/** Which restaurants the super admin's list shows. In the address, so the tiles can link to it. */
export const ADMIN_VIEWS = ["all", "live", "call", "setup", "blocked"] as const;
export type AdminView = (typeof ADMIN_VIEWS)[number];
