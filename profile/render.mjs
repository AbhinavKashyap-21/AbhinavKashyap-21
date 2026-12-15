import crypto from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_PATH = path.join(__dirname, "data", "github.json");
const AVATAR_PATH = path.join(__dirname, "avatar.jpg");
const CARDS_DIR = path.join(__dirname, "cards");
const FONT_REGULAR_PATH = path.join(
  ROOT,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-400-normal.woff2",
);
const FONT_BOLD_PATH = path.join(
  ROOT,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-700-normal.woff2",
);

const THEMES = {
  light: {
    cardBg: "#FBF3EC",
    cardInner: "#F5EAE1",
    border: "#EAD3CC",
    text: "#1E0B0C",
    muted: "#7A5E5A",
    accent: "#E1141A",
    squares: ["#F1E2DD", "#F7C6BF", "#F08A80", "#E1141A", "#9A0B10"],
    portraitShades: ["#F1E2DD", "#F8D5CE", "#F4B4AA", "#EB857B", "#E14B48", "#C8141A", "#86080D"],
  },
  dark: {
    cardBg: "#140A0B",
    cardInner: "#1C0E10",
    border: "#2E1A1C",
    text: "#FBF3EC",
    muted: "#A98F8B",
    accent: "#FF5A5E",
    squares: ["#24100F", "#5A0D12", "#9A1218", "#E1141A", "#FF5A5E"],
    portraitShades: ["#24100F", "#471014", "#6E1117", "#9A1218", "#C8141A", "#E93338", "#FF7B7E"],
  },
};

const PIXEL_FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
};

function escXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getIconPath(slug) {
  if (!slug) return null;
  const normalized = slug.toLowerCase().replace(/[^a-z0-9]/g, "");
  const key = "si" + normalized.charAt(0).toUpperCase() + normalized.slice(1);
  const entry = simpleIcons[key];
  if (entry && entry.path) return entry.path;
  // Fallback line-style code square path
  return "M8.5 7.5L3.5 12l5 4.5M15.5 7.5l5 4.5-5 4.5M13.5 5.5l-3 13";
}

function isStrokeFallback(slug) {
  const normalized = (slug || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const key = "si" + normalized.charAt(0).toUpperCase() + normalized.slice(1);
  return !(simpleIcons[key] && simpleIcons[key].path);
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function sampleGithubData(username) {
  const days = [];
  const now = new Date();
  const rand = seededRand(42);
  for (let i = 363; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const r = rand();
    let count = 0;
    let level = "NONE";
    if (r > 0.35) {
      count = Math.floor(r * 9);
      level =
        count >= 7
          ? "FOURTH_QUARTILE"
          : count >= 5
            ? "THIRD_QUARTILE"
            : count >= 3
              ? "SECOND_QUARTILE"
              : "FIRST_QUARTILE";
    }
    days.push({ date: iso, contributionCount: count, contributionLevel: level });
  }
  return {
    isSample: true,
    username,
    followers: 12,
    stats: { commits: 284, prs: 18, issues: 9, stars: 14, repos: 10 },
    totalContributions: days.reduce((acc, d) => acc + d.contributionCount, 0),
    days,
    languages: [
      { name: "Python", color: "#3572A5", size: 62000 },
      { name: "TypeScript", color: "#3178C6", size: 22000 },
      { name: "CSS", color: "#563D7C", size: 9000 },
      { name: "Shell", color: "#89E051", size: 4000 },
      { name: "Other", color: "#888888", size: 3000 },
    ],
  };
}

async function loadPortraitGrid() {
  if (!existsSync(AVATAR_PATH)) {
    const grid = [];
    for (let y = 0; y < 40; y++) {
      for (let x = 0; x < 40; x++) {
        const dx = x - 19.5;
        const dy = y - 19.5;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 17) grid.push(-1);
        else grid.push(Math.min(6, Math.max(0, Math.floor((1 - dist / 18) * 6))));
      }
    }
    return grid;
  }

  const meta = await sharp(AVATAR_PATH).metadata();
  const iw = meta.width || 400;
  const ih = meta.height || 400;
  // Tighter crop focused on the face/head region
  const cropW = Math.round(iw * 0.68);
  const cropH = Math.round(ih * 0.68);
  const left = Math.round((iw - cropW) * 0.46);
  const top = Math.round(ih * 0.14);

  const { data } = await sharp(AVATAR_PATH)
    .extract({
      left: Math.max(0, Math.min(iw - cropW, left)),
      top: Math.max(0, Math.min(ih - cropH, top)),
      width: Math.min(iw, cropW),
      height: Math.min(ih, cropH),
    })
    .resize(40, 40, { fit: "cover" })
    .grayscale()
    .normalize()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const grid = [];
  for (let i = 0; i < data.length; i++) {
    // Store normalized brightness 0..6 (0 = darkest, 6 = brightest)
    const lum = data[i];
    const level = Math.min(6, Math.max(0, Math.floor((lum / 256) * 7)));
    grid.push(level);
  }
  return grid;
}

async function embedFontCss(regularBuf, boldBuf, textUsed) {
  const chars = Array.from(new Set([" ", ...textUsed])).join("");
  const regSubset = await subsetFont(regularBuf, chars, { targetFormat: "woff2" });
  const boldSubset = await subsetFont(boldBuf, chars, { targetFormat: "woff2" });
  return `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${regSubset.toString("base64")}) format('woff2');
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${boldSubset.toString("base64")}) format('woff2');
    }
  `;
}

function wrapSvg({ width, height, title, css, body, fontCss }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escXml(title)}">
  <title>${escXml(title)}</title>
  <style>
    ${fontCss}
    svg { font-family: 'JetBrains Mono', monospace; }
    .mono { font-family: 'JetBrains Mono', monospace; }
    ${css}
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; transition: none !important; opacity: 1 !important; transform: none !important; }
    }
  </style>
  ${body}
