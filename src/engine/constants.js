/**
 * Constants and 16-bit two's-complement helpers for the MIC-1 / MAC-1
 * microarchitecture (Andrew S. Tanenbaum).
 */

export const REG_NAMES = [
  "PC",     // 0  - Program Counter
  "AC",     // 1  - Accumulator
  "SP",     // 2  - Stack Pointer
  "IR",     // 3  - Instruction Register
  "TIR",    // 4  - Temporary Instruction Register
  "0",      // 5  - Hardware constant 0
  "+1",     // 6  - Hardware constant +1
  "-1",     // 7  - Hardware constant -1 (0xFFFF)
  "AMASK",  // 8  - 12-bit address mask (0x0FFF)
  "SMASK",  // 9  - 8-bit stack offset mask (0x00FF)
  "A",      // 10 - Scratch register A
  "B",      // 11 - Scratch register B
  "C",      // 12 - Scratch register C
  "D",      // 13 - Scratch register D
  "E",      // 14 - Scratch register E
  "F",      // 15 - Scratch register F
];

export const REG_INDEX = Object.fromEntries(
  REG_NAMES.map((name, index) => [name, index]),
);

/** Read-only hardware constant registers (indices 5..9). */
export const READONLY_REGS = new Set([5, 6, 7, 8, 9]);

/** Initial values for read-only hardware constant registers. */
export const HARDWARE_CONSTANTS = Object.freeze({
  5: 0x0000,
  6: 0x0001,
  7: 0xffff,
  8: 0x0fff,
  9: 0x00ff,
});

// AMUX selector (1 bit)
export const AMUX_LATCH_A = 0;
export const AMUX_MBR = 1;

// COND branch control (2 bits)
export const COND_NONE = 0;
export const COND_N = 1;
export const COND_Z = 2;
export const COND_ALWAYS = 3;

// ALU operation (2 bits)
export const ALU_ADD = 0;
export const ALU_AND = 1;
export const ALU_A = 2;
export const ALU_NOT_A = 3;

// Shifter operation (2 bits)
export const SH_NONE = 0;
export const SH_LEFT = 1;
export const SH_RIGHT = 2;

// Main memory geometry (12-bit address space: 0..4095)
export const MEMORY_SIZE = 4096;
export const INITIAL_SP = 4096;

/** Converts a number to unsigned 16-bit integer (0..65535). */
export function toU16(v) {
  return v & 0xffff;
}

/** Converts a 16-bit value to signed two's-complement integer (-32768..32767). */
export function toS16(v) {
  const u = v & 0xffff;
  return u & 0x8000 ? u - 0x10000 : u;
}

/** Formats a 16-bit value as grouped binary ("0000 0000 0000 0000"). */
export function toBin16(v) {
  const b = toU16(v).toString(2).padStart(16, "0");
  return `${b.slice(0, 4)} ${b.slice(4, 8)} ${b.slice(8, 12)} ${b.slice(12, 16)}`;
}

/** Formats a 16-bit value as uppercase hex ("0x002A"). */
export function toHex16(v) {
  return `0x${toU16(v).toString(16).toUpperCase().padStart(4, "0")}`;
}

/** Formats a 12-bit address as uppercase hex ("0x02A"). */
export function toHex12(v) {
  return `0x${(v & 0x0fff).toString(16).toUpperCase().padStart(3, "0")}`;
}

/** Normalizes a language tag to "pt" or "en" (defaults to "pt"). */
export function normalizeLang(lang = "pt") {
  return String(lang ?? "pt").trim().toLowerCase().startsWith("en") ? "en" : "pt";
}
