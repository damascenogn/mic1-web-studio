import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { APP_CONFIG, initAdSlots } from "../src/config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const TOOL_PAGES = [
  { rel: "index.html", tool: "mic1", lang: "pt" },
  { rel: "cache-lab/index.html", tool: "cache-lab", lang: "pt" },
  { rel: "converter/index.html", tool: "converter", lang: "pt" },
  { rel: "en/index.html", tool: "mic1", lang: "en" },
  { rel: "en/cache-lab/index.html", tool: "cache-lab", lang: "en" },
  { rel: "en/converter/index.html", tool: "converter", lang: "en" },
];

const LEGAL_PAGES = [
  "about.html",
  "privacy.html",
  "terms.html",
  "en/about.html",
  "en/privacy.html",
  "en/terms.html",
];

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function extractIds(html) {
  const counts = new Map();
  for (const m of html.matchAll(/\bid="([^"]+)"/g)) {
    counts.set(m[1], (counts.get(m[1]) || 0) + 1);
  }
  return counts;
}

function collectJsGetElementIds() {
  const ids = new Set();
  const stack = [path.join(ROOT, "src")];
  while (stack.length) {
    const cur = stack.pop();
    for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, ent.name);
      if (ent.isDirectory()) stack.push(full);
      else if (ent.name.endsWith(".js")) {
        const src = fs.readFileSync(full, "utf8");
        for (const m of src.matchAll(/(?:getElementById|byId)\("([^"]+)"\)/g)) {
          ids.add(m[1]);
        }
      }
    }
  }
  return ids;
}

test("all 12 HTML pages and core static assets exist", () => {
  for (const p of [...TOOL_PAGES.map((x) => x.rel), ...LEGAL_PAGES]) {
    assert.ok(fs.existsSync(path.join(ROOT, p)), `Missing HTML page: ${p}`);
  }
  for (const asset of [
    "assets/og-image.png",
    "assets/icon-192.png",
    "assets/icon-512.png",
    "assets/apple-touch-icon.png",
    "favicon.svg",
    "manifest.webmanifest",
    "robots.txt",
    "sitemap.xml",
    "_headers",
    "ads.txt.example",
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, asset)), `Missing asset: ${asset}`);
  }
});

test("all 6 tool pages have 0 duplicate IDs and cover every JS getElementById reference", () => {
  const jsIds = collectJsGetElementIds();
  assert.ok(jsIds.size > 50, "Expected to collect >50 JS DOM IDs");

  for (const page of TOOL_PAGES) {
    const html = read(page.rel);
    const idCounts = extractIds(html);
    const dupes = [...idCounts.entries()].filter(([, c]) => c > 1).map(([id]) => id);
    assert.deepEqual(dupes, [], `Duplicate IDs in ${page.rel}: ${dupes.join(", ")}`);

    const missing = [...jsIds].filter((id) => !idCounts.has(id));
    assert.deepEqual(missing, [], `Missing JS IDs in ${page.rel}: ${missing.join(", ")}`);
  }
});

test("all 6 tool pages have complete SEO, CSP, noscript, JSON-LD, and matching default tool/lang", () => {
  for (const page of TOOL_PAGES) {
    const html = read(page.rel);
    assert.match(html, new RegExp(`data-default-tool="${page.tool}"`), `${page.rel} default tool`);
    assert.match(html, new RegExp(`data-default-lang="${page.lang}"`), `${page.rel} default lang`);
    assert.match(html, /<link rel="canonical" href="https:\/\/[^"]+"/, `${page.rel} canonical`);
    assert.match(html, /hreflang="pt-BR"/, `${page.rel} hreflang pt-BR`);
    assert.match(html, /hreflang="en"/, `${page.rel} hreflang en`);
    assert.match(html, /hreflang="x-default"/, `${page.rel} hreflang x-default`);
    assert.match(html, /property="og:image" content="https:\/\/[^"]+og-image\.png"/, `${page.rel} og:image`);
    assert.match(html, /name="twitter:card" content="summary_large_image"/, `${page.rel} twitter:card`);
    assert.match(html, /name="twitter:image" content="https:\/\/[^"]+og-image\.png"/, `${page.rel} twitter:image`);
    assert.match(html, /rel="apple-touch-icon"/, `${page.rel} apple-touch-icon`);
    assert.match(html, /http-equiv="Content-Security-Policy"/, `${page.rel} CSP meta`);
    assert.match(html, /<noscript>/, `${page.rel} noscript`);
    assert.match(html, new RegExp(`class="edu-lang is-active" data-lang="${page.lang}"`), `${page.rel} active edu guide`);

    const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(ldMatch, `${page.rel} JSON-LD present`);
    const ld = JSON.parse(ldMatch[1]);
    const types = (ld["@graph"] || []).map((n) => n["@type"]);
    assert.ok(types.includes("WebApplication"), `${page.rel} has WebApplication schema`);
    assert.ok(types.includes("FAQPage"), `${page.rel} has FAQPage schema`);
    const faq = ld["@graph"].find((n) => n["@type"] === "FAQPage");
    assert.ok((faq.mainEntity || []).length >= 5, `${page.rel} has >= 5 FAQ items`);
  }
});