</svg>`;
}

function sampleBadge(isSample, theme, x, y) {
  if (!isSample) return "";
  return `
    <g transform="translate(${x}, ${y})">
      <rect width="92" height="22" rx="6" fill="${theme.cardInner}" stroke="${theme.border}" stroke-width="1"/>
      <text x="46" y="15" text-anchor="middle" font-size="10" fill="${theme.muted}">Sample data</text>
    </g>
  `;
}

function computeStreaks(days) {
  let longest = 0;
  let longestStart = "";
  let longestEnd = "";
  let cur = 0;
  let curStart = "";
  let longestIndices = new Set();
  let curIndices = [];

  for (let i = 0; i < days.length; i++) {
    const d = days[i];
    if (d.contributionCount > 0) {
      if (cur === 0) curStart = d.date;
      cur++;
      curIndices.push(i);
      if (cur > longest) {
        longest = cur;
        longestStart = curStart;
        longestEnd = d.date;
        longestIndices = new Set(curIndices);
      }
    } else {
      cur = 0;
      curIndices = [];
    }
  }

  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) current++;
    else if (i === days.length - 1) continue;
    else break;
  }

  return { longest, longestStart, longestEnd, current, longestIndices };
}

function renderHeaderCard(config, portraitGrid, theme, fontCss) {
  const W = 1280;
  const H = 420;
  const text = `${config.shortName} ${config.role} ${config.location} @${config.username}`;

  // Left: 40x40 portrait grid
  const cell = 7.5;
  const gap = 1.5;
  const step = cell + gap;
  const pX = 48;
  const pY = 30;
  const portraitRects = [];
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const level = portraitGrid[y * 40 + x];
      if (level < 0) continue;
      // Dark mode: brighter skin/highlights -> brighter red/coral (6), dark shadows -> deep shade (0).
      // Light mode: darker hair/eyes -> deep shade (6), bright highlights -> soft tint (0).
      const idx = theme === THEMES.dark ? level : 6 - level;
      const color = theme.portraitShades[idx];
      const delay = (((x + y) % 40) * 0.035).toFixed(2);
      portraitRects.push(
        `<rect class="sq" x="${(pX + x * step).toFixed(1)}" y="${(pY + y * step).toFixed(1)}" width="${cell}" height="${cell}" rx="2" fill="${color}" style="animation-delay:${delay}s"/>`,
      );
    }
  }

  // Right: 5x7 pixel font name on contribution grid
  const nameUpper = (config.shortName || "ABHINAV").toUpperCase().slice(0, 8);
  const colsPerChar = 5;
  const charGap = 1;
  const totalCols = nameUpper.length * colsPerChar + (nameUpper.length - 1) * charGap;
  const gridCols = Math.max(totalCols + 4, 46);
  const gridRows = 11;
  const sqSize = 12;
  const sqGap = 3;
  const gStartX = 486;
  const gStartY = 68;
  const offsetCol = Math.floor((gridCols - totalCols) / 2);
  const offsetRow = 2;

  const activeSet = new Set();
  let cursorCol = offsetCol;
  for (const ch of nameUpper) {
    const glyph = PIXEL_FONT_5X7[ch] || PIXEL_FONT_5X7[" "];
    const w = glyph[0].length;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < w; c++) {
        if (glyph[r][c] === "1") {
          activeSet.add(`${cursorCol + c},${offsetRow + r}`);
        }
      }
    }
    cursorCol += w + charGap;
  }

  const rand = seededRand(1337);
  const nameSquares = [];
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const sx = gStartX + c * (sqSize + sqGap);
      const sy = gStartY + r * (sqSize + sqGap);
      const isLit = activeSet.has(`${c},${r}`);
      const baseColor = theme.squares[0];
      if (isLit) {
        const delay = (0.3 + c * 0.038).toFixed(2);
        nameSquares.push(
          `<rect x="${sx}" y="${sy}" width="${sqSize}" height="${sqSize}" rx="3" fill="${baseColor}"/>` +
            `<rect class="lit" x="${sx}" y="${sy}" width="${sqSize}" height="${sqSize}" rx="3" fill="${theme.squares[3]}" style="animation-delay:${delay}s"/>`,
        );
      } else {
        const ambient = rand() > 0.72 ? theme.squares[1] : baseColor;
        nameSquares.push(
          `<rect x="${sx}" y="${sy}" width="${sqSize}" height="${sqSize}" rx="3" fill="${ambient}"/>`,
        );
      }
    }
  }

  const body = `
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="2"/>
    <rect x="42" y="24" width="372" height="372" rx="14" fill="${theme.cardInner}" stroke="${theme.border}" stroke-width="1"/>
    ${portraitRects.join("")}
    <rect x="444" y="24" width="792" height="252" rx="14" fill="${theme.cardInner}" stroke="${theme.border}" stroke-width="1"/>
    ${nameSquares.join("")}
    <text x="456" y="324" font-size="22" font-weight="700" fill="${theme.text}">${escXml(config.role)}</text>
    <g transform="translate(456, 352)">
      <rect width="12" height="12" rx="3" y="2" fill="${theme.accent}"/>
      <text x="22" y="13" font-size="16" fill="${theme.muted}">${escXml(config.location)}  ·  @${escXml(config.username)}</text>
    </g>
  `;

  const css = `
    .sq { animation: sqPop 12s ease-in-out infinite; }
    .lit { animation: litSweep 12s ease-in-out infinite; }
    @keyframes sqPop {
      0%, 8% { opacity: 0.15; }
      18%, 84% { opacity: 1; }
      94%, 100% { opacity: 0.15; }
    }
    @keyframes litSweep {
      0%, 10% { opacity: 0.12; }
      26%, 80% { opacity: 1; }
      84% { filter: brightness(1.3); }
      94%, 100% { opacity: 0.12; }
    }
  `;

  return {
    textUsed: text,
    svg: wrapSvg({ width: W, height: H, title: `${config.shortName} Header`, css, body, fontCss }),
  };
}

function renderAboutCard(config, theme, fontCss) {
  const W = 1280;
  const H = 264;
  const commits = config.commits.slice(0, 4);
  let textUsed = "about git log --graph (HEAD -> main) ";
  const rows = commits.map((c, idx) => {
    const hash = crypto.createHash("sha1").update(c.message).digest("hex").slice(0, 7);
    const isHead = idx === 0;
    const headTag = isHead ? "(HEAD -> main) " : "";
    textUsed += `${hash} ${headTag}${c.message} ${c.date} `;
    const y = 92 + idx * 42;
    const delay = (idx * 0.28).toFixed(2);
    return `
      <g class="commit-row" style="animation-delay:${delay}s">
        <rect x="44" y="${y - 7}" width="14" height="14" rx="3" fill="${isHead ? theme.accent : theme.squares[2]}"/>
        <text x="76" y="${y + 4}" font-size="14" fill="${theme.accent}" font-weight="700">${hash}</text>
        ${isHead ? `<text x="150" y="${y + 4}" font-size="13" fill="${theme.squares[4]}" font-weight="700">(HEAD -&gt; main)</text>` : ""}
        <text x="${isHead ? 280 : 150}" y="${y + 4}" font-size="15" fill="${theme.text}">${escXml(c.message)}</text>
        <text x="1232" y="${y + 4}" text-anchor="end" font-size="13" fill="${theme.muted}">${escXml(c.date)}</text>
      </g>
    `;
  });

  const body = `
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="2"/>
    <text x="44" y="42" font-size="15" font-weight="700" fill="${theme.muted}">about · git log --graph</text>
    <line class="branch-line" x1="51" y1="88" x2="51" y2="220" stroke="${theme.border}" stroke-width="3" stroke-linecap="round"/>
    ${rows.join("")}
  `;

  const css = `
    .branch-line { stroke-dasharray: 140; animation: drawLine 12s ease-in-out infinite; }
    .commit-row { animation: rowFade 12s ease-in-out infinite; }
    @keyframes drawLine {
      0%, 5% { stroke-dashoffset: 140; }
      25%, 86% { stroke-dashoffset: 0; }
      95%, 100% { stroke-dashoffset: 140; }
    }
    @keyframes rowFade {
      0%, 6% { opacity: 0.15; transform: translateX(-8px); }
      20%, 85% { opacity: 1; transform: translateX(0); }
      95%, 100% { opacity: 0.15; transform: translateX(-8px); }
    }
  `;

  return {
    textUsed,
    svg: wrapSvg({ width: W, height: H, title: "About git log", css, body, fontCss }),
  };
}

function renderStackCard(config, theme, fontCss) {
  const W = 1280;
  const H = 286;
  const tools = config.stack.slice(0, 16);
  let textUsed = "stack · tools & frameworks ";
  const tiles = tools.map((tool, i) => {
    textUsed += tool.name + " ";
    const col = i % 8;
    const row = Math.floor(i / 8);
    const x = 44 + col * 150;
    const y = 70 + row * 96;
    const delay = (i * 0.08).toFixed(2);
    const d = getIconPath(tool.slug);
    const strokeMode = isStrokeFallback(tool.slug);
    const iconSvg = strokeMode
      ? `<path d="${d}" fill="none" stroke="${theme.accent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="${d}" fill="${theme.accent}"/>`;

    return `
      <g transform="translate(${x}, ${y})">
        <g class="tile" style="animation-delay:${delay}s">
          <rect width="136" height="82" rx="12" fill="${theme.cardInner}" stroke="${theme.border}" stroke-width="1.5"/>
          <g transform="translate(54, 16) scale(1.15)">${iconSvg}</g>
          <text x="68" y="66" text-anchor="middle" font-size="13" font-weight="700" fill="${theme.text}">${escXml(tool.name)}</text>
        </g>
      </g>
    `;
  });

  const body = `
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="2"/>
    <text x="44" y="42" font-size="15" font-weight="700" fill="${theme.muted}">stack · tools &amp; frameworks</text>
    ${tiles.join("")}
  `;

  const css = `
    .tile { animation: tileFlip 12s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes tileFlip {
      0%, 6% { opacity: 0.15; transform: scale(0.86); }
      18%, 85% { opacity: 1; transform: scale(1); }
      95%, 100% { opacity: 0.15; transform: scale(0.86); }
    }
  `;

  return {
    textUsed,
    svg: wrapSvg({ width: W, height: H, title: "Tech Stack", css, body, fontCss }),
  };
}

