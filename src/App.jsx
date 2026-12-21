import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import {
  AuthProvider,
  WishlistProvider,
  CartProvider,
  ToastProvider,
  OrdersProvider,
} from "./contexts";
import Layout from "./layout/Layout";
import ErrorBoundary from "./components/ErrorBoundary/ErrorBoundary";
import { SkeletonProductGrid } from "./components/Skeleton/Skeleton";
import ScrollToTop from "./utils/ScrollToTop";
import Home from "./pages/Home";

import "./styles/main.scss";

const Catalog = lazy(() => import("./pages/Catalog"));
const Product = lazy(() => import("./pages/Product"));
const Contacts = lazy(() => import("./pages/Contacts"));
const Profile = lazy(() => import("./pages/Profile"));
const Checkout = lazy(() => import("./pages/Checkout"));
const OrderSuccess = lazy(() => import("./pages/OrderSuccess"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const NotFound = lazy(() => import("./pages/NotFound"));

const PageLoader = () => (
  <div className="container page-loader">
    <SkeletonProductGrid count={4} />
  </div>
);

function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <WishlistProvider>
            <OrdersProvider>
              <CartProvider currency="₴">
                <Router>
                  <ScrollToTop />
                  <Layout>
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoader />}>
                        <Routes>
                          <Route path="/" element={<Home />} />
                          <Route path="/catalog" element={<Catalog />} />
                          <Route path="/product/:id" element={<Product />} />
                          <Route path="/contacts" element={<Contacts />} />
                          <Route path="/profile" element={<Profile />} />
                          <Route path="/checkout" element={<Checkout />} />
                          <Route
                            path="/order-success/:orderId"
                            element={<OrderSuccess />}
                          />
                          <Route path="/wishlist" element={<Wishlist />} />
                          <Route path="*" element={<NotFound />} />
                        </Routes>
                      </Suspense>
                    </ErrorBoundary>
                  </Layout>
                </Router>
              </CartProvider>
            </OrdersProvider>
          </WishlistProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
