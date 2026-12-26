import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, CreditCard, Printer, ShieldCheck, Smartphone, Wallet, X } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000";

export default function PaymentModal({
  isOpen,
  ordersToPay,
  user,
  onClose,
  onPaymentComplete,
}) {
  const [method, setMethod] = useState("wallet");
  const [walletNumber, setWalletNumber] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    setError("");
    setPaying(false);
    setReceipt(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function onKey(e) {
      if (e.key === "Escape" && !paying) {
        if (receipt) {
          onPaymentComplete(receipt.paidOrders);
        } else {
          onClose();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, paying, receipt, onClose, onPaymentComplete]);

  const totalAmount = ordersToPay.reduce((s, o) => s + o.total, 0);

  async function handlePay(e) {
    e.preventDefault();
    setError("");

    if (method === "wallet") {
      if (!/^03\d{9}$/.test(walletNumber.trim())) {
        setError("Exact 11 hindson ka Easypaisa / JazzCash number likhein (e.g. 03001234567).");
        return;
      }
    } else if (method === "card") {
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
    }

    setPaying(true);
    try {
      const res = await fetch(`${API_BASE}/orders/pay`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-User-Id": String(user.id),
        },
        body: JSON.stringify({
          order_ids: ordersToPay.map((o) => o.id),
        }),
      });
      const data = await res.json().catch(() => []);
      if (!res.ok) {
        setError(data.detail || "Payment verify nahi ho saki.");
        return;
      }
      const paidList = data.filter((o) => o.status === "paid");
      if (paidList.length === 0) {
        setError("Payment verify nahi ho saki. Dobara koshish karein.");
        return;
      }
      setReceipt({
        paidOrders: data,
        methodLabel:
          method === "wallet"
            ? `Easypaisa / JazzCash (${walletNumber})`
            : method === "card"
            ? `Card (•••• ${cardNumber.slice(-4)})`
            : "Counter Cash",
        total: paidList.reduce((s, o) => s + o.total, 0),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    } catch {
      setError("Payment server se rabta nahi ho saka.");
    } finally {
      setPaying(false);
    }
  }

  return (
    <AnimatePresence>
      {isOpen && ordersToPay.length > 0 && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pay-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            if (paying) return;
            if (receipt) onPaymentComplete(receipt.paidOrders);
            else onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17120E]/85 p-4"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.24 }}
            className="w-full max-w-lg border-2 border-[#17120E] bg-[#F4E9D5] p-6 text-[#17120E] shadow-[8px_8px_0px_#E3A21A]"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b-2 border-dashed border-[#17120E]/35 pb-3">
              <div>
                <span className="block text-[11px] font-bold tracking-[0.2em] text-[#B8321F] uppercase">
                  {receipt ? "Paid Receipt" : "Bill Counter"} &bull; Sheru Highway Dhaba
                </span>
                <h2 id="pay-modal-title" className="font-display text-2xl">
                  {receipt ? "Payment Mukammal" : "Order Payment Karein"}
                </h2>
              </div>
              <button
                type="button"
                disabled={paying}
                aria-label="Close payment"
                onClick={() =>
                  receipt ? onPaymentComplete(receipt.paidOrders) : onClose()
                }
                className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#17120E]/30 hover:bg-[#17120E] hover:text-[#F4E9D5]"
              >
                <X size={18} />
              </button>
            </div>

            {receipt ? (
              /* Printable Paid Receipt View */
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-4 space-y-4"
              >
                <div className="flex items-center gap-3 border-l-4 border-[#0F6B63] bg-[#0F6B63]/15 p-3">
                  <CheckCircle2 size={24} className="shrink-0 text-[#0F6B63]" />
                  <div className="text-sm font-semibold text-[#0F6B63]">
                    Bill ada ho gaya! Aap ke orders Ustad Chef ke paas bhej diye gaye hain.
                  </div>
                </div>

                <div className="border-2 border-dashed border-[#17120E]/35 bg-[#EDE0C8] p-4 text-sm">
                  <div className="mb-2 flex justify-between text-xs font-bold text-[#17120E]/70 uppercase">
                    <span>Customer: {user.username}</span>
                    <span>{receipt.time}</span>
                  </div>
                  <div className="space-y-1 border-y border-[#17120E]/20 py-2">
                    {receipt.paidOrders.map((o) => (
                      <div key={o.id} className="flex justify-between">
                        <span>
                          #{o.id} &bull; {o.quantity} x{" "}
                          <span className="capitalize">{o.dish}</span>
                        </span>
                        <span className="font-bold">PKR {o.total.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between text-base font-bold text-[#B8321F]">
                    <span>Paid ({receipt.methodLabel})</span>
                    <span>PKR {receipt.total.toLocaleString()}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 border-2 border-[#17120E] bg-transparent font-bold text-[#17120E] hover:bg-[#17120E]/10"
                  >
                    <Printer size={16} />
                    Print Slip
                  </button>
                  <button
                    type="button"
                    onClick={() => onPaymentComplete(receipt.paidOrders)}
                    className="min-h-[46px] cursor-pointer border-2 border-[#17120E] bg-[#0F6B63] font-bold text-[#F4E9D5] shadow-[3px_3px_0px_#17120E] hover:bg-[#0b544d]"
                  >
                    Done
                  </button>
                </div>
              </motion.div>
            ) : (
              /* Checkout Form */
              <>
                <div className="mt-4 max-h-36 space-y-1.5 overflow-y-auto border border-[#17120E]/20 bg-[#EDE0C8] p-3 text-sm">
                  {ordersToPay.map((o) => (
                    <div key={o.id} className="flex justify-between">
                      <span className="font-semibold">
                        #{o.id} &bull; {o.quantity} x{" "}
                        <span className="capitalize">{o.dish}</span>
                      </span>
                      <span className="font-bold">PKR {o.total.toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-[#17120E]/25 pt-1.5 text-base font-bold text-[#B8321F]">
                    <span>Total Payable</span>
                    <span>PKR {totalAmount.toLocaleString()}</span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    { id: "wallet", label: "Easypaisa / JazzCash", icon: Smartphone },
                    { id: "card", label: "Card", icon: CreditCard },
                    { id: "cash", label: "Counter Cash", icon: Wallet },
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
                        className={`flex cursor-pointer flex-col items-center gap-1 border-2 px-2 py-2.5 text-xs font-bold transition-colors ${
                          active
                            ? "border-[#17120E] bg-[#17120E] text-[#E3A21A]"
                            : "border-[#17120E]/25 bg-transparent text-[#17120E] hover:border-[#17120E]"
                        }`}
                      >
                        <Icon size={16} />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mt-3 border-l-4 border-[#B8321F] bg-[#B8321F]/15 px-3 py-2 text-xs font-bold text-[#7A1B0E]"
                  >
                    {error}
                  </div>
                )}

                <form onSubmit={handlePay} className="mt-4 space-y-3" noValidate>
                  {method === "wallet" && (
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
                        className="w-full border-b-2 border-[#17120E]/40 bg-transparent px-2 py-2 text-[#17120E] focus:border-[#B8321F] focus:outline-none"
                      />
                    </div>
                  )}

                  {method === "card" && (
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase">
                          Card Number
                        </label>
                        <input
                          type="text"
                          maxLength={19}
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder="4242 4242 4242 4242"
                          className="w-full border-b-2 border-[#17120E]/40 bg-transparent px-2 py-1.5 text-[#17120E] focus:border-[#B8321F] focus:outline-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase">
                            Expiry
                          </label>
                          <input
                            type="text"
                            maxLength={5}
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            placeholder="12/28"
                            className="w-full border-b-2 border-[#17120E]/40 bg-transparent px-2 py-1.5 text-[#17120E] focus:border-[#B8321F] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase">
                            CVV
                          </label>
                          <input
                            type="password"
                            maxLength={4}
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value)}
                            placeholder="123"
                            className="w-full border-b-2 border-[#17120E]/40 bg-transparent px-2 py-1.5 text-[#17120E] focus:border-[#B8321F] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {method === "cash" && (
                    <p className="border border-[#0F6B63]/40 bg-[#0F6B63]/10 p-3 text-xs font-semibold text-[#0F6B63]">
                      Counter par bill ada karein — confirm hote hi order seedha Ustad Chef ke paas chala jayega.
                    </p>
                  )}

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    disabled={paying}
                    className="mt-2 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 border-2 border-[#17120E] bg-[#0F6B63] py-2.5 text-base font-bold text-[#F4E9D5] shadow-[4px_4px_0px_#17120E] hover:bg-[#0b544d] disabled:opacity-60"
                  >
                    <ShieldCheck size={18} />
                    {paying
                      ? "Payment Verify Ho Rahi Hai..."
                      : `Pay PKR ${totalAmount.toLocaleString()}`}
                  </motion.button>
                </form>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
