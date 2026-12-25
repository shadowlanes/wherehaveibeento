import { expect } from "@playwright/test";
import { test } from "./fakeApi.js";

const heading = (page) => page.getByRole("heading", { level: 1 });
const countryRow = (page, name) => page.getByRole("button", { name: new RegExp(`^${name} `) });

test("signed-out visitors see the landing page and can start Google sign-in", async ({ page, api }) => {
  api.signedIn = false;
  await page.goto("/");
  await expect(heading(page)).toContainText("Put every country");
  await page.getByRole("button", { name: "Continue with Google" }).first().click();
  await expect.poll(() => api.requests.find(({ path }) => path === "/auth/sign-in/social")?.body.provider).toBe("google");
});

test("signing out returns to the landing page", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Continue with Google" }).first()).toBeVisible();
});

test("the map lists visited countries with exact dates", async ({ page }) => {
  await page.goto("/");
  await expect(heading(page)).toHaveText("You’ve been to 4 countries");
  await expect(page.getByText("Across 3 continents")).toHaveCount(0);
  await expect(page.getByText("Across 2 continents")).toBeVisible();
  await expect(countryRow(page, "Georgia")).toContainText("24 Jul to 1 Aug 2024");
  await expect(countryRow(page, "Thailand")).toContainText("2 visits, last in 2025");
  await expect(countryRow(page, "India")).toContainText("Lived here, 1988 to 2022");
  await expect(countryRow(page, "India").locator("svg").first()).toHaveCSS("color", "rgb(26, 54, 93)");
});

test("upcoming trips are listed but not counted", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Upcoming, 1 to 9 Oct 2026")).toBeVisible();
  await expect(page.getByRole("img", { name: "Globe with 4 visited countries highlighted" })).toBeVisible();
});

test("clicking a country on the globe opens its trips", async ({ page }) => {
  await page.goto("/");
  await expect(heading(page)).toContainText("4 countries");
  const globe = page.getByRole("img", { name: /^Globe/ });
  const box = await globe.boundingBox();
  // Where Egypt (30E, 27N) sits on a globe facing 60E, 20N, as globeRenderer.js draws it.
  const [turn, lat, tilt] = [30 - 60, 27, 20].map((degrees) => (degrees * Math.PI) / 180);
  const radius = Math.min(box.width, box.height) * 0.45;
  const x = Math.cos(lat) * Math.sin(turn);
  const y = Math.sin(lat) * Math.cos(tilt) - Math.cos(lat) * Math.cos(turn) * Math.sin(tilt);
  await globe.click({ position: { x: box.width / 2 + x * radius, y: box.height / 2 - y * radius } });

  const panel = page.getByRole("complementary", { name: "Egypt" });
  await expect(panel).toContainText("17 to 25 Nov 2023");
  await panel.getByRole("button", { name: "Close" }).click();
  await expect(panel).toBeHidden();
});

test("the timeline filters by year and replays to the present", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^2023, / }).click();
  await expect(heading(page)).toHaveText("You’ve been to 3 countries");
  await expect(page.getByText("as of 2023")).toBeVisible();
  await expect(countryRow(page, "Georgia")).toBeHidden();

  await page.getByRole("button", { name: "Play your travels year by year" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(heading(page)).toHaveText("You’ve been to 4 countries", { timeout: 8000 });
  await expect(page.getByRole("button", { name: "Play your travels year by year" })).toBeVisible({ timeout: 8000 });
});

test("switching between the globe and the flat map", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Flat map" }).click();
  await expect(page.getByRole("img", { name: /^Map with 4 visited/ })).toBeVisible();
  await page.getByRole("button", { name: "Globe" }).click();
  await expect(page.getByRole("img", { name: /^Globe with 4 visited/ })).toBeVisible();
});

const redPixels = (page) =>
  page.getByRole("img", { name: /visited countries highlighted/ }).evaluate((canvas) => {
    const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
    let red = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] > 180 && data[i + 1] < 40 && data[i + 3] > 200) red++;
    return red;
  });
const picture = (page) =>
  page.getByRole("img", { name: /visited countries highlighted/ }).evaluate((canvas) => canvas.toDataURL());

for (const view of ["globe", "flat map"]) {
  test(`zooming the ${view} in and out with the buttons`, async ({ page }) => {
    await page.goto("/");
    await expect(heading(page)).toContainText("4 countries");
    if (view === "flat map") await page.getByRole("button", { name: "Flat map" }).click();
    const [zoomIn, zoomOut] = ["Zoom in", "Zoom out"].map((name) => page.getByRole("button", { name }));
    await expect(zoomOut).toBeDisabled();
    await expect.poll(() => redPixels(page)).toBeGreaterThan(0);
    const before = await redPixels(page);

    await zoomIn.click();
    await expect.poll(() => redPixels(page)).toBeGreaterThan(before * 1.5);
    for (let i = 0; i < 3; i++) await zoomIn.click();
    await expect(zoomIn).toBeDisabled();
    for (let i = 0; i < 4; i++) await zoomOut.click();
    await expect(zoomOut).toBeDisabled();
    // Chrome smooths edges slightly differently once a canvas has been read a few times.
    await expect.poll(async () => Math.abs((await redPixels(page)) / before - 1)).toBeLessThan(0.02);
  });
}

