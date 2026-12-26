import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ChefHat, Minus, Plus, RefreshCw, ShoppingBag } from "lucide-react";
import { apiRequest, DISH_CATALOG, HERO_SPREAD_IMAGE } from "../api";

export default function CustomerPage({ user }) {
  const [menu, setMenu] = useState([]);
  const [selectedDish, setSelectedDish] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState({ type: "", msg: "" });
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  async function loadData() {
    try {
      const [menuItems, myOrders] = await Promise.all([
        apiRequest("/menu"),
        apiRequest("/orders/me"),
      ]);
      setMenu(menuItems);
      if (!selectedDish && menuItems.length > 0) {
        setSelectedDish(menuItems[0].name);
      }
      setOrders(myOrders);
    } catch (err) {
      setStatus({ type: "err", msg: err.message });
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const currentDish = menu.find((d) => d.name === selectedDish);
  const meta = DISH_CATALOG[selectedDish] || {
    image: HERO_SPREAD_IMAGE,
    badge: "Dhaba Special",
    desc: "",
  };

  async function handleOrder(e) {
    e.preventDefault();
    if (!currentDish) return;
    setSubmitting(true);
    try {
      const placed = await apiRequest("/orders", {
        method: "POST",
        body: JSON.stringify({ dish: currentDish.name, quantity }),
      });
      setStatus({
        type: "ok",
        msg: `Order #${placed.id} placed: ${placed.quantity} x ${placed.dish} (Rs ${placed.total})`,
      });
      const updated = await apiRequest("/orders/me");
      setOrders(updated);
    } catch (err) {
      setStatus({ type: "err", msg: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="section">
      {status.msg && <div className={`toast ${status.type}`}>{status.msg}</div>}

      <div className="portal-grid">
        {/* Order Builder */}
        <motion.section
          className="panel"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2>
            <ShoppingBag size={22} color="var(--terracotta)" />
            Place a Fresh Order
          </h2>

          {currentDish && (
            <div style={{ marginBottom: "1rem" }}>
              <div
                style={{
                  position: "relative",
                  borderRadius: "12px",
                  overflow: "hidden",
                  height: "190px",
                  marginBottom: "0.65rem",
                }}
              >
                <img
                  src={meta.image}
                  alt={currentDish.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
                <span className="dish-badge">{meta.badge}</span>
              </div>
              <p style={{ fontSize: "0.88rem", color: "var(--muted)" }}>
                {meta.desc}
              </p>
            </div>
          )}

          <form onSubmit={handleOrder}>
            <div className="form-field">
              <label htmlFor="dish-select">Dish</label>
              <select
                id="dish-select"
                value={selectedDish}
                onChange={(e) => setSelectedDish(e.target.value)}
              >
                {menu.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name.toUpperCase()} &mdash; Rs {d.price}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label>Quantity (1 to 20)</label>
              <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  className="btn btn-subtle"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  <Minus size={16} />
                </motion.button>
                <strong style={{ minWidth: "32px", textAlign: "center" }}>
                  {quantity}
                </strong>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  className="btn btn-subtle"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                >
                  <Plus size={16} />
                </motion.button>
                <span style={{ marginLeft: "auto", fontWeight: 700, color: "var(--terracotta)" }}>
                  Total: Rs {currentDish ? currentDish.price * quantity : 0}
                </span>
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={submitting || !currentDish}
              className="btn btn-primary"
              style={{ width: "100%", marginTop: "0.5rem" }}
            >
              {submitting ? "Sending to Kitchen..." : "Place Order"}
            </motion.button>
          </form>
        </motion.section>

        {/* Customer Orders */}
        <motion.section
          className="panel"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.5rem",
              marginBottom: "1rem",
            }}
          >
            <h2 style={{ marginBottom: 0 }}>My Orders</h2>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={loadData}
                className="btn btn-subtle"
                style={{ padding: "0.45rem 0.85rem" }}
              >
                <RefreshCw size={15} />
                Refresh
              </motion.button>
              <motion.div whileTap={{ scale: 0.94 }}>
                <Link
                  to="/chef"
                  className="btn btn-emerald"
                  style={{ padding: "0.45rem 0.85rem" }}
                >
                  <ChefHat size={15} />
                  Chef Kitchen
                </Link>
              </motion.div>
            </div>
          </div>

          {orders.length === 0 ? (
            <p style={{ color: "var(--muted)" }}>
              No orders yet. Pick a dish on the left to place your first order.
            </p>
          ) : (
            orders.map((o) => (
              <motion.div
                key={o.id}
                className="order-row"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <div>
                  <strong>#{o.id}</strong> &bull; {o.quantity} x{" "}
                  <span style={{ textTransform: "capitalize" }}>{o.dish}</span>
                  <div style={{ fontSize: "0.82rem", color: "var(--muted)" }}>
                    Rs {o.total}
                  </div>
                </div>
                <span className={`pill pill-${o.status}`}>{o.status}</span>
              </motion.div>
            ))
          )}
        </motion.section>
      </div>
    </main>
  );
}
