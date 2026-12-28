import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { APP_CONFIG, initAdSlots, initConsentBanner } from "../src/config.js";
import { assemble } from "../src/engine/assembler.js";
import { EXERCISES, MAC1_ISA_REFERENCE } from "../scripts/content/exercises-and-ref.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const HUB_PAGES = ["index.html", "en/index.html"];

const TOOL_PAGES = [
  { rel: "mic1/index.html", tool: "mic1", lang: "pt", viewId: "view-mic1", forbidden: ["view-cache-lab", "view-converter"] },
  { rel: "cache-lab/index.html", tool: "cache-lab", lang: "pt", viewId: "view-cache-lab", forbidden: ["view-mic1", "view-converter"] },
  { rel: "converter/index.html", tool: "converter", lang: "pt", viewId: "view-converter", forbidden: ["view-mic1", "view-cache-lab"] },
  { rel: "en/mic1/index.html", tool: "mic1", lang: "en", viewId: "view-mic1", forbidden: ["view-cache-lab", "view-converter"] },
  { rel: "en/cache-lab/index.html", tool: "cache-lab", lang: "en", viewId: "view-cache-lab", forbidden: ["view-mic1", "view-converter"] },
  { rel: "en/converter/index.html", tool: "converter", lang: "en", viewId: "view-converter", forbidden: ["view-mic1", "view-cache-lab"] },
];

const TRACK_PAGES = [
  "trilhas/index.html",
  "trilhas/binario-complemento-de-2/index.html",
  "trilhas/ula-ieee-754/index.html",
  "trilhas/microarquitetura-mic1/index.html",
  "trilhas/memoria-cache-3cs/index.html",
  "en/tracks/index.html",
  "en/tracks/binary-twos-complement/index.html",
  "en/tracks/alu-ieee-754/index.html",
  "en/tracks/mic1-microarchitecture/index.html",
  "en/tracks/cache-memory-3cs/index.html",
];

const ARTICLE_PAGES = [
  "artigos/index.html",
  "artigos/como-funciona-mic1-tanenbaum/index.html",
  "artigos/memoria-cache-amat-3cs/index.html",
  "artigos/write-back-vs-write-through/index.html",
  "artigos/ieee-754-ponto-flutuante-explicado/index.html",
  "en/articles/index.html",
  "en/articles/how-mic1-tanenbaum-works/index.html",
  "en/articles/cache-memory-amat-3cs/index.html",
  "en/articles/write-back-vs-write-through/index.html",
  "en/articles/ieee-754-floating-point-explained/index.html",
];

const EXERCISE_PAGES = [
  "exercicios/index.html",
  "exercicios/rastreio-ciclo-mic1-soma-subtracao/index.html",
  "exercicios/frame-pilha-call-desp-lodl-retn/index.html",
  "exercicios/pshi-popi-swap-e-desvios-sinalizados/index.html",
  "exercicios/mapeamento-direto-tag-indice-offset/index.html",
  "exercicios/conflito-thrashing-amat-write-back/index.html",
  "exercicios/overflow-complemento-de-2-e-ieee754/index.html",
  "en/exercises/index.html",
  "en/exercises/mic1-cycle-trace-add-sub/index.html",
  "en/exercises/stack-frame-call-desp-lodl-retn/index.html",
  "en/exercises/pshi-popi-swap-signed-branches/index.html",
  "en/exercises/direct-mapped-tag-index-offset/index.html",
  "en/exercises/conflict-thrashing-amat-write-back/index.html",
  "en/exercises/twos-complement-overflow-and-ieee754/index.html",
];

const REFERENCE_PAGES = ["referencia/index.html", "en/reference/index.html"];

const LEGAL_PAGES = [
  "about.html",
  "privacy.html",
  "terms.html",
  "en/about.html",
  "en/privacy.html",
  "en/terms.html",
];

