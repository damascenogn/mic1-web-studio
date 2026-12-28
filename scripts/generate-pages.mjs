#!/usr/bin/env node
/**
 * Deterministic static multi-page Portal & Sitemap generator for MIC-1 Web Studio (Wave 2).
 * Generates 50 pure single-language HTML pages (25 PT-BR + 25 EN) + sitemap.xml (50 URLs + hreflang).
 * Zero external dependencies.
 *
 * Usage: node scripts/generate-pages.mjs
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { TRACK_CHAPTERS, ARTICLES, TOOL_GUIDES } from "./content/tracks-and-articles.mjs";
import {
  EXERCISES,
  QUIZ_QUESTIONS,
  MAC1_ISA_REFERENCE,
  VISUAL_GLOSSARY,
} from "./content/exercises-and-ref.mjs";
import { MAC1_EXAMPLES, CACHE_TRACE_PRESETS } from "../src/examples.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

const SITE_URL = "https://damascenogn.github.io/mic1-web-studio";
const OG_IMAGE = `${SITE_URL}/assets/og-image.png`;
const LASTMOD = "2026-12-27";
const CONTACT_EMAIL = "contato@SEU-DOMINIO.com";
const REPO_URL = "https://github.com/damascenogn/mic1-web-studio";
const CSP_CONTENT =
  "default-src 'self'; script-src 'self' https://pagead2.googlesyndication.com https://media.ethicalads.io; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https:; frame-src https://googleads.g.doubleclick.net https://tpc.googlesyndication.com; object-src 'none'; base-uri 'self';";
const FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Space+Grotesk:wght@400;500;600;700&display=swap";

const GENERATED = [];
const SITEMAP_ENTRIES = [];

/* ==========================================================================
   Core Utilities
   ========================================================================== */

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function safeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replaceAll("<", "\\u003c");
}

function relPrefix(filePath) {
  const depth = filePath.split("/").length - 1;
  return depth === 0 ? "./" : "../".repeat(depth);
}

function hrefTo(base, urlPath) {
  const clean = String(urlPath || "/").replace(/^\/+/, "");
  return clean ? `${base}${clean}` : base;
}

function slugify(str) {
  return String(str ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function writePage(filePath, html, sitemapMeta = null) {
  const full = resolve(ROOT, filePath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, html, "utf8");
  GENERATED.push(filePath);
  if (sitemapMeta) SITEMAP_ENTRIES.push(sitemapMeta);
}

function registerUrl(file, urlPath, ptPath, enPath, changefreq, priority, html) {
  writePage(file, html, {
    loc: `${SITE_URL}${urlPath}`,
    pt: `${SITE_URL}${ptPath}`,
    en: `${SITE_URL}${enPath}`,
    changefreq,
    priority,
  });
}

function mapPathPrefix(lang) {
  return lang === "en" ? "/en" : "";
}

function sectionPaths(lang) {
  if (lang === "en") {
    return {
      home: "/en/",
      mic1: "/en/mic1/",
      cacheLab: "/en/cache-lab/",
      converter: "/en/converter/",
      tracks: "/en/tracks/",
      articles: "/en/articles/",
      exercises: "/en/exercises/",
      reference: "/en/reference/",
      about: "/en/about.html",
      privacy: "/en/privacy.html",
      terms: "/en/terms.html",
    };
  }
  return {
    home: "/",
    mic1: "/mic1/",
    cacheLab: "/cache-lab/",
    converter: "/converter/",
    tracks: "/trilhas/",
    articles: "/artigos/",
    exercises: "/exercicios/",
    reference: "/referencia/",
    about: "/about.html",
    privacy: "/privacy.html",
    terms: "/terms.html",
  };
}

/* ==========================================================================
   Localized UI Strings (zero cross-language leakage in rendered DOM)
   ========================================================================== */

const L = {
  pt: {
    htmlLang: "pt-BR",
    ogLocale: "pt_BR",
    ogAltLocale: "en_US",
    skipMain: "Ir para o conteúdo principal",
    brandName: "MIC-1 Web Studio",
    brandTag: "Arquitetura de Computadores",
    navAria: "Navegação principal do portal",
    menuLabel: "Menu",
    navHome: "Início",
    navTools: "Ferramentas",
    navMic1: "Simulador MIC-1",
    navCacheLab: "Lab de Cache",
    navConverter: "Conversor 16-bit",
    navTracks: "Trilhas",
    navArticles: "Artigos",
    navExercises: "Exercícios",
    navReference: "Referência",
    navAbout: "Sobre",
    altLangCode: "EN",
    altLangName: "English",
    altLangTitle: "Switch to English version",
    btnShare: "Compartilhar",
    btnShareTitle: "Copiar link com o código e cache atuais",
    btnPrint: "Relatório PDF",
    btnPrintTitle: "Imprimir relatório da sessão",
    adLabel: "Publicidade",
    consentAria: "Preferências de privacidade e cookies",
    noscriptPortal:
      "Alguns mini-widgets interativos e filtros exigem JavaScript habilitado. Todo o conteúdo editorial, artigos, resoluções e referência MAC-1 continua acessível sem JavaScript.",
    noscriptTool:
      "Esta ferramenta interativa requer JavaScript habilitado no navegador. O guia didático e os links relacionados abaixo continuam disponíveis sem JavaScript.",
    footerDisclaimer:
      "Projeto educacional independente — não afiliado a Andrew S. Tanenbaum ou Pearson Education.",
    footerPrivacy: "100% client-side — seus programas ficam apenas no seu navegador.",
    footerColTools: "Ferramentas",
    footerColStudy: "Estudo",
    footerColInfo: "Institucional",
    footerAbout: "Sobre",
    footerPrivacyLink: "Privacidade",
    footerTerms: "Termos",
    footerCopyright: "© 2026 Nicolas Damasceno de Souza · Licença MIT",
    bcHome: "Início",
    readMin: (m) => `${m} min de leitura`,
    updatedLabel: (d) => `Atualizado em ${d}`,
    moduleLabel: (n) => `Módulo ${n}`,
    durationLabel: (m) => `${m} min`,
    completedBadge: "Concluído",
    objectivesTitle: "Objetivos de aprendizagem",
    widgetTitle: "Laboratório interativo embutido",
    takeawaysTitle: "Pontos-chave para levar para a prova",
    openToolCta: "Abrir ferramenta completa",
    prevLabel: "← Anterior",
    nextLabel: "Próximo →",
    tocTitle: "Neste artigo",
    faqTitle: "Perguntas frequentes",
    practiceTitle: "Pratique agora",
    relatedTitle: "Exercícios e artigos relacionados",
    allFilter: "Todos",
    searchPlaceholder: "Buscar por título, instrução ou conceito...",
    noResults: "Nenhum item corresponde ao filtro atual.",
    hintsTitle: "Dicas progressivas (clique para revelar)",
    solutionTitle: "Resolução passo a passo (clique para revelar)",
    takeawayTitle: "Lição principal",
    openSimBtn: "Abrir e rodar no Simulador",
    openToolSecondary: {
      "cache-lab": "Abrir Lab de Cache L1",
      converter: "Abrir Conversor 16-bit",
    },
    topicLabels: { mic1: "MIC-1 / MAC-1", cache: "Cache L1", binary: "Binário / IEEE-754" },
    diffLabels: { basic: "Básico", intermediate: "Intermediário", exam: "Nível Prova" },
    isaCatLabels: {
      memory: "Memória",
      alu: "ULA / Constantes",
      branch: "Desvios",
      stack: "Pilha / Sub-rotinas",
      directive: "Diretivas",
    },
    testInSim: "Testar no Simulador",
    markCompleteHint: "Progresso salvo localmente neste navegador.",
    printTitle: "Relatório de Laboratório — MIC-1 Web Studio",
    printSubtitle: "Execução 100% client-side · MIC-1 / MAC-1, Cache L1 e Aritmética 16-bit",
  },
  en: {
    htmlLang: "en",
    ogLocale: "en_US",
    ogAltLocale: "pt_BR",
    skipMain: "Skip to main content",
    brandName: "MIC-1 Web Studio",
    brandTag: "Computer Architecture",
    navAria: "Main portal navigation",
    menuLabel: "Menu",
    navHome: "Home",
    navTools: "Tools",
    navMic1: "MIC-1 Simulator",
    navCacheLab: "Cache Lab",
    navConverter: "16-bit Converter",
    navTracks: "Tracks",
    navArticles: "Articles",
    navExercises: "Exercises",
    navReference: "Reference",
    navAbout: "About",
    altLangCode: "PT",
    altLangName: "Português",
    altLangTitle: "Mudar para versão em Português",
    btnShare: "Share",
    btnShareTitle: "Copy link with current code and cache config",
    btnPrint: "PDF Report",
    btnPrintTitle: "Print session report",
    adLabel: "Advertisement",
    consentAria: "Privacy and cookie preferences",
    noscriptPortal:
      "Interactive live widgets and instant filters require JavaScript enabled. All editorial articles, walkthroughs, and the MAC-1 reference remain readable without JavaScript.",
    noscriptTool:
      "This interactive tool requires JavaScript enabled in your browser. The study guide and related links below remain accessible without JavaScript.",
    footerDisclaimer:
      "Independent educational project — not affiliated with Andrew S. Tanenbaum or Pearson Education.",
    footerPrivacy: "100% client-side — your programs stay exclusively in your browser.",
    footerColTools: "Tools",
    footerColStudy: "Study",
    footerColInfo: "Legal & Info",
    footerAbout: "About",
    footerPrivacyLink: "Privacy",
    footerTerms: "Terms",
    footerCopyright: "© 2026 Nicolas Damasceno de Souza · MIT License",
    bcHome: "Home",
    readMin: (m) => `${m} min read`,
    updatedLabel: (d) => `Updated ${d}`,
    moduleLabel: (n) => `Module ${n}`,
    durationLabel: (m) => `${m} min`,
    completedBadge: "Done",
    objectivesTitle: "Learning objectives",
    widgetTitle: "Embedded interactive lab",
    takeawaysTitle: "Key exam takeaways",
    openToolCta: "Open full tool",
    prevLabel: "← Previous",
    nextLabel: "Next →",
    tocTitle: "In this article",
    faqTitle: "Frequently asked questions",
    practiceTitle: "Practice now",
    relatedTitle: "Related exercises & articles",
    allFilter: "All",
    searchPlaceholder: "Search by title, opcode, or concept...",
    noResults: "No items match the current filter.",
    hintsTitle: "Progressive hints (click to reveal)",
    solutionTitle: "Step-by-step solution (click to reveal)",
    takeawayTitle: "Key takeaway",
    openSimBtn: "Open & run in Simulator",
    openToolSecondary: {
      "cache-lab": "Open L1 Cache Lab",
      converter: "Open 16-bit Converter",
    },
    topicLabels: { mic1: "MIC-1 / MAC-1", cache: "L1 Cache", binary: "Binary / IEEE-754" },
    diffLabels: { basic: "Basic", intermediate: "Intermediate", exam: "Exam Level" },
    isaCatLabels: {
      memory: "Memory",
      alu: "ALU / Constants",
      branch: "Branches",
      stack: "Stack / Subroutines",
      directive: "Directives",
    },
    testInSim: "Test in Simulator",
    markCompleteHint: "Progress is saved locally in your browser.",
    printTitle: "Lab Report — MIC-1 Web Studio",
    printSubtitle: "100% client-side execution · MIC-1 / MAC-1, L1 Cache & 16-bit Arithmetic",
  },
};

/* ==========================================================================
   Shared Layout Components
   ========================================================================== */

function renderHead({ urlPath, ptPath, enPath, lang, base, title, description, keywords, jsonLd }) {
  const u = L[lang];
  const canonicalUrl = `${SITE_URL}${urlPath}`;
  const ptUrl = `${SITE_URL}${ptPath}`;
  const enUrl = `${SITE_URL}${enPath}`;
  const ldBlock = jsonLd
    ? `\n  <script type="application/ld+json">\n${safeJsonLd(jsonLd)}\n  </script>`
    : "";

  return `<!DOCTYPE html>
<html lang="${u.htmlLang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="${CSP_CONTENT}">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  ${keywords ? `<meta name="keywords" content="${esc(keywords)}">` : ""}
  <meta name="author" content="Nicolas Damasceno de Souza">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#1d4ed8">

  <link rel="canonical" href="${canonicalUrl}">
  <link rel="alternate" hreflang="pt-BR" href="${ptUrl}">
  <link rel="alternate" hreflang="en" href="${enUrl}">
  <link rel="alternate" hreflang="x-default" href="${ptUrl}">

  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${OG_IMAGE}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="${u.ogLocale}">
  <meta property="og:locale:alternate" content="${u.ogAltLocale}">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${OG_IMAGE}">

  <link rel="icon" type="image/svg+xml" href="${base}favicon.svg">
  <link rel="apple-touch-icon" href="${base}assets/apple-touch-icon.png">
  <link rel="manifest" href="${base}manifest.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${FONTS_HREF}" rel="stylesheet">
  <link rel="stylesheet" href="${base}styles/main.css">${ldBlock}
</head>`;
}

function renderPortalHeader({ lang, base, activeSection, activeTool, altUrlPath, isToolPage }) {
  const u = L[lang];
  const sp = sectionPaths(lang);
  const altHref = hrefTo(base, altUrlPath);
  const altHrefLang = lang === "en" ? "pt-BR" : "en";
  const cur = (sec) => (activeSection === sec ? ' class="portal-nav-link is-active" aria-current="page"' : ' class="portal-nav-link"');
  const toolCur = (t) => (activeTool === t ? ' class="is-active" aria-current="page"' : "");

  const langControl = isToolPage
    ? `<button id="btn-lang" class="btn btn-sm btn-ghost" type="button" data-alt-url="${altHref}" data-i18n="btn.lang" data-i18n-title="btn.lang.title" title="${esc(u.altLangTitle)}">${esc(u.altLangCode)}</button>`
    : `<a class="btn btn-sm btn-ghost" href="${altHref}" hreflang="${altHrefLang}" title="${esc(u.altLangTitle)}">${esc(u.altLangCode)}</a>`;

  return `  <a class="skip-link" href="#main-content">${esc(u.skipMain)}</a>
  <header class="portal-header">
    <div class="portal-header-inner">
      <a class="brand" href="${hrefTo(base, sp.home)}" aria-label="${esc(u.brandName)}">
        <img class="brand-mark" src="${base}favicon.svg" alt="" width="32" height="32">
        <span class="brand-text">
          <span class="brand-title">${esc(u.brandName)}</span>
          <span class="brand-sub">${esc(u.brandTag)}</span>
        </span>
      </a>

      <nav id="portal-nav" class="portal-nav" aria-label="${esc(u.navAria)}">
        <a href="${hrefTo(base, sp.home)}"${cur("home")}>${esc(u.navHome)}</a>
        <div class="portal-nav-group">
          <a href="${hrefTo(base, sp.mic1)}"${cur("tools")}>${esc(u.navTools)}</a>
          <div class="portal-nav-dropdown">
            <a href="${hrefTo(base, sp.mic1)}"${toolCur("mic1")}>${esc(u.navMic1)}</a>
            <a href="${hrefTo(base, sp.cacheLab)}"${toolCur("cache-lab")}>${esc(u.navCacheLab)}</a>
            <a href="${hrefTo(base, sp.converter)}"${toolCur("converter")}>${esc(u.navConverter)}</a>
          </div>
        </div>
        <a href="${hrefTo(base, sp.tracks)}"${cur("tracks")}>${esc(u.navTracks)}</a>
        <a href="${hrefTo(base, sp.articles)}"${cur("articles")}>${esc(u.navArticles)}</a>
        <a href="${hrefTo(base, sp.exercises)}"${cur("exercises")}>${esc(u.navExercises)}</a>
        <a href="${hrefTo(base, sp.reference)}"${cur("reference")}>${esc(u.navReference)}</a>
        <a href="${hrefTo(base, sp.about)}"${cur("about")}>${esc(u.navAbout)}</a>
      </nav>

      <div class="header-actions">
        ${langControl}
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="portal-nav" aria-label="${esc(u.menuLabel)}">☰ ${esc(u.menuLabel)}</button>
      </div>
    </div>
  </header>`;
}

function renderAdSlot(slotKey, lang) {
  const label = L[lang].adLabel;
  return `<aside class="ad-slot ad-slot--hidden" id="ad-slot-${slotKey}" data-ad-slot-name="${slotKey}" data-ad-label="${esc(label)}" aria-label="${esc(label)}"></aside>`;
}

function renderPortalFooter({ lang, base, altUrlPath }) {
  const u = L[lang];
  const sp = sectionPaths(lang);
  const altHref = hrefTo(base, altUrlPath);
  const altHrefLang = lang === "en" ? "pt-BR" : "en";

  return `  <footer class="site-footer">
    <div class="footer-grid">
      <div class="footer-notes">
        <strong>${esc(u.brandName)}</strong>
        <p>${esc(u.footerDisclaimer)}</p>
        <p>${esc(u.footerPrivacy)}</p>
        <p class="card-meta">${esc(u.footerCopyright)}</p>
      </div>
      <div class="footer-col">
        <h3>${esc(u.footerColTools)}</h3>
        <ul>
          <li><a href="${hrefTo(base, sp.mic1)}">${esc(u.navMic1)}</a></li>
          <li><a href="${hrefTo(base, sp.cacheLab)}">${esc(u.navCacheLab)}</a></li>
          <li><a href="${hrefTo(base, sp.converter)}">${esc(u.navConverter)}</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h3>${esc(u.footerColStudy)}</h3>
        <ul>
          <li><a href="${hrefTo(base, sp.tracks)}">${esc(u.navTracks)}</a></li>
          <li><a href="${hrefTo(base, sp.articles)}">${esc(u.navArticles)}</a></li>
          <li><a href="${hrefTo(base, sp.exercises)}">${esc(u.navExercises)}</a></li>
          <li><a href="${hrefTo(base, sp.reference)}">${esc(u.navReference)}</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h3>${esc(u.footerColInfo)}</h3>
        <ul>
          <li><a href="${hrefTo(base, sp.about)}">${esc(u.footerAbout)}</a></li>
          <li><a href="${hrefTo(base, sp.privacy)}">${esc(u.footerPrivacyLink)}</a></li>
          <li><a href="${hrefTo(base, sp.terms)}">${esc(u.footerTerms)}</a></li>
          <li><a href="${altHref}" hreflang="${altHrefLang}">${esc(u.altLangName)}</a></li>
          <li><a href="${REPO_URL}" rel="noopener noreferrer" target="_blank">GitHub</a></li>
        </ul>
      </div>
    </div>
  </footer>
  <div id="consent-banner" class="consent-banner hidden" role="region" aria-label="${esc(u.consentAria)}"></div>`;
}

function renderBreadcrumbs(base, items) {
  const parts = items.map((it, idx) => {
    const isLast = idx === items.length - 1;
    if (isLast) return `<span aria-current="page">${esc(it.label)}</span>`;
    return `<a href="${hrefTo(base, it.url)}">${esc(it.label)}</a><span aria-hidden="true">/</span>`;
  });
  return `<nav class="breadcrumbs" aria-label="Breadcrumb">${parts.join(" ")}</nav>`;
}

function breadcrumbJsonLd(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.label,
      item: `${SITE_URL}${it.url}`,
    })),
  };
}

