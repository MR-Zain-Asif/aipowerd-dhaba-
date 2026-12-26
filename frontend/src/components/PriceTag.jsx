import { motion } from "framer-motion";

export default function PriceTag({ name, pricePkr, compact = false }) {
  return (
    <motion.div
      whileHover={{ rotate: -2 }}
      className={`relative origin-top-left border-2 border-[#17120E] bg-[#F4E9D5] text-[#17120E] shadow-[3px_3px_0px_#17120E] ${
        compact ? "px-2.5 py-1" : "px-3.5 py-1.5"
      }`}
    >
      {/* Twine & brass eyelet */}
      <span
        aria-hidden="true"
        className="absolute -top-3 left-3 h-3 w-[2px] bg-[#E3A21A]"
      />
      <span
        aria-hidden="true"
        className="absolute top-1 left-2 h-2 w-2 rounded-full border border-[#17120E] bg-[#E3A21A]"
      />
      <div className="pl-3">
        <span
          className={`font-display block leading-tight ${
            compact ? "text-sm" : "text-base sm:text-lg"
          }`}
        >
          {name}
        </span>
        <span
          className={`block font-bold tracking-wider text-[#B8321F] ${
            compact ? "text-[11px]" : "text-xs sm:text-sm"
          }`}
        >
          PKR {pricePkr.toLocaleString()}
        </span>
      </div>
    </motion.div>
  );
}
