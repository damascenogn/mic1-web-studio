/**
 * Global client-side configuration for MIC-1 Web Studio.
 * Zero external dependencies; ready for static hosting (GitHub Pages / custom domain).
 */
export const APP_CONFIG = {
  version: "1.0.0",
  appName: "MIC-1 Web Studio",
  repoUrl: "https://github.com/damascenogn/mic1-web-studio",
  ads: {
    enabled: false,
    provider: "none", // "none" | "adsense" | "ethicalads"
    adsenseClient: "",
    adsenseSlotMid: "",
    ethicalAdsPublisher: "",
  },
  storageKeys: {
    code: "mic1_studio_code_v1",
    lang: "mic1_studio_lang_v1",
    cacheCfg: "mic1_studio_cache_cfg_v1",
  },
};

/**
 * Initializes optional ad slots gracefully.
 * When ads are disabled, every `.ad-slot` container stays hidden with zero layout shift.
 */
export function initAdSlots(root = document) {
  const slots = root.querySelectorAll(".ad-slot");
  if (!slots.length) return;

  const { enabled, provider, adsenseClient, adsenseSlotMid, ethicalAdsPublisher } = APP_CONFIG.ads;

  if (!enabled || provider === "none") {
    slots.forEach((slot) => {
      slot.hidden = true;
      slot.style.display = "none";
      slot.setAttribute("aria-hidden", "true");
    });
    return;
  }

  // Integration hook for future custom-domain monetization.
  // 1) AdSense: set provider: "adsense", adsenseClient: "ca-pub-...", adsenseSlotMid: "..."
  //    and dynamically append pagead2.googlesyndication.com/pagead/js/adsbygoogle.js.
  // 2) EthicalAds: set provider: "ethicalads", ethicalAdsPublisher: "your-id"
  //    and load media.ethicalads.io/media/client/ethicalads.min.js with data-ea-publisher.
  if (provider === "adsense" && adsenseClient && adsenseSlotMid) {
    slots.forEach((slot) => {
      slot.hidden = false;
      slot.style.display = "";
      slot.setAttribute("aria-hidden", "false");
    });
    return;
  }

  if (provider === "ethicalads" && ethicalAdsPublisher) {
    slots.forEach((slot) => {
      slot.hidden = false;
      slot.style.display = "";
      slot.setAttribute("aria-hidden", "false");
      slot.setAttribute("data-ea-publisher", ethicalAdsPublisher);
    });
    return;
  }

  // Missing provider credentials: fail closed and keep slots hidden.
  slots.forEach((slot) => {
    slot.hidden = true;
    slot.style.display = "none";
    slot.setAttribute("aria-hidden", "true");
  });
}
