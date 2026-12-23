import countries from "../data/countries.json";
import airports from "../data/airports.json";

const COUNTRY_CODES = new Set(countries.map((country) => country.code));
const AIRPORT_CODES = new Set(airports);
const HANDLE_RE = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

export class ValidationError extends Error {}

type Body = Record<string, unknown>;

export function asBody(raw: unknown): Body {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        throw new ValidationError("Request body must be an object");
    }
    return raw as Body;
}

// Accepts only real calendar dates written as YYYY-MM-DD.
function parseDate(raw: unknown, field: string): Date {
    if (typeof raw === "string" && /^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(raw)) {
        const date = new Date(`${raw}T00:00:00.000Z`);
        if (!Number.isNaN(date.getTime()) && toDay(date) === raw) return date;
    }
    throw new ValidationError(`${field} must be a date like 2025-03-14`);
}

function optionalText(raw: unknown, field: string, max: number): string | null {
    if (raw === undefined || raw === null) return null;
    if (typeof raw !== "string" || raw.trim().length > max) {
        throw new ValidationError(`${field} must be text of at most ${max} characters`);
    }
    return raw.trim() || null;
}

function parseAirport(raw: unknown, field: string): string {
    const code = typeof raw === "string" ? raw.trim().toUpperCase() : "";
    if (!AIRPORT_CODES.has(code)) throw new ValidationError(`${field} must be a known airport code`);
    return code;
}

export function toDay(date: Date): string {
    return date.toISOString().slice(0, 10);
}

export function parseTrip(body: Body) {
    const country_code = typeof body.country_code === "string" ? body.country_code.toUpperCase() : "";
    if (!COUNTRY_CODES.has(country_code)) throw new ValidationError("country_code must be a known country");

    const start_date = parseDate(body.start_date, "start_date");
    const end_date = parseDate(body.end_date, "end_date");
    if (end_date < start_date) throw new ValidationError("end_date is before start_date");

    const stay_type = body.stay_type ?? "trip";
    if (stay_type !== "trip" && stay_type !== "stay") throw new ValidationError("stay_type must be trip or stay");

    return { country_code, start_date, end_date, stay_type, places: optionalText(body.places, "places", 200) };
}

export function parseFlight(body: Body) {
    const from_airport = parseAirport(body.from_airport, "from_airport");
    const to_airport = parseAirport(body.to_airport, "to_airport");
    if (from_airport === to_airport) throw new ValidationError("from_airport and to_airport must be different");

    const tripId = body.tripId ?? null;
    if (tripId !== null && typeof tripId !== "string") throw new ValidationError("tripId must be text");

    return {
        from_airport,
        to_airport,
        tripId,
        flight_date: parseDate(body.flight_date, "flight_date"),
        flight_number: optionalText(body.flight_number, "flight_number", 10)?.toUpperCase() ?? null,
    };
}

export function parseProfile(body: Body) {
    const { is_public, show_flights } = body;
    if (typeof is_public !== "boolean" || typeof show_flights !== "boolean") {
        throw new ValidationError("is_public and show_flights must be true or false");
    }
    const handle = optionalText(body.handle, "handle", 30)?.toLowerCase() ?? null;
    if (handle !== null && !HANDLE_RE.test(handle)) {
        throw new ValidationError("Use 3 to 30 letters, numbers or dashes for your link");
    }
    if (is_public && !handle) throw new ValidationError("Choose a link before making your profile public");
    return { handle, is_public, show_flights };
}
