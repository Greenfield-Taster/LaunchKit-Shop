import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Phone,
  Mail,
  MapPin,
  Truck,
  Package,
  CheckCircle,
  HelpCircle,
  Clock,
  Store,
} from "lucide-react";
import { useCart } from "../hooks/useCart";
import { useAuth } from "../hooks/useAuth";
import { useOrders } from "../hooks/useOrders";
import { useToast } from "../hooks/useToast";
import LegalModal from "../components/LegalModal/LegalModal";
import usePageMeta from "../hooks/usePageMeta";
import { SEO } from "../utils/seoData";
import { STORE_INFO } from "../utils/storeInfo";
import "../styles/pages/_checkout.scss";

const DELIVERY_METHODS = [
  {
    id: "standard-ground",
    name: "Standard Ground",
    subtitle: "3–5 business days",
    baseFee: 8,
    addressLabel: "Street address, apartment / suite",
    addressPlaceholder: "742 Evergreen Terrace, Apt 4B",
    icon: Package,
  },
  {
    id: "express-courier",
    name: "Express Courier",
    subtitle: "1–2 business days door-to-door",
    baseFee: 16,
    addressLabel: "Street address, apartment / suite",
    addressPlaceholder: "742 Evergreen Terrace, Apt 4B",
    icon: Truck,
  },
  {
    id: "parcel-locker",
    name: "Parcel Locker",
    subtitle: "2–4 business days to a nearby locker",
    baseFee: 6,
    addressLabel: "Locker ID or ZIP code",
    addressPlaceholder: "Locker #204 or 94105",
    icon: Package,
  },
  {
    id: "pickup",
    name: "Store Pickup",
    subtitle: STORE_INFO.address,
    baseFee: 0,
    icon: Store,
  },
];

const PAYMENT_OPTIONS = [
  {
    id: "card-online",
    name: "Card Online",
    subtitle: "Visa / Mastercard / Apple Pay / Google Pay",
    icon: Package,
  },
  {
    id: "cash-on-delivery",
    name: "Pay on Delivery",
    subtitle: "Card or cash upon receipt",
    icon: Truck,
  },
];

