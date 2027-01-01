import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDir = path.join(projectRoot, "dist", "public");
const pageFiles = ["index.html", "studio.html", "ahmed-harb.html"];
const expectedCanonical = {
  "index.html": "https://ahmedharb.com/",
  "studio.html": "https://ahmedharb.com/studio",
  "ahmed-harb.html": "https://ahmedharb.com/ahmed-harb",
};

async function readOutput(file) {
  return fs.readFile(path.join(outputDir, file), "utf8");
}

async function readSource(file) {
  return fs.readFile(path.join(projectRoot, file), "utf8");
}

function attribute(tag, name) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return tag.match(new RegExp(`(?:^|\\s)${escapedName}\\s*=\\s*(["'])(.*?)\\1`, "i"))?.[2] ?? null;
}

function tags(html, tagName) {
  return [...html.matchAll(new RegExp(`<${tagName}\\b[^>]*>`, "gi"))].map(match => match[0]);
}

function canonicalLinks(html) {
  return tags(html, "link").filter(tag => attribute(tag, "rel")?.toLowerCase() === "canonical");
}

function metadataValues(html, attributeName, key) {
  return tags(html, "meta")
    .filter(tag => attribute(tag, attributeName)?.toLowerCase() === key.toLowerCase())
    .map(tag => attribute(tag, "content"));
}

function oneMarkedElement(html, tagName, marker) {
  const markerName = marker.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = [...html.matchAll(new RegExp(`<${tagName}\\b(?=[^>]*\\b${markerName}\\b)[^>]*>[\\s\\S]*?<\\/${tagName}\\s*>`, "gi"))];
  assert.equal(matches.length, 1, `expected exactly one ${tagName}[${marker}]`);
  return matches[0][0];
}

function jsonLd(html, pageName) {
  const scripts = [...html.matchAll(/<script\b(?=[^>]*\btype=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script\s*>/gi)];
  assert.equal(scripts.length, 1, `${pageName} should have exactly one JSON-LD script`);
  try {
    return JSON.parse(scripts[0][1]);
  } catch (error) {
    assert.fail(`${pageName} JSON-LD is invalid JSON: ${error.message}`);
  }
}

function hrefs(html) {
  return tags(html, "a").map(tag => attribute(tag, "href")).filter(Boolean);
}

function allTextValues(value, keyName, found = []) {
  if (Array.isArray(value)) {
    for (const item of value) allTextValues(item, keyName, found);
  } else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      if (key === keyName) found.push(child);
      allTextValues(child, keyName, found);
    }
  }
  return found;
}

test("all prerendered pages share byte-identical site header and footer", async () => {
  const htmlPages = await Promise.all(pageFiles.map(readOutput));
  const headers = htmlPages.map(html => oneMarkedElement(html, "header", "data-site-header"));
  const footers = htmlPages.map(html => oneMarkedElement(html, "footer", "data-site-footer"));

  assert.equal(headers[1], headers[0], "studio header differs from home header");
  assert.equal(headers[2], headers[0], "artist header differs from home header");
  assert.equal(footers[1], footers[0], "studio footer differs from home footer");
  assert.equal(footers[2], footers[0], "artist footer differs from home footer");
  assert.ok(footers[0].includes(`© ${new Date().getFullYear()} أحمد حرب`), "shared footer must show the current year");

  for (const html of htmlPages) {
    const nav = oneMarkedElement(html, "header", "data-site-header");
    for (const expectedHref of ["/ahmed-harb", "/#archive", "/#platforms", "/studio"]) {
      assert.ok(hrefs(nav).includes(expectedHref), `shared header is missing ${expectedHref}`);
    }
  }
});

for (const file of pageFiles) {
  test(`${file} has one main, one h1, image alt attributes, and unique IDs/metadata`, async () => {
    const html = await readOutput(file);
    assert.equal(tags(html, "main").length, 1, `${file} must contain exactly one main`);
    assert.equal(tags(html, "h1").length, 1, `${file} must contain exactly one h1`);

    for (const image of tags(html, "img")) {
      assert.notEqual(attribute(image, "alt"), null, `${file} contains an image without an alt attribute`);
    }

    const ids = [...html.matchAll(/\bid=["']([^"']+)["']/gi)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, `${file} contains duplicate id attributes`);

    const canonicals = canonicalLinks(html);
    assert.equal(canonicals.length, 1, `${file} must contain one canonical link`);
    assert.equal(attribute(canonicals[0], "href"), expectedCanonical[file]);
    assert.equal(tags(html, "title").length, 1, `${file} must contain exactly one title`);

    const seenMetadata = new Set();
    for (const meta of tags(html, "meta")) {
      for (const keyName of ["name", "property"]) {
        const key = attribute(meta, keyName)?.toLowerCase();
        if (!key) continue;
        const compositeKey = `${keyName}:${key}`;
        assert.ok(!seenMetadata.has(compositeKey), `${file} has duplicate ${compositeKey} metadata`);
        seenMetadata.add(compositeKey);
      }
    }

    for (const property of ["og:title", "og:description", "og:url", "og:image"]) {
      assert.equal(metadataValues(html, "property", property).length, 1, `${file} must contain one ${property}`);
    }
    assert.equal(metadataValues(html, "property", "og:url")[0], expectedCanonical[file]);
  });
}