const ALL_PAGES = [
  ...HUB_PAGES,
  ...TOOL_PAGES.map((p) => p.rel),
  ...TRACK_PAGES,
  ...ARTICLE_PAGES,
  ...EXERCISE_PAGES,
  ...REFERENCE_PAGES,
  ...LEGAL_PAGES,
];

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function findHtmlFiles(dir, base = dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === ".git" || ent.name === "node_modules" || ent.name === "_site") continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...findHtmlFiles(full, base));
    else if (ent.name.endsWith(".html")) out.push(path.relative(base, full).replaceAll("\\", "/"));
  }
  return out.sort();
}

function extractIds(html) {
  const counts = new Map();
  for (const m of html.matchAll(/\bid="([^"]+)"/g)) {
    counts.set(m[1], (counts.get(m[1]) || 0) + 1);
  }
  return counts;
}

function stripScriptAndStyle(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
}

function resolveInternalTarget(pageRel, rawUrl) {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (
    !trimmed ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("javascript:")
  ) {
    return null;
  }
  const clean = trimmed.split("#")[0].split("?")[0];
  if (!clean) return null;
  const pageDir = path.dirname(path.join(ROOT, pageRel));
  const candidate = clean.startsWith("/")
    ? path.join(ROOT, clean.slice(1))
    : path.resolve(pageDir, clean);
  if (candidate.endsWith(path.sep) || clean.endsWith("/")) {
    return path.join(candidate, "index.html");
  }
  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    return path.join(candidate, "index.html");
  }
  return candidate;
}

test("all 50 HTML pages (25 PT + 25 EN) and core static assets exist", () => {
  assert.equal(ALL_PAGES.length, 50, `Expected 50 listed pages, got ${ALL_PAGES.length}`);
  const ptPages = ALL_PAGES.filter((p) => !p.startsWith("en/"));
  const enPages = ALL_PAGES.filter((p) => p.startsWith("en/"));
  assert.equal(ptPages.length, 25);
  assert.equal(enPages.length, 25);

  for (const rel of ALL_PAGES) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing HTML page: ${rel}`);
  }
  const onDisk = findHtmlFiles(ROOT);
  assert.deepEqual(onDisk, [...ALL_PAGES].sort(), "HTML files on disk should match the exact 50-page architecture");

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

test("sitemap.xml has 50 URLs and 150 hreflang alternates; _headers and manifest are valid", () => {
  const sitemap = read("sitemap.xml");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.length, 50, `Expected 50 sitemap URLs, got ${locs.length}`);
  const uniqueLocs = new Set(locs);
  assert.equal(uniqueLocs.size, 50, "Sitemap URLs must be unique");

  const altCount = (sitemap.match(/xhtml:link rel="alternate"/g) || []).length;
  assert.equal(altCount, 150, `Expected 150 hreflang links, got ${altCount}`);

  // Verify every sitemap URL resolves to an existing HTML page
  for (const loc of locs) {
    const u = new URL(loc);
    const stripped = u.pathname.replace(/^\/mic1-web-studio\//, "");
    const target = stripped === "" || stripped.endsWith("/")
      ? path.join(ROOT, stripped, "index.html")
      : path.join(ROOT, stripped);
    assert.ok(fs.existsSync(target), `Sitemap URL does not map to a file: ${loc} -> ${target}`);
  }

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

test("tool isolation: each tool page mounts only its own #view-* container", () => {
  for (const page of TOOL_PAGES) {
    const html = read(page.rel);
    assert.match(html, new RegExp(`id="${page.viewId}"`), `${page.rel} must contain #${page.viewId}`);
    for (const forbidden of page.forbidden) {
      assert.doesNotMatch(html, new RegExp(`id="${forbidden}"`), `${page.rel} must NOT contain #${forbidden}`);
    }
    assert.match(html, new RegExp(`data-default-tool="${page.tool}"`), `${page.rel} default tool`);
    assert.match(html, new RegExp(`data-default-lang="${page.lang}"`), `${page.rel} default lang`);
    assert.match(html, /<noscript>/, `${page.rel} noscript`);
  }
});