test("the flat map can be dragged once zoomed in", async ({ page }) => {
  await page.goto("/");
  await expect(heading(page)).toContainText("4 countries");
  await page.getByRole("button", { name: "Flat map" }).click();
  const box = await page.getByRole("img", { name: /^Map/ }).boundingBox();
  const drag = async () => {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 80, box.y + box.height / 2 - 40, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(100);
  };
  await page.waitForTimeout(100);
  const whole = await picture(page);
  await drag();
  expect(await picture(page)).toBe(whole);

  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.waitForTimeout(100);
  const zoomed = await picture(page);
  await drag();
  expect(await picture(page)).not.toBe(zoomed);
  await expect(page.getByRole("complementary")).toHaveCount(0);
});

test("closing a country goes back to the zoom from before", async ({ page }) => {
  await page.goto("/");
  const zoomOut = page.getByRole("button", { name: "Zoom out" });
  await countryRow(page, "Georgia").click();
  await expect(zoomOut).toBeEnabled();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(zoomOut).toBeDisabled();

  await page.getByRole("button", { name: "Zoom in" }).click();
  await countryRow(page, "Georgia").click();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(zoomOut).toBeEnabled();
});

test("the wheel zooms the map unless the page needs it to scroll", async ({ page, isMobile }) => {
  test.skip(isMobile, "Phones have no wheel");
  await page.goto("/");
  await expect(heading(page)).toContainText("4 countries");
  const zoomOut = page.getByRole("button", { name: "Zoom out" });
  await page.getByRole("img", { name: /^Globe/ }).hover();
  await page.mouse.wheel(0, -100);
  await expect(zoomOut).toBeEnabled();
  await page.mouse.wheel(0, 200);
  await expect(zoomOut).toBeDisabled();

  await page.setViewportSize({ width: 1100, height: 600 });
  await page.getByRole("img", { name: /^Globe/ }).hover();
  await page.mouse.wheel(0, 100);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect(zoomOut).toBeDisabled();
});

test("pinching zooms the map without opening a country", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Needs a touch screen");
  await page.goto("/");
  await expect(heading(page)).toContainText("4 countries");
  const box = await page.getByRole("img", { name: /^Globe/ }).boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const client = await page.context().newCDPSession(page);
  const touch = (type, gap) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: gap ? [{ x: x - gap, y, id: 0 }, { x: x + gap, y, id: 1 }] : [],
    });
  await touch("touchStart", 30);
  for (const gap of [45, 60, 80]) await touch("touchMove", gap);
  await touch("touchEnd");
  await expect(page.getByRole("button", { name: "Zoom out" })).toBeEnabled();
  await expect(page.getByRole("complementary")).toHaveCount(0);
});

