import { useParams, useNavigate, Link } from "react-router-dom";
import { useState, useMemo, useEffect } from "react";
import {
  Star,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Minus,
  Plus,
  Zap,
} from "lucide-react";
import { useCart } from "../hooks/useCart";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import ProductGallery from "../components/ProductGallery/ProductGallery";
import WishlistButton from "../components/WishlistButton/WishlistButton";
import Carousel from "../components/Carousel/Carousel";
import usePageMeta from "../hooks/usePageMeta";
import { SEO } from "../utils/seoData";
import {
  getProductsSync,
  getProductReviews,
  addProductReview,
  trackRecentlyViewed,
  getRecentlyViewedProducts,
} from "../services/api";
import "../styles/pages/_product.scss";

const buildInitialVariants = (product) => {
  const initial = {};
  if (Array.isArray(product?.variants)) {
    product.variants.forEach((v) => {
      if (v.options?.length > 0) {
        initial[v.name] = v.options[0];
      }
    });
  }
  return initial;
};

const Product = () => {
  const { id } = useParams();
  return <ProductView key={id} id={id} />;
};

const ProductView = ({ id }) => {
  const navigate = useNavigate();
  const { addItem, currency } = useCart();
  const { user } = useAuth();
  const toast = useToast();

  const products = useMemo(() => getProductsSync(), []);
  const numericId = Number(id);

  const product = useMemo(
    () => products.find((p) => p.id === numericId),
    [products, numericId],
  );

  const [reviewsVersion, setReviewsVersion] = useState(0);
  const productReviews = useMemo(
    () => (product ? getProductReviews(product.id) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [product, reviewsVersion],
  );

  const [selectedVariants, setSelectedVariants] = useState(() =>
    buildInitialVariants(product),
  );
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState("description");
  const [isAdded, setIsAdded] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  const [reviewForm, setReviewForm] = useState({
    author: user?.name || "",
    rating: 5,
    comment: "",
  });
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    if (product) {
      trackRecentlyViewed(product.id);
    }
  }, [product]);

  const recentlyViewed = useMemo(
    () => (product ? getRecentlyViewedProducts(product.id) : []),
    [product],
  );

  const similarProducts = useMemo(() => {
    if (!product) return [];
    const category = Array.isArray(product.category)
      ? product.category[0]
      : product.category;
    return products
      .filter((p) => p.id !== product.id)
      .filter((p) => {
        const pCat = Array.isArray(p.category) ? p.category : [p.category];
        return pCat.includes(category);
      })
      .slice(0, 8);
  }, [products, product]);

  const averageRating = useMemo(() => {
    if (productReviews.length === 0) return product?.rating || 0;
    const sum = productReviews.reduce((acc, r) => acc + r.rating, 0);
    return Number((sum / productReviews.length).toFixed(1));
  }, [productReviews, product]);

  usePageMeta({
    title: product ? product.name : SEO.notFound.title,
    description: product
      ? `${product.name} — ${currency}${product.price}. Fast nationwide shipping.`
      : "",
  });

  if (!product) {
    return (
      <div className="product-not-found">
        <div className="container">
          <h2>Product not found</h2>
          <p>The item you are looking for does not exist or has been removed.</p>
          <Link to="/catalog" className="btnProd btnProd--primary btnProd--large">
            Back to Catalog
          </Link>
        </div>
      </div>
    );
  }

  const discountPercent =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(
          ((product.oldPrice - product.price) / product.oldPrice) * 100,
        )
      : 0;

  const formattedVariant = Object.entries(selectedVariants)
    .map(([k, v]) => `${k}: ${v}`)
    .join(", ");

  const buildCartPayload = () => ({
    id: product.id,
    title: product.name,
    variant: formattedVariant || undefined,
    price: product.price,
    image: product.image,
    qty,
  });

  const handleAddToCart = () => {
    addItem(buildCartPayload());
    toast?.success(
      `"${product.name}"${formattedVariant ? ` (${formattedVariant})` : ""} added to cart`,
    );
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1800);
  };

  const handleQuickBuy = () => {
    addItem(buildCartPayload());
    navigate("/checkout");
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    setReviewError("");

    if (!reviewForm.author.trim()) {
      setReviewError("Please enter your name");
      return;
    }
    if (reviewForm.comment.trim().length < 5) {
      setReviewError("Review comment must be at least 5 characters");
      return;
    }

    addProductReview({
      productId: product.id,
      author: reviewForm.author,
      rating: reviewForm.rating,
      comment: reviewForm.comment,
    });
    setReviewsVersion((v) => v + 1);
    setReviewForm((prev) => ({ ...prev, comment: "", rating: 5 }));
    toast?.success("Thank you! Your review has been posted.");
  };

  const renderStars = (rating, size = 18) =>
    [...Array(5)].map((_, i) => (
      <Star
        key={i}
        size={size}
        className={`rating-star ${
          i < Math.round(rating) ? "rating-star--filled" : ""
        }`}
      />
    ));

  const visibleReviews = showAllReviews
    ? productReviews
    : productReviews.slice(0, 4);

  return (
    <div className="product-page">
      <div className="container">
        <nav aria-label="Breadcrumb" className="product-breadcrumbs">
          <Link to="/" className="product-breadcrumbs__link">
            Home
          </Link>
          <ChevronRight size={14} />
          <Link to="/catalog" className="product-breadcrumbs__link">
            Catalog
          </Link>
          <ChevronRight size={14} />
          <span className="product-breadcrumbs__current">{product.name}</span>
        </nav>
      </div>

      <section className="product-details">
        <div className="container">
          <div className="product-details__grid">
            <ProductGallery
              images={product.images}
              alt={product.name}
              priority
            />

            <div className="product-info">
              <div className="product-info__header">
                <h1 className="product-info__title">{product.name}</h1>
                <WishlistButton product={product} />
              </div>

              {(productReviews.length > 0 || averageRating > 0) && (
                <div className="product-info__rating">
                  <div className="rating-stars">
                    {renderStars(averageRating)}
                  </div>
                  <span className="rating-value">{averageRating}</span>
                  <button
                    type="button"
                    className="rating-count rating-count--link"
                    onClick={() => setActiveTab("reviews")}
                  >
                    ({productReviews.length}{" "}
                    {productReviews.length === 1 ? "review" : "reviews"})
                  </button>
                </div>
              )}

              <div className="product-info__price">
                <span className="product-info__price-current">
                  {currency}
                  {product.price?.toLocaleString("en-US")}
                </span>
                {product.oldPrice && (
                  <span className="product-info__price-old">
                    {currency}
                    {product.oldPrice?.toLocaleString("en-US")}
                  </span>
                )}
                {discountPercent > 0 && (
                  <span className="product-info__discount">
                    -{discountPercent}%
                  </span>
                )}
              </div>

              {Array.isArray(product.variants) &&
                product.variants.length > 0 && (
                  <div className="product-variants">
                    {product.variants.map((variantGroup) => (
                      <div
                        key={variantGroup.name}
                        className="product-variants__group"
                      >
                        <span className="product-variants__label">
                          {variantGroup.name}:{" "}
                          <span className="product-variants__selected">
                            {selectedVariants[variantGroup.name]}
                          </span>
                        </span>
                        <div className="product-variants__options">
                          {variantGroup.options.map((opt) => {
                            const active =
                              selectedVariants[variantGroup.name] === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                className={`product-variants__option${
                                  active
                                    ? " product-variants__option--active"
                                    : ""
                                }`}
                                onClick={() =>
                                  setSelectedVariants((prev) => ({
                                    ...prev,
                                    [variantGroup.name]: opt,
                                  }))
                                }
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

              {!product.inStock && (
                <p className="product-info__out-of-stock">Out of stock</p>
              )}

              {product.inStock && (
                <div className="product-qty">
                  <span className="product-qty__label">Quantity:</span>
                  <div className="product-qty__control">
                    <button
                      type="button"
                      className="product-qty__btn"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      disabled={qty <= 1}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="product-qty__value">{qty}</span>
                    <button
                      type="button"
                      className="product-qty__btn"
                      onClick={() => setQty((q) => q + 1)}
                      aria-label="Increase quantity"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              )}

              <div className="product-info__actions product-info__actions--row">
                <button
                  className={`btnProd btnProd--primary btnProd--large product-info__main-cta ${
                    isAdded ? "btnProd--added" : ""
                  }`}
                  onClick={handleAddToCart}
                  disabled={!product.inStock || isAdded}
                >
                  {!product.inStock
                    ? "Out of Stock"
                    : isAdded
                      ? "Added to Cart!"
                      : "Add to Cart"}
                </button>

                {product.inStock && (
                  <button
                    type="button"
                    className="product-info__quick-buy"
                    onClick={handleQuickBuy}
                  >
                    <Zap size={18} />
                    Buy Now
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="product-tabs">
        <div className="container">
          <div className="tabs__header">
            <button
              className={`tabs__button ${
                activeTab === "description" ? "tabs__button--active" : ""
              }`}
              onClick={() => setActiveTab("description")}
            >
              Description
            </button>
            <button
              className={`tabs__button ${
                activeTab === "characteristics" ? "tabs__button--active" : ""
              }`}
              onClick={() => setActiveTab("characteristics")}
            >
              Specifications
            </button>
            <button
              className={`tabs__button ${
                activeTab === "reviews" ? "tabs__button--active" : ""
              }`}
              onClick={() => setActiveTab("reviews")}
            >
              Reviews ({productReviews.length})
            </button>
          </div>

          <div className="tabs__content">
            {activeTab === "description" && (
              <div className="tab-content">
                <div className="product-description">
                  <div className="product-description__content">
                    <p className="product-description__text">
                      {product.description}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "characteristics" && (
              <div className="tab-content">
                {product.characteristics?.length > 0 ? (
                  <div className="characteristics-grid">
                    {product.characteristics.map((char, index) => (
                      <div key={index} className="characteristic-item">
                        <span className="characteristic-item__label">
                          {char.key}
                        </span>
                        <span className="characteristic-item__value">
                          {char.value}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="product-description__text">
                    No specifications listed.
                  </p>
                )}
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="tab-content">
                <div className="reviews-section">
                  <form onSubmit={handleReviewSubmit} className="review-form">
                    <h3 className="review-form__title">Write a Review</h3>
                    <div className="review-form__rating">
                      <span className="review-form__rating-label">Rating:</span>
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          className="review-form__star-btn"
                          onClick={() =>
                            setReviewForm((prev) => ({
                              ...prev,
                              rating: starVal,
                            }))
                          }
                          aria-label={`${starVal} stars`}
                        >
                          <Star
                            size={22}
                            className={`rating-star ${
                              starVal <= reviewForm.rating
                                ? "rating-star--filled"
                                : ""
                            }`}
                          />
                        </button>
                      ))}
                    </div>

                    <input
                      type="text"
                      className="review-form__input"
                      placeholder="Your name"
                      value={reviewForm.author}
                      onChange={(e) =>
                        setReviewForm((prev) => ({
                          ...prev,
                          author: e.target.value,
                        }))
                      }
                    />

                    <textarea
                      rows={3}
                      className="review-form__textarea"
                      placeholder="Share your experience with this product..."
                      value={reviewForm.comment}
                      onChange={(e) =>
                        setReviewForm((prev) => ({
                          ...prev,
                          comment: e.target.value,
                        }))
                      }
                    />

                    {reviewError && (
                      <span className="review-form__error">{reviewError}</span>
                    )}

                    <div>
                      <button
                        type="submit"
                        className="btnProd btnProd--primary review-form__submit"
                      >
                        Post Review
                      </button>
                    </div>
                  </form>

                  {productReviews.length > 0 ? (
                    <>
                      <div className="reviews-summary">
                        <div className="reviews-summary__rating">
                          <span className="reviews-summary__number">
                            {averageRating}
                          </span>
                          <div className="reviews-summary__stars">
                            {renderStars(averageRating, 24)}
                          </div>
                          <span className="reviews-summary__text">
                            Based on {productReviews.length}{" "}
                            {productReviews.length === 1 ? "review" : "reviews"}
                          </span>
                        </div>
                      </div>

                      <div className="reviews-list">
                        {visibleReviews.map((review) => (
                          <div key={review.id} className="review-card">
                            <div className="review-card__header">
                              <div className="review-card__author">
                                <span className="review-card__name">
                                  {review.author}
                                </span>
                              </div>
                              <span className="review-card__date">
                                {new Date(review.date).toLocaleDateString(
                                  "en-US",
                                )}
                              </span>
                            </div>
                            <div className="review-card__rating">
                              {renderStars(review.rating, 16)}
                            </div>
                            <p className="review-card__comment">
                              {review.comment}
                            </p>
                          </div>
                        ))}
                      </div>

                      {productReviews.length > 4 && (
                        <button
                          className="show-more-reviews"
                          onClick={() => setShowAllReviews(!showAllReviews)}
                        >
                          {showAllReviews ? (
                            <>
                              Show less <ChevronUp size={18} />
                            </>
                          ) : (
                            <>
                              Show more ({productReviews.length - 4}){" "}
                              <ChevronDown size={18} />
                            </>
                          )}
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="empty-state">
                      <div className="empty-state__icon">
                        <Star size={48} />
                      </div>
                      <h3 className="empty-state__title">No reviews yet</h3>
                      <p className="empty-state__text">
                        Be the first customer to review this product
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {similarProducts.length > 0 && (
        <section className="similar-products">
          <Carousel products={similarProducts} title="Similar Products" />
        </section>
      )}

      {recentlyViewed.length > 0 && (
        <section className="similar-products">
          <Carousel products={recentlyViewed} title="Recently Viewed" />
        </section>
      )}
    </div>
  );
};

export default Product;
