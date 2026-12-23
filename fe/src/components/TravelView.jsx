import { DesktopView } from "@/components/DesktopView";
import { MobileView } from "@/components/MobileView";
import { useIsDesktop } from "@/utils/useMediaQuery";
import { useTravels } from "@/utils/useTravels";

/**
 * The globe, list and timeline. Used by the owner's dashboard and by public profiles.
 * Without `actions` it is read-only. The two layouts share everything but their arrangement,
 * so what is selected survives turning or resizing the screen.
 */
export function TravelView({ who, trips, flights, canShowFlights = true, actions }) {
  const travels = useTravels({ who, trips, flights });
  const Layout = useIsDesktop() ? DesktopView : MobileView;
  return <Layout travels={travels} canShowFlights={canShowFlights} actions={actions} />;
}
