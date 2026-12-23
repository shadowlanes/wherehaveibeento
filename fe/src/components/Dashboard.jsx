import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeleteConfirmModal } from "@/components/DeleteConfirmModal";
import { FlightModal } from "@/components/FlightModal";
import { MobileHeader } from "@/components/MobileHeader";
import { Page } from "@/components/Page";
import { ShareModal } from "@/components/ShareModal";
import { Loading, Problem } from "@/components/Status";
import { TravelView } from "@/components/TravelView";
import { TripModal } from "@/components/TripModal";
import { Wordmark } from "@/components/Wordmark";
import { api } from "@/lib/api";
import { countryByCode } from "@/utils/countries";
import { useIsDesktop } from "@/utils/useMediaQuery";

const toTrip = ({ start_date, end_date, ...trip }) => ({ ...trip, start: start_date, end: end_date });
const toFlight = ({ flight_date, ...flight }) => ({ ...flight, date: flight_date });

async function loadAll() {
  const [trips, flights, profile] = await Promise.all([api("/trips"), api("/flights"), api("/user/profile")]);
  return { trips: trips.map(toTrip), flights: flights.map(toFlight), profile };
}

export function Dashboard({ user, onSignOut }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState(null); // { type, item }
  const desktop = useIsDesktop();

  const refresh = useCallback(async () => {
    setData(await loadAll());
    setError("");
  }, []);

  useEffect(() => {
    let active = true;
    loadAll().then(
      (loaded) => active && setData(loaded),
      (failure) => active && setError(failure.message)
    );
    return () => {
      active = false;
    };
  }, []);

  const actions = useMemo(
    () => ({
      addTrip: (country_code) => setModal({ type: "trip", item: country_code ? { country_code } : null }),
      editTrip: (item) => setModal({ type: "trip", item }),
      deleteTrip: (item) => setModal({ type: "deleteTrip", item }),
      addFlight: () => setModal({ type: "flight", item: null }),
      editFlight: (item) => setModal({ type: "flight", item }),
      deleteFlight: (item) => setModal({ type: "deleteFlight", item }),
    }),
    []
  );

  const saveTrip = async ({ id, ...body }, flights) => {
    const trip = await api(id ? `/trips/${id}` : "/trips", { method: id ? "PUT" : "POST", body });
    // The trip is safe by now, so a failed flight is reported without asking for the trip again.
    const results = await Promise.allSettled(
      flights.map((flight) => api("/flights", { method: "POST", body: { ...flight, tripId: trip.id } }))
    );
    setNotice(results.some((result) => result.status === "rejected") ? "Your trip was saved, but a flight wasn't. Add it again from Show flights." : "");
    await refresh();
  };

  const saveFlight = async ({ id, ...body }) => {
    await api(id ? `/flights/${id}` : "/flights", { method: id ? "PUT" : "POST", body });
    await refresh();
  };

  const saveProfile = async (body) => {
    const profile = await api("/user/profile", { method: "PUT", body });
    setData((current) => ({ ...current, profile }));
    return profile;
  };

  const remove = async (path) => {
    await api(path, { method: "DELETE" });
    await refresh();
  };

  if (!data && !error) return <Loading />;
  const closeModal = () => setModal(null);
  const share = () => setModal({ type: "share" });

  return (
    <Page>
      {desktop ? (
        <header className="max-w-[1500px] w-full mx-auto py-3.5 border-b-4 border-foreground flex items-center justify-between gap-4">
          <Wordmark />
          <div className="flex items-center gap-3">
            <button type="button" onClick={onSignOut} className="h-11 px-1 text-sm underline underline-offset-4">Sign out</button>
            {data && (
              <>
                <Button variant="outline" onClick={share}>Share</Button>
                <Button onClick={() => actions.addTrip()}><Plus /> Add trip</Button>
              </>
            )}
          </div>
        </header>
      ) : (
        <MobileHeader onShare={data && share} onAddTrip={data && (() => actions.addTrip())} onSignOut={onSignOut} />
      )}

      {notice && (
        <p role="alert" className="max-w-[1500px] w-full mx-auto mt-3 bg-muted px-3 py-2 text-sm font-semibold">{notice}</p>
      )}

      {data ? (
        <TravelView who="You’ve" trips={data.trips} flights={data.flights} actions={actions} />
      ) : (
        <Problem title="Your map didn’t load" message={error} onRetry={() => refresh().catch((failure) => setError(failure.message))} />
      )}

      {modal?.type === "trip" && <TripModal trip={modal.item} onClose={closeModal} onSave={saveTrip} />}
      {modal?.type === "flight" && <FlightModal flight={modal.item} onClose={closeModal} onSave={saveFlight} />}
      {modal?.type === "share" && <ShareModal profile={data.profile} userName={user.name} onClose={closeModal} onSave={saveProfile} />}
      {modal?.type === "deleteTrip" && (
        <DeleteConfirmModal
          title="Delete trip"
          description={`This removes your trip to ${countryByCode.get(modal.item.country_code)?.name}. Its flights stay in your list.`}
          onClose={closeModal}
          onConfirm={() => remove(`/trips/${modal.item.id}`)}
        />
      )}
      {modal?.type === "deleteFlight" && (
        <DeleteConfirmModal
          title="Delete flight"
          description={`This removes your flight from ${modal.item.from_airport} to ${modal.item.to_airport}.`}
          onClose={closeModal}
          onConfirm={() => remove(`/flights/${modal.item.id}`)}
        />
      )}
    </Page>
  );
}
