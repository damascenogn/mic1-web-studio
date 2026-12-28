import { APP_CONFIG, initAdSlots, initConsentBanner } from "./config.js";
import { initLang, getLang, setLang, toggleLang, t, applyI18nToDom } from "./i18n.js";
import { Mic1Simulator, compareCacheConfigs } from "./engine/processor.js";
import { MAC1_EXAMPLES, CACHE_TRACE_PRESETS } from "./examples.js";
import { renderDatapathSvg } from "./ui/svg-datapath.js";
import {
  escHTML,
  parseCacheMode,
  normalizeWritePolicy,
  normalizeWriteAllocPolicy,
  normalizeReplacementPolicy,
  renderCacheSummary,
  renderCacheTable,
  renderCompareResults,
  initStandaloneCacheLab,
} from "./ui/cache-lab.js";
import { initConverterUI } from "./ui/converter-ui.js";
import {
  exportHistoryCsv,
  exportHistoryJson,
  encodeShareHash,
  decodeShareHash,
  triggerLabPrintReport,
} from "./ui/report-export.js";

const CODE_STORAGE_KEY = APP_CONFIG.storageKeys.code;
const CACHE_STORAGE_KEY = APP_CONFIG.storageKeys.cacheCfg;

const ALU_NAMES = { 0: "+", 1: "AND", 2: "A", 3: "~A" };
const SH_NAMES = { 0: "NO", 1: "LSH", 2: "RSH" };
const COND_NAMES = { 0: "NO", 1: "N", 2: "Z", 3: "UNC" };

let sim = null;
let hasMic1 = false;
let hasCacheLab = false;
let hasConverter = false;
let isMultiView = false;

let playTimer = null;
let saveDebounceTimer = null;
let toastTimer = null;
let lastCompareResults = null;
let cacheLabHandle = null;
let converterHandle = null;
let lastAssemblerMsg = null; // { key, params, kind }

function byId(id) {
  return document.getElementById(id);
}

function setText(id, val) {
  const el = byId(id);
  if (el) el.textContent = String(val ?? "");
}

