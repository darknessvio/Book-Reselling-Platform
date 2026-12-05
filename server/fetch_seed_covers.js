const fs = require("fs");
const path = require("path");

const ASSETS_DIR = path.join(__dirname, "seed-assets");
fs.mkdirSync(ASSETS_DIR, { recursive: true });

const seedContent = fs.readFileSync(path.join(__dirname, "scripts", "seed.js"), "utf8");
const booksMatch = seedContent.match(/const BOOKS = \[[\s\S]*?\n\];/);
if (!booksMatch) throw new Error("لم يتم العثور على مصفوفة BOOKS في scripts/seed.js");

const BOOKS = eval("(" + booksMatch[0].replace(/^const BOOKS = /, "").replace(/;$/, "") + ")");

async function downloadCover(isbn, title) {
  try {
    if (isbn) {
      const r1 = await fetch(`https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`);
      if (r1.ok) {
        const buf = Buffer.from(await r1.arrayBuffer());
        if (buf.length > 2500) return buf;
      }
    }
    const r2 = await fetch(`https://openlibrary.org/search.json?title=${encodeURIComponent(title)}&limit=3`);
    if (r2.ok) {
      const data = await r2.json();
      const doc = (data.docs || []).find((d) => d.cover_i);
      if (doc?.cover_i) {
        const r3 = await fetch(`https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg?default=false`);
        if (r3.ok) {
          const buf = Buffer.from(await r3.arrayBuffer());
          if (buf.length > 2500) return buf;
        }
      }
    }
  } catch {}
  return null;
}

(async () => {
  let okCount = 0;
  let fallbackCount = 0;

  for (let i = 0; i < BOOKS.length; i++) {
    const [, , title, , , , isbn, , coverFile] = BOOKS[i];
    if (/^cover\d+\.png$/i.test(coverFile)) continue;

    const targetPath = path.join(ASSETS_DIR, coverFile);
    if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 2500) {
      okCount++;
      continue;
    }

    const buf = await downloadCover(isbn, title);
    if (buf) {
      fs.writeFileSync(targetPath, buf);
      okCount++;
      console.log(`[${i + 1}/${BOOKS.length}] Downloaded: ${title} -> ${coverFile}`);
    } else {
      const fallbackSrc = path.join(ASSETS_DIR, `cover${(i % 7) + 1}.png`);
      if (fs.existsSync(fallbackSrc)) {
        fs.copyFileSync(fallbackSrc, targetPath);
      }
      fallbackCount++;
      console.log(`[${i + 1}/${BOOKS.length}] Fallback cover for: ${title}`);
    }
  }

  console.log(`\nDone! Real covers ready: ${okCount}, Fallback: ${fallbackCount}`);
})();