/**
 * Two-pass MAC-1 Assembler and Disassembler (bilingual PT/EN diagnostics).
 *
 * Supports all 23 canonical MAC-1 macroinstructions, the HALT pseudo-instruction
 * (JUMP to self), ORG (including pending labels), EQU (forbidding shadowing of
 * mnemonics/directives), DATA/.WORD/WORD comma-separated lists, .BLOCK/RESW
 * zero-filled reservations, decimal/hex/binary/octal literals, and ; // # comments.
 */

import { toU16, toBin16, toHex16, toHex12, normalizeLang } from "./constants.js";

export const OPCODES_12BIT = Object.freeze({
  LODD: 0x0000,
  STOD: 0x1000,
  ADDD: 0x2000,
  SUBD: 0x3000,
  JPOS: 0x4000,
  JZER: 0x5000,
  JUMP: 0x6000,
  LOCO: 0x7000,
  LODL: 0x8000,
  STOL: 0x9000,
  ADDL: 0xa000,
  SUBL: 0xb000,
  JNEG: 0xc000,
  JNZE: 0xd000,
  CALL: 0xe000,
});

export const OPCODES_NO_OPERAND = Object.freeze({
  PSHI: 0xf000,
  POPI: 0xf200,
  PUSH: 0xf400,
  POP: 0xf600,
  RETN: 0xf800,
  SWAP: 0xfa00,
});

export const OPCODES_8BIT = Object.freeze({
  INSP: 0xfc00,
  DESP: 0xfe00,
});

const OPCODE_12_BY_VALUE = new Map(
  Object.entries(OPCODES_12BIT).map(([mnem, val]) => [val, mnem]),
);

const OPCODE_0_BY_VALUE = new Map(
  Object.entries(OPCODES_NO_OPERAND).map(([mnem, val]) => [val, mnem]),
);

const RESERVED_WORDS = new Set([
  ...Object.keys(OPCODES_12BIT),
  ...Object.keys(OPCODES_NO_OPERAND),
  ...Object.keys(OPCODES_8BIT),
  "HALT",
  "DATA",
  ".WORD",
  "WORD",
  "ORG",
  "EQU",
  ".BLOCK",
  "RESW",
]);

const DATA_DIRECTIVES = new Set(["DATA", ".WORD", "WORD"]);
const BLOCK_DIRECTIVES = new Set([".BLOCK", "RESW"]);

export class AssemblyError extends Error {
  /**
   * @param {string} message
   * @param {number|null} [line=null]
   * @param {string|null} [code=null]
   */
  constructor(message, line = null, code = null) {
    super(message);
    this.name = "AssemblyError";
    this.line = line;
    this.code = code;
  }
}

function makeError(lang, code, line, msgPt, msgEn) {
  return new AssemblyError(lang === "pt" ? msgPt : msgEn, line, code);
}

function stripComments(line) {
  let cut = line.length;
  for (const marker of [";", "//", "#"]) {
    const idx = line.indexOf(marker);
    if (idx !== -1 && idx < cut) {
      cut = idx;
    }
  }
  return line.slice(0, cut).trim();
}

function parseIntegerLiteral(token, lineNum, lang) {
  const s = token.trim();
  if (/^[+-]?\d+$/.test(s)) {
    return parseInt(s, 10);
  }
  if (/^([+-]?)0[xX]([0-9a-fA-F]+)$/.test(s)) {
    const match = s.match(/^([+-]?)0[xX]([0-9a-fA-F]+)$/);
    const val = parseInt(match[2], 16);
    return match[1] === "-" ? -val : val;
  }
  if (/^([+-]?)0[bB]([01]+)$/.test(s)) {
    const match = s.match(/^([+-]?)0[bB]([01]+)$/);
    const val = parseInt(match[2], 2);
    return match[1] === "-" ? -val : val;
  }
  if (/^([+-]?)0[oO]([0-7]+)$/.test(s)) {
    const match = s.match(/^([+-]?)0[oO]([0-7]+)$/);
    const val = parseInt(match[2], 8);
    return match[1] === "-" ? -val : val;
  }
  throw makeError(
    lang,
    "INVALID_TOKEN",
    lineNum,
    `Linha ${lineNum}: valor ou rótulo '${token}' não reconhecido.`,
    `Line ${lineNum}: unrecognized value or label '${token}'.`,
  );
}

function resolveConstant(token, constants, lineNum, lang) {
  const key = token.toUpperCase();
  if (Object.prototype.hasOwnProperty.call(constants, key)) {
    return constants[key];
  }
  return parseIntegerLiteral(token, lineNum, lang);
}