function showToast(message, kind = "info", durationMs = 3400) {
  const toast = byId("global-toast");
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast ${kind}`;
  toast.classList.remove("hidden");
  toast.setAttribute("role", kind === "error" ? "alert" : "status");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add("hidden");
  }, durationMs);
}

function setAssemblerMessage(key, params = {}, kind = "info") {
  lastAssemblerMsg = { key, params, kind };
  const el = byId("msg-assembler");
  if (!el) return;
  el.textContent = key ? t(key, params) : "";
  el.className = `msg-assembler ${kind}`;
}

function loadStoredCode() {
  try {
    return localStorage.getItem(CODE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveStoredCode(code) {
  try {
    localStorage.setItem(CODE_STORAGE_KEY, String(code ?? ""));
  } catch {
    // Ignore storage quota / privacy errors.
  }
}

function saveStoredCodeDebounced(code) {
  if (saveDebounceTimer) clearTimeout(saveDebounceTimer);
  saveDebounceTimer = setTimeout(() => saveStoredCode(code), 250);
}

function saveStoredCacheCfg(cfg) {
  try {
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage errors.
  }
}

function loadStoredCacheCfg() {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function formatAddrHex(addr, digits = 3) {
  const n = Number(addr ?? 0) >>> 0;
  const mask = digits >= 4 ? 0xffff : digits === 2 ? 0xff : 0xfff;
  return "0x" + (n & mask).toString(16).toUpperCase().padStart(digits, "0");
}

function formatGroupedBin32(bits32) {
  const clean = String(bits32 || "").replace(/[^01]/g, "").padStart(32, "0").slice(-32);
  return clean.match(/.{1,4}/g)?.join(" ") || clean;
}

function syncEditorGutter() {
  const editor = byId("editor-asm");
  const gutter = byId("editor-gutter");
  if (!editor || !gutter) return;
  const lineCount = Math.max(1, editor.value.split("\n").length);
  const lines = [];
  for (let i = 1; i <= lineCount; i++) lines.push(i);
  gutter.textContent = lines.join("\n");
  gutter.scrollTop = editor.scrollTop;
}

function populateExamples() {
  const sel = byId("select-example");
  if (!sel) return;
  const prev = sel.value;
  const lang = getLang();
  sel.innerHTML = (MAC1_EXAMPLES || [])
    .map((ex) => {
      const title = lang === "en" ? (ex.titleEn || ex.titlePt) : (ex.titlePt || ex.titleEn);
      const desc = lang === "en" ? (ex.descEn || ex.descPt || "") : (ex.descPt || ex.descEn || "");
      return `<option value="${escHTML(ex.id)}" title="${escHTML(desc)}">${escHTML(title)}</option>`;
    })
    .join("");
  if (prev && MAC1_EXAMPLES.some((ex) => ex.id === prev)) {
    sel.value = prev;
  }
}

function renderClockAndTrace(state) {
  const trace = state?.trace || {};
  const activeSub = Number(trace.subcycle ?? 0);

  document.querySelectorAll("#fases-relogio .fase-item").forEach((el) => {
    const fase = parseInt(el.getAttribute("data-fase"), 10);
    el.classList.remove("ativa", "concluida");
    if (activeSub > 0) {
      if (fase === activeSub) el.classList.add("ativa");
      else if (fase < activeSub) el.classList.add("concluida");
    }
  });

  if (Number(trace.cycle ?? 0) === 0 && activeSub === 0) {
    setText("rastro-titulo", t("rastro.initial.title"));
    setText("rastro-desc", t("rastro.initial.desc"));
  } else {
    setText("rastro-titulo", trace.microText || t("status.ready"));
    setText("rastro-desc", trace.description || "");
  }

  const listEl = byId("lista-subciclos");
  if (listEl) {
    const items = Array.isArray(trace.subcycles) ? trace.subcycles : [];
    listEl.innerHTML = items
      .map((line, idx) => {
        const isCurrent = idx === items.length - 1 && activeSub > 0;
        return `<li class="${isCurrent ? "active" : ""}">${escHTML(line)}</li>`;
      })
      .join("");
  }
}

function renderMirFields(state) {
  const mir = state?.mir;
  if (!mir) return;

  setText("mir-hex", mir.hex32 || "0x00000000");
  setText("mir-bin", formatGroupedBin32(mir.bits32));

  const container = byId("mir-fields");
  if (!container) return;

  const fields = [
    ["AMUX", mir.amux, mir.amux ? "MBR" : "A", Boolean(mir.amux)],
    ["COND", mir.cond, COND_NAMES[mir.cond] ?? String(mir.cond), Boolean(mir.cond)],
    ["ALU", mir.alu, ALU_NAMES[mir.alu] ?? String(mir.alu), mir.alu !== 2],
    ["SH", mir.sh, SH_NAMES[mir.sh] ?? String(mir.sh), Boolean(mir.sh)],
    ["MBR", mir.mbr, mir.mbr ? "LD" : "—", Boolean(mir.mbr)],
    ["MAR", mir.mar, mir.mar ? "LD" : "—", Boolean(mir.mar)],
    ["RD", mir.rd, mir.rd ? "1" : "0", Boolean(mir.rd)],
    ["WR", mir.wr, mir.wr ? "1" : "0", Boolean(mir.wr)],
    ["ENC", mir.enc, mir.enc ? "1" : "0", Boolean(mir.enc)],
    ["C", mir.c, mir.cName || "—", Boolean(mir.enc)],
    ["B", mir.b, mir.bName || "—", true],
    ["A", mir.a, mir.aName || "—", !mir.amux],
    ["ADDR", mir.addr, formatAddrHex(mir.addr ?? 0, 2), Boolean(mir.cond)],
  ];

  container.innerHTML = fields
    .map(
      ([name, raw, desc, active]) =>
        `<div class="mir-field ${active ? "mir-field-active" : ""}">
          <span class="mir-field-name">${escHTML(name)}</span>
          <strong class="mono">${escHTML(raw ?? 0)}</strong>
          <span class="mir-field-desc">${escHTML(desc)}</span>
        </div>`
    )
    .join("");
}

function renderRegisters(state) {
  const tbody = byId("tbody-regs");
  if (!tbody || !state?.registers) return;
  tbody.innerHTML = state.registers
    .map((r) => {
      const hex = r.hex || formatAddrHex(r.u16, 4);
      const bin = r.bin || (Number(r.u16 ?? 0) & 0xffff).toString(2).padStart(16, "0");
      return `<tr class="${r.readonly ? "reg-readonly" : ""}">
        <td class="mono reg-name">${escHTML(r.name)}</td>
        <td class="mono">${escHTML(r.s16 ?? 0)}</td>
        <td class="mono">${escHTML(r.u16 ?? 0)}</td>
        <td class="mono">${escHTML(hex)}</td>
        <td class="mono reg-bin">${escHTML(bin)}</td>
      </tr>`;
    })
    .join("");
}

function getPcFromState(state) {
  const pcReg = state?.registers?.find((r) => r.name?.toUpperCase() === "PC");
  return pcReg ? Number(pcReg.u16 ?? 0) : 0;
}

function getBpSet(list) {
  if (!list) return new Set();
  if (list instanceof Set) return list;
  if (Array.isArray(list)) return new Set(list.map(Number));
  return new Set();
}

function renderListing(state) {
  const tbody = byId("tbody-listing");
  const bpSet = getBpSet(state?.breakpointsPc);
  setText("bp-count-asm", t("editor.bpsCount", { count: bpSet.size }));
  if (!tbody) return;

  const pc = getPcFromState(state);
  const listing = state?.listing || [];
  tbody.innerHTML = listing
    .map((item) => {
      const addr = Number(item.address ?? 0);
      const addrHex = item.addressHex || formatAddrHex(addr, 3);
      const hasBp = bpSet.has(addr);
      const isCurrent = addr === pc;
      const cls = [isCurrent ? "ativa" : "", hasBp ? "row-bp" : "", item.isData ? "row-data" : ""]
        .filter(Boolean)
        .join(" ");

      return `<tr class="${cls}">
        <td class="mono bp-cell">
          <button type="button" class="bp-btn ${hasBp ? "active bp-active" : ""}" data-bp-pc="${addr}" aria-pressed="${hasBp}" aria-label="${escHTML(t("bp.togglePc", { addr: addrHex }))}" title="${escHTML(t("bp.togglePc", { addr: addrHex }))}">●</button>
          <span>${escHTML(addrHex)}</span>
        </td>
        <td class="mono">${escHTML(item.hex || formatAddrHex(item.word ?? 0, 4))}</td>
        <td class="mono">${escHTML(item.bin || "")}</td>
        <td class="mono">${escHTML(item.label ? `${item.label}: ` : "")}${escHTML(item.source || "")}</td>
      </tr>`;
    })
    .join("");

  tbody.querySelectorAll("button[data-bp-pc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      try {
        const addr = parseInt(btn.getAttribute("data-bp-pc"), 10);
        if (!Number.isNaN(addr)) {
          sim.toggleBreakpointPc(addr);
          renderAll();
        }
      } catch (err) {
        handleActionError(err);
      }
    });
  });
}

function renderMemory(state) {
  const tbody = byId("tbody-mem");
  if (!tbody || !state?.memory) return;
  const filter = (byId("mem-filter")?.value || "").trim().toLowerCase();
  const pc = getPcFromState(state);

  const filtered = filter
    ? state.memory.filter((m) => {
        const hay = `${m.address} ${m.addressHex} ${m.label || ""} ${m.hex || ""} ${m.s16} ${m.u16} ${m.disassembled || ""}`.toLowerCase();
        return hay.includes(filter);
      })
    : state.memory;

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="muted">${escHTML(t("mem.empty"))}</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map((m) => {
      const addr = Number(m.address ?? 0);
      const isPc = addr === pc;
      const isMar = addr === Number(state.mar ?? -1);
      const cls = isPc ? "ativa" : isMar ? "row-mar" : "";
      return `<tr class="${cls}">
        <td class="mono">${escHTML(m.addressHex || formatAddrHex(addr, 3))}</td>
        <td class="mono">${escHTML(m.label || "")}</td>
        <td class="mono">${escHTML(m.hex || formatAddrHex(m.u16, 4))}</td>
        <td class="mono">${escHTML(m.s16 ?? 0)}</td>
        <td class="mono">${escHTML(m.u16 ?? 0)}</td>
        <td class="mono">${escHTML(m.disassembled || "")}</td>
      </tr>`;
    })
    .join("");
}

function renderRom(state) {
  const tbody = byId("tbody-rom");
  const bpSet = getBpSet(state?.breakpointsMpc);
  setText("bp-count-rom", t("editor.bpsCount", { count: bpSet.size }));
  if (!tbody) return;

  const rom = sim.getControlStore() || [];
  const currentMpc = Number(state?.mpc ?? -1);

  tbody.innerHTML = rom
    .map((entry, idx) => {
      const mpc = Number(entry.address ?? idx);
      const mpcHex = formatAddrHex(mpc, 2);
      const hasBp = bpSet.has(mpc);
      const isCurrent = mpc === currentMpc;
      const cls = [isCurrent ? "ativa" : "", hasBp ? "row-bp" : ""].filter(Boolean).join(" ");
      return `<tr class="${cls}">
        <td class="bp-cell">
          <button type="button" class="bp-btn ${hasBp ? "active bp-active" : ""}" data-bp-mpc="${mpc}" aria-pressed="${hasBp}" aria-label="${escHTML(t("bp.toggleMpc", { addr: mpcHex }))}" title="${escHTML(t("bp.toggleMpc", { addr: mpcHex }))}">●</button>
        </td>
        <td class="mono">${escHTML(mpc)} <span class="muted">(${escHTML(mpcHex)})</span></td>
        <td class="mono">${escHTML(entry.hex32 || "—")}</td>
        <td class="mono">${escHTML(entry.text || "—")}</td>
        <td class="muted">${escHTML(entry.comment || "")}</td>
      </tr>`;
    })
    .join("");

  tbody.querySelectorAll("button[data-bp-mpc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      try {
        const mpc = parseInt(btn.getAttribute("data-bp-mpc"), 10);
        if (!Number.isNaN(mpc)) {
          sim.toggleBreakpointMpc(mpc);
          renderAll();
        }
      } catch (err) {
        handleActionError(err);
      }
    });
  });
}

function renderHistory(state) {
  const tbody = byId("tbody-hist");
  const history = Array.isArray(state?.history) ? state.history : [];
  setText("hist-count", history.length);
  if (!tbody) return;

  const filter = (byId("filter-hist")?.value || "").trim().toLowerCase();
  const filtered = filter
    ? history.filter((h) => {
        const hay = `${h.cycle} ${h.mpc} ${h.pc} ${h.ac} ${h.text || ""} ${h.comment || ""} ${h.cache || ""}`.toLowerCase();
        return hay.includes(filter);
      })
    : history;

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="muted">${escHTML(t("hist.empty"))}</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (h) => `<tr>
        <td class="mono">${escHTML(h.cycle)}</td>
        <td class="mono">${escHTML(h.mpc)}</td>
        <td class="mono">${escHTML(h.pc)}</td>
        <td class="mono">${escHTML(h.ac)}</td>
        <td class="mono">${escHTML(h.text || "")}</td>
        <td class="mono">${escHTML(h.cache || "—")}</td>
      </tr>`
    )
    .join("");
}

function formatStopReason(state) {
  if (!state) return { text: t("status.ready"), cls: "badge badge-info" };
  const reason = state.stopReason;
  if (state.halted || reason === "halt") {
    return { text: t("status.halted"), cls: "badge badge-hit" };
  }
  if (reason === "breakpoint_pc") {
    return {
      text: t("status.bpPc", { addr: formatAddrHex(getPcFromState(state), 3) }),
      cls: "badge badge-warn",
    };
  }
  if (reason === "breakpoint_mpc") {
    return {
      text: t("status.bpMpc", { addr: formatAddrHex(state.mpc ?? 0, 2) }),
      cls: "badge badge-warn",
    };
  }
  if (reason === "limit") {
    return { text: t("status.maxMacros", { max: 5000 }), cls: "badge badge-warn" };
  }
  if (state.inSubcycle) {
    return {
      text: t("status.subcycle", { n: state.nextSubcycle ?? 1 }),
      cls: "badge badge-info",
    };
  }
  return { text: t("status.ready"), cls: "badge badge-info" };
}

function renderStatusAndKpis(state) {
  setText("cnt-micro", state.microCycles ?? 0);
  setText("cnt-stall", state.stallCycles ?? 0);
  setText("cnt-macro", state.macroCount ?? 0);
  const cpiEl = byId("cnt-cpi");
  if (cpiEl) {
    const eff = Number(state.cpiEffective ?? 0).toFixed(2);
    const base = Number(state.cpiBase ?? 0).toFixed(2);
    cpiEl.textContent = eff;
    cpiEl.title = `${t("kpi.cpiBase")}: ${base} | ${t("kpi.cpiEff")}: ${eff} | ${t("kpi.totalCycles")}: ${state.totalCycles ?? 0}`;
  }

  const badge = byId("badge-status");
  if (badge) {
    const { text, cls } = formatStopReason(state);
    badge.textContent = text;
    badge.className = cls;
  }

  const undoBtn = byId("btn-undo");
  if (undoBtn) undoBtn.disabled = !state.canUndo;

  const isDone = Boolean(state.halted);
  ["btn-subcycle", "btn-micro", "btn-macro", "btn-run", "btn-play"].forEach((id) => {
    const btn = byId(id);
    if (!btn) return;
    if (id === "btn-play" && playTimer !== null) return;
    btn.disabled = isDone;
  });
}

function renderAll() {
  if (!sim || !hasMic1) return;
  const state = sim.exportState();
  renderStatusAndKpis(state);
  renderDatapathSvg(state, t);
  renderClockAndTrace(state);
  renderMirFields(state);
  renderRegisters(state);
  renderListing(state);
  renderMemory(state);
  renderRom(state);
  renderHistory(state);
  renderCacheSummary(state, t);
  renderCacheTable(state.iCache, "tbody-icache", "icache-badge", "icache-info", false, t);
  renderCacheTable(state.dCache, "tbody-dcache", "dcache-badge", "dcache-info", true, t);
  if (lastCompareResults) {
    renderCompareResults(lastCompareResults, "tbody-compare", "compare-bars", "wrap-compare", t);
  }
}

function handleActionError(err) {
  stopPlay();
  const msg = err?.message || String(err);
  showToast(t("status.error", { msg }), "error", 5000);
  if (hasMic1) setAssemblerMessage("status.error", { msg }, "error");
}

function stopPlay() {
  if (playTimer !== null) {
    clearTimeout(playTimer);
    playTimer = null;
  }
  const btn = byId("btn-play");
  if (btn) {
    btn.classList.remove("is-playing");
    btn.textContent = t("ctrl.play");
    btn.setAttribute("aria-pressed", "false");
  }
}

function notifyIfStopped(state) {
  if (!state) return false;
  if (state.halted || state.stopReason === "halt") {
    showToast(t("status.halted"), "ok");
    return true;
  }
  if (
    state.stopReason === "breakpoint_pc" ||
    state.stopReason === "breakpoint_mpc" ||
    state.stopReason === "limit"
  ) {
    showToast(formatStopReason(state).text, "warn");
    return true;
  }
  return false;
}

function startPlay() {
  if (!sim || !hasMic1) return;
  if (playTimer !== null) {
    stopPlay();
    return;
  }
  const btn = byId("btn-play");
  if (btn) {
    btn.classList.add("is-playing");
    btn.textContent = t("ctrl.pause");
    btn.setAttribute("aria-pressed", "true");
  }

  const tick = () => {
    try {
      const mode = byId("cfg-play-mode")?.value || "micro";
      const speedVal = Math.max(40, parseInt(byId("cfg-play-speed")?.value || "450", 10) || 450);

      if (mode === "subcycle") sim.stepSubcycle();
      else if (mode === "macro") sim.stepMacro();
      else sim.stepMicro();

      const st = sim.exportState();
      renderAll();

      if (
        st.halted ||
        st.stopReason === "halt" ||
        st.stopReason === "breakpoint_pc" ||
        st.stopReason === "breakpoint_mpc" ||
        st.stopReason === "limit"
      ) {
        notifyIfStopped(st);
        stopPlay();
        return;
      }

      if (st.nextSubcycle === 1) {
        const pcNow = getPcFromState(st);
        const bpPc = getBpSet(st.breakpointsPc);
        const bpMpc = getBpSet(st.breakpointsMpc);
        if (bpPc.has(pcNow) && st.trace?.macroDone) {
          showToast(t("status.bpPc", { addr: formatAddrHex(pcNow, 3) }), "warn");
          stopPlay();
          return;
        }
        if (bpMpc.has(Number(st.mpc ?? -1))) {
          showToast(t("status.bpMpc", { addr: formatAddrHex(st.mpc ?? 0, 2) }), "warn");
          stopPlay();
          return;
        }
      }

      playTimer = setTimeout(tick, speedVal);
    } catch (err) {
      handleActionError(err);
    }
  };

  playTimer = setTimeout(tick, 40);
}

function assembleFromEditor({ silentOk = false } = {}) {
  if (!sim || !hasMic1) return false;
  stopPlay();
  const editor = byId("editor-asm");
  const source = editor?.value ?? "";
  try {
    saveStoredCode(source);
    sim.setLanguage?.(getLang());
    const res = sim.loadAssembly(source);
    const wordsCount =
      res?.count ?? res?.wordCount ?? res?.listing?.length ?? sim.exportState().listing?.length ?? 0;
    setAssemblerMessage("editor.assembledOk", { words: wordsCount }, "ok");
    if (!silentOk) showToast(t("editor.assembledOk", { words: wordsCount }), "ok");
    renderAll();
    return true;
  } catch (err) {
    const rawMsg = err?.message || String(err);
    setAssemblerMessage("editor.assembleErr", { msg: rawMsg }, "error");
    showToast(t("editor.assembleErr", { msg: rawMsg }), "error", 5000);
    return false;
  }
}

function syncCacheModeSets() {
  const modeEl = byId("cfg-mode");
  const setsEl = byId("cfg-sets");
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

function setSelectValueSafe(el, candidates) {
  if (!el) return;
  const opts = Array.from(el.options || []).map((o) => o.value);
  for (const val of candidates) {
    if (val !== undefined && val !== null && opts.includes(String(val))) {
      el.value = String(val);
      return;
    }
  }
}

function readCacheConfigFromDom() {
  const modeVal = byId("cfg-mode")?.value || "direto";
  const setsVal = byId("cfg-sets")?.value || "4";
  const blockVal = Math.max(1, parseInt(byId("cfg-block")?.value || "1", 10) || 1);
  const replVal = normalizeReplacementPolicy(byId("cfg-repl")?.value || "lru");
  const writeVal = normalizeWritePolicy(byId("cfg-write")?.value || "write_through");
  const allocVal = normalizeWriteAllocPolicy(byId("cfg-alloc")?.value || "write_allocate");
  const rawPenalty = parseInt(byId("cfg-penalty")?.value || "4", 10);
  const penaltyVal = Number.isNaN(rawPenalty) ? 4 : Math.max(0, Math.min(100, rawPenalty));
  const { numSets, ways } = parseCacheMode(modeVal, setsVal);
  return {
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

function applyCacheConfigToDom(cfg) {
  if (!cfg || typeof cfg !== "object") return;
  setSelectValueSafe(byId("cfg-mode"), [cfg.mode]);
  setSelectValueSafe(byId("cfg-sets"), [cfg.numSets]);
  setSelectValueSafe(byId("cfg-block"), [cfg.wordsPerBlock]);
  setSelectValueSafe(byId("cfg-repl"), [normalizeReplacementPolicy(cfg.replacementPolicy)]);
  const wp = normalizeWritePolicy(cfg.writePolicy);
  setSelectValueSafe(byId("cfg-write"), [wp, wp === "write_back" ? "wb" : "wt"]);
  const wa = normalizeWriteAllocPolicy(cfg.writeAllocPolicy);
  setSelectValueSafe(byId("cfg-alloc"), [wa, wa === "no_write_allocate" ? "nwa" : "wa"]);
  if (byId("cfg-penalty") && cfg.missPenalty !== undefined) {
    setSelectValueSafe(byId("cfg-penalty"), [Math.max(0, Math.min(100, Number(cfg.missPenalty) || 0))]);
  }
  syncCacheModeSets();
}

function switchTool(toolName, { updateHash = true } = {}) {
  const valid = ["mic1", "cache-lab", "converter"];
  const target = valid.includes(toolName) ? toolName : "mic1";

  document.querySelectorAll("#nav-tools .tool-tab[data-tool]").forEach((btn) => {
    const active = btn.getAttribute("data-tool") === target;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
    if (btn.getAttribute("role") === "tab") {
      btn.setAttribute("aria-selected", String(active));
    }
  });

  if (isMultiView) {
    valid.forEach((name) => {
      const view = byId(`view-${name}`);
      if (view) {
        view.classList.toggle("active", name === target);
      }
    });
  } else {
    valid.forEach((name) => {
      const view = byId(`view-${name}`);
      if (view) view.classList.add("active");
    });
  }

  if (updateHash && isMultiView && !window.location.hash.includes("code=")) {
    const defaultTool = document.body?.dataset?.defaultTool || "mic1";
    const desired = target === defaultTool ? "" : `#${target}`;
    if (window.location.hash !== desired) {
      history.replaceState(null, "", desired || window.location.pathname + window.location.search);
    }
  }
}

