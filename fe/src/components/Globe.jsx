import { useEffect, useRef } from "react";
import { GlobeRenderer } from "@/utils/globeRenderer";

// Fades the map out at the edges, so a zoomed-in globe isn't cut off sharply.
const FADE = {
  maskImage:
    "linear-gradient(to right, transparent, #000 5%, #000 95%, transparent), linear-gradient(to bottom, transparent, #000 4%, #000 96%, transparent)",
  maskComposite: "intersect",
};

/**
 * With `spin` the globe turns by itself, starting from longitude `from`, and reports its
 * longitude to `onSpin`. It stays still for people who prefer reduced motion.
 */
export function Globe({ visited, selected = null, flights, flat = false, inset = 0, spin = false, from, onSpin, onPick, className }) {
  const canvasRef = useRef(null);
  const globeRef = useRef(null);
  const dragRef = useRef(null);
  const fromRef = useRef(from);

  useEffect(() => {
    const globe = new GlobeRenderer(canvasRef.current, fromRef.current);
    globeRef.current = globe;
    const observer = new ResizeObserver(() => globe.resize());
    observer.observe(canvasRef.current);
    const watcher = new IntersectionObserver(([entry]) => {
      globe.onScreen = entry.isIntersecting;
      globe.start();
    });
    watcher.observe(canvasRef.current);
    return () => {
      watcher.disconnect();
      observer.disconnect();
      globe.destroy();
    };
  }, []);

  useEffect(() => {
    globeRef.current.update({ visited, selected, flights: flights ?? [], flat, inset, spin, onSpin });
  }, [visited, selected, flights, flat, inset, spin, onSpin]);

  useEffect(() => {
    if (selected) globeRef.current.flyTo(selected);
    else globeRef.current.zoomOut();
  }, [selected]);

  const at = (event) => {
    const box = canvasRef.current.getBoundingClientRect();
    return globeRef.current.countryAt(event.clientX - box.left, event.clientY - box.top);
  };

  const handleDown = (event) => {
    const { lng, lat } = globeRef.current.view;
    dragRef.current = { x: event.clientX, y: event.clientY, lng, lat, moved: false };
    globeRef.current.held = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleMove = (event) => {
    const drag = dragRef.current;
    if (!drag) {
      if (onPick) canvasRef.current.style.cursor = at(event) ? "pointer" : flat ? "default" : "grab";
      return;
    }
    const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    if (drag.moved && !flat) globeRef.current.rotate(drag.lng - dx * 0.25, drag.lat + dy * 0.25);
  };

  const release = () => {
    dragRef.current = null;
    globeRef.current.held = false;
    globeRef.current.start();
  };

  const handleUp = (event) => {
    const drag = dragRef.current;
    release();
    if (!drag || drag.moved || !onPick) return;
    const code = at(event);
    if (code) onPick(code);
  };

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`${flat ? "Map" : "Globe"} with ${visited.size} visited countries highlighted`}
      className={className}
      style={{ ...FADE, cursor: flat ? "default" : "grab", touchAction: "pan-y" }}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={release}
    />
  );
}
