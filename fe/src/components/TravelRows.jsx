import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CountryIcon } from "@/components/CountryIcon";
import { CodeBox } from "@/components/SearchField";
import { countryByCode } from "@/utils/countries";
import { formatDate, formatTrip, latestVisit } from "@/utils/dateUtils";

const ROW = "border-t border-foreground flex items-center gap-3 min-h-16 px-2 py-2";

/** The rows under the heading: flights when they are shown, otherwise countries. */
export function TravelList({ travels, actions }) {
  const { visitedCountries, upcoming, picked, setSelected, showFlights, shownFlights, airports } = travels;
  if (showFlights) {
    return (
      <>
        {shownFlights.map((flight, index) => (
          <FlightRow key={flight.id ?? index} flight={flight} airports={airports} actions={actions} />
        ))}
        {!shownFlights.length && <p className={`${ROW} text-muted-foreground`}>No flights yet</p>}
      </>
    );
  }
  return (
    <>
      {upcoming.map((trip) => <UpcomingRow key={trip.id} trip={trip} actions={actions} />)}
      {visitedCountries.map((entry) => (
        <CountryRow
          key={entry.country.code}
          entry={entry}
          selected={entry === picked}
          onClick={() => setSelected(entry === picked ? null : entry.country.code)}
        />
      ))}
      {!visitedCountries.length && !upcoming.length && actions && (
        <div className={ROW}>
          <Button onClick={() => actions.addTrip()}>
            <Plus /> Add your first trip
          </Button>
        </div>
      )}
    </>
  );
}

/** A country's trips, with buttons to change them. `seeThrough` lets a landmark behind them show through the button. */
export function CountryTrips({ entry: { country, trips }, actions, seeThrough }) {
  return (
    <>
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
        <Button
          variant="secondary"
          className={`w-full mt-2 ${seeThrough ? "bg-foreground/5 hover:bg-foreground/10" : ""}`}
          onClick={() => actions.addTrip(country.code)}
        >
          Add another trip here
        </Button>
      )}
    </>
  );
}

function CountryRow({ entry: { country, trips, stay }, selected, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`${ROW} w-full text-left hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground ${selected ? "bg-muted" : ""}`}
    >
      <CountryIcon code={country.code} stay={stay} />
      <span className="flex-1 min-w-0">
        <span className="block font-semibold">{country.name}</span>
        <span className="block text-sm text-muted-foreground">
          {trips.length === 1 ? formatTrip(trips[0]) : `${trips.length} visits, last in ${latestVisit(trips).slice(0, 4)}`}
        </span>
      </span>
      <CodeBox>{country.code}</CodeBox>
    </button>
  );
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
