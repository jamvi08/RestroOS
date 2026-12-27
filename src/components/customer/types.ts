export type Category = { id: string; name: string };

export type MenuItem = {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
  isVeg: boolean;
  isSpicy: boolean;
  isBestseller: boolean;
};

export type MenuRestaurant = {
  name: string;
  logo: string | null;
  currency: string;
  taxRate: number;
  /** Ask for a WhatsApp number on this menu: OFF, OPTIONAL (can skip) or REQUIRED (before ordering) */
  customerOtp: "OFF" | "OPTIONAL" | "REQUIRED";
};

export type CartItem = { menuItem: MenuItem; quantity: number; note: string };

export type RequestType = "CALL_WAITER" | "WATER" | "BILL";
export type OrderStatus = "RECEIVED" | "PREPARING" | "READY" | "SERVED";

/** GET /api/public/table: what this phone may know about its table. */
export type TableStatus = {
  /** FREE: nobody owns the table yet (ordering claims it). OWNER: this phone. TAKEN: another phone. */
  access: "FREE" | "OWNER" | "TAKEN";
  paid: { canRate: boolean } | null;
  /** This phone verified a WhatsApp number here (masked), so the e-bill goes there */
  customer: { phone: string } | null;
  orders: {
    id: string;
    status: OrderStatus;
    total: number;
    items: { id: string; name: string; quantity: number; price: number; isVeg: boolean; specialInstructions: string | null }[];
  }[];
  requests: { id: string; type: RequestType; status: "OPEN" | "ACKNOWLEDGED" }[];
  bill: { subtotal: number; tax: number; total: number; taxRate: number } | null;
};
