/**
 * L1 Cache Simulator (Instruction and Data) for MIC-1 — bilingual PT/EN.
 *
 * Features:
 * - Direct-Mapped, Set-Associative, and Fully Associative organizations
 * - Power-of-two block sizes up to 16 words, geometry capped at numSets * ways <= 128
 * - Replacement policies: LRU, FIFO, Random (deterministic Mulberry32 PRNG)
 * - Write policies: Write-Through / Write-Back (with Dirty bit and Flush)
 * - Write allocation: Write-Allocate / No-Write-Allocate
 * - O(1) 3Cs miss classification (Compulsory, Capacity, Conflict) via Map shadow cache
 * - AMAT, RAM traffic, stall cycles, and capped standalone address-trace runner
 */

import { toU16, toHex12, normalizeLang } from "./constants.js";
import { MainMemory } from "./memory.js";

const REPLACEMENT_POLICIES = new Set(["lru", "fifo", "random"]);
const WRITE_POLICIES = new Set(["write_through", "write_back"]);
const WRITE_ALLOC_POLICIES = new Set(["write_allocate", "no_write_allocate"]);

const MAX_TOTAL_LINES = 128;
const MAX_WAYS = 64;
const MAX_BLOCK_WORDS = 16;
const MAX_MISS_PENALTY = 100;
const MAX_TRACE_OPS = 5000;

function isPowerOfTwo(n) {
  return Number.isInteger(n) && n >= 1 && (n & (n - 1)) === 0;
}

function rangeErr(lang, msgPt, msgEn) {
  return new RangeError(lang === "pt" ? msgPt : msgEn);
}

function assertStrictInt(value, name, lang) {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw rangeErr(
      lang,
      `${name} deve ser um número inteiro (recebido: ${String(value)}).`,
      `${name} must be an integer (got ${String(value)}).`,
    );
  }
  return value;
}

function assertPolicy(value, allowed, name, lang) {
  if (typeof value !== "string" || value.trim() === "") {
    throw rangeErr(
      lang,
      `${name} deve ser uma política válida e não vazia (recebido: ${String(value)}).`,
      `${name} must be a non-empty valid policy string (got ${String(value)}).`,
    );
  }
  const normalized = value.trim().toLowerCase();
  if (!allowed.has(normalized)) {
    throw rangeErr(
      lang,
      `Política inválida para ${name}: '${value}'.`,
      `Invalid ${name}: '${value}'.`,
    );
  }
  return normalized;
}

function round1(val) {
  return Math.round(val * 10) / 10;
}

function round2(val) {
  return Math.round(val * 100) / 100;
}

function createLine(wordsPerBlock) {
  return {
    valid: false,
    dirty: false,
    tag: 0,
    blockBase: 0,
    data: new Array(wordsPerBlock).fill(0),
    lastUsed: 0,
    insertOrder: 0,
  };
}

export class Cache {
  /**
   * @param {string} name
   * @param {MainMemory} mainMemory
   * @param {object} [opts={}]
   */
  constructor(name, mainMemory, opts = {}) {
    this.name = name;
    this.memory = mainMemory;
    this.lang = normalizeLang(opts.lang ?? "pt");
    this._randomSeed = Number.isInteger(opts.randomSeed) ? opts.randomSeed : 42;
    this.configure({
      numSets: opts.numSets ?? 4,
      ways: opts.ways ?? 1,
      wordsPerBlock: opts.wordsPerBlock ?? 4,
      replacementPolicy: opts.replacementPolicy ?? "lru",
      writePolicy: opts.writePolicy ?? "write_through",
      writeAllocPolicy: opts.writeAllocPolicy ?? "write_allocate",
      hitTime: opts.hitTime ?? 1,
      missPenalty: opts.missPenalty ?? 4,
      lang: this.lang,
    });
  }

  /** Sets display/error language ("pt" or "en"). */
  setLanguage(lang) {
    this.lang = normalizeLang(lang);
  }

