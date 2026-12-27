/** Ways to filter the owner's menu; also the ?show= values other pages link to. */
export const MENU_VIEWS = ["all", "off", "nophoto", "quiet"] as const;
export type MenuView = (typeof MENU_VIEWS)[number];
