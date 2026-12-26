import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { EXTRA_DISHES, STAGE_DISHES } from "../data/dishes";
import ThemeToggle from "./ThemeToggle";

function BrushUnderline() {
  return (
    <motion.svg
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      viewBox="0 0 120 10"
      className="pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full"
      fill="none"
      aria-hidden="true"
    >
      <motion.path
        d="M2 6C30 2 88 8 118 4"
        stroke="#E3A21A"
        strokeWidth="3"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      />
    </motion.svg>
  );
}

function TruckArtBorder() {
  return (
    <div className="w-full overflow-hidden leading-none" aria-hidden="true">
      <svg
        className="h-[10px] w-full"
        preserveAspectRatio="none"
        viewBox="0 0 1200 12"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="raat-truck-border"
            width="48"
            height="12"
            patternUnits="userSpaceOnUse"
          >
            <rect width="48" height="12" fill="#17120E" />
            <polygon points="0,12 12,0 24,12" fill="#B8321F" />
            <polygon points="12,0 24,12 36,0" fill="#E3A21A" />
            <polygon points="24,12 36,0 48,12" fill="#0F6B63" />
            <circle cx="24" cy="6" r="1.8" fill="#F4E9D5" />
          </pattern>
        </defs>
        <rect width="1200" height="12" fill="url(#raat-truck-border)" />
      </svg>
    </div>
  );
}

function PanelThumb({ src, alt, name }) {
  const [missing, setMissing] = useState(false);
  if (missing) {
    return (
      <div className="flex h-16 w-16 shrink-0 items-center justify-center border border-[#E3A21A]/40 bg-[#17120E] p-1 text-center text-[10px] text-[#F4E9D5]/70">
        {name}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setMissing(true)}
      className="h-16 w-16 shrink-0 border border-[#E3A21A]/60 object-cover"
    />
  );
}

