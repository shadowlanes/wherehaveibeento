import { silhouette } from "@/utils/countries";

export function CountryIcon({ code, stay, className = "h-10 w-10" }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={`shrink-0 ${stay ? "text-foreground" : "text-primary"} ${className}`}>
      <path d={silhouette(code)} fill="currentColor" />
    </svg>
  );
}
