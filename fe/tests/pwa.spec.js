import { expect } from "@playwright/test";
import { test } from "./fakeApi.js";

test.use({ serviceWorkers: "allow" });

const map = (page) => page.getByRole("img", { name: /visited countries highlighted/ });

/** Opens the app and waits until its files are saved and the service worker is in charge. */
async function openInstalled(page) {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
}

test("Chrome finds nothing that stops it being installed", async ({ page, context }) => {
  await openInstalled(page);
  const chrome = await context.newCDPSession(page);
  const { installabilityErrors } = await chrome.send("Page.getInstallabilityErrors");
  // Tests run in a private window, where nothing can be installed.
  expect(installabilityErrors.map(({ errorId }) => errorId).filter((id) => id !== "in-incognito")).toEqual([]);
});

test("every icon exists at its stated size", async ({ page }) => {
  await page.goto("/");
  const icons = await page.evaluate(async () => {
    const manifest = await (await fetch(document.querySelector("link[rel=manifest]").href)).json();
    const listed = manifest.icons.map(({ src, sizes }) => [src, sizes]);
    const apple = document.querySelector("link[rel=apple-touch-icon]").getAttribute("href");
    return Promise.all(
      [...listed, [apple, "180x180"]].map(async ([src, stated]) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return { src, stated, actual: `${image.naturalWidth}x${image.naturalHeight}` };
      })
    );
  });
  expect(icons).toHaveLength(4);
  for (const { src, stated, actual } of icons) expect(actual, src).toBe(stated);
});

test("offline, it says so instead of looking signed out, then reconnects by itself", async ({ page, context }) => {
  await openInstalled(page);
  await context.setOffline(true);
  // The fake API answers without a network, so it has to be cut off as well.
  const cutOff = (route) => route.abort();
  await page.route(/\/api\//, cutOff);
  await page.reload();
  await expect(page.getByRole("heading", { name: "You’re offline" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toHaveCount(0);
  const loadedFonts = () => page.evaluate(() => [...document.fonts].filter(({ status }) => status === "loaded").map(({ family }) => family));
  await expect.poll(loadedFonts).toContainEqual(expect.stringContaining("Inter Tight Variable"));

  await page.unroute(/\/api\//, cutOff);
  await context.setOffline(false);
  await expect(map(page)).toBeVisible();
});

test("a server that can't be reached offers another try", async ({ page }) => {
  const cutOff = (route) => route.abort();
  await page.route(/\/api\//, cutOff);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "travelog didn’t load" })).toBeVisible();

  await page.unroute(/\/api\//, cutOff);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(map(page)).toBeVisible();
});

test("travel data is never saved on the device", async ({ page }) => {
  await openInstalled(page);
  await page.reload(); // Now every request passes the service worker
  await expect(map(page)).toBeVisible();
  const saved = await page.evaluate(async () => {
    const opened = await Promise.all((await caches.keys()).map((name) => caches.open(name)));
    return (await Promise.all(opened.map((cache) => cache.keys()))).flat().map(({ url }) => url);
  });
  expect(saved.length).toBeGreaterThan(0);
  expect(saved.filter((url) => new URL(url).origin !== new URL(page.url()).origin || url.includes("/api/"))).toEqual([]);
});
