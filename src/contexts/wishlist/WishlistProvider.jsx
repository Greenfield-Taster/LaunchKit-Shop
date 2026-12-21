import { useState, useEffect, useCallback, useMemo } from "react";
import { WishlistContext } from "./WishlistContext";

const STORAGE_KEY = "wishlist";

const loadWishlist = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const WishlistProvider = ({ children }) => {
  const [wishlist, setWishlist] = useState(loadWishlist);
  const [toggleStates, setToggleStates] = useState({});

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlist));
    } catch {}
  }, [wishlist]);

  const isInWishlist = useCallback(
    (productId) => wishlist.some((item) => item.id === productId),
    [wishlist],
  );

  const toggleWishlist = useCallback(async (product) => {
    const productId = product.id;
    setToggleStates((prev) => ({ ...prev, [productId]: "toggling" }));

    try {
      await new Promise((resolve) => setTimeout(resolve, 150));

      let added = false;
      setWishlist((prevWishlist) => {
        const isAlreadyInWishlist = prevWishlist.some(
          (item) => item.id === productId,
        );
        if (isAlreadyInWishlist) {
          added = false;
          return prevWishlist.filter((item) => item.id !== productId);
        }
        added = true;
        return [...prevWishlist, { ...product }];
      });

      setToggleStates((prev) => ({ ...prev, [productId]: "idle" }));
      return { added };
    } catch (error) {
      console.error("Error toggling wishlist:", error);
      setToggleStates((prev) => ({ ...prev, [productId]: "idle" }));
      return { added: false, error };
    }
  }, []);

  const removeFromWishlist = useCallback((productId) => {
    setWishlist((prevWishlist) =>
      prevWishlist.filter((item) => item.id !== productId),
    );
  }, []);

  const clearWishlist = useCallback(() => {
    setWishlist([]);
  }, []);

  const value = useMemo(
    () => ({
      wishlist,
      isInWishlist,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      toggleStates,
    }),
    [
      wishlist,
      isInWishlist,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      toggleStates,
    ],
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
};