function renderStatsCard(ghData, theme, fontCss) {
  const W = 630;
  const H = 330;
  const items = [
    { label: "Commits", val: ghData.stats.commits },
    { label: "PRs", val: ghData.stats.prs },
    { label: "Issues", val: ghData.stats.issues },
    { label: "Stars", val: ghData.stats.stars },
    { label: "Repos", val: ghData.stats.repos },
  ];
  let textUsed = "stats · github activity Sample data ";
  const maxLog = Math.log10(Math.max(...items.map((x) => x.val), 10) + 1);
  const towers = items.map((item, idx) => {
    textUsed += `${item.label} ${item.val} `;
    const blocks = item.val === 0 ? 1 : Math.max(2, Math.min(10, Math.round((Math.log10(item.val + 1) / maxLog) * 10)));
    const cx = 76 + idx * 116;
    const baseY = 272;
    const blockH = 14;
    const blockGap = 4;
    const rects = [];
    for (let b = 0; b < blocks; b++) {
      const by = baseY - (b + 1) * (blockH + blockGap);
      const shadeIdx = Math.min(4, Math.floor((b / 10) * 5));
      const delay = (idx * 0.14 + b * 0.05).toFixed(2);
      rects.push(
        `<rect class="blk" x="${cx - 24}" y="${by}" width="48" height="${blockH}" rx="4" fill="${theme.squares[shadeIdx]}" style="animation-delay:${delay}s"/>`,
      );
    }
    const topY = baseY - blocks * (blockH + blockGap) - 10;
    return `
      ${rects.join("")}
      <text x="${cx}" y="${topY}" text-anchor="middle" font-size="16" font-weight="700" fill="${theme.text}">${item.val}</text>
      <text x="${cx}" y="298" text-anchor="middle" font-size="13" fill="${theme.muted}">${item.label}</text>
    `;
  });

  const body = `
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="2"/>
    <text x="32" y="40" font-size="15" font-weight="700" fill="${theme.muted}">stats · github activity</text>
    ${sampleBadge(ghData.isSample, theme, W - 118, 22)}
    ${towers.join("")}
  `;

  const css = `
    .blk { animation: dropIn 12s ease-in-out infinite; }
    @keyframes dropIn {
      0%, 6% { opacity: 0.15; transform: translateY(-16px); }
      22%, 85% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0.15; transform: translateY(-16px); }
    }
  `;

  return {
    textUsed,
    svg: wrapSvg({ width: W, height: H, title: "GitHub Stats", css, body, fontCss }),
  };
}