function renderRelatedBlock({ lang, base, topic }) {
  const u = L[lang];
  const sp = sectionPaths(lang);
  const relEx = EXERCISES.filter((e) => e.topic === topic).slice(0, 2);
  const relArt = ARTICLES.filter((a) => a.category === topic).slice(0, 2);
  const refLabel =
    lang === "pt"
      ? "Referência MAC-1 & Glossário Visual"
      : "MAC-1 Reference & Visual Glossary";
  const refDesc =
    lang === "pt"
      ? "Consulte opcodes, RTL, endereços de ROM e 18 diagramas SVG do caminho de dados e cache."
      : "Browse opcodes, RTL, ROM addresses, and 18 inline SVG diagrams for datapath and cache terms.";

  const cards = [];
  for (const ex of relEx) {
    const exSlug = lang === "en" ? ex.slugEn : ex.slugPt;
    const ed = ex[lang];
    cards.push(`<a class="content-card" href="${hrefTo(base, `${sp.exercises}${exSlug}/`)}">
      <div class="card-kicker-row">
        <span class="badge badge-${ex.difficulty}">${esc(u.diffLabels[ex.difficulty])}</span>
        <span class="card-meta">${esc(u.navExercises)}</span>
      </div>
      <h3>${esc(ed.title)}</h3>
      <p>${esc(ed.description)}</p>
      <span class="card-footer-link">${lang === "pt" ? "Resolver exercício →" : "Solve exercise →"}</span>
    </a>`);
  }
  for (const art of relArt) {
    const slug = lang === "en" ? art.slugEn : art.slugPt;
    const ad = art[lang];
    cards.push(`<a class="content-card" href="${hrefTo(base, `${sp.articles}${slug}/`)}">
      <div class="card-kicker-row">
        <span class="badge badge-info">${esc(ad.badge)}</span>
        <span class="card-meta">${esc(u.readMin(art.readTimeMin))}</span>
      </div>
      <h3>${esc(ad.title)}</h3>
      <p>${esc(ad.description)}</p>
      <span class="card-footer-link">${lang === "pt" ? "Ler artigo →" : "Read article →"}</span>
    </a>`);
  }
  if (cards.length < 3) {
    cards.push(`<a class="content-card" href="${hrefTo(base, sp.reference)}">
      <div class="card-kicker-row">
        <span class="badge">${esc(u.navReference)}</span>
        <span class="card-meta">25 ISA + 18 SVGs</span>
      </div>
      <h3>${esc(refLabel)}</h3>
      <p>${esc(refDesc)}</p>
      <span class="card-footer-link">${lang === "pt" ? "Abrir referência →" : "Open reference →"}</span>
    </a>`);
  }

  return `<section class="related-section">
    <h2>${esc(u.relatedTitle)}</h2>
    <div class="portal-grid">${cards.slice(0, 3).join("\n")}</div>
  </section>`;
}

/* ==========================================================================
   1. Portal Hub Pages (2): index.html, en/index.html
   ========================================================================== */

function generateHub(lang) {
  const file = lang === "en" ? "en/index.html" : "index.html";
  const urlPath = lang === "en" ? "/en/" : "/";
  const base = relPrefix(file);
  const sp = sectionPaths(lang);
  const altUrlPath = lang === "en" ? "/" : "/en/";
  const u = L[lang];

  const isPt = lang === "pt";
  const title = isPt
    ? "MIC-1 Web Studio — Portal de Arquitetura de Computadores (Simulador, Livro Vivo & Cache L1)"
    : "MIC-1 Web Studio — Computer Architecture Workbench, Living Book & L1 Cache Lab";
  const description = isPt
    ? "Portal educacional 100% no navegador: simulador MIC-1/MAC-1 com datapath SVG, Lab de Cache L1 (AMAT, 3Cs), Conversor 16-bit/IEEE-754, Livro Vivo em 4 módulos, artigos e exercícios resolvidos."
    : "Free 100% browser-based Computer Architecture portal: MIC-1/MAC-1 simulator with SVG datapath, L1 Cache Lab (AMAT, 3Cs), 16-bit/IEEE-754 converter, 4-module Living Book, articles, and solved exercises.";
  const keywords = isPt
    ? "MIC-1, MAC-1, simulador arquitetura de computadores, cache L1, AMAT, 3Cs, IEEE-754, complemento de 2, exercícios resolvidos"
    : "MIC-1 simulator, MAC-1 assembler, computer architecture portal, L1 cache lab, AMAT, 3C misses, IEEE-754, solved exercises";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "MIC-1 Web Studio",
        url: `${SITE_URL}${urlPath}`,
        inLanguage: u.htmlLang,
        description,
      },
      {
        "@type": "EducationalOrganization",
        name: "MIC-1 Web Studio",
        url: SITE_URL,
        sameAs: [REPO_URL],
      },
    ],
  };

  const toolsCards = isPt
    ? [
        {
          url: sp.mic1,
          badge: "Simulador",
          meta: "23 instruções + ROM 256×32",
          title: "Simulador MIC-1 / MAC-1",
          desc: "Execute Assembly MAC-1 com caminho de dados SVG animado, 4 subciclos do clock, breakpoints, Undo e relatório PDF.",
          cta: "Abrir simulador →",
        },
        {
          url: sp.cacheLab,
          badge: "Memória",
          meta: "AMAT · 3Cs · 6 cenários",
          title: "Laboratório de Cache L1",
          desc: "Teste traces R/W em mapeamento direto, 2/4 vias e totalmente associativo com LRU/FIFO/Random e WT vs. WB.",
          cta: "Abrir Cache Lab →",
        },
        {
          url: sp.converter,
          badge: "Aritmética",
          meta: "S16 / U16 · ULA · Float32",
          title: "Conversor 16-bit & IEEE-754",
          desc: "Manipule bits clicáveis, acompanhe complemento de 2 passo a passo, teste flags N/Z/C/V e decodifique IEEE-754.",
          cta: "Abrir conversor →",
        },
      ]
    : [
        {
          url: sp.mic1,
          badge: "Simulator",
          meta: "23 instructions + 256×32 ROM",
          title: "MIC-1 / MAC-1 Simulator",
          desc: "Run MAC-1 Assembly with an animated SVG datapath, 4-subcycle clock stepping, breakpoints, Undo, and PDF reports.",
          cta: "Open simulator →",
        },
        {
          url: sp.cacheLab,
          badge: "Memory",
          meta: "AMAT · 3Cs · 6 scenarios",
          title: "L1 Cache Lab",
          desc: "Run R/W traces across direct-mapped, 2/4-way, and fully associative caches with LRU/FIFO/Random and WT vs. WB.",
          cta: "Open Cache Lab →",
        },
        {
          url: sp.converter,
          badge: "Arithmetic",
          meta: "S16 / U16 · ALU · Float32",
          title: "16-bit & IEEE-754 Converter",
          desc: "Flip clickable bits, inspect two's complement step by step, test N/Z/C/V ALU flags, and decode IEEE-754 floats.",
          cta: "Open converter →",
        },
      ];

  const html = `${renderHead({ urlPath, ptPath: "/", enPath: "/en/", lang, base, title, description, keywords, jsonLd })}
<body data-default-lang="${lang}" data-base-path="${base}">
${renderPortalHeader({ lang, base, activeSection: "home", activeTool: null, altUrlPath, isToolPage: false })}
  <noscript><div class="noscript-banner">${esc(u.noscriptPortal)}</div></noscript>

  <main id="main-content" class="portal-main">
    <section class="portal-hero">
      <div class="portal-hero-copy">
        <span class="portal-eyebrow">${isPt ? "Bancada aberta · 100% no navegador" : "Open engineering workbench · 100% browser-based"}</span>
        <h1>${isPt ? "Aprenda Arquitetura de Computadores executando o hardware passo a passo" : "Learn Computer Architecture by stepping through the hardware live"}</h1>
        <p class="portal-hero-lead">
          ${isPt
            ? "Simule a microarquitetura MIC-1/MAC-1, analise caches L1 com os 3Cs e AMAT, domine complemento de 2 e IEEE-754 e avance por um Livro Vivo com exercícios resolvidos — sem instalar nada e sem cadastro."
            : "Simulate the MIC-1/MAC-1 microarchitecture, measure L1 caches with 3C misses and AMAT, master two's complement and IEEE-754 floats, and follow an interactive Living Book with solved exercises."}
        </p>
        <div class="portal-cta-row">
          <a class="btn btn-primary btn-lg" href="${hrefTo(base, sp.mic1)}">${isPt ? "Abrir Simulador MIC-1" : "Open MIC-1 Simulator"}</a>
          <a class="btn btn-lg" href="${hrefTo(base, sp.tracks)}">${isPt ? "Começar Trilha Interativa" : "Start Interactive Track"}</a>
        </div>
      </div>
      <div class="portal-hero-stats" aria-label="${isPt ? "Resumo do portal" : "Portal overview"}">
        <div class="hero-stat"><strong>3</strong><span>${isPt ? "Ferramentas interativas isoladas" : "Isolated interactive tools"}</span></div>
        <div class="hero-stat"><strong>4</strong><span>${isPt ? "Módulos no Livro Vivo" : "Living Book modules"}</span></div>
        <div class="hero-stat"><strong>6 + 5</strong><span>${isPt ? "Exercícios resolvidos e simulado" : "Solved exercises & quiz"}</span></div>
        <div class="hero-stat"><strong>25 + 18</strong><span>${isPt ? "Opcodes MAC-1 e SVGs visuais" : "MAC-1 opcodes & SVG glossary"}</span></div>
      </div>
    </section>

    <section class="portal-section">
      <div class="portal-section-head">
        <div>
          <h2>${isPt ? "Ferramentas interativas" : "Interactive tools"}</h2>
          <p>${isPt ? "Cada bancada roda isolada, rápida e 100% client-side com exportação e links compartilháveis." : "Each workbench loads standalone, fast, and 100% client-side with exports and shareable links."}</p>
        </div>
      </div>
      <div class="portal-grid">
        ${toolsCards
          .map(
            (tc) => `<a class="tool-card" href="${hrefTo(base, tc.url)}">
          <div class="card-kicker-row">
            <span class="badge badge-info">${esc(tc.badge)}</span>
            <span class="card-meta">${esc(tc.meta)}</span>
          </div>
          <h3>${esc(tc.title)}</h3>
          <p>${esc(tc.desc)}</p>
          <span class="card-footer-link">${esc(tc.cta)}</span>
        </a>`
          )
          .join("\n        ")}
      </div>
    </section>

    <section class="portal-section">
      <div class="portal-section-head">
        <div>
          <h2>${isPt ? "Livro Vivo — Trilhas Interativas" : "Living Book — Interactive Tracks"}</h2>
          <p>${isPt ? "Do bit ao sistema de cache em 4 módulos práticos com widgets reais embutidos no texto." : "From binary bits to L1 caches in 4 hands-on modules with live embedded widgets."}</p>
        </div>
        <a class="btn btn-sm" href="${hrefTo(base, sp.tracks)}">${isPt ? "Ver todas as trilhas" : "View all tracks"}</a>
      </div>
      <div class="portal-grid portal-grid--4">
        ${TRACK_CHAPTERS.map((ch) => {
          const slug = isPt ? ch.slugPt : ch.slugEn;
          const d = ch[lang];
          return `<a class="track-card" href="${hrefTo(base, `${sp.tracks}${slug}/`)}">
          <div class="card-kicker-row">
            <span class="badge badge-info">${esc(u.moduleLabel(ch.order))}</span>
            <span class="card-meta">${esc(u.durationLabel(ch.durationMin))}</span>
          </div>
          <h3>${esc(d.title)}</h3>
          <p>${esc(d.description)}</p>
          <span class="card-footer-link">${isPt ? "Estudar módulo →" : "Study module →"}</span>
        </a>`;
        }).join("\n        ")}
      </div>
    </section>

    ${renderAdSlot("hub-mid", lang)}

    <section class="portal-section">
      <div class="portal-section-head">
        <div>
          <h2>${isPt ? "Biblioteca de Artigos" : "Articles Library"}</h2>
          <p>${isPt ? "Explicações aprofundadas sobre microarquitetura, AMAT, Write-Back e IEEE-754." : "In-depth explainers on microarchitecture, AMAT, Write-Back, and IEEE-754."}</p>
        </div>
        <a class="btn btn-sm" href="${hrefTo(base, sp.articles)}">${isPt ? "Explorar artigos" : "Browse articles"}</a>
      </div>
      <div class="portal-grid portal-grid--4">
        ${ARTICLES.map((art) => {
          const slug = isPt ? art.slugPt : art.slugEn;
          const d = art[lang];
          return `<a class="content-card" href="${hrefTo(base, `${sp.articles}${slug}/`)}">
          <div class="card-kicker-row">
            <span class="badge">${esc(d.badge)}</span>
            <span class="card-meta">${esc(u.readMin(art.readTimeMin))}</span>
          </div>
          <h3>${esc(d.title)}</h3>
          <p>${esc(d.description)}</p>
          <span class="card-footer-link">${isPt ? "Ler artigo →" : "Read article →"}</span>
        </a>`;
        }).join("\n        ")}
      </div>
    </section>

    <section class="portal-section">
      <div class="portal-section-head">
        <div>
          <h2>${isPt ? "Exercícios Resolvidos & Simulado" : "Solved Exercises & Quick Quiz"}</h2>
          <p>${isPt ? "Questões clássicas de prova com dicas, resolução comentada e execução direta no simulador." : "Classic exam problems with progressive hints, full solutions, and one-click simulation."}</p>
        </div>
        <a class="btn btn-sm" href="${hrefTo(base, sp.exercises)}">${isPt ? "Ver banco completo" : "View all exercises"}</a>
      </div>
      <div class="portal-grid">
        ${EXERCISES.slice(0, 3)
          .map((ex) => {
            const slug = isPt ? ex.slugPt : ex.slugEn;
            const d = ex[lang];
            return `<a class="content-card" href="${hrefTo(base, `${sp.exercises}${slug}/`)}">
          <div class="card-kicker-row">
            <span class="badge badge-${ex.difficulty}">${esc(u.diffLabels[ex.difficulty])}</span>
            <span class="card-meta">${esc(u.topicLabels[ex.topic])}</span>
          </div>
          <h3>${esc(d.title)}</h3>
          <p>${esc(d.description)}</p>
          <span class="card-footer-link">${isPt ? "Ver resolução →" : "View solution →"}</span>
        </a>`;
          })
          .join("\n        ")}
      </div>
    </section>

    <section class="ref-banner">
      <div>
        <h2>${isPt ? "Referência Técnica MAC-1 & Glossário Visual" : "MAC-1 Technical Reference & Visual Glossary"}</h2>
        <p>
          ${isPt
            ? "Pesquise rapidamente as 23 instruções MAC-1 e diretivas com botão de teste no simulador, além de 18 conceitos ilustrados com diagramas SVG."
            : "Instantly search all 23 MAC-1 instructions and directives with one-click simulator tests, plus 18 concepts illustrated with inline SVG diagrams."}
        </p>
      </div>
      <a class="btn btn-primary btn-lg" href="${hrefTo(base, sp.reference)}">${isPt ? "Abrir Referência →" : "Open Reference →"}</a>
    </section>
  </main>

${renderPortalFooter({ lang, base, altUrlPath })}
  <script type="module" src="${base}src/portal.js"></script>
</body>
</html>
`;

  registerUrl(file, urlPath, "/", "/en/", "weekly", "1.0", html);
}

/* ==========================================================================
   2. Isolated Tool Pages (6): mic1/, cache-lab/, converter/ (PT + EN)
   ========================================================================== */

function renderToolSubbar(lang, base, activeTool) {
  const u = L[lang];
  const sp = sectionPaths(lang);
  const cls = (t) => (t === activeTool ? ' class="is-active" aria-current="page"' : "");
  return `  <div class="tool-subbar">
    <nav class="tool-subbar-links" aria-label="${esc(u.navTools)}">
      <a href="${hrefTo(base, sp.mic1)}"${cls("mic1")}>${esc(u.navMic1)}</a>
      <a href="${hrefTo(base, sp.cacheLab)}"${cls("cache-lab")}>${esc(u.navCacheLab)}</a>
      <a href="${hrefTo(base, sp.converter)}"${cls("converter")}>${esc(u.navConverter)}</a>
    </nav>
    <div class="tool-subbar-actions">
      <button id="btn-share" class="btn btn-sm" type="button" data-i18n="btn.share" data-i18n-title="btn.share.title" title="${esc(u.btnShareTitle)}">${esc(u.btnShare)}</button>
      <button id="btn-print-report" class="btn btn-sm btn-primary" type="button" data-i18n="btn.print" data-i18n-title="btn.print.title" title="${esc(u.btnPrintTitle)}">${esc(u.btnPrint)}</button>
    </div>
  </div>`;
}

