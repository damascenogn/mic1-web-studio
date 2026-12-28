/**
 * Interactive live widgets embedded across the Living Book, Exercises, and Reference pages.
 * Pure ESM, zero external dependencies, reusing the real MIC-1, Cache, and Converter engines.
 */

import { Mic1Simulator } from "../engine/processor.js";
import { runAddressTrace } from "../engine/cache.js";
import {
  convert16Bit,
  computeAlu16,
  decodeIeee754,
  encodeIeee754FromBits,
} from "../engine/converter.js";
import { toU16, toS16, toHex16, toHex12, normalizeLang } from "../engine/constants.js";
import { MAC1_EXAMPLES, CACHE_TRACE_PRESETS } from "../examples.js";
import { encodeShareHash } from "./report-export.js";

const PROGRESS_STORAGE_KEY = "mic1_studio_track_progress_v1";

const DEFAULT_MIC1_PROGRAM = `LODD A
ADDD B
STOD RES
HALT
A: DATA 12
B: DATA 30
RES: DATA 0`;

const DEFAULT_CACHE_TRACE = "R 0x000, R 0x010, R 0x000, W 0x020, R 0x010";

const STRINGS = {
  pt: {
    decLabel: "Decimal (-32768..32767)",
    binLabel: "Binário (16 bits)",
    hexLabel: "Hexadecimal",
    u16Label: "Sem sinal (U16)",
    s16Label: "Com sinal (S16)",
    onesLabel: "Compl. de 1",
    addTestTitle: "Teste rápido de soma (A + B)",
    addBLabel: "Somar B",
    resultLabel: "Resultado",
    overflowHint: "Overflow!",
    clickBitsHint: "Clique em qualquer bit (b15 = sinal) para alternar 0/1:",
    invalidDec: "Digite um inteiro entre -32768 e 32767.",
    ieeeInputLabel: "Número em ponto flutuante",
    ieeeSign: "Sinal (1b)",
    ieeeExp: "Expoente (8b)",
    ieeeMant: "Mantissa (23b)",
    ieeeUnbiased: "Exp. sem viés",
    ieeeHex: "Hex 32-bit",
    ieeeClass: "Classificação",
    ieeeFormula: "Fórmula reconstruída",
    ieeeValue: "Valor float32 real",
    ieeeClickHint: "Clique nos bits para inverter 0/1:",
    invalidFloat: "Valor float32 inválido.",
    micPhase: "Fase",
    btnSubcycle: "Subciclo",
    btnMicro: "Micro",
    btnReset: "Reiniciar",
    openFullSim: "Abrir no Simulador Completo",
    halted: "HALT",
    ready: "Pronto",
    mirLabel: "MIR",
    cacheTraceLabel: "Trace de endereços (vírgula ou quebra de linha)",
    cacheMapLabel: "Mapeamento",
    cacheMapDirect: "Direto (4×1)",
    cacheMap2Way: "2-Vias (2×2)",
    cacheMapFull: "Totalm. Assoc. (1×4)",
    cachePolicyLabel: "Substituição",
    cacheBlockLabel: "Bloco",
    cacheRun: "Executar trace",
    cacheHitRate: "Taxa de Hit",
    cacheAmat: "AMAT",
    cacheTraffic: "Tráfego RAM",
    cacheCompulsory: "Compuls.",
    cacheCapacity: "Capac.",
    cacheConflict: "Conflito",
    cacheOpenLab: "Abrir no Cache Lab",
    progressReset: "Limpar progresso",
    progressMark: "Marcar capítulo como concluído",
    progressDone: "Capítulo concluído ✓",
    progressSummary: (done, total) => `${done} de ${total} concluídos`,
    filterShowing: (shown, total) => `Mostrando ${shown} de ${total}`,
    quizScore: (ok, total) => `Pontuação: ${ok} / ${total}`,
    quizReset: "Refazer simulado",
    quizCorrect: "Correto!",
    quizWrong: "Resposta incorreta.",
    wordsUnit: "pal.",
  },
  en: {
    decLabel: "Decimal (-32768..32767)",
    binLabel: "Binary (16-bit)",
    hexLabel: "Hexadecimal",
    u16Label: "Unsigned (U16)",
    s16Label: "Signed (S16)",
    onesLabel: "1's comp.",
    addTestTitle: "Quick addition test (A + B)",
    addBLabel: "Add B",
    resultLabel: "Result",
    overflowHint: "Overflow!",
    clickBitsHint: "Click any bit (b15 = sign) to toggle 0/1:",
    invalidDec: "Enter an integer between -32768 and 32767.",
    ieeeInputLabel: "Floating-point number",
    ieeeSign: "Sign (1b)",
    ieeeExp: "Exponent (8b)",
    ieeeMant: "Mantissa (23b)",
    ieeeUnbiased: "Unbiased exp.",
    ieeeHex: "Hex 32-bit",
    ieeeClass: "Classification",
    ieeeFormula: "Reconstructed formula",
    ieeeValue: "Actual float32 value",
    ieeeClickHint: "Click bits to flip 0/1:",
    invalidFloat: "Invalid float32 value.",
    micPhase: "Phase",
    btnSubcycle: "Subcycle",
    btnMicro: "Micro",
    btnReset: "Reset",
    openFullSim: "Open in Full Simulator",
    halted: "HALT",
    ready: "Ready",
    mirLabel: "MIR",
    cacheTraceLabel: "Address trace (comma or newline separated)",
    cacheMapLabel: "Mapping",
    cacheMapDirect: "Direct (4×1)",
    cacheMap2Way: "2-Way (2×2)",
    cacheMapFull: "Fully Assoc. (1×4)",
    cachePolicyLabel: "Policy",
    cacheBlockLabel: "Block",
    cacheRun: "Run trace",
    cacheHitRate: "Hit Rate",
    cacheAmat: "AMAT",
    cacheTraffic: "RAM Traffic",
    cacheCompulsory: "Compuls.",
    cacheCapacity: "Capacity",
    cacheConflict: "Conflict",
    cacheOpenLab: "Open in Cache Lab",
    progressReset: "Reset progress",
    progressMark: "Mark chapter complete",
    progressDone: "Chapter completed ✓",
    progressSummary: (done, total) => `${done} of ${total} completed`,
    filterShowing: (shown, total) => `Showing ${shown} of ${total}`,
    quizScore: (ok, total) => `Score: ${ok} / ${total}`,
    quizReset: "Retake quiz",
    quizCorrect: "Correct!",
    quizWrong: "Incorrect answer.",
    wordsUnit: "w",
  },
};

