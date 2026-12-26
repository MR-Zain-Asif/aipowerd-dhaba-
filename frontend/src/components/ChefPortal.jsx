import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, Bell, BellOff, ChefHat, CloudRain, Flame, MessageSquareWarning } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000";

function playBellChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // ignore audio block
  }
}

export default function ChefPortal({ user, onRequireLogin }) {
  const [cooking, setCooking] = useState(false);
  const [cookResult, setCookResult] = useState(null);
  const [allOrders, setAllOrders] = useState([]);
  const [report, setReport] = useState(null);
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [newOrderIds, setNewOrderIds] = useState([]);
  const prevPaidIdsRef = useRef(null);

  async function api(path, options = {}) {
    if (!user) {
      onRequireLogin?.();
      throw new Error("Pehle login karein.");
    }
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "X-User-Id": String(user.id),
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `Request failed (${res.status})`);
    }
    return data;
  }

  async function fetchKitchenOrders() {
    if (!user) return;
    try {
      const list = await api("/kitchen/orders");
      const paidIds = list.filter((o) => o.status === "paid").map((o) => o.id);
      if (prevPaidIdsRef.current !== null) {
        const arrived = paidIds.filter((id) => !prevPaidIdsRef.current.has(id));
        if (arrived.length > 0) {
          setNewOrderIds((prev) => [...new Set([...prev, ...arrived])]);
          if (soundEnabled) playBellChime();
          setTimeout(() => {
            setNewOrderIds((prev) => prev.filter((id) => !arrived.includes(id)));
          }, 8000);
        }
      }
      prevPaidIdsRef.current = new Set(paidIds);
      setAllOrders(list);
    } catch {
      // ignore poll error
    }
  }

  useEffect(() => {
    fetchKitchenOrders();
    const interval = setInterval(fetchKitchenOrders, 1500);
    return () => clearInterval(interval);
  }, [user?.id]);

  async function handleCookAll() {
    setCooking(true);
    setStatusMsg({
      type: "ok",
      text: "Dono choolhay garam hain — sab waiting orders pakaye ja rahe hain...",
    });
    try {
      const data = await api("/kitchen/cook", { method: "POST" });
      setCookResult(data);
      await fetchKitchenOrders();
      setStatusMsg({
        type: "ok",
        text: `${data.processed.length} orders process ho gaye. Delivery: ${data.delivery_minutes} min.`,
      });
    } catch (err) {
      setStatusMsg({ type: "err", text: err.message });
    } finally {
      setCooking(false);
    }
  }

  async function handleGenerateReport() {
    try {
      const rep = await api("/report");
      setReport(rep);
      setStatusMsg({
        type: "ok",
        text: "Owner sales report tayyar hai aur report.json save ho gayi.",
      });
    } catch (err) {
      setStatusMsg({ type: "err", text: err.message });
    }
  }

  const waitingCount = allOrders.filter((o) => o.status === "paid").length;

  return (
    <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <span className="text-xs font-bold tracking-[0.2em] text-[#B8321F] uppercase">
            Ustad Chef &amp; Malik Counter
          </span>
          <h1 className="font-display mt-1 text-3xl text-[var(--ink-primary)] sm:text-5xl">
            Kitchen &amp; Sales Report
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Do tandoor choolhay ek sath chalte hain. Har order ke neeche customer ki demand highlight hoti hai.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSoundEnabled((s) => !s)}
          className="flex min-h-[42px] cursor-pointer items-center gap-2 border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] hover:border-[#E3A21A]"
        >
          {soundEnabled ? <Bell size={15} /> : <BellOff size={15} />}
          {soundEnabled ? "Bell Alert On" : "Bell Muted"}
        </button>
      </div>

      {statusMsg.text && (
        <div
          role="status"
          className={`mb-6 border-l-4 px-4 py-3 text-sm font-semibold ${
            statusMsg.type === "err"
              ? "border-[#B8321F] bg-[#B8321F]/20 text-[#F4E9D5]"
              : "border-[#0F6B63] bg-[#0F6B63]/25 text-[#F4E9D5]"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Left: Twin-Stove Kitchen + Live Queue with Customer Demands */}
        <div className="border-2 border-[#0F6B63] bg-[#1E1712] p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display flex items-center gap-2 text-2xl text-[#E3A21A]">
              <ChefHat size={24} />
              Twin-Stove Kitchen ({waitingCount} Paid &amp; Waiting)
            </h2>
          </div>

          {/* Live Stove Progress Bars */}
          <div className="mb-5 grid grid-cols-2 gap-3">
            {[1, 2].map((stoveIdx) => {
              const paidList = allOrders.filter((o) => o.status === "paid");
              const activeOrder = cooking ? paidList[stoveIdx - 1] : null;
              return (
                <div
                  key={stoveIdx}
                  className={`border p-3 ${
                    cooking
                      ? "border-[#E3A21A] bg-[#B8321F]/20"
                      : "border-[#F4E9D5]/20 bg-[#17120E]"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold uppercase">
                    <span className="text-[#E3A21A]">Stove {stoveIdx}</span>
                    <span className="text-[#F4E9D5]/80">
                      {cooking ? (activeOrder ? `#${activeOrder.id} ${activeOrder.dish}` : "Cooking") : "Idle"}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden bg-[#F4E9D5]/15">
                    {cooking && (
                      <motion.div
                        initial={{ x: "-100%" }}
                        animate={{ x: "0%" }}
                        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                        className="h-full w-full bg-[#E3A21A]"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            disabled={cooking}
            onClick={handleCookAll}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 border-2 border-[#E3A21A] bg-[#0F6B63] px-6 py-3 text-base font-bold text-[#F4E9D5] shadow-[4px_4px_0px_#17120E] hover:bg-[#0c564f] disabled:opacity-60"
          >
            <Flame size={18} />
            {cooking ? "Choolhay Chal Rahe Hain..." : "Sab Waiting Orders Pakayein"}
          </motion.button>

          {cookResult && (
            <div className="mt-4 flex items-center gap-2 border border-[#E3A21A]/50 bg-[#17120E] px-4 py-2.5 text-sm font-semibold text-[#E3A21A]">
              <CloudRain size={17} />
              Live Weather Delivery Time: {cookResult.delivery_minutes} minutes
            </div>
          )}

          {/* Live Kitchen Orders Queue with Highlighted Customer Demands */}
          <div className="mt-5">
            <div className="mb-2 text-xs font-bold tracking-wider text-[#F4E9D5]/70 uppercase">
              Live Orders &amp; Customer Demands
            </div>
            {allOrders.length === 0 ? (
              <p className="text-sm text-[#F4E9D5]/65">Abhi koi order nahi hai.</p>
            ) : (
              <div className="max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
                {allOrders.map((o) => (
                  <motion.div
                    key={o.id}
                    layout
                    className="border border-[#F4E9D5]/15 bg-[#17120E] px-3.5 py-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#F4E9D5]">
                          #{o.id} &bull; {o.quantity} x{" "}
                          <span className="capitalize">{o.dish}</span>
                        </span>
                        {newOrderIds.includes(o.id) && (
                          <span className="bg-[#E3A21A] px-1.5 py-0.5 text-[10px] font-bold text-[#17120E] uppercase">
                            New
                          </span>
                        )}
                        <span className="text-xs text-[#E3A21A]">
                          PKR {o.total.toLocaleString()}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-1 text-xs font-bold uppercase ${
                          o.status === "delivered"
                            ? "bg-[#0F6B63] text-[#F4E9D5]"
                            : o.status === "failed"
                            ? "bg-[#B8321F] text-[#F4E9D5]"
                            : "bg-[#E3A21A] text-[#17120E]"
                        }`}
                      >
                        {o.status}
                      </span>
                    </div>

                    {/* Highlighted Customer Demand under the order */}
                    {o.note && (
                      <div className="mt-2 flex items-start gap-2 border-l-4 border-[#E3A21A] bg-[#E3A21A]/15 px-3 py-1.5 text-xs font-semibold text-[#F4E9D5]">
                        <MessageSquareWarning
                          size={15}
                          className="mt-0.5 shrink-0 text-[#E3A21A]"
                        />
                        <span>
                          <strong className="text-[#E3A21A]">Customer Demand:</strong>{" "}
                          {o.note}
                        </span>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Owner Sales Report */}
        <div className="border-2 border-[#B8321F] bg-[#1E1712] p-6">
          <h2 className="font-display mb-3 flex items-center gap-2 text-2xl text-[#E3A21A]">
            <BarChart3 size={24} />
            Owner Sales Report
          </h2>
          <p className="mb-5 text-sm text-[#F4E9D5]/80">
            Sirf <strong>delivered</strong> orders ki kamai aur best-selling
            dish calculate hoti hai aur <code>report.json</code> save hoti hai.
          </p>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleGenerateReport}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 border-2 border-[#17120E] bg-[#E3A21A] px-6 py-3 text-base font-bold text-[#17120E] shadow-[4px_4px_0px_#B8321F] hover:bg-[#eeb433]"
          >
            <BarChart3 size={18} />
            Sales Report Banayein
          </motion.button>

          <AnimatePresence>
            {report && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 grid grid-cols-2 gap-3.5"
              >
                <div className="border border-[#F4E9D5]/15 bg-[#17120E] p-4">
                  <div className="text-xs text-[#F4E9D5]/65 uppercase">
                    Total Orders
                  </div>
                  <div className="font-display mt-1 text-2xl text-[#E3A21A]">
                    {report.orders}
                  </div>
                </div>
                <div className="border border-[#F4E9D5]/15 bg-[#17120E] p-4">
                  <div className="text-xs text-[#F4E9D5]/65 uppercase">
                    Delivered Revenue
                  </div>
                  <div className="font-display mt-1 text-2xl text-[#E3A21A]">
                    PKR {report.revenue.toLocaleString()}
                  </div>
                </div>
                <div className="border border-[#F4E9D5]/15 bg-[#17120E] p-4">
                  <div className="text-xs text-[#F4E9D5]/65 uppercase">
                    Best Seller
                  </div>
                  <div className="font-display mt-1 text-2xl capitalize text-[#E3A21A]">
                    {report.best_seller || "N/A"}
                  </div>
                </div>
                <div className="border border-[#F4E9D5]/15 bg-[#17120E] p-4">
                  <div className="text-xs text-[#F4E9D5]/65 uppercase">
                    By Status
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#F4E9D5]">
                    {Object.entries(report.by_status).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <span className="capitalize">{k}:</span>
                        <span className="text-[#E3A21A]">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
