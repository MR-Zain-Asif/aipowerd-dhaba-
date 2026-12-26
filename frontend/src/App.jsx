import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import AuthModal from "./components/AuthModal";
import ChachaAIWidget from "./components/ChachaAIWidget";
import CharpaiModal from "./components/CharpaiModal";
import ChefPortal from "./components/ChefPortal";
import DhabaPortal from "./components/DhabaPortal";
import Header from "./components/Header";
import Hero from "./components/Hero";

function getSavedUser() {
  try {
    return JSON.parse(localStorage.getItem("dhaba_user") || "null");
  } catch {
    return null;
  }
}

export default function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => getSavedUser());
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("dhaba_theme") || "light";
    } catch {
      return "light";
    }
  });
  const [authModal, setAuthModal] = useState({ open: false, tab: "login" });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("dhaba_theme", theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }
  const [charpaiOpen, setCharpaiOpen] = useState(false);
  const [postLoginAction, setPostLoginAction] = useState("default");
  const [aiQueuedItems, setAiQueuedItems] = useState([]);

  function openAuth(tab = "login", nextAction = "default") {
    setPostLoginAction(nextAction);
    setAuthModal({ open: true, tab });
  }

  function handleLoginSuccess(loggedInUser) {
    setUser(loggedInUser);
    if (postLoginAction === "charpai") {
      setPostLoginAction("default");
      setCharpaiOpen(true);
      return;
    }
    if (loggedInUser?.role === "chef") {
      navigate("/chef");
    } else {
      navigate("/dhaba");
    }
  }

  function handleLogout() {
    localStorage.removeItem("dhaba_user");
    setUser(null);
    navigate("/");
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--surface-page)] text-[var(--ink-primary)] transition-colors duration-300">
        <Header
          user={user}
          theme={theme}
          onToggleTheme={toggleTheme}
          onLogout={handleLogout}
          onOpenAuth={openAuth}
        />

        <Routes>
          <Route
            path="/"
            element={
              <main>
                <Hero
                  onReserveClick={() => {
                    if (user) {
                      setCharpaiOpen(true);
                    } else {
                      openAuth("login", "charpai");
                    }
                  }}
                />
                <section
                  id="about"
                  className="mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-5 py-20 sm:px-8"
                >
                  <div className="max-w-2xl border-l-4 border-[#B8321F] pl-6">
                    <h2 className="font-display text-3xl text-[#B8321F] sm:text-4xl">
                      Raat Ka Dhaba &bull; GT Road
                    </h2>
                    <p className="mt-3 text-lg text-[var(--ink-muted)]">
                      Since 1984, Sheru Highway Dhaba has kept the tandoor burning
                      through the night for truckers, travellers and late-night tables.
                      Every karahi is cooked on order in seasoned iron woks, served
                      on steel plates beside charpai seating under a single warm bulb.
                    </p>
                  </div>
                </section>
              </main>
            }
          />

          <Route
            path="/dhaba"
            element={
              user ? (
                <main className="pt-24">
                  <DhabaPortal
                    user={user}
                    aiQueuedItems={aiQueuedItems}
                    onConsumedAiItems={() => setAiQueuedItems([])}
                    onSessionExpired={() => {
                      localStorage.removeItem("dhaba_user");
                      setUser(null);
                      openAuth("login");
                    }}
                  />
                </main>
              ) : (
                <Navigate to="/" replace />
              )
            }
          />

          <Route
            path="/chef"
            element={
              user?.role === "chef" ? (
                <main className="pt-24">
                  <ChefPortal
                    user={user}
                    onRequireLogin={() => openAuth("login")}
                  />
                </main>
              ) : (
                <Navigate to={user ? "/dhaba" : "/"} replace />
              )
            }
          />
        </Routes>

        <AuthModal
          isOpen={authModal.open}
          initialTab={authModal.tab}
          onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
          onLoginSuccess={handleLoginSuccess}
        />

        <CharpaiModal
          isOpen={charpaiOpen}
          user={user}
          onClose={() => setCharpaiOpen(false)}
        />

        <ChachaAIWidget
          user={user}
          onRequireLogin={() => openAuth("login")}
          onAddItemsToTray={(items) => {
            setAiQueuedItems(items);
            if (user?.role !== "chef") {
              navigate("/dhaba");
            }
          }}
        />
      </div>
    </MotionConfig>
  );
}
