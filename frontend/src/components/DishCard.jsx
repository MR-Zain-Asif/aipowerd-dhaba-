import { useState } from "react";
import { motion } from "framer-motion";

function SteamWisps() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-10 left-1/2 z-20 flex -translate-x-1/2 gap-3"
    >
      {[0, 0.7, 1.3].map((delay, i) => (
        <motion.svg
          key={i}
          width="18"
          height="46"
          viewBox="0 0 18 46"
          fill="none"
          initial={{ opacity: 0, y: 8 }}
          animate={{
            opacity: [0, 0.45, 0],
            y: [10, -24],
            x: [0, i % 2 === 0 ? 4 : -4, 0],
          }}
          transition={{
            duration: 3.2,
            repeat: Infinity,
            delay,
            ease: "easeInOut",
          }}
        >
          <path
            d="M9 44C4 34 14 24 9 14C6 8 9 3 9 2"
            stroke="#F4E9D5"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </motion.svg>
      ))}
    </div>
  );
}

export default function DishCard({
  src,
  alt,
  name,
  pricePkr,
  isPrimary = false,
  hasSteam = false,
  className = "",
  initial,
  animate,
  transition,
  parallaxX,
  parallaxY,
}) {
  const [missing, setMissing] = useState(false);

  const fileName = src.split("/").pop();

  return (
    <motion.div
      style={{ x: parallaxX, y: parallaxY }}
      initial={initial}
      animate={animate}
      transition={transition}
      className={`group relative ${className}`}
    >
      {hasSteam && <SteamWisps />}

      <motion.div
        whileHover={{ y: -8 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        className={`relative overflow-visible border-2 border-[#E3A21A] bg-[#17120E] ${
          isPrimary
            ? "shadow-[10px_10px_0px_#B8321F]"
            : "shadow-[6px_6px_0px_#0F6B63]"
        }`}
      >
        <div
          className={`overflow-hidden ${
            isPrimary
              ? "h-[270px] w-[270px] sm:h-[340px] sm:w-[340px] lg:h-[380px] lg:w-[380px]"
              : "h-[130px] w-[145px] sm:h-[155px] sm:w-[175px]"
          }`}
        >
          {missing ? (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[#231B15] p-3 text-center">
              <span className="font-display text-base text-[#E3A21A]">
                {name}
              </span>
              <span className="mt-1 text-xs text-[#F4E9D5]/70">
                Missing: /public/images/{fileName}
              </span>
            </div>
          ) : (
            <img
              src={src}
              alt={alt}
              onError={() => setMissing(true)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          )}
        </div>

        {/* Hand-painted style signboard label */}
        <motion.div
          className="absolute -bottom-4 left-3 z-20 origin-top-left border-2 border-[#17120E] bg-[#F4E9D5] px-3 py-1 text-[#17120E] shadow-[3px_3px_0px_#17120E] transition-transform duration-300 group-hover:rotate-[-2deg]"
        >
          <span className="font-display block text-sm leading-tight sm:text-base">
            {name}
          </span>
          <span className="block text-xs font-bold tracking-wider text-[#B8321F]">
            PKR {pricePkr}
          </span>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