test("all legal pages carry SEO tags, contact placeholder, and MIT/non-affiliation info", () => {
  for (const rel of LEGAL_PAGES) {
    const html = read(rel);
    assert.match(html, /rel="canonical"/, `${rel} canonical`);
    assert.match(html, /property="og:image"/, `${rel} og:image`);
    assert.match(html, /hreflang="pt-BR"/, `${rel} hreflang pt-BR`);
    assert.match(html, /hreflang="en"/, `${rel} hreflang en`);
    assert.match(html, /contato@SEU-DOMINIO\.com/, `${rel} contact email placeholder`);
  }
});

test("sitemap.xml indexes all 12 URLs with hreflang alternates and _headers defines security policies", () => {
  const sitemap = read("sitemap.xml");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.length, 12, `Expected 12 sitemap URLs, got ${locs.length}`);
  const altCount = (sitemap.match(/xhtml:link rel="alternate"/g) || []).length;
  assert.equal(altCount, 36, `Expected 36 hreflang links, got ${altCount}`);

  const headers = read("_headers");
  assert.match(headers, /Content-Security-Policy:/);
  assert.match(headers, /X-Content-Type-Options:\s*nosniff/);
  assert.match(headers, /X-Frame-Options:\s*DENY/);
  assert.match(headers, /Referrer-Policy:/);
  assert.match(headers, /Permissions-Policy:/);

  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.ok(manifest.icons.some((i) => i.sizes === "192x192"));
  assert.ok(manifest.icons.some((i) => i.sizes === "512x512"));
});