test("studio uses direct WhatsApp/email links and has no data-collection form", async () => {
  const html = await readOutput("studio.html");
  const links = hrefs(html);
  assert.ok(links.some(href => href.startsWith("https://wa.me/905055500336")), "studio WhatsApp link is missing");
  assert.ok(links.some(href => href.startsWith("mailto:Ahmedharb44tiktok@gmail.com")), "studio email link is missing");
  assert.doesNotMatch(html, /<form\b/i, "studio must not render a form");
  assert.doesNotMatch(html, /\bname=["']contact["']/i, "studio must not render the retired contact field");
});

test("the site explicitly serves its brand favicon", async () => {
  const html = await readOutput("index.html");
  assert.match(html, /rel="icon"[^>]+href="\/favicon\.svg"/);
  const favicon = await fs.readFile(path.join(outputDir, "favicon.svg"), "utf8");
  assert.match(favicon, /<svg\b/);
  assert.match(favicon, />AH<\/text>/);
});

test("approved music and booking links remain in the prerendered home page", async () => {
  const html = await readOutput("index.html");
  const links = hrefs(html);
  assert.ok(links.some(href => href.startsWith("https://wa.me/905055500336")), "booking WhatsApp link is missing");
  assert.ok(links.some(href => href === "https://open.spotify.com/artist/7scJ4mmIBkhb2cbKcpVxyZ" || href.startsWith("https://open.spotify.com/artist/7scJ4mmIBkhb2cbKcpVxyZ?")), "approved Spotify artist link is missing");
  assert.ok(links.some(href => href === "https://soundcloud.com/ahmed-harb-33336261" || href.startsWith("https://soundcloud.com/ahmed-harb-33336261?")), "approved SoundCloud link is missing");
});

test("home archive contains only the single approved song card without a made-up year", async () => {
  const html = await readOutput("index.html");
  const archive = html.match(/<section\b(?=[^>]*\bid=["']archive["'])[^>]*>[\s\S]*?<\/section\s*>/i)?.[0];
  assert.ok(archive, "archive section is missing");
  const cards = [...archive.matchAll(/<article\b[\s\S]*?<\/article\s*>/gi)].map(match => match[0]);
  assert.equal(cards.length, 1, "archive must contain exactly one song card");
  assert.match(cards[0], /<h3\b[^>]*>\s*قالت حبيبي\s*<\/h3>/, "archive card must be قالت حبيبي");
  assert.doesNotMatch(cards[0], /2026/, "archive card must not show an unverified year");
});

test("each page has valid JSON-LD with verified recordings and dates", async () => {
  const home = jsonLd(await readOutput("index.html"), "home");
  const homeNodes = Array.isArray(home["@graph"]) ? home["@graph"] : [home];
  const artist = homeNodes.find(node => node["@type"] === "MusicGroup");
  const recordings = homeNodes.filter(node => node["@type"] === "MusicRecording");
  assert.ok(artist, "home JSON-LD must describe the artist as a MusicGroup");
  assert.equal(artist["@id"], "https://ahmedharb.com/#artist");
  assert.deepEqual(recordings.map(r => r.name), ["مكتوب على جبينك بطل (Remix)", "شوق", "مكتوب على جبينك بطل"]);
  assert.equal(recordings[0].datePublished, "2026-12-31");
  assert.equal(recordings[0].url, "https://open.spotify.com/track/4Ci2l8dIrPKDzfXjpdXwS3");
  for (const recording of recordings) {
    assert.equal(recording.byArtist?.["@id"], "https://ahmedharb.com/#artist");
    if (recording !== recordings[0]) {
      for (const dateKey of ["datePublished", "releaseDate", "dateCreated"]) {
        assert.deepEqual(allTextValues(recording, dateKey), [], `recording must not invent ${dateKey}`);
      }
    }
  }
  const studio = jsonLd(await readOutput("studio.html"), "studio");
  assert.equal(studio["@type"], "WebPage");
  assert.equal(studio.about?.["@type"], "MusicGroup");
  assert.equal(studio.about?.["@id"], "https://ahmedharb.com/#artist");
  const profile = jsonLd(await readOutput("ahmed-harb.html"), "artist profile");
  assert.equal(profile["@type"], "ProfilePage");
  assert.equal(profile.mainEntity?.["@type"], "Person");
});
test("sitemap source lists exactly the three canonical pages with the required date", async () => {
  const xml = await readSource("client/public/sitemap.xml");
  const entries = [...xml.matchAll(/<url\b[^>]*>([\s\S]*?)<\/url\s*>/gi)].map(match => match[1]);
  assert.equal(entries.length, 3, "sitemap must contain exactly three URLs");

  const urls = [];
  for (const [index, entry] of entries.entries()) {
    const locs = [...entry.matchAll(/<loc\b[^>]*>\s*([^<]+?)\s*<\/loc\s*>/gi)].map(match => match[1]);
    const dates = [...entry.matchAll(/<lastmod\b[^>]*>\s*([^<]+?)\s*<\/lastmod\s*>/gi)].map(match => match[1]);
    assert.equal(locs.length, 1, `sitemap entry ${index + 1} must have one loc`);
    assert.equal(dates.length, 1, `sitemap entry ${index + 1} must have one lastmod`);
    assert.equal(dates[0], "2026-12-29", `sitemap entry ${index + 1} has an unexpected date`);
    urls.push(locs[0]);
  }
  assert.deepEqual(urls, [
    "https://ahmedharb.com/",
    "https://ahmedharb.com/studio",
    "https://ahmedharb.com/ahmed-harb",
  ]);
});

test("robots source advertises the sitemap and excludes API/internal paths", async () => {
  const robots = await readSource("client/public/robots.txt");
  const lines = robots.split(/\r?\n/).map(line => line.trim());
  assert.ok(lines.includes("Sitemap: https://ahmedharb.com/sitemap.xml"));
  assert.ok(lines.includes("Disallow: /api/"));
  assert.ok(lines.includes("Disallow: /__manus__/"));
});

test("Vercel keeps the legacy aliases as permanent redirects and has no catch-all rewrite", async () => {
  const config = JSON.parse(await readSource("vercel.json"));
  const redirects = config.redirects ?? [];
  assert.equal(config.cleanUrls, false, "automatic extension redirects would create legacy redirect chains");
  const expected = new Map([
    ["/index", "/"],
    ["/index.html", "/"],
    ["/about", "/ahmed-harb"],
    ["/about.html", "/ahmed-harb"],
    ["/contact", "/#platforms"],
    ["/contact.html", "/#platforms"],
    ["/songs", "/#archive"],
    ["/songs.html", "/#archive"],
    ["/studio.html", "/studio"],
    ["/ahmed-harb.html", "/ahmed-harb"],
  ]);
  for (const [source, destination] of expected) {
    const matching = redirects.filter(rule => rule.source === source);
    assert.equal(matching.length, 1, `expected one redirect for ${source}`);
    assert.equal(matching[0].destination, destination);
    assert.equal(matching[0].permanent, true, `${source} redirect must be permanent`);
  }

  const rewrites = config.rewrites ?? [];
  assert.ok(Array.isArray(rewrites), "Vercel rewrites must be an array when configured");
  assert.deepEqual(rewrites, [
    { source: "/studio", destination: "/studio.html" },
    { source: "/ahmed-harb", destination: "/ahmed-harb.html" },
    { source: "/rss.xml", destination: "/api/rss?source=all" },
    { source: "/rss/youtube.xml", destination: "/api/rss?source=youtube" },
    { source: "/rss/tiktok.xml", destination: "/api/rss?source=tiktok" },
  ], "only real prerendered pages may receive explicit rewrites");
  for (const rule of rewrites) {
    assert.doesNotMatch(rule.source ?? "", /\(\.\*\)|:\w+\*/, "Vercel must not contain a catch-all rewrite");
  }
});

test("deployed page HTML excludes retired non-artist strings", async () => {
  const retiredStrings = [
    ["Turkey", " Life"].join(""),
    ["تر", "كيا لايف"].join(""),
    ["سيا", "ح"].join(""),
    ["link", "tr"].join(""),
    ["SING", "IR"].join(""),
  ];
  const htmlPages = await Promise.all(pageFiles.map(readOutput));
  for (const [index, html] of htmlPages.entries()) {
    for (const retired of retiredStrings) {
      assert.equal(html.toLowerCase().includes(retired.toLowerCase()), false, `${pageFiles[index]} contains a retired string`);
    }
  }
});
