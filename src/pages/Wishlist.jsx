import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, Trash2, ArrowRight } from "lucide-react";
import { useWishlist } from "../hooks/useWishlist";
import ProductCard from "../components/ProductCard/ProductCard";
import ConfirmModal from "../components/ConfirmModal/ConfirmModal";
import usePageMeta from "../hooks/usePageMeta";
import { SEO } from "../utils/seoData";
import "../styles/pages/_wishlist.scss";

const Wishlist = () => {
  usePageMeta(SEO.wishlist);
  const { wishlist, clearWishlist } = useWishlist();
  const navigate = useNavigate();
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleClearAll = () => {
    setShowClearConfirm(true);
  };

  const handleConfirmClear = () => {
    clearWishlist();
    setShowClearConfirm(false);
  };

  return (
    <div className="wishlist-page">
      <div className="wishlist-container">
        <div className="wishlist-header">
          <div className="wishlist-header__content">
            <h1 className="wishlist-header__title">
              <Heart size={40} />
              Wishlist
            </h1>
            {wishlist.length > 0 && (
              <p className="wishlist-header__subtitle">
                {wishlist.length} saved{" "}
                {wishlist.length === 1 ? "item" : "items"}
              </p>
            )}
          </div>
          {wishlist.length > 0 && (
            <button
              className="btn btn-outline btn-sm"
              onClick={handleClearAll}
              title="Clear wishlist"
            >
              <Trash2 size={16} />
              <span>Clear All</span>
            </button>
          )}
        </div>

        {wishlist.length === 0 ? (
          <div className="wishlist-empty">
            <div className="wishlist-empty__icon">
              <Heart size={80} />
            </div>
            <h2 className="wishlist-empty__title">Your wishlist is empty</h2>
            <p className="wishlist-empty__text">
              Save items you love by clicking the heart icon on any product card
            </p>
            <button
              className="btn btn-primary"
              onClick={() => navigate("/catalog")}
            >
              Browse Catalog
              <ArrowRight size={20} />
            </button>
          </div>
        ) : (
          <div className="wishlist-grid">
            {wishlist.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {wishlist.length > 0 && (
          <div className="wishlist-actions">
            <p className="wishlist-actions__text">
              Looking for more? Explore our latest arrivals in the catalog
            </p>
            <button
              className="btn btn-outline"
              onClick={() => navigate("/catalog")}
            >
              Continue Shopping
            </button>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        onConfirm={handleConfirmClear}
        title="Clear wishlist?"
        message="Are you sure you want to remove all saved items from your wishlist? This action cannot be undone."
        confirmText="Clear All"
        cancelText="Cancel"
      />
    </div>
  );
};

export default Wishlist;
