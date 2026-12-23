// Stores an old JSON travel history for the person who owns an email address.
// They receive it the next time they sign in with Google.
//
//   npm run import-history -- <dataset> <email>
//
// <dataset> is a file name in data/legacy, such as "sd".
import "dotenv/config";
import fs from "fs";
import path from "path";
import { prisma } from "../lib/prisma";
import { claimPendingImport } from "../lib/historyImport";
import { parseFlight, parseTrip } from "../lib/validation";


// The old files used these codes for Malé and Jakarta, but they belong to other airports.
const AIRPORT_FIXES: Record<string, string> = { VIA: "MLE", SGK: "CGK" };

interface LegacyFlight { tripDate: string; from: string; to: string; flight?: string }
interface LegacyCountry {
    code: string;
    visits: { startDate: string; endDate: string; stayType: string; places?: string }[];
}

function readLegacy<T>(file: string): T[] {
    const fullPath = path.join(process.cwd(), "data/legacy", file);
    return fs.existsSync(fullPath) ? JSON.parse(fs.readFileSync(fullPath, "utf8")) : [];
}

async function main() {
    const [dataset, rawEmail] = process.argv.slice(2);
    if (!dataset || !/^[\w-]+$/.test(dataset) || !rawEmail?.includes("@")) {
        throw new Error("Usage: npm run import-history -- <dataset> <email>");
    }
    const email = rawEmail.trim().toLowerCase();

    const trips = readLegacy<LegacyCountry>(`visits/${dataset}_countriesTravelled.json`).flatMap((country) =>
        country.visits.map((visit) => ({
            country_code: country.code,
            start_date: visit.startDate,
            end_date: visit.endDate,
            stay_type: visit.stayType,
            places: visit.places ?? null
        }))
    );
    const flights = readLegacy<LegacyFlight>(`flights/${dataset}.json`).map((flight) => ({
        flight_date: flight.tripDate,
        from_airport: AIRPORT_FIXES[flight.from] ?? flight.from,
        to_airport: AIRPORT_FIXES[flight.to] ?? flight.to,
        flight_number: flight.flight ?? null
    }));
    if (trips.length === 0 && flights.length === 0) throw new Error(`No history found for "${dataset}"`);

    // Fail now, not at sign-in, if anything is invalid.
    trips.forEach(parseTrip);
    flights.forEach(parseFlight);

    const existing = await prisma.pendingImport.findUnique({ where: { email } });
    if (existing?.claimedAt) throw new Error("This email has already received its history");
    await prisma.pendingImport.upsert({
        where: { email },
        create: { email, trips, flights },
        update: { trips, flights }
    });

    const user = await prisma.user.findUnique({ where: { email } });
    const claimed = user ? await claimPendingImport(user.id) : false;
    console.log(`${trips.length} trips and ${flights.length} flights ${claimed ? "added to the account" : "stored until their first sign-in"}`);
}

main()
    .catch((error) => {
        console.error(error instanceof Error ? error.message : error);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