function renderLanguagesCard(ghData, theme, fontCss) {
  const W = 630;
  const H = 330;
  const langs = (ghData.languages || []).slice(0, 5);
  const totalSize = langs.reduce((acc, l) => acc + l.size, 0) || 1;
  let textUsed = "languages · top code share Sample data ";

  // Allocate 100 squares proportionally
  const counts = langs.map((l) => Math.round((l.size / totalSize) * 100));
  let diff = 100 - counts.reduce((a, b) => a + b, 0);
  if (counts.length > 0) counts[0] += diff;

  const palette = [...theme.squares].reverse();
  const squareFills = [];
  langs.forEach((l, idx) => {
    const color = palette[idx % palette.length];
    for (let k = 0; k < Math.max(0, counts[idx]); k++) {
      if (squareFills.length < 100) squareFills.push(color);
    }
  });
  while (squareFills.length < 100) squareFills.push(theme.squares[0]);

  const gridSquares = [];
  const startX = 36;
  const startY = 76;
  for (let i = 0; i < 100; i++) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const delay = (i * 0.018).toFixed(2);
    gridSquares.push(
      `<rect class="lsq" x="${startX + col * 22}" y="${startY + row * 22}" width="18" height="18" rx="4" fill="${squareFills[i]}" style="animation-delay:${delay}s"/>`,
    );
  }

  const legend = langs.map((l, idx) => {
    const pct = ((l.size / totalSize) * 100).toFixed(1);
    textUsed += `${l.name} ${pct}% `;
    const ly = 96 + idx * 40;
    const color = palette[idx % palette.length];
    return `
      <rect x="292" y="${ly - 12}" width="14" height="14" rx="4" fill="${color}"/>
      <text x="316" y="${ly}" font-size="14" font-weight="700" fill="${theme.text}">${escXml(l.name)}</text>
      <text x="594" y="${ly}" text-anchor="end" font-size="14" fill="${theme.muted}">${pct}%</text>
    `;
  });

  const body = `
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="2"/>
    <text x="32" y="40" font-size="15" font-weight="700" fill="${theme.muted}">languages · top code share</text>
    ${sampleBadge(ghData.isSample, theme, W - 118, 22)}
    ${gridSquares.join("")}
    ${legend.join("")}
  `;

  const css = `
    .lsq { animation: langPop 12s ease-in-out infinite; }
    @keyframes langPop {
      0%, 6% { opacity: 0.18; }
      26%, 85% { opacity: 1; }
      95%, 100% { opacity: 0.18; }
    }
  `;

  return {
    textUsed,
    svg: wrapSvg({ width: W, height: H, title: "Languages", css, body, fontCss }),
  };
}