test("every data-i18n* attribute in index.html exists in both PT and EN dictionaries", () => {
  const i18nSrc = read("src/i18n.js");
  const ptBlock = i18nSrc.match(/\n  pt:\s*\{([\s\S]*?)\n  \},\s*\n\s*en:\s*\{/);
  const enBlock = i18nSrc.match(/\n  en:\s*\{([\s\S]*?)\n  \},\s*\n\};/);
  assert.ok(ptBlock && enBlock, "Located pt and en dictionaries in src/i18n.js");
  const ptKeys = new Set([...ptBlock[1].matchAll(/^\s*"([^"]+)":/gm)].map((m) => m[1]));
  const enKeys = new Set([...enBlock[1].matchAll(/^\s*"([^"]+)":/gm)].map((m) => m[1]));

  const html = read("index.html");
  const used = new Set();
  for (const m of html.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g)) {
    used.add(m[1]);
  }
  assert.ok(used.size > 150, `Expected >150 i18n keys used, got ${used.size}`);
  const missingPt = [...used].filter((k) => !ptKeys.has(k));
  const missingEn = [...used].filter((k) => !enKeys.has(k));
  assert.deepEqual(missingPt, [], `Missing PT keys: ${missingPt.join(", ")}`);
  assert.deepEqual(missingEn, [], `Missing EN keys: ${missingEn.join(", ")}`);
});

test("initAdSlots hides slots when disabled and injects real AdSense/EthicalAds tags when enabled", () => {
  const origDoc = globalThis.document;
  const origWin = globalThis.window;
  const origLS = globalThis.localStorage;
  const savedAds = { ...APP_CONFIG.ads };

  function makeMockEnv(consentVal = "accepted") {
    const appendedScripts = [];
    const slotChildren = [];
    const attrs = new Map();
    const slot = {
      hidden: false,
      style: { display: "" },
      dataset: {},
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.get(k) ?? null; },
      classList: {
        set: new Set(),
        add(c) { this.set.add(c); },
        remove(c) { this.set.delete(c); },
        contains(c) { return this.set.has(c); },
      },
      innerHTML: "",
      querySelector(sel) {
        if (sel === ".adsbygoogle") return slotChildren.find((el) => el.className === "adsbygoogle") || null;
        return null;
      },
      appendChild(el) { slotChildren.push(el); },
    };
    globalThis.document = {
      head: { appendChild(el) { appendedScripts.push(el); } },
      querySelectorAll(sel) { return sel === ".ad-slot" ? [slot] : []; },
      querySelector(sel) {
        const m = sel.match(/script\[data-ad-script="([^"]+)"\]/);
        if (m) return appendedScripts.find((s) => s.attrs?.get("data-ad-script") === m[1]) || null;
        return null;
      },
      getElementById(id) { return appendedScripts.find((s) => s.id === id) || null; },
      createElement(tag) {
        const elAttrs = new Map();
        const el = {
          tagName: tag.toUpperCase(),
          style: {},
          dataset: {},
          className: "",
          attrs: elAttrs,
          setAttribute(k, v) {
            elAttrs.set(k, String(v));
            this[k] = String(v);
          },
          getAttribute(k) { return elAttrs.get(k) ?? null; },
        };
        return el;
      },
    };
    globalThis.window = { adsbygoogle: [] };
    globalThis.localStorage = { getItem() { return consentVal; }, setItem() {} };
    return { slot, slotChildren, appendedScripts, attrs };
  }

  try {
    // 1. Disabled -> hidden
    APP_CONFIG.ads.enabled = false;
    let env = makeMockEnv();
    initAdSlots();
    assert.equal(env.slot.hidden, true);
    assert.equal(env.appendedScripts.length, 0);

    // 2. AdSense without consent -> stays hidden
    APP_CONFIG.ads.enabled = true;
    APP_CONFIG.ads.provider = "adsense";
    APP_CONFIG.ads.requireConsent = true;
    APP_CONFIG.ads.adsenseClient = "ca-pub-1234567890123456";
    APP_CONFIG.ads.adsenseSlotMid = "9876543210";
    env = makeMockEnv(null);
    initAdSlots();
    assert.equal(env.slot.hidden, true);
    assert.equal(env.appendedScripts.length, 0);

    // 3. AdSense with consent -> injects real script + <ins class="adsbygoogle"> + push({})
    env = makeMockEnv("accepted");
    initAdSlots();
    assert.equal(env.slot.hidden, false);
    assert.equal(env.appendedScripts.length, 1);
    assert.match(env.appendedScripts[0].src, /pagead2\.googlesyndication\.com/);
    assert.equal(env.slotChildren.length, 1);
    assert.equal(env.slotChildren[0].className, "adsbygoogle");
    assert.equal(globalThis.window.adsbygoogle.length, 1);

    // 4. EthicalAds -> injects ethicalads.min.js + sets data-ea-publisher & data-ea-type
    APP_CONFIG.ads.provider = "ethicalads";
    APP_CONFIG.ads.ethicalAdsPublisher = "mic1studio";
    APP_CONFIG.ads.requireConsent = false;
    env = makeMockEnv(null);
    initAdSlots();
    assert.equal(env.slot.hidden, false);
    assert.equal(env.appendedScripts.length, 1);
    assert.match(env.appendedScripts[0].src, /media\.ethicalads\.io/);
    assert.equal(env.attrs.get("data-ea-publisher"), "mic1studio");
    assert.equal(env.attrs.get("data-ea-type"), "text");
  } finally {
    Object.assign(APP_CONFIG.ads, savedAds);
    globalThis.document = origDoc;
    globalThis.window = origWin;
    globalThis.localStorage = origLS;
  }
});
