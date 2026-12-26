import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { LogIn } from "lucide-react";
import { apiRequest, setStoredUser } from "../api";

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState({ type: "", msg: "" });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (params.get("registered") === "1") {
      const u = params.get("user") || "";
      setUsername(u);
      setStatus({
        type: "ok",
        msg: `Account created for ${u}. Please sign in.`,
      });
    }
  }, [params]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setStatus({ type: "err", msg: "Enter both username and password." });
      return;
    }
    setLoading(true);
    try {
      const user = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username: username.trim(), password }),
      });
      setStoredUser(user);
      onLogin(user);
      setStatus({ type: "ok", msg: `Welcome back, ${user.username}!` });
      setTimeout(() => {
        navigate("/customer");
      }, 550);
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
        <h1>Customer Login</h1>
        <p style={{ color: "var(--muted)", fontSize: "0.92rem", marginBottom: "1.4rem" }}>
          Sign in to open your Dhaba Express ordering portal.
        </p>

        {status.msg && <div className={`toast ${status.type}`}>{status.msg}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              placeholder="Enter your password"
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
            <LogIn size={17} />
            {loading ? "Signing In..." : "Login to Customer Page"}
          </motion.button>
        </form>

        <p style={{ marginTop: "1.15rem", fontSize: "0.88rem", textAlign: "center", color: "var(--muted)" }}>
          New to Dhaba Express?{" "}
          <Link to="/register" style={{ color: "var(--terracotta)", fontWeight: 600 }}>
            Register here
          </Link>
        </p>
      </motion.div>
    </main>
  );
}
