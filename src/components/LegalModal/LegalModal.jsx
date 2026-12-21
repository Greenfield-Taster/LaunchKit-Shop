import { useRef } from "react";
import { X, FileText, Shield } from "lucide-react";
import { STORE_INFO } from "../../utils/storeInfo";
import useScrollLock from "../../hooks/useScrollLock";
import useFocusTrap from "../../hooks/useFocusTrap";
import "./LegalModal.scss";

const termsContent = (
  <>
    <section className="legal-modal__section">
      <h3 className="legal-modal__section-title">
        <span className="legal-modal__section-number">1</span>
        General Terms
      </h3>
      <div className="legal-modal__text">
        <p>
          These Terms of Service govern purchases and use of the{" "}
          <strong>{STORE_INFO.name}</strong> online storefront (the
          &ldquo;Seller&rdquo;).
        </p>
        <p>
          By placing an order on this website, you agree to be bound by these
          Terms. We reserve the right to update these Terms at any time; the
          latest version is always published on this site.
        </p>
      </div>
    </section>

    <section className="legal-modal__section">
      <h3 className="legal-modal__section-title">
        <span className="legal-modal__section-number">2</span>
        Orders &amp; Pricing
      </h3>
      <div className="legal-modal__text">
        <p>Orders can be placed:</p>
        <ul>
          <li>Online through our website cart — 24/7</li>
          <li>
            By phone: {STORE_INFO.phonesFormatted[0]} ({STORE_INFO.schedule})
          </li>
          <li>By email: {STORE_INFO.email}</li>
        </ul>
        <p>
          Displayed prices apply at the time of checkout. If an item becomes
          unavailable, our support team will contact you promptly to offer an
          alternative or a full refund.
        </p>
      </div>
    </section>

    <section className="legal-modal__section">
      <h3 className="legal-modal__section-title">
        <span className="legal-modal__section-number">3</span>
        Payment Methods
      </h3>
      <div className="legal-modal__text">
        <p>Supported payment methods include:</p>
        <ul>
          <li>Credit or debit card online (Visa / Mastercard)</li>
          <li>Apple Pay and Google Pay</li>
          <li>Pay on delivery (cash or card)</li>
          <li>Bank invoice transfer for business customers</li>
        </ul>
      </div>
    </section>

    <section className="legal-modal__section">
      <h3 className="legal-modal__section-title">
        <span className="legal-modal__section-number">4</span>
        Shipping &amp; Pickup
      </h3>
      <div className="legal-modal__text">
        <p>Available delivery options:</p>
        <ul>
          <li>Standard Ground Shipping (3–5 business days)</li>
          <li>Express Courier Delivery (1–2 business days)</li>
          <li>Parcel Locker Pickup</li>
          <li>
            Free Store Pickup at{" "}
            {STORE_INFO.pickupAddress || STORE_INFO.address}
          </li>
        </ul>
        <p>
          Orders meeting the free-shipping threshold qualify for complimentary
          standard or express delivery.
        </p>
      </div>
    </section>

    <section className="legal-modal__section">
      <h3 className="legal-modal__section-title">
        <span className="legal-modal__section-number">5</span>
        Returns &amp; Warranty
      </h3>
      <div className="legal-modal__text">
        <p>
          Unused items in original condition and packaging may be returned or
          exchanged within 30 days of delivery. Refunds are issued within 5–7
          business days after receiving the returned item.
        </p>
        <p>
          All products carry a manufacturer warranty of 12 to 36 months against
          defects in materials and workmanship.
        </p>
      </div>
    </section>

    <section className="legal-modal__section">
      <h3 className="legal-modal__section-title">
        <span className="legal-modal__section-number">6</span>
        Contact Information
      </h3>
      <div className="legal-modal__text">
        <p>{STORE_INFO.name}</p>
        <ul>
          <li>Address: {STORE_INFO.address}</li>
          <li>Phone: {STORE_INFO.phonesFormatted[0]}</li>
          <li>Email: {STORE_INFO.email}</li>
          <li>Hours: {STORE_INFO.schedule}</li>
        </ul>
      </div>
    </section>
  </>
);

const privacyContent = (
  <>
    <section className="legal-modal__section">
      <h3 className="legal-modal__section-title">
        <span className="legal-modal__section-number">1</span>
        Overview
      </h3>
      <div className="legal-modal__text">
        <p>
          This Privacy Policy explains how <strong>{STORE_INFO.name}</strong>{" "}
          collects, uses, and safeguards personal information when you browse or
          make a purchase on our store.
        </p>
      </div>
    </section>

    <section className="legal-modal__section">
      <h3 className="legal-modal__section-title">
        <span className="legal-modal__section-number">2</span>
        Information We Collect
      </h3>
      <div className="legal-modal__text">
        <ul>
          <li>Full name</li>
          <li>Phone number and email address</li>
          <li>Shipping address and order details</li>
        </ul>
        <p>
          We never store full payment card numbers or CVV codes on our servers;
          payments are processed directly by certified payment providers.
        </p>
      </div>
    </section>

    <section className="legal-modal__section">
      <h3 className="legal-modal__section-title">
        <span className="legal-modal__section-number">3</span>
        How We Use Your Data
      </h3>
      <div className="legal-modal__text">
        <ul>
          <li>Fulfilling and delivering your orders</li>
          <li>Sending order confirmations and shipping updates</li>
          <li>Providing customer support and handling warranty requests</li>
        </ul>
        <p>
          We never sell your personal information to third parties. Data is
          shared strictly with shipping carriers and payment processors required
          to complete your order.
        </p>
      </div>
    </section>

    <section className="legal-modal__section">
      <h3 className="legal-modal__section-title">
        <span className="legal-modal__section-number">4</span>
        Your Rights &amp; Contact
      </h3>
      <div className="legal-modal__text">
        <p>
          You may request access to, correction of, or deletion of your personal
          data at any time by contacting us:
        </p>
        <ul>
          <li>Email: {STORE_INFO.email}</li>
          <li>Phone: {STORE_INFO.phonesFormatted[0]}</li>
          <li>Address: {STORE_INFO.address}</li>
        </ul>
      </div>
    </section>
  </>
);

const MODAL_CONFIG = {
  terms: {
    title: "Terms of Service",
    icon: FileText,
    content: termsContent,
  },
  privacy: {
    title: "Privacy Policy",
    icon: Shield,
    content: privacyContent,
  },
};

const LegalModal = ({ isOpen, onClose, type = "terms" }) => {
  const containerRef = useRef(null);

  useScrollLock(isOpen);
  useFocusTrap(containerRef, { isActive: isOpen, onClose });

  if (!isOpen) return null;

  const config = MODAL_CONFIG[type] || MODAL_CONFIG.terms;
  const Icon = config.icon;

  return (
    <div className="legal-modal">
      <div className="legal-modal__overlay" onClick={onClose} />
      <div
        className="legal-modal__container"
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-label={config.title}
      >
        <div className="legal-modal__header">
          <div className="legal-modal__header-left">
            <Icon size={24} />
            <h2 className="legal-modal__title">{config.title}</h2>
          </div>
          <button
            className="legal-modal__close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={24} />
          </button>
        </div>

        <div className="legal-modal__content">{config.content}</div>

        <div className="legal-modal__footer">
          <button className="legal-modal__button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default LegalModal;