function detectInitialTool(hash) {
  const raw = String(hash || "").toLowerCase();
  if (isMultiView) {
    if (raw.includes("code=")) return "mic1";
    if (raw.includes("cache-lab")) return "cache-lab";
    if (raw.includes("converter")) return "converter";
  }
  const bodyDefault = document.body?.dataset?.defaultTool;
  if (bodyDefault === "cache-lab" || bodyDefault === "converter" || bodyDefault === "mic1") {
    return bodyDefault;
  }
  if (hasMic1) return "mic1";
  if (hasCacheLab) return "cache-lab";
  if (hasConverter) return "converter";
  return "mic1";
}

function enableTablistArrowNav(containerSelector, itemSelector) {
  document.querySelectorAll(containerSelector).forEach((container) => {
    container.addEventListener("keydown", (e) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      const items = Array.from(container.querySelectorAll(itemSelector));
      if (!items.length) return;
      const idx = items.indexOf(document.activeElement);
      if (idx === -1) return;

      e.preventDefault();
      let nextIdx = idx;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % items.length;
      else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + items.length) % items.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = items.length - 1;

      items[nextIdx].focus();
      items[nextIdx].click();
    });
  });
}

function bindMobileNavToggle() {
  const toggles = document.querySelectorAll(".nav-toggle");
  const nav = document.querySelector(".portal-nav");
  if (!toggles.length || !nav) return;

  toggles.forEach((btn) => {
    btn.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggles.forEach((b) => b.setAttribute("aria-expanded", String(open)));
    });
  });
}