const Checkout = () => {
  usePageMeta(SEO.checkout);
  const { items, totals, currency, promoCode, clearCart } = useCart();
  const { user } = useAuth();
  const { createOrder } = useOrders();
  const toast = useToast();
  const navigate = useNavigate();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);

  useEffect(() => {
    if (items.length === 0 && !orderPlaced) {
      navigate("/catalog", { replace: true });
    }
  }, [items.length, orderPlaced, navigate]);

  const [contactData, setContactData] = useState({
    fullName: user?.name || "",
    phone: user?.phone || "",
    email: user?.email || "",
    comment: "",
  });

  const [deliveryMethod, setDeliveryMethod] = useState("standard-ground");
  const [deliveryData, setDeliveryData] = useState({
    city: "",
    address: "",
    notes: "",
  });

  const [paymentMethod, setPaymentMethod] = useState("card-online");
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [legalModal, setLegalModal] = useState({ isOpen: false, type: "terms" });
  const [errors, setErrors] = useState({});

  const selectedDeliveryConfig = useMemo(
    () =>
      DELIVERY_METHODS.find((m) => m.id === deliveryMethod) ||
      DELIVERY_METHODS[0],
    [deliveryMethod],
  );

  const shippingCost = useMemo(() => {
    if (selectedDeliveryConfig.baseFee === 0 || totals.hasFreeShipping) {
      return 0;
    }
    return selectedDeliveryConfig.baseFee;
  }, [selectedDeliveryConfig, totals.hasFreeShipping]);

  const grandTotal = totals.total + shippingCost;

  const clearError = (fieldName) => {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[fieldName];
      return next;
    });
  };

  const handleContactChange = (e) => {
    const { name, value } = e.target;
    setContactData((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const handleDeliveryChange = (e) => {
    const { name, value } = e.target;
    setDeliveryData((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const validate = () => {
    const newErrors = {};

    if (!contactData.fullName.trim()) {
      newErrors.fullName = "Please enter your full name";
    }
    if (!contactData.phone.trim()) {
      newErrors.phone = "Please enter your phone number";
    }
    if (!contactData.email.trim()) {
      newErrors.email = "Please enter your email";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactData.email)) {
      newErrors.email = "Invalid email format";
    }

    if (deliveryMethod !== "pickup") {
      if (!deliveryData.city.trim()) newErrors.city = "Please enter your city";
      if (!deliveryData.address.trim()) {
        newErrors.address = "Please fill in your delivery details";
      }
    }

    if (!paymentMethod) newErrors.paymentMethod = "Please choose a payment method";
    if (!agreeToTerms) {
      newErrors.agreeToTerms = "Please accept the Terms of Service";
    }

    return newErrors;
  };

  const handleSubmitOrder = (e) => {
    e.preventDefault();

    const newErrors = validate();
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      const firstErrorField = Object.keys(newErrors)[0];
      const element =
        document.querySelector(`[name="${firstErrorField}"]`) ||
        document.querySelector(".checkout__section");
      element?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setIsSubmitting(true);
    setOrderPlaced(true);

    const paymentObj = PAYMENT_OPTIONS.find((p) => p.id === paymentMethod);
    const formattedAddress =
      deliveryMethod === "pickup"
        ? STORE_INFO.address
        : `${deliveryData.city.trim()}, ${deliveryData.address.trim()}`;

    setTimeout(() => {
      const created = createOrder({
        items,
        subtotal: totals.subtotal,
        discount: totals.discount,
        shippingCost,
        total: grandTotal,
        promoCode: promoCode?.code || null,
        contact: contactData,
        deliveryMethod: selectedDeliveryConfig.name,
        deliveryAddress: formattedAddress,
        paymentMethod: paymentObj?.name || paymentMethod,
      });

      clearCart();
      setIsSubmitting(false);
      toast?.success(`Order ${created.id} placed!`);
      navigate(`/order-success/${created.id}`, { replace: true });
    }, 450);
  };

  return (
    <div className="checkout">
      <div className="checkout__container">
        <h1 className="checkout__title">Checkout</h1>

        <div className="checkout__layout">
          <div className="checkout__forms">
            {/* Contact info */}
            <section className="checkout__section">
              <h2 className="checkout__section-title">Contact Details</h2>
              <p className="checkout__section-subtitle">
                Enter your contact information for order updates
              </p>

              <div className="checkout__form-group">
                <label htmlFor="fullName" className="checkout__label">
                  <User size={18} />
                  Full Name
                </label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  value={contactData.fullName}
                  onChange={handleContactChange}
                  placeholder="Jane Doe"
                  className={`checkout__input ${errors.fullName ? "error" : ""}`}
                />
                {errors.fullName && (
                  <span className="checkout__error">{errors.fullName}</span>
                )}
              </div>

              <div className="checkout__form-row">
                <div className="checkout__form-group">
                  <label htmlFor="phone" className="checkout__label">
                    <Phone size={18} />
                    Phone
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={contactData.phone}
                    onChange={handleContactChange}
                    placeholder="+1 (555) 123-4567"
                    className={`checkout__input ${errors.phone ? "error" : ""}`}
                  />
                  {errors.phone && (
                    <span className="checkout__error">{errors.phone}</span>
                  )}
                </div>

                <div className="checkout__form-group">
                  <label htmlFor="email" className="checkout__label">
                    <Mail size={18} />
                    Email
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={contactData.email}
                    onChange={handleContactChange}
                    placeholder="jane@example.com"
                    className={`checkout__input ${errors.email ? "error" : ""}`}
                  />
                  {errors.email && (
                    <span className="checkout__error">{errors.email}</span>
                  )}
                </div>
              </div>

              <div className="checkout__form-group">
                <label htmlFor="comment" className="checkout__label--comment">
                  Order Notes (optional)
                </label>
                <textarea
                  id="comment"
                  name="comment"
                  value={contactData.comment}
                  onChange={handleContactChange}
                  placeholder="Any special requests for your order"
                  className="checkout__textarea"
                  rows="2"
                />
              </div>
            </section>

            {/* Delivery */}
            <section className="checkout__section">
              <h2 className="checkout__section-title">Shipping Method</h2>
              <p className="checkout__section-subtitle">
                Free shipping on orders over {currency}
                {totals.freeShippingThreshold.toLocaleString("en-US")}
              </p>

              <div className="checkout__payment-grid checkout__delivery-grid">
                {DELIVERY_METHODS.map((option) => {
                  const Icon = option.icon;
                  const fee =
                    option.baseFee === 0 || totals.hasFreeShipping
                      ? "Free"
                      : `${currency}${option.baseFee}`;
                  return (
                    <div
                      key={option.id}
                      className={`checkout__payment-card ${
                        deliveryMethod === option.id ? "active" : ""
                      }`}
                      onClick={() => {
                        setDeliveryMethod(option.id);
                        clearError("city");
                        clearError("address");
                      }}
                    >
                      <div className="checkout__payment-icon">
                        <Icon size={24} />
                      </div>
                      <div className="checkout__payment-info">
                        <h3 className="checkout__payment-name">{option.name}</h3>
                        <p className="checkout__payment-subtitle">
                          {option.subtitle} &middot; <strong>{fee}</strong>
                        </p>
                      </div>
                      {deliveryMethod === option.id && (
                        <CheckCircle
                          size={20}
                          className="checkout__payment-check"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {deliveryMethod === "pickup" ? (
                <div className="checkout__payment-details">
                  <div className="checkout__payment-info-box">
                    <p className="checkout__payment-info-text">
                      Pickup location: <strong>{STORE_INFO.address}</strong> (
                      {STORE_INFO.schedule})
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="checkout__form-group">
                    <label htmlFor="city" className="checkout__label">
                      <MapPin size={18} />
                      City / State
                    </label>
                    <input
                      type="text"
                      id="city"
                      name="city"
                      value={deliveryData.city}
                      onChange={handleDeliveryChange}
                      placeholder="San Francisco, CA"
                      className={`checkout__input ${errors.city ? "error" : ""}`}
                    />
                    {errors.city && (
                      <span className="checkout__error">{errors.city}</span>
                    )}
                  </div>

                  <div className="checkout__form-group">
                    <label htmlFor="address" className="checkout__label">
                      <Truck size={18} />
                      {selectedDeliveryConfig.addressLabel}
                    </label>
                    <input
                      type="text"
                      id="address"
                      name="address"
                      value={deliveryData.address}
                      onChange={handleDeliveryChange}
                      placeholder={selectedDeliveryConfig.addressPlaceholder}
                      className={`checkout__input ${
                        errors.address ? "error" : ""
                      }`}
                    />
                    {errors.address && (
                      <span className="checkout__error">{errors.address}</span>
                    )}
                  </div>

                  <div className="checkout__form-group">
                    <label htmlFor="notes" className="checkout__label--comment">
                      Delivery Instructions (optional)
                    </label>
                    <textarea
                      id="notes"
                      name="notes"
                      value={deliveryData.notes}
                      onChange={handleDeliveryChange}
                      placeholder="Gate code, building entrance, etc."
                      className="checkout__textarea"
                      rows="2"
                    />
                  </div>
                </>
              )}
            </section>

            {/* Payment */}
            <section className="checkout__section">
              <h2 className="checkout__section-title">Payment</h2>
              <p className="checkout__section-subtitle">
                Choose your preferred payment method
              </p>
              {errors.paymentMethod && (
                <div className="checkout__section-error">
                  {errors.paymentMethod}
                </div>
              )}

              <div className="checkout__payment-grid">
                {PAYMENT_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  return (
                    <div
                      key={option.id}
                      className={`checkout__payment-card ${
                        paymentMethod === option.id ? "active" : ""
                      }`}
                      onClick={() => {
                        setPaymentMethod(option.id);
                        clearError("paymentMethod");
                      }}
                    >
                      <div className="checkout__payment-icon">
                        <Icon size={26} />
                      </div>
                      <div className="checkout__payment-info">
                        <h3 className="checkout__payment-name">{option.name}</h3>
                        <p className="checkout__payment-subtitle">
                          {option.subtitle}
                        </p>
                      </div>
                      {paymentMethod === option.id && (
                        <CheckCircle
                          size={20}
                          className="checkout__payment-check"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="checkout__checkbox">
                <input
                  type="checkbox"
                  id="agreeTerms"
                  checked={agreeToTerms}
                  onChange={(e) => {
                    setAgreeToTerms(e.target.checked);
                    clearError("agreeToTerms");
                  }}
                />
                <label htmlFor="agreeTerms">
                  I agree to the{" "}
                  <button
                    type="button"
                    className="checkout__link"
                    onClick={(e) => {
                      e.preventDefault();
                      setLegalModal({ isOpen: true, type: "terms" });
                    }}
                  >
                    Terms of Service
                  </button>{" "}
                  and{" "}
                  <button
                    type="button"
                    className="checkout__link"
                    onClick={(e) => {
                      e.preventDefault();
                      setLegalModal({ isOpen: true, type: "privacy" });
                    }}
                  >
                    Privacy Policy
                  </button>
                </label>
              </div>
              {errors.agreeToTerms && (
                <div className="checkout__section-error checkout__section-error--spaced">
                  {errors.agreeToTerms}
                </div>
              )}
            </section>
          </div>

          {/* Sidebar */}
          <aside className="checkout__sidebar">
            <div className="checkout__summary">
              <h2 className="checkout__summary-title">Order Summary</h2>

              <div className="checkout__items">
                {items.map((item) => (
                  <div key={item.cartKey || item.id} className="checkout__item">
                    <img
                      src={item.image || "/image-placeholder.png"}
                      alt={item.title}
                      className="checkout__item-image"
                    />
                    <div className="checkout__item-info">
                      <h3 className="checkout__item-title">{item.title}</h3>
                      {item.variant && (
                        <p className="checkout__item-variant">{item.variant}</p>
                      )}
                      <p className="checkout__item-price">
                        {currency}
                        {item.price.toLocaleString("en-US")} &times; {item.qty}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="checkout__totals">
                <div className="checkout__total-row">
                  <span>Items:</span>
                  <span>
                    {currency}
                    {totals.subtotal.toLocaleString("en-US")}
                  </span>
                </div>
                {totals.discount > 0 && (
                  <div className="checkout__total-row">
                    <span>Discount:</span>
                    <span className="checkout__discount">
                      -{currency}
                      {totals.discount.toLocaleString("en-US")}
                    </span>
                  </div>
                )}
                <div className="checkout__total-row">
                  <span>Shipping:</span>
                  <span>
                    {shippingCost === 0 ? "Free" : `${currency}${shippingCost}`}
                  </span>
                </div>
                <div className="checkout__total-row checkout__total-final">
                  <span>Total:</span>
                  <span>
                    {currency}
                    {grandTotal.toLocaleString("en-US")}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                onClick={handleSubmitOrder}
                className="checkout__submit-btn"
                disabled={isSubmitting || items.length === 0}
              >
                {isSubmitting ? "Placing Order..." : "Confirm Order"}
              </button>

              <div className="checkout__help">
                <h3 className="checkout__help-title">
                  <HelpCircle size={20} />
                  Need Help?
                </h3>
                <p className="checkout__help-phone">
                  {STORE_INFO.phonesFormatted[0] || STORE_INFO.phones[0]}
                </p>
                <p className="checkout__help-time">
                  <Clock size={16} />
                  {STORE_INFO.schedule}
                </p>
                <div className="checkout__help-faq">
                  <Link to="/contacts#faq" className="checkout__help-faq-link">
                    Frequently Asked Questions
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <LegalModal
        isOpen={legalModal.isOpen}
        onClose={() => setLegalModal({ isOpen: false, type: legalModal.type })}
        type={legalModal.type}
      />
    </div>
  );
};

export default Checkout;
