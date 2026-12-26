/**
 * Export utilities, CSV formula-injection neutralization, UTF-8-safe URL hash sharing,
 * and print trigger for MIC-1 Web Studio.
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

  // Prepend UTF-8 BOM so Excel preserves accented characters.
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

function bytesToBase64Url(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function base64UrlToBytes(b64url) {
  const padded = b64url.replaceAll("-", "+").replaceAll("_", "/");
  const rem = padded.length % 4;
  const full = rem === 0 ? padded : padded + "=".repeat(4 - rem);
  const binary = atob(full);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes UTF-8 MAC-1 source code safely into a URL hash fragment (`#code=<base64url>`).
 */
export function encodeCodeToHash(code) {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(String(code ?? ""));
  return `#code=${bytesToBase64Url(bytes)}`;
}

/**
 * Decodes MAC-1 source code from a URL hash fragment.
 * Supports `#code=...` and composite hashes like `#tool=mic1&code=...`.
 * Returns null if no code parameter exists or decoding fails.
 */
export function decodeCodeFromHash(hash) {
  if (!hash || typeof hash !== "string") return null;
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw) return null;

  let b64 = null;
  if (raw.startsWith("code=")) {
    // Prefer direct split so base64 characters aren't misparsed if extra params are absent.
    const rest = raw.slice(5);
    b64 = rest.split("&")[0];
  } else {
    const params = new URLSearchParams(raw);
    if (params.has("code")) {
      b64 = params.get("code");
    }
  }

  if (!b64) return null;

  try {
    const bytes = base64UrlToBytes(b64);
    const decoder = new TextDecoder("utf-8", { fatal: true });
    return decoder.decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Opens browser print dialog for the CSS print-ready lab report.
 */
export function triggerLabPrintReport() {
  if (typeof window !== "undefined" && typeof window.print === "function") {
    window.print();
  }
}
