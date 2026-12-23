import { expect } from "@playwright/test";
import { test } from "./fakeApi.js";

test.beforeEach(({ api }) => {
  api.signedIn = false;
});

test("a public profile shows months and has no way to edit", async ({ page, api }) => {
  await page.goto("/u/sam");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("sam has been to 2 countries");
  await page.getByRole("button", { name: /^Georgia / }).click();
  const panel = page.getByRole("complementary", { name: "Georgia" });
  await expect(panel).toContainText("Jul to Aug 2024");
  await page.getByRole("button", { name: "Show flights" }).click();
  await expect(page.getByText("Dubai to Tbilisi")).toBeVisible();
  await expect(page.getByRole("button", { name: /add|edit|delete|share/i })).toHaveCount(0);
  expect(api.requests).toEqual([]);
});

test("hidden flights leave no flights button", async ({ page, api }) => {
  Object.assign(api.publicProfile, { show_flights: false, flights: [] });
  await page.goto("/u/sam");
  await expect(page.getByRole("button", { name: "Flat map" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Show flights" })).toHaveCount(0);
});

test("private and unknown profiles show the same message", async ({ page }) => {
  await page.goto("/u/nobody");
  await expect(page.getByRole("heading", { name: "No public map here" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Make your own" })).toHaveAttribute("href", "/");
});
