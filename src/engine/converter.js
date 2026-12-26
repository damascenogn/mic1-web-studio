/**
 * 16-bit Number Systems Converter, 16-bit ALU Lab, and IEEE-754 (32-bit float)
 * Encoder/Decoder using standard big-endian DataView.
 */

import { toU16, toS16, toBin16, toHex16 } from "./constants.js";

const VALID_ALU_OPS = new Set([
  "add",
  "sub",
  "and",
  "or",
  "xor",
  "not_a",
  "shl",
  "shr_arith",
  "shr_logic",
]);

/**
 * Converts a 16-bit value from the specified base into multiple representations.
 * @param {string|number} input
 * @param {"dec"|"u16"|"hex"|"oct"|"bin"} [base="dec"]
 */
export function convert16Bit(input, base = "dec") {
  const raw = String(input ?? "").trim();
  const mode = String(base ?? "").trim().toLowerCase();

  if (!raw) {
    return { ok: false, error: "Input value is empty." };
  }

  let num;
  if (mode === "dec") {
    if (!/^[+-]?\d+$/.test(raw)) {
      return { ok: false, error: `Invalid signed decimal integer: '${raw}'.` };
    }
    num = parseInt(raw, 10);
    if (num < -32768 || num > 32767) {
      return { ok: false, error: `Signed 16-bit decimal out of range (-32768..32767): ${num}.` };
    }
  } else if (mode === "u16") {
    if (!/^\+?\d+$/.test(raw)) {
      return { ok: false, error: `Invalid unsigned decimal integer: '${raw}'.` };
    }
    num = parseInt(raw, 10);
    if (num < 0 || num > 65535) {
      return { ok: false, error: `Unsigned 16-bit decimal out of range (0..65535): ${num}.` };
    }
  } else if (mode === "hex") {
    const cleaned = raw.replace(/[\s_]+/g, "");
    const match = cleaned.match(/^(?:0[xX])?([0-9a-fA-F]+)$/);
    if (!match) {
      return { ok: false, error: `Invalid hexadecimal value: '${raw}'.` };
    }
    num = parseInt(match[1], 16);
    if (num < 0 || num > 65535) {
      return { ok: false, error: `Hex value exceeds 16 bits (0x0000..0xFFFF): '${raw}'.` };
    }
  } else if (mode === "oct") {
    const cleaned = raw.replace(/[\s_]+/g, "");
    const match = cleaned.match(/^(?:0[oO])?([0-7]+)$/);
    if (!match) {
      return { ok: false, error: `Invalid octal value: '${raw}'.` };
    }
    num = parseInt(match[1], 8);
    if (num < 0 || num > 65535) {
      return { ok: false, error: `Octal value exceeds 16 bits (0..177777): '${raw}'.` };
    }
  } else if (mode === "bin") {
    const cleaned = raw.replace(/[\s_]+/g, "");
    const match = cleaned.match(/^(?:0[bB])?([01]+)$/);
    if (!match) {
      return { ok: false, error: `Invalid binary value: '${raw}'.` };
    }
    if (match[1].length > 16) {
      return { ok: false, error: `Binary value exceeds 16 bits (${match[1].length} bits).` };
    }
    num = parseInt(match[1], 2);
  } else {
    return { ok: false, error: `Unsupported base: '${base}'.` };
  }

  const u16 = toU16(num);
  const s16 = toS16(u16);
  const binRaw = u16.toString(2).padStart(16, "0");
  const bin = toBin16(u16);
  const hex = toHex16(u16);
  const oct = `0o${u16.toString(8).padStart(6, "0")}`;

  let onesComplementBin;
  let twosComplementBin;
  let twosSteps;

  if (s16 < 0) {
    const absVal = Math.abs(s16);
    const absBin = toBin16(absVal);
    onesComplementBin = toBin16(~absVal);
    twosComplementBin = bin;
    twosSteps = [
      `1. |${s16}| = ${absVal} → ${absBin}`,
      `2. Invert all bits (1's complement): ${onesComplementBin}`,
      `3. Add +1 (2's complement): ${twosComplementBin} (${hex})`,
    ];
  } else {
    onesComplementBin = bin;
    twosComplementBin = bin;
    twosSteps = [
      `1. Non-negative value (${s16}): sign bit (MSB) = 0`,
      `2. Direct 16-bit binary: ${bin} (${hex})`,
    ];
  }

  return {
    ok: true,
    u16,
    s16,
    bin,
    binRaw,
    hex,
    oct,
    onesComplementBin,
    twosComplementBin,
    twosSteps,
  };
}

/**
 * Computes a 16-bit ALU operation and returns result plus N, Z, C, V flags.
 * @param {number} aS16
 * @param {number} bS16
 * @param {"add"|"sub"|"and"|"or"|"xor"|"not_a"|"shl"|"shr_arith"|"shr_logic"} op
 */
