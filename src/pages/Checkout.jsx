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
    id: "nova-poshta",
    name: "Нова Пошта",
    subtitle: "У відділення або поштомат (1-2 дні)",
    baseFee: 80,
    addressLabel: "Відділення або поштомат №",
    addressPlaceholder: "Наприклад: Відділення №12 або Поштомат №4025",
    icon: Package,
  },
  {
    id: "ukrposhta",
    name: "Укрпошта",
    subtitle: "У відділення по Україні (2-4 дні)",
    baseFee: 55,
    addressLabel: "Індекс або номер відділення",
    addressPlaceholder: "Наприклад: 01001",
    icon: Package,
  },
  {
    id: "courier",
    name: "Кур'єр за адресою",
    subtitle: "Адресна доставка до дверей",
    baseFee: 120,
    addressLabel: "Вулиця, будинок, квартира",
    addressPlaceholder: "вул. Хрещатик, 10, кв. 5",
    icon: Truck,
  },
  {
    id: "pickup",
    name: "Самовивіз",
    subtitle: STORE_INFO.address,
    baseFee: 0,
    icon: Store,
  },
];

const PAYMENT_OPTIONS = [
  {
    id: "cash-on-delivery",
    name: "Оплата при отриманні",
    subtitle: "Готівка або картка при отриманні",
    icon: Truck,
  },
  {
    id: "card-online",
    name: "Картка онлайн",
    subtitle: "Visa / Mastercard / Apple Pay / Google Pay",
    icon: Package,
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

  const [deliveryMethod, setDeliveryMethod] = useState("nova-poshta");
  const [deliveryData, setDeliveryData] = useState({
    city: "",
    address: "",
    notes: "",
  });

  const [paymentMethod, setPaymentMethod] = useState("cash-on-delivery");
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

    if (!contactData.fullName.trim()) newErrors.fullName = "Введіть ПІБ";
    if (!contactData.phone.trim()) newErrors.phone = "Введіть телефон";
    if (!contactData.email.trim()) {
      newErrors.email = "Введіть email";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactData.email)) {
      newErrors.email = "Невірний формат email";
    }

    if (deliveryMethod !== "pickup") {
      if (!deliveryData.city.trim()) newErrors.city = "Введіть місто";
      if (!deliveryData.address.trim()) {
        newErrors.address = "Заповніть дані доставки";
      }
    }

    if (!paymentMethod) newErrors.paymentMethod = "Оберіть спосіб оплати";
    if (!agreeToTerms) newErrors.agreeToTerms = "Потрібно погодитись з умовами";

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
      toast?.success(`Замовлення ${created.id} успішно оформлено!`);
      navigate(`/order-success/${created.id}`, { replace: true });
    }, 450);
  };

  return (
    <div className="checkout">
      <div className="checkout__container">
        <h1 className="checkout__title">Оформлення замовлення</h1>

        <div className="checkout__layout">
          <div className="checkout__forms">
            {/* Contact info */}
            <section className="checkout__section">
              <h2 className="checkout__section-title">Контактні дані</h2>
              <p className="checkout__section-subtitle">
                Заповніть ваші контактні дані для зв'язку
              </p>

              <div className="checkout__form-group">
                <label htmlFor="fullName" className="checkout__label">
                  <User size={18} />
                  ПІБ
                </label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  value={contactData.fullName}
                  onChange={handleContactChange}
                  placeholder="Введіть ваше ПІБ"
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
                    Телефон
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={contactData.phone}
                    onChange={handleContactChange}
                    placeholder="+380 XX XXX XX XX"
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
                    placeholder="example@mail.com"
                    className={`checkout__input ${errors.email ? "error" : ""}`}
                  />
                  {errors.email && (
                    <span className="checkout__error">{errors.email}</span>
                  )}
                </div>
              </div>

              <div className="checkout__form-group">
                <label htmlFor="comment" className="checkout__label--comment">
                  Коментар до замовлення
                </label>
                <textarea
                  id="comment"
                  name="comment"
                  value={contactData.comment}
                  onChange={handleContactChange}
                  placeholder="Побажання до замовлення"
                  className="checkout__textarea"
                  rows="2"
                />
              </div>
            </section>

            {/* Delivery */}
            <section className="checkout__section">
              <h2 className="checkout__section-title">Спосіб доставки</h2>
              <p className="checkout__section-subtitle">
                Безкоштовна доставка при замовленні від{" "}
                {totals.freeShippingThreshold.toLocaleString("uk-UA")} {currency}
              </p>

              <div className="checkout__payment-grid checkout__delivery-grid">
                {DELIVERY_METHODS.map((option) => {
                  const Icon = option.icon;
                  const fee =
                    option.baseFee === 0 || totals.hasFreeShipping
                      ? "Безкоштовно"
                      : `${option.baseFee} ${currency}`;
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
                          {option.subtitle} · <strong>{fee}</strong>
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
                      Самовивіз за адресою: <strong>{STORE_INFO.address}</strong>{" "}
                      ({STORE_INFO.schedule})
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="checkout__form-group">
                    <label htmlFor="city" className="checkout__label">
                      <MapPin size={18} />
                      Місто / населений пункт
                    </label>
                    <input
                      type="text"
                      id="city"
                      name="city"
                      value={deliveryData.city}
                      onChange={handleDeliveryChange}
                      placeholder="Наприклад: Київ"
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
                      Примітки до доставки
                    </label>
                    <textarea
                      id="notes"
                      name="notes"
                      value={deliveryData.notes}
                      onChange={handleDeliveryChange}
                      placeholder="Додаткова інформація"
                      className="checkout__textarea"
                      rows="2"
                    />
                  </div>
                </>
              )}
            </section>

            {/* Payment */}
            <section className="checkout__section">
              <h2 className="checkout__section-title">Оплата</h2>
              <p className="checkout__section-subtitle">
                Оберіть зручний спосіб оплати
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
                  Погоджуюсь з{" "}
                  <button
                    type="button"
                    className="checkout__link"
                    onClick={(e) => {
                      e.preventDefault();
                      setLegalModal({ isOpen: true, type: "terms" });
                    }}
                  >
                    умовами оферти
                  </button>{" "}
                  та{" "}
                  <button
                    type="button"
                    className="checkout__link"
                    onClick={(e) => {
                      e.preventDefault();
                      setLegalModal({ isOpen: true, type: "privacy" });
                    }}
                  >
                    політикою конфіденційності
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
              <h2 className="checkout__summary-title">Підсумок замовлення</h2>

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
                        {item.price.toLocaleString("uk-UA")} {currency} ×{" "}
                        {item.qty}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="checkout__totals">
                <div className="checkout__total-row">
                  <span>Товари:</span>
                  <span>
                    {totals.subtotal.toLocaleString("uk-UA")} {currency}
                  </span>
                </div>
                {totals.discount > 0 && (
                  <div className="checkout__total-row">
                    <span>Знижка:</span>
                    <span className="checkout__discount">
                      -{totals.discount.toLocaleString("uk-UA")} {currency}
                    </span>
                  </div>
                )}
                <div className="checkout__total-row">
                  <span>Доставка:</span>
                  <span>
                    {shippingCost === 0
                      ? "Безкоштовно"
                      : `${shippingCost} ${currency}`}
                  </span>
                </div>
                <div className="checkout__total-row checkout__total-final">
                  <span>Разом:</span>
                  <span>
                    {grandTotal.toLocaleString("uk-UA")} {currency}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                onClick={handleSubmitOrder}
                className="checkout__submit-btn"
                disabled={isSubmitting || items.length === 0}
              >
                {isSubmitting ? "Оформлення..." : "Підтвердити замовлення"}
              </button>

              <div className="checkout__help">
                <h3 className="checkout__help-title">
                  <HelpCircle size={20} />
                  Потрібна допомога?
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
                    Часті запитання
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