test("adding a trip with a flight", async ({ page, api }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add trip" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Save trip" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Choose a country from the list.");

  await dialog.getByRole("combobox", { name: "Country" }).fill("ital");
  await dialog.getByRole("option", { name: "Italy" }).click();
  await dialog.getByLabel("First day").fill("2026-03-10");
  await dialog.getByLabel("Last day").fill("2026-03-02");
  await dialog.getByRole("button", { name: "Save trip" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("The last day is before the first day.");
  await dialog.getByLabel("Last day").fill("2026-03-18");

  await dialog.getByRole("button", { name: "Add a flight (optional)" }).click();
  await dialog.getByRole("combobox", { name: "From" }).fill("dxb");
  await dialog.getByRole("option", { name: /Dubai/ }).first().click();
  await dialog.getByRole("combobox", { name: "To" }).fill("fco");
  await dialog.getByRole("combobox", { name: "To" }).press("Enter");
  await dialog.getByRole("button", { name: "Save trip" }).click();

  await expect(dialog).toBeHidden();
  await expect(heading(page)).toHaveText("You’ve been to 5 countries");
  await expect(countryRow(page, "Italy")).toContainText("10 to 18 Mar 2026");
  const [trip, flight] = api.requests;
  expect(trip).toMatchObject({ method: "POST", path: "/trips", body: { country_code: "IT", stay_type: "trip" } });
  expect(flight).toMatchObject({
    path: "/flights",
    body: { tripId: api.trips[0].id, from_airport: "DXB", to_airport: "FCO", flight_date: "2026-03-10" },
  });
});

test("editing and deleting a trip", async ({ page, api }) => {
  await page.goto("/");
  await countryRow(page, "Georgia").click();
  const panel = page.getByRole("complementary", { name: "Georgia" });
  await panel.getByRole("button", { name: /^Edit/ }).click();
  await page.getByLabel("Places (optional)").fill("Kutaisi");
  await page.getByRole("button", { name: "Save trip" }).click();
  await expect(panel).toContainText("Kutaisi");

  await panel.getByRole("button", { name: /^Delete/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  expect(api.trips.some(({ id }) => id === "t1")).toBe(true);
  await panel.getByRole("button", { name: /^Delete/ }).click();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(heading(page)).toHaveText("You’ve been to 3 countries");
  expect(api.trips.some(({ id }) => id === "t1")).toBe(false);
});

test("flights stay hidden until asked for, and can be added and deleted", async ({ page }) => {
  await page.goto("/");
  await expect(countryRow(page, "Georgia")).toBeVisible();
  await expect(page.getByText("Dubai to Tbilisi")).toBeHidden();
  await page.getByRole("button", { name: "Show flights" }).click();
  await expect(page.getByText("Dubai to Tbilisi")).toBeVisible();
  await expect(page.getByText("24 Jul 2024, FZ713")).toBeVisible();

  await page.getByRole("button", { name: "Add flight" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox", { name: "From" }).fill("LHR");
  await dialog.getByRole("combobox", { name: "From" }).press("Enter");
  await dialog.getByRole("combobox", { name: "To" }).fill("LHR");
  await dialog.getByRole("combobox", { name: "To" }).press("Enter");
  await dialog.getByRole("button", { name: "Save flight" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("The two airports are the same.");
  await dialog.getByRole("combobox", { name: "To" }).fill("JFK");
  await dialog.getByRole("combobox", { name: "To" }).press("Enter");
  await dialog.getByLabel("Date").fill("2026-01-05");
  await dialog.getByRole("button", { name: "Save flight" }).click();
  await expect(page.getByText("London to New York")).toBeVisible();

  await page.getByRole("button", { name: "Delete flight London to New York" }).click();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("London to New York")).toBeHidden();
});

test("making the profile public", async ({ page, api }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Share" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Your link")).toHaveValue("sam-rivers");
  await expect(dialog.getByRole("button", { name: "Copy link" })).toBeHidden();
  await dialog.getByLabel("Public profile").check();
  await dialog.getByLabel("Your link").fill("taken");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("That link is taken. Try another.");
  await dialog.getByLabel("Your link").fill("sam");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByRole("link", { name: "See it as a visitor" })).toHaveAttribute("href", /\/u\/sam$/);
  expect(api.profile).toEqual({ handle: "sam", is_public: true, show_flights: true });
});

test("a new account is invited to add its first trip", async ({ page, api }) => {
  api.trips = [];
  api.flights = [];
  await page.goto("/");
  await expect(heading(page)).toHaveText("You’ve been to 0 countries");
  await page.getByRole("button", { name: "Add your first trip" }).click();
  await expect(page.getByRole("dialog", { name: "Add a trip" })).toBeVisible();
});

test("an unreachable server shows an error that can be retried", async ({ page, api }) => {
  api.offline = true;
  await page.goto("/");
  await expect(heading(page)).toHaveText("Your map didn’t load");
  api.offline = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(heading(page)).toHaveText("You’ve been to 4 countries");
});

test("nothing is wider than the screen", async ({ page }) => {
  await page.goto("/");
  await expect(heading(page)).toContainText("4 countries");
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Add trip" }).click();
  await page.getByRole("button", { name: "Add a flight (optional)" }).click();
  await page.getByRole("combobox", { name: "To" }).fill("international");
  const dialog = page.getByRole("dialog");
  expect(await dialog.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
});

test("countries made of tiny islands still get a visible shape", async ({ page, api }) => {
  const names = { MV: "Maldives", SC: "Seychelles", KI: "Kiribati", MU: "Mauritius", CK: "Cook Islands", TO: "Tonga" };
  api.trips = Object.keys(names).map((country_code, i) => ({
    id: `i${i}`, country_code, start_date: "2024-03-01", end_date: "2024-03-09", places: null, stay_type: "trip",
  }));
  await page.goto("/");
  for (const name of Object.values(names)) {
    // How much of the 40 by 40 icon is filled in.
    const filled = await countryRow(page, name).locator("svg path").evaluate((path) => {
      let count = 0;
      for (let x = 0.25; x < 40; x += 0.5) for (let y = 0.25; y < 40; y += 0.5) count += path.isPointInFill(new DOMPoint(x, y));
      return count / 4;
    });
    expect(filled, name).toBeGreaterThan(20);
  }
});
