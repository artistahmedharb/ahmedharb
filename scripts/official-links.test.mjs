import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDir = path.join(projectRoot, "dist", "public");

const songLinks = {
  shouq: "https://vt.tiktok.com/ZStMJWLf2/",
  remixTiktok: "https://vt.tiktok.com/ZStMeD5YJ/",
  maktoub: "https://www.youtube.com/shorts/zkhOzKkXiXo",
};

const oldSongLinks = [
  "https://vt.tiktok.com/ZStY7qjTw/",
  "https://vt.tiktok.com/ZStYvN3Vs/",
];

const groupHeadings = [
  "الموسيقى والاستماع",
  "الفيديو والبث",
  "التواصل والمجتمع",
  "الملفات المهنية والمجتمعية",
];

const platformLinks = {
  Spotify: "https://open.spotify.com/artist/7scJ4mmIBkhb2cbKcpVxyZ",
  "Apple Music": "https://music.apple.com/tr/artist/ahmed-harb/1768548127",
  SoundCloud: "https://soundcloud.com/ahmed-harb-33336261",
  Deezer: "https://www.deezer.com/artist/281453641",
  Anghami: "https://open.anghami.com/FhSif8z3f9b",
  YouTube: "https://www.youtube.com/@ahmedharbOfficialPage",
  Twitch: "https://www.twitch.tv/ahmedharbofficial",
  TikTok: "https://www.tiktok.com/@ahmedharb_official",
  Instagram: "https://www.instagram.com/official_ahmedharb",
  Facebook: "https://www.facebook.com/ahmedturke2020",
  Telegram: "https://t.me/ahmedharbofficial",
  Reddit: "https://www.reddit.com/user/ahmedharbofficial/",
  LinkedIn: "https://www.linkedin.com/in/ahmedharbofficial",
  InterNations: "https://www.internations.org/profile/6526335",
  "Google Profile": "https://profile.google/@ahmedharb_official",
};

const excludedIdentityUrls = [
  platformLinks.SoundCloud,
  platformLinks.Anghami,
  "https://soundon.global/",
  "https://discord.com/users/ahmedharbofficial",
];

async function readPage(file) {
  return fs.readFile(path.join(outputDir, file), "utf8");
}

function decodeHtml(value) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

function anchors(html) {
  return [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].map((match) => ({
    attrs: match[1],
    text: decodeHtml(match[2].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim(),
    href: decodeHtml(match[1].match(/\bhref=["']([^"']*)["']/i)?.[1] ?? ""),
  }));
}

function canonical(html) {
  return html.match(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/i)?.[0]
    ?.match(/\bhref=["']([^"']*)["']/i)?.[1] ?? null;
}

function structuredData(html) {
  return [...html.matchAll(/<script\b(?=[^>]*\btype=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => JSON.parse(match[1]));
}

function allSameAs(data) {
  return data.flatMap((entry) => [
    ...(Array.isArray(entry.sameAs) ? entry.sameAs : []),
    ...(Array.isArray(entry.mainEntity?.sameAs) ? entry.mainEntity.sameAs : []),
    ...(Array.isArray(entry["@graph"]) ? allSameAs(entry["@graph"]) : []),
  ]);
}

function assertTrackedUrl(url, expectedBase) {
  assert.equal(url.split("?")[0], expectedBase);
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get("utm_source"), "ahmedharb");
  assert.equal(parsed.searchParams.getAll("utm_source").length, 1);
  assert.equal(parsed.searchParams.get("utm_medium"), "official_site");
  assert.equal(parsed.searchParams.get("utm_campaign"), "maktoub-remix");
}

test("home and artist profile use the approved song TikTok URLs and reject legacy URLs", async () => {
  const [home, profile] = await Promise.all([readPage("index.html"), readPage("ahmed-harb.html")]);
  assert.equal(canonical(home), "https://ahmedharb.com/");
  assert.equal(canonical(profile), "https://ahmedharb.com/ahmed-harb");

  for (const html of [home, profile]) {
    assert.ok(html.includes(songLinks.shouq), "approved Shouq URL must remain exact");
    assert.ok(html.includes(songLinks.maktoub), "approved Maktoub URL must remain exact");
    for (const oldUrl of oldSongLinks) assert.ok(!html.includes(oldUrl), `legacy song URL must be absent: ${oldUrl}`);
  }
});

test("home renders all official platform groups, links, handles, and safe UTM query strings", async () => {
  const html = await readPage("index.html");
  const pageAnchors = anchors(html);

  for (const heading of groupHeadings) assert.ok(html.includes(heading), `group heading must be rendered: ${heading}`);
  for (const [name, baseUrl] of Object.entries(platformLinks)) {
    assert.ok(html.includes(name), `platform name must be rendered: ${name}`);
    const matching = pageAnchors.find((anchor) => anchor.href.startsWith(baseUrl) && anchor.href.includes("utm_source=ahmedharb"));
    assert.ok(matching, `platform must have an anchor: ${name}`);
    assertTrackedUrl(matching.href, baseUrl);
  }

  assert.match(html, /@AhmedHarb_Ps/);
  assert.match(html, /ahmedharbofficial/);
  assert.ok(pageAnchors.some(({ href }) => /^https:\/\/x\.com\/AhmedHarb_Ps\?/.test(href)), "X profile must be linked");
  assert.ok(!pageAnchors.some(({ href }) => /(?:twitter\.com|discord(?:app)?\.com)/i.test(href)));
  assert.doesNotMatch(html, /SoundOn/i);
});

test("both pages expose only approved identity sameAs URLs", async () => {
  const [home, profile] = await Promise.all([readPage("index.html"), readPage("ahmed-harb.html")]);
  for (const html of [home, profile]) {
    const sameAs = allSameAs(structuredData(html));
    assert.ok(sameAs.includes(platformLinks.TikTok));
    assert.ok(sameAs.includes(platformLinks.Instagram));
    for (const excluded of excludedIdentityUrls) assert.ok(!sameAs.includes(excluded), `excluded sameAs URL: ${excluded}`);
  }
});
