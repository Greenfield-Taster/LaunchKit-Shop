import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Truck, RefreshCw, Headphones } from "lucide-react";
import Carousel from "../components/Carousel/Carousel";
import usePageMeta from "../hooks/usePageMeta";
import { SEO } from "../utils/seoData";
import { getProductsSync, getRecentlyViewedProducts } from "../services/api";
import "../styles/pages/_home.scss";

const BENEFITS = [
  {
    id: 1,
    title: "Fast Shipping",
    description: "1–3 business days nationwide",
    icon: Truck,
  },
  {
    id: 2,
    title: "Quality Guarantee",
    description: "Carefully inspected products",
    icon: ShieldCheck,
  },
  {
    id: 3,
    title: "24/7 Support",
    description: "Friendly help whenever you need it",
    icon: Headphones,
  },
  {
    id: 4,
    title: "30-Day Returns",
    description: "Hassle-free returns and exchanges",
    icon: RefreshCw,
  },
];

const Home = () => {
  usePageMeta(SEO.home);

  const products = useMemo(() => getProductsSync(), []);
  const recentlyViewed = useMemo(() => getRecentlyViewedProducts(), []);

  const popularProducts = useMemo(
    () =>
      products.filter((p) =>
        Array.isArray(p.category)
          ? p.category.includes("popular")
          : p.category === "popular",
      ),
    [products],
  );

  return (
    <div className="home">
      <section className="hero">
        <div className="container">
          <div className="hero__content">
            <div className="hero__left">
              <div className="hero__text">
                <h1 className="hero__title">
                  Everyday essentials, thoughtfully crafted
                </h1>
                <p className="hero__subtitle">
                  Discover quality products at fair prices, backed by fast
                  shipping and a full manufacturer warranty on every order.
                </p>
              </div>
              <div className="hero__buttons">
                <Link
                  to="/catalog"
                  className="hero__button hero__button--primary"
                >
                  Shop Catalog
                </Link>
                <Link
                  to="/contacts"
                  className="hero__button hero__button--secondary"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {popularProducts.length > 0 && (
        <section className="popular">
          <Carousel products={popularProducts} title="Popular Products" />
        </section>
      )}

      <section className="benefits">
        <div className="container">
          <h2 className="section-title">Why Shop With Us</h2>
          <div className="benefits__grid">
            {BENEFITS.map((benefit) => {
              const IconComponent = benefit.icon;
              return (
                <div key={benefit.id} className="benefit-card">
                  <div className="benefit-card__icon">
                    <IconComponent size={32} strokeWidth={2} />
                  </div>
                  <div className="benefit-card__content">
                    <h3 className="benefit-card__title">{benefit.title}</h3>
                    <p className="benefit-card__description">
                      {benefit.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {recentlyViewed.length > 0 && (
        <section className="popular">
          <Carousel products={recentlyViewed} title="Recently Viewed" />
        </section>
      )}
    </div>
  );
};

export default Home;