export function computeAlu16(aS16, bS16, op) {
  const normalizedOp = String(op ?? "").trim().toLowerCase();
  if (!VALID_ALU_OPS.has(normalizedOp)) {
    throw new Error(`Unsupported ALU operation: '${op}'.`);
  }

  const aU = toU16(Number(aS16));
  const bU = toU16(Number(bS16));
  const aS = toS16(aU);
  const bS = toS16(bU);

  let u16 = 0;
  let C = 0;
  let V = 0;

  switch (normalizedOp) {
    case "add": {
      const sum = aU + bU;
      u16 = toU16(sum);
      const sRes = toS16(u16);
      C = sum > 0xffff ? 1 : 0;
      V = (aS >= 0 && bS >= 0 && sRes < 0) || (aS < 0 && bS < 0 && sRes >= 0) ? 1 : 0;
      break;
    }
    case "sub": {
      u16 = toU16(aU - bU);
      const sRes = toS16(u16);
      C = aU < bU ? 1 : 0; // Borrow flag
      V = (aS >= 0 && bS < 0 && sRes < 0) || (aS < 0 && bS >= 0 && sRes >= 0) ? 1 : 0;
      break;
    }
    case "and":
      u16 = aU & bU;
      break;
    case "or":
      u16 = aU | bU;
      break;
    case "xor":
      u16 = aU ^ bU;
      break;
    case "not_a":
      u16 = toU16(~aU);
      break;
    case "shl":
      C = aU & 0x8000 ? 1 : 0;
      u16 = toU16(aU << 1);
      V = (aU ^ u16) & 0x8000 ? 1 : 0;
      break;
    case "shr_arith":
      C = aU & 1;
      u16 = toU16((aU >>> 1) | (aU & 0x8000));
      break;
    case "shr_logic":
      C = aU & 1;
      u16 = toU16(aU >>> 1);
      break;
    default:
      break;
  }

  const s16 = toS16(u16);
  const N = u16 & 0x8000 ? 1 : 0;
  const Z = u16 === 0 ? 1 : 0;

  return {
    u16,
    s16,
    hex: toHex16(u16),
    bin: toBin16(u16),
    flags: { N, Z, C, V },
  };
}

function formatIeee754Uint32(raw) {
  const unsigned = raw >>> 0;
  const buf = new ArrayBuffer(4);
  const view = new DataView(buf);
  view.setUint32(0, unsigned, false);
  const actualValue = view.getFloat32(0, false);

  const bits32 = unsigned.toString(2).padStart(32, "0");
  const sign = (unsigned >>> 31) & 1;
  const expBits = bits32.slice(1, 9);
  const expRaw = (unsigned >>> 23) & 0xff;
  const mantissaBits = bits32.slice(9);
  const mantissaRaw = unsigned & 0x7fffff;
  const hex = `0x${unsigned.toString(16).toUpperCase().padStart(8, "0")}`;

  let expUnbiased;
  let classification;
  let formula;

  if (expRaw === 0xff && mantissaRaw !== 0) {
    expUnbiased = null;
    classification = "NaN";
    formula = "Exponent = 255, Mantissa ≠ 0 → NaN";
  } else if (expRaw === 0xff && mantissaRaw === 0) {
    expUnbiased = null;
    classification = sign ? "-Infinity" : "+Infinity";
    formula = sign
      ? "Exponent = 255, Mantissa = 0 → -∞"
      : "Exponent = 255, Mantissa = 0 → +∞";
  } else if (expRaw === 0 && mantissaRaw === 0) {
    expUnbiased = -126;
    classification = sign ? "-0" : "+0";
    formula = `(-1)^${sign} × 0.0 = ${sign ? "-0" : "+0"}`;
  } else if (expRaw === 0) {
    expUnbiased = -126;
    classification = "Subnormal";
    const frac = mantissaRaw / 2 ** 23;
    formula = `(-1)^${sign} × (0 + ${frac.toPrecision(6)}) × 2^(-126)`;
  } else {
    expUnbiased = expRaw - 127;
    classification = "Normal";
    const frac = mantissaRaw / 2 ** 23;
    formula = `(-1)^${sign} × (1 + ${frac.toPrecision(6)}) × 2^(${expUnbiased})`;
  }

  return {
    ok: true,
    bits32,
    sign,
    expBits,
    expUnbiased,
    mantissaBits,
    hex,
    classification,
    formula,
    actualValue,
  };
}

/**
 * Converts a JS number or numeric string to its IEEE-754 32-bit float breakdown.
 * @param {number|string} value
 */
export function decodeIeee754(value) {
  let num;
  if (typeof value === "number") {
    num = value;
  } else {
    const trimmed = String(value ?? "").trim();
    if (!trimmed) {
      return { ok: false, error: "Floating-point input is empty." };
    }
    const lower = trimmed.toLowerCase();
    if (lower === "nan") {
      num = NaN;
    } else if (lower === "infinity" || lower === "+infinity" || lower === "inf" || lower === "+inf") {
      num = Infinity;
    } else if (lower === "-infinity" || lower === "-inf") {
      num = -Infinity;
    } else {
      num = Number(trimmed);
      if (Number.isNaN(num)) {
        return { ok: false, error: `Invalid floating-point number: '${trimmed}'.` };
      }
    }
  }

  const buf = new ArrayBuffer(4);
  const view = new DataView(buf);
  view.setFloat32(0, num, false); // Big-endian IEEE-754
  const raw = view.getUint32(0, false);
  return formatIeee754Uint32(raw);
}

/**
 * Decodes a 32-bit binary string into its IEEE-754 single-precision breakdown.
 * @param {string} bits32Str
 */
export function encodeIeee754FromBits(bits32Str) {
  const cleaned = String(bits32Str ?? "").replace(/[\s_]+/g, "");
  if (!/^[01]{32}$/.test(cleaned)) {
    return {
      ok: false,
      error: `Expected exactly 32 binary digits (0/1), got ${cleaned.length}.`,
    };
  }
  const raw = parseInt(cleaned, 2) >>> 0;
  return formatIeee754Uint32(raw);
}