test("all 50 pages have single-language DOM (zero .edu-lang), matching lang, SEO, CSP, and valid JSON-LD", () => {
  for (const rel of ALL_PAGES) {
    const html = read(rel);
    const isEn = rel.startsWith("en/");
    const expectedLang = isEn ? "en" : "pt-BR";

    assert.match(html, new RegExp(`<html\\s+lang="${expectedLang}"`), `${rel} html lang="${expectedLang}"`);
    assert.doesNotMatch(html, /class="[^"]*\bedu-lang\b/, `${rel} must NOT contain legacy .edu-lang`);
    assert.match(html, /<link rel="canonical" href="https:\/\/[^"]+"/, `${rel} canonical`);
    assert.match(html, /hreflang="pt-BR"/, `${rel} hreflang pt-BR`);
    assert.match(html, /hreflang="en"/, `${rel} hreflang en`);
    assert.match(html, /hreflang="x-default"/, `${rel} hreflang x-default`);
    assert.match(html, /property="og:image" content="https:\/\/[^"]+og-image\.png"/, `${rel} og:image`);
    assert.match(html, /name="twitter:card" content="summary_large_image"/, `${rel} twitter:card`);
    assert.match(html, /name="twitter:image" content="https:\/\/[^"]+og-image\.png"/, `${rel} twitter:image`);
    assert.match(html, /rel="apple-touch-icon"/, `${rel} apple-touch-icon`);
    assert.match(html, /http-equiv="Content-Security-Policy"/, `${rel} CSP meta`);

    const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.ok(ldMatches.length >= 1, `${rel} must contain JSON-LD`);
    for (const m of ldMatches) {
      assert.doesNotThrow(() => JSON.parse(m[1]), `${rel} invalid JSON-LD`);
    }
  }

  for (const rel of LEGAL_PAGES) {
    assert.match(read(rel), /contato@SEU-DOMINIO\.com/, `${rel} contact email placeholder`);
  }
});

test("all 50 pages have zero duplicate IDs, zero inline event handlers, and zero broken internal links", () => {
  const linkAttrRe = /\b(?:href|src|data-alt-url|data-mic1-href|data-cache-href|data-simulator-url)="([^"]*)"/gi;
  const inlineHandlerRe = /<[a-z][^>]*\son[a-z]+\s*=/i;

  for (const rel of ALL_PAGES) {
    const html = read(rel);
    const cleaned = stripScriptAndStyle(html);

    // 1. Duplicate IDs
    const idCounts = extractIds(cleaned);
    const dupes = [...idCounts.entries()].filter(([, c]) => c > 1).map(([id]) => id);
    assert.deepEqual(dupes, [], `Duplicate IDs in ${rel}: ${dupes.join(", ")}`);

    // 2. Inline event handlers
    const handlerMatch = cleaned.match(inlineHandlerRe);
    assert.equal(handlerMatch, null, `Inline handler found in ${rel}: ${handlerMatch?.[0]}`);

    // 3. Internal links/assets/data-*-url
    for (const m of cleaned.matchAll(linkAttrRe)) {
      const rawUrl = m[1];
      const target = resolveInternalTarget(rel, rawUrl);
      if (!target) continue;
      assert.ok(
        fs.existsSync(target),
        `Broken internal link in ${rel}: "${rawUrl}" -> ${path.relative(ROOT, target)}`,
      );
    }
  }
});

