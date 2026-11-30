/**
 * Generates the app icons in public/icons/ with Playwright: a teal square with a white bold "SC".
 * The Roboto font file already in node_modules is embedded, so the result does not depend on installed fonts.
 *
 *   npx playwright install chromium   (once)
 *   npm run icons
 */
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";

const FONT = readFileSync("node_modules/@fontsource-variable/roboto/files/roboto-latin-wght-normal.woff2").toString("base64");
const OUT = "public/icons";

// "text" is the letter height as a share of the icon. The maskable icon keeps the letters inside the
// central 80% safe zone, so a circular or rounded mask never clips them.
const ICONS = [
  { file: "icon-192.png", size: 192, text: 0.5 },
  { file: "icon-512.png", size: 512, text: 0.5 },
  { file: "icon-maskable-512.png", size: 512, text: 0.38 },
];

async function main() {
  mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  for (const i of ICONS) {
    const p = await b.newPage({ viewport: { width: i.size, height: i.size }, deviceScaleFactor: 1 });
    await p.setContent(`<!doctype html><html><head><style>
      @font-face { font-family: R; src: url(data:font/woff2;base64,${FONT}) format("woff2"); font-weight: 100 900; }
      html, body { margin: 0; width: ${i.size}px; height: ${i.size}px; background: #0e7490; }
      body { display: grid; place-items: center; }
      span { font: 900 ${Math.round(i.size * i.text)}px/1 R, Arial, sans-serif; color: #fff; letter-spacing: -0.02em; }
    </style></head><body><span>SC</span></body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: `${OUT}/${i.file}` });
    console.log("saved", `${OUT}/${i.file}`);
    await p.close();
  }
  await b.close();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
