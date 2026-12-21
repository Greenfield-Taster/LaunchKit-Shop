import productsData from "../data/products.json";
import categoriesData from "../data/categories.json";
import reviewsData from "../data/reviews.json";

const API_BASE_URL = (import.meta.env?.VITE_API_URL || "").replace(/\/$/, "");
const CUSTOM_REVIEWS_KEY = "shop_custom_reviews";
const RECENTLY_VIEWED_KEY = "shop_recently_viewed";

function readStorageJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorageJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function getProductsSync() {
  return productsData;
}

export function getCategoriesSync() {
  return categoriesData;
}

export async function fetchProducts() {
  if (API_BASE_URL) {
    const res = await fetch(`${API_BASE_URL}/products`);
    if (!res.ok) throw new Error("Failed to fetch products");
    return res.json();
  }
  return productsData;
}

export async function fetchCategories() {
  if (API_BASE_URL) {
    const res = await fetch(`${API_BASE_URL}/categories`);
    if (!res.ok) throw new Error("Failed to fetch categories");
    return res.json();
  }
  return categoriesData;
}

export function getProductReviews(productId) {
  const numericId = Number(productId);
  const custom = readStorageJson(CUSTOM_REVIEWS_KEY, []);
  const customForProduct = Array.isArray(custom)
    ? custom.filter((r) => Number(r.productId) === numericId)
    : [];
  const baseForProduct = reviewsData.filter(
    (r) => Number(r.productId) === numericId,
  );
  return [...customForProduct, ...baseForProduct];
}

export function addProductReview({ productId, author, rating, comment }) {
  const newReview = {
    id: `rev-${Date.now()}`,
    productId: Number(productId),
    author: author.trim(),
    rating: Math.min(5, Math.max(1, Number(rating) || 5)),
    date: new Date().toISOString().slice(0, 10),
    comment: comment.trim(),
  };

  const existing = readStorageJson(CUSTOM_REVIEWS_KEY, []);
  const next = [newReview, ...(Array.isArray(existing) ? existing : [])];
  writeStorageJson(CUSTOM_REVIEWS_KEY, next);
  return newReview;
}

export function trackRecentlyViewed(productId, maxItems = 8) {
  const numericId = Number(productId);
  if (!numericId) return;
  const current = readStorageJson(RECENTLY_VIEWED_KEY, []);
  const filtered = (Array.isArray(current) ? current : []).filter(
    (id) => Number(id) !== numericId,
  );
  writeStorageJson(RECENTLY_VIEWED_KEY, [numericId, ...filtered].slice(0, maxItems));
}

export function getRecentlyViewedProducts(excludeProductId = null) {
  const ids = readStorageJson(RECENTLY_VIEWED_KEY, []);
  if (!Array.isArray(ids) || ids.length === 0) return [];

  return ids
    .filter((id) => Number(id) !== Number(excludeProductId))
    .map((id) => productsData.find((p) => p.id === Number(id)))
    .filter(Boolean);
}
