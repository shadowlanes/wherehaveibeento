import { useEffect, useState } from "react";

let loading;

// The airport list is large, so it is only fetched once flights are used.
function loadAirports() {
  loading ??= import("@/data/airports.json").then(
    ({ default: data }) =>
      new Map(
        Object.entries(data).map(([code, [city, name, country, lat, lng]]) => [code, { code, city, name, country, lat, lng }])
      ),
    (error) => {
      loading = undefined;
      throw error;
    }
  );
  return loading;
}

export function useAirports(needed) {
  const [airports, setAirports] = useState(null);
  useEffect(() => {
    if (!needed) return;
    let active = true;
    loadAirports().then((map) => active && setAirports(map)).catch(() => {});
    return () => {
      active = false;
    };
  }, [needed]);
  return airports;
}
