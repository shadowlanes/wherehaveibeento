// Redraws the app icons in public/icons from public/favicon.svg, using your installed Chrome.
// Run from fe/: npm run icons
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

// `scale` is the drawing's share of the icon. Android crops maskable icons to their middle 80%,
// and iPhones show transparent pixels as black, so those two are smaller and on white.
const ICONS = [
  { name: "icon-192", size: 192, scale: 1 },
  { name: "icon-512", size: 512, scale: 1 },
  { name: "icon-maskable-512", size: 512, scale: 0.7, background: "#fff" },
  { name: "apple-touch-icon", size: 180, scale: 0.82, background: "#fff" },
];

const svg = readFileSync("public/favicon.svg", "utf8");
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
for (const { name, size, scale, background = "transparent" } of ICONS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>body { margin: 0; height: 100vh; display: grid; place-items: center; background: ${background} } svg { width: ${scale * 100}vw }</style>${svg}`
  );
  await page.screenshot({ path: `public/icons/${name}.png`, omitBackground: true });
}
await browser.close();
