// What is missing from a flight form, or "" when it can be saved.
export function flightProblem(flight) {
  if (!flight.from_airport || !flight.to_airport) return "Choose both airports from the list.";
  if (flight.from_airport === flight.to_airport) return "The two airports are the same.";
  if (!flight.flight_date) return "Add the flight date.";
  return "";
}