function renderMic1Section(lang) {
  const isPt = lang === "pt";
  return `<section id="view-mic1" class="tool-view active" aria-label="${isPt ? "Simulador MIC-1 / MAC-1" : "MIC-1 / MAC-1 Simulator"}" data-i18n-aria-label="aria.mic1View">
      <div class="toolbar">
        <div class="toolbar-group" role="group" aria-label="${isPt ? "Controles de execução" : "Execution controls"}" data-i18n-aria-label="aria.controls">
          <button id="btn-subcycle" class="btn btn-subcycle" type="button" data-i18n="ctrl.subcycle" data-i18n-title="ctrl.subcycle.title">${isPt ? "Subciclo" : "Subcycle"}</button>
          <button id="btn-micro" class="btn btn-primary" type="button" data-i18n="ctrl.micro" data-i18n-title="ctrl.micro.title">Micro</button>
          <button id="btn-macro" class="btn" type="button" data-i18n="ctrl.macro" data-i18n-title="ctrl.macro.title">Macro</button>
          <button id="btn-run" class="btn" type="button" data-i18n="ctrl.run" data-i18n-title="ctrl.run.title">${isPt ? "Executar" : "Run"}</button>
          <button id="btn-undo" class="btn btn-ghost" type="button" data-i18n="ctrl.undo" data-i18n-title="ctrl.undo.title">${isPt ? "Desfazer" : "Undo"}</button>
          <button id="btn-reset" class="btn btn-danger-outline" type="button" data-i18n="ctrl.reset" data-i18n-title="ctrl.reset.title">${isPt ? "Resetar" : "Reset"}</button>
          <span class="toolbar-sep" aria-hidden="true"></span>
          <button id="btn-play" class="btn btn-play" type="button" data-i18n="ctrl.play" data-i18n-title="ctrl.play.title">Play</button>
          <label class="field-inline" for="cfg-play-mode">
            <span class="sr-only" data-i18n="ctrl.mode">${isPt ? "Modo" : "Mode"}</span>
            <select id="cfg-play-mode" class="select" aria-label="${isPt ? "Modo de reprodução" : "Playback mode"}" data-i18n-aria-label="aria.playMode">
              <option value="subcycle" data-i18n="ctrl.mode.subcycle">${isPt ? "Subciclo" : "Subcycle"}</option>
              <option value="micro" data-i18n="ctrl.mode.micro" selected>Micro</option>
              <option value="macro" data-i18n="play.mode.macro">Macro</option>
            </select>
          </label>
          <label class="field-inline" for="cfg-play-speed">
            <span class="sr-only" data-i18n="ctrl.speed">${isPt ? "Velocidade" : "Speed"}</span>
            <select id="cfg-play-speed" class="select" aria-label="${isPt ? "Velocidade da animação" : "Animation speed"}" data-i18n-aria-label="aria.playSpeed">
              <option value="900">900 ms</option>
              <option value="450" selected>450 ms</option>
              <option value="220">220 ms</option>
              <option value="90">90 ms</option>
            </select>
          </label>
        </div>
        <div class="toolbar-stats" aria-live="polite">
          <span class="stat-chip"><span data-i18n="kpi.microCycles">Micro</span> <strong id="cnt-micro">0</strong></span>
          <span class="stat-chip"><span data-i18n="kpi.stalls">Stalls</span> <strong id="cnt-stall">0</strong></span>
          <span class="stat-chip"><span data-i18n="kpi.macros">Macros</span> <strong id="cnt-macro">0</strong></span>
          <span class="stat-chip">CPI <strong id="cnt-cpi">0.00</strong></span>
          <span id="badge-status" class="badge badge-info" data-i18n="status.ready">${isPt ? "Pronto" : "Ready"}</span>
        </div>
      </div>

      <div class="mic1-grid">
        <div class="mic1-col-left">
          <div class="card svg-card">
            <div class="svg-wrap">
              <svg id="svg-mic1" viewBox="0 0 880 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="svg-mic1-title">
                <title id="svg-mic1-title" data-i18n="svg.title">${isPt ? "Esquemático interativo do caminho de dados, hierarquia de memória cache L1 e unidade de controle da MIC-1" : "Interactive schematic of the MIC-1 datapath, L1 cache memory hierarchy, and control unit"}</title>
                <defs>
                  <marker id="arr-gray" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 7 4 L 0 7 z" fill="#64748b"/>
                  </marker>
                  <marker id="arr-blue" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 7 4 L 0 7 z" fill="#1d4ed8"/>
                  </marker>
                </defs>
                <rect class="zona-box" x="14" y="14" width="424" height="436" rx="10"/>
                <text class="zona-txt" x="26" y="30" data-i18n="svg.zone.datapath">${isPt ? "Caminho de Dados (Datapath · 16 bits)" : "Datapath (16-bit)"}</text>
                <rect class="zona-box" x="454" y="14" width="412" height="202" rx="10"/>
                <text class="zona-txt" x="466" y="30" data-i18n="svg.zone.memory">${isPt ? "Hierarquia de Memória (L1 &amp; RAM 4K×16)" : "Memory Hierarchy (L1 &amp; RAM 4K×16)"}</text>
                <rect class="zona-box" x="454" y="232" width="412" height="314" rx="10"/>
                <text class="zona-txt" x="466" y="248" data-i18n="svg.zone.control">${isPt ? "Unidade de Controle (Microprograma 256×32)" : "Control Unit (Control Store 256×32)"}</text>
                <rect class="zona-box" x="14" y="466" width="424" height="80" rx="10"/>
                <text class="zona-txt" x="26" y="484" data-i18n="svg.zone.legend">${isPt ? "Legenda do Esquemático" : "Schematic Legend"}</text>
                <rect x="26" y="497" width="14" height="10" rx="2" fill="#eff6ff" stroke="#1d4ed8" stroke-width="1.6"/>
                <text class="legend-txt" x="46" y="506" data-i18n="svg.legend.active">${isPt ? "Ativo no subciclo" : "Active in subcycle"}</text>
                <rect x="150" y="497" width="14" height="10" rx="2" fill="#dcfce7" stroke="#15803d" stroke-width="1.6"/>
                <text class="legend-txt" x="170" y="506" data-i18n="svg.legend.hit">Cache HIT</text>
                <rect x="248" y="497" width="14" height="10" rx="2" fill="#fee2e2" stroke="#991b1b" stroke-width="1.6"/>
                <text class="legend-txt" x="268" y="506" data-i18n="svg.legend.miss">Cache MISS</text>
                <line x1="350" y1="502" x2="376" y2="502" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 3"/>
                <text class="legend-txt" x="382" y="506" data-i18n="svg.legend.control">${isPt ? "Controle" : "Control"}</text>
                <text class="legend-txt" x="26" y="530" data-i18n="svg.legend.shortcuts">${isPt ? "Atalhos: Ctrl+Enter Montar · F7 Subciclo · F8 Micro · F9 Executar · Ctrl+Z Desfazer" : "Shortcuts: Ctrl+Enter Assemble · F7 Subcycle · F8 Micro · F9 Run · Ctrl+Z Undo"}</text>

                <g id="comp-BUS_A" class="comp-fio">
                  <path class="fio-bus" d="M 58 112 L 40 112 L 40 226 L 58 226" marker-end="url(#arr-gray)"/>
                  <text class="bus-lbl" x="34" y="172" text-anchor="end" transform="rotate(-90 34 172)" data-i18n="svg.bus.a">BUS A</text>
                </g>
                <g id="comp-BUS_B" class="comp-fio">
                  <path class="fio-bus" d="M 226 112 L 244 112 L 244 192 L 216 192 L 216 204" marker-end="url(#arr-gray)"/>
                  <text class="bus-lbl" x="248" y="152">B</text>
                </g>
                <g id="comp-FIO_LATCHB_MAR" class="comp-fio"><path d="M 262 222 L 274 222 L 274 68 L 296 68" marker-end="url(#arr-gray)"/></g>
                <g id="comp-FIO_LATCHA_AMUX" class="comp-fio"><path d="M 102 248 L 102 270" marker-end="url(#arr-gray)"/></g>
                <g id="comp-FIO_MBR_AMUX" class="comp-fio"><path d="M 358 168 L 358 259 L 138 259 L 138 270" marker-end="url(#arr-gray)"/></g>
                <g id="comp-FIO_AMUX_ULA" class="comp-fio"><path d="M 122 308 L 122 326" marker-end="url(#arr-gray)"/></g>
                <g id="comp-FIO_LATCHB_ULA" class="comp-fio"><path d="M 216 248 L 216 326" marker-end="url(#arr-gray)"/></g>
                <g id="comp-FIO_ULA_SH" class="comp-fio"><path d="M 170 374 L 170 388" marker-end="url(#arr-gray)"/></g>
                <g id="comp-BUS_C" class="comp-fio">
                  <path class="fio-bus" d="M 170 426 L 170 438 L 24 438 L 24 58 L 58 58" marker-end="url(#arr-gray)"/>
                  <path class="fio-bus" d="M 170 438 L 284 438 L 284 150 L 296 150" marker-end="url(#arr-gray)"/>
                  <text class="bus-lbl" x="92" y="440" data-i18n="svg.bus.c">${isPt ? "BUS C (escrita)" : "BUS C (write)"}</text>
                </g>
                <g id="comp-FIO_FLAGS_SEQ" class="comp-fio">
                  <path class="fio-controle" d="M 244 350 L 444 350 L 444 300 L 472 300" marker-end="url(#arr-gray)"/>
                  <text class="bus-lbl" x="342" y="345" text-anchor="middle">N, Z</text>
                </g>
                <g id="comp-ADDR" class="comp-fio">
                  <path class="fio-bus" d="M 420 68 L 446 68 L 446 72 L 472 72" marker-end="url(#arr-gray)"/>
                  <path class="fio-bus" d="M 446 68 L 446 152 L 472 152" marker-end="url(#arr-gray)"/>
                  <text class="bus-lbl" x="444" y="61" text-anchor="middle" data-i18n="svg.bus.addr">ADDR</text>
                </g>
                <path class="fio" d="M 420 144 L 462 144 L 462 174 L 472 174" marker-end="url(#arr-gray)" marker-start="url(#arr-gray)"/>
                <path class="fio" d="M 654 78 L 694 78" marker-end="url(#arr-gray)" marker-start="url(#arr-gray)"/>
                <path class="fio" d="M 654 164 L 694 164" marker-end="url(#arr-gray)" marker-start="url(#arr-gray)"/>
                <g id="comp-FIO_SEQ_MMUX" class="comp-fio"><path d="M 594 294 L 626 294" marker-end="url(#arr-gray)"/></g>
                <g id="comp-FIO_INC_MMUX" class="comp-fio"><path d="M 800 268 L 800 256 L 678 256 L 678 268" marker-end="url(#arr-gray)"/></g>
                <g id="comp-FIO_MMUX_MPC" class="comp-fio"><path d="M 678 318 L 678 338" marker-end="url(#arr-gray)"/></g>
                <g id="comp-FIO_MPC_INC" class="comp-fio"><path d="M 730 362 L 800 362 L 800 318" marker-end="url(#arr-gray)"/></g>
                <g id="comp-FIO_MPC_ROM" class="comp-fio"><path d="M 678 386 L 678 408" marker-end="url(#arr-gray)"/></g>
                <g id="comp-FIO_ROM_MIR" class="comp-fio"><path d="M 662 468 L 662 486" marker-end="url(#arr-gray)"/></g>

                <g id="comp-BANCO_REGS" class="comp-bloco">
                  <rect class="bloco-rect" x="58" y="42" width="168" height="142" rx="7"/>
                  <text class="bloco-titulo" x="142" y="59" text-anchor="middle" data-i18n="svg.block.regbank">${isPt ? "Banco de Registradores" : "Register Bank"}</text>
                  <line x1="66" y1="65" x2="218" y2="65" stroke="#e2e8f0" stroke-width="1"/>
                  <text class="reg-lbl" x="72" y="82">PC</text><text id="svg-pc" class="reg-val" x="212" y="82" text-anchor="end">0x0000</text>
                  <text class="reg-lbl" x="72" y="99">AC</text><text id="svg-ac" class="reg-val" x="212" y="99" text-anchor="end">0x0000</text>
                  <text class="reg-lbl" x="72" y="116">SP</text><text id="svg-sp" class="reg-val" x="212" y="116" text-anchor="end">0x1000</text>
                  <text class="reg-lbl" x="72" y="133">IR</text><text id="svg-ir" class="reg-val" x="212" y="133" text-anchor="end">0x0000</text>
                  <text class="reg-lbl" x="72" y="150">TIR</text><text id="svg-tir" class="reg-val" x="212" y="150" text-anchor="end">0x0000</text>
                  <text class="reg-lbl" x="72" y="167">A</text><text id="svg-regA" class="reg-val" x="212" y="167" text-anchor="end">0x0000</text>
                </g>
                <g id="comp-MAR" class="comp-bloco"><rect class="bloco-rect" x="296" y="42" width="124" height="50" rx="7"/><text class="bloco-titulo" x="358" y="61" text-anchor="middle">MAR</text><text id="svg-mar" class="svg-mono" x="358" y="80" text-anchor="middle">0x000</text></g>
                <g id="comp-MBR" class="comp-bloco"><rect class="bloco-rect" x="296" y="116" width="124" height="52" rx="7"/><text class="bloco-titulo" x="358" y="135" text-anchor="middle">MBR</text><text id="svg-mbr" class="svg-mono" x="358" y="155" text-anchor="middle">0x0000</text></g>
                <g id="comp-LATCH_A" class="comp-bloco"><rect class="bloco-rect" x="58" y="204" width="96" height="44" rx="6"/><text class="bloco-titulo" x="106" y="221" text-anchor="middle">Latch A</text><text id="svg-latch-a" class="svg-mono" x="106" y="238" text-anchor="middle">0x0000</text></g>
                <g id="comp-LATCH_B" class="comp-bloco"><rect class="bloco-rect" x="166" y="204" width="96" height="44" rx="6"/><text class="bloco-titulo" x="214" y="221" text-anchor="middle">Latch B</text><text id="svg-latch-b" class="svg-mono" x="214" y="238" text-anchor="middle">0x0000</text></g>
                <g id="comp-AMUX" class="comp-bloco"><rect class="bloco-rect" x="62" y="270" width="120" height="38" rx="6"/><text class="bloco-titulo" x="122" y="286" text-anchor="middle">AMUX</text><text id="svg-amux" class="svg-mono-sm" x="122" y="301" text-anchor="middle">A:0x0000</text></g>
                <g id="comp-ULA" class="comp-bloco"><rect class="bloco-rect" x="96" y="326" width="148" height="48" rx="7"/><text class="bloco-titulo" x="170" y="342" text-anchor="middle" data-i18n="svg.block.alu">${isPt ? "ULA (16 bits)" : "ALU (16-bit)"}</text><text id="svg-ula-op" class="svg-mono-sm" x="170" y="356" text-anchor="middle">+ → 0x0000</text><text id="svg-ula-flags" class="svg-mono-sm" x="170" y="368" text-anchor="middle">N=0 Z=1</text></g>
                <g id="comp-DESLOCADOR" class="comp-bloco"><rect class="bloco-rect" x="96" y="388" width="148" height="38" rx="6"/><text class="bloco-titulo" x="170" y="403" text-anchor="middle" data-i18n="svg.block.shifter">${isPt ? "Deslocador" : "Shifter"}</text><text id="svg-sh" class="svg-mono-sm" x="170" y="418" text-anchor="middle">NO → 0x0000</text></g>
                <g id="comp-ICACHE" class="comp-bloco comp-mem"><rect class="bloco-rect" x="472" y="44" width="182" height="68" rx="7"/><text class="bloco-titulo" x="563" y="66" text-anchor="middle" data-i18n="svg.block.icache">${isPt ? "I-Cache (L1 Instruções)" : "I-Cache (L1 Instructions)"}</text><text id="svg-icache" class="svg-mono" x="563" y="90" text-anchor="middle">0.0% (0H/0M)</text></g>
                <g id="comp-DCACHE" class="comp-bloco comp-mem"><rect class="bloco-rect" x="472" y="130" width="182" height="68" rx="7"/><text class="bloco-titulo" x="563" y="152" text-anchor="middle" data-i18n="svg.block.dcache">${isPt ? "D-Cache (L1 Dados)" : "D-Cache (L1 Data)"}</text><text id="svg-dcache" class="svg-mono" x="563" y="176" text-anchor="middle">0.0% (0H/0M)</text></g>
                <g id="comp-RAM" class="comp-bloco comp-mem"><rect class="bloco-rect" x="694" y="44" width="154" height="154" rx="8"/><text class="bloco-titulo" x="771" y="98" text-anchor="middle" data-i18n="svg.block.ram">${isPt ? "RAM Principal" : "Main RAM"}</text><text class="bloco-sub" x="771" y="116" text-anchor="middle" data-i18n="svg.block.ramSub">4096 × 16 bits</text><text id="svg-ram" class="svg-mono" x="771" y="142" text-anchor="middle">${isPt ? "RAM: 0 pal." : "RAM: 0 w"}</text></g>
                <g id="comp-LOGICA_SEQ" class="comp-bloco comp-ctrl"><rect class="bloco-rect" x="472" y="268" width="122" height="58" rx="7"/><text class="bloco-titulo" x="533" y="289" text-anchor="middle" data-i18n="svg.block.seq">${isPt ? "Lógica Seq." : "Seq. Logic"}</text><text id="svg-seq" class="svg-mono-sm" x="533" y="310" text-anchor="middle">${isPt ? "Próx.: S1" : "Next: S1"}</text></g>
                <g id="comp-MMUX" class="comp-bloco comp-ctrl"><rect class="bloco-rect" x="626" y="268" width="104" height="50" rx="7"/><text class="bloco-titulo" x="678" y="287" text-anchor="middle">MMUX</text><text id="svg-mmux" class="svg-mono-sm" x="678" y="306" text-anchor="middle">SEQ → 1</text></g>
                <g id="comp-INCREMENTADOR" class="comp-bloco comp-ctrl"><rect class="bloco-rect" x="752" y="268" width="96" height="50" rx="7"/><text class="bloco-titulo" x="800" y="287" text-anchor="middle" data-i18n="svg.block.inc">Inc (+1)</text><text id="svg-inc" class="svg-mono-sm" x="800" y="306" text-anchor="middle">1 (0x01)</text></g>
                <g id="comp-MPC" class="comp-bloco comp-ctrl"><rect class="bloco-rect" x="626" y="338" width="104" height="48" rx="7"/><text class="bloco-titulo" x="678" y="357" text-anchor="middle">MPC</text><text id="svg-mpc" class="svg-mono" x="678" y="376" text-anchor="middle">0 (0x00)</text></g>
                <g id="comp-ROM_CONTROLE" class="comp-bloco comp-ctrl"><rect class="bloco-rect" x="472" y="408" width="376" height="60" rx="7"/><text class="bloco-titulo" x="660" y="424" text-anchor="middle" data-i18n="svg.block.rom">${isPt ? "ROM de Controle (256 × 32 bits)" : "Control Store ROM (256 × 32 bits)"}</text><text id="svg-micro-txt" class="svg-mono-sm" x="660" y="441" text-anchor="middle">mar := pc; rd;</text><text id="svg-micro-prox" class="svg-mono-sm" x="660" y="456" text-anchor="middle">pc := pc + 1; rd;</text></g>
                <g id="comp-MIR" class="comp-bloco comp-ctrl"><rect class="bloco-rect" x="472" y="486" width="376" height="48" rx="7"/><text class="bloco-titulo" x="488" y="504">MIR</text><text id="svg-mir-hex" class="svg-mono" x="832" y="504" text-anchor="end">0x00000000</text><text id="svg-mir-sinais" class="svg-mono-sm" x="488" y="522">MAR RD</text></g>
              </svg>
            </div>
          </div>

          <div class="ciclo-box">
            <div id="fases-relogio" class="fases-relogio" aria-label="${isPt ? "Fases do relógio de 4 subciclos" : "4-subcycle clock phases"}" data-i18n-aria-label="aria.clockPhases">
              <div class="fase-item" data-fase="1"><span class="fase-num" data-i18n="phase.1.num">${isPt ? "Subciclo 1" : "Subcycle 1"}</span><span class="fase-nome" data-i18n="phase.1.name">${isPt ? "Carga MIR" : "Load MIR"}</span></div>
              <div class="fase-item" data-fase="2"><span class="fase-num" data-i18n="phase.2.num">${isPt ? "Subciclo 2" : "Subcycle 2"}</span><span class="fase-nome" data-i18n="phase.2.name">${isPt ? "Leitura A/B → Latch" : "Read A/B → Latch"}</span></div>
              <div class="fase-item" data-fase="3"><span class="fase-num" data-i18n="phase.3.num">${isPt ? "Subciclo 3" : "Subcycle 3"}</span><span class="fase-nome" data-i18n="phase.3.name">${isPt ? "ULA / Shift / Mem" : "ALU / Shift / Mem"}</span></div>
              <div class="fase-item" data-fase="4"><span class="fase-num" data-i18n="phase.4.num">${isPt ? "Subciclo 4" : "Subcycle 4"}</span><span class="fase-nome" data-i18n="phase.4.name">${isPt ? "Bus C & Próx. MPC" : "Bus C & Next MPC"}</span></div>
            </div>
            <div class="rastro-header">
              <div id="rastro-titulo" data-i18n="rastro.initial.title">${isPt ? "Pronto para iniciar" : "Ready to start"}</div>
              <div id="rastro-desc" data-i18n="rastro.initial.desc">${isPt ? "Clique em Subciclo (F7), Micro (F8) ou Play para acompanhar cada fase do ciclo de clock." : "Click Subcycle (F7), Micro (F8), or Play to trace each clock phase step by step."}</div>
            </div>
            <ol id="lista-subciclos" class="lista-subciclos"></ol>
          </div>
        </div>

        <div class="mic1-col-right">
          <div class="inspector-card">
            <nav class="abas" role="tablist" aria-label="${isPt ? "Painéis de inspeção" : "Inspector panels"}" data-i18n-aria-label="aria.inspectorTabs">
              <button class="aba ativa" type="button" role="tab" aria-selected="true" aria-controls="aba-montador" data-aba="aba-montador" data-i18n="tab.assembler">${isPt ? "Montador" : "Assembler"}</button>
              <button class="aba" type="button" role="tab" aria-selected="false" aria-controls="aba-regs" data-aba="aba-regs" data-i18n="regs.title">${isPt ? "Registradores" : "Registers"}</button>
              <button class="aba" type="button" role="tab" aria-selected="false" aria-controls="aba-caches" data-aba="aba-caches" data-i18n="tab.cache">${isPt ? "Caches L1" : "L1 Caches"}</button>
              <button class="aba" type="button" role="tab" aria-selected="false" aria-controls="aba-mem" data-aba="aba-mem" data-i18n="tab.memory">${isPt ? "Memória" : "Memory"}</button>
              <button class="aba" type="button" role="tab" aria-selected="false" aria-controls="aba-rom" data-aba="aba-rom" data-i18n="tab.rom">ROM</button>
              <button class="aba" type="button" role="tab" aria-selected="false" aria-controls="aba-hist" data-aba="aba-hist" data-i18n="tab.history">${isPt ? "Histórico" : "History"}</button>
            </nav>

            <div id="aba-montador" class="aba-painel ativa" role="tabpanel">
              <div class="panel-toolbar">
                <div class="panel-toolbar-left">
                  <label class="field-inline" for="select-example"><span data-i18n="editor.example">${isPt ? "Exemplo" : "Example"}</span> <select id="select-example" class="select"></select></label>
                </div>
                <div class="panel-toolbar-right">
                  <button id="btn-assemble" class="btn btn-primary btn-sm" type="button" data-i18n="editor.assemble" data-i18n-title="editor.assemble.title">${isPt ? "Montar" : "Assemble"}</button>
                </div>
              </div>
              <div class="editor-shell">
                <div id="editor-gutter" aria-hidden="true">1</div>
                <textarea id="editor-asm" aria-label="${isPt ? "Código Assembly MAC-1" : "MAC-1 Assembly code"}" data-i18n-aria-label="aria.editorAsm" spellcheck="false" data-i18n-placeholder="editor.placeholder" placeholder="${isPt ? "Digite código Assembly MAC-1 aqui..." : "Write MAC-1 Assembly code here..."}"></textarea>
              </div>
              <div id="msg-assembler" class="msg-assembler" aria-live="polite" data-i18n="editor.waitingAssemble">${isPt ? "Aguardando montagem." : "Waiting to assemble."}</div>
              <div class="panel-toolbar">
                <span class="card-sub" data-i18n="listing.title">${isPt ? "Listagem Montada" : "Assembled Listing"}</span>
                <div class="panel-toolbar-right">
                  <span id="bp-count-asm" class="badge">0 BP(s)</span>
                  <button id="btn-clear-bps-asm" class="btn btn-sm btn-ghost" type="button" data-i18n="editor.clearBps">${isPt ? "Limpar BPs" : "Clear BPs"}</button>
                </div>
              </div>
              <div class="tabela-wrap tabela-wrap--compact">
                <table><thead><tr><th data-i18n="listing.col.addr">${isPt ? "End" : "Addr"}</th><th data-i18n="listing.col.hex">Hex</th><th>Bin</th><th data-i18n="listing.col.source">Assembly</th></tr></thead><tbody id="tbody-listing"></tbody></table>
              </div>
            </div>

            <div id="aba-regs" class="aba-painel" role="tabpanel">
              <div class="mir-box">
                <div class="mir-top"><span class="mir-label" data-i18n="mir.title">${isPt ? "Decodificador MIR (32 bits)" : "MIR Decoder (32-bit)"}</span><span id="mir-hex">0x00000000</span></div>
                <div id="mir-bin">0000 0000 0000 0000 0000 0000 0000 0000</div>
                <div id="mir-fields" class="mir-fields"></div>
              </div>
              <div class="tabela-wrap tabela-wrap--tall">
                <table><thead><tr><th data-i18n="regs.col.reg">Reg</th><th data-i18n="regs.col.dec">S16</th><th data-i18n="regs.col.u16">U16</th><th data-i18n="regs.col.hex">Hex</th><th data-i18n="regs.col.bin">${isPt ? "Binário" : "Binary"}</th></tr></thead><tbody id="tbody-regs"></tbody></table>
              </div>
            </div>

            <div id="aba-caches" class="aba-painel" role="tabpanel">
              <div class="cache-config-grid">
                <label class="field" for="cfg-mode"><span class="field-label" data-i18n="cache.mode">${isPt ? "Mapeamento" : "Mapping"}</span>
                  <select id="cfg-mode" class="select">
                    <option value="direto" data-i18n="cache.mode.direto">${isPt ? "Direto (1-way)" : "Direct (1-way)"}</option>
                    <option value="assoc2" data-i18n="cache.mode.assoc2">${isPt ? "Assoc. 2-way" : "2-Way Assoc."}</option>
                    <option value="assoc4" data-i18n="cache.mode.assoc4">${isPt ? "Assoc. 4-way" : "4-Way Assoc."}</option>
                    <option value="fa4" data-i18n="cache.mode.fa4">${isPt ? "Total Assoc. (4)" : "Full Assoc. (4)"}</option>
                    <option value="fa8" data-i18n="cache.mode.fa8">${isPt ? "Total Assoc. (8)" : "Full Assoc. (8)"}</option>
                  </select>
                </label>
                <label class="field" for="cfg-sets"><span class="field-label" data-i18n="cache.sets">${isPt ? "Conjuntos" : "Sets"}</span><select id="cfg-sets" class="select"><option value="1">1</option><option value="2">2</option><option value="4" selected>4</option><option value="8">8</option></select></label>
                <label class="field" for="cfg-block"><span class="field-label" data-i18n="cache.block">${isPt ? "Bloco (pal.)" : "Block (w)"}</span><select id="cfg-block" class="select"><option value="1" selected>1</option><option value="2">2</option><option value="4">4</option><option value="8">8</option></select></label>
                <label class="field" for="cfg-repl"><span class="field-label" data-i18n="cache.repl">${isPt ? "Substituição" : "Replacement"}</span><select id="cfg-repl" class="select"><option value="lru" selected>LRU</option><option value="fifo">FIFO</option><option value="random">Random</option></select></label>
                <label class="field" for="cfg-write"><span class="field-label" data-i18n="cache.write">${isPt ? "Escrita" : "Write Policy"}</span><select id="cfg-write" class="select"><option value="write_through" data-i18n="cache.write.wt">Write-Through</option><option value="write_back" data-i18n="cache.write.wb">Write-Back</option></select></label>
                <label class="field" for="cfg-alloc"><span class="field-label" data-i18n="cache.alloc">${isPt ? "Alocação" : "Allocation"}</span><select id="cfg-alloc" class="select"><option value="write_allocate" data-i18n="cache.alloc.wa">Write-Allocate</option><option value="no_write_allocate" data-i18n="cache.alloc.nwa">No-Write-Allocate</option></select></label>
                <label class="field" for="cfg-penalty"><span class="field-label" data-i18n="cache.penalty">${isPt ? "Penalidade" : "Miss Penalty"}</span>
                  <select id="cfg-penalty" class="select">
                    <option value="0" data-i18n="opt.cycles.0">${isPt ? "0 ciclos" : "0 cycles"}</option>
                    <option value="2" data-i18n="opt.cycles.2">${isPt ? "2 ciclos" : "2 cycles"}</option>
                    <option value="4" data-i18n="opt.cycles.4" selected>${isPt ? "4 ciclos" : "4 cycles"}</option>
                    <option value="8" data-i18n="opt.cycles.8">${isPt ? "8 ciclos" : "8 cycles"}</option>
                    <option value="12" data-i18n="opt.cycles.12">${isPt ? "12 ciclos" : "12 cycles"}</option>
                  </select>
                </label>
              </div>
              <div class="panel-toolbar">
                <div class="panel-toolbar-left">
                  <button id="btn-apply-cache" class="btn btn-primary btn-sm" type="button" data-i18n="cache.apply">${isPt ? "Aplicar Cache" : "Apply Cache"}</button>
                  <button id="btn-flush-cache" class="btn btn-sm" type="button" data-i18n="cache.flush">Flush D-Cache</button>
                </div>
                <span class="stat-chip"><span data-i18n="kpi.dirty">${isPt ? "Sujas" : "Dirty"}</span> <strong id="cnt-dirty">0</strong></span>
              </div>
              <div class="cache-kpis">
                <div class="kpi-card"><span class="kpi-label" data-i18n="kpi.amat">AMAT</span><span id="kpi-amat" class="kpi-value">1.00</span></div>
                <div class="kpi-card"><span class="kpi-label" data-i18n="kpi.stalls">Stalls</span><span id="kpi-stalls" class="kpi-value">0</span></div>
                <div class="kpi-card"><span class="kpi-label" data-i18n="kpi.ramTraffic">RAM</span><span id="kpi-ram" class="kpi-value">0</span></div>
                <div class="kpi-card"><span class="kpi-label" data-i18n="kpi.3cs">3Cs</span><span id="kpi-3cs" class="kpi-value kpi-value--sm">0/0/0</span></div>
              </div>
              <div class="access-box">
                <div class="access-head"><span id="access-title" data-i18n="cache.waitingAccess">${isPt ? "Aguardando primeiro acesso à cache" : "Waiting for first cache access"}</span><span id="access-badge" class="badge badge-muted" data-i18n="cache.noAccess">${isPt ? "Sem acesso" : "No access"}</span></div>
                <div id="access-bits"></div>
              </div>
              <div class="cache-section-head"><span class="cache-section-title"><span data-i18n="cache.icache">${isPt ? "I-Cache (Instruções)" : "I-Cache (Instructions)"}</span><span id="icache-badge" class="badge">0.0% (0H / 0M)</span></span><span id="icache-info" class="cache-meta"></span></div>
              <div class="tabela-wrap tabela-wrap--compact"><table><thead><tr><th data-i18n="cache.col.set">${isPt ? "Conj." : "Set"}</th><th data-i18n="cache.col.way">${isPt ? "Via" : "Way"}</th><th data-i18n="cache.col.v">V</th><th data-i18n="cache.col.tag">Tag</th><th data-i18n="cache.col.base">Base</th><th data-i18n="cache.col.words">${isPt ? "Palavras" : "Words"}</th><th data-i18n="cache.col.meta">Meta</th></tr></thead><tbody id="tbody-icache"></tbody></table></div>
              <div class="cache-section-head"><span class="cache-section-title"><span data-i18n="cache.dcache">${isPt ? "D-Cache (Dados)" : "D-Cache (Data)"}</span><span id="dcache-badge" class="badge">0.0% (0H / 0M)</span></span><span id="dcache-info" class="cache-meta"></span></div>
              <div class="tabela-wrap tabela-wrap--compact"><table><thead><tr><th data-i18n="cache.col.set">${isPt ? "Conj." : "Set"}</th><th data-i18n="cache.col.way">${isPt ? "Via" : "Way"}</th><th data-i18n="cache.col.v">V</th><th data-i18n="cache.col.d">D</th><th data-i18n="cache.col.tag">Tag</th><th data-i18n="cache.col.base">Base</th><th data-i18n="cache.col.words">${isPt ? "Palavras" : "Words"}</th><th data-i18n="cache.col.meta">Meta</th></tr></thead><tbody id="tbody-dcache"></tbody></table></div>
              <div class="panel-toolbar"><span class="card-sub" data-i18n="cache.compareTitle">${isPt ? "Comparativo de Arquiteturas de Cache" : "Cache Architecture Comparison"}</span><button id="btn-compare" class="btn btn-sm" type="button" data-i18n="cache.compare">${isPt ? "Comparar 6 Cenários" : "Compare 6 Scenarios"}</button></div>
              <div id="wrap-compare" class="hidden">
                <div class="tabela-wrap tabela-wrap--compact"><table><thead><tr><th data-i18n="cache.cmp.config">${isPt ? "Cenário" : "Scenario"}</th><th data-i18n="cache.cmp.hitRate">Hit Rate</th><th data-i18n="cache.cmp.misses">Misses</th><th data-i18n="cache.cmp.amat">AMAT</th><th data-i18n="cache.cmp.stalls">Stalls</th><th data-i18n="cache.cmp.cycles">${isPt ? "Ciclos" : "Cycles"}</th><th data-i18n="cache.cmp.ram">RAM</th></tr></thead><tbody id="tbody-compare"></tbody></table></div>
                <div id="compare-bars" class="compare-bars"></div>
              </div>
            </div>

            <div id="aba-mem" class="aba-painel" role="tabpanel">
              <div class="panel-toolbar"><span class="card-sub" data-i18n="mem.title">${isPt ? "Memória Principal (4096 × 16 bits)" : "Main Memory (4096 × 16-bit)"}</span><input id="mem-filter" type="search" data-i18n-placeholder="mem.filter" placeholder="${isPt ? "Filtrar endereço, rótulo ou instrução..." : "Filter address, label, or instruction..."}" aria-label="${isPt ? "Filtrar memória principal" : "Filter main memory"}" data-i18n-aria-label="aria.memFilter"></div>
              <div class="tabela-wrap tabela-wrap--tall"><table><thead><tr><th data-i18n="mem.col.addr">${isPt ? "End." : "Addr"}</th><th data-i18n="mem.col.label">${isPt ? "Rótulo" : "Label"}</th><th data-i18n="mem.col.hex">Hex</th><th data-i18n="mem.col.s16">S16</th><th data-i18n="mem.col.u16">U16</th><th data-i18n="mem.col.disasm">${isPt ? "Desmontado" : "Disassembly"}</th></tr></thead><tbody id="tbody-mem"></tbody></table></div>
            </div>

            <div id="aba-rom" class="aba-painel" role="tabpanel">
              <div class="panel-toolbar"><span class="card-sub" data-i18n="rom.title">${isPt ? "Memória de Controle (ROM 256 × 32 bits)" : "Control Store (ROM 256 × 32-bit)"}</span><div class="panel-toolbar-right"><span id="bp-count-rom" class="badge">0 BP(s)</span><button id="btn-clear-bps-rom" class="btn btn-sm btn-ghost" type="button" data-i18n="editor.clearBps">${isPt ? "Limpar BPs" : "Clear BPs"}</button></div></div>
              <div class="tabela-wrap tabela-wrap--tall"><table><thead><tr><th data-i18n="rom.col.bp">BP</th><th data-i18n="rom.col.mpc">MPC</th><th data-i18n="rom.col.hex">Hex</th><th data-i18n="rom.col.micro">${isPt ? "Microinstrução" : "Microinstruction"}</th><th data-i18n="rom.col.comment">${isPt ? "Comentário" : "Comment"}</th></tr></thead><tbody id="tbody-rom"></tbody></table></div>
            </div>

            <div id="aba-hist" class="aba-painel" role="tabpanel">
              <div class="panel-toolbar"><input id="filter-hist" type="search" data-i18n-placeholder="hist.filter" placeholder="${isPt ? "Filtrar ciclo, PC, microinstrução ou cache..." : "Filter cycle, PC, microinstruction, or cache..."}" aria-label="${isPt ? "Filtrar histórico" : "Filter execution history"}" data-i18n-aria-label="aria.histFilter"><div class="panel-toolbar-right"><span id="hist-count" class="badge">0</span><button id="btn-export-csv" class="btn btn-sm" type="button" data-i18n="hist.exportCsv">${isPt ? "Exportar CSV" : "Export CSV"}</button><button id="btn-export-json" class="btn btn-sm" type="button" data-i18n="hist.exportJson">${isPt ? "Exportar JSON" : "Export JSON"}</button></div></div>
              <div class="tabela-wrap tabela-wrap--tall"><table><thead><tr><th data-i18n="hist.col.cycle">${isPt ? "Ciclo" : "Cycle"}</th><th data-i18n="hist.col.mpc">MPC</th><th data-i18n="hist.col.pc">PC</th><th data-i18n="hist.col.ac">AC</th><th data-i18n="hist.col.micro">${isPt ? "Microinstrução" : "Microinstruction"}</th><th data-i18n="hist.col.cache">Cache</th></tr></thead><tbody id="tbody-hist"></tbody></table></div>
            </div>
          </div>
        </div>
      </div>
    </section>`;
}

