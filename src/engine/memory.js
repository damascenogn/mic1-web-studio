/**
 * MAC-1 Main Memory (4096 x 16-bit words, 12-bit address space).
 */

import { MEMORY_SIZE, toU16 } from "./constants.js";

export class MainMemory {
  /**
   * @param {number} [size=MEMORY_SIZE] Number of 16-bit words.
   */
  constructor(size = MEMORY_SIZE) {
    this.size = size;
    this.words = new Uint16Array(size);
  }

  /** Zeroes all memory words. */
  clear() {
    this.words.fill(0);
  }

  /** Reads a 16-bit word at a 12-bit address. */
  read(addr) {
    return this.words[addr & 0x0fff];
  }

  /** Writes a 16-bit word at a 12-bit address. */
  write(addr, val) {
    this.words[addr & 0x0fff] = toU16(val);
  }

  /**
   * Clears memory and loads words from a Map<number, number> or plain object { addr: word }.
   * @param {Map<number, number> | Record<string|number, number>} wordMap
   */
  loadProgram(wordMap) {
    this.clear();
    if (wordMap instanceof Map) {
      for (const [addr, word] of wordMap.entries()) {
        this.write(Number(addr), word);
      }
      return;
    }
    if (wordMap && typeof wordMap === "object") {
      for (const [addr, word] of Object.entries(wordMap)) {
        this.write(Number(addr), word);
      }
    }
  }
}