export default function Header({ user, theme, onToggleTheme, onLogout, onOpenAuth }) {
  const [scrolled, setScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState("");
  const [dishesPanelOpen, setDishesPanelOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 36);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") {
        setDishesPanelOpen(false);
        setMobileOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleAboutClick() {
    setActiveNav("about");
    setDishesPanelOpen(false);
    setMobileOpen(false);
  }

  return (
    <header
      className={`fixed top-0 left-0 z-40 w-full transition-colors duration-300 ${
        scrolled
          ? "bg-[var(--header-scrolled)] border-b border-[var(--border-subtle)]"
          : "bg-transparent"
      }`}
    >
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between px-5 transition-all duration-300 sm:px-8 ${
          scrolled ? "py-2" : "py-4"
        }`}
      >
        {/* Left: Hand-painted metal signboard with rivets, swings once on load */}
        <motion.a
          href="#top"
          initial={{ rotate: -4, opacity: 0 }}
          animate={{ rotate: [-4, 2.5, -1.2, 0], opacity: 1 }}
          transition={{ duration: 1.1, ease: "easeOut" }}
          className="relative inline-block origin-top border-2 border-[#E3A21A] bg-[#B8321F] px-4 py-1.5 shadow-[4px_4px_0px_#0F6B63] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A21A]"
        >
          {/* Four corner rivets */}
          <span aria-hidden="true" className="absolute top-1 left-1 h-1.5 w-1.5 rounded-full bg-[#F4E9D5]" />
          <span aria-hidden="true" className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#F4E9D5]" />
          <span aria-hidden="true" className="absolute bottom-1 left-1 h-1.5 w-1.5 rounded-full bg-[#F4E9D5]" />
          <span aria-hidden="true" className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-[#F4E9D5]" />

          <span className="font-display block px-1 text-lg leading-none tracking-wide text-[#F4E9D5] sm:text-xl">
            Sheru Highway Dhaba
          </span>
          <span className="mt-0.5 block px-1 text-[10px] font-bold tracking-[0.22em] text-[#E3A21A] uppercase">
            GT Road &bull; Raat Ka Dhaba
          </span>
        </motion.a>

        {/* Centre: Dishes & About */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
          <button
            type="button"
            aria-expanded={dishesPanelOpen}
            onClick={() => {
              setActiveNav("dishes");
              setDishesPanelOpen((prev) => !prev);
            }}
            className="relative cursor-pointer py-1 text-base font-medium text-[var(--ink-primary)] transition-colors hover:text-[#B8321F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A21A]"
          >
            <span>Dishes</span>
            {(activeNav === "dishes" || dishesPanelOpen) && <BrushUnderline />}
          </button>

          <a
            href="/#about"
            onClick={handleAboutClick}
            className="relative py-1 text-base font-medium text-[var(--ink-primary)] transition-colors hover:text-[#B8321F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A21A]"
          >
            <span>About</span>
            {activeNav === "about" && <BrushUnderline />}
          </a>

          {user?.role === "chef" && (
            <Link
              to="/chef"
              onClick={() => {
                setActiveNav("chef");
                setDishesPanelOpen(false);
              }}
              className="relative py-1 text-base font-medium text-[var(--ink-primary)] transition-colors hover:text-[#B8321F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A21A]"
            >
              <span>Chef</span>
              {activeNav === "chef" && <BrushUnderline />}
            </Link>
          )}
        </nav>

        {/* Right: Theme Toggle + User Portal / Logout OR Login & Register */}
        <div className="hidden items-center gap-4 md:flex">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          {user ? (
            <>
              <Link
                to={user.role === "chef" ? "/chef" : "/dhaba"}
                className="border-2 border-[#0F6B63] bg-[#0F6B63] px-4 py-1.5 text-sm font-bold text-[#F4E9D5] hover:bg-[#0c564f]"
              >
                {user.role === "chef" ? "Chef Kitchen" : `Order Counter (${user.username})`}
              </Link>
              <button
                type="button"
                onClick={onLogout}
                className="cursor-pointer border border-[var(--border-subtle)] px-3.5 py-1.5 text-sm font-semibold text-[var(--ink-primary)] hover:border-[#B8321F] hover:text-[#B8321F]"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setDishesPanelOpen(false);
                  onOpenAuth("login");
                }}
                className="relative cursor-pointer py-1 text-base font-medium text-[var(--ink-primary)] transition-colors hover:text-[#B8321F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A21A]"
              >
                Login
              </button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setDishesPanelOpen(false);
                  onOpenAuth("register");
                }}
                className="min-h-[42px] cursor-pointer border-2 border-[#17120E] bg-[#E3A21A] px-5 py-2 text-base font-bold text-[#17120E] shadow-[3px_3px_0px_#B8321F] transition-colors hover:bg-[#eeb433] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#17120E]"
              >
                Register
              </motion.button>
            </>
          )}
        </div>

        {/* Mobile Theme Toggle + Hamburger */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-primary)]"
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      <TruckArtBorder />

      {/* Dishes Panel Dropdown */}
      <AnimatePresence>
        {dishesPanelOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="border-b-2 border-[#E3A21A] bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-2xl"
          >
            <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-2xl text-[#B8321F]">
                  Tandoor &amp; Wok Menu
                </h2>
                <button
                  type="button"
                  onClick={() => setDishesPanelOpen(false)}
                  className="cursor-pointer border border-[var(--border-subtle)] px-3 py-1 text-sm text-[var(--ink-primary)] hover:border-[#B8321F]"
                >
                  Close
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {STAGE_DISHES.map((dish) => (
                  <div
                    key={dish.id}
                    className="flex items-center gap-3.5 border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3"
                  >
                    <PanelThumb src={dish.image} alt={dish.alt} name={dish.name} />
                    <div>
                      <div className="font-display text-lg text-[var(--ink-primary)]">
                        {dish.name}
                      </div>
                      <div className="text-sm font-bold text-[#B8321F]">
                        PKR {dish.pricePkr.toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-3 text-sm text-[var(--ink-muted)]">
                <span className="font-bold text-[#B8321F]">Also Tonight:</span>
                {EXTRA_DISHES.map((d) => (
                  <span key={d.id}>
                    {d.name} (PKR {d.pricePkr})
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Full-Screen Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#17120E] p-6 md:hidden"
          >
            <div className="flex items-center justify-between border-b border-[#E3A21A]/30 pb-4">
              <span className="font-display text-2xl text-[#E3A21A]">
                Sheru Highway Dhaba
              </span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center border border-[#E3A21A]/50 text-[#F4E9D5]"
              >
                <X size={24} />
              </button>
            </div>

            <nav aria-label="Mobile navigation" className="flex flex-col gap-5">
              {[
                { label: "Dishes", href: "/#dish-stage", onClick: () => setMobileOpen(false) },
                { label: "About", href: "/#about", onClick: handleAboutClick },
                { label: "Chef", href: "/chef", onClick: () => setMobileOpen(false) },
                {
                  label: "Login",
                  href: "#login",
                  onClick: (e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onOpenAuth("login");
                  },
                },
                {
                  label: "Register",
                  href: "#register",
                  onClick: (e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onOpenAuth("register");
                  },
                },
              ].map((item, idx) => (
                <motion.a
                  key={item.label}
                  href={item.href}
                  onClick={item.onClick}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 * idx, duration: 0.28 }}
                  className="font-display border-b border-[#F4E9D5]/15 pb-3 text-4xl text-[#F4E9D5] hover:text-[#E3A21A]"
                >
                  {item.label}
                </motion.a>
              ))}
            </nav>

            <div className="border-t border-[#E3A21A]/30 pt-4 text-sm text-[#F4E9D5]/80">
              GT Road &bull; Open Nightly 6:00 PM &ndash; 4:00 AM
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
