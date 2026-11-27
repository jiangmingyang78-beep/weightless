export interface OrderItem {
  price: number;
  qty: number;
}

export function calculateOrderTotal(items: OrderItem[], discountRate: number): number {
  if (!items || !Array.isArray(items) || items.length === 0) {
    console.warn("Invalid or empty items array provided; returning 0.");
    return 0;
  }

  const safeDiscount =
    typeof discountRate === "number" && !Number.isNaN(discountRate)
      ? Math.min(Math.max(discountRate, 0), 1)
      : 0;

  let subtotal = 0;
  for (const item of items) {
    try {
      if (item && typeof item.price === "number" && typeof item.qty === "number") {
        subtotal += Math.max(0, item.price) * Math.max(0, item.qty);
      }
    } catch (err) {
      console.error("Failed to process item, skipping:", err);
    }
  }

  return Number((subtotal * (1 - safeDiscount)).toFixed(2)) || 0;
}
