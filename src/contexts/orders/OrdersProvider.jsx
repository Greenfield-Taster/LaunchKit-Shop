import { useState, useEffect, useCallback, useMemo } from "react";
import { OrdersContext } from "./OrdersContext";

const ORDERS_STORAGE_KEY = "shop_orders";

const INITIAL_DEMO_ORDERS = [
  {
    id: "ORD-2026-001",
    date: "2026-03-01",
    subtotal: 4800,
    discount: 0,
    shippingCost: 0,
    total: 4800,
    status: "delivered",
    items: [
      {
        id: 1,
        name: "Товар Преміум",
        quantity: 2,
        price: 2400,
        total: 4800,
        image: "/image-placeholder.png",
      },
    ],
    deliveryMethod: "Нова Пошта",
    deliveryAddress: "м. Київ, Відділення №12",
    paymentMethod: "Картка онлайн",
  },
  {
    id: "ORD-2026-002",
    date: "2026-02-20",
    subtotal: 1200,
    discount: 0,
    shippingCost: 80,
    total: 1280,
    status: "shipping",
    items: [
      {
        id: 2,
        name: "Товар Класик",
        quantity: 1,
        price: 1200,
        total: 1200,
        image: "/image-placeholder.png",
      },
    ],
    deliveryMethod: "Нова Пошта",
    deliveryAddress: "м. Львів, Поштомат №4025",
    paymentMethod: "Оплата при отриманні",
  },
];

const loadOrders = () => {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return INITIAL_DEMO_ORDERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_DEMO_ORDERS;
  } catch {
    return INITIAL_DEMO_ORDERS;
  }
};

export const OrdersProvider = ({ children }) => {
  const [orders, setOrders] = useState(loadOrders);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {}
  }, [orders]);

  const createOrder = useCallback(
    ({
      items,
      subtotal,
      discount = 0,
      shippingCost = 0,
      total,
      contact,
      deliveryMethod,
      deliveryAddress,
      paymentMethod,
      promoCode = null,
    }) => {
      const year = new Date().getFullYear();
      const seq = String(Math.floor(100 + Math.random() * 900));
      const newOrder = {
        id: `ORD-${year}-${seq}`,
        date: new Date().toISOString(),
        status: "confirmed",
        subtotal,
        discount,
        shippingCost,
        total,
        promoCode,
        contact,
        deliveryMethod,
        deliveryAddress,
        paymentMethod,
        items: items.map((item) => ({
          id: item.id,
          name: item.title || item.name,
          variant: item.variant || null,
          quantity: item.qty || item.quantity || 1,
          price: item.price,
          total: item.price * (item.qty || item.quantity || 1),
          image: item.image || "/image-placeholder.png",
        })),
      };

      setOrders((prev) => [newOrder, ...prev]);
      return newOrder;
    },
    [],
  );

  const getOrderById = useCallback(
    (orderId) => orders.find((o) => o.id === orderId) || null,
    [orders],
  );

  const value = useMemo(
    () => ({
      orders,
      createOrder,
      getOrderById,
    }),
    [orders, createOrder, getOrderById],
  );

  return (
    <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
  );
};
