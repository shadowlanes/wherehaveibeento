import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Loading, Problem } from "@/components/Status";
import { TravelView } from "@/components/TravelView";
import { Wordmark } from "@/components/Wordmark";
import { api } from "@/lib/api";

export function PublicProfile({ handle }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    api(`/public/${encodeURIComponent(handle)}`).then(
      (loaded) => {
        if (!active) return;
        document.title = `${loaded.handle}'s travels - travelog`;
        setProfile(loaded);
      },
      (failure) => active && setError(failure)
    );
    return () => {
      active = false;
    };
  }, [handle]);

  const trips = useMemo(
    () => (profile?.trips ?? []).map(({ start_month, end_month, ...trip }) => ({ ...trip, start: start_month, end: end_month })),
    [profile]
  );
  const flights = useMemo(
    () => (profile?.flights ?? []).map(({ flight_month, ...flight }) => ({ ...flight, date: flight_month })),
    [profile]
  );

  if (!profile && !error) return <Loading />;
  return (
    <div className="min-h-dvh lg:h-dvh lg:min-h-[680px] flex flex-col px-5 sm:px-10">
      <header className="max-w-[1500px] w-full mx-auto py-3.5 border-b-4 border-foreground flex items-center justify-between gap-4">
        <Wordmark />
        <Button asChild><a href="/">Make your own</a></Button>
      </header>
      {profile ? (
        <TravelView who={`${profile.handle} has`} trips={trips} flights={flights} canShowFlights={profile.show_flights} />
      ) : error.status === 404 ? (
        <Problem title="No public map here" message="The link may be wrong, or its owner may have made it private." />
      ) : (
        <Problem title="This map didn’t load" message={error.message} onRetry={() => window.location.reload()} />
      )}
    </div>
  );
}
