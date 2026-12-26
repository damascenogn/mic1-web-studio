import {
  convert16Bit,
  computeAlu16,
  decodeIeee754,
  encodeIeee754FromBits,
} from "../engine/converter.js";
import { escHTML } from "./cache-lab.js";

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = String(val ?? "");
}

function normalizeBits16(conv) {
  if (typeof conv?.bin === "string") {
    const clean = conv.bin.replace(/[^01]/g, "").padStart(16, "0").slice(-16);
    return clean;
  }
  const u16 = Number(conv?.u16 ?? 0) & 0xffff;
  return u16.toString(2).padStart(16, "0");
}

function formatGroupedBin16(bin16) {
  return bin16.match(/.{1,4}/g)?.join(" ") || bin16;
}

function renderBitsStrip(stripEl, u16, onToggleBit) {
  if (!stripEl) return;
  const bin16 = (u16 & 0xffff).toString(2).padStart(16, "0");
  const buttons = [];
  for (let i = 0; i < 16; i++) {
    const bitPos = 15 - i;
    const bitVal = bin16[i];
    const isSign = bitPos === 15;
    const groupEnd = i % 4 === 3 && i !== 15 ? " nibble-gap" : "";
    buttons.push(
      `<button type="button" class="bit-btn ${bitVal === "1" ? "bit-on" : "bit-off"} ${isSign ? "bit-sign" : ""}${groupEnd}" data-bit="${bitPos}" aria-pressed="${bitVal === "1"}" aria-label="Bit ${bitPos}: ${bitVal}" title="Bit ${bitPos}">
        <span class="bit-val">${bitVal}</span>
        <span class="bit-idx">${bitPos}</span>
      </button>`
    );
  }
  stripEl.innerHTML = buttons.join("");

  stripEl.querySelectorAll(".bit-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const bit = parseInt(btn.getAttribute("data-bit"), 10);
      if (!Number.isNaN(bit)) onToggleBit(bit);
    });
  });
}

function renderIeeeVisual(visualEl, bits32) {
  if (!visualEl) return;
  const clean = String(bits32 || "").replace(/[^01]/g, "").padStart(32, "0").slice(-32);
  const spans = [];
  for (let i = 0; i < 32; i++) {
    const cls = i === 0 ? "ieee-bit ieee-bit-sign" : i < 9 ? "ieee-bit ieee-bit-exp" : "ieee-bit ieee-bit-mant";
    const sep = i === 0 || i === 8 ? " ieee-sep" : "";
    spans.push(`<span class="${cls}${sep}" title="Bit ${31 - i}">${clean[i]}</span>`);
  }
  visualEl.innerHTML = spans.join("");
}

/**
 * Initializes the 16-bit two's complement converter, 16-bit ALU simulator,
 * and IEEE-754 32-bit float inspector inside #view-converter.
 */