function resolveSymbolOrConstant(token, symbols, constants, lineNum, lang) {
  const key = token.toUpperCase();
  if (Object.prototype.hasOwnProperty.call(symbols, key)) {
    return symbols[key];
  }
  if (Object.prototype.hasOwnProperty.call(constants, key)) {
    return constants[key];
  }
  return parseIntegerLiteral(token, lineNum, lang);
}

/**
 * Assembles MAC-1 assembly source code into memory words, listing, symbols, and constants.
 * @param {string} source
 * @param {"pt"|"en"} [lang="pt"] Language for AssemblyError diagnostics.
 */
export function assemble(source, lang = "pt") {
  const activeLang = normalizeLang(lang);
  if (typeof source !== "string") {
    throw makeError(
      activeLang,
      "INVALID_SOURCE",
      null,
      "O código-fonte Assembly deve ser uma string.",
      "Assembly source must be a string.",
    );
  }

  const rawLines = source.split(/\r?\n/);
  const symbols = Object.create(null);
  const constants = Object.create(null);
  const pendingLabels = [];
  const items = [];
  let currentAddr = 0;

  function consumePendingLabels() {
    if (pendingLabels.length === 0) return "";
    const text = pendingLabels.join(", ");
    pendingLabels.length = 0;
    return text;
  }

  function ensureNameAvailable(name, lineNum, isConstant = false) {
    if (!name || /\s/.test(name)) {
      throw makeError(
        activeLang,
        "INVALID_IDENTIFIER",
        lineNum,
        `Linha ${lineNum}: rótulo ou constante inválida '${name}'.`,
        `Line ${lineNum}: invalid label or constant '${name}'.`,
      );
    }
    if (isConstant && RESERVED_WORDS.has(name)) {
      throw makeError(
        activeLang,
        "EQU_SHADOW",
        lineNum,
        `Linha ${lineNum}: constante EQU '${name}' não pode sobrescrever mnemônico ou diretiva reservada.`,
        `Line ${lineNum}: EQU constant '${name}' cannot shadow a reserved mnemonic or directive.`,
      );
    }
    if (
      Object.prototype.hasOwnProperty.call(symbols, name) ||
      Object.prototype.hasOwnProperty.call(constants, name)
    ) {
      throw makeError(
        activeLang,
        "DUPLICATE_IDENTIFIER",
        lineNum,
        `Linha ${lineNum}: rótulo ou constante duplicada '${name}'.`,
        `Line ${lineNum}: duplicate label or constant '${name}'.`,
      );
    }
  }

  // Pass 1: strip comments, collect constants/labels, assign addresses.
  for (let i = 0; i < rawLines.length; i += 1) {
    const lineNum = i + 1;
    let clean = stripComments(rawLines[i]);
    if (!clean) continue;

    let lineLabel = null;
    const colonIdx = clean.indexOf(":");
    if (colonIdx !== -1) {
      lineLabel = clean.slice(0, colonIdx).trim().toUpperCase();
      clean = clean.slice(colonIdx + 1).trim();
      if (!clean) {
        ensureNameAvailable(lineLabel, lineNum, false);
        symbols[lineLabel] = currentAddr;
        pendingLabels.push(lineLabel);
        continue;
      }
    }

    const parts = clean.split(/\s+/);
    const mnemonic = parts[0].toUpperCase();
    const operandRest = clean.slice(parts[0].length).trim();

    // EQU form 1: "NAME: EQU value"
    if (lineLabel !== null && mnemonic === "EQU") {
      ensureNameAvailable(lineLabel, lineNum, true);
      const eqArgs = operandRest ? operandRest.split(/\s+/) : [];
      if (eqArgs.length === 0) {
        throw makeError(
          activeLang,
          "EQU_MISSING_VALUE",
          lineNum,
          `Linha ${lineNum}: EQU exige um valor.`,
          `Line ${lineNum}: EQU requires a value.`,
        );
      }
      if (eqArgs.length > 1) {
        throw makeError(
          activeLang,
          "TOO_MANY_ARGS",
          lineNum,
          `Linha ${lineNum}: argumentos em excesso em '${clean}'.`,
          `Line ${lineNum}: too many arguments in '${clean}'.`,
        );
      }
      constants[lineLabel] = resolveConstant(eqArgs[0], constants, lineNum, activeLang);
      continue;
    }

    // EQU form 2: "NAME EQU value"
    if (lineLabel === null && parts.length >= 2 && parts[1].toUpperCase() === "EQU") {
      ensureNameAvailable(mnemonic, lineNum, true);
      if (parts.length < 3) {
        throw makeError(
          activeLang,
          "EQU_MISSING_VALUE",
          lineNum,
          `Linha ${lineNum}: EQU exige um valor.`,
          `Line ${lineNum}: EQU requires a value.`,
        );
      }
      if (parts.length > 3) {
        throw makeError(
          activeLang,
          "TOO_MANY_ARGS",
          lineNum,
          `Linha ${lineNum}: argumentos em excesso em '${clean}'.`,
          `Line ${lineNum}: too many arguments in '${clean}'.`,
        );
      }
      constants[mnemonic] = resolveConstant(parts[2], constants, lineNum, activeLang);
      continue;
    }

    if (lineLabel === null && mnemonic === "EQU") {
      throw makeError(
        activeLang,
        "EQU_SYNTAX",
        lineNum,
        `Linha ${lineNum}: EQU exige um nome e um valor (ex.: NOME EQU 10).`,
        `Line ${lineNum}: EQU requires a name and a value (e.g. NAME EQU 10).`,
      );
    }

    if (lineLabel !== null) {
      ensureNameAvailable(lineLabel, lineNum, false);
      symbols[lineLabel] = currentAddr;
      pendingLabels.push(lineLabel);
    }

    // ORG directive
    if (mnemonic === "ORG") {
      if (parts.length < 2) {
        throw makeError(
          activeLang,
          "ORG_MISSING_ADDR",
          lineNum,
          `Linha ${lineNum}: ORG exige um endereço.`,
          `Line ${lineNum}: ORG requires an address.`,
        );
      }
      if (parts.length > 2) {
        throw makeError(
          activeLang,
          "TOO_MANY_ARGS",
          lineNum,
          `Linha ${lineNum}: argumentos em excesso em '${clean}'.`,
          `Line ${lineNum}: too many arguments in '${clean}'.`,
        );
      }
      const newAddr = resolveConstant(parts[1], constants, lineNum, activeLang);
      if (newAddr < 0 || newAddr > 4095) {
        throw makeError(
          activeLang,
          "ORG_OUT_OF_RANGE",
          lineNum,
          `Linha ${lineNum}: endereço ORG fora do limite (0..4095, recebido: ${newAddr}).`,
          `Line ${lineNum}: ORG address out of bounds (0..4095, got ${newAddr}).`,
        );
      }
      currentAddr = newAddr;
      for (const pending of pendingLabels) {
        symbols[pending] = currentAddr;
      }
      continue;
    }

    // DATA / .WORD / WORD comma-separated list
    if (DATA_DIRECTIVES.has(mnemonic)) {
      if (!operandRest) {
        throw makeError(
          activeLang,
          "DATA_MISSING_VALUE",
          lineNum,
          `Linha ${lineNum}: ${mnemonic} exige pelo menos um valor inicial.`,
          `Line ${lineNum}: ${mnemonic} requires at least one value.`,
        );
      }
      const rawValues = operandRest.split(",").map((v) => v.trim());
      const itemLabel = consumePendingLabels();
      for (let idx = 0; idx < rawValues.length; idx += 1) {
        const valStr = rawValues[idx];
        if (!valStr) {
          throw makeError(
            activeLang,
            "DATA_EMPTY_ITEM",
            lineNum,
            `Linha ${lineNum}: item vazio na lista de ${mnemonic}.`,
            `Line ${lineNum}: empty item in ${mnemonic} list.`,
          );
        }
        if (/\s/.test(valStr)) {
          throw makeError(
            activeLang,
            "DATA_WHITESPACE",
            lineNum,
            `Linha ${lineNum}: espaços inesperados em '${valStr}' (separe os valores de ${mnemonic} com vírgula).`,
            `Line ${lineNum}: unexpected whitespace in '${valStr}' (separate ${mnemonic} values with commas).`,
          );
        }
        if (currentAddr > 4095) {
          throw makeError(
            activeLang,
            "MEMORY_LIMIT",
            lineNum,
            `Linha ${lineNum}: o programa excedeu o limite de 4096 palavras.`,
            `Line ${lineNum}: program exceeded 4096-word memory limit.`,
          );
        }
        items.push({
          line: lineNum,
          address: currentAddr,
          label: idx === 0 ? itemLabel : "",
          mnemonic,
          operand: valStr,
          source: idx === 0 ? clean : `${mnemonic} ${valStr}`,
        });
        currentAddr += 1;
      }
      continue;
    }

    // .BLOCK / RESW zero-filled reservation
    if (BLOCK_DIRECTIVES.has(mnemonic)) {
      if (parts.length < 2) {
        throw makeError(
          activeLang,
          "BLOCK_MISSING_COUNT",
          lineNum,
          `Linha ${lineNum}: ${mnemonic} exige a quantidade de palavras.`,
          `Line ${lineNum}: ${mnemonic} requires a word count.`,
        );
      }
      if (parts.length > 2) {
        throw makeError(
          activeLang,
          "TOO_MANY_ARGS",
          lineNum,
          `Linha ${lineNum}: argumentos em excesso em '${clean}'.`,
          `Line ${lineNum}: too many arguments in '${clean}'.`,
        );
      }
      const count = resolveConstant(parts[1], constants, lineNum, activeLang);
      if (count < 1) {
        throw makeError(
          activeLang,
          "BLOCK_INVALID_COUNT",
          lineNum,
          `Linha ${lineNum}: ${mnemonic} exige quantidade >= 1 (recebido: ${count}).`,
          `Line ${lineNum}: ${mnemonic} count must be >= 1 (got ${count}).`,
        );
      }
      if (currentAddr + count > 4096) {
        throw makeError(
          activeLang,
          "MEMORY_LIMIT",
          lineNum,
          `Linha ${lineNum}: ${mnemonic} ${count} excede o limite de 4096 palavras.`,
          `Line ${lineNum}: ${mnemonic} ${count} exceeds 4096-word memory limit.`,
        );
      }
      const itemLabel = consumePendingLabels();
      const blockSource = `${mnemonic} ${count}`;
      for (let idx = 0; idx < count; idx += 1) {
        items.push({
          line: lineNum,
          address: currentAddr,
          label: idx === 0 ? itemLabel : "",
          mnemonic,
          operand: "0",
          source: blockSource,
        });
        currentAddr += 1;
      }
      continue;
    }

    // Regular instruction (at most 1 operand)
    if (parts.length > 2) {
      throw makeError(
        activeLang,
        "TOO_MANY_ARGS",
        lineNum,
        `Linha ${lineNum}: argumentos em excesso em '${clean}'.`,
        `Line ${lineNum}: too many arguments in '${clean}'.`,
      );
    }
    if (currentAddr > 4095) {
      throw makeError(
        activeLang,
        "MEMORY_LIMIT",
        lineNum,
        `Linha ${lineNum}: o programa excedeu o limite de 4096 palavras.`,
        `Line ${lineNum}: program exceeded 4096-word memory limit.`,
      );
    }

    items.push({
      line: lineNum,
      address: currentAddr,
      label: consumePendingLabels(),
      mnemonic,
      operand: parts.length > 1 ? parts[1] : null,
      source: clean,
    });
    currentAddr += 1;
  }

  if (items.length === 0) {
    throw makeError(
      activeLang,
      "EMPTY_SOURCE",
      null,
      "O código-fonte está vazio. Escreva pelo menos uma instrução ou dado MAC-1.",
      "Source code is empty. Write at least one MAC-1 instruction or data word.",
    );
  }

  // Pass 2: encode 16-bit words.
  const memory = new Map();
  const listing = [];

  for (const item of items) {
    const { line: lineNum, address: addr, mnemonic: mnem, operand: op } = item;
    let word;

    if (DATA_DIRECTIVES.has(mnem)) {
      const value = resolveSymbolOrConstant(op, symbols, constants, lineNum, activeLang);
      if (value < -32768 || value > 65535) {
        throw makeError(
          activeLang,
          "DATA_OUT_OF_RANGE",
          lineNum,
          `Linha ${lineNum}: valor ${value} fora da faixa de 16 bits (-32768..65535).`,
          `Line ${lineNum}: value ${value} out of 16-bit range (-32768..65535).`,
        );
      }
      word = toU16(value);
    } else if (BLOCK_DIRECTIVES.has(mnem)) {
      word = 0;
    } else if (mnem === "HALT") {
      if (op !== null) {
        throw makeError(
          activeLang,
          "UNEXPECTED_OPERAND",
          lineNum,
          `Linha ${lineNum}: HALT não aceita operandos.`,
          `Line ${lineNum}: HALT does not take operands.`,
        );
      }
      word = OPCODES_12BIT.JUMP | (addr & 0x0fff);
    } else if (Object.prototype.hasOwnProperty.call(OPCODES_12BIT, mnem)) {
      if (op === null) {
        throw makeError(
          activeLang,
          "MISSING_OPERAND",
          lineNum,
          `Linha ${lineNum}: ${mnem} exige um operando (0..4095 ou rótulo).`,
          `Line ${lineNum}: ${mnem} requires an operand (0..4095 or label).`,
        );
      }
      const value = resolveSymbolOrConstant(op, symbols, constants, lineNum, activeLang);
      if (value < 0 || value > 4095) {
        throw makeError(
          activeLang,
          "OPERAND_OUT_OF_RANGE",
          lineNum,
          `Linha ${lineNum}: operando de ${mnem} deve estar entre 0 e 4095 (recebido: ${value}).`,
          `Line ${lineNum}: ${mnem} operand must be in 0..4095 (got ${value}).`,
        );
      }
      word = OPCODES_12BIT[mnem] | (value & 0x0fff);
    } else if (Object.prototype.hasOwnProperty.call(OPCODES_NO_OPERAND, mnem)) {
      if (op !== null) {
        throw makeError(
          activeLang,
          "UNEXPECTED_OPERAND",
          lineNum,
          `Linha ${lineNum}: ${mnem} não aceita operandos.`,
          `Line ${lineNum}: ${mnem} does not take operands.`,
        );
      }
      word = OPCODES_NO_OPERAND[mnem];
    } else if (Object.prototype.hasOwnProperty.call(OPCODES_8BIT, mnem)) {
      if (op === null) {
        throw makeError(
          activeLang,
          "MISSING_OPERAND",
          lineNum,
          `Linha ${lineNum}: ${mnem} exige uma constante de 8 bits (0..255).`,
          `Line ${lineNum}: ${mnem} requires an 8-bit constant (0..255).`,
        );
      }
      const value = resolveConstant(op, constants, lineNum, activeLang);
      if (value < 0 || value > 255) {
        throw makeError(
          activeLang,
          "OPERAND_OUT_OF_RANGE",
          lineNum,
          `Linha ${lineNum}: operando de ${mnem} deve estar entre 0 e 255 (recebido: ${value}).`,
          `Line ${lineNum}: ${mnem} operand must be in 0..255 (got ${value}).`,
        );
      }
      word = OPCODES_8BIT[mnem] | (value & 0x00ff);
    } else {
      throw makeError(
        activeLang,
        "UNKNOWN_MNEMONIC",
        lineNum,
        `Linha ${lineNum}: mnemônico desconhecido '${mnem}'.`,
        `Line ${lineNum}: unknown mnemonic '${mnem}'.`,
      );
    }

    memory.set(addr, word);
    listing.push({
      line: lineNum,
      address: addr,
      addressHex: toHex12(addr),
      label: item.label || "",
      source: item.source,
      word,
      hex: toHex16(word),
      bin: toBin16(word),
      isData: DATA_DIRECTIVES.has(mnem) || BLOCK_DIRECTIVES.has(mnem),
    });
  }

  return {
    memory,
    listing,
    symbols: { ...symbols },
    constants: { ...constants },
  };
}

