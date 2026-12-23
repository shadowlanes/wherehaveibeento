import { useCallback, useMemo, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CountryIcon } from "@/components/CountryIcon";
import { Globe } from "@/components/Globe";
import { CodeBox } from "@/components/SearchField";
import { Timeline } from "@/components/Timeline";
import { useAirports } from "@/utils/airports";
import { countryByCode } from "@/utils/countries";
import { formatDate, formatTrip, isUpcoming, yearOf } from "@/utils/dateUtils";

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const ROW = "border-t border-foreground flex items-center gap-3 min-h-16 px-2 py-2";

/**
 * The globe, list and timeline. Used by the owner's dashboard and by public profiles.
 * Without `actions` it is read-only.
 */
export function TravelView({ who, trips, flights, canShowFlights = true, actions }) {
  const [selected, setSelected] = useState(null);
  const [year, setYear] = useState(null); // null shows everything
  const [flat, setFlat] = useState(false);
  const [showFlights, setShowFlights] = useState(false);
  const airports = useAirports(showFlights);

  const thisYear = new Date().getFullYear();
  const upTo = useCallback((date) => !isUpcoming(date) && (year === null || yearOf(date) <= year), [year]);

  // One entry per visited country, latest visit first.
  const visitedCountries = useMemo(() => {
    const byCode = new Map();
    for (const trip of trips) {
      if (!upTo(trip.start) || !countryByCode.has(trip.country_code)) continue;
      const entry = byCode.get(trip.country_code) ?? { country: countryByCode.get(trip.country_code), trips: [] };
      entry.trips.push(trip);
      byCode.set(trip.country_code, entry);
    }
    return [...byCode.values()]
      .map((entry) => ({ ...entry, stay: entry.trips.some((trip) => trip.stay_type === "stay") }))
      .sort((a, b) => (latest(a) < latest(b) ? 1 : -1));
  }, [trips, upTo]);

  const visited = useMemo(
    () => new Map(visitedCountries.map(({ country, stay }) => [country.code, stay ? "stay" : "trip"])),
    [visitedCountries]
  );

  const upcoming = trips.filter((trip) => isUpcoming(trip.start) && countryByCode.has(trip.country_code));

  const years = useMemo(() => {
    const firstVisit = new Map();
    for (const trip of trips) {
      if (isUpcoming(trip.start)) continue;
      const first = yearOf(trip.start);
      firstVisit.set(trip.country_code, Math.min(first, firstVisit.get(trip.country_code) ?? first));
    }
    // Start at the first trip: a childhood home would add decades of empty years.
    const starts = trips.filter((trip) => trip.stay_type === "trip" && !isUpcoming(trip.start)).map((trip) => yearOf(trip.start));
    const start = Math.min(thisYear, ...starts);
    return Array.from({ length: thisYear - start + 1 }, (_, i) => ({
      year: start + i,
      added: [...firstVisit.values()].filter((first) => first === start + i).length,
    }));
  }, [trips, thisYear]);

  const shownFlights = useMemo(() => flights.filter((flight) => upTo(flight.date)), [flights, upTo]);
  const arcs = useMemo(() => {
    if (!showFlights || !airports) return [];
    return shownFlights
      .map((flight) => [airports.get(flight.from_airport), airports.get(flight.to_airport)])
      .filter(([from, to]) => from && to);
  }, [showFlights, airports, shownFlights]);

  const continents = new Set(visitedCountries.map(({ country }) => country.continent)).size;
  const picked = visitedCountries.find(({ country }) => country.code === selected);
  const changeYear = useCallback((next) => {
    setSelected(null);
    setYear(next);
  }, []);

  return (
    <main className="max-w-[1500px] mx-auto w-full flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)_auto] gap-x-8">
      <div className="order-2 lg:order-none pt-6 flex flex-col min-h-0">
        <h1 className="font-display font-extrabold text-5xl leading-[0.95] tracking-[-0.045em] text-balance">
          {who} been to {plural(visitedCountries.length, "country", "countries")}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {visitedCountries.length > 0 ? `Across ${plural(continents, "continent", "continents")}` : "Nothing on the map yet"}
          {year !== null && `, as of ${year}`}
        </p>

        <div className="mt-5 lg:flex-1 lg:min-h-0 lg:overflow-y-auto border-b border-foreground">
          {showFlights ? (
            <>
              {shownFlights.map((flight, index) => (
                <FlightRow key={flight.id ?? index} flight={flight} airports={airports} actions={actions} />
              ))}
              {!shownFlights.length && <p className={`${ROW} text-muted-foreground`}>No flights yet</p>}
            </>
          ) : (
            <>
              {year === null &&
                upcoming.map((trip) => <UpcomingRow key={trip.id} trip={trip} actions={actions} />)}
              {visitedCountries.map(({ country, trips: visits, stay }) => (
                <button
                  key={country.code}
                  type="button"
                  aria-pressed={country.code === selected}
                  onClick={() => setSelected(country.code === selected ? null : country.code)}
                  className={`${ROW} w-full text-left hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground ${country.code === selected ? "bg-muted" : ""}`}
                >
                  <CountryIcon code={country.code} stay={stay} />
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold">{country.name}</span>
                    <span className="block text-sm text-muted-foreground">
                      {visits.length === 1 ? formatTrip(visits[0]) : `${visits.length} visits, last in ${latest({ trips: visits }).slice(0, 4)}`}
                    </span>
                  </span>
                  <CodeBox>{country.code}</CodeBox>
                </button>
              ))}
              {!visitedCountries.length && !upcoming.length && actions && (
                <div className={ROW}>
                  <Button onClick={() => actions.addTrip()}>
                    <Plus /> Add your first trip
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
        {showFlights && actions && (
          <Button variant="outline" className="mt-4 self-start" onClick={() => actions.addFlight()}>
            <Plus /> Add flight
          </Button>
        )}
      </div>

      <div className="order-1 lg:order-none relative h-[350px] sm:h-[460px] lg:h-auto min-h-0">
        <Globe
          visited={visited}
          selected={picked ? selected : null}
          flights={arcs}
          flat={flat}
          inset={picked ? 360 : 0}
          onPick={setSelected}
          zoomable
          className="absolute inset-0 h-full w-full"
        />
        {picked && (
          <CountryPanel key={selected} entry={picked} actions={actions} onClose={() => setSelected(null)} />
        )}
      </div>

      <div className="order-1 lg:order-none lg:col-span-2 py-5 flex flex-wrap items-end gap-x-8 gap-y-4">
        <Timeline years={years} year={year} onYearChange={changeYear} />
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setFlat(!flat)}>
            {flat ? "Globe" : "Flat map"}
          </Button>
          {canShowFlights && (
            <Button
              variant="outline"
              aria-pressed={showFlights}
              className={showFlights ? "bg-foreground text-background" : ""}
              onClick={() => {
                setSelected(null);
                setShowFlights(!showFlights);
              }}
            >
              {showFlights ? "Hide flights" : "Show flights"}
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}

function latest({ trips }) {
  return trips.reduce((last, trip) => (trip.end > last ? trip.end : last), "");
}

function RowActions({ name, onEdit, onDelete }) {
  const style =
    "h-11 w-9 flex items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground";
  return (
    <span className="flex shrink-0">
      <button type="button" className={style} aria-label={`Edit ${name}`} onClick={onEdit}>
        <Pencil className="h-4 w-4" />
      </button>
      <button type="button" className={style} aria-label={`Delete ${name}`} onClick={onDelete}>
        <Trash2 className="h-4 w-4" />
      </button>
    </span>
  );
}

function UpcomingRow({ trip, actions }) {
  const { name } = countryByCode.get(trip.country_code);
  return (
    <div className={ROW}>
      <span className="flex-1 min-w-0">
        <span className="block font-semibold">{name}</span>
        <span className="block text-sm text-muted-foreground">Upcoming, {formatTrip(trip)}</span>
      </span>
      {actions && (
        <RowActions name={`trip to ${name}`} onEdit={() => actions.editTrip(trip)} onDelete={() => actions.deleteTrip(trip)} />
      )}
    </div>
  );
}

function FlightRow({ flight, airports, actions }) {
  const city = (code) => airports?.get(code)?.city ?? code;
  const route = `${city(flight.from_airport)} to ${city(flight.to_airport)}`;
  return (
    <div className={ROW}>
      <span className="flex-1 min-w-0">
        <span className="block font-semibold">{route}</span>
        <span className="block text-sm text-muted-foreground">
          {formatDate(flight.date)}
          {flight.flight_number && `, ${flight.flight_number}`}
        </span>
      </span>
      {actions && (
        <RowActions name={`flight ${route}`} onEdit={() => actions.editFlight(flight)} onDelete={() => actions.deleteFlight(flight)} />
      )}
    </div>
  );
}

function CountryPanel({ entry: { country, trips, stay }, actions, onClose }) {
  return (
    <aside
      aria-label={country.name}
      className="absolute z-10 right-0 bottom-0 lg:bottom-auto lg:top-6 w-full sm:w-[340px] max-h-full lg:max-h-[calc(100%-2rem)] overflow-y-auto bg-background border-2 border-foreground border-t-[6px] border-t-primary p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display font-extrabold text-3xl leading-none tracking-tight pt-1">{country.name}</h2>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="shrink-0 h-11 w-11 -mt-2 -mr-2 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-foreground"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <CountryIcon code={country.code} stay={stay} className="hidden sm:block h-36 w-36 mx-auto my-4" />
      <ul className="mt-3">
        {trips.map((trip, index) => (
          <li key={trip.id ?? index} className="border-t border-foreground py-2.5 flex items-center gap-2">
            <span className="flex-1 min-w-0">
              <span className="block font-semibold">{formatTrip(trip)}</span>
              {trip.places && <span className="block text-sm text-muted-foreground break-words">{trip.places}</span>}
            </span>
            {actions && (
              <RowActions
                name={`trip, ${formatTrip(trip)}`}
                onEdit={() => actions.editTrip(trip)}
                onDelete={() => actions.deleteTrip(trip)}
              />
            )}
          </li>
        ))}
      </ul>
      {actions && (
        <Button variant="secondary" className="w-full mt-2" onClick={() => actions.addTrip(country.code)}>
          Add another trip here
        </Button>
      )}
    </aside>
  );
}
