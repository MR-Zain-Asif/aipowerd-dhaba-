import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  CloudRain,
  CreditCard,
  MessageSquare,
  Mic,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
  Trash2,
  XCircle,
} from "lucide-react";
import { API_BASE } from "../api";
import { ALL_DISHES, DISH_CATEGORIES } from "../data/dishes";
import PaymentModal from "./PaymentModal";

const STATUS_STEPS = [
  { key: "placed", label: "Placed" },
  { key: "paid", label: "Paid" },
  { key: "cooked", label: "On Stove" },
  { key: "delivered", label: "Delivered" },
];

function statusIndex(status) {
  const idx = STATUS_STEPS.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
}

function statusHeadline(status) {
  if (status === "placed") return "Order Placed — Kitchen ka intezar";
  if (status === "paid") return "Payment Done — Stove par ja raha hai";
  if (status === "cooked") return "Cooked — Rider nikal chuka hai";
  if (status === "delivered") return "Delivered!";
  if (status === "failed") return "Payment Failed";
  return status;
}

export default function DhabaPortal({ user, aiQueuedItems = [], onConsumedAiItems, onSessionExpired }) {
  const [menu, setMenu] = useState(ALL_DISHES);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [weather, setWeather] = useState(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiFeedback, setAiFeedback] = useState("");
  const [listening, setListening] = useState(false);
  const [cart, setCart] = useState({});
  const [notes, setNotes] = useState({});
  const [orders, setOrders] = useState([]);
  const [placing, setPlacing] = useState(false);
  const [pendingPaymentOrders, setPendingPaymentOrders] = useState([]);
  const [orderBanner, setOrderBanner] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  async function api(path, options = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "X-User-Id": String(user.id),
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      onSessionExpired?.();
      throw new Error(data.detail || "Please log in first");
    }
    if (!res.ok) {
      throw new Error(data.detail || `Request failed (${res.status})`);
    }
    return data;
  }

  async function fetchOrdersOnly() {
    try {
      const myOrders = await api("/orders/me");
      setOrders(myOrders);
    } catch {
      // Silent background poll
    }
  }

  async function loadAll() {
    try {
      const [menuData, myOrders, weatherData] = await Promise.all([
        api("/menu"),
        api("/orders/me"),
        api("/weather").catch(() => null),
      ]);
      if (weatherData) setWeather(weatherData);
      if (Array.isArray(menuData) && menuData.length > 0) {
        const backendMap = Object.fromEntries(menuData.map((m) => [m.name, m]));
        const merged = ALL_DISHES.map((d) =>
          backendMap[d.id]
            ? { ...d, pricePkr: backendMap[d.id].price }
            : d
        );
        setMenu(merged);
      }
      setOrders(myOrders);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoadingMenu(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [user.id]);

  // Merge items sent from the floating Chacha AI Support widget
  useEffect(() => {
    if (!aiQueuedItems || aiQueuedItems.length === 0) return;
    setCart((prev) => {
      const next = { ...prev };
      for (const item of aiQueuedItems) {
        next[item.dish] = Math.min(20, (next[item.dish] || 0) + item.quantity);
      }
      return next;
    });
    setNotes((prev) => {
      const next = { ...prev };
      for (const item of aiQueuedItems) {
        if (item.note) next[item.dish] = item.note;
      }
      return next;
    });
    onConsumedAiItems?.();
  }, [aiQueuedItems]);

  // Live automatic polling without page refresh (1s while active, 3.5s idle)
  useEffect(() => {
    const hasActive = orders.some((o) =>
      ["placed", "paid", "cooked"].includes(o.status)
    );
    const interval = setInterval(fetchOrdersOnly, hasActive ? 1000 : 3500);
    return () => clearInterval(interval);
  }, [orders, user.id]);

  function updateQty(dishId, delta) {
    setCart((prev) => {
      const nextQty = Math.min(20, Math.max(0, (prev[dishId] || 0) + delta));
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[dishId];
        return copy;
      }
      return { ...prev, [dishId]: nextQty };
    });
  }

  async function handleCancelOrder(orderId) {
    setErrorMsg("");
    try {
      await api(`/orders/${orderId}/cancel`, { method: "POST" });
      await fetchOrdersOnly();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleAiOrder(e) {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiFeedback("");
    try {
      const res = await api("/ai/parse-order", {
        method: "POST",
        body: JSON.stringify({ prompt: aiPrompt.trim() }),
      });
      if (res.items && res.items.length > 0) {
        setCart((prev) => {
          const next = { ...prev };
          for (const item of res.items) {
            next[item.dish] = Math.min(20, (next[item.dish] || 0) + item.quantity);
          }
          return next;
        });
        setNotes((prev) => {
          const next = { ...prev };
          for (const item of res.items) {
            if (item.note) next[item.dish] = item.note;
          }
          return next;
        });
        setAiPrompt("");
      }
      setAiFeedback(res.message);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setAiLoading(false);
    }
  }

  function handleVoiceInput() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setAiFeedback("Voice input is browser mein support nahi hai — type karein.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-PK";
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setAiPrompt((prev) => (prev ? `${prev}, ${transcript}` : transcript));
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  }

  const selectedItems = Object.entries(cart)
    .map(([id, qty]) => {
      const dish = menu.find((d) => d.id === id);
      return dish ? { dish, qty, note: notes[id] || "" } : null;
    })
    .filter(Boolean);

  const grandTotal = selectedItems.reduce(
    (sum, item) => sum + item.dish.pricePkr * item.qty,
    0
  );

  async function handlePlaceAllOrders() {
    if (selectedItems.length === 0) return;
    setPlacing(true);
    setErrorMsg("");
    setOrderBanner(null);

    try {
      const results = [];
      for (const item of selectedItems) {
        const placed = await api("/orders", {
          method: "POST",
          body: JSON.stringify({
            dish: item.dish.id,
            quantity: item.qty,
            note: item.note.trim(),
          }),
        });
        results.push(placed);
      }
      setCart({});
      setNotes({});
      const updated = await api("/orders/me");
      setOrders(updated);
      // Open professional payment modal immediately after placing order(s)
      setPendingPaymentOrders(results);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setPlacing(false);
    }
  }

  return (
    <section id="dhaba-portal" className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      {/* Top Bar */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <span className="text-xs font-bold tracking-[0.2em] text-[#B8321F] uppercase">
            Khush Aamdeed, {user.username}
          </span>
          <h1 className="font-display mt-1 text-3xl text-[var(--ink-primary)] sm:text-5xl">
            Aaj Ka Menu &amp; Order
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Dishes select karein, har dish par apni demand likhein, aur live status dekhein.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {weather && (
            <span className="flex items-center gap-1.5 border border-[#E3A21A] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-bold text-[var(--accent-gold)]">
              {weather.condition === "Rainy" ? (
                <CloudRain size={14} />
              ) : (
                <Sun size={14} />
              )}
              {weather.condition} &bull; {weather.delivery_minutes} min Delivery
            </span>
          )}
          <div className="flex items-center gap-2 border border-[#0F6B63] bg-[#0F6B63]/15 px-3 py-1.5 text-xs font-bold text-[#0F6B63]">
            <motion.span
              animate={{ opacity: [0.35, 1, 0.35] }}
              transition={{ duration: 1.4, repeat: Infinity }}
              className="h-2 w-2 rounded-full bg-[#0F6B63]"
            />
            Live Status Active
          </div>
        </div>
      </div>

      {/* Category Filter Tabs + Dish Search */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
        {DISH_CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`relative cursor-pointer px-4 py-2 text-sm font-bold transition-colors ${
                isActive ? "text-[#17120E]" : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:border-[#E3A21A]"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="category-pill"
                  transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  className="absolute inset-0 z-0 bg-[#E3A21A]"
                />
              )}
              <span className="relative z-10">{cat}</span>
            </button>
          );
        })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#E3A21A]"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search dishes..."
            className="w-full border border-[var(--border-subtle)] bg-[var(--surface-card)] py-2 pr-3 pl-9 text-sm text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:border-[#E3A21A] focus:outline-none"
          />
        </div>
      </div>

      {/* Animated Order Placed Confirmation */}
      <AnimatePresence>
        {orderBanner && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -8 }}
            transition={{ type: "spring", stiffness: 280, damping: 20 }}
            className="mb-6 flex items-center justify-between border-2 border-[#E3A21A] bg-[#0F6B63] px-5 py-4 text-[#F4E9D5] shadow-[6px_6px_0px_#E3A21A]"
          >
            <div className="flex items-center gap-3">
              <motion.div
                initial={{ rotate: -25, scale: 0.6 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 320, damping: 14 }}
              >
                <CheckCircle2 size={28} className="text-[#E3A21A]" />
              </motion.div>
              <div>
                <div className="font-display text-xl text-[#E3A21A]">
                  Order Placed!
                </div>
                <div className="text-sm">
                  {orderBanner.count} dish order{orderBanner.count > 1 ? "s" : ""}{" "}
                  kitchen ko bhej diye gaye hain &bull; Total PKR{" "}
                  {orderBanner.total.toLocaleString()}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 border-l-4 border-[#B8321F] bg-[#B8321F]/20 px-4 py-3 text-sm font-semibold text-[#F4E9D5]"
        >
          {errorMsg}
        </div>
      )}

      {/* Multi-Order Selected Tray */}
      <AnimatePresence>
        {selectedItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="mb-8 border-2 border-[#E3A21A] bg-[var(--surface-card)] p-5 shadow-[6px_6px_0px_#B8321F]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 font-display text-2xl text-[#B8321F]">
                  <ShoppingBag size={22} />
                  Selected Orders ({selectedItems.length})
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedItems.map(({ dish, qty, note }) => (
                    <motion.span
                      key={dish.id}
                      layout
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="inline-flex items-center gap-2 border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-1 text-xs font-semibold text-[var(--ink-primary)]"
                    >
                      <span>
                        {qty} x {dish.name} (PKR {(dish.pricePkr * qty).toLocaleString()})
                        {note ? ` — "${note}"` : ""}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${dish.name}`}
                        onClick={() => updateQty(dish.id, -qty)}
                        className="cursor-pointer text-[#B8321F] hover:text-[var(--accent-gold)]"
                      >
                        <Trash2 size={13} />
                      </button>
                    </motion.span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="text-right">
                  <div className="text-xs text-[var(--ink-muted)] uppercase">
                    Grand Total
                  </div>
                  <div className="font-display text-2xl text-[#B8321F]">
                    PKR {grandTotal.toLocaleString()}
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  disabled={placing}
                  onClick={handlePlaceAllOrders}
                  className="min-h-[48px] cursor-pointer border-2 border-[#E3A21A] bg-[#B8321F] px-6 py-3 text-base font-bold text-[#F4E9D5] shadow-[4px_4px_0px_#E3A21A] hover:bg-[#9c2716] disabled:opacity-60"
                >
                  {placing ? "Order Bheja Ja Raha Hai..." : "Sab Orders Place Karein"}
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 16 Dishes Grid with Skeleton Loader & Per-Dish Demand/Note */}
      {loadingMenu ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-80 animate-pulse border-2 border-[#F4E9D5]/10 bg-[#1E1712] p-4"
            >
              <div className="h-44 w-full bg-[#2A2019]" />
              <div className="mt-4 h-5 w-2/3 bg-[#2A2019]" />
              <div className="mt-2 h-4 w-full bg-[#2A2019]" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {menu
            .filter((d) => {
              const catOk =
                activeCategory === "All" || d.category === activeCategory;
              const q = searchQuery.trim().toLowerCase();
              const searchOk =
                !q ||
                d.name.toLowerCase().includes(q) ||
                d.description.toLowerCase().includes(q);
              return catOk && searchOk;
            })
            .map((dish, idx) => {
          const qty = cart[dish.id] || 0;
          const isSelected = qty > 0;

          return (
            <motion.article
              key={dish.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.35) }}
              whileHover={{ y: -4 }}
              className={`flex flex-col overflow-hidden border-2 bg-[var(--surface-card)] transition-colors ${
                isSelected
                  ? "border-[#E3A21A] shadow-[6px_6px_0px_#E3A21A]"
                  : "border-[var(--border-subtle)] hover:border-[#E3A21A]"
              }`}
            >
              <div className="relative h-48 w-full overflow-hidden bg-[var(--surface-elevated)]">
                <img
                  src={dish.image}
                  alt={dish.alt || dish.name}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
                {isSelected && (
                  <motion.span
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="absolute top-3 right-3 border border-[#17120E] bg-[#E3A21A] px-2.5 py-0.5 text-xs font-bold text-[#17120E]"
                  >
                    {qty} Selected
                  </motion.span>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-xl text-[var(--ink-primary)]">
                      {dish.name}
                    </h2>
                    <span className="shrink-0 text-sm font-bold text-[#B8321F]">
                      PKR {dish.pricePkr.toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
                    {dish.description}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-[var(--border-subtle)] pt-3">
                  {qty === 0 ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => updateQty(dish.id, 1)}
                      className="min-h-[42px] w-full cursor-pointer border border-[#B8321F] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-bold text-[#B8321F] transition-colors hover:bg-[#B8321F] hover:text-[#F4E9D5]"
                    >
                      + Select Dish
                    </motion.button>
                  ) : (
                    <>
                      <div className="flex w-full items-center justify-between">
                        <div className="flex items-center gap-2">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.88 }}
                            onClick={() => updateQty(dish.id, -1)}
                            aria-label={`Decrease ${dish.name}`}
                            className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-primary)]"
                          >
                            <Minus size={15} />
                          </motion.button>
                          <span className="min-w-[26px] text-center font-bold text-[#B8321F]">
                            {qty}
                          </span>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.88 }}
                            onClick={() => updateQty(dish.id, 1)}
                            aria-label={`Increase ${dish.name}`}
                            className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-primary)]"
                          >
                            <Plus size={15} />
                          </motion.button>
                        </div>
                        <span className="text-sm font-bold text-[var(--ink-primary)]">
                          PKR {(dish.pricePkr * qty).toLocaleString()}
                        </span>
                      </div>

                      {/* Per-dish custom note / demand */}
                      <div className="relative">
                        <MessageSquare
                          size={14}
                          className="pointer-events-none absolute top-2.5 left-2.5 text-[#B8321F]"
                        />
                        <input
                          type="text"
                          maxLength={150}
                          value={notes[dish.id] || ""}
                          onChange={(e) =>
                            setNotes((prev) => ({
                              ...prev,
                              [dish.id]: e.target.value,
                            }))
                          }
                          placeholder="Demand likhein (e.g. Sugar light rakhna)"
                          className="w-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] py-1.5 pr-3 pl-8 text-xs text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:border-[#B8321F] focus:outline-none"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </motion.article>
          );
        })}
        </div>
      )}

      {/* Sticky Bottom Mobile Order Bar */}
      <AnimatePresence>
        {selectedItems.length > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed right-0 bottom-0 left-0 z-40 flex items-center justify-between border-t-2 border-[#E3A21A] bg-[#17120E] px-4 py-3 shadow-2xl md:hidden"
          >
            <div>
              <div className="text-xs text-[#F4E9D5]/75">
                {selectedItems.length} item{selectedItems.length > 1 ? "s" : ""} selected
              </div>
              <div className="font-display text-lg text-[#E3A21A]">
                PKR {grandTotal.toLocaleString()}
              </div>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              disabled={placing}
              onClick={handlePlaceAllOrders}
              className="min-h-[44px] cursor-pointer border-2 border-[#E3A21A] bg-[#B8321F] px-5 py-2 text-sm font-bold text-[#F4E9D5]"
            >
              {placing ? "Ordering..." : "Place Order"}
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mere Orders Section with Live Progress */}
      <section className="mt-12 border-2 border-[#0F6B63] bg-[var(--surface-card)] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-[#B8321F] sm:text-3xl">
              Mere Orders
            </h2>
            <span className="text-xs font-bold tracking-wider text-[var(--ink-muted)] uppercase">
              {orders.length} Total &bull; Auto-Updates
            </span>
          </div>

          {(() => {
            const unpaid = orders.filter((o) => o.status === "placed");
            if (unpaid.length === 0) return null;
            const unpaidTotal = unpaid.reduce((s, o) => s + o.total, 0);
            return (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setPendingPaymentOrders(unpaid)}
                className="flex min-h-[44px] cursor-pointer items-center gap-2 border-2 border-[#E3A21A] bg-[#B8321F] px-5 py-2 text-sm font-bold text-[#F4E9D5] shadow-[4px_4px_0px_#E3A21A] hover:bg-[#9c2716]"
              >
                <CreditCard size={16} />
                Pay All Unpaid ({unpaid.length}) &mdash; PKR{" "}
                {unpaidTotal.toLocaleString()}
              </motion.button>
            );
          })()}
        </div>

        {orders.length === 0 ? (
          <p className="text-sm text-[#F4E9D5]/70">
            Abhi aap ne koi order place nahi kiya. Upar se dishes select karein!
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence>
              {orders.map((o) => {
                const currentIdx = statusIndex(o.status);
                const isFailed = o.status === "failed";

                return (
                  <motion.div
                    key={o.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-[var(--ink-primary)]">
                          #{o.id} &bull; {o.quantity} x{" "}
                          <span className="capitalize">{o.dish}</span>
                        </div>
                        <div className="text-xs font-semibold text-[#B8321F]">
                          PKR {o.total.toLocaleString()}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 text-xs font-bold uppercase ${
                          o.status === "delivered"
                            ? "bg-[#0F6B63] text-[#F4E9D5]"
                            : isFailed
                            ? "bg-[#B8321F] text-[#F4E9D5]"
                            : "bg-[#E3A21A] text-[#17120E]"
                        }`}
                      >
                        {o.status}
                      </span>
                    </div>

                    {/* Customer Note if present */}
                    {o.note && (
                      <div className="mt-2.5 border-l-2 border-[#E3A21A] bg-[#E3A21A]/10 px-2.5 py-1 text-xs text-[#F4E9D5]">
                        <span className="font-bold text-[#E3A21A]">Note:</span>{" "}
                        {o.note}
                      </div>
                    )}

                    {/* Pay Now + Cancel buttons if order is still placed (unpaid) */}
                    {o.status === "placed" && (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => setPendingPaymentOrders([o])}
                          className="flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 border border-[#E3A21A] bg-[#B8321F] px-2 py-1.5 text-xs font-bold text-[#F4E9D5] hover:bg-[#9c2716]"
                        >
                          <CreditCard size={14} />
                          Pay Now
                        </motion.button>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => handleCancelOrder(o.id)}
                          className="flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 border border-[#F4E9D5]/30 bg-transparent px-2 py-1.5 text-xs font-bold text-[#F4E9D5] hover:border-[#B8321F] hover:text-[#E3A21A]"
                        >
                          <XCircle size={14} />
                          Cancel
                        </motion.button>
                      </div>
                    )}

                    {/* Live 4-step progress bar */}
                    {!isFailed && o.status !== "cancelled" && (
                      <div className="mt-3">
                        <div className="grid grid-cols-4 gap-1">
                          {STATUS_STEPS.map((step, i) => (
                            <div key={step.key} className="text-center">
                              <div
                                className={`h-1.5 transition-colors duration-300 ${
                                  i <= currentIdx
                                    ? o.status === "delivered"
                                      ? "bg-[#0F6B63]"
                                      : "bg-[#E3A21A]"
                                    : "bg-[#F4E9D5]/15"
                                }`}
                              />
                              <span
                                className={`mt-1 block text-[10px] ${
                                  i <= currentIdx
                                    ? "font-bold text-[#F4E9D5]"
                                    : "text-[#F4E9D5]/40"
                                }`}
                              >
                                {step.label}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-1.5 text-[11px] font-medium text-[#E3A21A]">
                          {statusHeadline(o.status)}
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </section>

      <PaymentModal
        isOpen={pendingPaymentOrders.length > 0}
        ordersToPay={pendingPaymentOrders}
        user={user}
        onClose={() => setPendingPaymentOrders([])}
        onPaymentComplete={async (paidList) => {
          setPendingPaymentOrders([]);
          await fetchOrdersOnly();
          const paidCount = paidList.filter((o) => o.status === "paid").length;
          const paidTotal = paidList
            .filter((o) => o.status === "paid")
            .reduce((s, o) => s + o.total, 0);
          if (paidCount > 0) {
            setOrderBanner({ count: paidCount, total: paidTotal });
            setTimeout(() => setOrderBanner(null), 4500);
          } else {
            setErrorMsg("Payment fail ho gayi. Dobara koshish karein.");
          }
        }}
      />
    </section>
  );
}
