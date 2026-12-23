// Draws the hero image in README.md from the numbers in config.json.
//   profile/hero.svg         wide screens
//   profile/hero-mobile.svg  phones, so the text stays readable
// README.md is written by hand. This script never touches it.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import subsetFont from "subset-font";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const FONTS = path.join(DIR, "..", "node_modules", "@fontsource", "schibsted-grotesk", "files");
const RED = "#C8141A";
const WHITE = "#FFFFFF";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const text = (x, y, size, weight, value, anchor = "start") =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${esc(value)}</text>`;

// Squares for one system. `place` turns an index into a column and a row.
function squares(test, x, y, pitch, size, place) {
  return Array.from({ length: test.total }, (_, i) => {
    const [col, row] = place(i);
    const hit = i < test.right;
    const inset = hit ? 0 : 1;
    const paint = hit ? `fill="${WHITE}"` : `fill="none" stroke="${WHITE}" stroke-width="2"`;
    return `<rect x="${x + col * pitch + inset}" y="${y + row * pitch + inset}" width="${size - inset * 2}" height="${size - inset * 2}" rx="3" ${paint}/>`;
  }).join("");
}

function wide(config) {
  const W = 880;
  const M = 44;
  const ROWS = 7;
  const PITCH = 21;
  const top = 168;
  // A small test set still needs room for its label.
  const widths = config.tests.map((t) => Math.max(Math.ceil(t.total / ROWS) * PITCH - 4, 104));
  const gap = (W - M * 2 - widths.reduce((a, b) => a + b, 0)) / (config.tests.length - 1);

  let x = M;
  const blocks = config.tests.map((t, i) => {
    const under = top + ROWS * PITCH;
    const out =
      squares(t, x, top, PITCH, 17, (n) => [Math.floor(n / ROWS), n % ROWS]) +
      text(x, under + 28, 16, 700, t.name) +
      text(x, under + 58, 25, 800, `${t.right} of ${t.total}`) +
      text(x, under + 80, 14, 500, t.unit);
    x += widths[i] + gap;
    return out;
  });

  const body =
    text(M - 3, 82, 58, 800, config.name) +
    text(M, 124, 24, 500, config.role) +
    config.caption.map((line, i) => text(W - M, 62 + i * 20, 14, 500, line, "end")).join("") +
    blocks.join("");
  return { W, H: 430, body };
}

function phone(config) {
  const W = 400;
  const M = 24;
  const COLS = 20;
  const PITCH = (W - M * 2 + 3) / COLS;
  let y = 202;
  const blocks = config.tests.map((t, i) => {
    const out =
      text(M, y, 19, 700, t.name) +
      text(W - M, y, 19, 800, `${t.right} of ${t.total}`, "end") +
      text(M, y + 20, 15, 500, t.unit) +
      squares(t, M, y + 32, PITCH, PITCH - 3, (n) => [n % COLS, Math.floor(n / COLS)]);
    y += 32 + Math.ceil(t.total / COLS) * PITCH + 34;
    return out;
  });
  const body =
    text(M - 2, 58, 41, 800, config.name) +
    text(M, 92, 21, 500, config.role) +
    config.caption.map((line, i) => text(M, 122 + i * 19, 15, 500, line)).join("") +
    blocks.join("");
  return { W, H: Math.round(y - 22), body };
}

async function fontCss(used) {
  const chars = [...new Set(used)].join("");
  const faces = await Promise.all(
    [500, 700, 800].map(async (weight) => {
      const file = await readFile(path.join(FONTS, `schibsted-grotesk-latin-${weight}-normal.woff2`));
      const small = await subsetFont(file, chars, { targetFormat: "woff2" });
      return `@font-face{font-family:"Schibsted Grotesk";font-weight:${weight};src:url(data:font/woff2;base64,${small.toString("base64")}) format("woff2")}`;
    }),
  );
  return faces.join("");
}

const config = JSON.parse(await readFile(path.join(DIR, "config.json"), "utf8"));
for (const t of config.tests) {
  if (!(t.right >= 0 && t.right <= t.total)) throw new Error(`${t.name}: ${t.right} of ${t.total} is not possible`);
}
const label =
  `${config.name}, ${config.role}. Held-out test results: ` +
  config.tests.map((t) => `${t.name} ${t.right} of ${t.total} ${t.unit}`).join("; ") + ".";
const fonts = await fontCss(JSON.stringify(config) + " of 0123456789");

for (const [file, layout] of [["hero.svg", wide], ["hero-mobile.svg", phone]]) {
  const { W, H, body } = layout(config);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">
<style>${fonts}
text{font-family:"Schibsted Grotesk",system-ui,sans-serif;fill:${WHITE};letter-spacing:-.01em}
</style>
<rect width="${W}" height="${H}" rx="12" fill="${RED}"/>
${body}
</svg>
`;
  await writeFile(path.join(DIR, file), svg, "utf8");
  console.log(`${file}  ${W}x${H}  ${Math.round(svg.length / 1024)} KB`);
}
