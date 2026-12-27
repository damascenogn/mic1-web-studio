/**
 * Global client-side configuration for MIC-1 Web Studio.
 * Zero external dependencies; ready for static hosting (GitHub Pages / custom domain).
 */
export const APP_CONFIG = {
  version: "1.0.0",
  appName: "MIC-1 Web Studio",
  repoUrl: "https://github.com/damascenogn/mic1-web-studio",
  contactEmail: "contato@SEU-DOMINIO.com",
  ads: {
    enabled: false,
    provider: "none", // "none" | "adsense" | "ethicalads"
    requireConsent: true,
    adsenseClient: "",
    adsenseSlotMid: "",
    ethicalAdsPublisher: "",
  },
  storageKeys: {
    code: "mic1_studio_code_v1",
    lang: "mic1_studio_lang_v1",
    cacheCfg: "mic1_studio_cache_cfg_v1",
    trace: "mic1_studio_trace_v1",
    labCfg: "mic1_studio_lab_cfg_v1",
    converter: "mic1_studio_converter_v1",
    consent: "mic1_studio_consent_v1",
  },
};

function readConsent() {
  try {
    const val = localStorage.getItem(APP_CONFIG.storageKeys.consent);
    if (val === "accepted" || val === "essential") return val;
  } catch {
    // Ignore storage access errors (private browsing / restricted context).
  }
  return null;
}

function saveConsent(value) {
  try {
    localStorage.setItem(APP_CONFIG.storageKeys.consent, value);
  } catch {
    // Ignore storage access errors.
  }
}

function hideSlots(slots) {
  slots.forEach((slot) => {
    slot.hidden = true;
    slot.classList.add("ad-slot--hidden");
    slot.style.display = "none";
    slot.setAttribute("aria-hidden", "true");
  });
}

function injectExternalScript(id, attrs) {
  if (typeof document === "undefined") return;
  if (document.querySelector(`script[data-ad-script="${id}"]`)) return;
  const script = document.createElement("script");
  script.async = true;
  script.setAttribute("data-ad-script", id);
  for (const [k, v] of Object.entries(attrs)) {
    script.setAttribute(k, v);
  }
  document.head.appendChild(script);
}

/**
 * Initializes optional ad slots (zero CLS when disabled or awaiting consent).
 * Supports real Google AdSense and EthicalAds script/unit mounting.
 */
export function initAdSlots(root = document) {
  if (!root || !root.querySelectorAll) return;
  const slots = root.querySelectorAll(".ad-slot");
  if (!slots.length) return;

  const {
    enabled,
    provider,
    requireConsent,
    adsenseClient,
    adsenseSlotMid,
    ethicalAdsPublisher,
  } = APP_CONFIG.ads;

  if (!enabled || provider === "none") {
    hideSlots(slots);
    return;
  }

  if (requireConsent && readConsent() !== "accepted") {
    hideSlots(slots);
    return;
  }

  if (provider === "adsense" && adsenseClient) {
    injectExternalScript("adsense", {
      crossorigin: "anonymous",
      src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClient)}`,
    });

    slots.forEach((slot) => {
      slot.hidden = false;
      slot.classList.remove("ad-slot--hidden");
      slot.style.display = "";
      slot.setAttribute("aria-hidden", "false");

      if (slot.getAttribute("data-ad-mounted") === "1") return;

      const slotId = slot.getAttribute("data-ad-slot") || adsenseSlotMid || "";
      const ins = document.createElement("ins");
      ins.className = "adsbygoogle";
      ins.style.display = "block";
      ins.setAttribute("data-ad-client", adsenseClient);
      if (slotId) ins.setAttribute("data-ad-slot", slotId);
      ins.setAttribute("data-ad-format", "auto");
      ins.setAttribute("data-full-width-responsive", "true");
      slot.innerHTML = "";
      slot.appendChild(ins);
      slot.setAttribute("data-ad-mounted", "1");

      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // Ignore script load timing errors; ad unit initializes once library arrives.
      }
    });
    return;
  }

  if (provider === "ethicalads" && ethicalAdsPublisher) {
    injectExternalScript("ethicalads", {
      src: "https://media.ethicalads.io/media/client/ethicalads.min.js",
    });

    slots.forEach((slot) => {
      slot.hidden = false;
      slot.classList.remove("ad-slot--hidden");
      slot.style.display = "";
      slot.setAttribute("aria-hidden", "false");
      slot.setAttribute("data-ea-publisher", ethicalAdsPublisher);
      if (!slot.getAttribute("data-ea-type")) {
        slot.setAttribute("data-ea-type", "text");
      }
    });
    return;
  }

  // Fail closed when enabled without valid provider credentials.
  hideSlots(slots);
}

/**
 * Renders an accessible consent banner only when ads are enabled, consent is required,
 * and no decision has been stored yet.
 */
export function initConsentBanner(t = (k) => k, onChange = null) {
  if (typeof document === "undefined" || !document.body) return null;

  const existing = document.getElementById("consent-banner");
  const { enabled, provider, requireConsent } = APP_CONFIG.ads;
  const shouldShow = enabled && provider !== "none" && requireConsent && readConsent() === null;

  if (!shouldShow) {
    if (existing) existing.remove();
    return null;
  }

  const banner = existing || document.createElement("div");
  banner.id = "consent-banner";
  banner.className = "consent-banner";
  banner.setAttribute("role", "region");
  banner.setAttribute("aria-label", t("consent.aria"));

  const basePath = document.body?.dataset?.basePath || "./";
  const privacyHref = `${basePath}privacy.html`;

  banner.innerHTML = "";

  const textWrap = document.createElement("p");
  textWrap.className = "consent-text";
  textWrap.textContent = t("consent.text") + " ";

  const link = document.createElement("a");
  link.href = privacyHref;
  link.textContent = t("consent.privacyLink");
  textWrap.appendChild(link);

  const actions = document.createElement("div");
  actions.className = "consent-actions";

  const acceptBtn = document.createElement("button");
  acceptBtn.type = "button";
  acceptBtn.className = "btn btn-sm btn-primary";
  acceptBtn.textContent = t("consent.accept");
  acceptBtn.addEventListener("click", () => {
    saveConsent("accepted");
    banner.remove();
    onChange?.("accepted");
  });

  const essentialBtn = document.createElement("button");
  essentialBtn.type = "button";
  essentialBtn.className = "btn btn-sm btn-ghost";
  essentialBtn.textContent = t("consent.essential");
  essentialBtn.addEventListener("click", () => {
    saveConsent("essential");
    banner.remove();
    onChange?.("essential");
  });

  actions.appendChild(essentialBtn);
  actions.appendChild(acceptBtn);

  banner.appendChild(textWrap);
  banner.appendChild(actions);

  if (!existing) {
    document.body.appendChild(banner);
  }
  return banner;
}