function bindInspectorTabs() {
  const tabs = document.querySelectorAll(".abas .aba[data-aba]");
  const panels = document.querySelectorAll(".aba-painel");
  if (!tabs.length) return;
  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-aba");
      tabs.forEach((tBtn) => {
        const active = tBtn === btn;
        tBtn.classList.toggle("ativa", active);
        tBtn.setAttribute("aria-selected", String(active));
      });
      panels.forEach((panel) => {
        panel.classList.toggle("ativa", panel.id === targetId);
      });
    });
  });
  enableTablistArrowNav(".abas", ".aba[data-aba]");
}

function applySharedHash(hash) {
  if (!hasMic1 || !sim) return false;
  const { code, cacheCfg } = decodeShareHash(hash);
  if (cacheCfg) {
    applyCacheConfigToDom(cacheCfg);
    const normalized = readCacheConfigFromDom();
    saveStoredCacheCfg(normalized);
    try {
      sim.configureCaches(normalized);
    } catch {
      // Ignore invalid shared cache settings.
    }
  }
  if (code !== null) {
    const editor = byId("editor-asm");
    if (editor) {
      editor.value = code;
      syncEditorGutter();
      assembleFromEditor({ silentOk: true });
    }
    return true;
  }
  return Boolean(cacheCfg);
}

