import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { HERO_BG_IMAGE, STAGE_DISHES } from "../data/dishes";
import DishStage from "./DishStage";
import HangingBulb from "./HangingBulb";
import TodayStrip from "./TodayStrip";

function EmbersCanvas({ disabled }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;

    function resize() {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    const embers = Array.from({ length: 16 }, () => ({
      x: Math.random() * canvas.width,
      y: canvas.height * (0.4 + Math.random() * 0.6),
      r: 1 + Math.random() * 2,
      vy: 0.35 + Math.random() * 0.65,
      vx: (Math.random() - 0.5) * 0.3,
      alpha: 0.25 + Math.random() * 0.6,
    }));

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const e of embers) {
        e.y -= e.vy;
        e.x += e.vx + Math.sin(e.y * 0.02) * 0.25;
        if (e.y < 20) {
          e.y = canvas.height - 10;
          e.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(227, 162, 26, ${e.alpha})`;
        ctx.fill();
      }
      animId = requestAnimationFrame(draw);
    }
    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [disabled]);

  if (disabled) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    />
  );
}

export default function Hero({ onReserveClick }) {
  const prefersReduced = useReducedMotion();
  const [introDone, setIntroDone] = useState(() => {
    if (typeof window === "undefined") return true;
    return sessionStorage.getItem("raat_intro_seen") === "1";
  });
  const [bulbPhase, setBulbPhase] = useState(() => (introDone ? "on" : "dark"));
  const [bulbOn, setBulbOn] = useState(true);
  const [centerDishId, setCenterDishId] = useState(STAGE_DISHES[0].id);
  const [bgMissing, setBgMissing] = useState(false);

  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], [0, 80]);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const centerX = useTransform(pointerX, [-1, 1], [-8, 8]);
  const centerY = useTransform(pointerY, [-1, 1], [-8, 8]);
  const sideX = useTransform(pointerX, [-1, 1], [14, -14]);
  const sideY = useTransform(pointerY, [-1, 1], [14, -14]);

  // Signature "Raat ka Dhaba" hanging bulb sequence (< 2.5s, once per visit)
  useEffect(() => {
    if (introDone || prefersReduced) {
      setIntroDone(true);
      setBulbPhase("on");
      sessionStorage.setItem("raat_intro_seen", "1");
      return;
    }

    const t1 = setTimeout(() => setBulbPhase("flicker"), 220);
    const t2 = setTimeout(() => setBulbPhase("on"), 1050);
    const t3 = setTimeout(() => {
      setIntroDone(true);
      sessionStorage.setItem("raat_intro_seen", "1");
    }, 1250);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [introDone, prefersReduced]);

  function skipIntro() {
    if (!introDone) {
      setBulbPhase("on");
      setIntroDone(true);
      sessionStorage.setItem("raat_intro_seen", "1");
    }
  }

  function handlePointerMove(e) {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerX.set(((e.clientX - rect.left) / rect.width) * 2 - 1);
    pointerY.set(((e.clientY - rect.top) / rect.height) * 2 - 1);
  }

  return (
    <section
      id="top"
      ref={sectionRef}
      onClick={skipIntro}
      onMouseMove={handlePointerMove}
      className="relative flex min-h-screen flex-col justify-between overflow-x-clip bg-[var(--surface-hero)] pt-24 text-[var(--ink-primary)] transition-colors duration-300"
    >
      {/* Film grain texture */}
      <div aria-hidden="true" className="film-grain pointer-events-none fixed inset-0 z-30" />

      {/* Background photo with slower scroll parallax */}
      <motion.div
        style={{ y: prefersReduced ? 0 : bgY }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
      >
        {!bgMissing ? (
          <img
            src={HERO_BG_IMAGE}
            alt=""
            onError={() => setBgMissing(true)}
            className="h-full w-full object-cover opacity-15"
          />
        ) : (
          <div className="h-full w-full bg-[var(--surface-hero)]" />
        )}
        <div className="absolute inset-0 bg-[var(--surface-hero)]/75" />
      </motion.div>

      {/* Signature Moment: Dark Highway Curtain during intro */}
      {!introDone && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0.96 }}
          animate={{ opacity: bulbPhase === "on" ? 0 : 0.95 }}
          transition={{ duration: 0.65, ease: "easeOut" }}
          className="pointer-events-none fixed inset-0 z-40 bg-[#0A0705]"
        />
      )}

      {/* Dimming overlay when user pulls the bulb OFF */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: bulbOn ? 0 : 0.68 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="pointer-events-none absolute inset-0 z-10 bg-[#080504]"
      />

      {/* Warm Roshni (light cone) spreading from the bulb when ON */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: bulbOn && bulbPhase === "on" ? 1 : 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        style={{
          background:
            "radial-gradient(ellipse 68% 60% at 78% 12%, rgba(227,162,26,0.26) 0%, rgba(184,50,31,0.12) 42%, transparent 78%)",
        }}
        className="pointer-events-none absolute inset-0 z-10"
      />

      {/* Interactive Pull-Cord Edison Bulb (positioned clear of header & dishes) */}
      <HangingBulb
        isOn={bulbOn && bulbPhase === "on"}
        onToggle={() => setBulbOn((prev) => !prev)}
      />

      {/* Warm tandoor glow */}
      <motion.div
        aria-hidden="true"
        animate={
          prefersReduced
            ? { opacity: 0.25 }
            : { opacity: [0.2, 0.36, 0.24, 0.4, 0.2], scale: [1, 1.04, 0.98, 1.02, 1] }
        }
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute bottom-16 left-6 z-0 h-80 w-80 rounded-full bg-[#B8321F]/35 blur-3xl"
      />

      {/* Rising embers on canvas */}
      <EmbersCanvas disabled={prefersReduced} />

      {/* Main 12-Column Asymmetric Hero Content */}
      <div className="relative z-20 mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-5 py-8 sm:px-8 lg:grid-cols-12 lg:gap-8">
        {/* Left 5 Columns */}
        <div className="flex flex-col items-start lg:col-span-5">
          <h1 className="hero-headline text-[var(--ink-primary)]">
            <span className="block overflow-hidden">
              <motion.span
                className="block"
                initial={{ y: "100%", opacity: 0 }}
                animate={introDone ? { y: 0, opacity: 1 } : { y: "100%", opacity: 0 }}
                transition={{ duration: 0.8, delay: 0.1, ease: "easeOut" }}
              >
                Garam Tandoor,
              </motion.span>
            </span>
            <span className="block overflow-hidden text-[#B8321F]">
              <motion.span
                className="block"
                initial={{ y: "100%", opacity: 0 }}
                animate={introDone ? { y: 0, opacity: 1 } : { y: "100%", opacity: 0 }}
                transition={{ duration: 0.8, delay: 0.25, ease: "easeOut" }}
              >
                Asli Zaiqa
              </motion.span>
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-5 max-w-md text-lg text-[var(--ink-muted)] sm:text-xl"
          >
            Karahi order par banti hai, naan seedha tandoor se.
          </motion.p>

          {/* Buttons: full width & >= 48px high on mobile */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            transition={{ duration: 0.6, delay: 0.52 }}
            className="mt-7 flex w-full flex-col gap-3.5 sm:w-auto sm:flex-row"
          >
            <motion.a
              href="#dish-stage"
              whileTap={{ scale: 0.96 }}
              className="flex min-h-[48px] w-full items-center justify-center border-2 border-[#E3A21A] bg-[#B8321F] px-6 py-3 text-base font-bold text-[#F4E9D5] shadow-[4px_4px_0px_#E3A21A] transition-colors hover:bg-[#9d2716] sm:w-auto"
            >
              Menu Dekhein
            </motion.a>
            <motion.button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onReserveClick();
              }}
              whileTap={{ scale: 0.96 }}
              className="flex min-h-[48px] w-full cursor-pointer items-center justify-center border-2 border-[var(--ink-primary)] bg-[var(--surface-card)] px-6 py-3 text-base font-bold text-[var(--ink-primary)] shadow-[4px_4px_0px_#0F6B63] transition-colors hover:bg-[#0F6B63] hover:text-[#F4E9D5] sm:w-auto"
            >
              Charpai Book Karein
            </motion.button>
          </motion.div>

          {/* Chalkboard Opening Hours & Location */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.5, delay: 0.65 }}
            className="chalkboard mt-8 w-full max-w-sm border-2 border-[#8B6B4A] px-4 py-3 shadow-[4px_4px_0px_#0F6B63]"
          >
            <div className="text-xs font-bold tracking-[0.2em] text-[#E3A21A] uppercase">
              Khulne Ka Waqt &bull; GT Road
            </div>
            <div className="mt-0.5 text-sm font-semibold text-[#F4E9D5]">
              Raat 6:00 PM &ndash; Subah 4:00 AM &bull; Mile 42, Gujranwala
            </div>
          </motion.div>
        </div>

        {/* Right 7 Columns: DishStage */}
        <div className="lg:col-span-7">
          <DishStage
            dishes={STAGE_DISHES}
            centerId={centerDishId}
            onSelectDish={setCenterDishId}
            introDone={introDone}
            parallaxValues={{ centerX, centerY, sideX, sideY }}
          />
        </div>
      </div>

      {/* Bottom Worn-Wood Counter Strip */}
      <TodayStrip />
    </section>
  );
}
