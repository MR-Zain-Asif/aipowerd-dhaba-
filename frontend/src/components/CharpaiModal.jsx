import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  CreditCard,
  Download,
  MapPin,
  Printer,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8000";
const CHARPAI_FEE = 500;

const CHARPAIS = [
  { id: 1, zone: "Tandoor Side", seats: 4, note: "Garam aanch ke qareeb" },
  { id: 2, zone: "Tandoor Side", seats: 4, note: "Wok & tandoor view" },
  { id: 3, zone: "Tandoor Side", seats: 6, note: "Family charpai" },
  { id: 4, zone: "Tandoor Side", seats: 4, note: "Corner lantern" },
  { id: 5, zone: "Open Highway", seats: 4, note: "Khuli hawa, GT Road" },
  { id: 6, zone: "Open Highway", seats: 6, note: "Trucker corner" },
  { id: 7, zone: "Open Highway", seats: 4, note: "Chai counter ke paas" },
  { id: 8, zone: "Open Highway", seats: 4, note: "Quiet night spot" },
];

const LOCATIONS = [
  "GT Road, Mile 42, Gujranwala — Tandoor Courtyard",
  "GT Road, Mile 42, Gujranwala — Open Highway Lawn",
];

export default function CharpaiModal({ isOpen, user, onClose }) {
  const [step, setStep] = useState("select"); // select -> pay -> slip
  const [selected, setSelected] = useState(1);
  const [location, setLocation] = useState(LOCATIONS[0]);
  const [method, setMethod] = useState("wallet");
  const [walletNumber, setWalletNumber] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setStep("select");
      setError("");
      setSubmitting(false);
      setBooking(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function onKey(e) {
      if (e.key === "Escape" && !submitting) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, submitting, onClose]);

  const activeSpot = CHARPAIS.find((c) => c.id === selected) || CHARPAIS[0];

  async function handlePayAndBook(e) {
    e.preventDefault();
    setError("");
    if (!user) {
      setError("Pehle login karein.");
      return;
    }

    let methodLabel = "";
    if (method === "wallet") {
      if (!/^03\d{9}$/.test(walletNumber.trim())) {
        setError("Exact 11 hindson ka Easypaisa / JazzCash number likhein (03001234567).");
        return;
      }
      methodLabel = `Easypaisa / JazzCash (${walletNumber.trim()})`;
    } else {
      const digits = cardNumber.replace(/\s+/g, "");
      if (!/^\d{16}$/.test(digits)) {
        setError("16 hindson ka valid card number likhein.");
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setError("Expiry MM/YY format mein likhein.");
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        setError("Valid CVV likhein.");
        return;
      }
      methodLabel = `Card (•••• ${digits.slice(-4)})`;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/charpai/book`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-User-Id": String(user.id),
        },
        body: JSON.stringify({
          charpai_number: activeSpot.id,
          zone: activeSpot.zone,
          location,
          payment_method: methodLabel,
          amount: CHARPAI_FEE,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.detail || "Charpai booking save nahi ho saki.");
        return;
      }
      setBooking(data);
      setStep("slip");
    } catch {
      setError("Server se rabta nahi ho saka.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleDownloadSlip() {
    if (!booking) return;
    const text = [
      "========================================",
      "   SHERU HIGHWAY DHABA — CHARPAI SLIP   ",
      "========================================",
      `Booking ID   : #${booking.id}`,
      `Guest        : ${booking.username}`,
      `Charpai      : #${booking.charpai_number} (${booking.zone})`,
      `Location     : ${booking.location}`,
      `Payment      : ${booking.payment_method}`,
      `Amount Paid  : PKR ${booking.amount}`,
      `Status       : ${booking.status.toUpperCase()}`,
      `Booked At    : ${booking.created_at}`,
      "========================================",
      "Open Nightly: 6:00 PM - 4:00 AM",
    ].join("\n");

    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `charpai-slip-${booking.id}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="charpai-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !submitting && onClose()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17120E]/85 p-4"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-xl border-2 border-[#E3A21A] bg-[#17120E] p-6 text-[#F4E9D5] shadow-[8px_8px_0px_#0F6B63]"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-[#E3A21A]/30 pb-3">
              <div>
                <span className="text-[11px] font-bold tracking-[0.2em] text-[#E3A21A] uppercase">
                  Charpai Booking &bull; Sheru Highway Dhaba
                </span>
                <h2 id="charpai-title" className="font-display text-2xl sm:text-3xl">
                  {step === "select"
                    ? "Charpai aur Location Chunein"
                    : step === "pay"
                    ? "Online Payment Karein"
                    : "Charpai Booking Slip"}
                </h2>
              </div>
              <button
                type="button"
                disabled={submitting}
                aria-label="Close charpai window"
                onClick={onClose}
                className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#F4E9D5]/30 hover:border-[#E3A21A] hover:text-[#E3A21A]"
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 border-l-4 border-[#B8321F] bg-[#B8321F]/20 px-3 py-2 text-xs font-bold text-[#F4E9D5]"
              >
                {error}
              </div>
            )}

            {/* STEP 1: Select Charpai + Location */}
            {step === "select" && (
              <div className="mt-4 space-y-4">
                <div className="grid gap-2.5 sm:grid-cols-4">
                  {CHARPAIS.map((spot) => {
                    const isSelected = spot.id === selected;
                    return (
                      <motion.button
                        key={spot.id}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setSelected(spot.id)}
                        className={`cursor-pointer border-2 p-2.5 text-left transition-colors ${
                          isSelected
                            ? "border-[#E3A21A] bg-[#B8321F]/30 shadow-[3px_3px_0px_#E3A21A]"
                            : "border-[#F4E9D5]/20 bg-[#211913] hover:border-[#E3A21A]/60"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-base text-[#E3A21A]">
                            #{spot.id}
                          </span>
                          {isSelected && <Check size={14} className="text-[#E3A21A]" />}
                        </div>
                        <div className="mt-0.5 text-[11px] font-bold text-[#F4E9D5]">
                          {spot.zone}
                        </div>
                        <div className="text-[10px] text-[#F4E9D5]/65">
                          {spot.seats} Seats
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#E3A21A] uppercase">
                    <MapPin size={14} />
                    Dhaba Location / Section
                  </label>
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full border border-[#E3A21A]/50 bg-[#211913] px-3 py-2.5 text-sm text-[#F4E9D5] focus:border-[#E3A21A] focus:outline-none"
                  >
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F4E9D5]/15 pt-4">
                  <div className="text-sm">
                    Booking Fee:{" "}
                    <strong className="text-[#E3A21A]">PKR {CHARPAI_FEE}</strong>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setStep("pay")}
                    className="min-h-[44px] cursor-pointer border-2 border-[#17120E] bg-[#E3A21A] px-6 py-2 font-bold text-[#17120E] shadow-[3px_3px_0px_#B8321F] hover:bg-[#eeb433]"
                  >
                    Proceed to Online Payment
                  </motion.button>
                </div>
              </div>
            )}

            {/* STEP 2: Online Payment */}
            {step === "pay" && (
              <form onSubmit={handlePayAndBook} className="mt-4 space-y-4" noValidate>
                <div className="border border-[#E3A21A]/40 bg-[#211913] p-3 text-xs">
                  <div>
                    <strong className="text-[#E3A21A]">
                      Charpai #{activeSpot.id} ({activeSpot.zone})
                    </strong>{" "}
                    &bull; {location}
                  </div>
                  <div className="mt-1 font-bold text-[#F4E9D5]">
                    Reservation Fee: PKR {CHARPAI_FEE}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: "wallet", label: "Easypaisa / JazzCash", icon: Smartphone },
                    { id: "card", label: "Card Payment", icon: CreditCard },
                  ].map((m) => {
                    const Icon = m.icon;
                    const active = method === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setMethod(m.id);
                          setError("");
                        }}
                        className={`flex cursor-pointer items-center justify-center gap-2 border-2 py-2.5 text-xs font-bold ${
                          active
                            ? "border-[#E3A21A] bg-[#E3A21A] text-[#17120E]"
                            : "border-[#F4E9D5]/25 bg-[#211913] text-[#F4E9D5]"
                        }`}
                      >
                        <Icon size={15} />
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                {method === "wallet" ? (
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase">
                      Mobile Account Number (11 Digits)
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={11}
                      value={walletNumber}
                      onChange={(e) =>
                        setWalletNumber(e.target.value.replace(/\D/g, "").slice(0, 11))
                      }
                      placeholder="03001234567"
                      className="w-full border border-[#F4E9D5]/30 bg-[#211913] px-3 py-2 text-sm text-[#F4E9D5] focus:border-[#E3A21A] focus:outline-none"
                    />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <input
                      type="text"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="Card Number (16 digits)"
                      className="w-full border border-[#F4E9D5]/30 bg-[#211913] px-3 py-2 text-sm text-[#F4E9D5] focus:border-[#E3A21A] focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM/YY"
                        className="w-full border border-[#F4E9D5]/30 bg-[#211913] px-3 py-2 text-sm text-[#F4E9D5] focus:border-[#E3A21A] focus:outline-none"
                      />
                      <input
                        type="password"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="CVV"
                        className="w-full border border-[#F4E9D5]/30 bg-[#211913] px-3 py-2 text-sm text-[#F4E9D5] focus:border-[#E3A21A] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep("select")}
                    className="min-h-[44px] cursor-pointer border border-[#F4E9D5]/30 px-4 py-2 text-sm font-bold text-[#F4E9D5]"
                  >
                    Back
                  </button>
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    disabled={submitting}
                    className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 border-2 border-[#E3A21A] bg-[#0F6B63] px-5 py-2 text-sm font-bold text-[#F4E9D5] shadow-[3px_3px_0px_#E3A21A]"
                  >
                    <ShieldCheck size={17} />
                    {submitting ? "Saving Booking..." : `Pay PKR ${CHARPAI_FEE} & Book`}
                  </motion.button>
                </div>
              </form>
            )}

            {/* STEP 3: Saved Slip with Download & Print */}
            {step === "slip" && booking && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-4 space-y-4"
              >
                <div className="flex items-center gap-3 border-l-4 border-[#0F6B63] bg-[#0F6B63]/25 p-3">
                  <CheckCircle2 size={24} className="shrink-0 text-[#E3A21A]" />
                  <div className="text-sm font-semibold">
                    Charpai #{booking.charpai_number} book ho gayi aur database mein save ho gayi!
                  </div>
                </div>

                <div className="border-2 border-dashed border-[#17120E]/40 bg-[#F4E9D5] p-4 text-sm text-[#17120E]">
                  <div className="mb-2 flex justify-between border-b border-[#17120E]/20 pb-2 text-xs font-bold uppercase">
                    <span>Slip #{booking.id}</span>
                    <span>{booking.created_at}</span>
                  </div>
                  <div className="space-y-1">
                    <div>
                      <strong>Guest:</strong> {booking.username}
                    </div>
                    <div>
                      <strong>Charpai:</strong> #{booking.charpai_number} ({booking.zone})
                    </div>
                    <div>
                      <strong>Location:</strong> {booking.location}
                    </div>
                    <div>
                      <strong>Payment:</strong> {booking.payment_method}
                    </div>
                    <div className="font-bold text-[#B8321F]">
                      Amount Paid: PKR {booking.amount} (PAID)
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadSlip}
                    className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 border-2 border-[#E3A21A] bg-[#B8321F] font-bold text-[#F4E9D5] hover:bg-[#9c2716]"
                  >
                    <Download size={16} />
                    Download Slip
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 border-2 border-[#F4E9D5]/40 bg-transparent font-bold text-[#F4E9D5] hover:border-[#E3A21A]"
                  >
                    <Printer size={16} />
                    Print Slip
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
