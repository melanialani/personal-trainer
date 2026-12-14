// Renders the app icons (PWA manifest, Apple touch icon) from public/favicon.svg with Playwright's Chromium.
// Run: node scripts/build-icons.mjs   (writes public/icons/*.png)
import { chromium } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';

const svg = await readFile(new URL('../public/favicon.svg', import.meta.url), 'utf8');
const outDir = new URL('../public/icons/', import.meta.url);
await mkdir(outDir, { recursive: true });

// Maskable icons are cropped to a circle/squircle by the OS: keep the artwork inside the inner 80% on a full-bleed color.
const ICONS = [
  { name: 'icon-192.png', size: 192, maskable: false },
  { name: 'icon-512.png', size: 512, maskable: false },
  { name: 'icon-maskable-512.png', size: 512, maskable: true },
  { name: 'apple-touch-icon.png', size: 180, maskable: true },
];

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const icon of ICONS) {
  const inner = icon.maskable ? Math.round(icon.size * 0.8) : icon.size;
  await page.setViewportSize({ width: icon.size, height: icon.size });
  await page.setContent(
    `<html><body style="margin:0;display:grid;place-items:center;width:${icon.size}px;height:${icon.size}px;background:${icon.maskable ? '#059669' : 'transparent'}">
      <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body></html>`,
  );
  await page.screenshot({ path: new URL(icon.name, outDir).pathname.replace(/^\/([A-Za-z]:)/, '$1'), omitBackground: !icon.maskable });
}
await browser.close();
console.log(`Wrote ${ICONS.length} icons to public/icons/`);