function readPresetParam() {
  try {
    const params = new URLSearchParams(window.location.search);
    const p = params.get("preset");
    return p ? p.trim() : null;
  } catch {
    return null;
  }
}

function bindGlobalEvents() {
  bindMobileNavToggle();

  if (isMultiView) {
    document.querySelectorAll("#nav-tools .tool-tab[data-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTool(btn.getAttribute("data-tool"));
      });
    });
    enableTablistArrowNav("#nav-tools", ".tool-tab[data-tool]");
  }

  window.addEventListener("hashchange", () => {
    if (hasMic1 && (window.location.hash.includes("code=") || window.location.hash.includes("cfg="))) {
      if (applySharedHash(window.location.hash)) {
        showToast(t("share.restored"), "ok");
      }
      if (isMultiView) switchTool("mic1", { updateHash: false });
      return;
    }
    if (isMultiView) {
      switchTool(detectInitialTool(window.location.hash), { updateHash: false });
    }
  });

  // Language toggle: supports static multi-URL pages via data-alt-url while keeping in-place fallback
  byId("btn-lang")?.addEventListener("click", (e) => {
    const btn = e.currentTarget;
    const altUrl = btn?.getAttribute?.("data-alt-url");
    if (altUrl) {
      const nextLang = getLang() === "pt" ? "en" : "pt";
      setLang(nextLang);
      const hash = window.location.hash || "";
      window.location.href = `${altUrl}${hash}`;
      return;
    }

    const lang = toggleLang();
    sim?.setLanguage?.(lang);
    applyI18nToDom(document);
    if (hasMic1) {
      populateExamples();
      if (playTimer) {
        const pb = byId("btn-play");
        if (pb) pb.textContent = t("ctrl.pause");
      }
      if (lastCompareResults) {
        try {
          const source = byId("editor-asm")?.value ?? "";
          const baseCfg = readCacheConfigFromDom();
          lastCompareResults = compareCacheConfigs(source, baseCfg.missPenalty, 500, lang);
        } catch {
          // Keep previous comparison snapshot on transient editor syntax errors.
        }
      }
      renderAll();
      if (lastAssemblerMsg?.key) {
        setAssemblerMessage(lastAssemblerMsg.key, lastAssemblerMsg.params, lastAssemblerMsg.kind);
      }
    }
    cacheLabHandle?.refreshLanguage?.();
    converterHandle?.refreshLanguage?.();
    initConsentBanner(t, () => initAdSlots(document));
  });

  byId("btn-print-report")?.addEventListener("click", () => {
    triggerLabPrintReport();
  });

  byId("btn-share")?.addEventListener("click", async () => {
    try {
      let shareUrl = window.location.href;
      if (hasMic1) {
        const code = byId("editor-asm")?.value ?? "";
        const cacheCfg = readCacheConfigFromDom();
        const hash = encodeShareHash({ code, cacheCfg });
        shareUrl = `${window.location.origin}${window.location.pathname}${window.location.search}${hash}`;
        history.replaceState(null, "", hash);
      }

      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(shareUrl);
        showToast(t("share.copied"), "ok");
      } else {
        showToast(t("share.fallback"), "info", 4500);
      }
    } catch {
      showToast(t("share.fallback"), "info", 4500);
    }
  });
}

