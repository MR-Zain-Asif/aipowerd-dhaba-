import { motion, useMotionValue, useTransform } from "framer-motion";

export default function HangingBulb({ isOn, onToggle }) {
  const dragY = useMotionValue(0);
  const cordStretch = useTransform(dragY, [0, 40], [56, 96]);

  function handleDragEnd(_, info) {
    if (info.offset.y > 18) {
      onToggle();
    }
  }

  return (
    <div className="pointer-events-none fixed top-16 right-4 z-30 flex flex-col items-center sm:right-10">
      {/* Braided hanging cord */}
      <motion.div
        style={{ height: cordStretch }}
        className="w-[2.5px] bg-[#5C4634]"
      />

      {/* Pullable Edison Filament Bulb */}
      <motion.button
        type="button"
        drag="y"
        dragConstraints={{ top: 0, bottom: 38 }}
        dragElastic={0.18}
        dragSnapToOrigin
        style={{ y: dragY }}
        onDragEnd={handleDragEnd}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        aria-label={isOn ? "Pull bulb cord to dim light" : "Pull bulb cord to turn on light"}
        title={isOn ? "Pull down or click to dim" : "Pull down or click to turn on"}
        className="pointer-events-auto relative cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A21A]"
      >
        {/* Warm radial glow when ON */}
        <motion.div
          aria-hidden="true"
          animate={{
            opacity: isOn ? [0.75, 0.92, 0.8, 0.95, 0.75] : 0,
            scale: isOn ? [1, 1.05, 0.98, 1.03, 1] : 0.6,
          }}
          transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute top-7 left-1/2 -z-10 h-32 w-32 -translate-x-1/2 rounded-full bg-[#E3A21A]/45 blur-2xl"
        />

        {/* Detailed SVG Edison Bulb */}
        <svg
          width="48"
          height="74"
          viewBox="0 0 48 74"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
        >
          {/* Brass socket cap */}
          <rect x="16" y="2" width="16" height="6" rx="2" fill="#8C6D32" stroke="#17120E" strokeWidth="1.5" />
          <rect x="14" y="8" width="20" height="10" rx="2" fill="#B89040" stroke="#17120E" strokeWidth="1.5" />
          <line x1="15" y1="11" x2="33" y2="11" stroke="#5C461A" strokeWidth="1.2" />
          <line x1="15" y1="14.5" x2="33" y2="14.5" stroke="#5C461A" strokeWidth="1.2" />

          {/* Glass envelope */}
          <path
            d="M15 18C15 22 7 28 7 41C7 53 14.5 64 24 64C33.5 64 41 53 41 41C41 28 33 22 33 18H15Z"
            fill={isOn ? "rgba(255, 214, 120, 0.34)" : "rgba(45, 36, 28, 0.65)"}
            stroke={isOn ? "#E3A21A" : "#6E5A48"}
            strokeWidth="1.8"
          />

          {/* Glass highlight reflection */}
          <path
            d="M13 33C11.5 38 11.5 45 14 51"
            stroke="rgba(244, 233, 213, 0.45)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Internal glass stem & tungsten filament */}
          <line x1="20" y1="20" x2="19" y2="42" stroke="#8C7A68" strokeWidth="1.2" />
          <line x1="28" y1="20" x2="29" y2="42" stroke="#8C7A68" strokeWidth="1.2" />
          <path
            d="M19 42L21.5 36L24 43L26.5 36L29 42"
            stroke={isOn ? "#FFE28A" : "#5A493A"}
            strokeWidth={isOn ? "2.4" : "1.5"}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Subtle pull cue */}
        <span className="mt-0.5 block text-center text-[9px] font-bold tracking-[0.16em] text-[#E3A21A]/85 uppercase">
          {isOn ? "Pull / Off" : "Pull / On"}
        </span>
      </motion.button>
    </div>
  );
}
