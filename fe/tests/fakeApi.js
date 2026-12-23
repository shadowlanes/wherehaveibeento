import { test as base } from "@playwright/test";

const TODAY = "2026-06-15";

const trip = (id, country_code, start_date, end_date, extra) => ({ id, country_code, start_date, end_date, places: null, stay_type: "trip", ...extra });

const startingData = () => ({
  signedIn: true,
  offline: false,
  trips: [
    trip("t1", "GE", "2024-07-24", "2024-08-01", { places: "Tbilisi, Mestia" }),
    trip("t2", "EG", "2023-11-17", "2023-11-25"),
    trip("t3", "TH", "2025-09-15", "2025-09-21"),
    trip("t4", "TH", "2023-02-12", "2023-02-16"),
    trip("t5", "IN", "1988-01-01", "2022-12-31", { stay_type: "stay" }),
    trip("t6", "JP", "2026-10-01", "2026-10-09"),
  ],
  flights: [
    { id: "f1", tripId: "t1", flight_date: "2024-07-24", from_airport: "DXB", to_airport: "TBS", flight_number: "FZ713" },
    { id: "f2", tripId: null, flight_date: "2023-11-17", from_airport: "DXB", to_airport: "CAI", flight_number: null },
  ],
  profile: { handle: null, is_public: false, show_flights: true },
  publicProfile: {
    handle: "sam",
    show_flights: true,
    trips: [
      { country_code: "GE", start_month: "2024-07", end_month: "2024-08", places: "Tbilisi", stay_type: "trip" },
      { country_code: "EG", start_month: "2023-11", end_month: "2023-11", places: null, stay_type: "trip" },
    ],
    flights: [{ flight_month: "2024-07", from_airport: "DXB", to_airport: "TBS" }],
  },
  requests: [], // Every change the app sends: { method, path, body }
});

/** A test with `api`: an in-memory stand-in for the backend that tests can inspect and change. */
export const test = base.extend({
  api: [
    async ({ page }, use) => {
      const api = startingData();
      await page.clock.setFixedTime(new Date(`${TODAY}T12:00:00`));
      await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
      await page.route(/\/api\//, async (route) => {
        const request = route.request();
        const headers = {
          "access-control-allow-origin": new URL(page.url()).origin,
          "access-control-allow-credentials": "true",
          "access-control-allow-headers": "content-type",
          "access-control-allow-methods": "GET,POST,PUT,DELETE",
        };
        if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
        const path = new URL(request.url()).pathname.replace(/^\/api/, "");
        if (api.offline && !path.startsWith("/auth")) return route.abort();
        const [status, json] = respond(api, request.method(), path, request.postDataJSON());
        return route.fulfill(status === 204 ? { status, headers } : { status, headers, json });
      });
      await use(api);
    },
    { auto: true },
  ],
});

function respond(api, method, path, body) {
  if (method !== "GET") api.requests.push({ method, path, body });
  if (path === "/auth/get-session") {
    return [200, api.signedIn ? { session: { id: "s1", userId: "u1" }, user: { id: "u1", name: "Sam Rivers", email: "sam@example.com" } } : null];
  }
  if (path === "/auth/sign-in/social") return [200, { url: "/?google", redirect: false }];
  if (path === "/auth/sign-out") {
    api.signedIn = false;
    return [200, { success: true }];
  }
  if (path === "/user/profile") {
    if (method === "PUT") {
      if (body.handle === "taken") return [409, { error: "That link is taken. Try another." }];
      api.profile = body;
    }
    return [200, api.profile];
  }
  if (path.startsWith("/public/")) {
    return path === `/public/${api.publicProfile.handle}` ? [200, api.publicProfile] : [404, { error: "Profile not found" }];
  }

  const [, kind, id] = path.split("/");
  const list = api[kind];
  const index = list?.findIndex((item) => item.id === id);
  if (!list || (id && index < 0)) return [404, { error: "Not found" }];
  if (method === "GET") return [200, list];
  if (method === "DELETE") {
    list.splice(index, 1);
    return [204];
  }
  const item = { ...body, id: id ?? `new-${api.requests.length}` };
  if (id) list[index] = item;
  else list.unshift(item);
  return [id ? 200 : 201, item];
}
