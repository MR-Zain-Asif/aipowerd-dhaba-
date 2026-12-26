import { EXTRA_DISHES, STAGE_DISHES } from "../data/dishes";

export default function TodayStrip() {
  const allDishes = [...STAGE_DISHES, ...EXTRA_DISHES];

  return (
    <div
      aria-label="Aaj ka Special dishes"
      className="worn-wood marquee-wrapper relative z-20 w-full overflow-hidden border-t-2 border-b-2 border-[#E3A21A] py-3"
    >
      <div className="flex items-center">
        <div className="z-10 shrink-0 border-r-2 border-[#E3A21A] bg-[#B8321F] px-4 py-1 text-xs font-bold tracking-[0.18em] text-[#F4E9D5] uppercase sm:px-6 sm:text-sm">
          Aaj ka Special
        </div>

        <div className="flex-1 overflow-hidden">
          <div className="marquee-track gap-10 px-6 text-sm font-semibold tracking-wide text-[#F4E9D5]">
            {[...allDishes, ...allDishes].map((dish, idx) => (
              <span
                key={`${dish.id}-${idx}`}
                className="inline-flex shrink-0 items-center gap-3 whitespace-nowrap"
              >
                <span>{dish.name}</span>
                <span className="font-bold text-[#E3A21A]">
                  PKR {dish.pricePkr.toLocaleString()}
                </span>
                <span aria-hidden="true" className="text-[#0F6B63]">
                  &diams;
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