function getLang() {
  return normalizeLang(typeof document !== "undefined" ? document.documentElement.lang : "pt");
}

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on") && typeof v === "function") {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (k === "value") {
      node.value = String(v);
    } else if (v === true) {
      node.setAttribute(k, "");
    } else {
      node.setAttribute(k, String(v));
    }
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function normalizeSearch(str) {
  return String(str ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function resolveToolHref(container, attrName, subpath) {
  const explicit = container.getAttribute(attrName);
  if (explicit) return explicit;
  const basePath = document.body?.dataset?.basePath || "./";
  return `${basePath}${subpath}`;
}

function ensureWidgetStyles() {
  if (typeof document === "undefined" || !document.head) return;
  if (document.getElementById("mic1-live-widgets-css")) return;

  const style = document.createElement("style");
  style.id = "mic1-live-widgets-css";
  style.textContent = `
.lw-card{background:var(--surface,#fff);border:1px solid var(--border,#dde2e8);border-radius:10px;padding:1rem 1.125rem;margin:1.25rem 0;color:var(--text,#0f172a);font-family:var(--font-sans,system-ui,sans-serif);box-shadow:0 1px 2px rgba(15,23,42,.04)}
.lw-row{display:flex;flex-wrap:wrap;gap:.65rem;align-items:center}
.lw-row-between{justify-content:space-between}
.lw-field{display:flex;flex-direction:column;gap:.25rem;font-size:.8125rem;color:var(--text-secondary,#475569)}
.lw-input,.lw-select,.lw-textarea{font-family:var(--font-mono,monospace);font-size:.875rem;padding:.4rem .6rem;border:1px solid var(--border-strong,#c4cdd8);border-radius:6px;background:var(--surface,#fff);color:var(--text,#0f172a)}
.lw-input:focus,.lw-select:focus,.lw-textarea:focus{outline:2px solid var(--primary,#1d4ed8);outline-offset:1px}
.lw-textarea{width:100%;min-height:3.25rem;resize:vertical}
.lw-btn{font-family:var(--font-sans,system-ui,sans-serif);font-size:.8125rem;font-weight:600;padding:.42rem .75rem;border:1px solid var(--border-strong,#c4cdd8);border-radius:6px;background:var(--surface-subtle,#f8fafc);color:var(--text,#0f172a);cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:.35rem}
.lw-btn:hover:not(:disabled){background:var(--surface-muted,#eef2f6)}
.lw-btn:disabled{opacity:.5;cursor:not-allowed}
.lw-btn-primary{background:var(--primary,#1d4ed8);border-color:var(--primary,#1d4ed8);color:#fff}
.lw-btn-primary:hover:not(:disabled){background:var(--primary-hover,#1e40af)}
.lw-btn-sub{background:var(--subcycle-soft,#e0f2fe);border-color:#7dd3fc;color:#075985}
.lw-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:.5rem;margin-top:.75rem}
.lw-metric{background:var(--surface-subtle,#f8fafc);border:1px solid var(--border,#dde2e8);border-radius:6px;padding:.45rem .6rem}
.lw-metric-k{display:block;font-size:.7rem;text-transform:uppercase;letter-spacing:.03em;color:var(--text-muted,#526074)}
.lw-metric-v{display:block;font-family:var(--font-mono,monospace);font-size:.9rem;font-weight:600;color:var(--text,#0f172a);margin-top:.1rem}
.lw-bit-groups{display:flex;flex-wrap:wrap;gap:.55rem;margin-top:.55rem}
.lw-bit-group{display:flex;gap:2px}
.lw-bit{width:26px;height:32px;border:1px solid var(--border-strong,#c4cdd8);border-radius:4px;background:var(--surface-subtle,#f8fafc);color:var(--text,#0f172a);font-family:var(--font-mono,monospace);font-size:.82rem;font-weight:600;cursor:pointer;padding:0;line-height:1;display:flex;flex-direction:column;align-items:center;justify-content:center}
.lw-bit small{font-size:.55rem;font-weight:400;color:var(--text-muted,#526074);margin-top:1px}
.lw-bit.is-one{background:var(--primary,#1d4ed8);border-color:var(--primary,#1d4ed8);color:#fff}
.lw-bit.is-one small{color:#dbeafe}
.lw-bit.is-sign{border-color:#dc2626}
.lw-bit.is-sign.is-one{background:#b91c1c;border-color:#b91c1c}
.lw-ieee-bar{display:flex;flex-wrap:wrap;gap:2px;margin:.6rem 0}
.lw-ieee-bit{width:21px;height:28px;border:1px solid transparent;border-radius:3px;font-family:var(--font-mono,monospace);font-size:.75rem;font-weight:700;cursor:pointer;padding:0;line-height:1}
.lw-ieee-s{background:#fee2e2;color:#991b1b;border-color:#fca5a5}
.lw-ieee-s.is-one{background:#b91c1c;color:#fff}
.lw-ieee-e{background:#dbeafe;color:#1e40af;border-color:#93c5fd}
.lw-ieee-e.is-one{background:#1d4ed8;color:#fff}
.lw-ieee-m{background:#dcfce7;color:#166534;border-color:#86efac}
.lw-ieee-m.is-one{background:#15803d;color:#fff}
.lw-badge{display:inline-flex;align-items:center;padding:.15rem .45rem;border-radius:999px;font-family:var(--font-mono,monospace);font-size:.72rem;font-weight:600;border:1px solid var(--border,#dde2e8);background:var(--surface-subtle,#f8fafc);color:var(--text,#0f172a)}
.lw-badge-hit{background:var(--hit-bg,#dcfce7);color:var(--hit-ink,#166534);border-color:var(--hit-border,#86efac)}
.lw-badge-miss{background:var(--miss-bg,#fee2e2);color:var(--miss-ink,#991b1b);border-color:var(--miss-border,#fca5a5)}
.lw-badge-warn{background:var(--warn-bg,#fef3c7);color:var(--warn-ink,#92400e);border-color:var(--warn-border,#fcd34d)}
.lw-badge-info{background:var(--info-bg,#dbeafe);color:var(--info-ink,#1e40af);border-color:var(--info-border,#93c5fd)}
.lw-phases{display:flex;gap:.35rem;flex-wrap:wrap}
.lw-phase{padding:.2rem .5rem;border-radius:5px;font-family:var(--font-mono,monospace);font-size:.74rem;font-weight:600;border:1px solid var(--border,#dde2e8);background:var(--surface-subtle,#f8fafc);color:var(--text-muted,#526074)}
.lw-phase.is-active{background:var(--primary,#1d4ed8);border-color:var(--primary,#1d4ed8);color:#fff}
.lw-narration{margin-top:.65rem;padding:.55rem .75rem;border-radius:6px;background:var(--surface-code,#fafbfc);border-left:3px solid var(--primary,#1d4ed8);font-size:.85rem;color:var(--text,#0f172a)}
.lw-pills{display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.65rem}
.lw-err{margin-top:.45rem;font-size:.82rem;color:#991b1b;font-weight:500}
.lw-subbox{margin-top:.85rem;padding-top:.75rem;border-top:1px dashed var(--border-dashed,#cbd5e1)}
.lw-progress-track{height:10px;border-radius:999px;background:var(--surface-muted,#eef2f6);overflow:hidden;border:1px solid var(--border,#dde2e8);flex:1;min-width:140px}
.lw-progress-fill{height:100%;background:var(--primary,#1d4ed8);transition:width .2s ease}
.lw-quiz-q{padding:.75rem 0;border-bottom:1px solid var(--border,#dde2e8)}
.lw-quiz-q:last-child{border-bottom:0}
.lw-quiz-opts{display:grid;gap:.4rem;margin-top:.45rem}
.lw-quiz-opt{text-align:left;padding:.5rem .7rem;border-radius:6px;border:1px solid var(--border-strong,#c4cdd8);background:var(--surface,#fff);color:var(--text,#0f172a);font-size:.875rem;cursor:pointer}
.lw-quiz-opt:hover:not(:disabled){background:var(--primary-soft,#eff6ff);border-color:var(--primary-border,#bfdbfe)}
.lw-quiz-opt.is-correct{background:var(--hit-bg,#dcfce7);border-color:var(--hit-border,#86efac);color:var(--hit-ink,#166534);font-weight:600}
.lw-quiz-opt.is-wrong{background:var(--miss-bg,#fee2e2);border-color:var(--miss-border,#fca5a5);color:var(--miss-ink,#991b1b)}
.lw-quiz-exp{margin-top:.45rem;padding:.5rem .65rem;border-radius:6px;background:var(--surface-subtle,#f8fafc);border-left:3px solid var(--subcycle,#0369a1);font-size:.83rem;color:var(--text-secondary,#475569)}
.lw-hint{font-size:.78rem;color:var(--text-muted,#526074);margin:.35rem 0 0}
.lw-mono{font-family:var(--font-mono,monospace)}
.lw-formula{font-family:var(--font-mono,monospace);font-size:.8rem;color:var(--text-secondary,#475569);margin-top:.4rem;word-break:break-word}
`;
  document.head.appendChild(style);
}

function metricBox(label, valueEl) {
  return el(
    "div",
    { class: "lw-metric" },
    el("span", { class: "lw-metric-k", text: label }),
    valueEl,
  );
}

/* ---------------- Widget A: Two's Complement (16-bit) ---------------- */
function mountTwosComplement(container, lang) {
  const s = STRINGS[lang];
  const initialRaw = container.getAttribute("data-initial") ?? "-42";
  let currentU16 = toU16(Number(initialRaw) || 0);

  const decInput = el("input", {
    class: "lw-input",
    type: "number",
    min: -32768,
    max: 32767,
    step: 1,
    value: String(toS16(currentU16)),
    style: "width:140px",
  });
  const addInput = el("input", {
    class: "lw-input",
    type: "number",
    min: -32768,
    max: 32767,
    step: 1,
    value: "10",
    style: "width:120px",
  });

  const errEl = el("div", { class: "lw-err", hidden: true });
  const binOut = el("span", { class: "lw-metric-v" });
  const hexOut = el("span", { class: "lw-metric-v" });
  const u16Out = el("span", { class: "lw-metric-v" });
  const s16Out = el("span", { class: "lw-metric-v" });
  const onesOut = el("span", { class: "lw-metric-v" });
  const addOut = el("span", { class: "lw-mono" });
  const flagsWrap = el("div", { class: "lw-row" });

  const bitBtns = [];
  const groupsWrap = el("div", { class: "lw-bit-groups", role: "group", "aria-label": s.binLabel });
  for (let g = 0; g < 4; g += 1) {
    const group = el("div", { class: "lw-bit-group" });
    for (let k = 0; k < 4; k += 1) {
      const bitIndex = 15 - (g * 4 + k);
      const valSpan = el("span", { text: "0" });
      const btn = el(
        "button",
        {
          type: "button",
          class: bitIndex === 15 ? "lw-bit is-sign" : "lw-bit",
          "aria-label": `Bit ${bitIndex}`,
          onClick: () => {
            currentU16 = toU16(currentU16 ^ (1 << bitIndex));
            decInput.value = String(toS16(currentU16));
            errEl.hidden = true;
            render();
          },
        },
        valSpan,
        el("small", { text: String(bitIndex) }),
      );
      bitBtns.push({ bitIndex, btn, valSpan });
      group.appendChild(btn);
    }
    groupsWrap.appendChild(group);
  }

  function render() {
    const conv = convert16Bit(String(currentU16), "u16", lang);
    if (!conv.ok) return;
    binOut.textContent = conv.bin;
    hexOut.textContent = conv.hex;
    u16Out.textContent = String(conv.u16);
    s16Out.textContent = String(conv.s16);
    onesOut.textContent = conv.onesComplementBin;

    for (const item of bitBtns) {
      const on = (currentU16 & (1 << item.bitIndex)) !== 0;
      item.valSpan.textContent = on ? "1" : "0";
      item.btn.classList.toggle("is-one", on);
      item.btn.setAttribute("aria-pressed", on ? "true" : "false");
    }

    const bRaw = parseInt(addInput.value, 10);
    const bVal = Number.isInteger(bRaw) ? Math.max(-32768, Math.min(32767, bRaw)) : 0;
    const alu = computeAlu16(conv.s16, bVal, "add");
    addOut.textContent = `${conv.s16} + (${bVal}) = ${alu.s16} (${alu.hex})`;

    flagsWrap.replaceChildren(
      el("span", { class: `lw-badge ${alu.flags.N ? "lw-badge-info" : ""}`, text: `N=${alu.flags.N}` }),
      el("span", { class: `lw-badge ${alu.flags.Z ? "lw-badge-hit" : ""}`, text: `Z=${alu.flags.Z}` }),
      el("span", { class: `lw-badge ${alu.flags.C ? "lw-badge-warn" : ""}`, text: `C=${alu.flags.C}` }),
      el("span", {
        class: `lw-badge ${alu.flags.V ? "lw-badge-miss" : ""}`,
        text: alu.flags.V ? `V=1 (${s.overflowHint})` : "V=0",
      }),
    );
  }

  decInput.addEventListener("input", () => {
    const conv = convert16Bit(decInput.value, "dec", lang);
    if (!conv.ok) {
      errEl.textContent = conv.error || s.invalidDec;
      errEl.hidden = false;
      return;
    }
    errEl.hidden = true;
    currentU16 = conv.u16;
    render();
  });

  addInput.addEventListener("input", render);

  const card = el(
    "div",
    { class: "lw-card" },
    el(
      "div",
      { class: "lw-row lw-row-between" },
      el("label", { class: "lw-field" }, s.decLabel, decInput),
      el(
        "div",
        { class: "lw-row" },
        ...["-32768", "-1", "0", "42", "32767"].map((preset) =>
          el("button", {
            type: "button",
            class: "lw-btn",
            text: preset,
            onClick: () => {
              decInput.value = preset;
              currentU16 = toU16(Number(preset));
              errEl.hidden = true;
              render();
            },
          }),
        ),
      ),
    ),
    errEl,
    el("p", { class: "lw-hint", text: s.clickBitsHint }),
    groupsWrap,
    el(
      "div",
      { class: "lw-metrics" },
      metricBox(s.s16Label, s16Out),
      metricBox(s.u16Label, u16Out),
      metricBox(s.hexLabel, hexOut),
      metricBox(s.binLabel, binOut),
      metricBox(s.onesLabel, onesOut),
    ),
    el(
      "div",
      { class: "lw-subbox" },
      el(
        "div",
        { class: "lw-row lw-row-between" },
        el("strong", { text: s.addTestTitle, style: "font-size:.85rem" }),
        el("label", { class: "lw-row", style: "font-size:.8rem" }, s.addBLabel, addInput),
      ),
      el("div", { class: "lw-row lw-row-between", style: "margin-top:.5rem" }, addOut, flagsWrap),
    ),
  );

  container.replaceChildren(card);
  render();
}

/* ---------------- Widget B: IEEE-754 (32-bit float) ---------------- */
function mountIeee754(container, lang) {
  const s = STRINGS[lang];
  const initialVal = container.getAttribute("data-initial") ?? "-13.625";
  let currentBits = decodeIeee754(initialVal, lang).bits32 || "11000001010110100000000000000000";

  const numInput = el("input", {
    class: "lw-input",
    type: "text",
    value: initialVal,
    style: "width:155px",
  });
  const errEl = el("div", { class: "lw-err", hidden: true });
  const hexOut = el("span", { class: "lw-metric-v" });
  const signOut = el("span", { class: "lw-metric-v" });
  const expOut = el("span", { class: "lw-metric-v" });
  const valOut = el("span", { class: "lw-metric-v" });
  const classBadge = el("span", { class: "lw-badge lw-badge-info" });
  const formulaOut = el("div", { class: "lw-formula" });

  const bitBtns = [];
  const barWrap = el("div", { class: "lw-ieee-bar", role: "group", "aria-label": "IEEE-754 32 bits" });
  for (let i = 0; i < 32; i += 1) {
    const cls = i === 0 ? "lw-ieee-bit lw-ieee-s" : i <= 8 ? "lw-ieee-bit lw-ieee-e" : "lw-ieee-bit lw-ieee-m";
    const btn = el("button", {
      type: "button",
      class: cls,
      text: "0",
      "aria-label": `Bit ${31 - i}`,
      onClick: () => {
        const arr = currentBits.split("");
        arr[i] = arr[i] === "1" ? "0" : "1";
        currentBits = arr.join("");
        const info = encodeIeee754FromBits(currentBits, lang);
        if (info.ok) {
          numInput.value = Number.isNaN(info.actualValue)
            ? "NaN"
            : Object.is(info.actualValue, -0)
              ? "-0"
              : String(info.actualValue);
          errEl.hidden = true;
          renderInfo(info);
        }
      },
    });
    bitBtns.push(btn);
    barWrap.appendChild(btn);
  }

  function renderInfo(info) {
    currentBits = info.bits32;
    for (let i = 0; i < 32; i += 1) {
      const bit = info.bits32[i];
      bitBtns[i].textContent = bit;
      bitBtns[i].classList.toggle("is-one", bit === "1");
      bitBtns[i].setAttribute("aria-pressed", bit === "1" ? "true" : "false");
    }
    hexOut.textContent = info.hex;
    signOut.textContent = info.sign === 1 ? "1 (-)" : "0 (+)";
    const expRaw = parseInt(info.expBits, 2);
    expOut.textContent =
      info.expUnbiased === null ? `${expRaw} (special)` : `${expRaw} → ${info.expUnbiased}`;
    valOut.textContent = Number.isNaN(info.actualValue)
      ? "NaN"
      : Object.is(info.actualValue, -0)
        ? "-0"
        : String(info.actualValue);
    classBadge.textContent = info.classification;
    formulaOut.textContent = `${s.ieeeFormula}: ${info.formula}`;
  }

  function applyInput(raw) {
    const info = decodeIeee754(raw, lang);
    if (!info.ok) {
      errEl.textContent = info.error || s.invalidFloat;
      errEl.hidden = false;
      return;
    }
    errEl.hidden = true;
    renderInfo(info);
  }

  numInput.addEventListener("input", () => applyInput(numInput.value));

  const presets = ["-13.625", "0.1", "0", "1.5", "Infinity", "NaN"];
  const card = el(
    "div",
    { class: "lw-card" },
    el(
      "div",
      { class: "lw-row lw-row-between" },
      el("label", { class: "lw-field" }, s.ieeeInputLabel, numInput),
      el(
        "div",
        { class: "lw-row" },
        ...presets.map((p) =>
          el("button", {
            type: "button",
            class: "lw-btn",
            text: p,
            onClick: () => {
              numInput.value = p;
              applyInput(p);
            },
          }),
        ),
      ),
    ),
    errEl,
    el(
      "div",
      { class: "lw-row", style: "margin-top:.55rem;font-size:.75rem" },
      el("span", { class: "lw-badge lw-badge-miss", text: s.ieeeSign }),
      el("span", { class: "lw-badge lw-badge-info", text: s.ieeeExp }),
      el("span", { class: "lw-badge lw-badge-hit", text: s.ieeeMant }),
      classBadge,
    ),
    el("p", { class: "lw-hint", text: s.ieeeClickHint }),
    barWrap,
    el(
      "div",
      { class: "lw-metrics" },
      metricBox(s.ieeeHex, hexOut),
      metricBox(s.ieeeSign, signOut),
      metricBox(s.ieeeUnbiased, expOut),
      metricBox(s.ieeeValue, valOut),
    ),
    formulaOut,
  );

  container.replaceChildren(card);
  applyInput(initialVal);
}

/* ---------------- Widget C: MIC-1 Stepper ---------------- */
function resolveMic1Program(rawAttr) {
  const raw = (rawAttr || "").trim();
  if (!raw) return DEFAULT_MIC1_PROGRAM;
  const byId = MAC1_EXAMPLES.find(
    (ex) => ex.id === raw || ex.id.replace(/^\d+_/, "") === raw,
  );
  if (byId) return byId.code;
  if (!/\s/.test(raw) && !raw.includes("\n")) {
    return MAC1_EXAMPLES[0].code;
  }
  return raw;
}

function resolveSimulatorUrl(container, lang) {
  const explicit =
    container.getAttribute("data-simulator-url") ||
    container.getAttribute("data-mic1-href");
  if (explicit) return explicit;
  if (typeof window !== "undefined") {
    const path = window.location.pathname || "";
    const marker = lang === "en" ? "/en/" : "/";
    const idx = path.indexOf("/mic1-web-studio/");
    if (idx !== -1) {
      const root = path.slice(0, idx + "/mic1-web-studio/".length);
      return `${root}${lang === "en" ? "en/mic1/" : "mic1/"}`;
    }
    if (path.startsWith("/en/") || path === "/en") {
      return "/en/mic1/";
    }
    if (marker === "/" && path.startsWith("/")) {
      return "/mic1/";
    }
  }
  return resolveToolHref(container, "data-mic1-href", "mic1/");
}

function mountMic1Stepper(container, lang) {
  const s = STRINGS[lang];
  const program = resolveMic1Program(container.getAttribute("data-program"));
  const mic1Href = resolveSimulatorUrl(container, lang);
  const sim = new Mic1Simulator({ lang });

  try {
    sim.loadAssembly(program);
  } catch {
    sim.loadAssembly(DEFAULT_MIC1_PROGRAM);
  }

  const phases = [1, 2, 3, 4].map((p) => el("span", { class: "lw-phase", text: `S${p}` }));
  const statusBadge = el("span", { class: "lw-badge", text: s.ready });
  const mpcOut = el("span", { class: "lw-metric-v" });
  const pcOut = el("span", { class: "lw-metric-v" });
  const acOut = el("span", { class: "lw-metric-v" });
  const busOut = el("span", { class: "lw-metric-v", style: "font-size:.8rem" });
  const mirTextOut = el("div", { class: "lw-mono", style: "font-size:.82rem;margin-top:.55rem" });
  const mirBitsOut = el("div", { class: "lw-formula" });
  const narrationOut = el("div", { class: "lw-narration" });

  const btnSub = el("button", { type: "button", class: "lw-btn lw-btn-sub", text: s.btnSubcycle });
  const btnMicro = el("button", { type: "button", class: "lw-btn lw-btn-primary", text: s.btnMicro });
  const btnReset = el("button", { type: "button", class: "lw-btn", text: s.btnReset });
  const shareLink = el("a", {
    class: "lw-btn",
    href: `${mic1Href}${encodeShareHash({ code: program })}`,
    text: s.openFullSim,
  });

  function render() {
    const st = sim.exportState();
    const activePhase = st.trace.subcycle || 0;
    phases.forEach((node, idx) => {
      node.classList.toggle("is-active", activePhase === idx + 1);
    });

    statusBadge.textContent = st.halted ? s.halted : `${s.micPhase} ${activePhase || 1}/4`;
    statusBadge.className = st.halted ? "lw-badge lw-badge-warn" : "lw-badge lw-badge-info";

    mpcOut.textContent = `${st.mpc} (next)`;
    pcOut.textContent = `${st.registers[0].u16} (${toHex12(st.registers[0].u16)})`;
    acOut.textContent = `${st.registers[1].s16} (${toHex16(st.registers[1].u16)})`;
    busOut.textContent = `A=${st.latchAS16} B=${st.latchBS16} C=${st.shifterOutS16}`;

    mirTextOut.textContent = `${s.mirLabel}[${st.mir.address}]: ${st.mir.text}  (${st.mir.hex32})`;
    const b = st.mir.bits32;
    mirBitsOut.textContent =
      `AMUX=${b[0]} COND=${b.slice(1, 3)} ALU=${b.slice(3, 5)} SH=${b.slice(5, 7)} ` +
      `MBR=${b[7]} MAR=${b[8]} RD=${b[9]} WR=${b[10]} ENC=${b[11]} ` +
      `C=${st.mir.cName} B=${st.mir.bName} A=${st.mir.aName} ADDR=${st.mir.addr}`;

    narrationOut.textContent = st.trace.description || st.trace.microText;
    btnSub.disabled = st.halted;
    btnMicro.disabled = st.halted;
  }

  btnSub.addEventListener("click", () => {
    sim.stepSubcycle();
    render();
  });
  btnMicro.addEventListener("click", () => {
    sim.stepMicro();
    render();
  });
  btnReset.addEventListener("click", () => {
    sim.resetCpu();
    render();
  });

  const card = el(
    "div",
    { class: "lw-card" },
    el(
      "div",
      { class: "lw-row lw-row-between" },
      el("div", { class: "lw-phases" }, ...phases, statusBadge),
      el("div", { class: "lw-row" }, btnSub, btnMicro, btnReset, shareLink),
    ),
    el(
      "div",
      { class: "lw-metrics" },
      metricBox("MPC", mpcOut),
      metricBox("PC", pcOut),
      metricBox("AC", acOut),
      metricBox("Bus A / B / C", busOut),
    ),
    mirTextOut,
    mirBitsOut,
    narrationOut,
  );

  container.replaceChildren(card);
  render();
}

/* ---------------- Widget D: Mini Cache Lab ---------------- */
function mountCacheMini(container, lang) {
  const s = STRINGS[lang];
  const presetId = (container.getAttribute("data-preset") || "").trim();
  const matchedPreset = presetId
    ? CACHE_TRACE_PRESETS.find((p) => p.id === presetId)
    : null;
  const initialTrace =
    matchedPreset?.trace || container.getAttribute("data-trace") || DEFAULT_CACHE_TRACE;
  const cacheHref = resolveToolHref(container, "data-cache-href", "cache-lab/");

  const traceInput = el("textarea", { class: "lw-textarea", rows: 2 });
  traceInput.value = initialTrace;

  const mapSel = el(
    "select",
    { class: "lw-select" },
    el("option", { value: "4x1", text: s.cacheMapDirect }),
    el("option", { value: "2x2", text: s.cacheMap2Way }),
    el("option", { value: "1x4", text: s.cacheMapFull }),
  );
  const policySel = el(
    "select",
    { class: "lw-select" },
    el("option", { value: "lru", text: "LRU" }),
    el("option", { value: "fifo", text: "FIFO" }),
  );
  const blockSel = el(
    "select",
    { class: "lw-select" },
    el("option", { value: "1", text: `1 ${s.wordsUnit}` }),
    el("option", { value: "2", text: `2 ${s.wordsUnit}` }),
    el("option", { value: "4", text: `4 ${s.wordsUnit}`, selected: true }),
  );

  if (container.getAttribute("data-map")) mapSel.value = container.getAttribute("data-map");
  if (container.getAttribute("data-policy")) policySel.value = container.getAttribute("data-policy");
  if (container.getAttribute("data-block")) blockSel.value = container.getAttribute("data-block");

  const errEl = el("div", { class: "lw-err", hidden: true });
  const hitOut = el("span", { class: "lw-metric-v" });
  const amatOut = el("span", { class: "lw-metric-v" });
  const ramOut = el("span", { class: "lw-metric-v" });
  const c3Out = el("span", { class: "lw-metric-v", style: "font-size:.82rem" });
  const pillsWrap = el("div", { class: "lw-pills" });

  function run() {
    const [numSets, ways] = mapSel.value.split("x").map(Number);
    const wordsPerBlock = Number(blockSel.value);
    const replacementPolicy = policySel.value;
    const normalized = traceInput.value
      .split(/\r?\n/)
      .flatMap((line) => (line.trim().startsWith(";") || line.trim().startsWith("#") || line.trim().startsWith("//") ? [line] : line.split(",")))
      .map((line) => line.trim())
      .filter(Boolean)
      .join("\n");

    try {
      const res = runAddressTrace(
        normalized,
        {
          numSets,
          ways,
          wordsPerBlock,
          replacementPolicy,
          writePolicy: container.getAttribute("data-write") || "write_through",
          missPenalty: 4,
          lang,
        },
        lang,
      );
      errEl.hidden = true;
      hitOut.textContent = `${res.summary.hitRate}% (${res.summary.hits}/${res.summary.accesses})`;
      amatOut.textContent = String(res.summary.amat);
      ramOut.textContent = `${res.summary.ramTraffic} ${s.wordsUnit}`;
      c3Out.textContent =
        `${s.cacheCompulsory}:${res.summary.misses3c.compulsory} ` +
        `${s.cacheCapacity}:${res.summary.misses3c.capacity} ` +
        `${s.cacheConflict}:${res.summary.misses3c.conflict}`;

      const nodes = res.events.slice(0, 48).map((ev) => {
        const isHit = ev.result === "HIT";
        const catShort =
          ev.missCategory === "COMPULSORY"
            ? "Comp"
            : ev.missCategory === "CAPACITY"
              ? "Cap"
              : ev.missCategory === "CONFLICT"
                ? "Conf"
                : "";
        return el("span", {
          class: `lw-badge ${isHit ? "lw-badge-hit" : "lw-badge-miss"}`,
          text: `${ev.type[0]} ${ev.addressHex}: ${ev.result}${catShort ? ` (${catShort})` : ""}`,
        });
      });
      pillsWrap.replaceChildren(...nodes);
    } catch (err) {
      errEl.textContent = err.message || String(err);
      errEl.hidden = false;
    }
  }

  const runBtn = el("button", { type: "button", class: "lw-btn lw-btn-primary", text: s.cacheRun, onClick: run });
  const labLink = el("a", { class: "lw-btn", href: cacheHref, text: s.cacheOpenLab });
  mapSel.addEventListener("change", run);
  policySel.addEventListener("change", run);
  blockSel.addEventListener("change", run);

  const card = el(
    "div",
    { class: "lw-card" },
    el("label", { class: "lw-field" }, s.cacheTraceLabel, traceInput),
    el(
      "div",
      { class: "lw-row lw-row-between", style: "margin-top:.55rem" },
      el(
        "div",
        { class: "lw-row" },
        el("label", { class: "lw-field" }, s.cacheMapLabel, mapSel),
        el("label", { class: "lw-field" }, s.cachePolicyLabel, policySel),
        el("label", { class: "lw-field" }, s.cacheBlockLabel, blockSel),
      ),
      el("div", { class: "lw-row" }, runBtn, labLink),
    ),
    errEl,
    el(
      "div",
      { class: "lw-metrics" },
      metricBox(s.cacheHitRate, hitOut),
      metricBox(s.cacheAmat, amatOut),
      metricBox(s.cacheTraffic, ramOut),
      metricBox("3Cs", c3Out),
    ),
    pillsWrap,
  );

  container.replaceChildren(card);
  run();
}

/* ---------------- Widget E: Track Progress (localStorage) ---------------- */
function readProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return { completed: {} };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && parsed.completed && typeof parsed.completed === "object") {
      return parsed;
    }
  } catch {
    // Ignore storage errors.
  }
  return { completed: {} };
}

