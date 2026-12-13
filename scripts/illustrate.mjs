// Process rendered articles so drafts and future essays follow Astro's routing.
import sharp from "sharp";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = "dist/writing";
for (const dir of await readdir(root, { withFileTypes: true })) {
  if (!dir.isDirectory() || dir.name === "tags") continue;
  const dest = path.join(root, dir.name);
  const file = path.join(dest, "index.html");
  let html = await readFile(file, "utf8");
  const title = html.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1];
  if (!title) throw Error("Missing article title in " + file);
  let cover;
  let index = 0;
  for (const [tag, src] of html.matchAll(/<img\b[^>]*?\bsrc="([^"]+)"[^>]*>/g)) {
    let original;
    if (src.startsWith("/images/") && path.basename(src) === src.slice(8)) {
      original = await readFile(path.join("public", src));
    } else if (src.startsWith("https://www.rijksmuseum.nl/assets/")) {
      try {
        const response = await fetch(src.replaceAll("&amp;", "&"), { signal: AbortSignal.timeout(8000) });
        if (!response.ok) throw Error(String(response.status));
        original = Buffer.from(await response.arrayBuffer());
        await sharp(original).metadata();
      } catch {
        console.warn("Museum image unavailable at build time. Keeping source URL.");
        continue;
      }
    } else continue;
    cover ??= original;
    const { width, height } = await sharp(original).metadata();
    const urls = [];
    for (const w of [...new Set([480, 800, 1240].map(n => Math.min(n, width)))]) {
      const name = 'art-' + index + '-' + w + '.webp';
      await sharp(original).resize(w).webp({ quality: 84 }).toFile(path.join(dest, name));
      urls.push(name + " " + w + "w");
    }
    const attrs = 'src="' + urls[0].split(" ")[0] + '" srcset="' + urls.join(", ") +
      '" sizes="(max-width: 660px) 94vw, 612px" width="' + width + '" height="' + height + '"';
    html = html.replace(tag, tag.replace(/ (width|height)="\d+"/g, "").replace('src="' + src + '"', attrs));
    index++;
  }
  await writeFile(file, html);
  const lines = [""];
  for (const word of title.split(" ")) {
    if ((lines.at(-1) + " " + word).length > 19 && lines.at(-1)) lines.push("");
    lines[lines.length - 1] = (lines.at(-1) + " " + word).trim();
  }
  const size = Math.min(60, 300 / lines.length, 1040 / Math.max(...lines.map(s => s.length)));
  const svg = '<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="1200" height="630" fill="#f3eee5"/><g fill="#2a241f" font-family="DejaVu Serif,serif">' +
    '<text x="68" y="100" font-size="32">Kári Finnsson</text>' +
    '<path d="M68 138H675" stroke="#93887b"/>' +
    lines.map((line,i) => '<text x="65" y="' + (342 + (i - (lines.length-1)/2)*size*1.23) +
      '" font-size="' + size + '">' + line + '</text>').join("") +
    '<text x="68" y="555" font-size="26">finnsson.co</text></g></svg>';
  const card = sharp(Buffer.from(svg));
  if (cover) card.composite([{ input: await sharp(cover).resize(455, 630).png().toBuffer(), left: 745, top: 0 }]);
  await card.jpeg({ quality: 90 }).toFile(path.join(dest, "share.jpg"));
}
