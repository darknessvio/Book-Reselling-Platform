const fs = require("fs");
const path = require("path");
const db = require("./src/config/db");
const env = require("./src/config/env");

const ASSETS_DIR = path.join(__dirname, "seed-assets");
fs.mkdirSync(ASSETS_DIR, { recursive: true });
fs.mkdirSync(env.uploadDir, { recursive: true });

const PALETTES = {
  Technology: { bg: "#13293D", accent: "#38BDF8", badge: "#1B3B5A", text: "#F8FAFC" },
  Fiction: { bg: "#3B1D5E", accent: "#F472B6", badge: "#522982", text: "#FDF4FF" },
  "Non-Fiction": { bg: "#3B1E1A", accent: "#E88D67", badge: "#562C25", text: "#FFF8F5" },
  Science: { bg: "#113A38", accent: "#2DD4BF", badge: "#195451", text: "#F0FDFA" },
  History: { bg: "#4A2511", accent: "#FBBF24", badge: "#693518", text: "#FFFBEB" },
  Education: { bg: "#1E2B58", accent: "#818CF8", badge: "#2B3D7A", text: "#EEF2FF" },
  Children: { bg: "#531936", accent: "#FB7185", badge: "#73234B", text: "#FFF1F2" },
  Other: { bg: "#27272A", accent: "#E07A5F", badge: "#3F3F46", text: "#FAFAFA" },
};

function esc(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapLines(text, maxChars = 20, maxLines = 4) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function buildCoverSvg(book, index) {
  const p = PALETTES[book.category] || PALETTES.Other;
  const titleLines = wrapLines(book.title, 19, 4);
  const authorLines = wrapLines(book.author, 25, 2);
  const isbnText = esc(book.isbn || `978-0-${String(100000 + index).padStart(6, "0")}`);

  const titleSvg = titleLines
    .map((line, i) => `<text x="48" y="${175 + i * 44}" font-family="Georgia, 'Times New Roman', serif" font-size="34" font-weight="bold" fill="${p.text}">${esc(line)}</text>`)
    .join("");

  const authorSvg = authorLines
    .map((line, i) => `<text x="48" y="${385 + i * 26}" font-family="Arial, sans-serif" font-size="20" fill="${p.accent}">${esc(line)}</text>`)
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
  <defs>
    <linearGradient id="spine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="400" height="600" fill="${p.bg}"/>
  <rect x="0" y="0" width="22" height="600" fill="url(#spine)"/>
  <rect x="48" y="46" width="304" height="508" fill="none" stroke="${p.accent}" stroke-opacity="0.35" stroke-width="1.5"/>
  <rect x="48" y="68" width="150" height="28" rx="4" fill="${p.badge}"/>
  <text x="58" y="87" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="${p.accent}">${esc(book.category || "Book")}</text>
  <line x1="48" y1="125" x2="140" y2="125" stroke="${p.accent}" stroke-width="3"/>
  ${titleSvg}
  <line x1="48" y1="348" x2="352" y2="348" stroke="${p.accent}" stroke-opacity="0.3" stroke-width="1"/>
  ${authorSvg}
  <rect x="48" y="468" width="304" height="64" rx="4" fill="#ffffff" fill-opacity="0.92"/>
  <text x="200" y="496" text-anchor="middle" font-family="monospace" font-size="15" fill="#111827">ISBN ${isbnText}</text>
  <text x="200" y="520" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" fill="#4b5563">${esc(book.condition || "New")} • ${esc(book.price)} EGP</text>
</svg>`;
}

(async () => {
  try {
    const [rows] = await db.query(`
      SELECT b.id, b.title, b.author, b.isbn, b.book_condition AS \`condition\`, b.price, c.name AS category
      FROM books b
      LEFT JOIN categories c ON b.category_id = c.id
      ORDER BY b.id ASC
    `);

    for (let i = 0; i < rows.length; i++) {
      const book = rows[i];
      const baseName = `book_${String(i + 1).padStart(3, "0")}.svg`;
      const assetFile = path.join(ASSETS_DIR, baseName);
      const uploadFileName = `seed-${baseName}`;
      const uploadPath = path.join(env.uploadDir, uploadFileName);

      const svg = buildCoverSvg(book, i + 1);
      fs.writeFileSync(assetFile, svg, "utf8");
      fs.copyFileSync(assetFile, uploadPath);

      await db.query("UPDATE books SET image = ? WHERE id = ?", [`/uploads/${uploadFileName}`, book.id]);
    }

    console.log(`Generated & linked real covers for all ${rows.length} books.`);
  } catch (err) {
    console.error("Error generating covers:", err.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
})();