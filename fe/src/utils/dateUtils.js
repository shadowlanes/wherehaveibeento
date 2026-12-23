// Dates are plain strings: "2024-07-24" for the owner, "2024-07" for visitors.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const yearOf = (date) => Number(date.slice(0, 4));

function today() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const isUpcoming = (date) => date > today().slice(0, date.length);

export function formatDate(date) {
  const [year, month, day] = date.split("-").map(Number);
  return `${day ? `${day} ` : ""}${MONTHS[month - 1]} ${year}`;
}

function formatRange(start, end) {
  if (start === end) return formatDate(start);
  const [y1, m1, d1] = start.split("-").map(Number);
  const [y2, m2] = end.split("-").map(Number);
  if (y1 !== y2) return `${formatDate(start)} to ${formatDate(end)}`;
  if (m1 !== m2) return `${d1 ? `${d1} ` : ""}${MONTHS[m1 - 1]} to ${formatDate(end)}`;
  return `${d1} to ${formatDate(end)}`;
}

export function formatTrip(trip) {
  if (trip.stay_type !== "stay") return formatRange(trip.start, trip.end);
  const [from, to] = [yearOf(trip.start), yearOf(trip.end)];
  return from === to ? `Lived here in ${from}` : `Lived here, ${from} to ${to}`;
}

/** The day or month the latest of these trips ended. */
export const latestVisit = (trips) => trips.reduce((last, trip) => (trip.end > last ? trip.end : last), "");