function writeProgress(state) {
  try {
    localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({ completed: state.completed, updatedAt: new Date().toISOString() }),
    );
  } catch {
    // Ignore storage errors.
  }
}

function mountTrackProgress(container, lang) {
  const s = STRINGS[lang];
  const singleChapter = container.getAttribute("data-chapter-id");
  const chapterListAttr = container.getAttribute("data-chapters");
  const itemNodes = [...container.querySelectorAll("[data-chapter-id]")];

  // Mode 1: Single chapter completion button embedded inside a chapter page.
  if (singleChapter && itemNodes.length === 0) {
    const btn = el("button", { type: "button", class: "lw-btn" });
    function syncSingle() {
      const done = Boolean(readProgress().completed[singleChapter]);
      btn.textContent = done ? s.progressDone : s.progressMark;
      btn.classList.toggle("lw-btn-primary", done);
      btn.setAttribute("aria-pressed", done ? "true" : "false");
    }
    btn.addEventListener("click", () => {
      const state = readProgress();
      if (state.completed[singleChapter]) delete state.completed[singleChapter];
      else state.completed[singleChapter] = true;
      writeProgress(state);
      syncSingle();
    });
    container.appendChild(btn);
    syncSingle();
    return;
  }

  // Mode 2: Progress tracker wrapping chapter items (or explicit data-chapters list).
  const ids =
    itemNodes.length > 0
      ? [...new Set(itemNodes.map((n) => n.getAttribute("data-chapter-id")).filter(Boolean))]
      : (chapterListAttr || "")
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean);

  const labelEl = el("span", { class: "lw-mono", style: "font-size:.82rem;font-weight:600" });
  const fillEl = el("div", { class: "lw-progress-fill", style: "width:0%" });
  const barTrack = el("div", { class: "lw-progress-track", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(ids.length || 1) }, fillEl);
  const resetBtn = el("button", { type: "button", class: "lw-btn", text: s.progressReset });

  function render() {
    const state = readProgress();
    let doneCount = 0;
    for (const id of ids) {
      if (state.completed[id]) doneCount += 1;
    }
    const pct = ids.length > 0 ? Math.round((doneCount / ids.length) * 100) : 0;
    fillEl.style.width = `${pct}%`;
    barTrack.setAttribute("aria-valuenow", String(doneCount));
    labelEl.textContent = s.progressSummary(doneCount, ids.length);

    for (const node of itemNodes) {
      const id = node.getAttribute("data-chapter-id");
      const done = Boolean(state.completed[id]);
      node.classList.toggle("is-done", done);
      const toggle = node.querySelector("input[type='checkbox']");
      if (toggle) toggle.checked = done;
      if (node.tagName === "BUTTON") {
        node.setAttribute("aria-pressed", done ? "true" : "false");
      }
    }
  }

  for (const node of itemNodes) {
    const id = node.getAttribute("data-chapter-id");
    const toggle = node.querySelector("input[type='checkbox']");
    if (toggle) {
      toggle.addEventListener("change", () => {
        const state = readProgress();
        if (toggle.checked) state.completed[id] = true;
        else delete state.completed[id];
        writeProgress(state);
        render();
      });
    } else if (node.tagName === "BUTTON") {
      node.addEventListener("click", () => {
        const state = readProgress();
        if (state.completed[id]) delete state.completed[id];
        else state.completed[id] = true;
        writeProgress(state);
        render();
      });
    }
  }

  resetBtn.addEventListener("click", () => {
    writeProgress({ completed: {} });
    render();
  });

  const bar = el("div", { class: "lw-row lw-row-between", style: "margin-bottom:.75rem" }, barTrack, labelEl, resetBtn);
  container.prepend(bar);
  render();
}