function renderCacheLabSection(lang) {
  const isPt = lang === "pt";
  return `<section id="view-cache-lab" class="tool-view active" aria-label="${isPt ? "Laboratório de Cache L1" : "L1 Cache Lab"}" data-i18n-aria-label="aria.cacheLabView">
      <div class="card">
        <div class="card-header">
          <div>
            <h1 class="card-title" style="font-size:1.2rem" data-i18n="lab.title">${isPt ? "Laboratório Independente de Cache" : "Standalone Cache Lab"}</h1>
            <p class="card-sub" data-i18n="lab.subtitle">${isPt ? "Teste traces manuais de endereços (R/W) em diferentes geometrias e políticas." : "Test manual address traces (R/W) across cache geometries and policies."}</p>
          </div>
          <div class="panel-toolbar-right">
            <button id="btn-run-trace" class="btn btn-primary" type="button" data-i18n="lab.run">${isPt ? "Simular Trace" : "Simulate Trace"}</button>
            <button id="btn-flush-lab" class="btn" type="button" data-i18n="lab.flush">${isPt ? "Limpar / Resetar" : "Clear / Reset"}</button>
            <button id="btn-lab-compare" class="btn btn-subcycle" type="button" data-i18n="lab.compare">${isPt ? "Comparar 6 Cenários" : "Compare 6 Scenarios"}</button>
          </div>
        </div>
        <div class="lab-grid">
          <div class="lab-stack">
            <label class="field" for="trace-preset"><span class="field-label" data-i18n="lab.preset">${isPt ? "Trace de exemplo" : "Sample trace"}</span><select id="trace-preset" class="select"></select></label>
            <label class="field" for="trace-input"><span class="field-label" data-i18n="lab.traceLabel">${isPt ? "Trace de endereços (ex.: R 0x010 ou W 24)" : "Address trace (e.g. R 0x010 or W 24)"}</span><textarea id="trace-input" spellcheck="false" placeholder="R 0x000&#10;R 0x001&#10;W 0x010&#10;R 0x000"></textarea></label>
            <div class="cache-config-grid">
              <label class="field" for="lab-mode"><span class="field-label" data-i18n="cache.mode">${isPt ? "Mapeamento" : "Mapping"}</span>
                <select id="lab-mode" class="select">
                  <option value="direto" data-i18n="cache.mode.direto">${isPt ? "Direto (1-way)" : "Direct (1-way)"}</option>
                  <option value="assoc2" data-i18n="cache.mode.assoc2">${isPt ? "Assoc. 2-way" : "2-Way Assoc."}</option>
                  <option value="assoc4" data-i18n="cache.mode.assoc4">${isPt ? "Assoc. 4-way" : "4-Way Assoc."}</option>
                  <option value="fa4" data-i18n="cache.mode.fa4">${isPt ? "Total Assoc. (4)" : "Full Assoc. (4)"}</option>
                  <option value="fa8" data-i18n="cache.mode.fa8">${isPt ? "Total Assoc. (8)" : "Full Assoc. (8)"}</option>
                </select>
              </label>
              <label class="field" for="lab-sets"><span class="field-label" data-i18n="cache.sets">${isPt ? "Conjuntos" : "Sets"}</span><select id="lab-sets" class="select"><option value="1">1</option><option value="2">2</option><option value="4" selected>4</option><option value="8">8</option></select></label>
              <label class="field" for="lab-block"><span class="field-label" data-i18n="cache.block">${isPt ? "Bloco (pal.)" : "Block (w)"}</span><select id="lab-block" class="select"><option value="1" selected>1</option><option value="2">2</option><option value="4">4</option><option value="8">8</option></select></label>
              <label class="field" for="lab-repl"><span class="field-label" data-i18n="cache.repl">${isPt ? "Substituição" : "Replacement"}</span><select id="lab-repl" class="select"><option value="lru" selected>LRU</option><option value="fifo">FIFO</option><option value="random">Random</option></select></label>
              <label class="field" for="lab-write"><span class="field-label" data-i18n="cache.write">${isPt ? "Escrita" : "Write Policy"}</span><select id="lab-write" class="select"><option value="write_through" data-i18n="cache.write.wt">Write-Through</option><option value="write_back" data-i18n="cache.write.wb">Write-Back</option></select></label>
              <label class="field" for="lab-alloc"><span class="field-label" data-i18n="cache.alloc">${isPt ? "Alocação" : "Allocation"}</span><select id="lab-alloc" class="select"><option value="write_allocate" data-i18n="cache.alloc.wa">Write-Allocate</option><option value="no_write_allocate" data-i18n="cache.alloc.nwa">No-Write-Allocate</option></select></label>
              <label class="field" for="lab-penalty"><span class="field-label" data-i18n="cache.penalty">${isPt ? "Penalidade" : "Miss Penalty"}</span>
                <select id="lab-penalty" class="select">
                  <option value="0" data-i18n="opt.cycles.0">${isPt ? "0 ciclos" : "0 cycles"}</option>
                  <option value="2" data-i18n="opt.cycles.2">${isPt ? "2 ciclos" : "2 cycles"}</option>
                  <option value="4" data-i18n="opt.cycles.4" selected>${isPt ? "4 ciclos" : "4 cycles"}</option>
                  <option value="8" data-i18n="opt.cycles.8">${isPt ? "8 ciclos" : "8 cycles"}</option>
                  <option value="12" data-i18n="opt.cycles.12">${isPt ? "12 ciclos" : "12 cycles"}</option>
                </select>
              </label>
            </div>
          </div>
          <div class="lab-stack">
            <div class="cache-kpis">
              <div class="kpi-card"><span class="kpi-label">Hit Rate</span><span id="lab-kpi-hit" class="kpi-value">0.0%</span></div>
              <div class="kpi-card"><span class="kpi-label" data-i18n="kpi.amat">AMAT</span><span id="lab-kpi-amat" class="kpi-value">1.00</span></div>
              <div class="kpi-card"><span class="kpi-label" data-i18n="kpi.3cs">3Cs</span><span id="lab-kpi-3cs" class="kpi-value kpi-value--sm">0/0/0</span></div>
              <div class="kpi-card"><span class="kpi-label" data-i18n="kpi.ramTraffic">RAM</span><span id="lab-kpi-ram" class="kpi-value">0</span></div>
            </div>
            <div class="cache-section-head">
              <span class="cache-section-title"><span data-i18n="lab.tableTitle">${isPt ? "Estado Final da Cache" : "Final Cache State"}</span><span id="lab-badge" class="badge">0.0% (0H / 0M)</span></span>
              <span id="lab-info" class="cache-meta"></span>
            </div>
            <div class="tabela-wrap tabela-wrap--compact"><table><thead><tr><th data-i18n="cache.col.set">${isPt ? "Conj." : "Set"}</th><th data-i18n="cache.col.way">${isPt ? "Via" : "Way"}</th><th data-i18n="cache.col.v">V</th><th data-i18n="cache.col.d">D</th><th data-i18n="cache.col.tag">Tag</th><th data-i18n="cache.col.base">Base</th><th data-i18n="cache.col.words">${isPt ? "Palavras" : "Words"}</th><th data-i18n="cache.col.meta">Meta</th></tr></thead><tbody id="lab-tbody-lines"></tbody></table></div>
            <div class="cache-section-head"><span class="cache-section-title" data-i18n="lab.eventsTitle">${isPt ? "Eventos de Acesso" : "Access Events"}</span></div>
            <div class="tabela-wrap tabela-wrap--compact"><table><thead><tr><th data-i18n="lab.events.col.step">#</th><th data-i18n="lab.events.col.op">Op</th><th data-i18n="lab.events.col.addr">${isPt ? "End." : "Addr"}</th><th data-i18n="lab.events.col.result">${isPt ? "Resultado" : "Result"}</th><th data-i18n="lab.events.col.3c">${isPt ? "Tipo 3C" : "3C Type"}</th><th data-i18n="lab.events.col.detail">${isPt ? "Detalhes" : "Details"}</th></tr></thead><tbody id="lab-tbody-events"></tbody></table></div>
            <div id="lab-compare-wrap" class="hidden">
              <div class="cache-section-head"><span class="cache-section-title" data-i18n="cache.compareTitle">${isPt ? "Comparativo de Arquiteturas de Cache" : "Cache Architecture Comparison"}</span></div>
              <div class="tabela-wrap tabela-wrap--compact"><table><thead><tr><th data-i18n="cache.cmp.config">${isPt ? "Cenário" : "Scenario"}</th><th data-i18n="cache.cmp.hitRate">Hit Rate</th><th data-i18n="cache.cmp.misses">Misses</th><th data-i18n="cache.cmp.amat">AMAT</th><th data-i18n="cache.cmp.stalls">Stalls</th><th data-i18n="cache.cmp.cycles">${isPt ? "Ciclos" : "Cycles"}</th><th data-i18n="cache.cmp.ram">RAM</th></tr></thead><tbody id="lab-compare-tbody"></tbody></table></div>
              <div id="lab-compare-bars" class="compare-bars"></div>
            </div>
          </div>
        </div>
      </div>
    </section>`;
}