function renderStreakCard(ghData, theme, fontCss) {
  const W = 1280;
  const H = 264;
  const days = ghData.days.slice(-364);
  const { longest, longestStart, longestEnd, current, longestIndices } = computeStreaks(days);

  let textUsed = `streak · contributions total current longest ${ghData.totalContributions} ${current} ${longest} ${longestStart} ${longestEnd} Sample data `;
  const levelToColor = {
    NONE: theme.squares[0],
    FIRST_QUARTILE: theme.squares[1],
    SECOND_QUARTILE: theme.squares[2],
    THIRD_QUARTILE: theme.squares[3],
    FOURTH_QUARTILE: theme.squares[4],
  };

  const rects = [];
  const gx = 44;
  const gy = 76;
  for (let i = 0; i < days.length; i++) {
    const col = Math.floor(i / 7);
    const row = i % 7;
    const d = days[i];
    const inLongest = longestIndices.has(i);
    const color = levelToColor[d.contributionLevel] || theme.squares[0];
    if (inLongest) {
      const delay = (0.3 + (col % 25) * 0.04).toFixed(2);
      rects.push(
        `<rect class="strk" x="${gx + col * 16}" y="${gy + row * 16}" width="12" height="12" rx="3" fill="${theme.squares[4]}" style="animation-delay:${delay}s"/>`,
      );
    } else {
      rects.push(
        `<rect x="${gx + col * 16}" y="${gy + row * 16}" width="12" height="12" rx="3" fill="${color}"/>`,
      );
    }
  }

  const statsX = 918;
  const body = `
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="2"/>
    <text x="44" y="42" font-size="15" font-weight="700" fill="${theme.muted}">streak · year of contributions</text>
    ${sampleBadge(ghData.isSample, theme, W - 124, 22)}
    ${rects.join("")}
    <g transform="translate(${statsX}, 74)">
      <rect width="318" height="154" rx="12" fill="${theme.cardInner}" stroke="${theme.border}" stroke-width="1"/>
      <text x="20" y="34" font-size="12" fill="${theme.muted}">TOTAL CONTRIBUTIONS</text>
      <text x="298" y="36" text-anchor="end" font-size="22" font-weight="700" fill="${theme.text}">${ghData.totalContributions}</text>
      <text x="20" y="78" font-size="12" fill="${theme.muted}">CURRENT STREAK</text>
      <text x="298" y="80" text-anchor="end" font-size="22" font-weight="700" fill="${theme.accent}">${current}d</text>
      <text x="20" y="122" font-size="12" fill="${theme.muted}">LONGEST STREAK</text>
      <text x="298" y="124" text-anchor="end" font-size="22" font-weight="700" fill="${theme.squares[4]}">${longest}d</text>
      <text x="20" y="142" font-size="10" fill="${theme.muted}">${escXml(longestStart || "—")} → ${escXml(longestEnd || "—")}</text>
    </g>
  `;

  const css = `
    .strk { animation: streakGlow 12s ease-in-out infinite; }
    @keyframes streakGlow {
      0%, 10% { opacity: 0.28; }
      28%, 85% { opacity: 1; }
      95%, 100% { opacity: 0.28; }
    }
  `;

  return {
    textUsed,
    svg: wrapSvg({ width: W, height: H, title: "Contribution Streak", css, body, fontCss }),
  };
}