function bindMic1Events() {
  bindInspectorTabs();

  const editor = byId("editor-asm");
  if (editor) {
    editor.addEventListener("input", () => {
      syncEditorGutter();
      saveStoredCodeDebounced(editor.value);
    });
    editor.addEventListener("scroll", () => {
      const gutter = byId("editor-gutter");
      if (gutter) gutter.scrollTop = editor.scrollTop;
    });
  }

  byId("select-example")?.addEventListener("change", (e) => {
    const id = e.target.value;
    const ex = MAC1_EXAMPLES.find((item) => item.id === id);
    if (ex && editor) {
      editor.value = ex.code;
      syncEditorGutter();
      const title = getLang() === "en" ? (ex.titleEn || ex.titlePt) : (ex.titlePt || ex.titleEn);
      if (assembleFromEditor({ silentOk: true })) {
        showToast(t("editor.loadedExample", { title }), "info");
      }
    }
  });

  byId("btn-assemble")?.addEventListener("click", () => assembleFromEditor());

  byId("btn-subcycle")?.addEventListener("click", () => {
    try {
      stopPlay();
      sim.stepSubcycle();
      const st = sim.exportState();
      renderAll();
      notifyIfStopped(st);
    } catch (err) {
      handleActionError(err);
    }
  });

  byId("btn-micro")?.addEventListener("click", () => {
    try {
      stopPlay();
      sim.stepMicro();
      const st = sim.exportState();
      renderAll();
      notifyIfStopped(st);
    } catch (err) {
      handleActionError(err);
    }
  });

  byId("btn-macro")?.addEventListener("click", () => {
    try {
      stopPlay();
      sim.stepMacro();
      const st = sim.exportState();
      renderAll();
      notifyIfStopped(st);
    } catch (err) {
      handleActionError(err);
    }
  });

  byId("btn-run")?.addEventListener("click", () => {
    try {
      stopPlay();
      sim.runAll(5000, true);
      const st = sim.exportState();
      renderAll();
      notifyIfStopped(st);
    } catch (err) {
      handleActionError(err);
    }
  });

  byId("btn-undo")?.addEventListener("click", () => {
    try {
      stopPlay();
      if (sim.undo()) {
        renderAll();
        showToast(t("status.undone"), "info");
      } else {
        showToast(t("status.noUndo"), "warn");
      }
    } catch (err) {
      handleActionError(err);
    }
  });

  byId("btn-reset")?.addEventListener("click", () => {
    try {
      stopPlay();
      sim.resetCpu();
      renderAll();
      showToast(t("status.reset"), "info");
    } catch (err) {
      handleActionError(err);
    }
  });

  byId("btn-play")?.addEventListener("click", startPlay);

  byId("btn-clear-bps-asm")?.addEventListener("click", () => {
    try {
      const bps = getBpSet(sim.exportState().breakpointsPc);
      bps.forEach((addr) => sim.toggleBreakpointPc(addr));
      renderAll();
      showToast(t("bp.clearedAsm"), "info");
    } catch (err) {
      handleActionError(err);
    }
  });

  byId("btn-clear-bps-rom")?.addEventListener("click", () => {
    try {
      const bps = getBpSet(sim.exportState().breakpointsMpc);
      bps.forEach((mpc) => sim.toggleBreakpointMpc(mpc));
      renderAll();
      showToast(t("bp.clearedRom"), "info");
    } catch (err) {
      handleActionError(err);
    }
  });

  byId("mem-filter")?.addEventListener("input", () => renderMemory(sim.exportState()));
  byId("filter-hist")?.addEventListener("input", () => renderHistory(sim.exportState()));

  byId("btn-export-csv")?.addEventListener("click", () => {
    try {
      const chronological = [...(sim.exportState().history || [])].reverse();
      exportHistoryCsv(chronological);
      showToast(t("hist.exportedCsv"), "ok");
    } catch (err) {
      handleActionError(err);
    }
  });

  byId("btn-export-json")?.addEventListener("click", () => {
    try {
      const chronological = [...(sim.exportState().history || [])].reverse();
      exportHistoryJson(chronological);
      showToast(t("hist.exportedJson"), "ok");
    } catch (err) {
      handleActionError(err);
    }
  });

  byId("cfg-mode")?.addEventListener("change", syncCacheModeSets);

  byId("btn-apply-cache")?.addEventListener("click", () => {
    try {
      stopPlay();
      const cfg = readCacheConfigFromDom();
      saveStoredCacheCfg(cfg);
      sim.configureCaches(cfg);
      sim.resetCpu();
      renderAll();
      showToast(t("cache.applied"), "ok");
    } catch (err) {
      handleActionError(err);
    }
  });

  byId("btn-flush-cache")?.addEventListener("click", () => {
    try {
      const res = sim.flushDataCache();
      const wb = typeof res === "number" ? res : (res?.writeBacks ?? res?.flushed ?? 0);
      renderAll();
      showToast(t("cache.flushed", { wb }), "info");
    } catch (err) {
      handleActionError(err);
    }
  });

  byId("btn-compare")?.addEventListener("click", () => {
    try {
      const source = byId("editor-asm")?.value ?? "";
      const baseCfg = readCacheConfigFromDom();
      const results = compareCacheConfigs(source, baseCfg.missPenalty, 500, getLang());
      lastCompareResults = results;
      renderCompareResults(results, "tbody-compare", "compare-bars", "wrap-compare", t);
      showToast(t("cache.cmp.done", { n: results?.length ?? 0 }), "ok");
    } catch (err) {
      handleActionError(err);
    }
  });

  // Register MIC-1 keyboard shortcuts strictly when #view-mic1 is present
  document.addEventListener("keydown", (e) => {
    const tag = (document.activeElement?.tagName || "").toUpperCase();
    const isEditable =
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      document.activeElement?.isContentEditable;

    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      assembleFromEditor();
      return;
    }

    if (e.key === "F7") {
      e.preventDefault();
      byId("btn-subcycle")?.click();
      return;
    }

    if (e.key === "F8") {
      e.preventDefault();
      byId("btn-micro")?.click();
      return;
    }

    if (e.key === "F9") {
      e.preventDefault();
      byId("btn-run")?.click();
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey && !isEditable) {
      e.preventDefault();
      byId("btn-undo")?.click();
    }
  });
}

