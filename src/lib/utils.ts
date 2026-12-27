export { cn } from "cn"

/** ₹220, ₹1,250 or ₹99.50 — whole rupees drop the decimals. */
export function formatPrice(amount: number, currency = "₹") {
  const value = Number.isInteger(amount)
    ? amount.toLocaleString("en-IN")
    : amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return `${currency}${value}`
}

/** A count with Indian commas: 940, 2,280, 1,24,500. */
export const commas = (n: number) => n.toLocaleString("en-IN")

/** Short money for the dot-printed numbers: ₹18,400, ₹1.24L, ₹3.20Cr. */
export function dotMoney(amount: number, currency = "₹") {
  const value = Math.round(amount)
  if (value < 1e5) return `${currency}${value.toLocaleString("en-IN")}`
  const [size, unit] = value < 1e7 ? [1e5, "L"] : [1e7, "Cr"]
  const x = value / Number(size)
  return `${currency}${x.toFixed(x < 10 ? 2 : 1)}${unit}`
}

/** The server's message from a failed request, or a fallback in the screen's language. */
export const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message) || fallback
