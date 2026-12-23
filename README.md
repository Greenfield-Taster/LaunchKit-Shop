# LaunchKit Shop

> **Run with `npx` (do not use `npm i` from the npm sidebar):**
> ```bash
> npx @greenfield-taster/launchkit-shop@latest
> ```
> *Note: The `npm i` box in the right sidebar is hardcoded by npmjs.com for all packages. Because LaunchKit Shop is an interactive project generator CLI (with 0 runtime dependencies), always launch it with `npx`.*

A command-line tool that scaffolds a clean, ready-to-run React 19 e-commerce storefront. Pick a project name and a single brand hex color — the CLI computes a complete SCSS + CSS custom-property palette with WCAG-compliant contrast, recolors the SVG favicon, configures store metadata, and installs dependencies automatically.

- **npm:** https://www.npmjs.com/package/@greenfield-taster/launchkit-shop
- **Sister package:** [`@greenfield-taster/launchkit-landing`](https://www.npmjs.com/package/@greenfield-taster/launchkit-landing) scaffolds modern one-page landing sites using the same color engine.

## Quick start

Interactive wizard:

```bash
npx @greenfield-taster/launchkit-shop@latest
```

Non-interactive CLI flags:

```bash
npx @greenfield-taster/launchkit-shop my-shop --brand "My Shop" --preset tokyo-night --git -y
```

Then start the dev server (single copyable command, also offered for 1-key clipboard copy at the end of the CLI):

```bash
cd my-shop && npm run dev
```

### CLI options

| Option | Description | Default |
|---|---|---|
| `<name>` or `--name <slug>` | Target folder and valid npm package slug | Prompted |
| `--brand "<Name>"` | Display brand name written to Header, Footer, `storeInfo.js`, `seoData.js`, and `index.html` | `<name>` |
| `-p, --preset <id>` | Built-in color scheme (`terracotta`, `violet`, `tokyo-night`, `ocean`, `emerald`, `solarized-sand`, `rose`, `colorblind`) | `terracotta` |
| `-c, --color <hex>` | Custom primary brand hex color (`#rgb` or `#rrggbb`) | `#a66e4a` |
| `--pm <npm\|pnpm\|yarn\|bun>` | Package manager used to install dependencies | Auto-detected |
| `--git` | Initialize a fresh Git repository in the generated folder | `false` |
| `--no-install` | Skip running package installation | `false` |
| `-y, --yes` | Run non-interactively using defaults for any omitted options | `false` |

All storefront UI copy, sample products, shipping presets, legal modals, and CLI prompts are written in clean English out of the box and live in plain, easy-to-edit files.

## What's new in 1.5.0

- **Visual color scheme picker with live 5-swatch previews** — pick from 8 designer & accessible color schemes (`Warm Terracotta`, `Royal Violet`, `Tokyo Night`, `Ocean Breeze`, `Nordic Emerald`, `Editorial Sand`, `Rose Studio`, and Okabe-Ito `Colorblind-Friendly`) with 5 ANSI truecolor swatches (`██ ██ ██ ██ ██`) rendered right beside each scheme name, or choose `Custom hex color...` to generate scales from any `#hex`.
- **Step-by-step install, Git & GitHub repository setup** — clear sequential `Yes / No` prompts ask whether to install dependencies now and whether to initialize Git. Choosing Git initializes `main` with an initial commit and lets you link your GitHub account, create a new Public or Private GitHub repository, and push automatically (via GitHub CLI `gh` or a Personal Access Token), or connect an existing remote URL.
- **Streamlined launch & clipboard step** — choose straight between starting the Vite dev server immediately (`Start dev server now`) or copying the combined `cd <project> && npm run dev` command to your clipboard and exiting cleanly.
- **100% English CLI & storefront** — every wizard prompt, status line, sample product, shipping preset, checkout flow, legal modal, and notification is written in clean English.
- **Polished, aligned CLI terminal UI** — uniform vertical guide rail, solid truecolor block swatches (`██`) for Primary, Secondary, and Neutral scales, quiet spinner-driven dependency installation, and ESLint 10 (zero deprecation warnings).
- **Instant zero-dependency `npx` startup** — the CLI package ships with `0` runtime dependencies so `npx @greenfield-taster/launchkit-shop@latest` launches immediately.
- **Lean zero-bloat dependency tree** — removed unused UI/OAuth packages (`@mui/material`, `@emotion/*`, `@react-oauth/google`, `prop-types`), shrinking `node_modules` by 50+ MB and speeding up scaffolding.
- **Upgraded CLI wizard** — non-interactive flags, ANSI truecolor palette preview in the terminal, WCAG contrast calculation for text on primary surfaces, automatic Cyrillic-to-slug transliteration, brand-tinted SVG favicon, and clean `.gitignore` + `README.md` generation.
- **Live search & richer catalog** — instant product search popover in the header, URL-synced `?q=` catalog search, removable active filter chips, and sorting by price, rating, discount, name, or newest.
- **End-to-end order lifecycle** — `Checkout` supports 4 shipping presets (Standard Ground, Express Courier, Parcel Locker, Store Pickup) with dynamic free-shipping calculation, persists placed orders via `OrdersProvider`, redirects to `/order-success/:orderId`, and syncs directly with `Profile` order history (including one-click reorder).
- **Product variants, reviews & recently viewed** — variant selector pills (color, size, kit), quantity stepper, one-click buy, interactive customer review form persisted in `localStorage`, breadcrumbs, and a recently viewed products carousel.
- **Toast notifications, demo OTP & API adapter** — clean `ToastProvider` replacing browser alerts, one-click demo OTP autofill banner in `SideAuthPanel`, lazy-loaded routes with skeletons, ESLint 9 flat config, and a plug-and-play `src/services/api.js` layer ready for `VITE_API_URL`.

## What you get

- **9 routes** with route-level code splitting (`React.lazy` + `Skeleton` fallbacks).
- **Complete color system** — primary scale `50–900`, complementary secondary scale `50–900`, brand-tinted neutrals `0–900`, WCAG-checked `$color-text-on-primary`, and `:root` CSS custom properties.
- **10 sample products** with categories, variants, specifications, prices, discounts, and reviews.
- **Cart & free-shipping bar** — animated side panel, variant-aware line items, live free-shipping progress bar, and promo codes (`SALE10`, `SAVE50`, `WELCOME`).
- **Wishlist & authentication** — `localStorage`-persisted wishlist and a two-step phone OTP + Google sign-in flow with an optional demo OTP helper.
- **Clean BEM SCSS architecture** — 170+ design tokens, zero inline styles, `prefers-reduced-motion` support, focus trapping, and keyboard navigation.

### Routes

| Route | Page | Overview |
|---|---|---|
| `/` | Home | Hero banner, popular products carousel, store benefits, recently viewed |
| `/catalog` | Catalog | Search bar, active filter chips, category/price/stock filters, sorting, pagination (all synced to URL) |
| `/product/:id` | Product | Breadcrumbs, swipe/keyboard gallery, variant & quantity selectors, 1-click buy, specs, interactive reviews, similar & recently viewed products |
| `/checkout` | Checkout | Contact form, delivery method cards & dynamic shipping fee, payment options, order summary |
| `/order-success/:orderId` | OrderSuccess | Order confirmation summary with delivery, payment, and line-item breakdown |
| `/wishlist` | Wishlist | Saved products grid with confirmation modal |
| `/contacts` | Contacts | Validated contact form, store contact details, social links, FAQ accordion |
| `/profile` | Profile | Editable customer profile and live order history with one-click reorder |
| `*` | NotFound | Custom 404 page |

## How the palette is generated

`cli/palette.js` converts the chosen hex color to HSL, computes three harmonious scales plus WCAG text contrast, and writes them into `src/styles/_variables.scss`:

- **Primary (`$brand-primary-50` – `900`)** — ten steps preserving your brand hue across lightness and saturation; step `500` is your exact normalized hex color.
- **Secondary (`$brand-secondary-50` – `900`)** — ten steps on the complementary hue (`hue + 180°`).
- **Neutrals (`$neutral-0` – `900`)** — pure white plus ten greys carrying a subtle hint (up to `8%`) of the brand's saturation.
- **Contrast (`$color-text-on-primary`)** — automatically picks crisp white or dark neutral text based on WCAG relative luminance so bright brand colors remain readable.

## Tech stack

| Layer | Technology |
|---|---|
| UI | React 19 |
| Bundler | Vite 7 |
| Routing | React Router 7 |
| Styling | SCSS design tokens + CSS custom properties |
| Icons | Lucide React |
| Linting | ESLint 10 (flat config, included in generated apps) |

## Generated project structure

```text
my-shop/
├── public/
│   ├── favicon.svg              # auto-tinted to your brand color
│   ├── image-placeholder.png
│   └── image-placeholder-2.png
├── src/
│   ├── components/
│   │   ├── Carousel/            # drag & touch product carousel
│   │   ├── Cart/                # side cart panel & free-shipping bar
│   │   ├── CatalogFilters/      # filter drawer & price range inputs
│   │   ├── ConfirmModal/        # accessible confirmation dialog
│   │   ├── CustomSelect/        # custom dropdown select
│   │   ├── ErrorBoundary/       # UI error boundary
│   │   ├── FAQ/                 # accordion component
│   │   ├── LegalModal/          # terms & privacy modal
│   │   ├── ProductCard/         # catalog product card
│   │   ├── ProductGallery/      # swipe & keyboard gallery
│   │   ├── SideAuthPanel/       # phone OTP & Google sign-in drawer
│   │   ├── Skeleton/            # route & card loading skeletons
│   │   └── WishlistButton/      # wishlist heart toggle
│   ├── contexts/                # Auth, Cart, Orders, Toast, Wishlist providers
│   ├── data/                    # products.json, categories.json, reviews.json, faqData.js
│   ├── hooks/                   # useAuth, useCart, useOrders, useToast, useWishlist, usePageMeta, ...
│   ├── layout/                  # Header (with live search), Footer, Layout
│   ├── pages/                   # Home, Catalog, Product, Checkout, OrderSuccess, Wishlist, Contacts, Profile, NotFound
│   ├── services/
│   │   └── api.js               # local JSON + localStorage adapter with optional VITE_API_URL support
│   ├── styles/                  # _variables.scss, main.scss, layout & page SCSS
│   └── utils/                   # storeInfo.js, seoData.js, ScrollToTop.jsx
├── .env.example
├── .gitignore
├── eslint.config.js
├── index.html
├── package.json
└── vite.config.js
```

## Customizing a generated store

- **Store name, phones, schedule & socials:** `src/utils/storeInfo.js`
- **SEO titles & base URL:** `src/utils/seoData.js`
- **Products & variants:** `src/data/products.json` (add an optional `variants: [{ name, options }]` array to any product)
- **External backend API:** set `VITE_API_URL` in `.env` (see `.env.example`), plus `VITE_FREE_SHIPPING_THRESHOLD` and `VITE_DEMO_AUTH`
- **Palette & design tokens:** `src/styles/_variables.scss`

## Working on the template repository

```bash
git clone https://github.com/Greenfield-Taster/LaunchKit-Shop.git
cd LaunchKit-Shop
npm install
npm run dev      # run the storefront locally
npm run lint     # check code quality with ESLint 9
npm test         # run Vitest unit & CLI scaffolding smoke tests
npm run build    # verify production bundle
npm run create   # test the interactive CLI wizard locally
```

## Requirements

- Node.js 18 or newer
- npm 9 or newer (or pnpm / yarn / bun)

## License

[MIT](LICENSE)
