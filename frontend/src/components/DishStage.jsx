import { useState } from "react";
import { motion } from "framer-motion";
import PriceTag from "./PriceTag";

function SteamWisps() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-9 left-1/2 z-20 flex -translate-x-1/2 gap-3"
    >
      {[0, 0.7, 1.4].map((delay, i) => (
        <motion.svg
          key={i}
          width="16"
          height="42"
          viewBox="0 0 16 42"
          fill="none"
          initial={{ opacity: 0, y: 8 }}
          animate={{
            opacity: [0, 0.45, 0],
            y: [8, -22],
            x: [0, i % 2 === 0 ? 4 : -4, 0],
          }}
          transition={{
            duration: 3.1,
            repeat: Infinity,
            delay,
            ease: "easeInOut",
          }}
        >
          <path
            d="M8 40C3 31 13 22 8 13C5 7 8 3 8 2"
            stroke="#F4E9D5"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </motion.svg>
      ))}
    </div>
  );
}

function DishPhoto({ src, alt, name, round = false }) {
  const [missing, setMissing] = useState(false);
  const fileName = src.split("/").pop();

  if (missing) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-[#231A14] p-3 text-center ${
          round ? "rounded-full" : ""
        }`}
      >
        <span className="font-display text-sm text-[#E3A21A] sm:text-base">
          {name}
        </span>
        <span className="mt-1 text-[11px] text-[#F4E9D5]/70">
          /public/images/{fileName}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setMissing(true)}
      className={`h-full w-full object-cover ${round ? "rounded-full" : ""}`}
    />
  );
}

const SIDE_POSITIONS = [
  "lg:top-0 lg:left-0",
  "lg:bottom-4 lg:left-2",
  "lg:-top-2 lg:right-6",
];

export default function DishStage({
  dishes,
  centerId,
  onSelectDish,
  introDone,
  parallaxValues,
}) {
  const centerDish = dishes.find((d) => d.id === centerId) || dishes[0];
  const sideDishes = dishes.filter((d) => d.id !== centerDish.id);

  return (
    <div
      id="dish-stage"
      className="relative flex w-full flex-col items-center justify-center lg:min-h-[520px] lg:justify-end"
    >
      {/* Centre Focal Dish (large round overhead on wooden table, cropped right edge on desktop) */}
      <motion.div
        key={centerDish.id}
        layout
        style={{ x: parallaxValues.centerX, y: parallaxValues.centerY }}
        initial={{ opacity: 0, scale: 0.86, rotate: -12 }}
        animate={
          introDone
            ? { opacity: 1, scale: 1, rotate: 0 }
            : { opacity: 0, scale: 0.86, rotate: -12 }
        }
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 lg:translate-x-10"
      >
        {centerDish.hasSteam && <SteamWisps />}

        <div className="relative h-[270px] w-[270px] rounded-full border-4 border-[#E3A21A] bg-[#261A12] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.75)] sm:h-[340px] sm:w-[340px] lg:h-[400px] lg:w-[400px]">
          <div className="h-full w-full overflow-hidden rounded-full border-2 border-[#B8321F]">
            <DishPhoto
              src={centerDish.image}
              alt={centerDish.alt}
              name={centerDish.name}
              round
            />
          </div>

          {/* Tied paper price tag */}
          <div className="absolute -bottom-3 left-6 z-20 sm:left-10">
            <PriceTag name={centerDish.name} pricePkr={centerDish.pricePkr} />
          </div>
        </div>
      </motion.div>

      {/* Side Dishes: Desktop positioned around centre, Mobile swipeable row */}
      <div className="mt-10 flex w-full gap-4 overflow-x-auto pb-5 lg:mt-0 lg:block lg:overflow-visible lg:pb-0">
        {sideDishes.map((dish, idx) => (
          <motion.button
            key={dish.id}
            type="button"
            layout
            onClick={() => onSelectDish(dish.id)}
            aria-label={`Focus on ${dish.name}, PKR ${dish.pricePkr}`}
            style={{
              x: parallaxValues.sideX,
              y: parallaxValues.sideY,
            }}
            initial={{ opacity: 0, scale: 0.86, rotate: dish.angle }}
            animate={
              introDone
                ? { opacity: 1, scale: 1, rotate: dish.angle }
                : { opacity: 0, scale: 0.86, rotate: dish.angle }
            }
            whileHover={{ y: -6, scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            transition={{
              duration: 0.5,
              delay: introDone ? 0.25 + idx * 0.12 : 0,
            }}
            className={`group relative shrink-0 cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A21A] lg:absolute ${
              SIDE_POSITIONS[idx % SIDE_POSITIONS.length]
            } z-20`}
          >
            {dish.hasSteam && <SteamWisps />}

            <div className="relative h-[132px] w-[150px] border-2 border-[#E3A21A] bg-[#17120E] shadow-[5px_5px_0px_#0F6B63] sm:h-[150px] sm:w-[175px]">
              <DishPhoto src={dish.image} alt={dish.alt} name={dish.name} />
              <div className="absolute -bottom-3 left-2 z-20">
                <PriceTag name={dish.name} pricePkr={dish.pricePkr} compact />
              </div>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