/**
 * Disassembles a single 16-bit MAC-1 word into a readable mnemonic string.
 * @param {number} word
 * @param {number|null} [address=null]
 * @param {Record<number, string>|Map<number, string>|null} [symbolsByAddr=null]
 * @returns {string}
 */
export function disassembleWord(word, address = null, symbolsByAddr = null) {
  const w = toU16(word);
  const op4 = w & 0xf000;
  const x = w & 0x0fff;

  if (address !== null && op4 === OPCODES_12BIT.JUMP && x === (address & 0x0fff)) {
    return "HALT";
  }

  if (OPCODE_12_BY_VALUE.has(op4)) {
    const mnem = OPCODE_12_BY_VALUE.get(op4);
    if (symbolsByAddr && mnem !== "LOCO") {
      const label =
        symbolsByAddr instanceof Map
          ? symbolsByAddr.get(x)
          : Object.prototype.hasOwnProperty.call(symbolsByAddr, x)
            ? symbolsByAddr[x]
            : undefined;
      if (label) {
        return `${mnem} ${x} (${label})`;
      }
    }
    return `${mnem} ${x}`;
  }

  const op7 = w & 0xfe00;
  if (op7 === OPCODES_8BIT.INSP) {
    return `INSP ${w & 0x00ff}`;
  }
  if (op7 === OPCODES_8BIT.DESP) {
    return `DESP ${w & 0x00ff}`;
  }
  if (OPCODE_0_BY_VALUE.has(op7)) {
    return OPCODE_0_BY_VALUE.get(op7);
  }

  return `DATA ${w}`;
}
