import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ChefHat, LogOut, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { clearStoredUser } from "../api";

export default function Navbar({ user, onLogout }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  function handleLogout() {
    clearStoredUser();
    onLogout?.();
    navigate("/");
  }

  return (
    <>
      <div className="dhaba-ribbon" />
      <header className="navbar">
        <Link to="/" className="brand">
          <motion.div
            whileHover={{ rotate: -8, scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            className="brand-emblem"
          >
            <UtensilsCrossed size={20} />
          </motion.div>
          <div>
            <div className="brand-title">Dhaba Express</div>
            <div className="brand-sub">
              Charcoal Tandoor &bull; Twin-Stove Kitchen &bull; Weather-Smart Delivery
            </div>
          </div>
        </Link>

        <nav className="nav-group">
          <a href="/#dishes" className="nav-link">
            Dishes
          </a>
          <a href="/#journey" className="nav-link">
            Kitchen Craft
          </a>
          <Link
            to="/chef"
            className={`nav-link ${pathname === "/chef" ? "active" : ""}`}
          >
            Chef Console
          </Link>

          {user ? (
            <>
              <motion.div whileTap={{ scale: 0.95 }}>
                <Link to="/customer" className="btn btn-brass">
                  <ShoppingBag size={16} />
                  Order ({user.username})
                </Link>
              </motion.div>
              <motion.div whileTap={{ scale: 0.95 }}>
                <Link to="/chef" className="btn btn-outline">
                  <ChefHat size={16} />
                  Kitchen
                </Link>
              </motion.div>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleLogout}
                className="btn btn-subtle"
              >
                <LogOut size={16} />
                Logout
              </motion.button>
            </>
          ) : (
            <>
              <motion.div whileTap={{ scale: 0.95 }}>
                <Link to="/register" className="btn btn-outline">
                  Register
                </Link>
              </motion.div>
              <motion.div whileTap={{ scale: 0.95 }}>
                <Link to="/login" className="btn btn-primary">
                  Login
                </Link>
              </motion.div>
            </>
          )}
        </nav>
      </header>
    </>
  );
}
