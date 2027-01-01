import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDir = path.join(projectRoot, "dist", "public");

async function readPage(file) {
  return fs.readFile(path.join(outputDir, file), "utf8");
}

function metaContent(html, key, attribute = "name") {
  const tag = html.match(new RegExp(`<meta\\b(?=[^>]*\\b${attribute}=["']${key}["'])[^>]*>`, "i"))?.[0];
  return tag?.match(/\bcontent=["']([^"']*)["']/i)?.[1] ?? null;
}

function canonical(html) {
  const tag = html.match(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/i)?.[0];
  return tag?.match(/\bhref=["']([^"']*)["']/i)?.[1] ?? null;
}

test("home is prerendered with meaningful content and page-specific social metadata", async () => {
  const html = await readPage("index.html");
  assert.match(html, /<title>أحمد حرب — الموقع الرسمي<\/title>/);
  assert.equal(canonical(html), "https://ahmedharb.com/");
  assert.equal(metaContent(html, "description"), "الموقع الرسمي للفنان أحمد حرب — استمع إلى مكتوب على جبينك بطل (Remix)، شوق، وأغانيه على المنصات الرسمية.");
  assert.equal(metaContent(html, "og:url", "property"), "https://ahmedharb.com/");
  assert.equal(metaContent(html, "og:image", "property"), "https://ahmedharb.com/images/ahmed-harb-hero-800.webp");
  assert.equal(metaContent(html, "twitter:image"), "https://ahmedharb.com/images/ahmed-harb-hero-800.webp");
  assert.match(html, /<div id="root">[\s\S]*?<main\b/);
  assert.match(html, /<h1[^>]*>أحمد/);
  assert.match(html, /شوق/);
  assert.match(html, /\/images\/ahmed-harb-hero-800\.webp/);
  assert.match(html, /\/images\/palestine-biladi-video\.webp/);
  assert.equal((html.match(/application\/ld\+json/g) ?? []).length, 1);
});

test("studio has non-empty prerendered content and a distinct canonical and description", async () => {
  const html = await readPage("studio.html");
  assert.match(html, /<title>الاستوديو المجاني — أحمد حرب<\/title>/);
  assert.equal(canonical(html), "https://ahmedharb.com/studio");
  assert.equal(metaContent(html, "og:url", "property"), "https://ahmedharb.com/studio");
  assert.match(metaContent(html, "description"), /الاستوديو المجاني/);
  assert.match(html, /<div id="root">[\s\S]*?<main\b/);
  assert.match(html, /صوتك يستحق/);
  assert.match(html, /https:\/\/wa\.me\/905055500336/);
  assert.doesNotMatch(html, /<form\b|name="contact"/);
  assert.equal((html.match(/application\/ld\+json/g) ?? []).length, 1);
});

test("artist profile has initial content, approved SEO and structured artist identity", async () => {
  const html = await readPage("ahmed-harb.html");
  assert.match(html, /<html lang="ar" dir="rtl">/);
  assert.match(html, /<title>من هو أحمد حرب؟ الفنان الفلسطيني وأبرز أغانيه<\/title>/);
  assert.equal(canonical(html), "https://ahmedharb.com/ahmed-harb");
  assert.equal(metaContent(html, "description"), "تعرّف إلى أحمد حرب، الفنان الفلسطيني، وأبرز أعماله: شوق، مكتوب على جبينك بطل، وفلسطين بلادي. اكتشف هويته الفنية وروابط حساباته الرسمية.");
  assert.equal(metaContent(html, "robots"), "index,follow");
  assert.equal(metaContent(html, "og:type", "property"), "profile");
  assert.equal(metaContent(html, "og:url", "property"), "https://ahmedharb.com/ahmed-harb");
  assert.equal(metaContent(html, "og:site_name", "property"), "أحمد حرب");
  assert.equal(metaContent(html, "profile:first_name", "property"), "أحمد");
  assert.equal(metaContent(html, "profile:last_name", "property"), "حرب");
  assert.equal(metaContent(html, "profile:username", "property"), "ahmedharb_official");
  assert.equal(metaContent(html, "twitter:card"), "summary");
  assert.match(html, /<article\b/);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  assert.match(html, /شوق/);
  assert.match(html, /مكتوب على جبينك بطل/);
  assert.match(html, /فلسطين بلادي/);
  assert.match(html, /قالت حبيبي/);
  assert.match(html, /https:\/\/profile\.google\/@ahmedharb_official/);
  const scripts = [...html.matchAll(/<script\b(?=[^>]*\btype="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  const data = JSON.parse(scripts[0][1]);
  assert.equal(data["@type"], "ProfilePage");
  assert.equal(data.mainEntity["@type"], "Person");
  assert.equal(data.mainEntity.name, "أحمد حرب");
  assert.ok(data.mainEntity.sameAs.includes("https://www.youtube.com/@ahmedharbOfficialPage"));
  assert.equal((html.match(/hreflang/g) ?? []).length, 0);
  assert.match(await readPage("index.html"), /href="\/ahmed-harb">عن أحمد/);
});

test("Vite client scripts and the public platform config remain available", async () => {
  const html = await readPage("index.html");
  assert.match(html, /<script[^>]+type="module"[^>]+src="\/assets\//);
  await fs.access(path.join(outputDir, "api", "platform", "config.js"));
});
