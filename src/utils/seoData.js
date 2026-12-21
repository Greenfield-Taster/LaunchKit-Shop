export const SITE_NAME = "My Shop";
export const BASE_URL = "https://myshop.com.ua";
export const DEFAULT_DESCRIPTION = "Ваш надійний інтернет-магазин якісних товарів з доставкою по всій Україні";
export const DEFAULT_OG_IMAGE = "/image-placeholder.png";

export const SEO = {
  home: {
    title: "Інтернет-магазин",
    description: DEFAULT_DESCRIPTION,
  },
  catalog: {
    title: "Каталог товарів",
    description: "Каталог товарів з фільтрами, пошуком та швидкою доставкою",
  },
  contacts: {
    title: "Контакти",
    description: "Зв'яжіться з нами — контакти, графік роботи та часті питання",
  },
  checkout: {
    title: "Оформлення замовлення",
    description: "Швидке та зручне оформлення замовлення з доставкою по Україні",
    noindex: true,
  },
  orderSuccess: {
    title: "Замовлення оформлено",
    description: "Дякуємо за ваше замовлення",
    noindex: true,
  },
  wishlist: {
    title: "Список бажань",
    description: "Збережені товари у вашому списку бажань",
  },
  profile: {
    title: "Особистий кабінет",
    description: "Профіль покупця та історія замовлень",
    noindex: true,
  },
  faq: {
    title: "Часті питання",
    description: "Відповіді на часті питання про доставку, оплату та повернення",
  },
  notFound: {
    title: "404 — Сторінку не знайдено",
    description: "Запитану сторінку не знайдено",
    noindex: true,
  },
};