function renderProjectsHeadingCard(theme, fontCss) {
  const W = 1280;
  const H = 68;
  const textUsed = "projects · featured repositories";
  const body = `
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="2"/>
    <rect x="28" y="27" width="14" height="14" rx="3" fill="${theme.accent}"/>
    <text x="54" y="39" font-size="16" font-weight="700" fill="${theme.text}">projects · featured repositories</text>
  `;
  return {
    textUsed,
    svg: wrapSvg({ width: W, height: H, title: "Featured Projects", css: "", body, fontCss }),
  };
}

function renderProjectCard(project, idx, theme, fontCss) {
  const W = 630;
  const H = 188;
  const textUsed = `${project.name} ${project.description} ${project.language} ${(project.tags || []).join(" ")}`;
  const desc = project.description.length > 74 ? project.description.slice(0, 71) + "..." : project.description;

  let tagX = 32;
  const tagChips = (project.tags || []).slice(0, 3).map((tag) => {
    const w = tag.length * 8.5 + 22;
    const chip = `
      <rect x="${tagX}" y="132" width="${w}" height="26" rx="7" fill="${theme.cardInner}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${tagX + w / 2}" y="149" text-anchor="middle" font-size="12" fill="${theme.muted}">${escXml(tag)}</text>
    `;
    tagX += w + 8;
    return chip;
  });

  const delay = (idx * 0.16).toFixed(2);
  const body = `
    <g class="proj" style="animation-delay:${delay}s">
      <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="2"/>
      <rect x="32" y="30" width="12" height="12" rx="3" fill="${theme.accent}"/>
      <text x="54" y="42" font-size="20" font-weight="700" fill="${theme.text}">${escXml(project.name)}</text>
      <text x="596" y="41" text-anchor="end" font-size="13" fill="${theme.muted}">${escXml(project.language)}</text>
      <text x="32" y="88" font-size="14" fill="${theme.muted}">${escXml(desc)}</text>
      ${tagChips.join("")}
    </g>
  `;

  const css = `
    .proj { animation: projFade 12s ease-in-out infinite; }
    @keyframes projFade {
      0%, 5% { opacity: 0.25; }
      20%, 88% { opacity: 1; }
      96%, 100% { opacity: 0.25; }
    }
  `;

  return {
    textUsed,
    svg: wrapSvg({ width: W, height: H, title: project.name, css, body, fontCss }),
  };
}

function renderLinkCard(link, idx, theme, fontCss) {
  const W = 295;
  const H = 76;
  const d = getIconPath(link.slug);
  const strokeMode = isStrokeFallback(link.slug);
  const iconSvg = strokeMode
    ? `<path d="${d}" fill="none" stroke="${theme.accent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="${d}" fill="${theme.accent}"/>`;

  const delay = (idx * 0.12).toFixed(2);
  const body = `
    <g class="lnk" style="animation-delay:${delay}s">
      <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="2"/>
      <g transform="translate(36, 26)">${iconSvg}</g>
      <text x="76" y="44" font-size="16" font-weight="700" fill="${theme.text}">${escXml(link.label)}</text>
    </g>
  `;

  const css = `
    .lnk { animation: lnkPop 12s ease-in-out infinite; }
    @keyframes lnkPop {
      0%, 5% { opacity: 0.3; }
      18%, 88% { opacity: 1; }
      96%, 100% { opacity: 0.3; }
    }
  `;

  return {
    textUsed: link.label,
    svg: wrapSvg({ width: W, height: H, title: link.label, css, body, fontCss }),
  };
}

