// Runs the built server against the database in DATABASE_URL, which must be a throwaway one:
//   DATABASE_URL=... npm run build && npm run migrate && npm test
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import { after, before, test } from "node:test";
import prismaModule from "../dist/lib/prisma.js";

const url = new URL(process.env.DATABASE_URL ?? "postgresql://missing");
if (!["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("Tests only run against a local DATABASE_URL");

const PORT = "3911";
const API = `http://localhost:${PORT}/api`;
const env = { ...process.env, PORT, BETTER_AUTH_URL: `http://localhost:${PORT}`, FRONTEND_URL: "http://localhost:8100",
    BETTER_AUTH_SECRET: crypto.randomBytes(32).toString("hex"), GOOGLE_CLIENT_ID: "test", GOOGLE_CLIENT_SECRET: "test" };
const { prisma } = prismaModule;
const run = crypto.randomBytes(4).toString("hex");
let server;
let serverLog = "";
const parseLog = (text) => text.trim().split("\n").map((line) => JSON.parse(line)); // throws on a line that is not JSON

async function makeUser(name, emailVerified = true) {
    const now = new Date();
    const id = `${run}-${name}`;
    const token = crypto.randomBytes(24).toString("hex");
    await prisma.user.create({ data: { id, name, email: `${id}@example.com`, emailVerified, createdAt: now, updatedAt: now } });
    await prisma.session.create({ data: { id: `s-${id}`, token, userId: id, createdAt: now, updatedAt: now, expiresAt: new Date(Date.now() + 3600e3) } });
    const signature = crypto.createHmac("sha256", env.BETTER_AUTH_SECRET).update(token).digest("base64");
    const cookie = `better-auth.session_token=${encodeURIComponent(`${token}.${signature}`)}`;
    return {
        id, cookie, email: `${id}@example.com`,
        call: async (method, path, body) => {
            const res = await fetch(API + path, { method, headers: { cookie, "content-type": "application/json" }, body: body && JSON.stringify(body) });
            return { status: res.status, body: res.status === 204 ? null : await res.json() };
        }
    };
}
const visitor = async (path, init) => { const res = await fetch(API + path, init); return { status: res.status, body: await res.json() }; };
const importHistory = (...args) => spawnSync("node", ["dist/scripts/importHistory.js", ...args], { env, encoding: "utf8" });

const TRIP = { country_code: "GE", start_date: "2024-07-24", end_date: "2024-08-01", places: "Tbilisi" };
const FLIGHT = { flight_date: "2024-07-24", from_airport: "DXB", to_airport: "TBS", flight_number: "fz713" };

before(async () => {
    server = spawn("node", ["dist/index.js"], { env, stdio: ["ignore", "pipe", "inherit"] });
    server.stdout.on("data", (chunk) => { serverLog += chunk; });
    for (let i = 0; i < 100; i++) {
        try { if ((await fetch(`${API}/health`)).ok) return; } catch { /* not up yet */ }
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error("Server did not start");
});
after(async () => {
    server?.kill();
    await prisma.user.deleteMany({ where: { id: { startsWith: run } } });
    await prisma.pendingImport.deleteMany({ where: { email: { startsWith: run } } });
    await prisma.$disconnect();
});

test("signed-out visitors cannot read or change anything", async () => {
    for (const [method, path] of [["GET", "/trips"], ["POST", "/trips"], ["PUT", "/trips/x"], ["DELETE", "/trips/x"],
        ["GET", "/flights"], ["POST", "/flights"], ["PUT", "/flights/x"], ["DELETE", "/flights/x"], ["GET", "/user/profile"], ["PUT", "/user/profile"]]) {
        assert.equal((await visitor(path, { method })).status, 401, `${method} ${path}`);
    }
});

test("trips and flights can be added, changed and deleted", async () => {
    const user = await makeUser("crud");
    const trip = await user.call("POST", "/trips", TRIP);
    assert.equal(trip.status, 201);
    assert.equal(trip.body.start_date, "2024-07-24");
    const flight = await user.call("POST", "/flights", { ...FLIGHT, tripId: trip.body.id });
    assert.equal(flight.status, 201);
    assert.equal(flight.body.flight_number, "FZ713");
    assert.equal((await user.call("PUT", `/trips/${trip.body.id}`, { ...TRIP, places: "Mestia" })).body.places, "Mestia");
    assert.equal((await user.call("DELETE", `/trips/${trip.body.id}`)).status, 204);
    const flights = (await user.call("GET", "/flights")).body;
    assert.equal(flights.length, 1, "deleting a trip keeps its flights");
    assert.equal(flights[0].tripId, null);
});

test("bad input is rejected", async () => {
    const user = await makeUser("invalid");
    for (const change of [{ country_code: "ZZ" }, { start_date: "2024-02-30" }, { end_date: "2024-07-01" }, { stay_type: "x" }, { places: "x".repeat(201) }]) {
        assert.equal((await user.call("POST", "/trips", { ...TRIP, ...change })).status, 400, JSON.stringify(change));
    }
    for (const change of [{ from_airport: "ZZZ" }, { to_airport: "DXB" }, { flight_date: "soon" }]) {
        assert.equal((await user.call("POST", "/flights", { ...FLIGHT, ...change })).status, 400, JSON.stringify(change));
    }
    assert.equal((await user.call("POST", "/trips", [])).status, 400);
});

test("one user cannot see or change another's records", async () => {
    const [owner, other] = [await makeUser("owner"), await makeUser("other")];
    const trip = (await owner.call("POST", "/trips", TRIP)).body;
    const flight = (await owner.call("POST", "/flights", FLIGHT)).body;
    assert.deepEqual((await other.call("GET", "/trips")).body, []);
    assert.deepEqual((await other.call("GET", "/flights")).body, []);
    assert.equal((await other.call("PUT", `/trips/${trip.id}`, { ...TRIP, places: "hacked" })).status, 404);
    assert.equal((await other.call("DELETE", `/trips/${trip.id}`)).status, 404);
    assert.equal((await other.call("PUT", `/flights/${flight.id}`, FLIGHT)).status, 404);
    assert.equal((await other.call("DELETE", `/flights/${flight.id}`)).status, 404);
    assert.equal((await other.call("POST", "/flights", { ...FLIGHT, tripId: trip.id })).status, 400);
    assert.equal((await owner.call("GET", "/trips")).body[0].places, "Tbilisi");
});

test("public profiles show months only, and only when public", async () => {
    const user = await makeUser("public");
    const handle = `${run}-p`;
    await user.call("POST", "/trips", TRIP);
    await user.call("POST", "/flights", FLIGHT);
    await user.call("POST", "/trips", { ...TRIP, country_code: "JP", start_date: "2190-01-01", end_date: "2190-01-09" });
    assert.equal((await user.call("PUT", "/user/profile", { handle: null, is_public: true, show_flights: true })).status, 400);
    assert.equal((await user.call("PUT", "/user/profile", { handle, is_public: false, show_flights: true })).status, 200);

    const hidden = await visitor(`/public/${handle}`);
    const unknown = await visitor(`/public/${run}-nobody`);
    assert.equal(hidden.status, 404);
    assert.deepEqual(hidden, unknown);

    await user.call("PUT", "/user/profile", { handle, is_public: true, show_flights: true });
    const shown = await visitor(`/public/${handle}`);
    assert.equal(shown.status, 200);
    assert.equal(shown.body.trips.length, 1, "upcoming trips stay private");
    assert.equal(shown.body.trips[0].start_month, "2024-07");
    assert.equal(shown.body.flights[0].flight_month, "2024-07");
    const text = JSON.stringify(shown.body);
    assert.doesNotMatch(text, /\d{4}-\d{2}-\d{2}/);
    assert.ok(!text.includes(user.email) && !text.includes(user.id));

    await user.call("PUT", "/user/profile", { handle, is_public: true, show_flights: false });
    assert.deepEqual((await visitor(`/public/${handle}`)).body.flights, []);

    const rival = await makeUser("rival");
    assert.equal((await rival.call("PUT", "/user/profile", { handle, is_public: true, show_flights: true })).status, 409);
});

test("old history goes once, to the verified owner of the email", async () => {
    const user = await makeUser("history");
    const imported = importHistory("sd", user.email.toUpperCase());
    assert.equal(imported.status, 0, imported.stderr);
    const trips = (await user.call("GET", "/trips")).body;
    const flights = (await user.call("GET", "/flights")).body;
    assert.equal(new Set(trips.map((trip) => trip.country_code)).size, 20);
    assert.equal(flights.length, 55);
    assert.ok(flights.some((flight) => flight.to_airport === "MLE") && !flights.some((flight) => ["VIA", "SGK"].includes(flight.to_airport)));
    assert.equal(importHistory("sd", user.email).status, 1, "a second import is refused");
    assert.equal((await user.call("GET", "/trips")).body.length, trips.length);

    const unverified = await makeUser("unverified", false);
    assert.equal(importHistory("easita", unverified.email).status, 0);
    assert.deepEqual((await unverified.call("GET", "/flights")).body, []);
    assert.equal(importHistory("nobody", unverified.email).status, 1);
});

test("a new Google sign-in receives waiting history", async () => {
    const email = `${run}-new@example.com`;
    assert.equal(importHistory("easita", email).status, 0);
    // Create the user and session through Better Auth, as its Google callback does.
    const script = `const { auth } = require("./dist/lib/auth"); (async () => { const { internalAdapter } = await auth.$context;
        const user = await internalAdapter.createUser({ id: "${run}-new", name: "New", email: "${email}", emailVerified: true });
        await internalAdapter.createSession(user.id); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); })`;
    const signIn = spawnSync("node", ["-e", script], { env, encoding: "utf8" });
    assert.equal(signIn.status, 0, signIn.stderr);
    const user = await prisma.user.findUniqueOrThrow({ where: { email }, include: { flights: true, trips: true, sessions: true } });
    assert.equal(user.sessions.length, 1);
    assert.equal(user.flights.length, 55);
    const countries = new Set(user.trips.map((trip) => trip.country_code));
    assert.equal(countries.size, 19);
    assert.ok(!countries.has("BH"), "easita has not been to Bahrain");
    assert.equal(user.is_public, false);
    await prisma.user.delete({ where: { id: user.id } });
});

test("requests are logged as JSON, with a level and no private data", async () => {
    const user = await makeUser("logs");
    const trip = (await user.call("POST", "/trips", { ...TRIP, places: "Secretville" })).body;
    await user.call("PUT", `/trips/${trip.id}`, { ...TRIP, country_code: "ZZ" });
    await visitor("/auth/ok?code=oauth-secret");
    await new Promise((resolve) => setTimeout(resolve, 100));

    const lines = parseLog(serverLog);
    assert.ok(lines.some((line) => line.level === "info" && line.msg === "POST /api/trips 201"));
    assert.ok(lines.some((line) => line.level === "warn" && line.msg === "PUT /api/trips/:id 400" && line.reason === "country_code must be a known country"));
    assert.ok(lines.some((line) => line.path === "/api/auth/ok"));
    assert.ok(!lines.some((line) => line.path === "/api/health"));
    for (const secret of [user.id, trip.id, TRIP.start_date, "Secretville", "oauth-secret"]) {
        assert.ok(!serverLog.includes(secret), `${secret} was logged`);
    }
});

test("server errors are logged with their cause", async () => {
    const port = "3912";
    const broken = spawn("node", ["dist/index.js"], { env: { ...env, PORT: port, DATABASE_URL: "postgresql://x:db-password@127.0.0.1:1/x" }, stdio: ["ignore", "pipe", "pipe"] });
    let log = "";
    for (const stream of [broken.stdout, broken.stderr]) stream.on("data", (chunk) => { log += chunk; });
    try {
        for (let i = 0; i < 100 && !log.includes("Server running"); i++) await new Promise((resolve) => setTimeout(resolve, 100));
        assert.equal((await fetch(`http://localhost:${port}/api/public/someone`)).status, 500);
        assert.equal((await fetch(`http://localhost:${port}/api/trips`, { headers: { cookie: (await makeUser("broken")).cookie } })).status, 500);
        assert.equal((await fetch(`http://localhost:${port}/api/auth/sign-in/social`, { method: "POST", headers: { "content-type": "application/json" }, body: '{"provider":"google"}' })).status, 500);
        await new Promise((resolve) => setTimeout(resolve, 100));
    } finally {
        broken.kill();
    }
    const lines = parseLog(log);
    const failed = lines.find((line) => line.msg === "GET /api/public/:handle 500");
    assert.equal(failed.level, "error");
    assert.ok(failed.err.message && failed.err.stack);
    assert.ok(lines.some((line) => line.level === "error" && line.source === "better-auth"));
    assert.ok(lines.find((line) => line.msg === "POST /api/auth/sign-in/social 500").err.stack);
    assert.ok(!log.includes("db-password") && !log.includes("someone"));
});

test("a crash is logged before the server exits", () => {
    const second = spawnSync("node", ["dist/index.js"], { env, encoding: "utf8", timeout: 10_000 }); // the port is taken
    assert.equal(second.status, 1);
    const crash = parseLog(second.stdout).at(-1);
    assert.equal(crash.level, "fatal");
    assert.equal(crash.err.code, "EADDRINUSE");
});

test("logged database errors leave out the query's values", () => {
    const script = `const { prisma } = require("./dist/lib/prisma"); const { logger } = require("./dist/lib/logger"); (async () => {
        const data = { country_code: "GE", start_date: new Date("2024-07-24"), end_date: new Date("2024-08-01"), stay_type: "trip", places: "Secretville", userId: "secret-user" };
        await prisma.trip.create({ data }).catch((err) => logger.error({ err }, "constraint"));
        await prisma.trip.create({ data: { ...data, country_code: 5 } }).catch((err) => logger.error({ err }, "validation"));
        await prisma.$disconnect(); })()`;
    const { stdout, stderr } = spawnSync("node", ["-e", script], { env, encoding: "utf8" });
    assert.deepEqual(parseLog(stdout).map((line) => line.msg), ["constraint", "validation"], stderr);
    assert.match(parseLog(stdout)[0].err.message, /^Foreign key constraint violated/);
    assert.match(parseLog(stdout)[1].err.message, /^Argument `country_code`/);
    assert.doesNotMatch(stdout, /2024-0|Secretville|secret-user/);
});
