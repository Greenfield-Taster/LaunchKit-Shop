import { useState, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal, Search, X } from "lucide-react";
import ProductCard from "../components/ProductCard/ProductCard";
import CatalogFilters from "../components/CatalogFilters/CatalogFilters";
import CustomSelect from "../components/CustomSelect/CustomSelect";
import usePageMeta from "../hooks/usePageMeta";
import useScrollLock from "../hooks/useScrollLock";
import { SEO } from "../utils/seoData";
import { getProductsSync, getCategoriesSync } from "../services/api";
import "../styles/pages/_catalog.scss";

const SORT_OPTIONS = [
  { value: "default", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
  { value: "discount", label: "Biggest Discount" },
  { value: "name", label: "Name: A–Z" },
  { value: "newest", label: "Newest Arrivals" },
];

const Catalog = () => {
  usePageMeta(SEO.catalog);

  const products = useMemo(() => getProductsSync(), []);
  const categories = useMemo(() => getCategoriesSync(), []);

  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  useScrollLock(filtersOpen);

  const maxPrice = useMemo(
    () => Math.max(...products.map((p) => p.price), 500),
    [products],
  );

  const parseParams = useCallback(() => {
    return {
      q: searchParams.get("q") || "",
      categories:
        searchParams.get("categories")?.split(",").filter(Boolean) || [],
      price: searchParams.get("price") || `0-${maxPrice}`,
      sort: searchParams.get("sort") || "default",
      inStock: searchParams.get("inStock") === "true",
      page: Math.max(1, parseInt(searchParams.get("page")) || 1),
      limit: parseInt(searchParams.get("limit")) || 12,
    };
  }, [searchParams, maxPrice]);

  const params = parseParams();
  const [searchState, setSearchState] = useState({
    syncedQ: params.q,
    draft: params.q,
  });

  const searchDraft =
    searchState.syncedQ === params.q ? searchState.draft : params.q;
  const setSearchDraft = (nextDraft) =>
    setSearchState({ syncedQ: params.q, draft: nextDraft });

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (params.q.trim()) {
      const q = params.q.trim().toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.characteristics?.some(
            (c) =>
              c.key.toLowerCase().includes(q) ||
              c.value.toLowerCase().includes(q),
          ),
      );
    }

    if (params.categories.length > 0) {
      result = result.filter((p) => {
        const pCats = Array.isArray(p.category) ? p.category : [p.category];
        return params.categories.some((cat) => pCats.includes(cat));
      });
    }

    const [minPrice, maxP] = params.price.split("-").map(Number);
    result = result.filter(
      (p) =>
        p.price >= (Number.isFinite(minPrice) ? minPrice : 0) &&
        p.price <= (Number.isFinite(maxP) ? maxP : maxPrice),
    );

    if (params.inStock) {
      result = result.filter((p) => p.inStock);
    }

    const getDiscountPct = (p) =>
      p.oldPrice && p.oldPrice > p.price
        ? ((p.oldPrice - p.price) / p.oldPrice) * 100
        : 0;

    switch (params.sort) {
      case "price-asc":
        result.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        result.sort((a, b) => b.price - a.price);
        break;
      case "rating":
        result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case "discount":
        result.sort((a, b) => getDiscountPct(b) - getDiscountPct(a));
        break;
      case "name":
        result.sort((a, b) => a.name.localeCompare(b.name, "en"));
        break;
      case "newest":
        result.sort((a, b) => b.id - a.id);
        break;
      default:
        break;
    }

    return result;
  }, [products, params, maxPrice]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / params.limit),
  );
  const currentPage = Math.min(params.page, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * params.limit,
    currentPage * params.limit,
  );

  const updateURL = (newParams) => {
    const query = new URLSearchParams();

    Object.entries(newParams).forEach(([key, value]) => {
      if (value === null || value === undefined || value === "") return;

      if (Array.isArray(value)) {
        if (value.length > 0) query.set(key, value.join(","));
      } else if (
        (key === "price" && value === `0-${maxPrice}`) ||
        (key === "sort" && value === "default") ||
        (key === "inStock" && value === false) ||
        (key === "page" && value === 1) ||
        (key === "limit" && value === 12)
      ) {
        return;
      } else {
        query.set(key, String(value));
      }
    });

    setSearchParams(query);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateURL({ ...params, q: searchDraft.trim(), page: 1 });
  };

  const handleApplyFilters = (newFilters) => {
    updateURL({ ...params, ...newFilters, page: 1 });
  };

  const handleClearAll = () => {
    setSearchDraft("");
    setSearchParams({});
  };

  const handlePageChange = (newPage) => {
    updateURL({ ...params, page: newPage });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const filterCategories = useMemo(
    () =>
      categories
        .filter((c) => c.id !== "all")
        .map((c) => ({ value: c.id, label: c.name })),
    [categories],
  );

  const categoryLabelMap = useMemo(
    () =>
      Object.fromEntries(filterCategories.map((c) => [c.value, c.label])),
    [filterCategories],
  );

  const hasActiveChips =
    params.q ||
    params.categories.length > 0 ||
    params.inStock ||
    params.price !== `0-${maxPrice}`;

  return (
    <div className="catalog">
      <div className="catalog__container">
        <div className="catalog__header">
          <div className="catalog__title-wrapper">
            <h1 className="catalog__title">Product Catalog</h1>
          </div>

          <form onSubmit={handleSearchSubmit} className="catalog__search-bar">
            <Search size={18} className="catalog__search-bar-icon" />
            <input
              type="search"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search by name or specs..."
              className="catalog__search-bar-input"
            />
            {searchDraft && (
              <button
                type="button"
                onClick={() => {
                  setSearchDraft("");
                  updateURL({ ...params, q: "", page: 1 });
                }}
                aria-label="Clear search"
                className="catalog__search-bar-clear"
              >
                <X size={16} />
              </button>
            )}
          </form>

          <div className="catalog__controls">
            <div className="catalog__sort">
              <span className="catalog__sort-label">Sort by:</span>
              <CustomSelect
                value={params.sort}
                onChange={(value) =>
                  updateURL({ ...params, sort: value, page: 1 })
                }
                options={SORT_OPTIONS}
              />
            </div>
            <p className="catalog__count">
              Showing {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "item" : "items"}
            </p>
          </div>
        </div>

        {hasActiveChips && (
          <div className="catalog__active-chips">
            {params.q && (
              <button
                type="button"
                className="catalog__chip"
                onClick={() => updateURL({ ...params, q: "", page: 1 })}
              >
                Search: &ldquo;{params.q}&rdquo; <X size={14} />
              </button>
            )}
            {params.categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className="catalog__chip"
                onClick={() =>
                  updateURL({
                    ...params,
                    categories: params.categories.filter((c) => c !== cat),
                    page: 1,
                  })
                }
              >
                {categoryLabelMap[cat] || cat} <X size={14} />
              </button>
            ))}
            {params.inStock && (
              <button
                type="button"
                className="catalog__chip"
                onClick={() =>
                  updateURL({ ...params, inStock: false, page: 1 })
                }
              >
                In stock <X size={14} />
              </button>
            )}
            {params.price !== `0-${maxPrice}` && (
              <button
                type="button"
                className="catalog__chip"
                onClick={() =>
                  updateURL({ ...params, price: `0-${maxPrice}`, page: 1 })
                }
              >
                Price: ${params.price} <X size={14} />
              </button>
            )}
            <button
              type="button"
              className="catalog__chip catalog__chip--reset"
              onClick={handleClearAll}
            >
              Reset all
            </button>
          </div>
        )}

        <div className="catalog__content">
          <aside
            className={`catalog__filters ${
              filtersOpen ? "catalog__filters--open" : ""
            }`}
          >
            <div
              className="catalog__filters-overlay"
              onClick={() => setFiltersOpen(false)}
            />
            <div className="catalog__filters-panel">
              <CatalogFilters
                key={searchParams.toString()}
                params={params}
                maxPrice={maxPrice}
                categories={filterCategories}
                sortOptions={SORT_OPTIONS}
                onApply={(filters) => {
                  handleApplyFilters(filters);
                  setFiltersOpen(false);
                }}
                onClearAll={handleClearAll}
                onClose={() => setFiltersOpen(false)}
              />
            </div>
          </aside>

          <div className="catalog__products">
            {paginatedProducts.length > 0 ? (
              <>
                <div className="products-grid">
                  {paginatedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="catalog__pagination">
                    <button
                      className="pagination__button"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      aria-label="Previous page"
                    >
                      &lsaquo;
                    </button>

                    {[...Array(totalPages)].map((_, index) => {
                      const pageNum = index + 1;
                      if (
                        pageNum === 1 ||
                        pageNum === totalPages ||
                        (pageNum >= currentPage - 1 &&
                          pageNum <= currentPage + 1)
                      ) {
                        return (
                          <button
                            key={pageNum}
                            className={`pagination__button ${
                              currentPage === pageNum
                                ? "pagination__button--active"
                                : ""
                            }`}
                            onClick={() => handlePageChange(pageNum)}
                          >
                            {pageNum}
                          </button>
                        );
                      } else if (
                        pageNum === currentPage - 2 ||
                        pageNum === currentPage + 2
                      ) {
                        return (
                          <span key={pageNum} className="pagination__dots">
                            ...
                          </span>
                        );
                      }
                      return null;
                    })}

                    <button
                      className="pagination__button"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      aria-label="Next page"
                    >
                      &rsaquo;
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="catalog__empty">
                <h2>No products found</h2>
                <p>Try adjusting your search query or filter criteria</p>
                <button
                  onClick={handleClearAll}
                  className="catalog__empty-button"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        </div>

        <button
          className="catalog__filters-toggle"
          onClick={() => setFiltersOpen(true)}
          aria-label="Open filters"
        >
          <SlidersHorizontal size={24} />
        </button>
      </div>
    </div>
  );
};

export default Catalog;
