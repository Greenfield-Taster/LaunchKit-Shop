import { Link, useParams } from "react-router-dom";
import { CheckCircle, Package, Truck, CreditCard, ArrowRight } from "lucide-react";
import { useOrders } from "../hooks/useOrders";
import usePageMeta from "../hooks/usePageMeta";
import { SEO } from "../utils/seoData";
import "../styles/pages/_order-success.scss";

const OrderSuccess = () => {
  usePageMeta(SEO.orderSuccess);
  const { orderId } = useParams();
  const { getOrderById } = useOrders();

  const order = getOrderById(orderId);

  return (
    <div className="order-success">
      <div className="order-success__card">
        <div className="order-success__badge">
          <CheckCircle size={48} />
        </div>

        <h1 className="order-success__title">Дякуємо за замовлення!</h1>
        <p className="order-success__subtitle">
          Ваше замовлення <strong>{order?.id || orderId}</strong> прийнято в
          обробку. Наш менеджер зв'яжеться з вами найближчим часом.
        </p>

        {order && (
          <div className="order-success__details">
            <div className="order-success__meta">
              <div className="order-success__meta-item">
                <Truck size={18} />
                <div>
                  <span className="order-success__meta-label">Доставка</span>
                  <strong>{order.deliveryMethod}</strong>
                  {order.deliveryAddress && <p>{order.deliveryAddress}</p>}
                </div>
              </div>

              <div className="order-success__meta-item">
                <CreditCard size={18} />
                <div>
                  <span className="order-success__meta-label">Оплата</span>
                  <strong>{order.paymentMethod}</strong>
                </div>
              </div>
            </div>

            <div className="order-success__items">
              {order.items.map((item, idx) => (
                <div key={`${item.id}-${idx}`} className="order-success__item">
                  <div className="order-success__item-left">
                    <Package size={16} />
                    <span>
                      {item.name}
                      {item.variant ? ` (${item.variant})` : ""} ×{" "}
                      {item.quantity}
                    </span>
                  </div>
                  <strong>{item.total.toLocaleString("uk-UA")} ₴</strong>
                </div>
              ))}
            </div>

            <div className="order-success__total">
              <span>Разом до сплати:</span>
              <strong>{order.total.toLocaleString("uk-UA")} ₴</strong>
            </div>
          </div>
        )}

        <div className="order-success__actions">
          <Link to="/profile" className="btn btn-primary">
            Мої замовлення
            <ArrowRight size={16} />
          </Link>
          <Link to="/catalog" className="btn btn-ghost">
            Продовжити покупки
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderSuccess;
