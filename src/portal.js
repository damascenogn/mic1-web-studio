/**
 * Lightweight entrypoint for editorial, hub, guide, exercise, reference, and legal pages.
 * Keeps workbench bundles off content pages while preserving shared-link compatibility.
 */

import { initConsentBanner, initAdSlots } from "./config.js";
import { initLiveWidgets } from "./ui/live-widgets.js";
import { normalizeLang } from "./engine/constants.js";

const CONSENT_I18N = {
  pt: {
    "consent.aria": "Preferências de privacidade e anúncios",
    "consent.text": "Podemos exibir anúncios opcionais para manter esta ferramenta gratuita.",
    "consent.privacyLink": "Política de Privacidade",
    "consent.accept": "Aceitar anúncios",
    "consent.essential": "Apenas essenciais",
  },
  en: {
    "consent.aria": "Privacy and advertising preferences",
    "consent.text": "We may display optional ads to help keep this educational tool free.",
    "consent.privacyLink": "Privacy Policy",
    "consent.accept": "Accept ads",
    "consent.essential": "Essential only",
  },
};

function isHomePath(pathname) {
  return (
    pathname === "/" ||
    pathname === "/index.html" ||
    pathname === "/en/" ||
    pathname === "/en" ||
    pathname === "/en/index.html" ||
    /\/mic1-web-studio\/(?:en\/)?(?:index\.html)?$/.test(pathname)
  );
}

function redirectLegacyShareHash() {
  if (typeof window === "undefined") return false;
  const hash = window.location.hash || "";
  if (!hash || (!hash.includes("code=") && !hash.includes("cfg="))) return false;
  const path = window.location.pathname || "";
  if (!isHomePath(path)) return false;
  const target = path.endsWith("/en") ? "./en/mic1/" : "./mic1/";
  window.location.replace(`${target}${hash}`);
  return true;
}

function initMobileNav() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".portal-nav");
  if (!toggle || !nav) return;

  function setOpen(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  }

  toggle.addEventListener("click", (ev) => {
    ev.stopPropagation();
    setOpen(!nav.classList.contains("is-open"));
  });

  document.addEventListener("click", (ev) => {
    if (!nav.classList.contains("is-open")) return;
    if (!nav.contains(ev.target) && !toggle.contains(ev.target)) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });
}

function bootstrap() {
  if (redirectLegacyShareHash()) return;
  const lang = normalizeLang(document.documentElement.lang || "pt");
  const dict = CONSENT_I18N[lang];
  const t = (key) => dict[key] || key;

  initConsentBanner(t, () => initAdSlots(document));
  initAdSlots(document);
  initLiveWidgets(document);
  initMobileNav();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
  } else {
    bootstrap();
  }
}
