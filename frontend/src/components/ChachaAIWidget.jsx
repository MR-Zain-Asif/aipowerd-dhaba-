import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Mic, MicOff, Send, ShoppingBag, Sparkles, X } from "lucide-react";

const API_BASE = "http://127.0.0.1:8000";

const QUICK_PROMPTS = [
  "Opening hours & location?",
  "Rain mein delivery kitni der mein hogi?",
  "Cancel aur payment policy kya hai?",
  "2 chicken karahi spicy aur 4 roghni naan",
];

export default function ChachaAIWidget({ user, onAddItemsToTray, onRequireLogin }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Salam! Main Chacha AI hoon. Dhaba menu, prices, policies poochein ya seedha apna order likh/bol kar tray mein dalwayein.",
      items: [],
      sources: [],
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [recordSecs, setRecordSecs] = useState(0);
  const [micError, setMicError] = useState("");

  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, open]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  async function transcribeBlob(blob) {
    if (!blob || blob.size < 1000) return;
    setTranscribing(true);
    const form = new FormData();
    form.append("file", blob, "voice.webm");
    try {
      const res = await fetch(`${API_BASE}/ai/transcribe`, {
        method: "POST",
        body: form,
      });
      if (!res.ok) {
        setMicError("Voice transcribe nahi ho saki.");
        return;
      }
      const data = await res.json();
      const spoken = (data.text || "").trim();
      if (spoken) {
        setInput((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
      } else {
        setMicError("Awaz clear nahi aayi — mic ke qareeb bolein.");
      }
    } catch {
      setMicError("Voice server se rabta nahi ho saka.");
    } finally {
      setTranscribing(false);
    }
  }

  async function startMic() {
    setMicError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError("Microphone is browser mein available nahi hai.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
        transcribeBlob(blob);
      };

      streamRef.current = stream;
      recorderRef.current = recorder;
      recorder.start();
      setRecordSecs(0);
      setMicActive(true);
      timerRef.current = setInterval(() => {
        setRecordSecs((s) => s + 1);
      }, 1000);
    } catch {
      setMicError("Microphone permission allow karein.");
      setMicActive(false);
    }
  }

  function stopMic() {
    setMicActive(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      if (recorderRef.current && recorderRef.current.state === "recording") {
        recorderRef.current.stop();
      } else if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    } catch {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    }
  }

  function toggleMic() {
    if (micActive) {
      stopMic();
    } else {
      startMic();
    }
  }

  async function sendMessage(textToSend) {
    const clean = (textToSend ?? input).trim();
    if (!clean || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: clean }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: clean }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "AI response failed");
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply,
          items: data.items || [],
          sources: data.sources || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: err.message || "Abhi rabta nahi ho saka.",
          items: [],
          sources: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleAddToTray(items) {
    if (!user) {
      onRequireLogin?.();
      return;
    }
    onAddItemsToTray?.(items);
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 340, damping: 28 }}
            className="mb-3 flex h-[min(540px,calc(100vh-110px))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-[0_24px_60px_rgba(23,18,14,0.28)]"
          >
            {/* Modern Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B8321F] text-[#F4E9D5] shadow-sm">
                  <Bot size={18} />
                </div>
                <div>
                  <div className="font-display text-lg leading-none text-[var(--ink-primary)]">
                    Chacha AI
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#0F6B63]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0F6B63]" />
                    Menu, Policies &amp; Voice Orders
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close AI Support"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--border-subtle)] hover:text-[var(--ink-primary)]"
              >
                <X size={17} />
              </button>
            </div>

            {/* Quick Policy & Order Pill Chips */}
            <div className="flex gap-2 overflow-x-auto border-b border-[var(--border-subtle)] px-3.5 py-2.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="shrink-0 cursor-pointer rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-1 text-[11px] font-semibold text-[var(--ink-primary)] transition-colors hover:border-[#B8321F] hover:bg-[#B8321F] hover:text-[#F4E9D5]"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto p-4 text-sm"
            >
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex flex-col ${
                    m.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-sm ${
                      m.role === "user"
                        ? "rounded-br-sm bg-[#B8321F] text-[#F4E9D5]"
                        : "rounded-bl-sm border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-primary)]"
                    }`}
                  >
                    <p className="leading-relaxed">{m.text}</p>

                    {/* RAG Policy Sources */}
                    {m.sources && m.sources.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-1.5">
                        {m.sources.slice(0, 2).map((src) => (
                          <span
                            key={src}
                            className="rounded-full bg-[#0F6B63]/15 px-2 py-0.5 text-[10px] font-bold text-[#0F6B63]"
                          >
                            {src}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Extracted Order Items Action */}
                    {m.items && m.items.length > 0 && (
                      <div className="mt-2.5 border-t border-[var(--border-subtle)] pt-2">
                        <div className="mb-2 space-y-1 text-xs font-semibold text-[#B8321F]">
                          {m.items.map((it, idx) => (
                            <div key={idx}>
                              &bull; {it.quantity} x {it.dish}
                              {it.note ? ` (${it.note})` : ""}
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddToTray(m.items)}
                          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#E3A21A] py-2 text-xs font-bold text-[#17120E] transition-colors hover:bg-[#eeb433]"
                        >
                          <ShoppingBag size={13} />
                          {user ? "Add to Order Tray" : "Login to Order"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="text-xs font-semibold text-[#B8321F]">
                  Chacha AI soch rahe hain...
                </div>
              )}
            </div>

            {micError && (
              <div className="border-t border-[#B8321F]/30 bg-[#B8321F]/10 px-3.5 py-1.5 text-[11px] font-semibold text-[#B8321F]">
                {micError}
              </div>
            )}

            {/* Modern Pill Input + Continuous Mic */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-2.5"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                animate={micActive ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                transition={{ duration: 0.9, repeat: micActive ? Infinity : 0 }}
                onClick={toggleMic}
                aria-label={micActive ? "Stop microphone" : "Start microphone"}
                title={micActive ? "Click to stop mic" : "Click to speak"}
                className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors ${
                  micActive
                    ? "bg-[#B8321F] text-[#F4E9D5]"
                    : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[#B8321F] hover:border-[#B8321F]"
                }`}
              >
                {micActive ? <MicOff size={17} /> : <Mic size={17} />}
              </motion.button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  micActive
                    ? `Sun raha hoon (${recordSecs}s)... click mic to stop`
                    : transcribing
                    ? "Awaz likhi ja rahi hai..."
                    : "Policy poochein ya order likhein..."
                }
                className="flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2 text-xs text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:border-[#B8321F] focus:outline-none"
              />

              <motion.button
                type="submit"
                whileTap={{ scale: 0.92 }}
                disabled={loading}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#B8321F] text-[#F4E9D5] transition-colors hover:bg-[#9c2716] disabled:opacity-50"
              >
                <Send size={15} />
              </motion.button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modern Rounded Floating Support Button */}
      <motion.button
        type="button"
        onClick={() => setOpen((o) => !o)}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        aria-label="Open Chacha AI Support"
        className="relative ml-auto flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border-2 border-[#E3A21A] bg-[#B8321F] text-[#F4E9D5] shadow-[0_12px_30px_rgba(184,50,31,0.4)]"
      >
        <motion.span
          aria-hidden="true"
          animate={{ opacity: [0.5, 0, 0.5], scale: [1, 1.3, 1] }}
          transition={{ duration: 2.2, repeat: Infinity }}
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#E3A21A]"
        />
        <Sparkles size={22} className="text-[#E3A21A]" />
      </motion.button>
    </div>
  );
}