function renderFooterCard(theme, fontCss) {
  const W = 1280;
  const H = 116;
  const textUsed = "$ git push origin main Everything up-to-date";
  const sqCount = 34;
  const sqs = [];
  for (let i = 0; i < sqCount; i++) {
    const sx = 310 + i * 21;
    const delay = (0.2 + i * 0.045).toFixed(2);
    const color = theme.squares[Math.min(4, Math.floor((i / sqCount) * 4) + 1)];
    sqs.push(
      `<rect x="${sx}" y="48" width="15" height="15" rx="3" fill="${theme.squares[0]}"/>` +
        `<rect class="fsq" x="${sx}" y="48" width="15" height="15" rx="3" fill="${color}" style="animation-delay:${delay}s"/>`,
    );
  }

  const body = `
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="2"/>
    <text x="44" y="61" font-size="16" font-weight="700" fill="${theme.text}">$ git push origin main</text>
    ${sqs.join("")}
    <text class="done-txt" x="1236" y="61" text-anchor="end" font-size="15" font-weight="700" fill="${theme.accent}">Everything up-to-date</text>
  `;

  const css = `
    .fsq { animation: barFill 12s ease-in-out infinite; }
    .done-txt { animation: donePop 12s ease-in-out infinite; }
    @keyframes barFill {
      0%, 8% { opacity: 0.1; }
      30%, 86% { opacity: 1; }
      95%, 100% { opacity: 0.1; }
    }
    @keyframes donePop {
      0%, 26% { opacity: 0.15; }
      38%, 86% { opacity: 1; }
      95%, 100% { opacity: 0.15; }
    }
  `;

  return {
    textUsed,
    svg: wrapSvg({ width: W, height: H, title: "Footer git push", css, body, fontCss }),
  };
}

