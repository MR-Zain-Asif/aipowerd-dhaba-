import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  Award,
  Clock,
  CloudRain,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Truck,
  Utensils,
} from "lucide-react";
import { apiRequest, DISH_CATALOG, HERO_SPREAD_IMAGE } from "../api";

const JOURNEY_STEPS = [
  {
    icon: Utensils,
    step: "01",
    title: "Placed",
    desc: "Select your dish and quantity (1 to 20). Every order is verified against the live menu.",
  },
  {
    icon: CreditCard,
    step: "02",
    title: "Paid",
    desc: "Fast 2-second payment gateway check with automatic 3x retry resilience.",
  },
  {
    icon: Clock,
    step: "03",
    title: "Cooked",
    desc: "Our twin dhaba stoves cook waiting orders concurrently without blocking the kitchen.",
  },
  {
    icon: CloudRain,
    step: "04",
    title: "Delivered",
    desc: "Live Karachi weather sets 30 min (clear sky) or 50 min (rain) delivery time.",
  },
];

export default function HomePage({ user }) {
  const [menu, setMenu] = useState([]);
  const [error, setError] = useState("");
  const [selectedDish, setSelectedDish] = useState(null);

  useEffect(() => {
    apiRequest("/menu")
      .then(setMenu)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <>
      {/* Editorial Split Dhaba Hero with Visible Dish Photography */}
      <section className="hero">
        <div className="hero-inner">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="hero-kicker">
              <Sparkles size={14} />
              Authentic Highway Tandoor &amp; Iron Karahi
            </div>
            <h1>
              Highway Flavors.
              <br />
              <span>Royal Dhaba Soul.</span>
            </h1>
            <p className="hero-lead">
              Sizzling iron-wok karahi, saffron-layered handi biryani, blistered
              tandoori naan, and cardamom kulhad chai — cooked fresh on our twin
              stoves and delivered by live weather timing.
            </p>
            <div className="hero-actions">
              <motion.a
                href="#dishes"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                className="btn btn-brass"
              >
                Explore Dishes
                <ArrowDown size={16} />
              </motion.a>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }}>
                <Link
                  to={user ? "/customer" : "/register"}
                  className="btn btn-primary"
                >
                  {user ? "Order Now" : "Register & Order"}
                  <ArrowRight size={16} />
                </Link>
              </motion.div>
              {!user && (
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }}>
                  <Link to="/login" className="btn btn-outline">
                    Customer Login
                  </Link>
                </motion.div>
              )}
            </div>
          </motion.div>

          {/* Clearly Visible Layered Food Photography Showcase */}
          <motion.div
            className="hero-visual"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.12 }}
          >
            <motion.img
              whileHover={{ scale: 1.02 }}
              className="hero-photo-main"
              src={HERO_SPREAD_IMAGE}
              alt="Dhaba Express traditional feast spread"
            />
            <motion.img
              whileHover={{ scale: 1.04 }}
              className="hero-photo-sub"
              src={DISH_CATALOG.biryani.image}
              alt="Saffron Handi Biryani"
            />
            <motion.img
              whileHover={{ scale: 1.04 }}
              className="hero-photo-sub"
              src={DISH_CATALOG.karahi.image}
              alt="Sizzling Iron Karahi"
            />
            <div className="hero-tag-card">
              <Award size={15} />
              Fresh Batch Cooking &bull; 100% Halal
            </div>
          </motion.div>
        </div>
      </section>

      {/* Dhaba Heritage Strip */}
      <div className="dhaba-strip">
        <span>
          <Utensils size={14} /> Blistered Tandoori Naan
        </span>
        <span>
          <ShieldCheck size={14} /> 100% Halal Sourced
        </span>
        <span>
          <Truck size={14} /> 30 Min Clear / 50 Min Rain Delivery
        </span>
      </div>

      {/* Scroll-Down Dishes Section */}
      <section id="dishes" className="section">
        <div className="section-head">
          <div className="section-eyebrow">Signature Menu</div>
          <h2>From Our Tandoor &amp; Iron Wok</h2>
        </div>

        {error && <div className="toast err">{error}</div>}

        <div className="dishes-grid">
          {menu.map((dish, idx) => {
            const meta = DISH_CATALOG[dish.name] || {
              image: HERO_SPREAD_IMAGE,
              badge: "House Special",
              spice: "Traditional",
              origin: "Dhaba Kitchen",
              desc: "Freshly prepared to order in our traditional kitchen.",
            };
            const isSelected = selectedDish === dish.name;

            return (
              <motion.article
                key={dish.name}
                className="dish-card"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                whileHover={{ y: -6 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => setSelectedDish(isSelected ? null : dish.name)}
                style={{
                  cursor: "pointer",
                  borderColor: isSelected ? "var(--terracotta)" : undefined,
                  boxShadow: isSelected
                    ? "0 0 0 2px var(--terracotta), 0 14px 30px rgba(184,63,29,0.18)"
                    : undefined,
                }}
              >
                <div className="dish-img-wrap">
                  <img src={meta.image} alt={dish.name} loading="lazy" />
                  <span className="dish-badge">{meta.badge}</span>
                </div>
                <div className="dish-body">
                  <div className="dish-row">
                    <h3 className="dish-title">{dish.name}</h3>
                    <span className="dish-price">Rs {dish.price}</span>
                  </div>
                  <p className="dish-desc">{meta.desc}</p>
                  <div className="dish-footer">
                    <span>
                      {meta.origin} &bull; {dish.cook_seconds}s cook
                    </span>
                    <Link
                      to={user ? "/customer" : "/login"}
                      onClick={(e) => e.stopPropagation()}
                      className="btn btn-primary"
                      style={{ padding: "0.42rem 0.9rem", fontSize: "0.82rem" }}
                    >
                      Order
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* Order Journey Section */}
      <section id="journey" className="section">
        <div className="section-head">
          <div className="section-eyebrow">Kitchen Workflow</div>
          <h2>The Journey of Every Dhaba Order</h2>
        </div>

        <div className="journey-grid">
          {JOURNEY_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                className="journey-card"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                whileHover={{ y: -4 }}
              >
                <div className="journey-icon">
                  <Icon size={22} />
                </div>
                <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "1.4rem" }}>
                  {item.step}. {item.title}
                </h3>
                <p className="dish-desc" style={{ marginTop: "0.4rem" }}>
                  {item.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <footer>
        <strong>Dhaba Express</strong> &mdash; Highway Flavors &bull; Powered by
        FastAPI, React &amp; Supabase
      </footer>
    </>
  );
}
