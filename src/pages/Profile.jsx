import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  Calendar,
  Edit2,
  Save,
  X,
  LogOut,
  Package,
  CreditCard,
  Truck,
  CheckCircle,
  Clock,
  XCircle,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useOrders } from "../hooks/useOrders";
import { useCart } from "../hooks/useCart";
import { useToast } from "../hooks/useToast";
import usePageMeta from "../hooks/usePageMeta";
import { SEO } from "../utils/seoData";
import "../styles/pages/_profile.scss";

const Profile = () => {
  usePageMeta(SEO.profile);
  const { user, logout, updateUser, isAuthenticated, isLoading } = useAuth();
  const { orders } = useOrders();
  const { addItem, currency } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);
  const [editedUser, setEditedUser] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });

  const handleReorder = (order) => {
    order.items.forEach((item) => {
      addItem({
        id: item.id,
        title: item.name,
        variant: item.variant || undefined,
        price: item.price,
        image: item.image || "/image-placeholder.png",
        qty: item.quantity || 1,
      });
    });
    toast?.success(`Items from order ${order.id} added to cart!`);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditedUser((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setSaveMessage(null);

    if (!editedUser.name?.trim()) {
      setSaveMessage({ type: "error", text: "Please enter your name" });
      return;
    }
    if (
      editedUser.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editedUser.email)
    ) {
      setSaveMessage({ type: "error", text: "Invalid email format" });
      return;
    }

    setIsSaving(true);

    const result = await updateUser(editedUser);

    if (result.success) {
      setIsEditing(false);
      setSaveMessage({ type: "success", text: "Profile updated successfully" });
      setTimeout(() => setSaveMessage(null), 4000);
    } else {
      setSaveMessage({
        type: "error",
        text: result.error || "Failed to save profile changes",
      });
    }

    setIsSaving(false);
  };

  const handleCancel = () => {
    setEditedUser({
      name: user?.name || "",
      email: user?.email || "",
      phone: user?.phone || "",
    });
    setIsEditing(false);
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const getStatusConfig = (status) => {
    const configs = {
      pending: { label: "Pending", icon: Clock, color: "warning" },
      confirmed: { label: "Confirmed", icon: CheckCircle, color: "info" },
      processing: { label: "Processing", icon: Clock, color: "warning" },
      shipping: { label: "In Transit", icon: Truck, color: "info" },
      delivered: { label: "Delivered", icon: CheckCircle, color: "success" },
      cancelled: { label: "Cancelled", icon: XCircle, color: "error" },
    };
    return configs[status] || configs.pending;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Recently";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (isLoading) {
    return (
      <div className="profile-page">
        <div className="profile-container">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="profile-page">
        <div className="profile-container">
          <div className="profile-not-auth">
            <User size={64} />
            <h2 className="profile-not-auth__title">
              Sign in to view your account
            </h2>
            <p className="profile-not-auth__text">
              Sign in to manage your profile details and access your order
              history.
            </p>
            <button
              className="btn btn-primary"
              onClick={() => navigate("/")}
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-container">
        <div className="profile-header">
          <div className="profile-header__content">
            <h1 className="profile-header__title">My Account</h1>
            <p className="profile-header__subtitle">
              Manage your personal details and view past orders
            </p>
          </div>

          <button
            className="btn btn-outline btn-icon"
            onClick={handleLogout}
            title="Sign out"
          >
            <LogOut size={20} />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="profile-user-info">
          <div className="profile-user-info__left">
            <div className="profile-user-info__avatar">
              <User size={48} />
            </div>
            <div className="profile-user-info__details">
              <h2 className="profile-user-info__name">
                {user?.name || "Customer"}
              </h2>
              <p className="profile-user-info__email">
                {user?.email || user?.phone || ""}
              </p>
            </div>
          </div>
          <div className="profile-user-info__right">
            <Calendar size={18} />
            <span className="profile-user-info__date">
              Member since: {formatDate(user?.createdAt)}
            </span>
          </div>
        </div>

        <div className="profile-content">
          <div className="profile-card profile-details">
            <div className="profile-card__header">
              <h3 className="profile-card__title">Personal Details</h3>

              {!isEditing ? (
                <button
                  className="btn btn-sm btn-outline"
                  onClick={() => setIsEditing(true)}
                >
                  <Edit2 size={16} />
                  <span>Edit</span>
                </button>
              ) : (
                <div className="profile-card__actions">
                  <button
                    className="btn btn-sm btn-outline"
                    onClick={handleCancel}
                    disabled={isSaving}
                  >
                    <X size={16} />
                    <span>Cancel</span>
                  </button>
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={handleSave}
                    disabled={isSaving}
                  >
                    <Save size={16} />
                    <span>{isSaving ? "Saving..." : "Save"}</span>
                  </button>
                </div>
              )}
            </div>

            {saveMessage && (
              <div
                className={`profile-save-message profile-save-message--${saveMessage.type}`}
              >
                {saveMessage.type === "success" ? (
                  <CheckCircle size={16} />
                ) : (
                  <AlertCircle size={16} />
                )}
                <span>{saveMessage.text}</span>
              </div>
            )}

            <div className="profile-form">
              <div className="profile-form__group">
                <label className="profile-form__label">
                  <User size={18} />
                  <span>Name</span>
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    name="name"
                    className="profile-form__input"
                    value={editedUser.name}
                    onChange={handleInputChange}
                    placeholder="Enter your name"
                  />
                ) : (
                  <p className="profile-form__value">
                    {user?.name || "Not specified"}
                  </p>
                )}
              </div>

              <div className="profile-form__group">
                <label className="profile-form__label">
                  <Mail size={18} />
                  <span>Email</span>
                </label>
                {isEditing ? (
                  <input
                    type="email"
                    name="email"
                    className="profile-form__input"
                    value={editedUser.email}
                    onChange={handleInputChange}
                    placeholder="email@example.com"
                  />
                ) : (
                  <p className="profile-form__value">
                    {user?.email || "Not specified"}
                  </p>
                )}
              </div>

              <div className="profile-form__group">
                <label className="profile-form__label">
                  <Phone size={18} />
                  <span>Phone</span>
                </label>
                {isEditing ? (
                  <input
                    type="tel"
                    name="phone"
                    className="profile-form__input"
                    value={editedUser.phone}
                    onChange={handleInputChange}
                    placeholder="+1 (555) 123-4567"
                  />
                ) : (
                  <p className="profile-form__value profile-form__value--phone">
                    {user?.phone || "Not specified"}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Order history */}
        <div className="profile-orders">
          <div className="profile-orders__header">
            <h3 className="profile-orders__title">
              <Package size={24} />
              Order History
            </h3>
          </div>

          {orders.length === 0 ? (
            <div className="profile-orders-empty">
              <Package size={48} />
              <p>You haven&apos;t placed any orders yet</p>
            </div>
          ) : (
            <div className="profile-orders-list">
              {orders.map((order) => {
                const statusConfig = getStatusConfig(order.status);
                const StatusIcon = statusConfig.icon;

                return (
                  <div key={order.id} className="order-card">
                    <div className="order-card__header">
                      <div className="order-card__header-left">
                        <div className="order-card__id">
                          <Package size={20} />
                          <span>Order {order.id}</span>
                        </div>
                        <div className="order-card__date">
                          <Calendar size={16} />
                          <span>{formatDate(order.date)}</span>
                        </div>
                      </div>
                      <div
                        className={`order-card__status order-card__status--${statusConfig.color}`}
                      >
                        <StatusIcon size={18} />
                        <span>{statusConfig.label}</span>
                      </div>
                    </div>

                    <div className="order-card__items">
                      {order.items.map((item, idx) => (
                        <div key={`${item.id}-${idx}`} className="order-item">
                          <div className="order-item__details">
                            <h4 className="order-item__name">
                              {item.name}
                              {item.variant ? ` (${item.variant})` : ""}
                            </h4>
                          </div>
                          <div className="order-item__pricing">
                            <span className="order-item__qty-price">
                              {item.quantity} &times; {currency}
                              {Number(item.price).toLocaleString("en-US")}
                            </span>
                            <span className="order-item__total">
                              {currency}
                              {Number(item.total).toLocaleString("en-US")}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="order-card__footer">
                      <div className="order-card__info">
                        <div className="order-card__delivery">
                          <Truck size={16} />
                          <span>
                            {order.deliveryMethod}
                            {order.deliveryAddress
                              ? ` · ${order.deliveryAddress}`
                              : ""}
                          </span>
                        </div>
                        <div className="order-card__actions-row">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            onClick={() => handleReorder(order)}
                          >
                            <RotateCcw size={14} />
                            <span>Reorder</span>
                          </button>
                          <div className="order-card__total">
                            <CreditCard size={16} />
                            <span className="order-card__total-label">
                              Total:
                            </span>
                            <span className="order-card__total-value">
                              {currency}
                              {Number(order.total).toLocaleString("en-US")}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
