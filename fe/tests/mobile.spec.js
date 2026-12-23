import { expect } from "@playwright/test";
import { test } from "./fakeApi.js";

const map = (page) => page.getByRole("img", { name: /visited countries highlighted/ });
const list = (page) => page.getByTestId("list");
const countryRow = (page, name) => page.getByRole("button", { name: new RegExp(`^${name} `) });
const grip = (page) => page.getByRole("button", { name: /^Show the (list|whole list|map)$/ });

// Enough countries to scroll, over enough years to overflow the timeline.
const CODES = ["ID", "MY", "KH", "VN", "GB", "IE", "FR", "ES", "PT", "IT", "GR", "TR", "KE", "ZA", "BR", "PE"];
test.beforeEach(({ api }) => {
  api.trips = CODES.map((country_code, i) => ({
    id: `m${i}`,
    country_code,
    start_date: `${2025 - i}-03-01`,
    end_date: `${2025 - i}-03-09`,
    places: null,
    stay_type: "trip",
  }));
});

/** Which part of the map is on screen with nothing but its own buttons on top, sampled down its middle. */
const mapInView = (page) =>
  map(page).evaluate((canvas) => {
    const box = canvas.getBoundingClientRect();
    const spots = Array.from({ length: 20 }, (_, i) => box.top + ((i + 0.5) / 20) * box.height);
    return spots.filter((y) => document.elementFromPoint(box.left + box.width / 2, y) === canvas).length / spots.length;
  });

/** Waits for the sheet to stop sliding and returns its top edge. */
async function sheetTop(page) {
  let last;
  await expect
    .poll(async () => {
      const before = last;
      last = (await grip(page).boundingBox()).y;
      return last === before;
    })
    .toBe(true);
  return last;
}

async function dragSheet(page, distance) {
  const box = await grip(page).boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + distance, { steps: 5 });
  await page.mouse.up();
}

test("opening a country far down the list keeps the whole map in view", async ({ page }) => {
  await page.goto("/");
  await countryRow(page, "South Africa").scrollIntoViewIfNeeded();
  const scrolled = await list(page).evaluate((element) => element.scrollTop);
  expect(scrolled).toBeGreaterThan(100);
  await countryRow(page, "South Africa").click();

  await expect(page.getByRole("complementary", { name: "South Africa" })).toContainText("1 to 9 Mar 2012");
  await sheetTop(page);
  expect(await mapInView(page)).toBe(1);
  expect((await map(page).boundingBox()).height).toBeGreaterThan(250);

  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("complementary")).toHaveCount(0);
  expect(await list(page).evaluate((element) => element.scrollTop)).toBe(scrolled);
});

test("the page itself never scrolls", async ({ page }) => {
  await page.goto("/");
  await expect(countryRow(page, "Indonesia")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(0);
});

test("dragging the sheet shows more map or more list", async ({ page }) => {
  await page.goto("/");
  const half = await sheetTop(page);
  const height = (await map(page).boundingBox()).height;
  await dragSheet(page, 220);
  expect(await sheetTop(page)).toBeGreaterThan(half + 150);
  expect((await map(page).boundingBox()).height).toBeGreaterThan(height + 150);
  await expect(page.getByRole("button", { name: "Play your travels year by year" })).toBeInViewport({ ratio: 1 });

  await dragSheet(page, -80); // A short drag still moves it by one stop
  expect(await sheetTop(page)).toBe(half);
  await dragSheet(page, -400);
  expect(await sheetTop(page)).toBeLessThan(80);
});

test("a country opened from the full list shows the map, and closing it restores the list", async ({ page }) => {
  await page.goto("/");
  const half = await sheetTop(page);
  await grip(page).click();
  const full = await sheetTop(page);
  expect(full).toBeLessThan(half);
  await countryRow(page, "Malaysia").click();
  await expect.poll(() => sheetTop(page)).toBeGreaterThan(full + 200);
  expect(await mapInView(page)).toBe(1);
  await page.getByRole("button", { name: "Close" }).click();
  await expect.poll(() => sheetTop(page)).toBe(full);
});

test("swiping up or down turns the globe", async ({ page }) => {
  await page.goto("/");
  await sheetTop(page);
  const picture = () => map(page).evaluate((canvas) => canvas.toDataURL());
  const before = await picture();
  const box = await map(page).boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const client = await page.context().newCDPSession(page);
  const touch = (type, dy) => client.send("Input.dispatchTouchEvent", { type, touchPoints: dy === null ? [] : [{ x, y: y + dy }] });
  await touch("touchStart", 0);
  for (const dy of [20, 50, 90]) await touch("touchMove", dy);
  await touch("touchEnd", null);
  await expect.poll(picture).not.toBe(before);
  await expect(page.getByRole("complementary")).toHaveCount(0);
});

test("the timeline starts at the latest year", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: /^2026, / })).toBeInViewport({ ratio: 0.99 });
  await expect(page.getByRole("button", { name: /^2010, / })).not.toBeInViewport();
});

test("held sideways, the map sits beside the list", async ({ page }) => {
  await page.setViewportSize({ width: 840, height: 390 });
  await page.goto("/");
  await countryRow(page, "Indonesia").click();
  const panel = await page.getByRole("complementary", { name: "Indonesia" }).boundingBox();
  const box = await map(page).boundingBox();
  expect(panel.x).toBeGreaterThanOrEqual(box.x + box.width);
  expect(await mapInView(page)).toBe(1);
});

test("an open country stays open when the screen gets wider", async ({ page }) => {
  await page.goto("/");
  await countryRow(page, "Indonesia").click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(grip(page)).toHaveCount(0);
  await expect(page.getByRole("complementary", { name: "Indonesia" })).toBeVisible();
});

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the sheet slides out of the way when a country opens", async ({ page }) => {
    await page.goto("/");
    const half = await sheetTop(page);
    await grip(page).click();
    await expect.poll(() => sheetTop(page)).toBeLessThan(80);
    await countryRow(page, "Malaysia").click();
    // The red edge is on the sheet itself, so the handle sits a little lower than on the list.
    await expect.poll(async () => Math.abs((await sheetTop(page)) - half)).toBeLessThan(5);
    expect(await mapInView(page)).toBe(1);
  });
});
