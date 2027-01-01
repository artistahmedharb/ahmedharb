import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const id = "G-Q381ZJZF7E";
const code = await fs.readFile(path.join(root, "client/public/analytics/ga4.js"), "utf8");
const eventsCode = buildSync({ entryPoints: [path.join(root, "client/src/lib/analytics.ts")], bundle: true, write: false, format: "cjs", platform: "node" }).outputFiles[0].text;

function browser({ host = "ahmedharb.com", choice = null, blockedStorage = false } = {}) {
  const elements = [];
  class Element {
    children = []; handlers = {}; hidden = false;
    constructor(tag) { this.tagName = tag; elements.push(this); }
    setAttribute(name, value) { this[name] = value; }
    addEventListener(event, fn) { (this.handlers[event] ??= []).push(fn); }
    append(...nodes) { this.children.push(...nodes); }
    appendChild(node) { this.append(node); }
    focus() { this.focused = true; }
    click() { for (const fn of this.handlers.click ?? []) fn(); }
  }
  const document = { cookie: "", head: new Element("head"), body: new Element("body"), createElement: tag => new Element(tag), getElementById: value => elements.find(element => element.id === value) };
  const storage = new Map(choice ? [["ahmedharb.analytics-consent.v1", choice]] : []);
  const localStorage = { getItem: key => { if (blockedStorage) throw new Error("blocked"); return storage.get(key) ?? null; }, setItem: (key, value) => { if (blockedStorage) throw new Error("blocked"); storage.set(key, value); } };
  const window = { location: new URL(`https://${host}/studio?contact=not-for-ga`) };
  const context = vm.createContext({ window, document, localStorage, Date, console });
  const run = () => vm.runInContext(code, context);
  run();
  const module = { exports: {} };
  vm.runInNewContext(eventsCode, { window, document, module, exports: module.exports });
  const find = text => elements.find(element => element.textContent === text);
  const scripts = () => document.head.children.filter(element => element.tagName === "script");
  const commands = () => (window.dataLayer ?? []).filter(item => typeof item.length === "number").map(item => Array.from(item));
  return { window, document, storage, find, scripts, commands, run, events: module.exports };
}

test("GA4 loads only on the official domains and never before visitor consent", () => {
  for (const host of ["test.manus.computer", "ahmedharb.vercel.app", "ahmedharb.com.evil.example", "localhost"]) {
    const b = browser({ host });
    assert.equal(b.document.body.children.length, 0);
    assert.equal(b.scripts().length, 0);
  }
  for (const host of ["ahmedharb.com", "www.ahmedharb.com"]) {
    const b = browser({ host });
    assert.ok(b.find("أوافق على القياس"));
    assert.equal(b.scripts().length, 0);
    assert.equal(b.window.gtag, undefined);
    b.run();
    assert.equal(b.document.body.children.length, 2, "no duplicate controls");
  }
});

test("visitor can reject, consent, revoke, and consent again without duplicate loader/config", () => {
  const b = browser();
  b.find("أرفض القياس").click();
  assert.equal(b.scripts().length, 0);
  assert.equal(b.window.gtag, undefined);
  assert.equal(b.storage.get("ahmedharb.analytics-consent.v1"), "denied");
  b.find("الخصوصية").click();
  b.find("أوافق على القياس").click();
  b.find("أوافق على القياس").click();
  assert.equal(b.scripts().length, 1);
  assert.equal(b.scripts()[0].src, `https://www.googletagmanager.com/gtag/js?id=${id}`);
  assert.equal(b.commands().filter(command => command[0] === "config").length, 1);
  const consent = b.commands().find(command => command[0] === "consent" && command[1] === "update")[2];
  assert.equal(consent.analytics_storage, "granted");
  for (const key of ["ad_storage", "ad_user_data", "ad_personalization"]) assert.equal(consent[key], "denied");
  const config = b.commands().find(command => command[0] === "config")[2];
  assert.equal(config.page_location, "https://ahmedharb.com/studio");
  assert.equal(config.allow_google_signals, false);
  assert.equal(config.debug_mode, undefined);
  b.find("أرفض القياس").click();
  assert.equal(b.window[`ga-disable-${id}`], true);
  assert.equal(b.window.gtag, undefined);
  b.find("أوافق على القياس").click();
  assert.equal(b.window[`ga-disable-${id}`], false);
  assert.equal(b.scripts().length, 1);
});

test("all existing conversion events send once to GA4 with no added personal/query data, then stop after refusal", () => {
  const b = browser();
  b.events.trackConversion("listen_click", { release: "maktoub-remix" });
  assert.equal(b.commands().length, 0);
  b.find("أوافق على القياس").click();
  const names = ["whatsapp_click", "studio_interest", "listen_click", "platform_click", "video_start", "teaser_click"];
  for (const name of names) b.events.trackConversion(name, { release: "maktoub-remix", link_location: "hero" });
  const events = b.commands().filter(command => command[0] === "event");
  assert.equal(events.length, names.length);
  for (const event of events) {
    assert.equal(events.filter(item => item[1] === event[1]).length, 1);
    assert.equal(event[2].page_location, "https://ahmedharb.com/studio");
    assert.equal(event[2].page_referrer, "");
    assert.equal(event[2].event, undefined);
    assert.equal(event[2].debug_mode, undefined);
  }
  b.find("أرفض القياس").click();
  b.events.trackConversion("listen_click");
  assert.equal(b.commands().filter(command => command[0] === "event").length, names.length);
});

test("saved consent is respected and blocked localStorage does not force tracking", () => {
  assert.equal(browser({ choice: "denied" }).scripts().length, 0);
  assert.equal(browser({ choice: "granted" }).scripts().length, 1);
  const b = browser({ blockedStorage: true });
  assert.equal(b.scripts().length, 0);
  b.find("أرفض القياس").click();
  assert.equal(b.scripts().length, 0);
});

test("Production static pages include the permanent setup and exclude experimental controls/GTM", async () => {
  for (const file of ["index.html", "studio.html", "ahmed-harb.html"]) {
    const html = await fs.readFile(path.join(root, "dist/public", file), "utf8");
    assert.equal((html.match(/src="\/analytics\/ga4\.js"/g) ?? []).length, 1);
    assert.ok(!html.includes("analytics-preview"));
  }
  const deployedScript = await fs.readFile(path.join(root, "dist/public/analytics/ga4.js"), "utf8");
  assert.equal(deployedScript, code);
  assert.ok(deployedScript.includes(id));
  assert.ok(!deployedScript.includes("gtm.js"));
});
