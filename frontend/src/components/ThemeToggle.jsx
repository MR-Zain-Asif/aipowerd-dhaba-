import { AnimatePresence, motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle({ theme, onToggle }) {
  const isLight = theme === "light";

  return (
    <motion.button
      type="button"
      onClick={onToggle}
      whileTap={{ scale: 0.94 }}
      aria-label={isLight ? "Switch to Night Dhaba theme" : "Switch to Daylight White theme"}
      title={isLight ? "Switch to Night Theme" : "Switch to White Theme"}
      className={`relative flex h-9 w-[74px] cursor-pointer items-center rounded-full border-2 p-1 transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E3A21A] ${
        isLight
          ? "border-[#17120E] bg-[#F4E9D5]"
          : "border-[#E3A21A] bg-[#231B15]"
      }`}
    >
      {/* Sliding animated thumb */}
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className={`flex h-6 w-6 items-center justify-center rounded-full shadow-sm ${
          isLight
            ? "ml-0 bg-[#E3A21A] text-[#17120E]"
            : "ml-auto bg-[#B8321F] text-[#F4E9D5]"
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isLight ? (
            <motion.span
              key="sun"
              initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.22 }}
              className="flex items-center justify-center"
            >
              <Sun size={14} strokeWidth={2.4} />
            </motion.span>
          ) : (
            <motion.span
              key="moon"
              initial={{ rotate: 90, opacity: 0, scale: 0.6 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: -90, opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.22 }}
              className="flex items-center justify-center"
            >
              <Moon size={14} strokeWidth={2.4} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Subtle text indicator */}
      <span
        className={`pointer-events-none absolute text-[9px] font-bold tracking-wider uppercase ${
          isLight ? "right-2 text-[#17120E]" : "left-2 text-[#E3A21A]"
        }`}
      >
        {isLight ? "Day" : "Ngt"}
      </span>
    </motion.button>
  );
}
