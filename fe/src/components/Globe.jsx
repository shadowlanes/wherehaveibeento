import { useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlobeRenderer, MAX_ZOOM } from "@/utils/globeRenderer";

// Fades the map out at the edges, so a zoomed-in globe isn't cut off sharply.
const FADE = {
  maskImage:
    "linear-gradient(to right, transparent, #000 5%, #000 95%, transparent), linear-gradient(to bottom, transparent, #000 4%, #000 96%, transparent)",
  maskComposite: "intersect",
};

/**
 * With `spin` the globe turns by itself, starting from longitude `from`, and reports its
 * longitude to `onSpin`. It stays still for people who prefer reduced motion.
 *
 * With `zoomable` it can be zoomed with buttons, the mouse wheel or a pinch. `zoomClassName`
 * places the buttons in the nearest positioned parent. Set `fillsScreen` where the page can't
 * scroll, so that swiping up or down turns the globe too.
 */
export function Globe({ visited, selected = null, flights, flat = false, inset = 0, spin = false, from, onSpin, onPick, zoomable = false, zoomClassName, fillsScreen = false, className }) {
  const canvasRef = useRef(null);
  const globeRef = useRef(null);
  const dragRef = useRef(null);
  const pointersRef = useRef(new Map()); // Fingers (or the mouse) held down, by pointer id
  const [zoom, setZoom] = useState(1);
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
    globeRef.current.update({ visited, selected, flights: flights ?? [], flat, inset, spin, onSpin, onZoom: setZoom });
  }, [visited, selected, flights, flat, inset, spin, onSpin]);

  useEffect(() => {
    if (selected) globeRef.current.flyTo(selected);
    else globeRef.current.flyBack();
  }, [selected]);

  useEffect(() => {
    if (!zoomable) return;
    const canvas = canvasRef.current;
    const handleWheel = (event) => {
      // Let the wheel scroll pages that are taller than the window. A trackpad pinch sets ctrlKey.
      const page = document.documentElement;
      if (!event.ctrlKey && page.scrollHeight > page.clientHeight) return;
      event.preventDefault();
      const speed = event.ctrlKey ? 0.01 : 0.002;
      const box = canvas.getBoundingClientRect();
      const amount = Math.max(-120, Math.min(120, event.deltaY));
      globeRef.current.zoomAt(Math.exp(-amount * speed), event.clientX - box.left, event.clientY - box.top);
    };
    // Stops the page from scrolling along with a pinch.
    const handleTouch = (event) => event.touches.length > 1 && event.cancelable && event.preventDefault();
    // React's own listeners can't prevent scrolling.
    canvas.addEventListener("wheel", handleWheel, { passive: false });
    canvas.addEventListener("touchmove", handleTouch, { passive: false });
    return () => {
      canvas.removeEventListener("wheel", handleWheel);
      canvas.removeEventListener("touchmove", handleTouch);
    };
  }, [zoomable]);

  const place = (event) => {
    const box = canvasRef.current.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const at = (event) => {
    const { x, y } = place(event);
    return globeRef.current.countryAt(x, y);
  };
  const canPan = !flat || zoom > 1;
  const restCursor = canPan ? "grab" : "default";

  const handleDown = (event) => {
    const point = place(event);
    pointersRef.current.set(event.pointerId, point);
    // A second finger makes it a pinch, which never picks a country.
    dragRef.current = { start: point, moved: pointersRef.current.size > 1 };
    globeRef.current.held = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleMove = (event) => {
    const pointers = pointersRef.current;
    const last = pointers.get(event.pointerId);
    if (!last) {
      if (onPick) canvasRef.current.style.cursor = at(event) ? "pointer" : restCursor;
      return;
    }
    const point = place(event);
    const drag = dragRef.current;
    if (Math.hypot(point.x - drag.start.x, point.y - drag.start.y) > 5) drag.moved = true;
    if (!drag.moved) return;
    pointers.set(event.pointerId, point);
    // Each of two fingers moves the map by half, so it follows the point between them.
    globeRef.current.pan((point.x - last.x) / pointers.size, (point.y - last.y) / pointers.size);
    if (zoomable && pointers.size === 2) {
      const other = [...pointers].find(([id]) => id !== event.pointerId)[1];
      const gap = (from) => Math.max(20, Math.hypot(from.x - other.x, from.y - other.y));
      globeRef.current.zoomAt(gap(point) / gap(last), (point.x + other.x) / 2, (point.y + other.y) / 2);
    }
  };

  const release = (event) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size) return;
    dragRef.current = null;
    globeRef.current.held = false;
    globeRef.current.start();
  };

  const handleUp = (event) => {
    const drag = dragRef.current;
    release(event);
    if (!drag || drag.moved || !onPick) return;
    const code = at(event);
    if (code) onPick(code);
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`${flat ? "Map" : "Globe"} with ${visited.size} visited countries highlighted`}
        className={className}
        // Swiping up or down scrolls the page, until zooming in makes it move the map.
        style={{ ...FADE, cursor: restCursor, touchAction: fillsScreen || (zoom > 1 && zoomable) ? "none" : "pan-y" }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={release}
      />
      {zoomable && (
        <div role="group" aria-label="Zoom" className={`absolute flex flex-col ${zoomClassName}`}>
          <Button variant="outline" size="icon" aria-label="Zoom in" disabled={zoom >= MAX_ZOOM} onClick={() => globeRef.current.zoomBy(1.6)}>
            <Plus />
          </Button>
          <Button variant="outline" size="icon" className="-mt-0.5" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => globeRef.current.zoomBy(1 / 1.6)}>
            <Minus />
          </Button>
        </div>
      )}
    </>
  );
}
