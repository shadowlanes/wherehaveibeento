import { landmarks } from "@/data/landmarks";
import { cn } from "@/lib/utils";

/** A light drawing of the country's best-known sight. Shows nothing for countries without one. */
export function Landmark({ code, className = "" }) {
  const landmark = landmarks[code];
  if (!landmark) return null;
  return (
    <svg
      viewBox="0 -10 320 250"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      data-landmark={landmark.name}
      className={cn("landmark pointer-events-none text-[#DEDEDE]", className)}
      dangerouslySetInnerHTML={{ __html: landmark.art }}
    />
  );
}
