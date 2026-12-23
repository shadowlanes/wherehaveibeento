import { useCallback, useMemo, useState } from "react";
import { useAirports } from "@/utils/airports";
import { countryByCode } from "@/utils/countries";
import { isUpcoming, latestVisit, yearOf } from "@/utils/dateUtils";

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/** What the map, list and timeline show, and what is selected. Shared by the desktop and mobile layouts. */
export function useTravels({ who, trips, flights }) {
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
      .sort((a, b) => (latestVisit(a.trips) < latestVisit(b.trips) ? 1 : -1));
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
  const summary = visitedCountries.length ? `Across ${plural(continents, "continent", "continents")}` : "Nothing on the map yet";
  const picked = visitedCountries.find(({ country }) => country.code === selected);
  const changeYear = useCallback((next) => {
    setSelected(null);
    setYear(next);
  }, []);

  return {
    title: `${who} been to ${plural(visitedCountries.length, "country", "countries")}`,
    summary: year === null ? summary : `${summary}, as of ${year}`,
    visited,
    visitedCountries,
    upcoming: year === null ? upcoming : [],
    picked,
    setSelected,
    years,
    year,
    changeYear,
    flat,
    toggleFlat: () => setFlat(!flat),
    showFlights,
    toggleFlights: () => {
      setSelected(null);
      setShowFlights(!showFlights);
    },
    shownFlights,
    arcs,
    airports,
  };
}
