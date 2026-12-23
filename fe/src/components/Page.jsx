import { useIsDesktop } from "@/utils/useMediaQuery";

/** The frame around the map pages. It fills the window, so only the lists inside it scroll. */
export function Page({ children }) {
  const desktop = useIsDesktop();
  return <div className={`h-dvh flex flex-col ${desktop ? "min-h-[680px] px-10" : "px-5"}`}>{children}</div>;
}