function renderConverterSection(lang) {
  const isPt = lang === "pt";
  return `<section id="view-converter" class="tool-view active" aria-label="${isPt ? "Conversor 16-bit e IEEE-754" : "16-bit and IEEE-754 Converter"}" data-i18n-aria-label="aria.converterView">
      <div class="converter-grid">
        <div class="card card-full">
          <div class="card-header">
            <div>
              <h1 class="card-title" style="font-size:1.2rem" data-i18n="conv.title">${isPt ? "Conversor 16-bit & Complemento de 2" : "16-bit Converter & Two's Complement"}</h1>
              <p class="card-sub" data-i18n="conv.subtitle">${isPt ? "Representação em complemento de 2, manipulação direta de bits e operações de ULA." : "Two's complement representation, clickable bit toggles, and ALU operations."}</p>
            </div>
          </div>
          <div class="form-grid-4">
            <label class="field" for="conv-dec"><span class="field-label" data-i18n="conv.dec">${isPt ? "Decimal (S16: -32768 a 32767)" : "Signed Decimal (S16: -32768 to 32767)"}</span><input id="conv-dec" class="mono" type="text" value="42"></label>
            <label class="field" for="conv-u16"><span class="field-label" data-i18n="conv.u16">${isPt ? "Sem sinal (U16: 0 a 65535)" : "Unsigned (U16: 0 to 65535)"}</span><input id="conv-u16" class="mono" type="text" value="42"></label>
            <label class="field" for="conv-hex"><span class="field-label" data-i18n="conv.hex">Hexadecimal</span><input id="conv-hex" class="mono" type="text" value="0x002A"></label>
            <label class="field" for="conv-oct"><span class="field-label" data-i18n="conv.oct">Octal</span><input id="conv-oct" class="mono" type="text" value="52"></label>
          </div>
          <div style="margin-top:0.9rem"><span class="field-label" data-i18n="conv.bitsTitle" style="display:block;margin-bottom:0.35rem">${isPt ? "Bits (15 → 0) — clique para inverter" : "Bits (15 → 0) — click to toggle"}</span><div id="conv-bits-strip" class="bits-strip"></div></div>
          <div class="readout-list" style="margin-top:0.9rem">
            <div class="readout-box"><span data-i18n="conv.ones">${isPt ? "Complemento de 1" : "One's Complement"}</span><strong id="conv-ones">1111 1111 1101 0101</strong></div>
            <div class="readout-box"><span data-i18n="conv.twos">${isPt ? "Complemento de 2 (-x)" : "Two's Complement (-x)"}</span><strong id="conv-twos">1111 1111 1101 0110 (-42)</strong></div>
          </div>
          <div style="margin-top:0.75rem"><span class="field-label" data-i18n="conv.twosSteps" style="display:block;margin-bottom:0.3rem">${isPt ? "Passo a passo do Complemento de 2" : "Two's Complement Step-by-Step"}</span><div id="conv-twos-steps" class="steps-box"></div></div>
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title" data-i18n="alu.title">${isPt ? "Simulador de ULA 16-bit" : "16-bit ALU Simulator"}</h2></div>
          <div class="form-grid-3">
            <label class="field" for="alu-a"><span class="field-label" data-i18n="alu.a">${isPt ? "Operando A (S16)" : "Operand A (S16)"}</span><input id="alu-a" class="mono" type="number" value="15" min="-32768" max="65535"></label>
            <label class="field" for="alu-b"><span class="field-label" data-i18n="alu.b">${isPt ? "Operando B (S16)" : "Operand B (S16)"}</span><input id="alu-b" class="mono" type="number" value="27" min="-32768" max="65535"></label>
            <label class="field" for="alu-op"><span class="field-label" data-i18n="alu.op">${isPt ? "Operação" : "Operation"}</span>
              <select id="alu-op" class="select">
                <option value="add">ADD (A + B)</option>
                <option value="sub">SUB (A − B)</option>
                <option value="and">AND (A &amp; B)</option>
                <option value="or">OR (A | B)</option>
                <option value="xor">XOR (A ^ B)</option>
                <option value="not_a">NOT (~A)</option>
                <option value="shl">SHL (A &lt;&lt; 1)</option>
                <option value="shr_arith" data-i18n="alu.op.shrArith">${isPt ? "SAR (A >> 1 aritm.)" : "SAR (A >> 1 arith.)"}</option>
                <option value="shr_logic" data-i18n="alu.op.shrLogic">${isPt ? "SHR (A >>> 1 lógico)" : "SHR (A >>> 1 logic)"}</option>
              </select>
            </label>
          </div>
          <div class="readout-list" style="margin-top:0.9rem">
            <div class="readout-box"><span data-i18n="alu.result">${isPt ? "Resultado (S16 / U16)" : "Result (S16 / U16)"}</span><strong id="alu-res-s16">42 (U16: 42)</strong></div>
            <div class="readout-box"><span data-i18n="alu.hex">Hexadecimal</span><strong id="alu-res-hex">0x002A</strong></div>
            <div class="readout-box"><span data-i18n="alu.bin">${isPt ? "Binário" : "Binary"}</span><strong id="alu-res-bin">0000 0000 0010 1010</strong></div>
          </div>
          <div style="margin-top:0.85rem"><span class="field-label" data-i18n="alu.flags" style="display:block;margin-bottom:0.35rem">Flags (N / Z / C / V)</span><div id="alu-flags"></div></div>
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title" data-i18n="ieee.title">${isPt ? "Inspetor IEEE-754 (32-bit)" : "IEEE-754 Inspector (32-bit)"}</h2></div>
          <div class="form-grid-2">
            <label class="field" for="ieee-input"><span class="field-label" data-i18n="ieee.value">${isPt ? "Valor decimal" : "Decimal value"}</span><input id="ieee-input" class="mono" type="text" value="-12.75" placeholder="-12.75, 0.1, Infinity, NaN"></label>
            <label class="field" for="ieee-bits-input"><span class="field-label" data-i18n="ieee.bits">${isPt ? "32 bits (binário ou hex)" : "32 bits (binary or hex)"}</span><input id="ieee-bits-input" class="mono" type="text" placeholder="0xC14C0000"></label>
          </div>
          <div style="margin-top:0.85rem"><div id="ieee-bits-visual" class="bits-strip" aria-label="${isPt ? "Visualização de sinal, expoente e mantissa IEEE-754" : "IEEE-754 sign, exponent, and mantissa bit visualization"}" data-i18n-aria-label="aria.ieeeVisual"></div></div>
          <div class="readout-list" style="margin-top:0.85rem">
            <div class="readout-box"><span data-i18n="ieee.sign">${isPt ? "Sinal (1 bit)" : "Sign (1 bit)"}</span><strong id="ieee-sign">1 (-)</strong></div>
            <div class="readout-box"><span data-i18n="ieee.exp">${isPt ? "Expoente (8 bits)" : "Exponent (8 bits)"}</span><strong id="ieee-exp">10000010 (raw 130, E=3)</strong></div>
            <div class="readout-box"><span data-i18n="ieee.mantissa">${isPt ? "Mantissa (23 bits)" : "Mantissa (23 bits)"}</span><strong id="ieee-mantissa">10011000000000000000000</strong></div>
            <div class="readout-box"><span data-i18n="ieee.hex">Hexadecimal</span><strong id="ieee-hex">0xC14C0000</strong></div>
            <div class="readout-box"><span data-i18n="ieee.class">${isPt ? "Classificação" : "Classification"}</span><strong id="ieee-class">Normal</strong></div>
          </div>
          <div style="margin-top:0.75rem"><span class="field-label" data-i18n="ieee.formula" style="display:block;margin-bottom:0.3rem">${isPt ? "Fórmula decodificada" : "Decoded formula"}</span><div id="ieee-formula" class="steps-box"></div></div>
        </div>
      </div>
    </section>`;
}

const TOOL_SPECS = [
  {
    tool: "mic1",
    guideKey: "mic1",
    topic: "mic1",
    ptUrl: "/mic1/",
    enUrl: "/en/mic1/",
    ptFile: "mic1/index.html",
    enFile: "en/mic1/index.html",
    ptTitle: "Simulador MIC-1 / MAC-1 Online com Datapath SVG | MIC-1 Web Studio",
    enTitle: "Online MIC-1 / MAC-1 Simulator with SVG Datapath | MIC-1 Web Studio",
    ptDesc: "Simulador MIC-1/MAC-1 gratuito no navegador: montador completo, 4 subciclos do clock, ROM 256×32, breakpoints, Undo, cache L1 e relatório PDF.",
    enDesc: "Free browser-based MIC-1/MAC-1 simulator: full assembler, 4-subcycle clock stepping, 256×32 ROM, breakpoints, Undo, L1 cache, and PDF lab reports.",
    render: renderMic1Section,
  },
  {
    tool: "cache-lab",
    guideKey: "cacheLab",
    topic: "cache",
    ptUrl: "/cache-lab/",
    enUrl: "/en/cache-lab/",
    ptFile: "cache-lab/index.html",
    enFile: "en/cache-lab/index.html",
    ptTitle: "Laboratório de Cache L1 Online — 3Cs, AMAT, LRU/FIFO | MIC-1 Web Studio",
    enTitle: "Online L1 Cache Lab — 3Cs, AMAT, LRU/FIFO | MIC-1 Web Studio",
    ptDesc: "Simule traces R/W em cache L1: mapeamento direto, 2/4 vias e totalmente associativo, LRU/FIFO/Random, Write-Through/Write-Back, 3Cs e comparativo de 6 cenários.",
    enDesc: "Simulate R/W address traces across direct-mapped, 2/4-way, and fully associative L1 caches with LRU/FIFO/Random, WT/WB, 3C misses, AMAT, and 6-scenario comparison.",
    render: renderCacheLabSection,
  },
  {
    tool: "converter",
    guideKey: "converter",
    topic: "binary",
    ptUrl: "/converter/",
    enUrl: "/en/converter/",
    ptFile: "converter/index.html",
    enFile: "en/converter/index.html",
    ptTitle: "Conversor 16-bit, Complemento de 2, ULA & IEEE-754 | MIC-1 Web Studio",
    enTitle: "16-bit Two's Complement, ALU & IEEE-754 Converter | MIC-1 Web Studio",
    ptDesc: "Converta inteiros de 16 bits (S16, U16, hex, octal e bits clicáveis), simule ULA 16-bit com flags N/Z/C/V e decodifique ponto flutuante IEEE-754 de 32 bits.",
    enDesc: "Convert 16-bit integers across S16, U16, hex, octal, and clickable bits, run a 16-bit ALU with N/Z/C/V flags, and inspect 32-bit IEEE-754 floats.",
    render: renderConverterSection,
  },
];

