import { useLayoutEffect, useRef } from "react";
import { useMediaQuery } from "@/utils/useMediaQuery";

// Heights the sheet stops at: mostly map, half and half, or all list.
const STOPS = [
  { height: "min(132px, 40%)", label: "Show the list" },
  { height: "54%", label: "Show the whole list" },
  { height: "100%", label: "Show the map" },
];
export const HALF = 1;
const RED_EDGE = "border-t-[6px] border-t-primary";

/**
 * A map with a sheet over its lower part. The map takes the space above the sheet, down to half
 * the screen; beyond that the sheet covers it. On a phone held sideways they sit side by side.
 * `accent` gives the sheet a red top edge.
 */
export function Sheet({ map, stop, onStopChange, accent, children }) {
  const rootRef = useRef(null);
  const sheetRef = useRef(null);
  const dragRef = useRef(null);
  const sideways = useMediaQuery("(orientation: landscape) and (max-height: 500px)");

  // Set outside React, so that dragging doesn't redraw the list for every pixel.
  const setHeight = (height) => rootRef.current.style.setProperty("--sheet", height);
  useLayoutEffect(() => setHeight(STOPS[stop].height), [stop]);

  const handleDown = (event) => {
    dragRef.current = { y: event.clientY, height: sheetRef.current.offsetHeight, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.done) return;
    const up = drag.y - event.clientY;
    if (Math.abs(up) > 5) drag.moved = true;
    if (!drag.moved) return;
    rootRef.current.dataset.dragging = "";
    setHeight(`clamp(${STOPS[0].height}, ${drag.height + up}px, 100%)`);
  };

  const handleEnd = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.done) return;
    drag.done = true;
    if (!drag.moved) return;
    delete rootRef.current.dataset.dragging;
    const full = rootRef.current.offsetHeight;
    const gaps = [Math.min(132, full * 0.4), full * 0.54, full].map((height) => Math.abs(height - sheetRef.current.offsetHeight));
    let next = gaps.indexOf(Math.min(...gaps));
    // A short, clear drag moves it by one stop.
    const up = drag.y - event.clientY;
    if (next === stop && Math.abs(up) > 40) next = Math.max(0, Math.min(2, stop + Math.sign(up)));
    setHeight(STOPS[next].height);
    onStopChange(next);
  };

  const handleClick = () => {
    const dragged = dragRef.current?.moved;
    dragRef.current = null;
    if (!dragged) onStopChange((stop + 1) % STOPS.length);
  };

  if (sideways) {
    return (
      <main ref={rootRef} className="flex-1 min-h-0 -mx-5 flex">
        <div className="relative flex-1">{map}</div>
        <div className={`w-[46%] border-l-[3px] border-l-foreground pt-3 ${accent ? RED_EDGE : ""}`}>
          <div className="relative h-full">{children}</div>
        </div>
      </main>
    );
  }
  // Without the line at full height, where it would double the one under the header.
  const edge = accent ? RED_EDGE : `border-t-[3px] ${stop === STOPS.length - 1 ? "border-t-transparent" : "border-t-foreground"}`;
  const move = "transition-[height] duration-300 ease-out group-data-dragging:transition-none";
  return (
    <main ref={rootRef} className="group relative flex-1 min-h-0 -mx-5 overflow-hidden">
      <div className={`relative ${move}`} style={{ height: `calc(100% - min(var(--sheet), ${STOPS[HALF].height}))` }}>{map}</div>
      <div ref={sheetRef} className={`absolute inset-x-0 bottom-0 flex flex-col bg-background ${move} ${edge}`} style={{ height: "var(--sheet)" }}>
        <button
          type="button"
          aria-label={STOPS[stop].label}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleEnd}
          onPointerCancel={handleEnd}
          onClick={handleClick}
          className="shrink-0 h-9 w-full flex items-center justify-center touch-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground"
        >
          <span className="block h-1 w-11 bg-foreground" />
        </button>
        <div className="relative flex-1 min-h-0">{children}</div>
      </div>
    </main>
  );
}