function pictureTag(name, alt, widthPct = "100%") {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />
  <img alt="${escXml(alt)}" src="profile/cards/${name}-dark.svg" width="${widthPct}" />
</picture>`;
}

async function buildCardWithEmbeddedFont(builderFn, regBuf, boldBuf, outPath) {
  // Pass 1: discover exact text used
  const probe = builderFn("");
  const fontCss = await embedFontCss(regBuf, boldBuf, probe.textUsed);
  // Pass 2: render final SVG with subsetted base64 font
  const final = builderFn(fontCss);
  await writeFile(outPath, final.svg, "utf8");
}

async function main() {
  const config = JSON.parse(await readFile(CONFIG_PATH, "utf8"));
  let ghData;
  if (existsSync(DATA_PATH)) {
    ghData = { isSample: false, ...JSON.parse(await readFile(DATA_PATH, "utf8")) };
  } else {
    ghData = sampleGithubData(config.username);
  }

  const regBuf = await readFile(FONT_REGULAR_PATH);
  const boldBuf = await readFile(FONT_BOLD_PATH);
  const portraitGrid = await loadPortraitGrid();

  await mkdir(CARDS_DIR, { recursive: true });

  for (const mode of ["light", "dark"]) {
    const theme = THEMES[mode];
    await buildCardWithEmbeddedFont(
      (f) => renderHeaderCard(config, portraitGrid, theme, f),
      regBuf,
      boldBuf,
      path.join(CARDS_DIR, `header-${mode}.svg`),
    );
    await buildCardWithEmbeddedFont(
      (f) => renderAboutCard(config, theme, f),
      regBuf,
      boldBuf,
      path.join(CARDS_DIR, `about-${mode}.svg`),
    );
    await buildCardWithEmbeddedFont(
      (f) => renderStackCard(config, theme, f),
      regBuf,
      boldBuf,
      path.join(CARDS_DIR, `stack-${mode}.svg`),
    );
    await buildCardWithEmbeddedFont(
      (f) => renderStatsCard(ghData, theme, f),
      regBuf,
      boldBuf,
      path.join(CARDS_DIR, `stats-${mode}.svg`),
    );
    await buildCardWithEmbeddedFont(
      (f) => renderLanguagesCard(ghData, theme, f),
      regBuf,
      boldBuf,
      path.join(CARDS_DIR, `languages-${mode}.svg`),
    );
    await buildCardWithEmbeddedFont(
      (f) => renderStreakCard(ghData, theme, f),
      regBuf,
      boldBuf,
      path.join(CARDS_DIR, `streak-${mode}.svg`),
    );
    await buildCardWithEmbeddedFont(
      (f) => renderProjectsHeadingCard(theme, f),
      regBuf,
      boldBuf,
      path.join(CARDS_DIR, `projects-heading-${mode}.svg`),
    );
    for (let i = 0; i < 4; i++) {
      const p = config.projects[i];
      if (!p) continue;
      await buildCardWithEmbeddedFont(
        (f) => renderProjectCard(p, i, theme, f),
        regBuf,
        boldBuf,
        path.join(CARDS_DIR, `project-${i}-${mode}.svg`),
      );
    }
    for (let i = 0; i < 4; i++) {
      const l = config.links[i];
      if (!l) continue;
      await buildCardWithEmbeddedFont(
        (f) => renderLinkCard(l, i, theme, f),
        regBuf,
        boldBuf,
        path.join(CARDS_DIR, `link-${i}-${mode}.svg`),
      );
    }
    await buildCardWithEmbeddedFont(
      (f) => renderFooterCard(theme, f),
      regBuf,
      boldBuf,
      path.join(CARDS_DIR, `footer-${mode}.svg`),
    );
  }

  // Write GitHub README.md
  const readme = `<p align="center">
${pictureTag("header", `${config.shortName} GitHub Profile Header`, "100%")}
</p>

<p align="center">
${pictureTag("about", "About Abhinav Kashyap git log", "100%")}
</p>

<p align="center">
${pictureTag("stack", "Tech Stack & Tools", "100%")}
</p>

<p align="center">
${pictureTag("stats", "GitHub Stats", "49%")}
${pictureTag("languages", "Top Languages", "49%")}
</p>

<p align="center">
${pictureTag("streak", "Contribution Streak", "100%")}
</p>

<p align="center">
${pictureTag("projects-heading", "Featured Projects", "100%")}
</p>

<p align="center">
<a href="${escXml(config.projects[0].url)}">${pictureTag("project-0", config.projects[0].name, "49%")}</a>
<a href="${escXml(config.projects[1].url)}">${pictureTag("project-1", config.projects[1].name, "49%")}</a>
</p>

<p align="center">
<a href="${escXml(config.projects[2].url)}">${pictureTag("project-2", config.projects[2].name, "49%")}</a>
<a href="${escXml(config.projects[3].url)}">${pictureTag("project-3", config.projects[3].name, "49%")}</a>
</p>

<p align="center">
${config.links
  .slice(0, 4)
  .map((l, i) => `<a href="${escXml(l.url)}">${pictureTag(`link-${i}`, l.label, "23%")}</a>`)
  .join("\n")}
</p>

<p align="center">
${pictureTag("footer", "git push origin main — Everything up-to-date", "100%")}
</p>
`;

  await writeFile(path.join(ROOT, "README.md"), readme, "utf8");

  // Write local preview HTML (Light & Dark at GitHub README width 896px)
  const renderPreviewColumn = (mode) => `
    <div class="col ${mode}">
      <h2>${mode.toUpperCase()} MODE</h2>
      <img src="/profile/cards/header-${mode}.svg" width="100%" />
      <img src="/profile/cards/about-${mode}.svg" width="100%" />
      <img src="/profile/cards/stack-${mode}.svg" width="100%" />
      <div class="pair">
        <img src="/profile/cards/stats-${mode}.svg" width="49%" />
        <img src="/profile/cards/languages-${mode}.svg" width="49%" />
      </div>
      <img src="/profile/cards/streak-${mode}.svg" width="100%" />
      <img src="/profile/cards/projects-heading-${mode}.svg" width="100%" />
      <div class="pair">
        <img src="/profile/cards/project-0-${mode}.svg" width="49%" />
        <img src="/profile/cards/project-1-${mode}.svg" width="49%" />
      </div>
      <div class="pair">
        <img src="/profile/cards/project-2-${mode}.svg" width="49%" />
        <img src="/profile/cards/project-3-${mode}.svg" width="49%" />
      </div>
      <div class="links">
        <img src="/profile/cards/link-0-${mode}.svg" width="23.5%" />
        <img src="/profile/cards/link-1-${mode}.svg" width="23.5%" />
        <img src="/profile/cards/link-2-${mode}.svg" width="23.5%" />
        <img src="/profile/cards/link-3-${mode}.svg" width="23.5%" />
      </div>
      <img src="/profile/cards/footer-${mode}.svg" width="100%" />
    </div>
  `;

  const previewHtml = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>AbhinavKashyap-21 · Profile Cards Preview</title>
  <style>
    body { margin: 0; font-family: system-ui, sans-serif; background: #0d1117; color: #e6edf3; padding: 24px; }
    .wrap { display: flex; flex-direction: column; gap: 36px; align-items: center; }
    .col { width: min(896px, 95vw); padding: 24px; border-radius: 16px; display: flex; flex-direction: column; gap: 10px; }
    .col.dark { background: #0d1117; border: 1px solid #30363d; }
    .col.light { background: #ffffff; color: #1f2328; border: 1px solid #d0d7de; }
    .pair, .links { display: flex; justify-content: space-between; gap: 8px; }
    h2 { margin: 0 0 8px; font-size: 13px; letter-spacing: 0.08em; opacity: 0.75; }
  </style>
</head>
<body>
  <div class="wrap">
    ${renderPreviewColumn("dark")}
    ${renderPreviewColumn("light")}
  </div>
</body>
</html>`;

  await writeFile(path.join(__dirname, "preview.html"), previewHtml, "utf8");
  console.log(`Rendered 32 SVG cards (16 light + 16 dark), README.md, and profile/preview.html.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
