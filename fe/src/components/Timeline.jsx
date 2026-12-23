import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/** Year bars that show new countries. `year` is null for "all years". `autoPlay` starts it from `year`. `compact` makes it shorter. */
export function Timeline({ years, year, onYearChange, autoPlay = false, compact = false }) {
  const [playing, setPlaying] = useState(autoPlay);
  const last = years.at(-1).year;
  const current = year ?? last;
  const barsRef = useRef(null);

  // On narrow screens the years scroll: keep the current one in view.
  useEffect(() => {
    const bars = barsRef.current;
    const observer = new ResizeObserver(() => {
      const button = bars.querySelector("[aria-pressed=true]");
      if (button) bars.scrollLeft = button.offsetLeft - bars.offsetLeft - bars.clientWidth / 2;
    });
    observer.observe(bars);
    return () => observer.disconnect();
  }, [current]);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (current + 1 >= last) {
        setPlaying(false);
        onYearChange(null);
      } else onYearChange(current + 1);
    }, 1100);
    return () => clearTimeout(timer);
  }, [playing, current, last, onYearChange]);

  const toggle = () => {
    if (!playing) onYearChange(years[0].year === last ? null : years[0].year);
    setPlaying(!playing);
  };

  const tallest = Math.max(1, ...years.map((item) => item.added));
  return (
    <div className="flex items-end gap-5 min-w-0 flex-[1_1_320px]">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause" : "Play your travels year by year"}
        className={`shrink-0 ${compact ? "h-12 w-12" : "h-14 w-14"} bg-primary text-primary-foreground flex items-center justify-center hover:bg-[#A3000B] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground`}
      >
        {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
      </button>
      <div ref={barsRef} role="group" aria-label="Show the map as of a year" className="flex flex-1 min-w-0 overflow-x-auto [scrollbar-width:thin]">
        {years.map((item) => (
          <button
            key={item.year}
            type="button"
            aria-pressed={item.year === current}
            aria-label={`${item.year}, ${item.added} new ${item.added === 1 ? "country" : "countries"}`}
            onClick={() => {
              setPlaying(false);
              onYearChange(item.year === last ? null : item.year);
            }}
            className={`flex-1 min-w-9 ${compact ? "h-16" : "h-24"} flex flex-col justify-end items-center gap-2 pb-1 text-xs sm:text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground ${item.year === current ? "font-bold" : "text-muted-foreground"}`}
          >
            <span
              className={`block w-[85%] max-w-14 transition-colors ${item.year <= current ? "bg-primary" : "bg-[#D6D6D6]"}`}
              style={{ height: 3 + (item.added / tallest) * (compact ? 30 : 56) }}
            />
            {item.year}
          </button>
        ))}
      </div>
    </div>
  );
}