function generateTools() {
  for (const spec of TOOL_SPECS) {
    for (const lang of ["pt", "en"]) {
      const file = lang === "en" ? spec.enFile : spec.ptFile;
      const urlPath = lang === "en" ? spec.enUrl : spec.ptUrl;
      const altUrlPath = lang === "en" ? spec.ptUrl : spec.enUrl;
      const base = relPrefix(file);
      const u = L[lang];
      const title = lang === "en" ? spec.enTitle : spec.ptTitle;
      const description = lang === "en" ? spec.enDesc : spec.ptDesc;
      const guide = TOOL_GUIDES[spec.guideKey][lang];
      const faqs = guide.faqs || [];

      const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebApplication",
            name: title,
            url: `${SITE_URL}${urlPath}`,
            image: OG_IMAGE,
            applicationCategory: "EducationalApplication",
            operatingSystem: "Web Browser",
            inLanguage: u.htmlLang,
            description,
            offers: { "@type": "Offer", price: "0", priceCurrency: lang === "en" ? "USD" : "BRL" },
            author: { "@type": "Person", name: "Nicolas Damasceno de Souza" },
            license: "https://opensource.org/licenses/MIT",
          },
          ...(faqs.length
            ? [
                {
                  "@type": "FAQPage",
                  mainEntity: faqs.map((f) => ({
                    "@type": "Question",
                    name: f.q,
                    acceptedAnswer: { "@type": "Answer", text: f.a },
                  })),
                },
              ]
            : []),
        ],
      };

      const faqHtml = faqs.length
        ? `<section class="edu-section">
          <h3>${esc(u.faqTitle)}</h3>
          <div class="faq-list">
            ${faqs.map((f) => `<details class="faq-item"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n            ")}
          </div>
        </section>`
        : "";

      const html = `${renderHead({ urlPath, ptPath: spec.ptUrl, enPath: spec.enUrl, lang, base, title, description, jsonLd })}
<body data-default-tool="${spec.tool}" data-default-lang="${lang}" data-base-path="${base}">
  <div id="global-toast" class="toast hidden" role="status" aria-live="polite"></div>
${renderPortalHeader({ lang, base, activeSection: "tools", activeTool: spec.tool, altUrlPath, isToolPage: true })}
  <noscript><div class="noscript-banner">${esc(u.noscriptTool)}</div></noscript>
${renderToolSubbar(lang, base, spec.tool)}

  <main id="main-content" class="page-main">
    <div class="print-report-header">
      <div><h2>${esc(u.printTitle)}</h2><p>${esc(u.printSubtitle)}</p></div>
      <p>${SITE_URL}${urlPath}</p>
    </div>

    ${spec.render(lang)}

    <article class="edu-guide">
      <header class="edu-header"><h2>${esc(guide.title)}</h2></header>
      <div class="article-body">${guide.html}</div>
      ${faqHtml}
    </article>

    ${renderRelatedBlock({ lang, base, topic: spec.topic })}
    ${renderAdSlot("tool-bottom", lang)}
  </main>

${renderPortalFooter({ lang, base, altUrlPath })}
  <script type="module" src="${base}src/main.js"></script>
</body>
</html>
`;

      registerUrl(file, urlPath, spec.ptUrl, spec.enUrl, "weekly", "0.95", html);
    }
  }
}

/* ==========================================================================
   3. Living Book Tracks (10): 2 indexes + 4 PT chapters + 4 EN chapters
   ========================================================================== */

function generateTracks() {
  const ex1Code = MAC1_EXAMPLES.find((e) => e.id === "01_soma_simples")?.code || "";
  const thrashPreset = CACHE_TRACE_PRESETS.find((p) => p.id === "thrashing_direct");
  const thrashTrace = thrashPreset
    ? thrashPreset.trace.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith(";")).join(", ")
    : "R 0x040, R 0x050, R 0x040, R 0x050";

  for (const lang of ["pt", "en"]) {
    const isPt = lang === "pt";
    const sp = sectionPaths(lang);
    const u = L[lang];
    const indexFile = isPt ? "trilhas/index.html" : "en/tracks/index.html";
    const indexUrl = sp.tracks;
    const altIndexUrl = isPt ? "/en/tracks/" : "/trilhas/";
    const base = relPrefix(indexFile);

    const idxTitle = isPt
      ? "Trilhas Interativas (Livro Vivo) — MIC-1 Web Studio"
      : "Interactive Tracks (Living Book) — MIC-1 Web Studio";
    const idxDesc = isPt
      ? "Aprenda Arquitetura de Computadores em 4 módulos práticos com widgets interativos: complemento de 2, ULA/IEEE-754, MIC-1 e cache L1 (3Cs)."
      : "Learn Computer Architecture across 4 hands-on modules with embedded live widgets: two's complement, ALU/IEEE-754, MIC-1, and L1 caches (3Cs).";
    const bc = [
      { label: u.bcHome, url: sp.home },
      { label: u.navTracks, url: indexUrl },
    ];

    const indexHtml = `${renderHead({ urlPath: indexUrl, ptPath: "/trilhas/", enPath: "/en/tracks/", lang, base, title: idxTitle, description: idxDesc, jsonLd: { "@context": "https://schema.org", "@graph": [breadcrumbJsonLd(bc)] } })}
<body data-default-lang="${lang}" data-base-path="${base}">
${renderPortalHeader({ lang, base, activeSection: "tracks", activeTool: null, altUrlPath: altIndexUrl, isToolPage: false })}
  <noscript><div class="noscript-banner">${esc(u.noscriptPortal)}</div></noscript>

  <main id="main-content" class="editorial-shell editorial-shell--wide">
    ${renderBreadcrumbs(base, bc)}
    <header class="article-head" style="border-bottom:0;padding-bottom:0">
      <h1>${isPt ? "Livro Vivo — Trilhas Interativas" : "Living Book — Interactive Tracks"}</h1>
      <p class="article-lead">${esc(idxDesc)} ${esc(u.markCompleteHint)}</p>
    </header>

    <div data-widget="track-progress">
      <div class="portal-grid portal-grid--4">
        ${TRACK_CHAPTERS.map((ch) => {
          const slug = isPt ? ch.slugPt : ch.slugEn;
          const d = ch[lang];
          return `<div class="track-card" data-chapter-id="${esc(ch.id)}">
          <div class="card-kicker-row">
            <span class="badge badge-info">${esc(u.moduleLabel(ch.order))}</span>
            <label class="field-inline" style="cursor:pointer">
              <input type="checkbox" aria-label="${esc(d.title)}">
              <span class="card-meta">${esc(u.durationLabel(ch.durationMin))}</span>
            </label>
          </div>
          <h3><a href="${hrefTo(base, `${sp.tracks}${slug}/`)}" style="color:inherit">${esc(d.title)}</a></h3>
          <p>${esc(d.description)}</p>
          <a class="card-footer-link" href="${hrefTo(base, `${sp.tracks}${slug}/`)}">${isPt ? "Abrir módulo →" : "Open module →"}</a>
        </div>`;
        }).join("\n        ")}
      </div>
    </div>

    ${renderAdSlot("tracks-index", lang)}
  </main>

${renderPortalFooter({ lang, base, altUrlPath: altIndexUrl })}
  <script type="module" src="${base}src/portal.js"></script>
</body>
</html>
`;
    registerUrl(indexFile, indexUrl, "/trilhas/", "/en/tracks/", "weekly", "0.9", indexHtml);

    // 4 Chapters
    TRACK_CHAPTERS.forEach((ch, idx) => {
      const slug = isPt ? ch.slugPt : ch.slugEn;
      const ptUrl = `/trilhas/${ch.slugPt}/`;
      const enUrl = `/en/tracks/${ch.slugEn}/`;
      const urlPath = isPt ? ptUrl : enUrl;
      const altUrlPath = isPt ? enUrl : ptUrl;
      const file = isPt ? `trilhas/${ch.slugPt}/index.html` : `en/tracks/${ch.slugEn}/index.html`;
      const cBase = relPrefix(file);
      const d = ch[lang];
      const toolHref = hrefTo(cBase, isPt ? ch.toolPathPt : ch.toolPathEn);

      // Build live widget attributes safely (resolving presets into real code/trace!)
      const attrs = [`data-widget="${esc(ch.widgetType)}"`, `data-simulator-url="${toolHref}"`];
      if (ch.widgetType === "mic1-stepper") {
        attrs.push(`data-program="${esc(ex1Code.trim())}"`);
        attrs.push(`data-mic1-href="${hrefTo(cBase, sp.mic1)}"`);
      } else if (ch.widgetType === "cache-mini") {
        attrs.push(`data-trace="${esc(thrashTrace)}"`);
        attrs.push(`data-map="4x1"`);
        attrs.push(`data-block="4"`);
        attrs.push(`data-cache-href="${hrefTo(cBase, sp.cacheLab)}"`);
      } else if (ch.widgetAttrs) {
        for (const [k, v] of Object.entries(ch.widgetAttrs)) {
          attrs.push(`${k}="${esc(v)}"`);
        }
      }

      const prevCh = idx > 0 ? TRACK_CHAPTERS[idx - 1] : null;
      const nextCh = idx < TRACK_CHAPTERS.length - 1 ? TRACK_CHAPTERS[idx + 1] : null;
      const chBc = [
        { label: u.bcHome, url: sp.home },
        { label: u.navTracks, url: sp.tracks },
        { label: d.title, url: urlPath },
      ];

      const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "LearningResource",
            name: d.title,
            description: d.description,
            url: `${SITE_URL}${urlPath}`,
            inLanguage: u.htmlLang,
            learningResourceType: "Interactive Chapter",
            timeRequired: `PT${ch.durationMin}M`,
            isPartOf: { "@type": "WebSite", name: "MIC-1 Web Studio", url: SITE_URL },
          },
          breadcrumbJsonLd(chBc),
        ],
      };

      const sectionsHtml = d.sections
        .map((sec) => {
          const ad = sec.adAfter ? `\n${renderAdSlot("in-article", lang)}` : "";
          return `<section><h2>${esc(sec.heading)}</h2>${sec.html}</section>${ad}`;
        })
        .join("\n        ");

      const html = `${renderHead({ urlPath, ptPath: ptUrl, enPath: enUrl, lang, base: cBase, title: `${d.title} | MIC-1 Web Studio`, description: d.description, jsonLd })}
<body data-default-lang="${lang}" data-base-path="${cBase}">
${renderPortalHeader({ lang, base: cBase, activeSection: "tracks", activeTool: null, altUrlPath, isToolPage: false })}
  <noscript><div class="noscript-banner">${esc(u.noscriptPortal)}</div></noscript>

  <main id="main-content" class="editorial-shell">
    ${renderBreadcrumbs(cBase, chBc)}
    <article class="article-shell">
      <header class="article-head">
        <div class="article-meta-row">
          <span class="badge badge-info">${esc(u.moduleLabel(ch.order))}</span>
          <span>${esc(u.durationLabel(ch.durationMin))}</span>
        </div>
        <h1>${esc(d.title)}</h1>
        <p class="article-lead">${esc(d.subtitle || d.description)}</p>
      </header>

      <div class="objectives-box">
        <h2>${esc(u.objectivesTitle)}</h2>
        <ul>${d.objectives.map((o) => `<li>${esc(o)}</li>`).join("")}</ul>
      </div>

      <div class="live-widget-box">
        <div class="live-widget-head">
          <h2>${esc(u.widgetTitle)}</h2>
          <a class="btn btn-sm" href="${toolHref}">${esc(u.openToolCta)} →</a>
        </div>
        <p>${esc(d.widgetIntro)}</p>
        <div ${attrs.join(" ")}></div>
      </div>

      <div class="article-body">
        ${sectionsHtml}
      </div>

      <div class="takeaway-box">
        <h2>${esc(u.takeawaysTitle)}</h2>
        <ul>${d.keyTakeaways.map((k) => `<li>${esc(k)}</li>`).join("")}</ul>
      </div>

      <div class="chapter-progress-bar">
        <div data-widget="track-progress" data-chapter-id="${esc(ch.id)}"></div>
        <a class="btn btn-primary" href="${toolHref}">${esc(u.openToolCta)} →</a>
      </div>

      <nav class="chapter-nav" aria-label="${isPt ? "Navegação entre módulos" : "Module navigation"}">
        ${prevCh ? `<a href="${hrefTo(cBase, `${sp.tracks}${isPt ? prevCh.slugPt : prevCh.slugEn}/`)}">${esc(u.prevLabel)}: ${esc(prevCh[lang].title)}</a>` : `<span></span>`}
        ${nextCh ? `<a href="${hrefTo(cBase, `${sp.tracks}${isPt ? nextCh.slugPt : nextCh.slugEn}/`)}">${esc(nextCh[lang].title)} ${esc(u.nextLabel)}</a>` : `<a href="${hrefTo(cBase, sp.exercises)}">${isPt ? "Ir para Exercícios →" : "Go to Exercises →"}</a>`}
      </nav>
    </article>
  </main>

${renderPortalFooter({ lang, base: cBase, altUrlPath })}
  <script type="module" src="${cBase}src/portal.js"></script>
</body>
</html>
`;

      registerUrl(file, urlPath, ptUrl, enUrl, "monthly", "0.85", html);
    });
  }
}

/* ==========================================================================
   4. Articles Library (10): 2 indexes + 4 PT articles + 4 EN articles
   ========================================================================== */

function generateArticles() {
  for (const lang of ["pt", "en"]) {
    const isPt = lang === "pt";
    const sp = sectionPaths(lang);
    const u = L[lang];
    const indexFile = isPt ? "artigos/index.html" : "en/articles/index.html";
    const indexUrl = sp.articles;
    const altIndexUrl = isPt ? "/en/articles/" : "/artigos/";
    const base = relPrefix(indexFile);
    const idxTitle = isPt
      ? "Biblioteca de Artigos — MIC-1, Cache L1 & IEEE-754 | MIC-1 Web Studio"
      : "Articles Library — MIC-1, L1 Cache & IEEE-754 | MIC-1 Web Studio";
    const idxDesc = isPt
      ? "Artigos aprofundados sobre microarquitetura MIC-1, cálculo de AMAT e 3Cs em caches L1, Write-Back vs Write-Through e ponto flutuante IEEE-754."
      : "Deep-dive articles explaining MIC-1 microarchitecture, AMAT and 3C cache misses, Write-Back vs Write-Through, and IEEE-754 floating-point.";
    const bc = [
      { label: u.bcHome, url: sp.home },
      { label: u.navArticles, url: indexUrl },
    ];

    const indexHtml = `${renderHead({ urlPath: indexUrl, ptPath: "/artigos/", enPath: "/en/articles/", lang, base, title: idxTitle, description: idxDesc, jsonLd: { "@context": "https://schema.org", "@graph": [breadcrumbJsonLd(bc)] } })}
<body data-default-lang="${lang}" data-base-path="${base}">
${renderPortalHeader({ lang, base, activeSection: "articles", activeTool: null, altUrlPath: altIndexUrl, isToolPage: false })}
  <noscript><div class="noscript-banner">${esc(u.noscriptPortal)}</div></noscript>

  <main id="main-content" class="editorial-shell editorial-shell--wide">
    ${renderBreadcrumbs(base, bc)}
    <header class="article-head" style="border-bottom:0;padding-bottom:0">
      <h1>${isPt ? "Biblioteca de Artigos" : "Articles Library"}</h1>
      <p class="article-lead">${esc(idxDesc)}</p>
    </header>

    <div data-widget="filter-list">
      <div class="filter-bar">
        <div class="filter-chips" role="group" aria-label="${isPt ? "Filtrar por categoria" : "Filter by category"}">
          <button type="button" class="filter-chip is-active" data-filter-btn data-filter-value="all" aria-pressed="true">${esc(u.allFilter)}</button>
          <button type="button" class="filter-chip" data-filter-btn data-filter-value="mic1" aria-pressed="false">MIC-1</button>
          <button type="button" class="filter-chip" data-filter-btn data-filter-value="cache" aria-pressed="false">Cache</button>
          <button type="button" class="filter-chip" data-filter-btn data-filter-value="binary" aria-pressed="false">${isPt ? "Binário / IEEE-754" : "Binary / IEEE-754"}</button>
        </div>
        <div class="filter-search-wrap">
          <input type="search" data-filter-search placeholder="${esc(u.searchPlaceholder)}" aria-label="${esc(u.searchPlaceholder)}">
          <span class="card-meta" data-filter-count></span>
        </div>
      </div>

      <div class="portal-grid portal-grid--4" style="margin-top:1rem">
        ${ARTICLES.map((art) => {
          const slug = isPt ? art.slugPt : art.slugEn;
          const d = art[lang];
          return `<a class="content-card" data-filter-item data-category="${esc(art.category)}" href="${hrefTo(base, `${sp.articles}${slug}/`)}">
          <div class="card-kicker-row">
            <span class="badge badge-info">${esc(d.badge)}</span>
            <span class="card-meta">${esc(u.readMin(art.readTimeMin))}</span>
          </div>
          <h3>${esc(d.title)}</h3>
          <p>${esc(d.description)}</p>
          <span class="card-footer-link">${isPt ? "Ler artigo →" : "Read article →"}</span>
        </a>`;
        }).join("\n        ")}
      </div>
      <p class="muted" data-filter-empty hidden style="margin-top:1rem">${esc(u.noResults)}</p>
    </div>

    ${renderAdSlot("articles-index", lang)}
  </main>

${renderPortalFooter({ lang, base, altUrlPath: altIndexUrl })}
  <script type="module" src="${base}src/portal.js"></script>
