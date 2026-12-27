/** One CSV cell. A name like "=1+1" gets a quote in front so Excel shows it instead of running it. */
const cell = (value: string | number) => {
  const text = typeof value === "string" && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Rows to a CSV file that Excel opens in the right alphabet (₹, हिन्दी, मराठी). */
export const csvFile = (name: string, rows: (string | number)[][]) =>
  new Response("\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.csv"`,
      "Cache-Control": "no-store",
    },
  });
