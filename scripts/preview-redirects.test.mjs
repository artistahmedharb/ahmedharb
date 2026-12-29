import assert from "node:assert/strict";
import test from "node:test";

const previewUrl = process.env.PREVIEW_URL;
const base = previewUrl ? new URL(previewUrl) : null;
const options = { skip: !base };
const aliases = new Map([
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

async function get(path) {
  return fetch(new URL(path, base), {
    redirect: "manual",
    signal: AbortSignal.timeout(30000),
  });
}

async function assertOneHop(source, destination, query = "") {
  const response = await get(source + query);
  assert.ok([301, 308].includes(response.status), `${source}: expected permanent redirect, got ${response.status}`);
  const location = response.headers.get("location");
  assert.ok(location, `${source}: missing Location`);
  const target = new URL(location, base);
  const expected = new URL(destination, base);
  assert.equal(target.origin, base.origin, `${source}: must stay on Preview, not go to Production`);
  assert.equal(target.pathname, expected.pathname, `${source}: incorrect redirect target`);
  assert.equal(target.hash, expected.hash, `${source}: missing target section`);
  if (query) {
    assert.equal(target.searchParams.get("utm_source"), "preview-check", `${source}: query parameters lost`);
  }
  await response.body?.cancel();
  const final = await get(target.href);
  assert.equal(final.status, 200, `${source}: destination must return 200 with no further redirect`);
  const html = await final.text();
  assert.match(html, /<main\b/, `${source}: target lacks prerendered content`);
  if (target.hash) {
    assert.ok(html.includes(`id="${target.hash.slice(1)}"`), `${source}: target section is absent`);
  }
  console.log(`${source}${query} -> ${response.status} ${location} -> 200 (one redirect)`);
}

for (const [source, destination] of aliases) {
  test(`Preview permanently redirects ${source} in one hop`, options, async () => {
    await assertOneHop(source, destination);
  });
}

for (const source of ["/about.html", "/contact.html", "/songs.html", "/studio.html"]) {
  test(`Preview preserves query parameters for ${source}`, options, async () => {
    await assertOneHop(source, aliases.get(source), "?utm_source=preview-check");
  });
}

for (const path of ["/", "/studio", "/ahmed-harb"]) {
  test(`Preview serves ${path} directly with unchanged canonical`, options, async () => {
    const response = await get(path);
    assert.equal(response.status, 200, `${path}: clean page must return 200 directly`);
    const html = await response.text();
    assert.match(html, /<main\b/);
    const canonical = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
    assert.equal(canonical, `https://ahmedharb.com${path}`);
    assert.match(html, /<script\b[^>]*type=["']application\/ld\+json["']/i);
    console.log(`${path} -> 200, canonical=${canonical}`);
  });
}

for (const path of ["/favicon.svg", "/sitemap.xml", "/robots.txt"]) {
  test(`Preview serves ${path}`, options, async () => {
    const response = await get(path);
    assert.equal(response.status, 200);
    const body = await response.text();
    if (path === "/favicon.svg") assert.match(body, /<svg\b/);
    if (path === "/sitemap.xml") {
      const urls = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
      assert.deepEqual(urls, ["https://ahmedharb.com/", "https://ahmedharb.com/studio", "https://ahmedharb.com/ahmed-harb"]);
    }
    if (path === "/robots.txt") assert.match(body, /Sitemap: https:\/\/ahmedharb\.com\/sitemap\.xml/);
  });
}

for (const path of ["/preview-route-does-not-exist-20261229", "/images/preview-missing-image.webp", "/assets/preview-missing-file.js"]) {
  test(`Preview returns real 404 for ${path}`, options, async () => {
    const response = await get(path);
    assert.equal(response.status, 404, `${path}: missing route/asset must not return SPA fallback 200`);
    await response.body?.cancel();
  });
}
