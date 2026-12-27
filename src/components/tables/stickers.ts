/** QR stickers for the tables: a sheet to print, or one picture to download. */

export type Sticker = { title: string; svg: string };

const INK = "#14172b";
const GOLD = "#f7c948";
const safe = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Opens a print window with six stickers to an A4 page. Call it straight from a tap, or the browser blocks the window. */
export function printStickers(stickers: Sticker[], restaurant: string, line: string) {
  const page = window.open("", "_blank");
  if (!page) return;
  page.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${safe(restaurant)}</title><style>
    @page { size: A4; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { margin: 0; font-family: "Schibsted Grotesk", system-ui, "Noto Sans Devanagari", sans-serif; color: ${INK}; }
    main { display: grid; grid-template-columns: repeat(2, 90mm); gap: 4mm 8mm; justify-content: center; }
    article { width: 90mm; height: 88mm; border-radius: 6mm; overflow: hidden; border: 0.4mm solid ${INK}; display: flex; flex-direction: column; align-items: center; break-inside: avoid; }
    header { width: 100%; background: ${INK}; color: #fff; text-align: center; padding: 2.6mm 5mm; font-size: 4.2mm; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    svg { width: 52mm; height: 52mm; margin-top: 3mm; }
    h1 { margin: 1mm 0 0; font-size: 7.6mm; line-height: 1.15; letter-spacing: -0.02em; }
    p { margin: 1mm 0 0; font-size: 3.8mm; background: ${GOLD}; padding: 0.7mm 3.4mm; border-radius: 9mm; font-weight: 600; }
  </style></head><body><main>${stickers
    .map((s) => `<article><header>${safe(restaurant)}</header>${s.svg}<h1>${safe(s.title)}</h1><p>${safe(line)}</p></article>`)
    .join("")}</main></body></html>`);
  page.document.close();
  // Close our window afterwards, but only once the print dialog is done with it
  page.addEventListener("afterprint", () => page.close());
  page.focus();
  page.setTimeout(() => page.print(), 150);
}

/** One sticker as a 1200 px picture. */
export async function downloadSticker(sticker: Sticker, restaurant: string, line: string, fileName: string) {
  const W = 1200;
  const H = 1500;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  if (!c) return;
  const font = getComputedStyle(document.body).fontFamily;

  const qr = new Image();
  const xml = sticker.svg.includes("xmlns=") ? sticker.svg : sticker.svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  qr.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  await qr.decode();

  c.fillStyle = "#fff";
  c.fillRect(0, 0, W, H);
  c.fillStyle = INK;
  c.fillRect(0, 0, W, 170);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#fff";
  c.font = `600 64px ${font}`;
  c.fillText(restaurant, W / 2, 88, W - 120);
  c.imageSmoothingEnabled = false;
  c.drawImage(qr, 150, 215, 900, 900);
  c.fillStyle = INK;
  c.font = `700 128px ${font}`;
  c.fillText(sticker.title, W / 2, 1205, W - 120);
  c.font = `600 60px ${font}`;
  const width = Math.min(W - 160, c.measureText(line).width + 110);
  c.fillStyle = GOLD;
  c.beginPath();
  c.roundRect((W - width) / 2, 1310, width, 110, 55);
  c.fill();
  c.fillStyle = INK;
  c.fillText(line, W / 2, 1367, width - 60);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = fileName;
  link.click();
}
