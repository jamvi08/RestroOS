import type { MenuItem } from "@/components/customer/types";

// Drawn food for the sample menu on the front page. No photos to load, nothing borrowed.
const svg = (body: string) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><defs><radialGradient id="t" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#efe2cb"/><stop offset="1" stop-color="#cfb78f"/></radialGradient><radialGradient id="p" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fffdf8"/><stop offset=".8" stop-color="#ece5d8"/><stop offset="1" stop-color="#d9cfbd"/></radialGradient></defs><rect width="240" height="240" fill="url(#t)"/>${body}</svg>`
  );
/** Little shapes scattered in a spiral, the same way every time */
const scatter = (n: number, start: number, step: number, draw: (x: number, y: number, turn: number, i: number) => string) =>
  Array.from({ length: n }, (_, i) => {
    const a = i * 2.39996;
    const r = start + step * Math.sqrt(i);
    return draw(+(120 + Math.cos(a) * r).toFixed(1), +(120 + Math.sin(a) * r).toFixed(1), (i * 47) % 180, i);
  }).join("");
const leaf = (x: number, y: number, turn: number, size = 1) =>
  `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" d="M-9 0Q0-7 9 0 0 7-9 0z" fill="#4f9a53"/><path transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" d="M-8 0H8" stroke="#2f6f3a" stroke-width="1"/>`;

const cube = (x: number, y: number, turn: number) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-19" y="-16" width="38" height="36" rx="8" fill="#9c3413"/><rect x="-19" y="-19" width="38" height="35" rx="8" fill="#e8772c"/><path d="M-12-13l24 22M-15 0l14 13M2-17l14 13" stroke="#7a2609" stroke-width="3.4" stroke-linecap="round" opacity=".8"/><path d="M-13-14h12" stroke="#ffc27d" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>`;
const tikka = svg(
  `<ellipse cx="127" cy="136" rx="98" ry="92" fill="#14172b" opacity=".18"/><circle cx="120" cy="120" r="97" fill="url(#p)"/><circle cx="120" cy="120" r="76" fill="#f4ede1"/>${cube(92, 84, -14)}<rect x="116" y="62" width="25" height="30" rx="7" transform="rotate(18 128 77)" fill="#5fa04a"/>${cube(160, 104, 12)}${cube(86, 134, 9)}<circle cx="125" cy="122" r="15" fill="none" stroke="#b04a78" stroke-width="5"/><circle cx="125" cy="122" r="8" fill="none" stroke="#d58aac" stroke-width="3.5"/>${cube(141, 158, -20)}<path d="M66 172a25 25 0 0 0 46 11z" fill="#f4d24c" stroke="#d9a81f" stroke-width="3"/>${leaf(110, 104, 30, 0.9)}${leaf(172, 142, -30, 0.9)}${leaf(110, 158, 80, 0.8)}`
);
const biryani = svg(
  `<ellipse cx="127" cy="138" rx="99" ry="93" fill="#14172b" opacity=".2"/><circle cx="120" cy="120" r="98" fill="#8a4a1c"/><circle cx="120" cy="120" r="98" fill="none" stroke="#c98547" stroke-width="6"/><circle cx="120" cy="120" r="84" fill="#e9b949"/>${scatter(150, 4, 6.3, (x, y, turn, i) => `<rect x="${x - 7}" y="${y - 2}" width="14" height="4" rx="2" transform="rotate(${turn} ${x} ${y})" fill="${["#fff6dd", "#f3c65a", "#fbe3a0", "#e89c2f"][i % 4]}"/>`)}<path d="M84 104c16-20 46-16 54 2 6 15-9 27-27 27-16 0-34-12-27-29z" fill="#8f3a14"/><path d="M91 104c12-13 32-12 40-1" stroke="#cf7a3c" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M138 142c11-13 34-9 38 4 3 12-9 20-21 19-12-1-25-9-17-23z" fill="#a4481c"/>${leaf(150, 84, 20)}${leaf(96, 158, -40)}${leaf(162, 116, 70, 0.8)}<ellipse cx="78" cy="138" rx="11" ry="8" fill="#fff" /><circle cx="78" cy="138" r="4.6" fill="#f2b52c"/>`
);
const bread = (x: number, y: number, turn: number) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M0-78C34-64 50-20 40 24 32 58-32 58-40 24-50-20-34-64 0-78z" fill="#b98444" transform="translate(4 7)"/><path d="M0-78C34-64 50-20 40 24 32 58-32 58-40 24-50-20-34-64 0-78z" fill="#f0cf92"/>${[[-14, -34, 7], [12, -46, 5], [18, -8, 8], [-22, 4, 6], [-2, 20, 9], [24, 26, 5], [-20, 32, 5], [2, -18, 4]].map(([a, b, r]) => `<ellipse cx="${a}" cy="${b}" rx="${r}" ry="${r * 0.75}" fill="#a4632a" opacity=".75"/>`).join("")}<path d="M-24-28C-14-50-2-60 4-62" stroke="#fdeecb" stroke-width="5" stroke-linecap="round" fill="none"/></g>`;
const naan = svg(
  `<rect x="24" y="34" width="192" height="180" rx="30" fill="#14172b" opacity=".18"/><rect x="20" y="26" width="196" height="180" rx="30" fill="#94602f"/><rect x="20" y="26" width="196" height="172" rx="30" fill="#b67b43"/><path d="M38 62h160M34 108h168M38 154h160" stroke="#a1682f" stroke-width="2.5" opacity=".8"/>${bread(88, 124, -16)}${bread(148, 122, 17)}<rect x="104" y="98" width="30" height="25" rx="6" transform="rotate(-9 119 110)" fill="#ffe98a"/>${leaf(94, 152, 30, 0.8)}${leaf(156, 92, -20, 0.8)}${leaf(142, 158, 60, 0.7)}`
);

const dish = (id: string, name: string, price: number, imageUrl: string, more: Partial<MenuItem> = {}): MenuItem => ({
  id,
  categoryId: "",
  name,
  price,
  imageUrl,
  description: null,
  isAvailable: true,
  isVeg: true,
  isSpicy: false,
  isBestseller: false,
  ...more,
});

export const SAMPLE_MENU: MenuItem[] = [
  dish("tikka", "Paneer Tikka", 240, tikka, { isBestseller: true }),
  dish("biryani", "Chicken Biryani", 290, biryani, { isVeg: false }),
  dish("naan", "Butter Naan", 50, naan),
];
