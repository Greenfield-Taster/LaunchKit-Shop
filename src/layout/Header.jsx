import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShoppingCart, Menu, X, User, Heart, Search } from "lucide-react";
import { useCart } from "../hooks/useCart";
import { useAuth } from "../hooks/useAuth";
import { useWishlist } from "../hooks/useWishlist";
import { STORE_INFO } from "../utils/storeInfo";
import { getProductsSync } from "../services/api";
import CartSidePanel from "../components/Cart/CartSidePanel";
import SideAuthPanel from "../components/SideAuthPanel/SideAuthPanel";
import "../styles/layout/_header.scss";

const Header = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthPanelOpen, setIsAuthPanelOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const mobileMenuRef = useRef(null);
  const mobileMenuButtonRef = useRef(null);
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);

  const { totals, currency } = useCart();
  const { isAuthenticated } = useAuth();
  const { wishlist } = useWishlist();
  const location = useLocation();
  const navigate = useNavigate();

  const products = useMemo(() => getProductsSync(), []);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q),
      )
      .slice(0, 5);
  }, [products, searchQuery]);

  const isActiveLink = (path) => location.pathname === path;

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((prev) => !prev);
  };

  const handleCartClick = (e) => {
    e.preventDefault();
    setIsCartOpen(true);
  };

  const handleAuthClick = () => {
    if (isAuthenticated) {
      navigate("/profile");
    } else {
      setIsAuthPanelOpen(true);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setIsSearchOpen(false);
    if (q) {
      navigate(`/catalog?q=${encodeURIComponent(q)}`);
    } else {
      navigate("/catalog");
    }
  };

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        isMobileMenuOpen &&
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target) &&
        !mobileMenuButtonRef.current?.contains(event.target)
      ) {
        setIsMobileMenuOpen(false);
      }

      if (
        isSearchOpen &&
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setIsSearchOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsSearchOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileMenuOpen, isSearchOpen]);

  return (
    <>
      <header className="header">
        <div className="header__container">
          <Link to="/" className="header__logo">
            {STORE_INFO.name}
          </Link>

          <nav className="header__nav">
            <Link
              to="/"
              className={`header__nav-link ${isActiveLink("/") ? "active" : ""}`}
            >
              Home
            </Link>
            <Link
              to="/catalog"
              className={`header__nav-link ${
                isActiveLink("/catalog") ? "active" : ""
              }`}
            >
              Catalog
            </Link>
            <Link
              to="/contacts"
              className={`header__nav-link ${
                isActiveLink("/contacts") ? "active" : ""
              }`}
            >
              Contact
            </Link>
          </nav>

          <div className="header__actions">
            <div className="header__search-wrapper" ref={searchRef}>
              <button
                type="button"
                className="header__cart"
                onClick={() => setIsSearchOpen((prev) => !prev)}
                aria-label="Search products"
                aria-expanded={isSearchOpen}
              >
                <Search size={20} />
              </button>

              {isSearchOpen && (
                <div className="header__search-popover">
                  <form
                    onSubmit={handleSearchSubmit}
                    className="header__search-form"
                  >
                    <Search size={16} className="header__search-icon" />
                    <input
                      ref={searchInputRef}
                      type="search"
                      className="header__search-input"
                      placeholder="Search products..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className="header__search-clear"
                        onClick={() => setSearchQuery("")}
                        aria-label="Clear search"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </form>

                  {searchQuery.trim() && (
                    <div className="header__search-results">
                      {searchSuggestions.length > 0 ? (
                        <>
                          {searchSuggestions.map((product) => (
                            <Link
                              key={product.id}
                              to={`/product/${product.id}`}
                              className="header__search-item"
                              onClick={() => setIsSearchOpen(false)}
                            >
                              <img
                                src={product.image}
                                alt={product.name}
                                className="header__search-thumb"
                              />
                              <div className="header__search-meta">
                                <span className="header__search-name">
                                  {product.name}
                                </span>
                                <span className="header__search-price">
                                  {currency}
                                  {product.price.toLocaleString("en-US")}
                                </span>
                              </div>
                            </Link>
                          ))}
                          <button
                            type="button"
                            className="header__search-all"
                            onClick={handleSearchSubmit}
                          >
                            View all results
                          </button>
                        </>
                      ) : (
                        <p className="header__search-empty">
                          No results for &ldquo;{searchQuery}&rdquo;
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <Link
              to="/wishlist"
              className="header__wishlist"
              aria-label="Wishlist"
            >
              <Heart size={20} />
              {wishlist.length > 0 && (
                <span className="header__wishlist__badge">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <button
              onClick={handleCartClick}
              className="header__cart"
              aria-label="Open cart"
            >
              <ShoppingCart size={20} />
              {totals.itemsCount > 0 && (
                <span className="header__cart__badge">{totals.itemsCount}</span>
              )}
            </button>

            <div className="header__auth hidden-mobile">
              <button
                onClick={handleAuthClick}
                className="btn btn-primary btn-sm"
                title={isAuthenticated ? "Account" : "Sign in"}
              >
                <User size={16} />
                {isAuthenticated ? "Account" : "Sign in"}
              </button>
            </div>

            <button
              ref={mobileMenuButtonRef}
              className="header__mobile-menu-btn"
              onClick={toggleMobileMenu}
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          <div
            ref={mobileMenuRef}
            className={`header__mobile-menu ${isMobileMenuOpen ? "open" : ""}`}
          >
            <nav className="header__mobile-nav">
              <Link
                to="/"
                className={`header__nav-link ${isActiveLink("/") ? "active" : ""}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Home
              </Link>
              <Link
                to="/catalog"
                className={`header__nav-link ${
                  isActiveLink("/catalog") ? "active" : ""
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Catalog
              </Link>
              <Link
                to="/contacts"
                className={`header__nav-link ${
                  isActiveLink("/contacts") ? "active" : ""
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Contact
              </Link>
              <div className="header__mobile-divider">
                <button
                  className="header__nav-link"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    handleAuthClick();
                  }}
                >
                  <User size={16} />
                  {isAuthenticated ? "My Account" : "Sign in"}
                </button>
              </div>
            </nav>
          </div>
        </div>
      </header>

      <CartSidePanel isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />

      <SideAuthPanel
        isOpen={isAuthPanelOpen}
        onClose={() => setIsAuthPanelOpen(false)}
      />
    </>
  );
};

export default Header;
