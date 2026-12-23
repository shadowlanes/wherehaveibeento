import { expect } from "@playwright/test";
import { test } from "./fakeApi.js";

test.beforeEach(({ api }) => {
  api.signedIn = false;
});

const globe = (page) => page.getByRole("img", { name: /^Globe/ });

test("the landing page fits the screen", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Where have you been?" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test("reduced motion shows the finished globe, standing still", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Example map, 19 countries")).toBeVisible();
  await expect(page.getByRole("button", { name: "Stop the globe" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Play your travels year by year" })).toBeAttached();
});

test("the globe has no dark outline", async ({ page }) => {
  await page.goto("/u/sam"); // Only red countries, so nothing on the globe should be black
  await expect(globe(page)).toHaveAccessibleName(/2 visited/);
  const darkPixels = () =>
    globe(page).evaluate((canvas) => {
      const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
      let [drawn, dark] = [0, 0];
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 200) continue;
        drawn++;
        if (data[i] < 90) dark++;
      }
      return { drawn: drawn > 1000, dark };
    });
  await expect.poll(darkPixels).toEqual({ drawn: true, dark: 0 });
});

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  const picture = (page) => globe(page).evaluate((canvas) => canvas.toDataURL());

  test("the globe spins, fills in, and can be stopped", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/Example map, [3-9] countries/)).toBeVisible({ timeout: 10_000 });
    const before = await picture(page);
    await expect.poll(() => picture(page)).not.toBe(before);

    await page.getByRole("button", { name: "Stop the globe" }).click();
    await expect(page.getByRole("button", { name: "Spin the globe" })).toBeVisible();
    await page.waitForTimeout(700); // Let rising countries settle
    const stopped = await picture(page);
    await page.waitForTimeout(300);
    expect(await picture(page)).toBe(stopped);
  });

  test("the timeline plays once when scrolled into view", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("group", { name: "Show the map as of a year" }).scrollIntoViewIfNeeded();
    await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^2020, / })).toHaveAttribute("aria-pressed", "true", { timeout: 6000 });
    await expect(page.getByRole("img", { name: /^Map with 6 visited/ })).toBeVisible();
    await page.getByRole("button", { name: "Pause" }).click();
    await expect(page.getByRole("button", { name: "Play your travels year by year" })).toBeVisible();
  });
});
