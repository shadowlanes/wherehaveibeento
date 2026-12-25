import "dotenv/config";

import express from "express";
import cors from "cors";
import { fromNodeHeaders, toNodeHandler } from "better-auth/node";
import { Prisma, type Flight, type Trip } from "./generated/prisma/client";
import { auth } from "./lib/auth";
import { logger, logRequests } from "./lib/logger";
import { prisma } from "./lib/prisma";
import { asBody, parseFlight, parseProfile, parseTrip, toDay, ValidationError } from "./lib/validation";

// Log a crash as one JSON line, then exit so the container restarts.
process.on("uncaughtException", (error) => {
    logger.fatal({ err: error }, "Server crashed");
    process.exit(1);
});

const app = express();
const port = Number(process.env.PORT) || 3001;

app.use(logRequests);

app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:8100",
    credentials: true
}));

// Better Auth handler. It reads the raw request body, so it comes before express.json().
app.use("/api/auth", toNodeHandler(auth));

app.use(express.json());

// Healthcheck endpoint
app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Helper function to get authenticated user
async function getAuthenticatedUser(req: Req) {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    return session?.user || null;
}

type Req = express.Request<Record<string, string>>;
type UserHandler = (req: Req, res: express.Response, userId: string) => Promise<unknown>;

const signedIn = (handler: UserHandler) => async (req: Req, res: express.Response) => {
    const user = await getAuthenticatedUser(req);
    if (!user) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    return handler(req, res, user.id);
};

const tripJson = (trip: Trip) => ({
    id: trip.id,
    country_code: trip.country_code,
    start_date: toDay(trip.start_date),
    end_date: toDay(trip.end_date),
    places: trip.places,
    stay_type: trip.stay_type
});

const flightJson = (flight: Flight) => ({
    id: flight.id,
    tripId: flight.tripId,
    flight_date: toDay(flight.flight_date),
    from_airport: flight.from_airport,
    to_airport: flight.to_airport,
    flight_number: flight.flight_number
});

// A flight may only be linked to one of the user's own trips.
async function checkTripOwner(tripId: string | null, userId: string) {
    if (tripId && !(await prisma.trip.findFirst({ where: { id: tripId, userId } }))) {
        throw new ValidationError("Trip not found");
    }
}

// GET /api/trips - Get all trips for authenticated user
app.get("/api/trips", signedIn(async (req, res, userId) => {
    const trips = await prisma.trip.findMany({ where: { userId }, orderBy: { start_date: "desc" } });
    res.json(trips.map(tripJson));
}));

// POST /api/trips - Create a trip
app.post("/api/trips", signedIn(async (req, res, userId) => {
    const trip = await prisma.trip.create({ data: { ...parseTrip(asBody(req.body)), userId } });
    res.status(201).json(tripJson(trip));
}));

// PUT /api/trips/:id - Update a trip
app.put("/api/trips/:id", signedIn(async (req, res, userId) => {
    const { id } = req.params;
    const data = parseTrip(asBody(req.body));
    const { count } = await prisma.trip.updateMany({ where: { id, userId }, data });
    if (count === 0) {
        return res.status(404).json({ error: "Trip not found" });
    }
    res.json(tripJson(await prisma.trip.findUniqueOrThrow({ where: { id } })));
}));

// DELETE /api/trips/:id - Delete a trip. Its flights are kept.
app.delete("/api/trips/:id", signedIn(async (req, res, userId) => {
    const { count } = await prisma.trip.deleteMany({ where: { id: req.params.id, userId } });
    if (count === 0) {
        return res.status(404).json({ error: "Trip not found" });
    }
    res.status(204).send();
}));

// GET /api/flights - Get all flights for authenticated user
app.get("/api/flights", signedIn(async (req, res, userId) => {
    const flights = await prisma.flight.findMany({ where: { userId }, orderBy: { flight_date: "desc" } });
    res.json(flights.map(flightJson));
}));

// POST /api/flights - Create a flight
app.post("/api/flights", signedIn(async (req, res, userId) => {
    const data = parseFlight(asBody(req.body));
    await checkTripOwner(data.tripId, userId);
    const flight = await prisma.flight.create({ data: { ...data, userId } });
    res.status(201).json(flightJson(flight));
}));

// PUT /api/flights/:id - Update a flight
app.put("/api/flights/:id", signedIn(async (req, res, userId) => {
    const { id } = req.params;
    const data = parseFlight(asBody(req.body));
    await checkTripOwner(data.tripId, userId);
    const { count } = await prisma.flight.updateMany({ where: { id, userId }, data });
    if (count === 0) {
        return res.status(404).json({ error: "Flight not found" });
    }
    res.json(flightJson(await prisma.flight.findUniqueOrThrow({ where: { id } })));
}));

// DELETE /api/flights/:id - Delete a flight
app.delete("/api/flights/:id", signedIn(async (req, res, userId) => {
    const { count } = await prisma.flight.deleteMany({ where: { id: req.params.id, userId } });
    if (count === 0) {
        return res.status(404).json({ error: "Flight not found" });
    }
    res.status(204).send();
}));

const profileSelect = { handle: true, is_public: true, show_flights: true };

// GET /api/user/profile - Get the user's sharing settings
app.get("/api/user/profile", signedIn(async (req, res, userId) => {
    res.json(await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: profileSelect }));
}));

// PUT /api/user/profile - Update the user's sharing settings
app.put("/api/user/profile", signedIn(async (req, res, userId) => {
    const data = parseProfile(asBody(req.body));
    try {
        res.json(await prisma.user.update({ where: { id: userId }, data, select: profileSelect }));
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            return res.status(409).json({ error: "That link is taken. Try another." });
        }
        throw error;
    }
}));

// GET /api/public/:handle - Read-only view of a public profile.
// Visitors get months, never exact dates, and no email, name or record ids.
// Upcoming travel is left out, since it shows when someone will be away.
app.get("/api/public/:handle", async (req: Req, res) => {
    const now = new Date();
    const user = await prisma.user.findFirst({
        where: { handle: req.params.handle.toLowerCase(), is_public: true },
        include: {
            trips: { where: { start_date: { lte: now } }, orderBy: { start_date: "desc" } },
            flights: { where: { flight_date: { lte: now } }, orderBy: { flight_date: "desc" } }
        }
    });
    // Private and unknown handles look the same.
    if (!user) {
        return res.status(404).json({ error: "Profile not found" });
    }

    const month = (date: Date) => toDay(date).slice(0, 7);
    res.json({
        handle: user.handle,
        show_flights: user.show_flights,
        trips: user.trips.map((trip) => ({
            country_code: trip.country_code,
            start_month: month(trip.start_date),
            end_month: month(trip.end_date),
            places: trip.places,
            stay_type: trip.stay_type
        })),
        flights: user.show_flights
            ? user.flights.map((flight) => ({
                flight_month: month(flight.flight_date),
                from_airport: flight.from_airport,
                to_airport: flight.to_airport
            }))
            : []
    });
});

app.use(((error, req, res, next) => {
    if (error instanceof ValidationError) {
        res.locals.reason = error.message;
        return res.status(400).json({ error: error.message });
    }
    if (error?.type === "entity.parse.failed") {
        res.locals.reason = "Request body is not valid JSON";
        return res.status(400).json({ error: "Request body is not valid JSON" });
    }
    res.locals.err = error; // logged with the request
    res.status(500).json({ error: "Internal server error" });
}) as express.ErrorRequestHandler);

app.listen(port, "0.0.0.0", (error) => {
    if (error) throw error;
    logger.info({ port }, "Server running");
});