  /**
   * Validates and reconfigures cache geometry and policies, resetting statistics.
   * @param {object} opts
   */
  configure(opts = {}) {
    const activeLang = normalizeLang(opts.lang ?? this.lang ?? "pt");
    const numSets = assertStrictInt(
      opts.numSets !== undefined ? opts.numSets : this.numSets,
      "numSets",
      activeLang,
    );
    const ways = assertStrictInt(
      opts.ways !== undefined ? opts.ways : this.ways,
      "ways",
      activeLang,
    );
    const wordsPerBlock = assertStrictInt(
      opts.wordsPerBlock !== undefined ? opts.wordsPerBlock : this.wordsPerBlock,
      "wordsPerBlock",
      activeLang,
    );

    if (!isPowerOfTwo(numSets)) {
      throw rangeErr(
        activeLang,
        `numSets deve ser potência de 2 (recebido: ${numSets}).`,
        `numSets must be a power of 2 (got ${numSets}).`,
      );
    }
    if (ways < 1 || ways > MAX_WAYS) {
      throw rangeErr(
        activeLang,
        `ways deve estar entre 1 e ${MAX_WAYS} (recebido: ${ways}).`,
        `ways must be between 1 and ${MAX_WAYS} (got ${ways}).`,
      );
    }
    if (numSets * ways > MAX_TOTAL_LINES) {
      throw rangeErr(
        activeLang,
        `numSets * ways deve ser <= ${MAX_TOTAL_LINES} (recebido: ${numSets * ways}).`,
        `numSets * ways must be <= ${MAX_TOTAL_LINES} (got ${numSets * ways}).`,
      );
    }
    if (!isPowerOfTwo(wordsPerBlock) || wordsPerBlock > MAX_BLOCK_WORDS) {
      throw rangeErr(
        activeLang,
        `wordsPerBlock deve ser potência de 2 <= ${MAX_BLOCK_WORDS} (recebido: ${wordsPerBlock}).`,
        `wordsPerBlock must be a power of 2 <= ${MAX_BLOCK_WORDS} (got ${wordsPerBlock}).`,
      );
    }

    const bitsOffset = Math.log2(wordsPerBlock);
    const bitsIndex = Math.log2(numSets);
    const bitsTag = 12 - bitsIndex - bitsOffset;
    if (bitsTag < 0) {
      throw rangeErr(
        activeLang,
        `Configuração excede o espaço de 12 bits (bitsIndex=${bitsIndex}, bitsOffset=${bitsOffset}).`,
        `Configuration exceeds 12-bit address space (bitsIndex=${bitsIndex}, bitsOffset=${bitsOffset}).`,
      );
    }

    const replacementPolicy = assertPolicy(
      opts.replacementPolicy !== undefined ? opts.replacementPolicy : this.replacementPolicy,
      REPLACEMENT_POLICIES,
      "replacementPolicy",
      activeLang,
    );
    const writePolicy = assertPolicy(
      opts.writePolicy !== undefined ? opts.writePolicy : this.writePolicy,
      WRITE_POLICIES,
      "writePolicy",
      activeLang,
    );
    const writeAllocPolicy = assertPolicy(
      opts.writeAllocPolicy !== undefined ? opts.writeAllocPolicy : this.writeAllocPolicy,
      WRITE_ALLOC_POLICIES,
      "writeAllocPolicy",
      activeLang,
    );

    const hitTime = assertStrictInt(
      opts.hitTime !== undefined ? opts.hitTime : this.hitTime,
      "hitTime",
      activeLang,
    );
    const missPenalty = assertStrictInt(
      opts.missPenalty !== undefined ? opts.missPenalty : this.missPenalty,
      "missPenalty",
      activeLang,
    );

    if (hitTime < 1) {
      throw rangeErr(
        activeLang,
        `hitTime deve ser >= 1 (recebido: ${hitTime}).`,
        `hitTime must be >= 1 (got ${hitTime}).`,
      );
    }
    if (missPenalty < 0 || missPenalty > MAX_MISS_PENALTY) {
      throw rangeErr(
        activeLang,
        `missPenalty deve estar entre 0 e ${MAX_MISS_PENALTY} (recebido: ${missPenalty}).`,
        `missPenalty must be between 0 and ${MAX_MISS_PENALTY} (got ${missPenalty}).`,
      );
    }

    this.lang = activeLang;
    this.numSets = numSets;
    this.ways = ways;
    this.wordsPerBlock = wordsPerBlock;
    this.bitsOffset = bitsOffset;
    this.bitsIndex = bitsIndex;
    this.bitsTag = bitsTag;

    this.replacementPolicy = replacementPolicy;
    this.writePolicy = writePolicy;
    this.writeAllocPolicy = writeAllocPolicy;
    this.hitTime = hitTime;
    this.missPenalty = missPenalty;

    this.reset();
  }

