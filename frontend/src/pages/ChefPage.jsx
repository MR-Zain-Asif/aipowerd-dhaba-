import { useState } from "react";
import { Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { BarChart3, ChefHat, CloudRain, Flame } from "lucide-react";
import { apiRequest } from "../api";

export default function ChefPage({ user }) {
  const [status, setStatus] = useState({ type: "", msg: "" });
  const [cooking, setCooking] = useState(false);
  const [cookResult, setCookResult] = useState(null);
  const [report, setReport] = useState(null);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  async function handleCookAll() {
    setCooking(true);
    setStatus({
      type: "ok",
      msg: "Firing up both dhaba stoves and processing waiting orders...",
    });
    try {
      const data = await apiRequest("/kitchen/cook", { method: "POST" });
      setCookResult(data);
      setStatus({
        type: "ok",
        msg: `Batch complete: ${data.processed.length} orders processed.`,
      });
    } catch (err) {
      setStatus({ type: "err", msg: err.message });
    } finally {
      setCooking(false);
    }
  }

  async function handleGenerateReport() {
    try {
      const rep = await apiRequest("/report");
      setReport(rep);
      setStatus({
        type: "ok",
        msg: "Owner sales report generated and saved to report.json.",
      });
    } catch (err) {
      setStatus({ type: "err", msg: err.message });
    }
  }

  return (
    <main className="section">
      {status.msg && <div className={`toast ${status.type}`}>{status.msg}</div>}

      <div className="portal-grid">
        {/* Twin-Stove Kitchen Panel */}
        <motion.section
          className="panel"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2>
            <ChefHat size={22} color="var(--emerald)" />
            Twin-Stove Kitchen Console
          </h2>
          <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginBottom: "1rem" }}>
            Runs all <strong>placed</strong> orders concurrently: verifies payment
            (max 2s, 3 retries), cooks across 2 stoves, checks live Karachi weather
            (30 min clear / 50 min rain), and updates statuses.
          </p>

          <motion.button
            whileTap={{ scale: 0.96 }}
            disabled={cooking}
            onClick={handleCookAll}
            className="btn btn-emerald"
            style={{ width: "100%", marginBottom: "1rem" }}
          >
            <Flame size={17} />
            {cooking ? "Cooking Waiting Orders..." : "Cook All Waiting Orders"}
          </motion.button>

          {cookResult && (
            <>
              <div
                className="toast ok"
                style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
              >
                <CloudRain size={17} />
                Live Weather Delivery Estimate: {cookResult.delivery_minutes} minutes
              </div>

              {cookResult.processed.length === 0 ? (
                <p style={{ color: "var(--muted)" }}>No waiting orders in queue.</p>
              ) : (
                cookResult.processed.map((o) => (
                  <motion.div
                    key={o.id}
                    className="order-row"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div>
                      <strong>#{o.id}</strong> &mdash; {o.quantity} x {o.dish} (Rs{" "}
                      {o.total})
                    </div>
                    <span className={`pill pill-${o.status}`}>{o.status}</span>
                  </motion.div>
                ))
              )}
            </>
          )}
        </motion.section>

        {/* Owner Sales Report Panel */}
        <motion.section
          className="panel"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
        >
          <h2>
            <BarChart3 size={22} color="var(--terracotta)" />
            Owner Sales Report
          </h2>
          <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginBottom: "1rem" }}>
            Counts revenue and best-selling dish from <strong>delivered</strong>{" "}
            orders only, and writes <code>report.json</code>.
          </p>

          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={handleGenerateReport}
            className="btn btn-primary"
            style={{ width: "100%" }}
          >
            <BarChart3 size={17} />
            Generate &amp; Save Sales Report
          </motion.button>

          {report && (
            <motion.div
              className="stats-grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="stat-card">
                <div className="label">Total Orders</div>
                <div className="val">{report.orders}</div>
              </div>
              <div className="stat-card">
                <div className="label">Delivered Revenue</div>
                <div className="val">Rs {report.revenue}</div>
              </div>
              <div className="stat-card">
                <div className="label">Best Seller</div>
                <div className="val" style={{ textTransform: "capitalize" }}>
                  {report.best_seller || "N/A"}
                </div>
              </div>
              <div className="stat-card">
                <div className="label">By Status</div>
                <div className="val" style={{ fontSize: "0.88rem" }}>
                  {JSON.stringify(report.by_status)}
                </div>
              </div>
            </motion.div>
          )}
        </motion.section>
      </div>
    </main>
  );
}
