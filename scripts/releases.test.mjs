import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "dist", "public");
const expected = [
  { id: "maktoub-remix", title: "مكتوب على جبينك بطل (Remix)", direct: ["https://open.spotify.com/track/4Ci2l8dIrPKDzfXjpdXwS3", "https://music.apple.com/tr/album/6850727182?i=6850727185", "https://play.anghami.com/song/1320494342", "https://www.youtube.com/shorts/cAdZZo0ucFg", "https://vt.tiktok.com/ZStMeD5YJ/"] },
  { id: "shouq", title: "شوق", direct: ["https://vt.tiktok.com/ZStMJWLf2/"] },
  { id: "maktoub", title: "مكتوب على جبينك بطل", direct: ["https://www.youtube.com/shorts/zkhOzKkXiXo", "https://www.tiktok.com/@ahmedharb_official/video/7393034568179240200"] },
];
const icons = ["spotify", "applemusic", "youtube", "soundcloud", "deezer", "anghami", "tiktok"];
test("release cards are ordered with verified direct links, accessible labels, and explicit fallbacks", async () => {
  const html = await fs.readFile(path.join(output, "index.html"), "utf8");
  const cards = [...html.matchAll(/<article\b[^>]*class="release-card[^>]*>[\s\S]*?<\/article>/g)].map(x => x[0]);
  assert.equal(cards.length, 3);
  for (const [i, release] of expected.entries()) {
    const card = cards[i];
    assert.ok(card.includes(`id="release-${release.id}"`));
    assert.ok(card.includes(release.title));
    for (const link of release.direct) assert.ok(card.replaceAll("&amp;", "&").includes(link), `${release.id} must include ${link}`);
    for (const icon of icons) assert.ok(card.includes(`/icons/platforms/${icon}.svg`));
    assert.equal((card.match(/class="release-platform release-platform--/g) ?? []).length, 7);
    assert.equal((card.match(/aria-label="[^"]+ — (?:صفحة الفنان|مقطع الأغنية|الأغنية) على /g) ?? []).length, 7);
    assert.ok(card.includes("platform-fallback"));
  }
  assert.ok(cards[0].includes("٣١ ديسمبر ٢٠٢٦"));
  assert.ok(cards[0].includes("/images/maktoub-remix-cover.webp"));
  assert.ok(!cards[2].includes("https://vt.tiktok.com/ZStMeD5YJ/"), "remix TikTok clip must not be assigned to original");
  for (const icon of icons) {
    const svg = await fs.readFile(path.join(output, "icons", "platforms", `${icon}.svg`), "utf8");
    assert.match(svg, /<svg\b/);
  }
  await fs.access(path.join(output, "images", "maktoub-remix-cover.webp"));
});
