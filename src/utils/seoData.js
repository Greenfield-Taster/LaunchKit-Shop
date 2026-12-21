export const SITE_NAME = "My Shop";
export const BASE_URL = "https://myshop.com";
export const DEFAULT_DESCRIPTION = "Quality products with fast nationwide shipping and a satisfaction guarantee.";
export const DEFAULT_OG_IMAGE = "/image-placeholder.png";

export const SEO = {
  home: {
    title: "Online Store",
    description: DEFAULT_DESCRIPTION,
  },
  catalog: {
    title: "Catalog",
    description: "Browse our full product catalog with search, filters, and fast shipping.",
  },
  contacts: {
    title: "Contact Us",
    description: "Get in touch with our team — contact details, business hours, and FAQs.",
  },
  checkout: {
    title: "Checkout",
    description: "Fast and secure order checkout.",
    noindex: true,
  },
  orderSuccess: {
    title: "Order Confirmed",
    description: "Thank you for your order.",
    noindex: true,
  },
  wishlist: {
    title: "Wishlist",
    description: "Products saved to your wishlist.",
  },
  profile: {
    title: "My Account",
    description: "Manage your profile details and view order history.",
    noindex: true,
  },
  faq: {
    title: "FAQ",
    description: "Frequently asked questions about shipping, payments, and returns.",
  },
  notFound: {
    title: "404 — Page Not Found",
    description: "The requested page could not be found.",
    noindex: true,
  },
};
