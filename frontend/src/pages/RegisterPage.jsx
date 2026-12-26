import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { UserPlus } from "lucide-react";
import { apiRequest } from "../api";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState({ type: "", msg: "" });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!username.trim() || password.length < 8) {
      setStatus({
        type: "err",
        msg: "Enter a username and a password of at least 8 characters.",
      });
      return;
    }
    setLoading(true);
    try {
      await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({ username: username.trim(), password }),
      });
      setStatus({
        type: "ok",
        msg: "Account created! Redirecting to login...",
      });
      setTimeout(() => {
        navigate(`/login?registered=1&user=${encodeURIComponent(username.trim())}`);
      }, 850);
    } catch (err) {
      setStatus({ type: "err", msg: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-bg">
      <motion.div
        className="auth-card"
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <h1>Join Dhaba Express</h1>
        <p style={{ color: "var(--muted)", fontSize: "0.92rem", marginBottom: "1.4rem" }}>
          Register once to order fresh tandoori dishes and track your kitchen status.
        </p>

        {status.msg && <div className={`toast ${status.type}`}>{status.msg}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="reg-username">Username</label>
            <input
              id="reg-username"
              type="text"
              placeholder="e.g. sara"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="reg-password">Password (minimum 8 characters)</label>
            <input
              id="reg-password"
              type="password"
              placeholder="At least 8 characters"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ width: "100%" }}
          >
            <UserPlus size={17} />
            {loading ? "Creating Account..." : "Create Account"}
          </motion.button>
        </form>

        <p style={{ marginTop: "1.15rem", fontSize: "0.88rem", textAlign: "center", color: "var(--muted)" }}>
          Already registered?{" "}
          <Link to="/login" style={{ color: "var(--terracotta)", fontWeight: 600 }}>
            Log in here
          </Link>
        </p>
      </motion.div>
    </main>
  );
}