function bootstrap() {
  const initialLang = initLang();
  hasMic1 = Boolean(byId("view-mic1"));
  hasCacheLab = Boolean(byId("view-cache-lab"));
  hasConverter = Boolean(byId("view-converter"));
  const viewCount = Number(hasMic1) + Number(hasCacheLab) + Number(hasConverter);
  isMultiView = viewCount > 1;

  applyI18nToDom(document);
  initAdSlots(document);
  initConsentBanner(t, () => initAdSlots(document));

  const presetParam = readPresetParam();

  if (hasCacheLab) {
    cacheLabHandle = initStandaloneCacheLab({ t, notify: showToast });
    if (presetParam && CACHE_TRACE_PRESETS.some((p) => p.id === presetParam)) {
      const presetSel = byId("trace-preset");
      if (presetSel) {
        presetSel.value = presetParam;
        presetSel.dispatchEvent(new Event("change"));
      }
      byId("btn-run-trace")?.click();
    }
  }

  if (hasConverter) {
    converterHandle = initConverterUI({ t });
  }

  let hashCode = null;
  let hashCfg = null;

  if (hasMic1) {
    sim = new Mic1Simulator({ lang: initialLang });
    sim.setLanguage?.(initialLang);
    populateExamples();

    const savedCacheCfg = loadStoredCacheCfg();
    if (savedCacheCfg) {
      applyCacheConfigToDom(savedCacheCfg);
      try {
        sim.configureCaches(readCacheConfigFromDom());
      } catch {
        // Ignore invalid persisted cache settings.
      }
    } else {
      syncCacheModeSets();
    }

    const decoded = decodeShareHash(window.location.hash);
    hashCode = decoded.code;
    hashCfg = decoded.cacheCfg;

    if (hashCfg) {
      applyCacheConfigToDom(hashCfg);
      try {
        sim.configureCaches(readCacheConfigFromDom());
      } catch {
        // Ignore invalid shared cache settings.
      }
    }

    const presetExample =
      presetParam && MAC1_EXAMPLES.find((ex) => ex.id === presetParam);
    const fromStorage = loadStoredCode();
    const initialCode =
      hashCode !== null
        ? hashCode
        : presetExample
          ? presetExample.code
          : fromStorage !== null && fromStorage.trim().length > 0
            ? fromStorage
            : MAC1_EXAMPLES[0]?.code || "";

    if (presetExample && hashCode === null) {
      const sel = byId("select-example");
      if (sel) sel.value = presetExample.id;
    }

    const editor = byId("editor-asm");
    if (editor) {
      editor.value = initialCode;
      syncEditorGutter();
    }

    bindMic1Events();
    assembleFromEditor({ silentOk: true });
  }

  bindGlobalEvents();

  if (hasMic1 && (hashCode !== null || hashCfg !== null)) {
    showToast(t("share.restored"), "ok");
    if (isMultiView) switchTool("mic1", { updateHash: false });
  } else if (isMultiView) {
    switchTool(detectInitialTool(window.location.hash), { updateHash: false });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap);
} else {
  bootstrap();
}
