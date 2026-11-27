export interface OrderItem {
  price: number;
  qty: number;
}

export function calculateOrderTotal(items: OrderItem[], discountRate: number): number {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  return Number((subtotal * (1 - discountRate)).toFixed(2));
}
