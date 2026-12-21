import { useState, useEffect, useCallback, useMemo } from "react";
import { CartContext } from "./CartContext";

const CART_STORAGE_KEY = "cart";
const PROMO_STORAGE_KEY = "cart_promo";

export const FREE_SHIPPING_THRESHOLD =
  Number(import.meta.env?.VITE_FREE_SHIPPING_THRESHOLD) || 2500;

export const PROMO_CODES = {
  SALE10: { discount: 10, type: "percentage" },
  SAVE50: { discount: 50, type: "fixed" },
  WELCOME: { discount: 15, type: "percentage" },
};

export const buildCartKey = (id, variant) =>
  variant ? `${id}::${variant}` : String(id);

const loadFromStorage = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

const normalizeStoredItems = (rawItems) => {
  if (!Array.isArray(rawItems)) return [];
  return rawItems.map((item) => ({
    ...item,
    cartKey: item.cartKey || buildCartKey(item.id, item.variant),
  }));
};

export const CartProvider = ({ children, currency = "₴" }) => {
  const [items, setItems] = useState(() =>
    normalizeStoredItems(loadFromStorage(CART_STORAGE_KEY, [])),
  );
  const [promoCode, setPromoCode] = useState(() =>
    loadFromStorage(PROMO_STORAGE_KEY, null),
  );

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items]);

  useEffect(() => {
    try {
      if (promoCode) {
        localStorage.setItem(PROMO_STORAGE_KEY, JSON.stringify(promoCode));
      } else {
        localStorage.removeItem(PROMO_STORAGE_KEY);
      }
    } catch {}
  }, [promoCode]);

  const addItem = useCallback((item) => {
    const addQty = Math.max(1, Number(item.qty) || 1);
    const key = item.cartKey || buildCartKey(item.id, item.variant);

    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (i) => (i.cartKey || buildCartKey(i.id, i.variant)) === key,
      );
      if (existingIndex > -1) {
        return prev.map((existing, idx) =>
          idx === existingIndex
            ? { ...existing, qty: existing.qty + addQty }
            : existing,
        );
      }
      return [...prev, { ...item, cartKey: key, qty: addQty }];
    });
  }, []);

  const matchesTarget = (item, targetKeyOrId) =>
    item.cartKey === String(targetKeyOrId) || item.id === targetKeyOrId;

  const updateQty = useCallback((keyOrId, qty) => {
    const parsedQty = Number(qty);
    if (parsedQty < 1) {
      setItems((prev) => prev.filter((item) => !matchesTarget(item, keyOrId)));
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        matchesTarget(item, keyOrId)
          ? { ...item, qty: Math.max(1, parsedQty) }
          : item,
      ),
    );
  }, []);

  const removeItem = useCallback((keyOrId) => {
    setItems((prev) => prev.filter((item) => !matchesTarget(item, keyOrId)));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setPromoCode(null);
  }, []);

  const applyPromoCode = useCallback(async (code) => {
    const normalized = String(code || "").trim().toUpperCase();
    const promo = PROMO_CODES[normalized];

    if (promo) {
      setPromoCode({
        code: normalized,
        discount: promo.discount,
        type: promo.type,
      });
      return { success: true, message: `Промокод ${normalized} застосовано!` };
    }

    return {
      success: false,
      message: "Невірний промокод. Спробуйте SALE10, SAVE50 або WELCOME.",
    };
  }, []);

  const removePromoCode = useCallback(() => {
    setPromoCode(null);
  }, []);

  const totals = useMemo(() => {
    const subtotal = items.reduce(
      (sum, item) => sum + item.price * item.qty,
      0,
    );
    let discount = 0;
    if (promoCode) {
      if (promoCode.type === "percentage") {
        discount = Math.round((subtotal * promoCode.discount) / 100);
      } else {
        discount = promoCode.discount;
      }
    }
    const total = Math.max(0, subtotal - discount);
    const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - total);
    const freeShippingProgress = Math.min(
      100,
      Math.round((total / FREE_SHIPPING_THRESHOLD) * 100),
    );

    return {
      subtotal,
      discount,
      total,
      itemsCount: items.reduce((sum, item) => sum + item.qty, 0),
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      freeShippingRemaining,
      freeShippingProgress,
      hasFreeShipping: total >= FREE_SHIPPING_THRESHOLD && items.length > 0,
    };
  }, [items, promoCode]);

  const value = useMemo(
    () => ({
      items,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      totals,
      currency,
      promoCode,
      applyPromoCode,
      removePromoCode,
    }),
    [
      items,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      totals,
      currency,
      promoCode,
      applyPromoCode,
      removePromoCode,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
