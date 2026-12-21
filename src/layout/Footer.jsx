import { Link } from "react-router-dom";
import {
  Facebook,
  Instagram,
  Send,
  Phone,
  Mail,
  MapPin,
  Clock,
  Wallet,
  Smartphone,
  CreditCard,
  FileText,
} from "lucide-react";

import { STORE_INFO } from "../utils/storeInfo";
import "../styles/layout/_footer.scss";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer__container">
        <div className="footer__content">
          <div className="footer__brand">
            <div className="footer__brand-logo">{STORE_INFO.name}</div>

            <div className="footer__brand-social">
              <a
                href={STORE_INFO.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="social-link"
              >
                <Facebook size={20} />
              </a>
              <a
                href={STORE_INFO.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="social-link"
              >
                <Instagram size={20} />
              </a>
              <a
                href={STORE_INFO.social.telegram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Telegram"
                className="social-link"
              >
                <Send size={20} />
              </a>
            </div>
          </div>

          <div className="footer__section">
            <h3 className="footer__section-title">Navigation</h3>
            <ul className="footer__section-links">
              <li>
                <Link to="/catalog">Product Catalog</Link>
              </li>
              <li>
                <Link to="/catalog?categories=sale&sort=discount">Deals &amp; Sale</Link>
              </li>
              <li>
                <Link to="/contacts#faq">Shipping &amp; Payment</Link>
              </li>
              <li>
                <Link to="/contacts#faq">Returns &amp; Exchanges</Link>
              </li>
            </ul>
          </div>

          <div className="footer__section">
            <h3 className="footer__section-title">Contact</h3>
            <div className="footer__contact-list">
              {STORE_INFO.phones.map((phone, i) => (
                <a key={phone} href={`tel:${phone}`} className="contact-item">
                  <Phone size={18} />
                  <span>{STORE_INFO.phonesFormatted[i]}</span>
                </a>
              ))}
              <a href={`mailto:${STORE_INFO.email}`} className="contact-item">
                <Mail size={18} />
                <span>{STORE_INFO.email}</span>
              </a>
              <div className="contact-item">
                <MapPin size={18} />
                <span>{STORE_INFO.address}</span>
              </div>
              <div className="contact-item">
                <Clock size={18} />
                <span>{STORE_INFO.schedule}</span>
              </div>
            </div>
          </div>

          <div className="footer__section">
            <h3 className="footer__section-title">Payment Methods</h3>
            <div className="footer__payment-methods">
              <div className="payment-method">
                <CreditCard size={20} />
                <span>Visa / Mastercard</span>
              </div>
              <div className="payment-method">
                <Smartphone size={20} />
                <span>Apple Pay / Google Pay</span>
              </div>
              <div className="payment-method">
                <Wallet size={20} />
                <span>Pay on Delivery</span>
              </div>
              <div className="payment-method">
                <FileText size={20} />
                <span>Business Invoice</span>
              </div>
            </div>
          </div>
        </div>

        <div className="footer__bottom">
          <div className="footer__copyright">
            &copy; {currentYear} {STORE_INFO.name}. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