/* ---------------- Widget F: Filter List ---------------- */
function mountFilterList(container, lang) {
  const s = STRINGS[lang];
  const searchInput = container.querySelector("[data-filter-search]");
  const buttons = [...container.querySelectorAll("[data-filter-btn]")];
  const items = [...container.querySelectorAll("[data-filter-item]")];
  const countEl = container.querySelector("[data-filter-count]");
  const emptyEl = container.querySelector("[data-filter-empty]");

  const activeByGroup = new Map();
  for (const btn of buttons) {
    const group = btn.getAttribute("data-filter-group") || "default";
    if (!activeByGroup.has(group)) {
      activeByGroup.set(group, "all");
    }
    if (btn.getAttribute("aria-pressed") === "true" || btn.classList.contains("is-active")) {
      activeByGroup.set(group, (btn.getAttribute("data-filter-value") || "all").toLowerCase());
    }
  }

  function apply() {
    const q = normalizeSearch(searchInput ? searchInput.value : "");
    let shown = 0;

    for (const item of items) {
      let ok = true;
      for (const [group, val] of activeByGroup.entries()) {
        if (val === "all") continue;
        const itemAttr =
          group === "default"
            ? item.getAttribute("data-category") || item.getAttribute("data-topic") || ""
            : item.getAttribute(`data-${group}`) || "";
        const tokens = itemAttr.toLowerCase().split(/[\s,]+/).filter(Boolean);
        if (!tokens.includes(val)) {
          ok = false;
          break;
        }
      }
      if (ok && q) {
        const hay = normalizeSearch(item.textContent);
        if (!hay.includes(q)) ok = false;
      }
      item.hidden = !ok;
      item.style.display = ok ? "" : "none";
      if (ok) shown += 1;
    }

    if (countEl) countEl.textContent = s.filterShowing(shown, items.length);
    if (emptyEl) emptyEl.hidden = shown > 0;
  }

  if (searchInput) {
    searchInput.addEventListener("input", apply);
  }

  for (const btn of buttons) {
    btn.addEventListener("click", () => {
      const group = btn.getAttribute("data-filter-group") || "default";
      const val = (btn.getAttribute("data-filter-value") || "all").toLowerCase();
      activeByGroup.set(group, val);
      for (const other of buttons) {
        if ((other.getAttribute("data-filter-group") || "default") === group) {
          const isMatch = other === btn;
          other.classList.toggle("is-active", isMatch);
          other.setAttribute("aria-pressed", isMatch ? "true" : "false");
        }
      }
      apply();
    });
  }

  apply();
}