  /** Clears all cache lines, counters, PRNG state, and 3Cs shadow cache. */
  reset() {
    this.sets = Array.from({ length: this.numSets }, () =>
      Array.from({ length: this.ways }, () => createLine(this.wordsPerBlock)),
    );
    this.accesses = 0;
    this.reads = 0;
    this.writes = 0;
    this.hits = 0;
    this.misses = 0;

    this.missesCompulsory = 0;
    this.missesCapacity = 0;
    this.missesConflict = 0;

    this.evictions = 0;
    this.writeBacks = 0;
    this.ramWordsRead = 0;
    this.ramWordsWritten = 0;
    this.stallCycles = 0;

    this.lruClock = 0;
    this.fifoCounter = 0;
    this._rngState = this._randomSeed | 0;
    this._seenBlocks = new Set();
    this._shadowFa = new Map();
    this.lastEvent = null;
  }

  get totalLines() {
    return this.numSets * this.ways;
  }

  /** Deterministic Mulberry32 PRNG using a single 32-bit integer state. */
  _nextRandomIndex(bound) {
    this._rngState = (this._rngState + 0x6d2b79f5) | 0;
    let t = Math.imul(this._rngState ^ (this._rngState >>> 15), 1 | this._rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const u = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return Math.floor(u * bound);
  }

  _decodeAddress(addr) {
    const end = addr & 0x0fff;
    const offset = this.bitsOffset > 0 ? end & ((1 << this.bitsOffset) - 1) : 0;
    const index =
      this.bitsIndex > 0 ? (end >> this.bitsOffset) & ((1 << this.bitsIndex) - 1) : 0;
    const tag = end >> (this.bitsOffset + this.bitsIndex);
    const blockBase = end - offset;
    return { end, tag, index, offset, blockBase };
  }

  _decomposeBits(addr) {
    const bits12 = (addr & 0x0fff).toString(2).padStart(12, "0");
    return {
      bits12,
      tagBin: this.bitsTag > 0 ? bits12.slice(0, this.bitsTag) : "",
      indexBin:
        this.bitsIndex > 0 ? bits12.slice(this.bitsTag, this.bitsTag + this.bitsIndex) : "",
      offsetBin:
        this.bitsOffset > 0 ? bits12.slice(this.bitsTag + this.bitsIndex) : "",
    };
  }

  /** O(1) 3Cs shadow fully-associative LRU cache using Map insertion order. */
  _updateShadow3Cs(blockBase, isMiss) {
    const alreadySeen = this._seenBlocks.has(blockBase);
    const inShadow = this._shadowFa.has(blockBase);

    let category = null;
    if (isMiss) {
      if (!alreadySeen) {
        category = "COMPULSORY";
        this.missesCompulsory += 1;
      } else if (inShadow) {
        category = "CONFLICT";
        this.missesConflict += 1;
      } else {
        category = "CAPACITY";
        this.missesCapacity += 1;
      }
    }

    this._seenBlocks.add(blockBase);
    if (inShadow) {
      this._shadowFa.delete(blockBase);
      this._shadowFa.set(blockBase, true);
    } else {
      if (this._shadowFa.size >= this.totalLines) {
        const oldestKey = this._shadowFa.keys().next().value;
        this._shadowFa.delete(oldestKey);
      }
      this._shadowFa.set(blockBase, true);
    }

    return category;
  }

  _chooseVictim(setLines) {
    for (let i = 0; i < setLines.length; i += 1) {
      if (!setLines[i].valid) {
        return { wayIdx: i, line: setLines[i], evicted: false };
      }
    }

    let victimIdx = 0;
    if (this.replacementPolicy === "fifo") {
      for (let i = 1; i < setLines.length; i += 1) {
        if (setLines[i].insertOrder < setLines[victimIdx].insertOrder) {
          victimIdx = i;
        }
      }
    } else if (this.replacementPolicy === "random") {
      victimIdx = this._nextRandomIndex(setLines.length);
    } else {
      for (let i = 1; i < setLines.length; i += 1) {
        if (setLines[i].lastUsed < setLines[victimIdx].lastUsed) {
          victimIdx = i;
        }
      }
    }
    return { wayIdx: victimIdx, line: setLines[victimIdx], evicted: true };
  }

  _writeLineToRam(line) {
    for (let i = 0; i < this.wordsPerBlock; i += 1) {
      this.memory.write((line.blockBase + i) & 0x0fff, line.data[i]);
    }
    this.ramWordsWritten += this.wordsPerBlock;
    this.writeBacks += 1;
    line.dirty = false;
  }

  _loadBlockFromRam(setLines, tag, blockBase) {
    const { wayIdx, line, evicted } = this._chooseVictim(setLines);
    let wroteBack = false;
    let evictedBase = null;

    if (evicted) {
      this.evictions += 1;
      evictedBase = line.blockBase;
      if (line.dirty && this.writePolicy === "write_back") {
        this._writeLineToRam(line);
        wroteBack = true;
      }
    }

    this.fifoCounter += 1;
    line.valid = true;
    line.dirty = false;
    line.tag = tag;
    line.blockBase = blockBase;
    line.data = new Array(this.wordsPerBlock);
    for (let i = 0; i < this.wordsPerBlock; i += 1) {
      line.data[i] = this.memory.read((blockBase + i) & 0x0fff);
    }
    this.ramWordsRead += this.wordsPerBlock;
    line.lastUsed = this.lruClock;
    line.insertOrder = this.fifoCounter;

    return { wayIdx, line, evicted, wroteBack, evictedBase };
  }

  /** Returns true if a valid line containing `addr` is currently cached. */
  hasAddress(addr) {
    const { tag, index } = this._decodeAddress(addr);
    for (const line of this.sets[index]) {
      if (line.valid && line.tag === tag) {
        return true;
      }
    }
    return false;
  }

  /** Flushes the single line containing `addr` if valid and dirty. */
  flushAddress(addr) {
    const { tag, index } = this._decodeAddress(addr);
    for (const line of this.sets[index]) {
      if (line.valid && line.tag === tag) {
        if (line.dirty) {
          this._writeLineToRam(line);
          return true;
        }
        return false;
      }
    }
    return false;
  }

  /** Invalidates the line containing `addr` if present. */
  invalidateAddress(addr) {
    const { tag, index } = this._decodeAddress(addr);
    for (const line of this.sets[index]) {
      if (line.valid && line.tag === tag) {
        line.valid = false;
        line.dirty = false;
        return true;
      }
    }
    return false;
  }

  /** Writes back all valid dirty lines to main memory. Returns flushed block count. */
  flush() {
    let flushed = 0;
    for (const setLines of this.sets) {
      for (const line of setLines) {
        if (line.valid && line.dirty) {
          this._writeLineToRam(line);
          flushed += 1;
        }
      }
    }
    return flushed;
  }

  /** Returns the number of valid dirty lines currently in this cache. */
  countDirtyLines() {
    let count = 0;
    for (const setLines of this.sets) {
      for (const line of setLines) {
        if (line.valid && line.dirty) count += 1;
      }
    }
    return count;
  }

  /** Reads a 16-bit word through the cache. */
  read(addr) {
    this.accesses += 1;
    this.reads += 1;
    this.lruClock += 1;

    const { end, tag, index, offset, blockBase } = this._decodeAddress(addr);
    const bitsInfo = this._decomposeBits(end);
    const setLines = this.sets[index];

    for (let wayIdx = 0; wayIdx < setLines.length; wayIdx += 1) {
      const line = setLines[wayIdx];
      if (line.valid && line.tag === tag) {
        this.hits += 1;
        line.lastUsed = this.lruClock;
        this._updateShadow3Cs(blockBase, false);
        const value = line.data[offset];
        this.lastEvent = {
          type: "READ",
          result: "HIT",
          missCategory: null,
          address: end,
          addressHex: toHex12(end),
          tag,
          set: index,
          way: wayIdx,
          offset,
          value,
          evicted: false,
          evictedBase: null,
          writeBack: false,
          allocated: false,
          stallCycles: 0,
          ...bitsInfo,
        };
        return { value, hit: true, event: this.lastEvent };
      }
    }

    this.misses += 1;
    const category = this._updateShadow3Cs(blockBase, true);
    const { wayIdx, line, evicted, wroteBack, evictedBase } = this._loadBlockFromRam(
      setLines,
      tag,
      blockBase,
    );
    const stall = this.missPenalty + (wroteBack ? this.missPenalty : 0);
    this.stallCycles += stall;
    const value = line.data[offset];

    this.lastEvent = {
      type: "READ",
      result: "MISS",
      missCategory: category,
      address: end,
      addressHex: toHex12(end),
      tag,
      set: index,
      way: wayIdx,
      offset,
      value,
      evicted,
      evictedBase,
      writeBack: wroteBack,
      allocated: true,
      stallCycles: stall,
      ...bitsInfo,
    };
    return { value, hit: false, event: this.lastEvent };
  }

  /** Writes a 16-bit word according to write and write-allocation policies. */
  write(addr, val) {
    const value = toU16(val);
    this.accesses += 1;
    this.writes += 1;
    this.lruClock += 1;

    const { end, tag, index, offset, blockBase } = this._decodeAddress(addr);
    const bitsInfo = this._decomposeBits(end);
    const setLines = this.sets[index];

    for (let wayIdx = 0; wayIdx < setLines.length; wayIdx += 1) {
      const line = setLines[wayIdx];
      if (line.valid && line.tag === tag) {
        this.hits += 1;
        line.data[offset] = value;
        line.lastUsed = this.lruClock;
        this._updateShadow3Cs(blockBase, false);

        if (this.writePolicy === "write_through") {
          this.memory.write(end, value);
          this.ramWordsWritten += 1;
        } else {
          line.dirty = true;
        }

        this.lastEvent = {
          type: "WRITE",
          result: "HIT",
          missCategory: null,
          address: end,
          addressHex: toHex12(end),
          tag,
          set: index,
          way: wayIdx,
          offset,
          value,
          evicted: false,
          evictedBase: null,
          writeBack: false,
          allocated: false,
          stallCycles: 0,
          ...bitsInfo,
        };
        return { hit: true, event: this.lastEvent };
      }
    }

    this.misses += 1;
    const category = this._updateShadow3Cs(blockBase, true);

    if (this.writeAllocPolicy === "no_write_allocate") {
      this.memory.write(end, value);
      this.ramWordsWritten += 1;
      const stall = this.missPenalty;
      this.stallCycles += stall;
      this.lastEvent = {
        type: "WRITE",
        result: "MISS",
        missCategory: category,
        address: end,
        addressHex: toHex12(end),
        tag,
        set: index,
        way: null,
        offset,
        value,
        evicted: false,
        evictedBase: null,
        writeBack: false,
        allocated: false,
        stallCycles: stall,
        ...bitsInfo,
      };
      return { hit: false, event: this.lastEvent };
    }

    const { wayIdx, line, evicted, wroteBack, evictedBase } = this._loadBlockFromRam(
      setLines,
      tag,
      blockBase,
    );
    line.data[offset] = value;
    if (this.writePolicy === "write_through") {
      this.memory.write(end, value);
      this.ramWordsWritten += 1;
    } else {
      line.dirty = true;
    }

    const stall = this.missPenalty + (wroteBack ? this.missPenalty : 0);
    this.stallCycles += stall;
    this.lastEvent = {
      type: "WRITE",
      result: "MISS",
      missCategory: category,
      address: end,
      addressHex: toHex12(end),
      tag,
      set: index,
      way: wayIdx,
      offset,
      value,
      evicted,
      evictedBase,
      writeBack: wroteBack,
      allocated: true,
      stallCycles: stall,
      ...bitsInfo,
    };
    return { hit: false, event: this.lastEvent };
  }

  /** Calculates Average Memory Access Time (including write-back stalls). */
  calculateAmat() {
    if (this.accesses === 0) return this.hitTime;
    return this.hitTime + this.stallCycles / this.accesses;
  }

  _modeDescription() {
    const pol = this.replacementPolicy.toUpperCase();
    const isPt = this.lang === "pt";
    if (this.numSets === 1 && this.ways > 1) {
      return isPt
        ? `Totalmente Associativo (${this.ways} linhas, ${pol})`
        : `Fully Associative (${this.ways} lines, ${pol})`;
    }
    if (this.ways === 1) {
      return isPt ? "Mapeamento Direto" : "Direct-Mapped";
    }
    return isPt
      ? `Associativo ${this.ways}-vias (${pol})`
      : `${this.ways}-way Set-Associative (${pol})`;
  }

  /** Exports a serializable snapshot of cache geometry, metrics, and lines. */
  exportState() {
    const hitRate = this.accesses > 0 ? (this.hits / this.accesses) * 100 : 0;
    const missRate = this.accesses > 0 ? (this.misses / this.accesses) * 100 : 0;
    const lines = [];
    for (let setIdx = 0; setIdx < this.sets.length; setIdx += 1) {
      const setLines = this.sets[setIdx];
      for (let wayIdx = 0; wayIdx < setLines.length; wayIdx += 1) {
        const line = setLines[wayIdx];
        lines.push({
          set: setIdx,
          way: wayIdx,
          valid: line.valid,
          dirty: line.dirty,
          tag: line.tag,
          blockBase: line.blockBase,
          data: line.data.slice(),
          lastUsed: line.lastUsed,
          insertOrder: line.insertOrder,
        });
      }
    }

    return {
      name: this.name,
      mode: this._modeDescription(),
      numSets: this.numSets,
      ways: this.ways,
      wordsPerBlock: this.wordsPerBlock,
      capacityWords: this.totalLines * this.wordsPerBlock,
      replacementPolicy: this.replacementPolicy,
      writePolicy: this.writePolicy,
      writeAllocPolicy: this.writeAllocPolicy,
      hitTime: this.hitTime,
      missPenalty: this.missPenalty,
      bitsTag: this.bitsTag,
      bitsIndex: this.bitsIndex,
      bitsOffset: this.bitsOffset,
      accesses: this.accesses,
      reads: this.reads,
      writes: this.writes,
      hits: this.hits,
      misses: this.misses,
      hitRate: round1(hitRate),
      missRate: round1(missRate),
      misses3c: {
        compulsory: this.missesCompulsory,
        capacity: this.missesCapacity,
        conflict: this.missesConflict,
      },
      evictions: this.evictions,
      writeBacks: this.writeBacks,
      dirtyLines: this.countDirtyLines(),
      ramWordsRead: this.ramWordsRead,
      ramWordsWritten: this.ramWordsWritten,
      ramTraffic: this.ramWordsRead + this.ramWordsWritten,
      stallCycles: this.stallCycles,
      amat: round2(this.calculateAmat()),
      lastEvent: this.lastEvent ? { ...this.lastEvent } : null,
      lines,
    };
  }

  /** Creates a lightweight deep clone of mutable cache state for undo snapshots. */
  cloneState() {
    return {
      lang: this.lang,
      numSets: this.numSets,
      ways: this.ways,
      wordsPerBlock: this.wordsPerBlock,
      bitsOffset: this.bitsOffset,
      bitsIndex: this.bitsIndex,
      bitsTag: this.bitsTag,
      replacementPolicy: this.replacementPolicy,
      writePolicy: this.writePolicy,
      writeAllocPolicy: this.writeAllocPolicy,
      hitTime: this.hitTime,
      missPenalty: this.missPenalty,
      sets: this.sets.map((setLines) =>
        setLines.map((line) => ({
          valid: line.valid,
          dirty: line.dirty,
          tag: line.tag,
          blockBase: line.blockBase,
          data: line.data.slice(),
          lastUsed: line.lastUsed,
          insertOrder: line.insertOrder,
        })),
      ),
      accesses: this.accesses,
      reads: this.reads,
      writes: this.writes,
      hits: this.hits,
      misses: this.misses,
      missesCompulsory: this.missesCompulsory,
      missesCapacity: this.missesCapacity,
      missesConflict: this.missesConflict,
      evictions: this.evictions,
      writeBacks: this.writeBacks,
      ramWordsRead: this.ramWordsRead,
      ramWordsWritten: this.ramWordsWritten,
      stallCycles: this.stallCycles,
      lruClock: this.lruClock,
      fifoCounter: this.fifoCounter,
      rngState: this._rngState,
      seenBlocks: new Set(this._seenBlocks),
      shadowFa: new Map(this._shadowFa),
      lastEvent: this.lastEvent ? { ...this.lastEvent } : null,
    };
  }

  /** Restores mutable cache state from a snapshot returned by `cloneState()`. */
  restoreState(snap) {
    if (snap.lang) this.lang = normalizeLang(snap.lang);
    this.numSets = snap.numSets;
    this.ways = snap.ways;
    this.wordsPerBlock = snap.wordsPerBlock;
    this.bitsOffset = snap.bitsOffset;
    this.bitsIndex = snap.bitsIndex;
    this.bitsTag = snap.bitsTag;
    this.replacementPolicy = snap.replacementPolicy;
    this.writePolicy = snap.writePolicy;
    this.writeAllocPolicy = snap.writeAllocPolicy;
    this.hitTime = snap.hitTime;
    this.missPenalty = snap.missPenalty;
    this.sets = snap.sets.map((setLines) =>
      setLines.map((line) => ({
        valid: line.valid,
        dirty: line.dirty,
        tag: line.tag,
        blockBase: line.blockBase,
        data: line.data.slice(),
        lastUsed: line.lastUsed,
        insertOrder: line.insertOrder,
      })),
    );
    this.accesses = snap.accesses;
    this.reads = snap.reads;
    this.writes = snap.writes;
    this.hits = snap.hits;
    this.misses = snap.misses;
    this.missesCompulsory = snap.missesCompulsory;
    this.missesCapacity = snap.missesCapacity;
    this.missesConflict = snap.missesConflict;
    this.evictions = snap.evictions;
    this.writeBacks = snap.writeBacks;
    this.ramWordsRead = snap.ramWordsRead;
    this.ramWordsWritten = snap.ramWordsWritten;
    this.stallCycles = snap.stallCycles;
    this.lruClock = snap.lruClock;
    this.fifoCounter = snap.fifoCounter;
    this._rngState = snap.rngState;
    this._seenBlocks = new Set(snap.seenBlocks);
    this._shadowFa = new Map(snap.shadowFa);
    this.lastEvent = snap.lastEvent ? { ...snap.lastEvent } : null;
  }
}

function parseTraceInt(token, lineNum, lang) {
  const s = token.trim();
  if (/^[+-]?\d+$/.test(s)) return parseInt(s, 10);
  if (/^([+-]?)0[xX]([0-9a-fA-F]+)$/.test(s)) {
    const m = s.match(/^([+-]?)0[xX]([0-9a-fA-F]+)$/);
    const v = parseInt(m[2], 16);
    return m[1] === "-" ? -v : v;
  }
  if (/^([+-]?)0[bB]([01]+)$/.test(s)) {
    const m = s.match(/^([+-]?)0[bB]([01]+)$/);
    const v = parseInt(m[2], 2);
    return m[1] === "-" ? -v : v;
  }
  if (/^([+-]?)0[oO]([0-7]+)$/.test(s)) {
    const m = s.match(/^([+-]?)0[oO]([0-7]+)$/);
    const v = parseInt(m[2], 8);
    return m[1] === "-" ? -v : v;
  }
  throw new Error(
    lang === "pt"
      ? `Linha ${lineNum} do trace: inteiro inválido '${token}'.`
      : `Trace line ${lineNum}: invalid integer '${token}'.`,
  );
}

function stripTraceComments(line) {
  let cut = line.length;
  for (const marker of [";", "//", "#"]) {
    const idx = line.indexOf(marker);
    if (idx !== -1 && idx < cut) cut = idx;
  }
  return line.slice(0, cut).trim();
}

/**
 * Executes a standalone memory-access trace against a fresh MainMemory + Cache.
 * Accepts lines like: `R 0x040`, `W 64 123`, `W 0x050`, or `0x040` (implicit read).
 * Capped at 5,000 non-empty operations.
 * @param {string} traceText
 * @param {object} [config={}]
 * @param {"pt"|"en"} [lang="pt"]
 */
export function runAddressTrace(traceText, config = {}, lang = "pt") {
  const activeLang = normalizeLang(config.lang ?? lang);
  const memory = new MainMemory();
  const defaultName = activeLang === "pt" ? "Cache do Trace" : "Trace Cache";
  const cache = new Cache(config.name ?? defaultName, memory, {
    ...config,
    lang: activeLang,
  });
  const events = [];
  const lines = String(traceText ?? "").split(/\r?\n/);
  let opCount = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const lineNum = i + 1;
    const clean = stripTraceComments(lines[i]);
    if (!clean) continue;

    opCount += 1;
    if (opCount > MAX_TRACE_OPS) {
      throw rangeErr(
        activeLang,
        `O trace excedeu o limite máximo de ${MAX_TRACE_OPS} operações.`,
        `Trace exceeded the maximum limit of ${MAX_TRACE_OPS} operations.`,
      );
    }

    const parts = clean.split(/[\s,]+/).filter(Boolean);
    const firstUpper = parts[0].toUpperCase();

    if (firstUpper === "R" || firstUpper === "READ") {
      if (parts.length !== 2) {
        throw new Error(
          activeLang === "pt"
            ? `Linha ${lineNum} do trace: READ exige exatamente 1 endereço.`
            : `Trace line ${lineNum}: READ requires exactly 1 address.`,
        );
      }
      const addr = parseTraceInt(parts[1], lineNum, activeLang);
      if (addr < 0 || addr > 4095) {
        throw new Error(
          activeLang === "pt"
            ? `Linha ${lineNum} do trace: endereço fora do limite (0..4095): ${addr}.`
            : `Trace line ${lineNum}: address out of bounds (0..4095): ${addr}.`,
        );
      }
      const { event } = cache.read(addr);
      events.push(event);
    } else if (firstUpper === "W" || firstUpper === "WRITE") {
      if (parts.length < 2 || parts.length > 3) {
        throw new Error(
          activeLang === "pt"
            ? `Linha ${lineNum} do trace: WRITE exige endereço e valor opcional.`
            : `Trace line ${lineNum}: WRITE requires address and optional value.`,
        );
      }
      const addr = parseTraceInt(parts[1], lineNum, activeLang);
      if (addr < 0 || addr > 4095) {
        throw new Error(
          activeLang === "pt"
            ? `Linha ${lineNum} do trace: endereço fora do limite (0..4095): ${addr}.`
            : `Trace line ${lineNum}: address out of bounds (0..4095): ${addr}.`,
        );
      }
      const val = parts.length === 3 ? parseTraceInt(parts[2], lineNum, activeLang) : 0;
      if (val < -32768 || val > 65535) {
        throw new Error(
          activeLang === "pt"
            ? `Linha ${lineNum} do trace: valor de escrita fora da faixa de 16 bits: ${val}.`
            : `Trace line ${lineNum}: write value out of 16-bit range: ${val}.`,
        );
      }
      const { event } = cache.write(addr, val);
      events.push(event);
    } else if (parts.length === 1) {
      const addr = parseTraceInt(parts[0], lineNum, activeLang);
      if (addr < 0 || addr > 4095) {
        throw new Error(
          activeLang === "pt"
            ? `Linha ${lineNum} do trace: endereço fora do limite (0..4095): ${addr}.`
            : `Trace line ${lineNum}: address out of bounds (0..4095): ${addr}.`,
        );
      }
      const { event } = cache.read(addr);
      events.push(event);
    } else {
      throw new Error(
        activeLang === "pt"
          ? `Linha ${lineNum} do trace: entrada inválida '${clean}'.`
          : `Trace line ${lineNum}: invalid entry '${clean}'.`,
      );
    }
  }

  const state = cache.exportState();
  return {
    events,
    state,
    summary: {
      accesses: state.accesses,
      reads: state.reads,
      writes: state.writes,
      hits: state.hits,
      misses: state.misses,
      hitRate: state.hitRate,
      misses3c: { ...state.misses3c },
      evictions: state.evictions,
      writeBacks: state.writeBacks,
      dirtyLines: state.dirtyLines,
      ramTraffic: state.ramTraffic,
      stallCycles: state.stallCycles,
      amat: state.amat,
    },
  };
}