test("tool pages cover i18n keys used in markup and core JS modules pass syntax checks", () => {
  for (const jsFile of ["src/main.js", "src/portal.js", "src/ui/live-widgets.js", "src/config.js"]) {
    const full = path.join(ROOT, jsFile);
    assert.doesNotThrow(
      () => execFileSync(process.execPath, ["--check", full], { stdio: "pipe" }),
      `Syntax check failed for ${jsFile}`,
    );
  }

  // Union of all 6 tool pages must supply every data-i18n* key from dictionaries
  const i18nSrc = read("src/i18n.js");
  const ptBlock = i18nSrc.match(/\n  pt:\s*\{([\s\S]*?)\n  \},\s*\n\s*en:\s*\{/);
  const enBlock = i18nSrc.match(/\n  en:\s*\{([\s\S]*?)\n  \},\s*\n\};/);
  assert.ok(ptBlock && enBlock, "Located pt and en dictionaries in src/i18n.js");
  const ptKeys = new Set([...ptBlock[1].matchAll(/^\s*"([^"]+)":/gm)].map((m) => m[1]));
  const enKeys = new Set([...enBlock[1].matchAll(/^\s*"([^"]+)":/gm)].map((m) => m[1]));

  const used = new Set();
  for (const page of TOOL_PAGES) {
    const html = read(page.rel);
    for (const m of html.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g)) {
      used.add(m[1]);
    }
  }
  assert.ok(used.size > 150, `Expected >150 i18n keys across tool pages, got ${used.size}`);
  const missingPt = [...used].filter((k) => !ptKeys.has(k));
  const missingEn = [...used].filter((k) => !enKeys.has(k));
  assert.deepEqual(missingPt, [], `Missing PT keys: ${missingPt.join(", ")}`);
  assert.deepEqual(missingEn, [], `Missing EN keys: ${missingEn.join(", ")}`);

  // Check every getElementById / byId in src/ exists in at least one isolated tool page
  const toolIdsUnion = new Set();
  for (const page of TOOL_PAGES) {
    for (const id of extractIds(read(page.rel)).keys()) toolIdsUnion.add(id);
  }
  const jsIds = new Set();
  for (const rel of ["src/main.js", "src/ui/cache-lab.js", "src/ui/converter-ui.js"]) {
    const src = read(rel);
    for (const m of src.matchAll(/(?:getElementById|byId)\("([^"]+)"\)/g)) {
      jsIds.add(m[1]);
    }
  }
  const missingDom = [...jsIds].filter((id) => !toolIdsUnion.has(id));
  assert.deepEqual(missingDom, [], `JS IDs missing across isolated tool pages: ${missingDom.join(", ")}`);
});

test("exercise quiz-data JSON blocks are valid with 5 questions each", () => {
  for (const rel of ["exercicios/index.html", "en/exercises/index.html"]) {
    const html = read(rel);
    const matches = [...html.matchAll(/<script type="application\/json" class="quiz-data">([\s\S]*?)<\/script>/g)];
    assert.ok(matches.length >= 1, `${rel} must contain quiz-data JSON`);
    for (const m of matches) {
      const quiz = JSON.parse(m[1]);
      assert.ok(Array.isArray(quiz), `${rel} quiz-data must be an array`);
      assert.equal(quiz.length, 5, `${rel} quiz-data must have 5 questions`);
      for (const q of quiz) {
        assert.equal(typeof q.question, "string");
        assert.ok(Array.isArray(q.options) && q.options.length === 4);
        assert.ok(Number.isInteger(q.answerIndex) && q.answerIndex >= 0 && q.answerIndex < 4);
        assert.equal(typeof q.explanation, "string");
      }
    }
  }
});

test("all assembly snippets in exercises and MAC-1 ISA reference assemble cleanly", () => {
  assert.equal(EXERCISES.length, 6);
  for (const ex of EXERCISES) {
    if (ex.simulatorCode) {
      assert.doesNotThrow(() => assemble(ex.simulatorCode, "pt"), `Exercise ${ex.slugPt} failed assemble (PT)`);
      assert.doesNotThrow(() => assemble(ex.simulatorCode, "en"), `Exercise ${ex.slugEn} failed assemble (EN)`);
    }
  }
  assert.equal(MAC1_ISA_REFERENCE.length, 25);
  for (const item of MAC1_ISA_REFERENCE) {
    assert.doesNotThrow(() => assemble(item.sampleCode, "pt"), `ISA ${item.mnemonic} failed assemble (PT)`);
    assert.doesNotThrow(() => assemble(item.sampleCode, "en"), `ISA ${item.mnemonic} failed assemble (EN)`);
  }
});

test("pages.yml workflow stages all required public folders", () => {
  const wf = read(".github/workflows/pages.yml");
  for (const folder of [
    "mic1",
    "cache-lab",
    "converter",
    "trilhas",
    "artigos",
    "exercicios",
    "referencia",
    "en",
    "assets",
    "src",
    "styles",
  ]) {
    assert.match(wf, new RegExp(`\\b${folder}\\b`), `pages.yml missing folder: ${folder}`);
  }
});

test("initAdSlots and initConsentBanner behave cleanly with a mock DOM", () => {
  const origDoc = globalThis.document;
  const origWin = globalThis.window;
  const origLS = globalThis.localStorage;
  const savedAds = { ...APP_CONFIG.ads };

  function makeMockEnv(initialConsent = "accepted") {
    let consentVal = initialConsent;
    const appendedScripts = [];
    const slotChildren = [];
    const bodyChildren = [];
    const attrs = new Map();

    function createMockEl(tag) {
      const elAttrs = new Map();
      const children = [];
      const listeners = new Map();
      const node = {
        tagName: tag.toUpperCase(),
        id: "",
        style: {},
        dataset: {},
        className: "",
        textContent: "",
        attrs: elAttrs,
        children,
        setAttribute(k, v) {
          elAttrs.set(k, String(v));
          this[k] = String(v);
        },
        getAttribute(k) { return elAttrs.get(k) ?? null; },
        addEventListener(ev, fn) { listeners.set(ev, fn); },
        click() { listeners.get("click")?.(); },
        appendChild(child) { children.push(child); return child; },
        remove() {
          const idx = bodyChildren.indexOf(node);
          if (idx !== -1) bodyChildren.splice(idx, 1);
        },
      };
      return node;
    }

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
      body: {
        dataset: { basePath: "./" },
        appendChild(el) { bodyChildren.push(el); return el; },
      },
      querySelectorAll(sel) { return sel === ".ad-slot" ? [slot] : []; },
      querySelector(sel) {
        const m = sel.match(/script\[data-ad-script="([^"]+)"\]/);
        if (m) return appendedScripts.find((s) => s.attrs?.get("data-ad-script") === m[1]) || null;
        return null;
      },
      getElementById(id) {
        return bodyChildren.find((n) => n.id === id) || appendedScripts.find((s) => s.id === id) || null;
      },
      createElement: createMockEl,
    };
    globalThis.window = { adsbygoogle: [] };
    globalThis.localStorage = {
      getItem() { return consentVal; },
      setItem(_k, v) { consentVal = v; },
    };
    return { slot, slotChildren, appendedScripts, bodyChildren, attrs, getConsent: () => consentVal };
  }

  try {
    // 1. Disabled -> hidden & no banner
    APP_CONFIG.ads.enabled = false;
    let env = makeMockEnv(null);
    initAdSlots();
    assert.equal(env.slot.hidden, true);
    assert.equal(env.appendedScripts.length, 0);
    assert.equal(initConsentBanner((k) => k), null);

    // 2. AdSense enabled without consent -> slots hidden & banner shown
    APP_CONFIG.ads.enabled = true;
    APP_CONFIG.ads.provider = "adsense";
    APP_CONFIG.ads.requireConsent = true;
    APP_CONFIG.ads.adsenseClient = "ca-pub-1234567890123456";
    APP_CONFIG.ads.adsenseSlotMid = "9876543210";
    env = makeMockEnv(null);
    initAdSlots();
    assert.equal(env.slot.hidden, true);
    assert.equal(env.appendedScripts.length, 0);

    let changedTo = null;
    const banner = initConsentBanner((k) => k, (val) => { changedTo = val; });
    assert.ok(banner, "Consent banner should mount when awaiting decision");
    assert.equal(env.bodyChildren.length, 1);
    const actionsDiv = banner.children[1];
    actionsDiv.children[1].click(); // Accept button
    assert.equal(env.getConsent(), "accepted");
    assert.equal(changedTo, "accepted");
    assert.equal(env.bodyChildren.length, 0);

    // 3. AdSense with consent -> injects script + <ins class="adsbygoogle"> + push({})
    env = makeMockEnv("accepted");
    initAdSlots();
    assert.equal(env.slot.hidden, false);
    assert.equal(env.appendedScripts.length, 1);
    assert.match(env.appendedScripts[0].src, /pagead2\.googlesyndication\.com/);
    assert.equal(env.slotChildren.length, 1);
    assert.equal(env.slotChildren[0].className, "adsbygoogle");
    assert.equal(globalThis.window.adsbygoogle.length, 1);

    // 4. EthicalAds -> injects ethicalads.min.js + sets attributes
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