export function initConverterUI({ t }) {
  const view = document.getElementById("view-converter");
  if (!view) return { refreshLanguage() {} };

  const decEl = document.getElementById("conv-dec");
  const u16El = document.getElementById("conv-u16");
  const hexEl = document.getElementById("conv-hex");
  const octEl = document.getElementById("conv-oct");
  const stripEl = document.getElementById("conv-bits-strip");
  const onesEl = document.getElementById("conv-ones");
  const twosEl = document.getElementById("conv-twos");
  const twosStepsEl = document.getElementById("conv-twos-steps");

  const aluAEl = document.getElementById("alu-a");
  const aluBEl = document.getElementById("alu-b");
  const aluOpEl = document.getElementById("alu-op");

  const ieeeInputEl = document.getElementById("ieee-input");
  const ieeeBitsInputEl = document.getElementById("ieee-bits-input");
  const ieeeVisualEl = document.getElementById("ieee-bits-visual");

  let currentU16 = 0;

  function applyConversionResult(conv, skipField = null) {
    if (!conv || conv.ok === false || conv.error) return;
    const u16 = Number(conv.u16 ?? 0) & 0xffff;
    currentU16 = u16;
    const s16 = conv.s16 ?? (u16 >= 0x8000 ? u16 - 0x10000 : u16);
    const bin16 = normalizeBits16(conv);
    const hexStr = conv.hex || "0x" + u16.toString(16).toUpperCase().padStart(4, "0");
    const octStr = conv.oct ? String(conv.oct).replace(/^0o/i, "") : u16.toString(8);

    if (decEl && skipField !== "dec") decEl.value = String(s16);
    if (u16El && skipField !== "u16") u16El.value = String(u16);
    if (hexEl && skipField !== "hex") hexEl.value = hexStr;
    if (octEl && skipField !== "oct") octEl.value = octStr;

    const onesVal = (~u16) & 0xffff;
    const twosVal = (onesVal + 1) & 0xffff;
    const onesStr = conv.onesComplementBin || formatGroupedBin16(onesVal.toString(2).padStart(16, "0"));
    const twosStr = conv.twosComplementBin || formatGroupedBin16(twosVal.toString(2).padStart(16, "0"));

    if (onesEl) onesEl.textContent = onesStr;
    if (twosEl) {
      const twosS16 = twosVal >= 0x8000 ? twosVal - 0x10000 : twosVal;
      twosEl.textContent = s16 < 0 ? `${twosStr} (${s16})` : `${twosStr} (-x: ${twosS16})`;
    }

    if (twosStepsEl) {
      const steps = Array.isArray(conv.twosSteps) ? conv.twosSteps : [];
      if (steps.length) {
        twosStepsEl.innerHTML = steps.map((st) => `<div>${escHTML(st)}</div>`).join("");
      } else {
        twosStepsEl.innerHTML = `<div>${escHTML(formatGroupedBin16(bin16))} (${escHTML(s16)})</div>`;
      }
    }

    renderBitsStrip(stripEl, u16, (bit) => {
      const toggled = (currentU16 ^ (1 << bit)) & 0xffff;
      const res = convert16Bit(String(toggled), "u16");
      applyConversionResult(res.ok !== false ? res : { ok: true, u16: toggled }, null);
    });
  }

  function handleBaseInput(inputEl, baseName) {
    if (!inputEl) return;
    const raw = inputEl.value.trim();
    if (!raw || raw === "-" || raw === "0x" || raw === "0X") return;
    const res = convert16Bit(raw, baseName);
    if (!res || res.ok === false) {
      inputEl.classList.add("input-invalid");
      inputEl.setAttribute("aria-invalid", "true");
      inputEl.title = res?.error || t("conv.invalidInput", { base: baseName });
      return;
    }
    inputEl.classList.remove("input-invalid");
    inputEl.removeAttribute("aria-invalid");
    inputEl.removeAttribute("title");
    applyConversionResult(res, baseName);
  }

  decEl?.addEventListener("input", () => handleBaseInput(decEl, "dec"));
  u16El?.addEventListener("input", () => handleBaseInput(u16El, "u16"));
  hexEl?.addEventListener("input", () => handleBaseInput(hexEl, "hex"));
  octEl?.addEventListener("input", () => handleBaseInput(octEl, "oct"));

  function updateAlu() {
    if (!aluAEl || !aluBEl || !aluOpEl) return;
    const aVal = parseInt(aluAEl.value, 10);
    const bVal = parseInt(aluBEl.value, 10);
    const op = aluOpEl.value || "add";
    if (Number.isNaN(aVal) || Number.isNaN(bVal)) return;

    try {
      const res = computeAlu16(aVal, bVal, op);
      const u16 = Number(res?.u16 ?? 0) & 0xffff;
      const s16 = res?.s16 ?? (u16 >= 0x8000 ? u16 - 0x10000 : u16);
      const hex = res?.hex || "0x" + u16.toString(16).toUpperCase().padStart(4, "0");
      const bin = formatGroupedBin16(
        String(res?.bin || u16.toString(2).padStart(16, "0")).replace(/[^01]/g, "").padStart(16, "0")
      );

      setText("alu-res-s16", `${s16} (U16: ${u16})`);
      setText("alu-res-hex", hex);
      setText("alu-res-bin", bin);

      const flagsEl = document.getElementById("alu-flags");
      if (flagsEl) {
        const flags = res?.flags || {};
        const n = Boolean(flags.N);
        const z = Boolean(flags.Z);
        const c = Boolean(flags.C);
        const v = Boolean(flags.V);
        flagsEl.innerHTML = [
          ["N", n],
          ["Z", z],
          ["C", c],
          ["V", v],
        ]
          .map(
            ([label, on]) =>
              `<span class="flag-chip ${on ? "flag-on" : "flag-off"}">${label}=${on ? 1 : 0}</span>`
          )
          .join("");
      }
    } catch (err) {
      setText("alu-res-s16", err?.message || "ERR");
    }
  }

  aluAEl?.addEventListener("input", updateAlu);
  aluBEl?.addEventListener("input", updateAlu);
  aluOpEl?.addEventListener("change", updateAlu);

  function renderIeeeInfo(info, skipField = null) {
    if (!info || info.ok === false) return;
    const bits = String(info.bits32 || "").replace(/[^01]/g, "").padStart(32, "0").slice(-32);
    if (ieeeInputEl && skipField !== "value") {
      const v = info.actualValue;
      ieeeInputEl.value = Object.is(v, -0) ? "-0" : v !== undefined ? String(v) : "";
    }
    if (ieeeBitsInputEl && skipField !== "bits") {
      ieeeBitsInputEl.value = info.hex || bits;
    }

    const signBit = info.sign ?? Number(bits[0]);
    const expBits = info.expBits ?? bits.slice(1, 9);
    const mantBits = info.mantissaBits ?? bits.slice(9, 32);
    const expRaw = parseInt(expBits, 2);
    const expText =
      info.expUnbiased === null || info.expUnbiased === undefined
        ? `${expBits} (raw ${expRaw})`
        : `${expBits} (raw ${expRaw}, E=${info.expUnbiased})`;

    setText("ieee-sign", `${signBit} (${signBit === 1 ? "-" : "+"})`);
    setText("ieee-exp", expText);
    setText("ieee-mantissa", mantBits);
    setText("ieee-hex", info.hex || "0x" + (parseInt(bits, 2) >>> 0).toString(16).toUpperCase().padStart(8, "0"));
    setText("ieee-class", info.classification || "Normal");
    setText("ieee-formula", info.formula || `(-1)^${signBit}`);
    renderIeeeVisual(ieeeVisualEl, bits);
  }

  function updateIeeeFromValue() {
    if (!ieeeInputEl) return;
    const raw = ieeeInputEl.value.trim();
    if (!raw) return;
    const info = decodeIeee754(raw);
    if (!info || info.ok === false) {
      ieeeInputEl.classList.add("input-invalid");
      ieeeInputEl.setAttribute("aria-invalid", "true");
      ieeeInputEl.title = info?.error || "";
      return;
    }
    ieeeInputEl.classList.remove("input-invalid");
    ieeeInputEl.removeAttribute("aria-invalid");
    ieeeInputEl.removeAttribute("title");
    renderIeeeInfo(info, "value");
  }

  function normalizeToBits32(raw) {
    const cleaned = String(raw || "").trim().replace(/[\s_]+/g, "");
    if (/^0[xX][0-9a-fA-F]{1,8}$/.test(cleaned)) {
      const u32 = parseInt(cleaned.slice(2), 16) >>> 0;
      return u32.toString(2).padStart(32, "0");
    }
    if (/^[01]{32}$/.test(cleaned)) {
      return cleaned;
    }
    if (/^[0-9a-fA-F]{8}$/.test(cleaned) && /[a-fA-F2-9]/.test(cleaned)) {
      const u32 = parseInt(cleaned, 16) >>> 0;
      return u32.toString(2).padStart(32, "0");
    }
    return cleaned;
  }

  function updateIeeeFromBits() {
    if (!ieeeBitsInputEl) return;
    const raw = ieeeBitsInputEl.value.trim();
    if (!raw) return;
    const bits32 = normalizeToBits32(raw);
    const info = encodeIeee754FromBits(bits32);
    if (!info || info.ok === false) {
      ieeeBitsInputEl.classList.add("input-invalid");
      ieeeBitsInputEl.setAttribute("aria-invalid", "true");
      ieeeBitsInputEl.title = info?.error || "";
      return;
    }
    ieeeBitsInputEl.classList.remove("input-invalid");
    ieeeBitsInputEl.removeAttribute("aria-invalid");
    ieeeBitsInputEl.removeAttribute("title");
    renderIeeeInfo(info, "bits");
  }

  ieeeInputEl?.addEventListener("input", updateIeeeFromValue);
  ieeeBitsInputEl?.addEventListener("input", updateIeeeFromBits);

  // Initial defaults
  const initial = convert16Bit(decEl?.value?.trim() || "42", "dec");
  applyConversionResult(initial.ok !== false ? initial : { ok: true, u16: 42 }, null);
  updateAlu();

  if (ieeeInputEl && !ieeeInputEl.value.trim()) {
    ieeeInputEl.value = "-12.75";
  }
  updateIeeeFromValue();

  return {
    refreshLanguage() {
      updateAlu();
      void t;
    },
  };
}
