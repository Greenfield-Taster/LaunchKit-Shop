import { Link, useParams } from "react-router-dom";
import { CheckCircle, Package, Truck, CreditCard, ArrowRight } from "lucide-react";
import { useOrders } from "../hooks/useOrders";
import { useCart } from "../hooks/useCart";
import usePageMeta from "../hooks/usePageMeta";
import { SEO } from "../utils/seoData";
import "../styles/pages/_order-success.scss";

const OrderSuccess = () => {
  usePageMeta(SEO.orderSuccess);
  const { orderId } = useParams();
  const { getOrderById } = useOrders();
  const { currency } = useCart();

  const order = getOrderById(orderId);

  return (
    <div className="order-success">
      <div className="order-success__card">
        <div className="order-success__badge">
          <CheckCircle size={48} />
        </div>

        <h1 className="order-success__title">Thank you for your order!</h1>
        <p className="order-success__subtitle">
          Order <strong>{order?.id || orderId}</strong> has been confirmed and
          is being prepared. We&apos;ll send shipping updates shortly.
        </p>

        {order && (
          <div className="order-success__details">
            <div className="order-success__meta">
              <div className="order-success__meta-item">
                <Truck size={18} />
                <div>
                  <span className="order-success__meta-label">Shipping</span>
                  <strong>{order.deliveryMethod}</strong>
                  {order.deliveryAddress && <p>{order.deliveryAddress}</p>}
                </div>
              </div>

              <div className="order-success__meta-item">
                <CreditCard size={18} />
                <div>
                  <span className="order-success__meta-label">Payment</span>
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
                      {item.variant ? ` (${item.variant})` : ""} &times;{" "}
                      {item.quantity}
                    </span>
                  </div>
                  <strong>
                    {currency}
                    {item.total.toLocaleString("en-US")}
                  </strong>
                </div>
              ))}
            </div>

            <div className="order-success__total">
              <span>Total:</span>
              <strong>
                {currency}
                {order.total.toLocaleString("en-US")}
              </strong>
            </div>
          </div>
        )}

        <div className="order-success__actions">
          <Link to="/profile" className="btn btn-primary">
            View My Orders
            <ArrowRight size={16} />
          </Link>
          <Link to="/catalog" className="btn btn-ghost">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderSuccess;