</body>
</html>
`;
    registerUrl(indexFile, indexUrl, "/artigos/", "/en/articles/", "weekly", "0.85", indexHtml);

    // 4 Articles
    for (const art of ARTICLES) {
      const ptUrl = `/artigos/${art.slugPt}/`;
      const enUrl = `/en/articles/${art.slugEn}/`;
      const urlPath = isPt ? ptUrl : enUrl;
      const altUrlPath = isPt ? enUrl : ptUrl;
      const file = isPt ? `artigos/${art.slugPt}/index.html` : `en/articles/${art.slugEn}/index.html`;
      const aBase = relPrefix(file);
      const d = art[lang];
      const toolHref = hrefTo(aBase, isPt ? art.toolPathPt : art.toolPathEn);
      const aBc = [
        { label: u.bcHome, url: sp.home },
        { label: u.navArticles, url: sp.articles },
        { label: d.title, url: urlPath },
      ];

      const toc = d.sections.map((s) => ({ id: slugify(s.heading), heading: s.heading }));
      const faqs = d.faqs || [];

      const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Article",
            headline: d.title,
            description: d.description,
            dateModified: art.updatedAt,
            datePublished: art.updatedAt,
            inLanguage: u.htmlLang,
            image: OG_IMAGE,
            author: { "@type": "Person", name: "Nicolas Damasceno de Souza" },
            publisher: { "@type": "Organization", name: "MIC-1 Web Studio" },
            mainEntityOfPage: `${SITE_URL}${urlPath}`,
          },
          ...(faqs.length
            ? [
                {
                  "@type": "FAQPage",
                  mainEntity: faqs.map((f) => ({
                    "@type": "Question",
                    name: f.q,
                    acceptedAnswer: { "@type": "Answer", text: f.a },
                  })),
                },
              ]
            : []),
          breadcrumbJsonLd(aBc),
        ],
      };

      const sectionsHtml = d.sections
        .map((sec, i) => {
          const ad = sec.adAfter ? `\n${renderAdSlot("in-article", lang)}` : "";
          return `<section><h2 id="${toc[i].id}">${esc(sec.heading)}</h2>${sec.html}</section>${ad}`;
        })
        .join("\n        ");

      const relEx = EXERCISES.filter((e) => e.topic === art.category);

      const html = `${renderHead({ urlPath, ptPath: ptUrl, enPath: enUrl, lang, base: aBase, title: `${d.title} | MIC-1 Web Studio`, description: d.description, jsonLd })}
<body data-default-lang="${lang}" data-base-path="${aBase}">
${renderPortalHeader({ lang, base: aBase, activeSection: "articles", activeTool: null, altUrlPath, isToolPage: false })}
  <noscript><div class="noscript-banner">${esc(u.noscriptPortal)}</div></noscript>

  <main id="main-content" class="editorial-shell">
    ${renderBreadcrumbs(aBase, aBc)}
    <article class="article-shell">
      <header class="article-head">
        <div class="article-meta-row">
          <span class="badge badge-info">${esc(d.badge)}</span>
          <span>${esc(u.readMin(art.readTimeMin))}</span>
          <span>${esc(u.updatedLabel(art.updatedAt))}</span>
        </div>
        <h1>${esc(d.title)}</h1>
        <p class="article-lead">${esc(d.intro || d.description)}</p>
      </header>

      <nav class="toc-box" aria-label="${esc(u.tocTitle)}">
        <h2>${esc(u.tocTitle)}</h2>
        <ol>${toc.map((t) => `<li><a href="#${t.id}">${esc(t.heading)}</a></li>`).join("")}</ol>
      </nav>

      <div class="article-body">
        ${sectionsHtml}
      </div>

      ${faqs.length
        ? `<section class="edu-section">
          <h3>${esc(u.faqTitle)}</h3>
          <div class="faq-list">
            ${faqs.map((f) => `<details class="faq-item"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n            ")}
          </div>
        </section>`
        : ""}

      <section class="related-section" style="padding:1.15rem;box-shadow:none;background:var(--surface-subtle)">
        <h2>${esc(u.practiceTitle)}</h2>
        <div class="portal-grid">
          <a class="tool-card" href="${toolHref}">
            <span class="badge badge-info">${esc(u.openToolCta)}</span>
            <h3>${art.category === "cache" ? esc(u.navCacheLab) : art.category === "binary" ? esc(u.navConverter) : esc(u.navMic1)}</h3>
            <span class="card-footer-link">${esc(u.openToolCta)} →</span>
          </a>
          ${relEx.slice(0, 2).map((ex) => {
            const slug = isPt ? ex.slugPt : ex.slugEn;
            const ed = ex[lang];
            return `<a class="content-card" href="${hrefTo(aBase, `${sp.exercises}${slug}/`)}">
              <span class="badge badge-${ex.difficulty}">${esc(u.diffLabels[ex.difficulty])}</span>
              <h3>${esc(ed.title)}</h3>
              <span class="card-footer-link">${isPt ? "Resolver exercício →" : "Solve exercise →"}</span>
            </a>`;
          }).join("\n          ")}
        </div>
      </section>
    </article>
  </main>

${renderPortalFooter({ lang, base: aBase, altUrlPath })}
  <script type="module" src="${aBase}src/portal.js"></script>
</body>
</html>
`;

      registerUrl(file, urlPath, ptUrl, enUrl, "monthly", "0.85", html);
    }
  }
}

/* ==========================================================================
   5. Solved Exercises & Quick Quiz (14): 2 indexes + 6 PT + 6 EN
   ========================================================================== */

function generateExercises() {
  for (const lang of ["pt", "en"]) {
    const isPt = lang === "pt";
    const sp = sectionPaths(lang);
    const u = L[lang];
    const indexFile = isPt ? "exercicios/index.html" : "en/exercises/index.html";
    const indexUrl = sp.exercises;
    const altIndexUrl = isPt ? "/en/exercises/" : "/exercicios/";
    const base = relPrefix(indexFile);

    const idxTitle = isPt
      ? "Banco de Exercícios Resolvidos & Simulado Rápido | MIC-1 Web Studio"
      : "Solved Exercises & Quick Quiz — MIC-1, Cache & IEEE-754 | MIC-1 Web Studio";
    const idxDesc = isPt
      ? "6 exercícios resolvidos passo a passo (básico, intermediário e nível prova) com botão para abrir no simulador MIC-1, mais simulado rápido de 5 questões."
      : "6 step-by-step solved exercises (basic, intermediate, and exam level) with one-click simulator loading, plus a 5-question quick quiz.";
    const bc = [
      { label: u.bcHome, url: sp.home },
      { label: u.navExercises, url: indexUrl },
    ];

    const quizJson = safeJsonLd(QUIZ_QUESTIONS[lang]);

    const indexHtml = `${renderHead({ urlPath: indexUrl, ptPath: "/exercicios/", enPath: "/en/exercises/", lang, base, title: idxTitle, description: idxDesc, jsonLd: { "@context": "https://schema.org", "@graph": [breadcrumbJsonLd(bc)] } })}
<body data-default-lang="${lang}" data-base-path="${base}">
${renderPortalHeader({ lang, base, activeSection: "exercises", activeTool: null, altUrlPath: altIndexUrl, isToolPage: false })}
  <noscript><div class="noscript-banner">${esc(u.noscriptPortal)}</div></noscript>

  <main id="main-content" class="editorial-shell editorial-shell--wide">
    ${renderBreadcrumbs(base, bc)}
    <header class="article-head" style="border-bottom:0;padding-bottom:0">
      <h1>${isPt ? "Banco de Exercícios Resolvidos & Simulado" : "Solved Exercises & Quick Quiz"}</h1>
      <p class="article-lead">${esc(idxDesc)}</p>
    </header>

    <div data-widget="filter-list">
      <div class="filter-bar">
        <div class="filter-chips" role="group" aria-label="${isPt ? "Filtrar por tópico" : "Filter by topic"}">
          <button type="button" class="filter-chip is-active" data-filter-btn data-filter-group="topic" data-filter-value="all" aria-pressed="true">${esc(u.allFilter)}</button>
          <button type="button" class="filter-chip" data-filter-btn data-filter-group="topic" data-filter-value="mic1" aria-pressed="false">MIC-1</button>
          <button type="button" class="filter-chip" data-filter-btn data-filter-group="topic" data-filter-value="cache" aria-pressed="false">Cache</button>
          <button type="button" class="filter-chip" data-filter-btn data-filter-group="topic" data-filter-value="binary" aria-pressed="false">${isPt ? "Binário / IEEE-754" : "Binary / IEEE-754"}</button>
        </div>
        <div class="filter-chips" role="group" aria-label="${isPt ? "Filtrar por dificuldade" : "Filter by difficulty"}">
          <button type="button" class="filter-chip is-active" data-filter-btn data-filter-group="difficulty" data-filter-value="all" aria-pressed="true">${esc(u.allFilter)}</button>
          <button type="button" class="filter-chip" data-filter-btn data-filter-group="difficulty" data-filter-value="basic" aria-pressed="false">${esc(u.diffLabels.basic)}</button>
          <button type="button" class="filter-chip" data-filter-btn data-filter-group="difficulty" data-filter-value="intermediate" aria-pressed="false">${esc(u.diffLabels.intermediate)}</button>
          <button type="button" class="filter-chip" data-filter-btn data-filter-group="difficulty" data-filter-value="exam" aria-pressed="false">${esc(u.diffLabels.exam)}</button>
        </div>
        <div class="filter-search-wrap">
          <input type="search" data-filter-search placeholder="${esc(u.searchPlaceholder)}" aria-label="${esc(u.searchPlaceholder)}">
          <span class="card-meta" data-filter-count></span>
        </div>
      </div>

      <div class="portal-grid" style="margin-top:1rem">
        ${EXERCISES.map((ex) => {
          const slug = isPt ? ex.slugPt : ex.slugEn;
          const d = ex[lang];
          return `<a class="content-card" data-filter-item data-topic="${esc(ex.topic)}" data-difficulty="${esc(ex.difficulty)}" href="${hrefTo(base, `${sp.exercises}${slug}/`)}">
          <div class="card-kicker-row">
            <span class="badge badge-${ex.difficulty}">${esc(u.diffLabels[ex.difficulty])}</span>
            <span class="card-meta">${esc(u.topicLabels[ex.topic])}</span>
          </div>
          <h3>${esc(d.title)}</h3>
          <p>${esc(d.description)}</p>
          <span class="card-footer-link">${isPt ? "Ver enunciado e solução →" : "View problem & solution →"}</span>
        </a>`;
        }).join("\n        ")}
      </div>
      <p class="muted" data-filter-empty hidden style="margin-top:1rem">${esc(u.noResults)}</p>
    </div>

    ${renderAdSlot("exercises-index", lang)}

    <section class="related-section" id="simulado-rapido">
      <div>
        <h2>${isPt ? "Simulado Rápido (5 questões)" : "Quick Quiz (5 questions)"}</h2>
        <p class="card-sub">${isPt ? "Teste seus conhecimentos em MIC-1, cache L1 e aritmética binária com feedback imediato." : "Test your knowledge of MIC-1, L1 caches, and binary arithmetic with instant feedback."}</p>
      </div>
      <div data-widget="quick-quiz">
        <script type="application/json" class="quiz-data">${quizJson}</script>
      </div>
    </section>
  </main>

${renderPortalFooter({ lang, base, altUrlPath: altIndexUrl })}
  <script type="module" src="${base}src/portal.js"></script>
</body>
</html>
`;
    registerUrl(indexFile, indexUrl, "/exercicios/", "/en/exercises/", "weekly", "0.9", indexHtml);

    // 6 Individual Exercises
    EXERCISES.forEach((ex, idx) => {
      const ptUrl = `/exercicios/${ex.slugPt}/`;
      const enUrl = `/en/exercises/${ex.slugEn}/`;
      const urlPath = isPt ? ptUrl : enUrl;
      const altUrlPath = isPt ? enUrl : ptUrl;
      const file = isPt ? `exercicios/${ex.slugPt}/index.html` : `en/exercises/${ex.slugEn}/index.html`;
      const eBase = relPrefix(file);
      const d = ex[lang];
      const mic1SimHref = `${hrefTo(eBase, sp.mic1)}${ex.simHash || ""}`;
      const secondaryHref =
        ex.toolTarget === "cache-lab"
          ? hrefTo(eBase, sp.cacheLab)
          : ex.toolTarget === "converter"
            ? hrefTo(eBase, sp.converter)
            : null;
      const prevEx = idx > 0 ? EXERCISES[idx - 1] : null;
      const nextEx = idx < EXERCISES.length - 1 ? EXERCISES[idx + 1] : null;
      const eBc = [
        { label: u.bcHome, url: sp.home },
        { label: u.navExercises, url: sp.exercises },
        { label: d.title, url: urlPath },
      ];

      const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "LearningResource",
            name: d.title,
            description: d.description,
            url: `${SITE_URL}${urlPath}`,
            inLanguage: u.htmlLang,
            learningResourceType: "Practice Problem",
            educationalLevel: u.diffLabels[ex.difficulty],
          },
          breadcrumbJsonLd(eBc),
        ],
      };

      const html = `${renderHead({ urlPath, ptPath: ptUrl, enPath: enUrl, lang, base: eBase, title: `${d.title} | MIC-1 Web Studio`, description: d.description, jsonLd })}
<body data-default-lang="${lang}" data-base-path="${eBase}">
${renderPortalHeader({ lang, base: eBase, activeSection: "exercises", activeTool: null, altUrlPath, isToolPage: false })}
  <noscript><div class="noscript-banner">${esc(u.noscriptPortal)}</div></noscript>

  <main id="main-content" class="editorial-shell">
    ${renderBreadcrumbs(eBase, eBc)}
    <article class="article-shell">
      <header class="article-head">
        <div class="article-meta-row">
          <span class="badge badge-${ex.difficulty}">${esc(u.diffLabels[ex.difficulty])}</span>
          <span class="badge badge-info">${esc(u.topicLabels[ex.topic])}</span>
        </div>
        <h1>${esc(d.title)}</h1>
        <p class="article-lead">${esc(d.description)}</p>
      </header>

      <div class="article-body">
        <section>
          <h2>${isPt ? "Enunciado" : "Problem Statement"}</h2>
          ${d.statementHtml}
        </section>
      </div>

      <div class="exercise-cta-bar">
        <a class="btn btn-primary" href="${mic1SimHref}">${esc(u.openSimBtn)} →</a>
        ${secondaryHref ? `<a class="btn" href="${secondaryHref}">${esc(u.openToolSecondary[ex.toolTarget])}</a>` : ""}
      </div>

      ${d.hints?.length
        ? `<details class="hints-details">
          <summary>${esc(u.hintsTitle)}</summary>
          <ol>${d.hints.map((h) => `<li>${esc(h)}</li>`).join("")}</ol>
        </details>`
        : ""}

      ${renderAdSlot("in-exercise", lang)}

      <details class="solution-details">
        <summary>${esc(u.solutionTitle)}</summary>
        <div class="solution-body">${d.solutionHtml}</div>
      </details>

      <div class="takeaway-box">
        <h2>${esc(u.takeawayTitle)}</h2>
        <p>${esc(d.takeaway)}</p>
      </div>

      <nav class="chapter-nav" aria-label="${isPt ? "Navegação entre exercícios" : "Exercise navigation"}">
        ${prevEx ? `<a href="${hrefTo(eBase, `${sp.exercises}${isPt ? prevEx.slugPt : prevEx.slugEn}/`)}">${esc(u.prevLabel)}: ${esc(prevEx[lang].title)}</a>` : `<span></span>`}
        ${nextEx ? `<a href="${hrefTo(eBase, `${sp.exercises}${isPt ? nextEx.slugPt : nextEx.slugEn}/`)}">${esc(nextEx[lang].title)} ${esc(u.nextLabel)}</a>` : `<a href="${hrefTo(eBase, sp.exercises)}">${isPt ? "Ir para Simulado →" : "Take Quick Quiz →"}</a>`}
      </nav>
    </article>

    ${renderRelatedBlock({ lang, base: eBase, topic: ex.topic })}
  </main>

${renderPortalFooter({ lang, base: eBase, altUrlPath })}
  <script type="module" src="${eBase}src/portal.js"></script>
</body>
</html>
`;

      registerUrl(file, urlPath, ptUrl, enUrl, "monthly", "0.8", html);
    });
  }
}

/* ==========================================================================
   6. MAC-1 Reference & Visual Glossary (2): referencia/, en/reference/
   ========================================================================== */

