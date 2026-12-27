/** Smooth, unless the person asked their device for less motion. */
export const scrollBehavior = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? ("auto" as const) : ("smooth" as const));

/** Brings an item to the middle of a row that scrolls sideways. */
export function centerInRow(row: HTMLElement | null, item: HTMLElement | null | undefined) {
  if (!row || !item || row.scrollWidth <= row.clientWidth) return;
  const box = row.getBoundingClientRect();
  const at = item.getBoundingClientRect();
  row.scrollBy({ left: at.left - box.left - (box.width - at.width) / 2, behavior: scrollBehavior() });
}
