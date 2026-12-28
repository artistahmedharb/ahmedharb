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
  assert.equal(metaContent(html, "description"), "الموقع الرسمي للفنان أحمد حرب — أغنية شوق، أغانيه، الأرشيف، والمنصات الرسمية.");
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
  assert.match(html, /<div id="root"><main\b/);
  assert.match(html, /صوتك يستحق/);
  assert.match(html, /name="contact"/);
  assert.equal((html.match(/application\/ld\+json/g) ?? []).length, 0);
});

test("Vite client scripts and the public platform config remain available", async () => {
  const html = await readPage("index.html");
  assert.match(html, /<script[^>]+type="module"[^>]+src="\/assets\//);
  await fs.access(path.join(outputDir, "api", "platform", "config.js"));
});
