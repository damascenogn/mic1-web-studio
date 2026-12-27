import { APP_CONFIG } from "../config.js";
import { runAddressTrace } from "../engine/cache.js";
import { CACHE_TRACE_PRESETS } from "../examples.js";
import { getLang } from "../i18n.js";

const TRACE_KEY = APP_CONFIG.storageKeys.trace;
const LAB_CFG_KEY = APP_CONFIG.storageKeys.labCfg;

/**
 * Escapes untrusted strings for safe HTML interpolation (XSS defense).
 */
export function escHTML(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Converts UI mapping mode selector value into { numSets, ways }.
 */
export function parseCacheMode(modeVal, setsVal) {
  const rawSets = Math.max(1, parseInt(setsVal, 10) || 4);
  switch (modeVal) {
    case "assoc2":
      return { numSets: rawSets, ways: 2 };
    case "assoc4":
      return { numSets: rawSets, ways: 4 };
    case "fa4":
      return { numSets: 1, ways: 4 };
    case "fa8":
      return { numSets: 1, ways: 8 };
    case "direto":
    default:
      return { numSets: rawSets, ways: 1 };
  }
}

export function normalizeWritePolicy(val) {
  const s = String(val || "write_through").trim().toLowerCase();
  if (s === "wb" || s === "write-back" || s === "write_back") return "write_back";
  return "write_through";
}

export function normalizeWriteAllocPolicy(val) {
  const s = String(val || "write_allocate").trim().toLowerCase();
  if (s === "nwa" || s === "no-write-allocate" || s === "no_write_allocate") {
    return "no_write_allocate";
  }
  return "write_allocate";
}

export function normalizeReplacementPolicy(val) {
  const s = String(val || "lru").trim().toLowerCase();
  if (s === "fifo" || s === "random" || s === "lru") return s;
  return "lru";
}

function fmtHex(val, digits = 3) {
  const n = Number(val ?? 0) >>> 0;
  const mask = digits >= 4 ? 0xffff : digits === 2 ? 0xff : 0xfff;
  return "0x" + (n & mask).toString(16).toUpperCase().padStart(digits, "0");
}

function normalize3c(misses3c) {
  return {
    compulsory: Number(misses3c?.compulsory ?? 0),
    capacity: Number(misses3c?.capacity ?? 0),
    conflict: Number(misses3c?.conflict ?? 0),
  };
}

function classifyMiss3c(ev, t) {
  const raw = String(ev?.missCategory || ev?.missType || ev?.cause || ev?.category || "").toLowerCase();
  if (raw.includes("comp")) return t("cache.3c.compulsory");
  if (raw.includes("cap")) return t("cache.3c.capacity");
  if (raw.includes("conf")) return t("cache.3c.conflict");
  return raw ? raw.toUpperCase() : "";
}

function isEventHit(ev) {
  if (!ev) return false;
  if (typeof ev.hit === "boolean") return ev.hit;
  return String(ev.result || ev.status || "").toUpperCase() === "HIT";
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = String(val);
}

function localizedCacheMode(cacheState, t) {
  const sets = Number(cacheState?.numSets ?? 1);
  const ways = Number(cacheState?.ways ?? 1);
  const repl = String(cacheState?.replacementPolicy || "lru").toUpperCase();
  if (sets === 1 && ways > 1) {
    return `${t("cache.mode.fa4").replace(/\s*\(\d+\)\s*$/, "")} (${ways}, ${repl})`;
  }
  if (ways === 1) return t("cache.directMapped");
  return `${ways}-Way (${repl})`;
}

/**
 * Renders top-level cache KPIs and the decoded last cache access banner.
 */
export function renderCacheSummary(state, t = (k) => k) {
  if (!state) return;

  const ic = state.iCache || {};
  const dc = state.dCache || {};

  setText("cnt-dirty", dc.dirtyLines ?? 0);

  const iAcc = Number(ic.accesses ?? 0);
  const dAcc = Number(dc.accesses ?? 0);
  const totAcc = iAcc + dAcc;
  const iAmat = Number(ic.amat ?? ic.hitTime ?? 1);
  const dAmat = Number(dc.amat ?? dc.hitTime ?? 1);
  const combinedAmat = totAcc > 0 ? (iAmat * iAcc + dAmat * dAcc) / totAcc : dAmat;

  const amatEl = document.getElementById("kpi-amat");
  if (amatEl) {
    amatEl.textContent = combinedAmat.toFixed(2);
    amatEl.title = `I-Cache: ${iAmat.toFixed(2)} | D-Cache: ${dAmat.toFixed(2)}`;
  }

  setText("kpi-stalls", state.stallCycles ?? (Number(ic.stallCycles ?? 0) + Number(dc.stallCycles ?? 0)));
  setText("kpi-ram", state.totalRamTraffic ?? (Number(ic.ramTraffic ?? 0) + Number(dc.ramTraffic ?? 0)));

  const i3c = normalize3c(ic.misses3c);
  const d3c = normalize3c(dc.misses3c);
  const cComp = i3c.compulsory + d3c.compulsory;
  const cCap = i3c.capacity + d3c.capacity;
  const cConf = i3c.conflict + d3c.conflict;
  const kpi3c = document.getElementById("kpi-3cs");
  if (kpi3c) {
    kpi3c.textContent = `${cComp}/${cCap}/${cConf}`;
    kpi3c.title = `${t("cache.3c.compulsory")}: ${cComp} • ${t("cache.3c.capacity")}: ${cCap} • ${t("cache.3c.conflict")}: ${cConf}`;
  }

  const titleEl = document.getElementById("access-title");
  const badgeEl = document.getElementById("access-badge");
  const bitsEl = document.getElementById("access-bits");
  if (!titleEl && !badgeEl && !bitsEl) return;

  const ev = state.trace?.cacheEvent || dc.lastEvent || ic.lastEvent;
  if (!ev) {
    if (titleEl) titleEl.textContent = t("cache.waitingAccess");
    if (badgeEl) {
      badgeEl.textContent = t("cache.noAccess");
      badgeEl.className = "badge badge-muted";
    }
    if (bitsEl) bitsEl.innerHTML = "";
    return;
  }

  const hit = isEventHit(ev);
  const isI = String(state.trace?.cacheUsed || "").toLowerCase() === "icache";
  const cacheName = ev.cacheName || ev.cache || (isI ? "I-Cache" : "D-Cache");
  const op = String(ev.op || ev.type || (ev.isWrite ? "WRITE" : "READ")).toUpperCase();
  const addr = ev.address ?? ev.addr ?? 0;
  const addrHex = ev.addressHex || fmtHex(addr, 3);

  if (titleEl) {
    titleEl.textContent = `${cacheName} • ${op} ${addrHex} (${addr})`;
  }
  if (badgeEl) {
    badgeEl.textContent = hit ? t("cache.hit") : t("cache.miss");
    badgeEl.className = hit ? "badge badge-hit" : "badge badge-miss";
  }

  if (bitsEl) {
    const chips = [];
    const tagBits = ev.tagBin ?? ev.tagBits ?? "";
    const idxBits = ev.indexBin ?? ev.indexBits ?? "";
    const offBits = ev.offsetBin ?? ev.offsetBits ?? "";
    const tagVal = ev.tagHex ?? (ev.tag !== undefined ? `0x${Number(ev.tag).toString(16).toUpperCase()}` : "—");
    const idxVal = ev.set ?? ev.setIndex ?? ev.index ?? 0;
    const offVal = ev.offset ?? 0;

    chips.push(
      `<span class="bit-chip chip-tag">${escHTML(t("cache.tag"))}: <strong>${escHTML(tagVal)}</strong>${tagBits ? ` (${escHTML(tagBits)})` : ""}</span>`
    );
    chips.push(
      `<span class="bit-chip chip-index">${escHTML(t("cache.index"))}: <strong>${escHTML(idxVal)}</strong>${idxBits ? ` (${escHTML(idxBits)})` : ""}</span>`
    );
    chips.push(
      `<span class="bit-chip chip-offset">${escHTML(t("cache.offset"))}: <strong>${escHTML(offVal)}</strong>${offBits ? ` (${escHTML(offBits)})` : ""}</span>`
    );

    if (!hit) {
      const m3c = classifyMiss3c(ev, t);
      if (m3c) {
        chips.push(`<span class="bit-chip chip-3c">${escHTML(m3c)}</span>`);
      }
    }

    if (ev.evicted) {
      const evLabel =
        ev.evictedBase !== null && ev.evictedBase !== undefined
          ? fmtHex(ev.evictedBase, 3)
          : ev.evictedTag ?? "";
      chips.push(
        `<span class="bit-chip chip-evict">${escHTML(t("cache.evict"))}${evLabel ? `: ${escHTML(evLabel)}` : ""}</span>`
      );
    }

    if (ev.writeBack) {
      chips.push(`<span class="bit-chip chip-wb">${escHTML(t("cache.wb"))}</span>`);
    } else if (ev.type === "WRITE" && !ev.allocated && !hit) {
      chips.push(`<span class="bit-chip chip-wt">${escHTML(t("cache.noAlloc"))}</span>`);
    }

    const stall = Number(ev.stallCycles ?? ev.stall ?? 0);
    if (stall > 0) {
      chips.push(
        `<span class="bit-chip chip-stall">${escHTML(t("cache.stall"))}: +${stall}</span>`
      );
    }

    bitsEl.innerHTML = chips.join("");
  }
}

function flattenCacheLines(cacheState) {
  if (!cacheState) return [];
  const raw = cacheState.lines ?? cacheState.sets ?? [];
  if (!Array.isArray(raw)) return [];

  const result = [];
  raw.forEach((item, outerIdx) => {
    if (Array.isArray(item)) {
      item.forEach((line, innerIdx) => {
        result.push({
          ...line,
          setIndex: line.set ?? line.setIndex ?? outerIdx,
          wayIndex: line.way ?? line.wayIndex ?? innerIdx,
        });
      });
    } else if (item && Array.isArray(item.ways)) {
      item.ways.forEach((line, innerIdx) => {
        result.push({
          ...line,
          setIndex: line.set ?? line.setIndex ?? item.index ?? outerIdx,
          wayIndex: line.way ?? line.wayIndex ?? innerIdx,
        });
      });
    } else if (item && typeof item === "object") {
      result.push({
        ...item,
        setIndex: item.set ?? item.setIndex ?? Math.floor(outerIdx / Math.max(1, cacheState.ways || 1)),
        wayIndex: item.way ?? item.wayIndex ?? (outerIdx % Math.max(1, cacheState.ways || 1)),
      });
    }
  });
  return result;
}

/**
 * Renders an I-Cache / D-Cache / Standalone Cache line table, highlighting active line and word offset.
 */
export function renderCacheTable(cacheState, tbodyId, badgeId, infoId, showDirty = false, t = (k) => k) {
  if (!cacheState) return;

  const badgeEl = badgeId ? document.getElementById(badgeId) : null;
  if (badgeEl) {
    const hr = typeof cacheState.hitRate === "number" ? cacheState.hitRate.toFixed(1) : "0.0";
    badgeEl.textContent = `${hr}% (${cacheState.hits ?? 0}H / ${cacheState.misses ?? 0}M)`;
  }

  const infoEl = infoId ? document.getElementById(infoId) : null;
  if (infoEl) {
    infoEl.textContent = t("cache.infoFmt", {
      mode: localizedCacheMode(cacheState, t),
      sets: cacheState.numSets ?? 1,
      ways: cacheState.ways ?? 1,
      block: cacheState.wordsPerBlock ?? 1,
      repl: String(cacheState.replacementPolicy || "LRU").toUpperCase(),
      t: cacheState.bitsTag ?? 0,
      i: cacheState.bitsIndex ?? 0,
      o: cacheState.bitsOffset ?? 0,
    });
  }

  const tbody = tbodyId ? document.getElementById(tbodyId) : null;
  if (!tbody) return;

  const lines = flattenCacheLines(cacheState);
  const lastEv = cacheState.lastEvent || null;
  const activeSet = lastEv ? (lastEv.set ?? lastEv.setIndex ?? lastEv.index) : null;
  const activeWay = lastEv ? lastEv.way : null;
  const activeOffset = lastEv ? (lastEv.offset ?? 0) : null;
  const activeHit = isEventHit(lastEv);

  const rowsHtml = lines.map((line) => {
    const setIdx = line.setIndex ?? 0;
    const wayIdx = line.wayIndex ?? 0;
    const isActive =
      lastEv !== null &&
      activeWay !== null &&
      activeWay !== undefined &&
      Number(setIdx) === Number(activeSet) &&
      Number(wayIdx) === Number(activeWay);

    const rowCls = isActive
      ? activeHit
        ? "cache-row-active cache-row-hit"
        : "cache-row-active cache-row-miss"
      : "";

    const valid = Boolean(line.valid);
    const dirty = Boolean(line.dirty);
    const tagStr = valid
      ? line.tagHex || (line.tag !== undefined ? `0x${Number(line.tag).toString(16).toUpperCase()}` : "0x0")
      : "—";
    const baseAddr = line.blockBase ?? line.baseAddr;
    const baseStr = valid
      ? line.baseAddrHex || (baseAddr !== undefined ? fmtHex(baseAddr, 3) : "—")
      : "—";

    const words = Array.isArray(line.data ?? line.words) ? (line.data ?? line.words) : [];
    const wordsHtml = words.length
      ? words
          .map((w, idx) => {
            const wHex = typeof w === "number" ? fmtHex(w, 4) : String(w ?? "—");
            const wCls = isActive && idx === Number(activeOffset) ? "cache-word word-active" : "cache-word";
            return `<span class="${wCls}" title="offset ${idx}">${escHTML(valid ? wHex : "----")}</span>`;
          })
          .join(" ")
      : "—";

    const metaParts = [];
    if (valid && line.lastUsed !== undefined) metaParts.push(`u:${line.lastUsed}`);
    if (valid && line.insertOrder !== undefined) metaParts.push(`f:${line.insertOrder}`);
    const metaStr = metaParts.length ? metaParts.join(" ") : "—";

    const dirtyCell = showDirty
      ? `<td class="${dirty ? "cell-dirty" : ""}">${dirty ? "1" : "0"}</td>`
      : "";

    return `<tr class="${rowCls}">
      <td class="mono">${escHTML(setIdx)}</td>
      <td class="mono">${escHTML(wayIdx)}</td>
      <td class="${valid ? "cell-valid" : "cell-invalid"}">${valid ? "1" : "0"}</td>
      ${dirtyCell}
      <td class="mono">${escHTML(tagStr)}</td>
      <td class="mono">${escHTML(baseStr)}</td>
      <td class="mono cache-words-cell">${wordsHtml}</td>
      <td class="mono muted">${escHTML(metaStr)}</td>
    </tr>`;
  });

  tbody.innerHTML = rowsHtml.join("");
}

/**
 * Renders comparison table and proportional CSS horizontal bars (no external chart library)
 * for Total Cycles and RAM Traffic.
 */
export function renderCompareResults(results, tbodyId, barsId, wrapId, t = (k) => k) {
  const wrap = wrapId ? document.getElementById(wrapId) : null;
  if (wrap) {
    wrap.classList.remove("hidden");
    wrap.hidden = false;
    wrap.style.display = "";
  }

  const list = Array.isArray(results) ? results : [];
  if (!list.length) return;

  const getLabel = (r) => r.label || r.name || r.configLabel || "—";
  const getCycles = (r) => Number(r.totalCycles ?? r.stallCycles ?? r.cycles ?? 0);
  const getRam = (r) =>
    Number(
      r.totalRamTraffic ??
        r.ramTraffic ??
        (Number(r.ramWordsRead ?? 0) + Number(r.ramWordsWritten ?? 0))
    );
  const getHitRate = (r) => {
    if (r.hitRate !== undefined) return Number(r.hitRate);
    if (r.dCacheHit !== undefined && r.iCacheHit !== undefined) {
      return (Number(r.iCacheHit) + Number(r.dCacheHit)) / 2;
    }
    return Number(r.dCacheHit ?? r.iCacheHit ?? r.combinedHitRate ?? 0);
  };
  const getMisses = (r) => {
    if (r.misses !== undefined) return Number(r.misses);
    if (r.totalMisses !== undefined) return Number(r.totalMisses);
    if (r.misses3c) {
      return (
        Number(r.misses3c.compulsory ?? 0) +
        Number(r.misses3c.capacity ?? 0) +
        Number(r.misses3c.conflict ?? 0)
      );
    }
    return 0;
  };
  const getAmat = (r) => Number(r.amat ?? r.dCacheAmat ?? r.iCacheAmat ?? 0);
  const getStalls = (r) => Number(r.stallCycles ?? 0);

  const minCycles = Math.min(...list.map(getCycles));
  const maxCycles = Math.max(1, ...list.map(getCycles));
  const minRam = Math.min(...list.map(getRam));
  const maxRam = Math.max(1, ...list.map(getRam));

  const tbody = tbodyId ? document.getElementById(tbodyId) : null;
  if (tbody) {
    tbody.innerHTML = list
      .map((r) => {
        const cycles = getCycles(r);
        const ram = getRam(r);
        const isBestCycles = cycles === minCycles;
        const isBestRam = ram === minRam;
        const bestTag = isBestCycles
          ? ` <span class="badge badge-hit">${escHTML(t("cache.cmp.best"))}</span>`
          : "";
        const hitTitle =
          r.iCacheHit !== undefined && r.dCacheHit !== undefined
            ? ` title="I-Cache: ${Number(r.iCacheHit).toFixed(1)}% | D-Cache: ${Number(r.dCacheHit).toFixed(1)}%"`
            : "";
        const amatTitle =
          r.iCacheAmat !== undefined && r.dCacheAmat !== undefined
            ? ` title="I-Cache: ${Number(r.iCacheAmat).toFixed(2)} | D-Cache: ${Number(r.dCacheAmat).toFixed(2)}"`
            : "";
        return `<tr class="${isBestCycles ? "compare-best-row" : ""}">
          <td title="${escHTML(r.description || "")}">${escHTML(getLabel(r))}${bestTag}</td>
          <td class="mono"${hitTitle}>${getHitRate(r).toFixed(1)}%</td>
          <td class="mono">${escHTML(getMisses(r))}</td>
          <td class="mono"${amatTitle}>${getAmat(r).toFixed(2)}</td>
          <td class="mono">${escHTML(getStalls(r))}</td>
          <td class="mono ${isBestCycles ? "val-best" : ""}">${escHTML(cycles)}</td>
          <td class="mono ${isBestRam ? "val-best" : ""}">${escHTML(ram)}</td>
        </tr>`;
      })
      .join("");
  }

  const barsEl = barsId ? document.getElementById(barsId) : null;
  if (barsEl) {
    const cyclesBars = list
      .map((r) => {
        const val = getCycles(r);
        const pct = Math.max(3, Math.round((val / maxCycles) * 100));
        const isBest = val === minCycles;
        return `<div class="compare-bar-row">
          <div class="compare-bar-label" title="${escHTML(getLabel(r))}">${escHTML(getLabel(r))}</div>
          <div class="compare-bar-track">
            <div class="compare-bar-fill cycles ${isBest ? "is-best" : ""}" style="width: ${pct}%"></div>
          </div>
          <div class="compare-bar-value mono">${escHTML(val)}</div>
        </div>`;
      })
      .join("");

    const ramBars = list
      .map((r) => {
        const val = getRam(r);
        const pct = val === 0 ? 2 : Math.max(3, Math.round((val / maxRam) * 100));
        const isBest = val === minRam;
        return `<div class="compare-bar-row">
          <div class="compare-bar-label" title="${escHTML(getLabel(r))}">${escHTML(getLabel(r))}</div>
          <div class="compare-bar-track">
            <div class="compare-bar-fill ram ${isBest ? "is-best" : ""}" style="width: ${pct}%"></div>
          </div>
          <div class="compare-bar-value mono">${escHTML(val)}</div>
        </div>`;
      })
      .join("");

    barsEl.innerHTML = `
      <div class="compare-bar-group">
        <h4 class="compare-bar-heading">${escHTML(t("cache.cmp.barsCycles"))}</h4>
        ${cyclesBars}
      </div>
      <div class="compare-bar-group">
        <h4 class="compare-bar-heading">${escHTML(t("cache.cmp.barsRam"))}</h4>
        ${ramBars}
      </div>
    `;
  }
}

function loadStoredLabTrace() {
  try {
    return localStorage.getItem(TRACE_KEY);
  } catch {
    return null;
  }
}

function saveStoredLabTrace(text) {
  try {
    localStorage.setItem(TRACE_KEY, String(text ?? ""));
  } catch {
    // Ignore storage errors.
  }
}

function loadStoredLabCfg() {
  try {
    const raw = localStorage.getItem(LAB_CFG_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveStoredLabCfg(cfg) {
  try {
    localStorage.setItem(LAB_CFG_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage errors.
  }
}

function setSelectSafe(el, value) {
  if (!el || value === undefined || value === null) return;
  const str = String(value);
  const hasOpt = Array.from(el.options || []).some((o) => o.value === str);
  if (hasOpt) el.value = str;
}

function getStandaloneConfig(t) {
  const modeVal = document.getElementById("lab-mode")?.value || "direto";
  const setsVal = document.getElementById("lab-sets")?.value || "4";
  const blockVal = Math.max(1, parseInt(document.getElementById("lab-block")?.value || "1", 10) || 1);
  const replVal = normalizeReplacementPolicy(document.getElementById("lab-repl")?.value || "lru");
  const writeVal = normalizeWritePolicy(document.getElementById("lab-write")?.value || "write_through");
  const allocVal = normalizeWriteAllocPolicy(document.getElementById("lab-alloc")?.value || "write_allocate");
  const rawPenalty = parseInt(document.getElementById("lab-penalty")?.value || "4", 10);
  const penaltyVal = Number.isNaN(rawPenalty) ? 4 : Math.max(0, Math.min(100, rawPenalty));

  const { numSets, ways } = parseCacheMode(modeVal, setsVal);
  return {
    name: t("cache.labTitle"),
    mode: modeVal,
    numSets,
    ways,
    wordsPerBlock: blockVal,
    replacementPolicy: replVal,
    writePolicy: writeVal,
    writeAllocPolicy: allocVal,
    hitTime: 1,
    missPenalty: penaltyVal,
  };
}

function applyStoredLabCfg(cfg) {
  if (!cfg || typeof cfg !== "object") return;
  setSelectSafe(document.getElementById("lab-mode"), cfg.mode);
  setSelectSafe(document.getElementById("lab-sets"), cfg.numSets);
  setSelectSafe(document.getElementById("lab-block"), cfg.wordsPerBlock);
  setSelectSafe(document.getElementById("lab-repl"), normalizeReplacementPolicy(cfg.replacementPolicy));
  setSelectSafe(document.getElementById("lab-write"), normalizeWritePolicy(cfg.writePolicy));
  setSelectSafe(document.getElementById("lab-alloc"), normalizeWriteAllocPolicy(cfg.writeAllocPolicy));
  if (cfg.missPenalty !== undefined) {
    setSelectSafe(document.getElementById("lab-penalty"), Math.max(0, Math.min(100, Number(cfg.missPenalty) || 0)));
  }
}

function syncLabModeSets() {
  const modeEl = document.getElementById("lab-mode");
  const setsEl = document.getElementById("lab-sets");
  if (!modeEl || !setsEl) return;
  const isFa = modeEl.value === "fa4" || modeEl.value === "fa8";
  if (isFa) {
    setsEl.value = "1";
    setsEl.disabled = true;
  } else {
    if (setsEl.disabled && setsEl.value === "1") {
      setsEl.value = "4";
    }
    setsEl.disabled = false;
  }
}

function buildStandaloneScenarios(penalty, t) {
  const safePenalty = Math.max(0, Math.min(100, Number.isInteger(penalty) ? penalty : 4));
  return [
    {
      labelKey: "cache.scenario.direct1",
      label: t("cache.scenario.direct1"),
      numSets: 4,
      ways: 1,
      wordsPerBlock: 1,
      replacementPolicy: "lru",
      writePolicy: "write_through",
      writeAllocPolicy: "write_allocate",
      hitTime: 1,
      missPenalty: safePenalty,
    },
    {
      labelKey: "cache.scenario.2way",
      label: t("cache.scenario.2way"),
      numSets: 2,
      ways: 2,
      wordsPerBlock: 1,
      replacementPolicy: "lru",
      writePolicy: "write_through",
      writeAllocPolicy: "write_allocate",
      hitTime: 1,
      missPenalty: safePenalty,
    },
    {
      labelKey: "cache.scenario.4way",
      label: t("cache.scenario.4way"),
      numSets: 2,
      ways: 4,
      wordsPerBlock: 1,
      replacementPolicy: "lru",
      writePolicy: "write_through",
      writeAllocPolicy: "write_allocate",
      hitTime: 1,
      missPenalty: safePenalty,
    },
    {
      labelKey: "cache.scenario.fa4",
      label: t("cache.scenario.fa4"),
      numSets: 1,
      ways: 4,
      wordsPerBlock: 1,
      replacementPolicy: "lru",
      writePolicy: "write_through",
      writeAllocPolicy: "write_allocate",
      hitTime: 1,
      missPenalty: safePenalty,
    },
    {
      labelKey: "cache.scenario.direct2",
      label: t("cache.scenario.direct2"),
      numSets: 4,
      ways: 1,
      wordsPerBlock: 2,
      replacementPolicy: "lru",
      writePolicy: "write_through",
      writeAllocPolicy: "write_allocate",
      hitTime: 1,
      missPenalty: safePenalty,
    },
    {
      labelKey: "cache.scenario.2wayWb",
      label: t("cache.scenario.2wayWb"),
      numSets: 4,
      ways: 2,
      wordsPerBlock: 2,
      replacementPolicy: "lru",
      writePolicy: "write_back",
      writeAllocPolicy: "write_allocate",
      hitTime: 1,
      missPenalty: safePenalty,
    },
  ];
}

function renderLabRunOutput(runResult, t) {
  const state = runResult?.state;
  const events = Array.isArray(runResult?.events) ? runResult.events : [];
  const summary = runResult?.summary || state || {};

  renderCacheTable(state, "lab-tbody-lines", "lab-badge", "lab-info", true, t);

  if (state) {
    const m3c = normalize3c(summary.misses3c || state.misses3c);
    const hr = Number(summary.hitRate ?? state.hitRate ?? 0).toFixed(1);
    const amat = Number(summary.amat ?? state.amat ?? 1).toFixed(2);
    const ram = Number(summary.ramTraffic ?? state.ramTraffic ?? 0);

    setText("lab-kpi-hit", `${hr}%`);
    setText("lab-kpi-amat", amat);
    setText("lab-kpi-3cs", `${m3c.compulsory}/${m3c.capacity}/${m3c.conflict}`);
    setText("lab-kpi-ram", ram);
  }

  const eventsTbody = document.getElementById("lab-tbody-events");
  if (eventsTbody) {
    if (!events.length) {
      eventsTbody.innerHTML = `<tr><td colspan="6" class="muted">${escHTML(t("lab.traceEmpty"))}</td></tr>`;
      return;
    }
    eventsTbody.innerHTML = events
      .map((ev, idx) => {
        const hit = isEventHit(ev);
        const op = String(ev.type || ev.op || "READ").toUpperCase();
        const addr = ev.address ?? ev.addr ?? 0;
        const addrHex = ev.addressHex || fmtHex(addr, 3);
        const m3c = hit ? "—" : classifyMiss3c(ev, t) || "—";
        const details = [];
        if (ev.tag !== undefined) details.push(`T:${ev.tagHex ?? ev.tag}`);
        if (ev.set !== undefined || ev.setIndex !== undefined) details.push(`I:${ev.set ?? ev.setIndex}`);
        if (ev.offset !== undefined) details.push(`O:${ev.offset}`);
        if (ev.evicted) details.push(t("cache.evict"));
        if (ev.writeBack) details.push("WB");
        if (ev.type === "WRITE" && !ev.allocated && !hit) details.push(t("cache.noAlloc"));
        if (Number(ev.stallCycles ?? ev.stall ?? 0) > 0) details.push(`+${ev.stallCycles ?? ev.stall}c`);

        return `<tr class="${hit ? "event-hit" : "event-miss"}">
          <td class="mono">${idx + 1}</td>
          <td class="mono">${escHTML(op)}</td>
          <td class="mono">${escHTML(addrHex)} (${escHTML(addr)})</td>
          <td><span class="badge ${hit ? "badge-hit" : "badge-miss"}">${escHTML(hit ? t("cache.hit") : t("cache.miss"))}</span></td>
          <td>${escHTML(m3c)}</td>
          <td class="mono">${escHTML(details.join(" • "))}</td>
        </tr>`;
      })
      .join("");
  }
}

/**
 * Initializes the standalone Cache Lab (#view-cache-lab) events, persistence, and preset traces.
 */
export function initStandaloneCacheLab({ t, notify }) {
  const view = document.getElementById("view-cache-lab");
  if (!view) return { refreshLanguage() {} };

  const presetSelect = document.getElementById("trace-preset");
  const traceInput = document.getElementById("trace-input");
  const modeEl = document.getElementById("lab-mode");
  const runBtn = document.getElementById("btn-run-trace");
  const flushBtn = document.getElementById("btn-flush-lab");
  const compareBtn = document.getElementById("btn-lab-compare");
  const cfgIds = ["lab-mode", "lab-sets", "lab-block", "lab-repl", "lab-write", "lab-alloc", "lab-penalty"];

  let lastRun = null;
  let lastComparison = null;
  let traceDebounce = null;

  function populatePresets() {
    if (!presetSelect) return;
    const prev = presetSelect.value;
    const lang = getLang();
    presetSelect.innerHTML = (CACHE_TRACE_PRESETS || [])
      .map((p) => {
        const title = lang === "en" ? (p.titleEn || p.titlePt) : (p.titlePt || p.titleEn);
        const desc = lang === "en" ? (p.descEn || p.descPt || "") : (p.descPt || p.descEn || "");
        return `<option value="${escHTML(p.id)}" title="${escHTML(desc)}">${escHTML(title)}</option>`;
      })
      .join("");
    if (prev && CACHE_TRACE_PRESETS.some((p) => p.id === prev)) {
      presetSelect.value = prev;
    }
  }

  populatePresets();

  const savedCfg = loadStoredLabCfg();
  if (savedCfg) {
    applyStoredLabCfg(savedCfg);
  }
  syncLabModeSets();

  const savedTrace = loadStoredLabTrace();
  if (traceInput) {
    if (savedTrace !== null && savedTrace.trim().length > 0) {
      traceInput.value = savedTrace;
    } else if (!traceInput.value.trim() && CACHE_TRACE_PRESETS.length > 0) {
      traceInput.value = CACHE_TRACE_PRESETS[0].trace;
    }
    traceInput.addEventListener("input", () => {
      if (traceDebounce) clearTimeout(traceDebounce);
      traceDebounce = setTimeout(() => saveStoredLabTrace(traceInput.value), 250);
    });
  }

  if (presetSelect) {
    presetSelect.addEventListener("change", () => {
      const preset = CACHE_TRACE_PRESETS.find((p) => p.id === presetSelect.value);
      if (preset && traceInput) {
        traceInput.value = preset.trace;
        saveStoredLabTrace(preset.trace);
      }
    });
  }

  cfgIds.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("change", () => {
      if (id === "lab-mode") syncLabModeSets();
      saveStoredLabCfg(getStandaloneConfig(t));
    });
  });

  const executeTrace = () => {
    try {
      const text = traceInput?.value || "";
      saveStoredLabTrace(text);
      const cfg = getStandaloneConfig(t);
      saveStoredLabCfg(cfg);
      const res = runAddressTrace(text, cfg, getLang());
      lastRun = res;
      if (!res || !res.events || res.events.length === 0) {
        notify?.(t("lab.traceEmpty"), "warn");
        renderLabRunOutput({ events: [], state: res?.state, summary: res?.summary }, t);
        return;
      }
      renderLabRunOutput(res, t);
      const hr = Number(res.summary?.hitRate ?? res.state?.hitRate ?? 0).toFixed(1);
      notify?.(t("lab.traceDone", { n: res.events.length, hr }), "ok");
    } catch (err) {
      notify?.(t("status.error", { msg: err?.message || String(err) }), "error");
    }
  };

  const resetLab = () => {
    try {
      lastRun = null;
      lastComparison = null;
      const cfg = getStandaloneConfig(t);
      const empty = runAddressTrace("", cfg, getLang());
      renderLabRunOutput({ events: [], state: empty?.state, summary: empty?.summary }, t);
      const wrap = document.getElementById("lab-compare-wrap");
      if (wrap) {
        wrap.classList.add("hidden");
        wrap.hidden = true;
      }
      const cmpTbody = document.getElementById("lab-compare-tbody");
      if (cmpTbody) cmpTbody.innerHTML = "";
      const bars = document.getElementById("lab-compare-bars");
      if (bars) bars.innerHTML = "";
    } catch (err) {
      notify?.(t("status.error", { msg: err?.message || String(err) }), "error");
    }
  };

  const compareLab = () => {
    try {
      const text = traceInput?.value || "";
      saveStoredLabTrace(text);
      const rawPenalty = parseInt(document.getElementById("lab-penalty")?.value || "4", 10);
      const basePenalty = Number.isNaN(rawPenalty) ? 4 : Math.max(0, Math.min(100, rawPenalty));
      const lang = getLang();
      const scenarios = buildStandaloneScenarios(basePenalty, t);
      const results = scenarios.map((sc) => {
        const res = runAddressTrace(text, sc, lang);
        const st = res?.state || {};
        const sm = res?.summary || {};
        const accesses = Number(sm.accesses ?? st.accesses ?? res?.events?.length ?? 0);
        const stalls = Number(sm.stallCycles ?? st.stallCycles ?? 0);
        return {
          labelKey: sc.labelKey,
          label: sc.label,
          hitRate: Number(sm.hitRate ?? st.hitRate ?? 0),
          misses: Number(sm.misses ?? st.misses ?? 0),
          amat: Number(sm.amat ?? st.amat ?? 0),
          stallCycles: stalls,
          totalCycles: Number(sm.totalCycles ?? (accesses + stalls)),
          ramTraffic: Number(
            sm.ramTraffic ?? st.ramTraffic ?? (Number(st.ramWordsRead ?? 0) + Number(st.ramWordsWritten ?? 0))
          ),
        };
      });
      lastComparison = results;
      renderCompareResults(
        results,
        "lab-compare-tbody",
        "lab-compare-bars",
        "lab-compare-wrap",
        t
      );
      notify?.(t("cache.cmp.done", { n: results.length }), "ok");
    } catch (err) {
      notify?.(t("status.error", { msg: err?.message || String(err) }), "error");
    }
  };

  if (runBtn) runBtn.addEventListener("click", executeTrace);
  if (flushBtn) flushBtn.addEventListener("click", resetLab);
  if (compareBtn) compareBtn.addEventListener("click", compareLab);
  if (modeEl) modeEl.addEventListener("change", syncLabModeSets);

  resetLab();

  return {
    refreshLanguage() {
      populatePresets();
      if (lastRun) {
        try {
          const text = traceInput?.value || "";
          const cfg = getStandaloneConfig(t);
          lastRun = runAddressTrace(text, cfg, getLang());
        } catch {
          // Keep existing lastRun if input became temporarily invalid.
        }
        renderLabRunOutput(lastRun, t);
      } else {
        const cfg = getStandaloneConfig(t);
        const empty = runAddressTrace("", cfg, getLang());
        renderLabRunOutput({ events: [], state: empty?.state, summary: empty?.summary }, t);
      }
      if (lastComparison) {
        lastComparison = lastComparison.map((r) => ({
          ...r,
          label: r.labelKey ? t(r.labelKey) : r.label,
        }));
        renderCompareResults(
          lastComparison,
          "lab-compare-tbody",
          "lab-compare-bars",
          "lab-compare-wrap",
          t
        );
      }
    },
  };
}
