/**
 * Live SVG Datapath renderer for MIC-1 (#svg-mic1).
 * Updates register/bus text nodes and highlights active datapath blocks and cache hit/miss states.
 */

const ALU_LABELS = {
  0: "+",
  1: "AND",
  2: "A",
  3: "~A",
};

const SH_LABELS = {
  0: "NO",
  1: "LSH",
  2: "RSH",
};

function fmtHex(val, digits = 4) {
  const n = Number(val) >>> 0;
  const mask = digits === 4 ? 0xffff : digits === 2 ? 0xff : 0xfff;
  return "0x" + (n & mask).toString(16).toUpperCase().padStart(digits, "0");
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function getRegMap(registers = []) {
  const map = new Map();
  for (const reg of registers) {
    if (reg && reg.name) {
      map.set(reg.name.toUpperCase(), reg);
    }
  }
  return map;
}

function formatMirSignals(mir) {
  if (!mir) return "—";
  const active = [];
  if (mir.amux) active.push("AMUX");
  if (mir.cond) active.push(`C:${mir.cond}`);
  if (mir.alu !== undefined) active.push(`ALU:${ALU_LABELS[mir.alu] ?? mir.alu}`);
  if (mir.sh) active.push(SH_LABELS[mir.sh] ?? `SH:${mir.sh}`);
  if (mir.mbr) active.push("MBR");
  if (mir.mar) active.push("MAR");
  if (mir.rd) active.push("RD");
  if (mir.wr) active.push("WR");
  if (mir.enc) active.push("ENC");
  return active.length ? active.join(" ") : "NOP";
}

function formatCacheMini(cache, t) {
  if (!cache) return "—";
  const hr = typeof cache.hitRate === "number" ? cache.hitRate.toFixed(1) : "0.0";
  return t("svg.cacheMini", {
    hr,
    h: cache.hits ?? 0,
    m: cache.misses ?? 0,
  });
}

function truncateText(str, maxLen = 30) {
  const s = String(str ?? "");
  return s.length > maxLen ? s.slice(0, maxLen - 1) + "…" : s;
}

/**
 * Updates all SVG datapath labels and active/cache highlights from simulator state.
 */
export function renderDatapathSvg(state, t = (k) => k) {
  const svg = document.getElementById("svg-mic1");
  if (!svg || !state) return;

  const regs = getRegMap(state.registers);
  const regHex = (name) => {
    const r = regs.get(name);
    if (!r) return "0x0000";
    return r.hex || fmtHex(r.u16, 4);
  };

  setText("svg-pc", regHex("PC"));
  setText("svg-ac", regHex("AC"));
  setText("svg-sp", regHex("SP"));
  setText("svg-ir", regHex("IR"));
  setText("svg-tir", regHex("TIR"));
  setText("svg-regA", regHex("A"));

  setText("svg-mar", state.marHex || fmtHex(state.mar, 3));
  setText("svg-mbr", state.mbrHex || fmtHex(state.mbr, 4));

  setText("svg-latch-a", fmtHex(state.latchA, 4));
  setText("svg-latch-b", fmtHex(state.latchB, 4));

  const mir = state.mir || {};
  const nextMir = state.nextMir || {};

  const amuxSrc = mir.amux ? "MBR" : "A";
  setText("svg-amux", `${amuxSrc}:${fmtHex(state.amuxIn, 4)}`);

  const aluOpLabel = ALU_LABELS[mir.alu] ?? String(mir.alu ?? "+");
  setText("svg-ula-op", `${aluOpLabel} → ${fmtHex(state.aluOut, 4)}`);
  setText("svg-ula-flags", `N=${state.flagN ? 1 : 0} Z=${state.flagZ ? 1 : 0}`);

  const shLabel =
    mir.sh === 1 ? t("svg.lshift") : mir.sh === 2 ? t("svg.rshift") : t("svg.noOp");
  setText("svg-sh", `${shLabel} → ${fmtHex(state.shifterOut, 4)}`);

  const mpcVal = Number(state.mpc ?? 0) & 0xff;
  setText("svg-mpc", `${mpcVal} (${fmtHex(mpcVal, 2)})`);
  const incVal = (mpcVal + 1) & 0xff;
  setText("svg-inc", `${incVal} (${fmtHex(incVal, 2)})`);
  setText(
    "svg-mmux",
    state.mmuxBranched
      ? `${t("svg.branch")} → ${mir.addr ?? 0}`
      : `${t("svg.seqNext")} → ${incVal}`
  );

  setText("svg-micro-txt", truncateText(mir.text || "—", 38));
  setText("svg-micro-prox", truncateText(nextMir.text || "—", 38));
  setText("svg-mir-sinais", truncateText(formatMirSignals(mir), 42));
  setText("svg-mir-hex", mir.hex32 || "0x00000000");

  const nextSub = state.nextSubcycle ?? 1;
  setText(
    "svg-seq",
    state.inSubcycle
      ? t("status.subcycle", { n: nextSub })
      : `${t("status.nextSub", { n: nextSub })}`
  );

  setText("svg-icache", formatCacheMini(state.iCache, t));
  setText("svg-dcache", formatCacheMini(state.dCache, t));
  setText("svg-ram", t("svg.ramTraffic", { w: state.totalRamTraffic ?? 0 }));

  // Clear previous highlights
  svg.querySelectorAll(".ativo, .cache-hit, .cache-miss").forEach((el) => {
    el.classList.remove("ativo", "cache-hit", "cache-miss");
  });

  // Highlight active datapath components from trace
  const activeIds = state.trace?.active;
  if (Array.isArray(activeIds)) {
    for (const id of activeIds) {
      const comp = document.getElementById(`comp-${id}`);
      if (comp) comp.classList.add("ativo");
    }
  }

  // Highlight cache hit/miss state on the accessed cache block
  const cacheUsed = state.trace?.cacheUsed;
  if (cacheUsed) {
    const cacheEl = document.getElementById(`comp-${cacheUsed}`);
    const isI = String(cacheUsed).toLowerCase() === "icache";
    const ev =
      state.trace?.cacheEvent ||
      (isI ? state.iCache?.lastEvent : state.dCache?.lastEvent);
    if (cacheEl && ev) {
      const isHit = ev.hit === true || ev.result === "HIT";
      cacheEl.classList.add(isHit ? "cache-hit" : "cache-miss");
    }
  }
}