/* ---------------- Widget G: Quick Quiz ---------------- */
function mountQuickQuiz(container, lang) {
  const s = STRINGS[lang];
  const dataScript = container.querySelector("script.quiz-data");
  if (!dataScript) return;

  let questions;
  try {
    questions = JSON.parse(dataScript.textContent || "[]");
  } catch {
    return;
  }
  if (!Array.isArray(questions) || questions.length === 0) return;

  const scoreEl = el("span", { class: "lw-badge lw-badge-info" });
  const resetBtn = el("button", { type: "button", class: "lw-btn", text: s.quizReset });
  const listWrap = el("div");
  const answers = new Map();

  function render() {
    let correct = 0;
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const expected = q.answerIndex ?? q.answer ?? 0;
      if (answers.get(i) === expected) correct += 1;
    }
    scoreEl.textContent = s.quizScore(correct, questions.length);

    const qNodes = questions.map((q, qIdx) => {
      const expected = q.answerIndex ?? q.answer ?? 0;
      const chosen = answers.get(qIdx);
      const answered = chosen !== undefined;

      const optBtns = (q.options || []).map((optText, oIdx) => {
        let cls = "lw-quiz-opt";
        if (answered) {
          if (oIdx === expected) cls += " is-correct";
          else if (oIdx === chosen) cls += " is-wrong";
        }
        return el("button", {
          type: "button",
          class: cls,
          disabled: answered,
          text: optText,
          onClick: () => {
            answers.set(qIdx, oIdx);
            render();
          },
        });
      });

      const expBox = answered
        ? el(
            "div",
            { class: "lw-quiz-exp" },
            el("strong", { text: `${chosen === expected ? s.quizCorrect : s.quizWrong} ` }),
            q.explanation || "",
          )
        : null;

      return el(
        "div",
        { class: "lw-quiz-q" },
        el("div", { style: "font-weight:600;font-size:.92rem", text: `${qIdx + 1}. ${q.question}` }),
        el("div", { class: "lw-quiz-opts" }, ...optBtns),
        expBox,
      );
    });

    listWrap.replaceChildren(...qNodes);
  }

  resetBtn.addEventListener("click", () => {
    answers.clear();
    render();
  });

  const card = el(
    "div",
    { class: "lw-card" },
    el("div", { class: "lw-row lw-row-between", style: "margin-bottom:.4rem" }, scoreEl, resetBtn),
    listWrap,
  );

  // Preserve the embedded <script class="quiz-data"> while rendering the UI sibling.
  const oldUi = container.querySelector(".lw-card");
  if (oldUi) oldUi.remove();
  container.appendChild(card);
  render();
}

const REGISTRY = {
  "twos-complement": mountTwosComplement,
  ieee754: mountIeee754,
  "mic1-stepper": mountMic1Stepper,
  "cache-mini": mountCacheMini,
  "track-progress": mountTrackProgress,
  "filter-list": mountFilterList,
  "quick-quiz": mountQuickQuiz,
};

/**
 * Scans `root` for `[data-widget]` elements and initializes each supported interactive widget.
 * @param {ParentNode} [root=document]
 */
export function initLiveWidgets(root = document) {
  if (!root || typeof root.querySelectorAll !== "function") return;
  const nodes = [...root.querySelectorAll("[data-widget]")];
  if (nodes.length === 0) return;

  ensureWidgetStyles();
  const lang = getLang();

  for (const node of nodes) {
    if (node.dataset.widgetReady === "1") continue;
    const type = node.getAttribute("data-widget");
    const mounter = REGISTRY[type];
    if (!mounter) continue;
    node.dataset.widgetReady = "1";
    mounter(node, lang);
  }
}
