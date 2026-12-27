/**
 * Export utilities, CSV formula-injection neutralization, UTF-8-safe URL hash sharing
 * (supporting both MAC-1 code and cache configuration), and print trigger.
 */

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;
const PLAIN_NUMBER_RE = /^-?\d+(\.\d+)?$/;

/**
 * Neutralizes CSV Formula Injection (Excel / LibreOffice / Sheets) and quotes RFC 4180 cells.
 */
export function sanitizeCsvCell(v) {
  let s = v === null || v === undefined ? "" : String(v);
  if (FORMULA_PREFIX_RE.test(s)) {
    const isSafeNegativeNumber = s.startsWith("-") && PLAIN_NUMBER_RE.test(s);
    if (!isSafeNegativeNumber) {
      s = "'" + s;
    }
  }
  if (/[",\n\r]/.test(s)) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
}

/**
 * Exports execution history as a UTF-8 BOM CSV file safe against spreadsheet formula injection.
 */
export function exportHistoryCsv(history = []) {
  const headers = ["cycle", "mpc", "pc", "ac", "text", "comment", "cache"];
  const rows = [headers.join(",")];

  for (const item of history || []) {
    rows.push(
      [
        sanitizeCsvCell(item.cycle),
        sanitizeCsvCell(item.mpc),
        sanitizeCsvCell(item.pc),
        sanitizeCsvCell(item.ac),
        sanitizeCsvCell(item.text),
        sanitizeCsvCell(item.comment),
        sanitizeCsvCell(item.cache),
      ].join(",")
    );
  }

  const csvContent = "\uFEFF" + rows.join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  triggerBlobDownload(blob, `mic1-history-${stamp}.csv`);
}

/**
 * Exports execution history as a formatted JSON file.
 */
export function exportHistoryJson(history = []) {
  const payload = {
    app: "MIC-1 Web Studio",
    exportedAt: new Date().toISOString(),
    count: Array.isArray(history) ? history.length : 0,
    history: Array.isArray(history) ? history : [],
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8;",
  });
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  triggerBlobDownload(blob, `mic1-history-${stamp}.json`);
}

function encodeUtf8Base64Url(str) {
  const bytes = new TextEncoder().encode(String(str ?? ""));
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function decodeUtf8Base64Url(b64url) {
  const padded = b64url.replaceAll("-", "+").replaceAll("_", "/");
  const rem = padded.length % 4;
  const full = rem === 0 ? padded : padded + "=".repeat(4 - rem);
  const binary = atob(full);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

/**
 * Encodes UTF-8 MAC-1 source code safely into `#code=<base64url>`.
 */
export function encodeCodeToHash(code) {
  return `#code=${encodeUtf8Base64Url(code)}`;
}

/**
 * Encodes MAC-1 source code and optional cache configuration into a compact shareable hash.
 */
export function encodeShareHash({ code = "", cacheCfg = null } = {}) {
  const parts = [`code=${encodeUtf8Base64Url(code)}`];
  if (cacheCfg && typeof cacheCfg === "object") {
    parts.push(`cfg=${encodeUtf8Base64Url(JSON.stringify(cacheCfg))}`);
  }
  return `#${parts.join("&")}`;
}

/**
 * Decodes MAC-1 source code and optional cache configuration from a URL hash fragment.
 * Always returns `{ code: string | null, cacheCfg: object | null }`.
 */
export function decodeShareHash(hash) {
  const empty = { code: null, cacheCfg: null };
  if (!hash || typeof hash !== "string") return empty;
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw) return empty;

  const params = new URLSearchParams(raw);
  let code = null;
  let cacheCfg = null;

  const codeParam = params.get("code");
  if (codeParam) {
    try {
      code = decodeUtf8Base64Url(codeParam);
    } catch {
      code = null;
    }
  }

  const cfgParam = params.get("cfg");
  if (cfgParam) {
    try {
      const parsed = JSON.parse(decodeUtf8Base64Url(cfgParam));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        cacheCfg = parsed;
      }
    } catch {
      cacheCfg = null;
    }
  }

  return { code, cacheCfg };
}

/**
 * Decodes MAC-1 source code from a URL hash fragment (retrocompatible wrapper).
 */
export function decodeCodeFromHash(hash) {
  return decodeShareHash(hash).code;
}

/**
 * Opens browser print dialog for the CSS print-ready lab report.
 */
export function triggerLabPrintReport() {
  if (typeof window !== "undefined" && typeof window.print === "function") {
    window.print();
  }
}
