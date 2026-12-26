import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, X } from "lucide-react";
import { API_BASE } from "../api";

export default function AuthModal({ isOpen, initialTab = "login", onClose, onLoginSuccess }) {
  const [tab, setTab] = useState(initialTab);
  const [showPassword, setShowPassword] = useState(false);

  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const modalRef = useRef(null);
  const prevFocusRef = useRef(null);

  useEffect(() => {
    setTab(initialTab);
    setError("");
    setSuccess("");
    setLoading(false);
  }, [initialTab, isOpen]);

  // Escape key & focus trapping
  useEffect(() => {
    if (!isOpen) return;
    prevFocusRef.current = document.activeElement;

    const el = modalRef.current;
    const firstInput = el?.querySelector("input, button");
    firstInput?.focus();

    function handleKeyDown(e) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && el) {
        const focusables = Array.from(
          el.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      prevFocusRef.current?.focus?.();
    };
  }, [isOpen, onClose]);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    const raw = loginIdentifier.trim();
    if (!raw) {
      setError("11 hindson ka phone number ya email darj karein.");
      return;
    }
    if (!raw.includes("@") && !/^03\d{9}$/.test(raw)) {
      setError("Phone number 11 hindson ka hona chahiye (e.g. 03001234567).");
      return;
    }
    if (loginPassword.length < 8) {
      setError("Phone/email ya password galat hai.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginIdentifier.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setError("Phone/email ya password galat hai.");
        return;
      }
      if (!res.ok) {
        setError(data.detail || "Login nahi ho saka.");
        return;
      }
      localStorage.setItem("dhaba_user", JSON.stringify(data));
      setSuccess(`Khush aamdeed, ${data.username}.`);
      setTimeout(() => {
        onLoginSuccess?.(data);
        onClose();
      }, 450);
    } catch {
      setError("Server se rabta nahi ho saka.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (regName.trim().length < 2) {
      setError("Apna poora naam likhein.");
      return;
    }
    // Exact 11-digit Pakistani mobile number (03XXXXXXXXX)
    if (!/^03\d{9}$/.test(regPhone.trim())) {
      setError("Phone number exact 11 hindson ka likhein (e.g. 03001234567).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setError("Sahih email address darj karein.");
      return;
    }
    if (regPassword.length < 8) {
      setError("Password kam az kam 8 huroof ka hona chahiye.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName.trim(),
          phone: regPhone.trim(),
          email: regEmail.trim(),
          password: regPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        setError("Yeh account pehle se maujood hai.");
        return;
      }
      if (!res.ok) {
        setError(data.detail || `Registration nahi ho saki (${res.status}).`);
        return;
      }
      setSuccess("Account ban gaya. Ab Login karein.");
      setTimeout(() => {
        setTab("login");
        setLoginIdentifier(regEmail.trim());
        setLoginPassword("");
        setSuccess("");
      }, 850);
    } catch {
      setError("Server se rabta nahi ho saka.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="slip-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17120E]/85 p-4"
        >
          {/* Dhaba Order Slip Modal */}
          <motion.div
            ref={modalRef}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.24 }}
            className="relative w-full max-w-md border-2 border-[#17120E] bg-[#F4E9D5] p-6 text-[#17120E] shadow-[8px_8px_0px_#E3A21A]"
          >
            {/* Order slip header */}
            <div className="flex items-start justify-between border-b-2 border-dashed border-[#17120E]/35 pb-3">
              <div>
                <span className="block text-[11px] font-bold tracking-[0.2em] text-[#B8321F] uppercase">
                  Order Slip &bull; Sheru Highway Dhaba
                </span>
                <h2 id="slip-title" className="font-display text-2xl text-[#17120E]">
                  {tab === "login" ? "Gahak Login" : "Naya Account"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close order slip"
                onClick={onClose}
                className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center border border-[#17120E]/30 text-[#17120E] hover:bg-[#17120E] hover:text-[#F4E9D5]"
              >
                <X size={18} />
              </button>
            </div>

            {/* Tabs */}
            <div role="tablist" className="mt-4 grid grid-cols-2 border-2 border-[#17120E]">
              {["login", "register"].map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => {
                    setTab(t);
                    setError("");
                    setSuccess("");
                  }}
                  className={`min-h-[42px] cursor-pointer text-sm font-bold tracking-wider uppercase transition-colors ${
                    tab === t
                      ? "bg-[#17120E] text-[#E3A21A]"
                      : "bg-transparent text-[#17120E] hover:bg-[#17120E]/10"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {error && (
              <div
                role="alert"
                className="mt-3 border-l-4 border-[#B8321F] bg-[#B8321F]/15 px-3 py-2 text-sm font-semibold text-[#7A1B0E]"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="mt-3 border-l-4 border-[#0F6B63] bg-[#0F6B63]/15 px-3 py-2 text-sm font-semibold text-[#0F6B63]"
              >
                {success}
              </div>
            )}

            <AnimatePresence mode="wait">
              {tab === "login" ? (
                <motion.form
                  key="login"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleLogin}
                  className="mt-4 space-y-3.5"
                  noValidate
                >
                  <div>
                    <label htmlFor="slip-login-id" className="mb-1 block text-sm font-bold">
                      Phone or Email
                    </label>
                    <input
                      id="slip-login-id"
                      type="text"
                      value={loginIdentifier}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (/^\d+$/.test(val)) {
                          setLoginIdentifier(val.slice(0, 11));
                        } else {
                          setLoginIdentifier(val);
                        }
                      }}
                      placeholder="03001234567 or email"
                      className="w-full border-b-2 border-[#17120E]/40 bg-transparent px-2 py-2 text-[#17120E] placeholder-[#17120E]/45 focus:border-[#B8321F] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="slip-login-pass" className="mb-1 block text-sm font-bold">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="slip-login-pass"
                        type={showPassword ? "text" : "password"}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="w-full border-b-2 border-[#17120E]/40 bg-transparent px-2 py-2 pr-10 text-[#17120E] placeholder-[#17120E]/45 focus:border-[#B8321F] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-[#17120E]/70 hover:text-[#B8321F]"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    disabled={loading}
                    className="mt-2 min-h-[48px] w-full cursor-pointer border-2 border-[#17120E] bg-[#E3A21A] font-bold text-[#17120E] shadow-[3px_3px_0px_#17120E] hover:bg-[#eeb433] disabled:opacity-60"
                  >
                    {loading ? "Checking Slip..." : "Login"}
                  </motion.button>
                </motion.form>
              ) : (
                <motion.form
                  key="register"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleRegister}
                  className="mt-4 space-y-3"
                  noValidate
                >
                  <div>
                    <label htmlFor="slip-reg-name" className="mb-0.5 block text-sm font-bold">
                      Name
                    </label>
                    <input
                      id="slip-reg-name"
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Full name"
                      className="w-full border-b-2 border-[#17120E]/40 bg-transparent px-2 py-1.5 text-[#17120E] placeholder-[#17120E]/45 focus:border-[#B8321F] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="slip-reg-phone" className="mb-0.5 block text-sm font-bold">
                      Phone (11 Digits)
                    </label>
                    <input
                      id="slip-reg-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={11}
                      value={regPhone}
                      onChange={(e) =>
                        setRegPhone(e.target.value.replace(/\D/g, "").slice(0, 11))
                      }
                      placeholder="03001234567"
                      className="w-full border-b-2 border-[#17120E]/40 bg-transparent px-2 py-1.5 text-[#17120E] placeholder-[#17120E]/45 focus:border-[#B8321F] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="slip-reg-email" className="mb-0.5 block text-sm font-bold">
                      Email
                    </label>
                    <input
                      id="slip-reg-email"
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full border-b-2 border-[#17120E]/40 bg-transparent px-2 py-1.5 text-[#17120E] placeholder-[#17120E]/45 focus:border-[#B8321F] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="slip-reg-pass" className="mb-0.5 block text-sm font-bold">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="slip-reg-pass"
                        type={showPassword ? "text" : "password"}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="w-full border-b-2 border-[#17120E]/40 bg-transparent px-2 py-1.5 pr-10 text-[#17120E] placeholder-[#17120E]/45 focus:border-[#B8321F] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-[#17120E]/70 hover:text-[#B8321F]"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    disabled={loading}
                    className="mt-2 min-h-[48px] w-full cursor-pointer border-2 border-[#17120E] bg-[#B8321F] font-bold text-[#F4E9D5] shadow-[3px_3px_0px_#17120E] hover:bg-[#9c2716] disabled:opacity-60"
                  >
                    {loading ? "Saving Slip..." : "Register"}
                  </motion.button>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
