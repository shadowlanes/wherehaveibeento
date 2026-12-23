import { readFileSync } from "node:fs";
import { expect } from "@playwright/test";
import { landmarks } from "../src/data/landmarks.js";
import { test } from "./fakeApi.js";

const countries = JSON.parse(readFileSync(new URL("../src/data/countries.json", import.meta.url)));
const trip = (id, country_code, year) => ({ id, country_code, start_date: `${year}-03-01`, end_date: `${year}-03-09`, places: null, stay_type: "trip" });

/** Opens a country and returns its panel and drawing. */
async function open(page, name) {
  await page.goto("/");
  await page.getByRole("button", { name: new RegExp(`^${name} `) }).click();
  const panel = page.getByRole("complementary", { name });
  await expect(panel).toBeVisible();
  return { panel, drawing: panel.locator("[data-landmark]") };
}

/** Whether the whole drawing is inside the panel, once the panel has stopped moving. */
async function expectWhole(panel, drawing) {
  await expect
    .poll(async () => {
      const [outer, inner] = [await panel.boundingBox(), await drawing.boundingBox()];
      return inner.y >= outer.y && inner.y + inner.height <= outer.y + outer.height && inner.x >= outer.x && inner.x + inner.width <= outer.x + outer.width;
    })
    .toBe(true);
}

test("every landmark belongs to a country and fits its frame", async ({ page }) => {
  const codes = new Set(countries.map(({ code }) => code));
  expect(Object.keys(landmarks).filter((code) => !codes.has(code))).toEqual([]);

  await page.setContent(
    Object.entries(landmarks).map(([code, { art }]) => `<svg id="${code}" viewBox="0 -10 320 250"><g>${art}</g></svg>`).join("")
  );
  const misfits = await page.locator("svg > g").evaluateAll((drawings) =>
    drawings
      .map((drawing) => ({ code: drawing.parentNode.id, box: drawing.getBBox() }))
      // A few points over the edge are fine: hills and roads run out of the frame.
      .filter(({ box }) => !box.width || box.x < -6 || box.x + box.width > 326 || box.y < -13 || box.y + box.height > 243)
      .map(({ code }) => code)
  );
  expect(misfits).toEqual([]);
});

test("a country with a landmark shows it whole", async ({ page }) => {
  const { panel, drawing } = await open(page, "Georgia");
  await expect(drawing).toHaveAttribute("data-landmark", "Gergeti Trinity Church");
  await expectWhole(panel, drawing);
});

test("a country without a landmark still opens", async ({ page, api }) => {
  api.trips = [trip("a", "KE", 2024)];
  const { panel, drawing } = await open(page, "Kenya");
  await expect(panel).toContainText("1 to 9 Mar 2024");
  await expect(drawing).toHaveCount(0);
});

test("on a phone the landmark stays whole behind a long list of trips", async ({ page, api, isMobile }) => {
  test.skip(!isMobile, "The desktop card shows it above the trips");
  await page.setViewportSize({ width: 360, height: 640 });
  api.trips = Array.from({ length: 9 }, (_, i) => trip(`a${i}`, "AE", 2025 - i));
  const { panel, drawing } = await open(page, "United Arab Emirates");
  await expectWhole(panel, drawing);
  const before = await drawing.boundingBox();

  // Scrolling to the last button leaves it in place, and it doesn't get in the way of the button.
  const add = panel.getByRole("button", { name: "Add another trip here" });
  await expect(add).not.toBeInViewport();
  await add.scrollIntoViewIfNeeded();
  expect(await drawing.boundingBox()).toEqual(before);
  await add.click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("on a phone the landmark hides when the sheet is nearly closed", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Only phones have a sheet");
  const { drawing } = await open(page, "Georgia");
  await expect(drawing).toBeVisible();
  await page.getByRole("button", { name: "Show the whole list" }).click();
  await expect(drawing).toBeVisible();
  await page.getByRole("button", { name: "Show the map" }).click();
  await expect(drawing).toBeHidden();
});