function generateReference() {
  for (const lang of ["pt", "en"]) {
    const isPt = lang === "pt";
    const sp = sectionPaths(lang);
    const u = L[lang];
    const file = isPt ? "referencia/index.html" : "en/reference/index.html";
    const urlPath = sp.reference;
    const altUrlPath = isPt ? "/en/reference/" : "/referencia/";
    const base = relPrefix(file);
    const mic1Href = hrefTo(base, sp.mic1);

    const title = isPt
      ? "Referência MAC-1 (25 itens) & Glossário Visual (18 SVGs) | MIC-1 Web Studio"
      : "MAC-1 Reference (25 entries) & Visual Glossary (18 SVGs) | MIC-1 Web Studio";
    const description = isPt
      ? "Tabela completa pesquisável das 23 instruções MAC-1 + 2 diretivas com opcodes, RTL e botão para testar no simulador, mais glossário visual com 18 diagramas SVG."
      : "Searchable reference table of all 23 MAC-1 instructions + 2 directives with opcodes, RTL, and one-click simulator tests, plus an 18-term inline SVG visual glossary.";
    const bc = [
      { label: u.bcHome, url: sp.home },
      { label: u.navReference, url: urlPath },
    ];

    const jsonLd = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "TechArticle",
          headline: title,
          description,
          url: `${SITE_URL}${urlPath}`,
          inLanguage: u.htmlLang,
          author: { "@type": "Person", name: "Nicolas Damasceno de Souza" },
        },
        {
          "@type": "DefinedTermSet",
          name: isPt ? "Glossário Visual MIC-1 / Cache / Binário" : "MIC-1 / Cache / Binary Visual Glossary",
          hasDefinedTerm: VISUAL_GLOSSARY.map((g) => ({
            "@type": "DefinedTerm",
            name: g[lang].term,
            description: g[lang].shortDef,
          })),
        },
        breadcrumbJsonLd(bc),
      ],
    };

    const html = `${renderHead({ urlPath, ptPath: "/referencia/", enPath: "/en/reference/", lang, base, title, description, jsonLd })}
<body data-default-lang="${lang}" data-base-path="${base}">
${renderPortalHeader({ lang, base, activeSection: "reference", activeTool: null, altUrlPath, isToolPage: false })}
  <noscript><div class="noscript-banner">${esc(u.noscriptPortal)}</div></noscript>

  <main id="main-content" class="editorial-shell editorial-shell--wide">
    ${renderBreadcrumbs(base, bc)}
    <header class="article-head" style="border-bottom:0;padding-bottom:0">
      <h1>${isPt ? "Referência Técnica MAC-1 & Glossário Visual" : "MAC-1 Technical Reference & Visual Glossary"}</h1>
      <p class="article-lead">${esc(description)}</p>
    </header>

    <section class="related-section" id="isa-mac1">
      <h2>${isPt ? "Conjunto de Instruções MAC-1 & Diretivas (25 entradas)" : "MAC-1 Instruction Set & Directives (25 entries)"}</h2>
      <div data-widget="filter-list">
        <div class="filter-bar">
          <div class="filter-chips" role="group" aria-label="${isPt ? "Filtrar instruções" : "Filter instructions"}">
            <button type="button" class="filter-chip is-active" data-filter-btn data-filter-value="all" aria-pressed="true">${esc(u.allFilter)}</button>
            ${Object.entries(u.isaCatLabels)
              .map(([k, lbl]) => `<button type="button" class="filter-chip" data-filter-btn data-filter-value="${k}" aria-pressed="false">${esc(lbl)}</button>`)
              .join("")}
          </div>
          <div class="filter-search-wrap">
            <input type="search" data-filter-search placeholder="${isPt ? "Buscar opcode, mnemônico ou RTL..." : "Search opcode, mnemonic, or RTL..."}" aria-label="${isPt ? "Buscar instrução MAC-1" : "Search MAC-1 instruction"}">
            <span class="card-meta" data-filter-count></span>
          </div>
        </div>

        <div class="tabela-wrap" style="max-height:none;margin-top:0.9rem">
          <table>
            <thead>
              <tr>
                <th>${isPt ? "Mnemônico" : "Mnemonic"}</th>
                <th>${isPt ? "Opcode Hex / Bin" : "Opcode Hex / Bin"}</th>
                <th>RTL</th>
                <th>ROM</th>
                <th>${isPt ? "Descrição e notas" : "Summary & notes"}</th>
                <th>${isPt ? "Ação" : "Action"}</th>
              </tr>
            </thead>
            <tbody>
              ${MAC1_ISA_REFERENCE.map((item) => {
                const d = item[lang];
                const testBtn = item.sampleHash
                  ? `<a class="btn btn-sm btn-primary" href="${mic1Href}${item.sampleHash}">${esc(u.testInSim)}</a>`
                  : `<span class="card-meta">—</span>`;
                return `<tr data-filter-item data-category="${esc(item.category)}">
                <td class="mono"><strong>${esc(item.mnemonic)}</strong><br><span class="badge" style="margin-top:0.2rem">${esc(u.isaCatLabels[item.category] || item.category)}</span></td>
                <td class="mono">${esc(item.opcodeHex)}<br><span class="card-meta">${esc(item.opcodeBin === "Diretiva / Directive" ? (lang === "pt" ? "Diretiva" : "Directive") : item.opcodeBin)}</span></td>
                <td class="mono">${esc(item.rtl)}</td>
                <td class="mono">${esc(item.romAddr || "—")}</td>
                <td><strong>${esc(d.summary)}</strong><br><span class="muted">${esc(d.notes)}</span></td>
                <td>${testBtn}</td>
              </tr>`;
              }).join("\n              ")}
            </tbody>
          </table>
        </div>
        <p class="muted" data-filter-empty hidden style="margin-top:0.75rem">${esc(u.noResults)}</p>
      </div>
    </section>

    ${renderAdSlot("reference-mid", lang)}

    <section class="related-section" id="glossario-visual">
      <h2>${isPt ? "Glossário Visual (18 diagramas SVG)" : "Visual Glossary (18 SVG diagrams)"}</h2>
      <div data-widget="filter-list">
        <div class="filter-bar">
          <div class="filter-chips" role="group" aria-label="${isPt ? "Filtrar glossário" : "Filter glossary"}">
            <button type="button" class="filter-chip is-active" data-filter-btn data-filter-value="all" aria-pressed="true">${esc(u.allFilter)}</button>
            <button type="button" class="filter-chip" data-filter-btn data-filter-value="mic1" aria-pressed="false">MIC-1</button>
            <button type="button" class="filter-chip" data-filter-btn data-filter-value="cache" aria-pressed="false">Cache</button>
            <button type="button" class="filter-chip" data-filter-btn data-filter-value="binary" aria-pressed="false">${isPt ? "Binário / IEEE-754" : "Binary / IEEE-754"}</button>
          </div>
          <div class="filter-search-wrap">
            <input type="search" data-filter-search placeholder="${isPt ? "Buscar termo..." : "Search term..."}" aria-label="${isPt ? "Buscar termo do glossário" : "Search glossary term"}">
            <span class="card-meta" data-filter-count></span>
          </div>
        </div>

        <div class="glossary-grid" style="margin-top:0.9rem">
          ${VISUAL_GLOSSARY.map((g) => {
            const d = g[lang];
            return `<div class="glossary-card" data-filter-item data-category="${esc(g.category)}">
            <div class="glossary-svg">${g.svgDiagram}</div>
            <div class="card-kicker-row"><span class="badge">${esc(u.topicLabels[g.category] || g.category)}</span></div>
            <h3>${esc(d.term)}</h3>
            <p>${esc(d.shortDef)}</p>
            <p class="glossary-detail">${esc(d.detail)}</p>
          </div>`;
          }).join("\n          ")}
        </div>
        <p class="muted" data-filter-empty hidden style="margin-top:0.75rem">${esc(u.noResults)}</p>
      </div>
    </section>
  </main>

${renderPortalFooter({ lang, base, altUrlPath })}
  <script type="module" src="${base}src/portal.js"></script>
</body>
</html>
`;

    registerUrl(file, urlPath, "/referencia/", "/en/reference/", "monthly", "0.9", html);
  }
}

/* ==========================================================================
   7. Legal / Institutional Pages (6): about, privacy, terms (PT + EN)
   ========================================================================== */

const LEGAL_PAGES = [
  {
    file: "about.html", urlPath: "/about.html", ptPath: "/about.html", enPath: "/en/about.html", lang: "pt",
    title: "Sobre — MIC-1 Web Studio",
    description: "Conheça o MIC-1 Web Studio: reescrita autoral client-side sob licença MIT para estudo de MIC-1/MAC-1, cache L1 e aritmética binária, sem afiliação a Tanenbaum/Pearson.",
    metaDate: "Última atualização: 27/12/2026 · Licença MIT",
    heading: "Sobre o MIC-1 Web Studio",
    body: `<p>O <strong>MIC-1 Web Studio</strong> é um portal educacional gratuito que executa <strong>100% no navegador (client-side)</strong>, reunindo simuladores interativos, um Livro Vivo em 4 módulos, biblioteca de artigos, exercícios resolvidos, referência MAC-1 e glossário visual.</p>
      <h2>As três bancadas interativas</h2>
      <ul>
        <li><strong>Simulador MIC-1 / MAC-1:</strong> executa Assembly MAC-1 com caminho de dados SVG animado, ROM 256×32, 4 subciclos de clock, breakpoints, Undo, exportação CSV/JSON e relatório PDF.</li>
        <li><strong>Laboratório de Cache L1:</strong> testa traces R/W em mapeamento direto, associativo 2/4 vias e totalmente associativo, LRU/FIFO/Random, WT/WB, WA/NWA, AMAT e 3Cs.</li>
        <li><strong>Conversor 16-bit &amp; IEEE-754:</strong> conversão em complemento de 2, bits clicáveis, mini-ULA com flags N/Z/C/V e inspetor IEEE-754 de 32 bits.</li>
      </ul>
      <h2>Transparência e não afiliação</h2>
      <p>Projeto independente e autoral em JavaScript ES Modules, publicado sob licença MIT para fins didáticos e inspirado nos conceitos clássicos de MIC-1/MAC-1. <strong>Não é afiliado, endossado ou patrocinado por Andrew S. Tanenbaum, Pearson Education ou qualquer editora.</strong></p>
      <h2>Contato</h2>
      <p>Criado por <strong>Nicolas Damasceno de Souza</strong>. Contato: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> ou <a href="${REPO_URL}/issues" rel="noopener noreferrer" target="_blank">GitHub Issues</a>.</p>`,
  },
  {
    file: "privacy.html", urlPath: "/privacy.html", ptPath: "/privacy.html", enPath: "/en/privacy.html", lang: "pt",
    title: "Política de Privacidade — MIC-1 Web Studio",
    description: "Política de Privacidade (LGPD/GDPR) do MIC-1 Web Studio: execução 100% client-side, localStorage, fontes externas e transparência sobre anúncios.",
    metaDate: "Última atualização: 27/12/2026",
    heading: "Política de Privacidade",
    body: `<p>Esta Política de Privacidade descreve como o <strong>MIC-1 Web Studio</strong> trata informações em conformidade com a <strong>LGPD</strong> (Lei nº 13.709/2018) e o <strong>GDPR</strong>.</p>
      <h2>1. Ausência de backend e não coleta de código</h2>
      <p>O portal é totalmente estático e roda <strong>100% no seu navegador</strong>. Não há contas de usuário, banco remoto ou envio de código Assembly, traces de cache ou progresso de estudo para servidores externos.</p>
      <h2>2. Armazenamento local (localStorage e URL)</h2>
      <p>Preferências como idioma, último código, configuração de cache, progresso dos módulos do Livro Vivo e decisão de consentimento de cookies ficam apenas em <code>localStorage</code>. O botão Compartilhar grava o código apenas no fragmento (<code>#</code>) da URL.</p>
      <h2>3. Fontes externas e hospedagem</h2>
      <p>As páginas carregam fontes via <strong>Google Fonts</strong> e são hospedadas em CDN estático (GitHub Pages / Cloudflare Pages), que podem processar metadados padrão de conexão (IP, navegador e horário) segundo suas próprias políticas.</p>
      <h2>4. Cookies e publicidade (caso ativada)</h2>
      <p>Anúncios permanecem desativados por padrão. Caso Google AdSense ou EthicalAds sejam ativados em domínio próprio, terceiros poderão exibir anúncios respeitando o banner de consentimento e as configurações de privacidade do navegador.</p>
      <h2>5. Contato</h2>
      <p>Para dúvidas de privacidade: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> ou <a href="${REPO_URL}/issues" rel="noopener noreferrer" target="_blank">GitHub Issues</a>.</p>`,
  },
  {
    file: "terms.html", urlPath: "/terms.html", ptPath: "/terms.html", enPath: "/en/terms.html", lang: "pt",
    title: "Termos de Uso — MIC-1 Web Studio",
    description: "Termos de Uso do MIC-1 Web Studio: finalidade educacional gratuita, licença MIT, isenção de garantias e aviso de não afiliação.",
    metaDate: "Última atualização: 27/12/2026",
    heading: "Termos de Uso",
    body: `<p>Ao acessar o <strong>MIC-1 Web Studio</strong>, você concorda com estes termos de uso.</p>
      <h2>1. Finalidade educacional</h2>
      <p>Ferramentas e conteúdos gratuitos para ensino e estudo de microarquitetura MIC-1, MAC-1, memória cache L1 e aritmética binária/IEEE-754.</p>
      <h2>2. Licença MIT</h2>
      <p>Código-fonte distribuído sob licença MIT (Copyright © 2026 Nicolas Damasceno de Souza) em <a href="${REPO_URL}" rel="noopener noreferrer" target="_blank">github.com/damascenogn/mic1-web-studio</a>.</p>
      <h2>3. Isenção de garantias</h2>
      <p>O software é fornecido "como está" (as is). Confira sempre convenções de opcodes, penalidades e arredondamentos com o material do seu professor e mantenha backups externos dos seus programas.</p>
      <h2>4. Não afiliação</h2>
      <p>Projeto educacional independente, sem vínculo com Andrew S. Tanenbaum ou Pearson Education.</p>
      <h2>5. Contato</h2>
      <p><a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> ou <a href="${REPO_URL}/issues" rel="noopener noreferrer" target="_blank">GitHub Issues</a>.</p>`,
  },
  {
    file: "en/about.html", urlPath: "/en/about.html", ptPath: "/about.html", enPath: "/en/about.html", lang: "en",
    title: "About — MIC-1 Web Studio",
    description: "About MIC-1 Web Studio: independent, MIT-licensed, 100% client-side portal for MIC-1/MAC-1, L1 cache lab, and binary arithmetic.",
    metaDate: "Last updated: 2026-12-27 · MIT License",
    heading: "About MIC-1 Web Studio",
    body: `<p><strong>MIC-1 Web Studio</strong> is a free educational portal running <strong>100% client-side in your browser</strong>, combining interactive simulators, a 4-module Living Book, deep-dive articles, solved exercises, MAC-1 reference, and a visual SVG glossary.</p>
      <h2>Three standalone workbenches</h2>
      <ul>
        <li><strong>MIC-1 / MAC-1 Simulator:</strong> runs MAC-1 Assembly with an animated SVG datapath, 256×32 ROM, 4-subcycle clock stepping, breakpoints, Undo, CSV/JSON export, and PDF lab reports.</li>
        <li><strong>L1 Cache Lab:</strong> tests R/W traces across direct-mapped, 2/4-way, and fully associative caches with LRU/FIFO/Random, WT/WB, WA/NWA, AMAT, and 3C misses.</li>
        <li><strong>16-bit &amp; IEEE-754 Converter:</strong> two's complement converter with clickable bits, 16-bit ALU with N/Z/C/V flags, and 32-bit IEEE-754 float inspector.</li>
      </ul>
      <h2>Transparency &amp; non-affiliation</h2>
      <p>An independent, original vanilla ES Modules rewrite licensed under MIT for educational use and inspired by classic MIC-1/MAC-1 teaching concepts. <strong>Not affiliated with, endorsed by, or sponsored by Andrew S. Tanenbaum, Pearson Education, or any publisher.</strong></p>
      <h2>Contact</h2>
      <p>Created by <strong>Nicolas Damasceno de Souza</strong>. Contact: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> or <a href="${REPO_URL}/issues" rel="noopener noreferrer" target="_blank">GitHub Issues</a>.</p>`,
  },
  {
    file: "en/privacy.html", urlPath: "/en/privacy.html", ptPath: "/privacy.html", enPath: "/en/privacy.html", lang: "en",
    title: "Privacy Policy — MIC-1 Web Studio",
    description: "Privacy Policy (GDPR/LGPD) for MIC-1 Web Studio: 100% client-side execution, localStorage, external fonts, and advertising transparency.",
    metaDate: "Last updated: 2026-12-27",
    heading: "Privacy Policy",
    body: `<p>This Privacy Policy explains how <strong>MIC-1 Web Studio</strong> handles information following <strong>GDPR</strong> and Brazil's <strong>LGPD</strong> principles.</p>
      <h2>1. No backend server and no code collection</h2>
      <p>This portal is fully static and executes <strong>100% inside your browser</strong>. There are no user accounts, remote databases, or uploads of Assembly code, cache traces, or track progress.</p>
      <h2>2. Local storage &amp; URL hash sharing</h2>
      <p>Preferences such as language, editor code, cache configuration, Living Book progress, and consent choice are stored solely in <code>localStorage</code>. Share links store code in the URL hash fragment (<code>#</code>), never sent over HTTP.</p>
      <h2>3. External fonts &amp; static hosting</h2>
      <p>Pages load typography from <strong>Google Fonts</strong> and are served via static CDNs (GitHub Pages / Cloudflare Pages), which may log standard request metadata under their own policies.</p>
      <h2>4. Cookies &amp; future advertising</h2>
      <p>Ads are disabled by default. If Google AdSense or EthicalAds is enabled later on a custom domain, third-party ads will honor consent choices and browser privacy controls.</p>
      <h2>5. Contact</h2>
      <p>Privacy inquiries: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> or <a href="${REPO_URL}/issues" rel="noopener noreferrer" target="_blank">GitHub Issues</a>.</p>`,
  },
  {
    file: "en/terms.html", urlPath: "/en/terms.html", ptPath: "/terms.html", enPath: "/en/terms.html", lang: "en",
    title: "Terms of Use — MIC-1 Web Studio",
    description: "Terms of Use for MIC-1 Web Studio: free educational purpose, MIT license, warranty disclaimer, and non-affiliation notice.",
    metaDate: "Last updated: 2026-12-27",
    heading: "Terms of Use",
    body: `<p>By accessing <strong>MIC-1 Web Studio</strong>, you agree to these terms of use.</p>
      <h2>1. Educational purpose</h2>
      <p>Free tools and study guides for learning MIC-1 microarchitecture, MAC-1 assembly, L1 caches, and binary/IEEE-754 arithmetic.</p>
      <h2>2. MIT License</h2>
      <p>Source code released under the MIT License (Copyright © 2026 Nicolas Damasceno de Souza) at <a href="${REPO_URL}" rel="noopener noreferrer" target="_blank">github.com/damascenogn/mic1-web-studio</a>.</p>
      <h2>3. Disclaimer of warranties</h2>
      <p>Provided "as is" without warranty of exact parity with every course convention. Always verify opcodes, latencies, and rounding rules against your syllabus.</p>
      <h2>4. Non-affiliation</h2>
      <p>Independent educational project — not affiliated with Andrew S. Tanenbaum or Pearson Education.</p>
      <h2>5. Contact</h2>
      <p><a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> or <a href="${REPO_URL}/issues" rel="noopener noreferrer" target="_blank">GitHub Issues</a>.</p>`,
  },
];

function generateLegal() {
  for (const page of LEGAL_PAGES) {
    const base = relPrefix(page.file);
    const altUrlPath = page.lang === "en" ? page.ptPath : page.enPath;
    const sp = sectionPaths(page.lang);
    const u = L[page.lang];
    const bc = [
      { label: u.bcHome, url: sp.home },
      { label: page.heading, url: page.urlPath },
    ];
    const html = `${renderHead({
      urlPath: page.urlPath,
      ptPath: page.ptPath,
      enPath: page.enPath,
      lang: page.lang,
      base,
      title: page.title,
      description: page.description,
      jsonLd: { "@context": "https://schema.org", "@graph": [breadcrumbJsonLd(bc)] },
    })}
<body data-default-lang="${page.lang}" data-base-path="${base}">
${renderPortalHeader({ lang: page.lang, base, activeSection: "about", activeTool: null, altUrlPath, isToolPage: false })}
  <noscript><div class="noscript-banner">${esc(u.noscriptPortal)}</div></noscript>

  <main id="main-content" class="editorial-shell">
    ${renderBreadcrumbs(base, bc)}
    <article class="article-shell">
      <header class="article-head">
        <p class="editorial-meta">${esc(page.metaDate)}</p>
        <h1>${esc(page.heading)}</h1>
      </header>
      <div class="article-body">
        ${page.body}
      </div>
    </article>
  </main>

${renderPortalFooter({ lang: page.lang, base, altUrlPath })}
  <script type="module" src="${base}src/portal.js"></script>
</body>
</html>
`;
    registerUrl(page.file, page.urlPath, page.ptPath, page.enPath, "yearly", page.file.includes("about") ? "0.6" : "0.3", html);
  }
}

/* ==========================================================================
   Sitemap (50 URLs + xhtml:link hreflang alternates)
   ========================================================================== */

function generateSitemap() {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${SITEMAP_ENTRIES.map(
  (e) => `  <url>
    <loc>${e.loc}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
    <xhtml:link rel="alternate" hreflang="pt-BR" href="${e.pt}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${e.en}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${e.pt}"/>
  </url>`
).join("\n")}
</urlset>
`;
  writePage("sitemap.xml", xml);
}

/* ==========================================================================
   Run All Generators
   ========================================================================== */

generateHub("pt");
generateHub("en");
generateTools();
generateTracks();
generateArticles();
generateExercises();
generateReference();
generateLegal();
generateSitemap();

console.log(`Generated ${SITEMAP_ENTRIES.length} HTML pages + sitemap.xml (total writes: ${GENERATED.length}).`);
