// The one place a bill is added up, so the guest's cart, the kitchen order and the
// printed bill always agree. No database code: screens import it too.

export const round2 = (n: number) => Math.round(n * 100) / 100;

export function totalsFor(items: { price: number; quantity: number }[], taxRate: number) {
  const subtotal = round2(items.reduce((sum, i) => sum + i.price * i.quantity, 0));
  const tax = round2((subtotal * taxRate) / 100);
  return { subtotal, tax, totalAmount: round2(subtotal + tax) };
}

/** Running bill for a table: every order that isn't cancelled (they're all on it from the moment they're placed). */
export function billFor(orders: { subtotal: number; tax: number; totalAmount: number }[]) {
  return {
    subtotal: round2(orders.reduce((s, o) => s + o.subtotal, 0)),
    tax: round2(orders.reduce((s, o) => s + o.tax, 0)),
    total: round2(orders.reduce((s, o) => s + o.totalAmount, 0)),
  };
}
