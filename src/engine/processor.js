/**
 * MIC-1 Microarchitecture Simulation Engine (Andrew S. Tanenbaum).
 * Bilingual PT/EN output without mixing languages across traces, MIR comments,
 * cache descriptions, history, or comparison scenarios.
 */

import {
  REG_NAMES,
  READONLY_REGS,
  HARDWARE_CONSTANTS,
  INITIAL_SP,
  AMUX_MBR,
  COND_N,
  COND_Z,
  COND_ALWAYS,
  ALU_ADD,
  ALU_AND,
  ALU_A,
  SH_LEFT,
  SH_RIGHT,
  toU16,
  toS16,
  toHex16,
  toHex12,
  toBin16,
  normalizeLang,
} from "./constants.js";
import { MainMemory } from "./memory.js";
import { Cache } from "./cache.js";
import { createControlStore } from "./microprogram.js";
import { assemble, disassembleWord } from "./assembler.js";

const MAX_UNDO = 80;
const MAX_HISTORY = 200;
const EXPORTED_HISTORY_LIMIT = 120;
const MAX_VISIBLE_MEMORY = 512;

function round2(val) {
  return Math.round(val * 100) / 100;
}

function formatMissCategory(cat, lang) {
  if (!cat) return "";
  if (lang === "pt") {
    if (cat === "COMPULSORY") return "COMPULSÓRIO";
    if (cat === "CAPACITY") return "CAPACIDADE";
    if (cat === "CONFLICT") return "CONFLITO";
  }
  return cat;
}

export class Mic1Simulator {
  /**
   * @param {{ lang?: "pt"|"en" }} [opts={}]
   */
  constructor({ lang = "pt" } = {}) {
    this.lang = normalizeLang(lang);
    this.memory = new MainMemory();
    this.controlStore = createControlStore(this.lang);

    this.iCache = new Cache(
      this.lang === "pt" ? "Cache de Instruções (I-Cache)" : "Instruction Cache (I-Cache)",
      this.memory,
      { numSets: 4, ways: 1, wordsPerBlock: 4, lang: this.lang },
    );
    this.dCache = new Cache(
      this.lang === "pt" ? "Cache de Dados (D-Cache)" : "Data Cache (D-Cache)",
      this.memory,
      { numSets: 4, ways: 1, wordsPerBlock: 4, lang: this.lang },
    );

    this.listing = [];
    this.symbols = {};
    this.constants = {};
    this.lastSource = "";

    this._undoStack = [];
    this._maxUndo = MAX_UNDO;
    this.breakpointsPc = new Set();
    this.breakpointsMpc = new Set();
    this.stopReason = null;

    this.resetCpu();
  }

  /** Switches simulator language dynamically for control store, caches, trace, and history. */
  setLanguage(lang) {
    const nextLang = normalizeLang(lang);
    this.lang = nextLang;
    this.controlStore = createControlStore(nextLang);
    this.iCache.name =
      nextLang === "pt" ? "Cache de Instruções (I-Cache)" : "Instruction Cache (I-Cache)";
    this.dCache.name =
      nextLang === "pt" ? "Cache de Dados (D-Cache)" : "Data Cache (D-Cache)";
    this.iCache.setLanguage(nextLang);
    this.dCache.setLanguage(nextLang);

    if (this.mir) {
      this.mir = this.controlStore[this.mir.address];
    }
    if (this._miInExecution) {
      this._miInExecution = this.controlStore[this._miInExecution.address];
    }

    for (const entry of this.history) {
      const mi = this.controlStore[entry.mpc];
      if (mi) entry.comment = mi.comment;
    }

    if (this.microCycles === 0 && this.nextSubcycle === 1 && !this.halted) {
      this.lastTrace = this._initialTrace();
    } else if (this._miInExecution) {
      const prefix = this.lastTrace.subcycleMode
        ? nextLang === "pt"
          ? `[Subciclo ${this.lastTrace.subcycle}/4] `
          : `[Subcycle ${this.lastTrace.subcycle}/4] `
        : "";
      this.lastTrace = {
        ...this.lastTrace,
        description: `${prefix}${this._miInExecution.comment}`,
      };
    }
  }

  /** Resets registers, latches, caches, and counters while preserving RAM and breakpoints. */
  resetCpu() {
    this.registers = new Uint16Array(16);
    for (const [idx, val] of Object.entries(HARDWARE_CONSTANTS)) {
      this.registers[Number(idx)] = val;
    }
    this.registers[2] = INITIAL_SP;

    this.mar = 0;
    this.mbr = 0;
    this.mpc = 0;
    this.mir = this.controlStore[0];

    this.latchA = 0;
    this.latchB = 0;
    this.amuxIn = 0;
    this.aluOut = 0;
    this.shifterOut = 0;
    this.flagN = 0;
    this.flagZ = 0;
    this.mmuxBranched = false;

    this.rdCycles = 0;
    this.wrCycles = 0;
    this.readIsInstruction = false;

    this.subcycleExecuted = 0;
    this.nextSubcycle = 1;
    this._mpcInExecution = null;
    this._miInExecution = null;
    this._usesACurrent = false;
    this._usesBCurrent = false;
    this._currentSubcyclesText = [];
    this._accumulatedActive = new Set();

    this.microCycles = 0;
    this.macroCount = 0;
    this.halted = false;
    this.currentMacroPc = 0;
    this.lastTrace = this._initialTrace();
    this.history = [];

    this._undoStack = [];
    this.stopReason = null;

    this.iCache.reset();
    this.dCache.reset();
  }

  _initialTrace() {
    const isPt = this.lang === "pt";
    return {
      cycle: 0,
      mpcExecuted: null,
      nextMpc: 0,
      subcycle: 0,
      nextSubcycle: 1,
      subcycleMode: false,
      microText: isPt ? "Pronto para iniciar (MPC = 0)" : "Ready to start (MPC = 0)",
      description: isPt
        ? "Use 'Passo Subciclo' (1→4) ou 'Passo Micro' para iniciar o ciclo de busca."
        : "Use 'Step Subcycle' (1→4) or 'Step Micro' to begin the fetch cycle.",
      subcycles: [],
      active: [],
      cacheEvent: null,
      cacheUsed: null,
      macroDone: false,
    };
  }

  _saveSnapshot() {
    const snap = {
      registers: this.registers.slice(),
      memoryWords: this.memory.words.slice(),
      iCache: this.iCache.cloneState(),
      dCache: this.dCache.cloneState(),
      history: this.history.slice(),
      lastTrace: {
        ...this.lastTrace,
        subcycles: this.lastTrace.subcycles.slice(),
        active: this.lastTrace.active.slice(),
        cacheEvent: this.lastTrace.cacheEvent ? { ...this.lastTrace.cacheEvent } : null,
      },
      currentSubcyclesText: this._currentSubcyclesText.slice(),
      accumulatedActive: new Set(this._accumulatedActive),
      mar: this.mar,
      mbr: this.mbr,
      mpc: this.mpc,
      mir: this.mir,
      latchA: this.latchA,
      latchB: this.latchB,
      amuxIn: this.amuxIn,
      aluOut: this.aluOut,
      shifterOut: this.shifterOut,
      flagN: this.flagN,
      flagZ: this.flagZ,
      mmuxBranched: this.mmuxBranched,
      rdCycles: this.rdCycles,
      wrCycles: this.wrCycles,
      readIsInstruction: this.readIsInstruction,
      subcycleExecuted: this.subcycleExecuted,
      nextSubcycle: this.nextSubcycle,
      mpcInExecution: this._mpcInExecution,
      miInExecution: this._miInExecution,
      usesACurrent: this._usesACurrent,
      usesBCurrent: this._usesBCurrent,
      microCycles: this.microCycles,
      macroCount: this.macroCount,
      halted: this.halted,
      currentMacroPc: this.currentMacroPc,
      stopReason: this.stopReason,
    };
    this._undoStack.push(snap);
    if (this._undoStack.length > this._maxUndo) {
      this._undoStack.shift();
    }
  }

  _restoreSnapshot(snap) {
    this.registers = snap.registers.slice();
    this.memory.words = snap.memoryWords.slice();
    this.iCache.restoreState(snap.iCache);
    this.dCache.restoreState(snap.dCache);
    this.iCache.setLanguage(this.lang);
    this.dCache.setLanguage(this.lang);
    this.history = snap.history.slice();
    this.lastTrace = {
      ...snap.lastTrace,
      subcycles: snap.lastTrace.subcycles.slice(),
      active: snap.lastTrace.active.slice(),
      cacheEvent: snap.lastTrace.cacheEvent ? { ...snap.lastTrace.cacheEvent } : null,
    };
    this._currentSubcyclesText = snap.currentSubcyclesText.slice();
    this._accumulatedActive = new Set(snap.accumulatedActive);

    this.mar = snap.mar;
    this.mbr = snap.mbr;
    this.mpc = snap.mpc;
    this.mir = this.controlStore[snap.mir.address];
    this.latchA = snap.latchA;
    this.latchB = snap.latchB;
    this.amuxIn = snap.amuxIn;
    this.aluOut = snap.aluOut;
    this.shifterOut = snap.shifterOut;
    this.flagN = snap.flagN;
    this.flagZ = snap.flagZ;
    this.mmuxBranched = snap.mmuxBranched;
    this.rdCycles = snap.rdCycles;
    this.wrCycles = snap.wrCycles;
    this.readIsInstruction = snap.readIsInstruction;
    this.subcycleExecuted = snap.subcycleExecuted;
    this.nextSubcycle = snap.nextSubcycle;
    this._mpcInExecution = snap.mpcInExecution;
    this._miInExecution = snap.miInExecution
      ? this.controlStore[snap.miInExecution.address]
      : null;
    this._usesACurrent = snap.usesACurrent;
    this._usesBCurrent = snap.usesBCurrent;
    this.microCycles = snap.microCycles;
    this.macroCount = snap.macroCount;
    this.halted = snap.halted;
    this.currentMacroPc = snap.currentMacroPc;
    this.stopReason = snap.stopReason;
  }

  /** Reverts the most recent step (subcycle, micro, macro, runAll, or flush). */
  stepBack() {
    if (this._undoStack.length === 0) return false;
    const snap = this._undoStack.pop();
    this._restoreSnapshot(snap);
    return true;
  }

  /** Toggles a persistent breakpoint at a 12-bit PC address. */
  toggleBreakpointPc(addr) {
    const end = Number(addr) & 0x0fff;
    if (this.breakpointsPc.has(end)) {
      this.breakpointsPc.delete(end);
      return false;
    }
    this.breakpointsPc.add(end);
    return true;
  }

  /** Toggles a persistent breakpoint at an 8-bit MPC address. */
  toggleBreakpointMpc(mpc) {
    const m = Number(mpc) & 0xff;
    if (this.breakpointsMpc.has(m)) {
      this.breakpointsMpc.delete(m);
      return false;
    }
    this.breakpointsMpc.add(m);
    return true;
  }

  /** Sets PC and/or MPC breakpoint collections explicitly. */
  setBreakpoints(pcs = null, mpcs = null) {
    if (pcs && typeof pcs === "object" && !Array.isArray(pcs) && !(pcs instanceof Set)) {
      ({ pcs = null, mpcs = null } = pcs);
    }
    if (pcs !== null && pcs !== undefined) {
      this.breakpointsPc = new Set([...pcs].map((p) => Number(p) & 0x0fff));
    }
    if (mpcs !== null && mpcs !== undefined) {
      this.breakpointsMpc = new Set([...mpcs].map((m) => Number(m) & 0xff));
    }
  }

  /** Clears all PC and MPC breakpoints. */
  clearBreakpoints() {
    this.breakpointsPc.clear();
    this.breakpointsMpc.clear();
  }

  /** Assembles MAC-1 source, loads it into main memory, and resets the CPU. */
  loadAssembly(source) {
    const result = assemble(source, this.lang);
    this.lastSource = source;
    this.listing = result.listing;
    this.symbols = result.symbols;
    this.constants = result.constants;
    this.memory.loadProgram(result.memory);
    this.resetCpu();
    return result;
  }

  /** Reconfigures both L1 caches atomically and clears undo history and stopReason. */
  configureCaches(opts = {}) {
    const {
      numSets,
      ways,
      wordsPerBlock,
      replacementPolicy = "lru",
      writePolicy = "write_through",
      writeAllocPolicy = "write_allocate",
      hitTime = 1,
      missPenalty = 4,
    } = opts;

    const prevI = this.iCache.cloneState();
    const prevD = this.dCache.cloneState();
    try {
      this.dCache.configure({
        numSets,
        ways,
        wordsPerBlock,
        replacementPolicy,
        writePolicy,
        writeAllocPolicy,
        hitTime,
        missPenalty,
        lang: this.lang,
      });
      this.iCache.configure({
        numSets,
        ways,
        wordsPerBlock,
        replacementPolicy,
        writePolicy: "write_through",
        writeAllocPolicy: "write_allocate",
        hitTime,
        missPenalty,
        lang: this.lang,
      });
    } catch (err) {
      this.iCache.restoreState(prevI);
      this.dCache.restoreState(prevD);
      throw err;
    }

    this._undoStack = [];
    this.stopReason = null;
  }

  /** Flushes all dirty lines from D-Cache to main memory. */
  flushDataCache() {
    if (this.dCache.countDirtyLines() > 0) {
      this._saveSnapshot();
    }
    const flushed = this.dCache.flush();
    if (flushed > 0) {
      this.lastTrace = {
        ...this.lastTrace,
        description:
          this.lang === "pt"
            ? `Flush da D-Cache concluído: ${flushed} bloco(s) sujo(s) gravado(s) na RAM.`
            : `D-Cache flush completed: ${flushed} dirty block(s) written to RAM.`,
      };
    }
    return flushed;
  }

  /** Executes exactly 1 of the 4 MIC-1 clock subcycles (1 -> 2 -> 3 -> 4). */
  stepSubcycle(_saveUndo = true) {
    if (this.halted) {
      return this.lastTrace;
    }
    if (_saveUndo) {
      this._saveSnapshot();
    }
    this.stopReason = null;

    const phase = this.nextSubcycle;
    if (phase === 1) return this._runSubcycle1();
    if (phase === 2) return this._runSubcycle2();
    if (phase === 3) return this._runSubcycle3();
    return this._runSubcycle4();
  }

  _runSubcycle1() {
    const isPt = this.lang === "pt";
    const mpcCurrent = this.mpc;
    if (mpcCurrent === 0) {
      this.currentMacroPc = this.registers[0] & 0x0fff;
    }

    const mi = this.controlStore[mpcCurrent];
    this.mir = mi;
    this._mpcInExecution = mpcCurrent;
    this._miInExecution = mi;

    const active = new Set(["MPC", "FIO_MPC_ROM", "ROM_CONTROLE", "FIO_ROM_MIR", "MIR"]);
    const text = isPt
      ? `Subciclo 1 (Busca Controle): MPC=${mpcCurrent} → MIR carrega '${mi.text}'`
      : `Subcycle 1 (Control Fetch): MPC=${mpcCurrent} → MIR loads '${mi.text}'`;

    this._currentSubcyclesText = [text];
    this._accumulatedActive = new Set(active);
    this.subcycleExecuted = 1;
    this.nextSubcycle = 2;

    this.lastTrace = {
      cycle: this.microCycles,
      mpcExecuted: mpcCurrent,
      nextMpc: mpcCurrent,
      subcycle: 1,
      nextSubcycle: 2,
      subcycleMode: true,
      microText: mi.text,
      description: `${isPt ? "[Subciclo 1/4]" : "[Subcycle 1/4]"} ${mi.getComment(this.lang)}`,
      subcycles: this._currentSubcyclesText.slice(),
      active: [...active].sort(),
      cacheEvent: null,
      cacheUsed: null,
      macroDone: false,
    };
    return this.lastTrace;
  }

  _runSubcycle2() {
    const isPt = this.lang === "pt";
    const mi = this._miInExecution;
    const mpcCurrent = this._mpcInExecution;

    this.latchA = this.registers[mi.a];
    this.latchB = this.registers[mi.b];

    const usesA =
      mi.amux === 0 && (mi.enc === 1 || mi.mbr === 1 || mi.cond === COND_N || mi.cond === COND_Z);
    const usesB =
      mi.mar === 1 ||
      ((mi.alu === ALU_ADD || mi.alu === ALU_AND) &&
        (mi.enc === 1 || mi.mbr === 1 || mi.cond === COND_N || mi.cond === COND_Z));

    this._usesACurrent = usesA;
    this._usesBCurrent = usesB;

    const active = new Set(["MIR", "BANCO_REGS"]);
    if (usesA) {
      active.add("BUS_A");
      active.add("LATCH_A");
    }
    if (usesB) {
      active.add("BUS_B");
      active.add("LATCH_B");
    }

    const text = isPt
      ? `Subciclo 2 (Leitura Regs): Latch A ← ${REG_NAMES[mi.a]} (${toS16(this.latchA)}), Latch B ← ${REG_NAMES[mi.b]} (${toS16(this.latchB)})`
      : `Subcycle 2 (Register Read): Latch A ← ${REG_NAMES[mi.a]} (${toS16(this.latchA)}), Latch B ← ${REG_NAMES[mi.b]} (${toS16(this.latchB)})`;

    this._currentSubcyclesText.push(text);
    for (const id of active) this._accumulatedActive.add(id);
    this.subcycleExecuted = 2;
    this.nextSubcycle = 3;

    this.lastTrace = {
      cycle: this.microCycles,
      mpcExecuted: mpcCurrent,
      nextMpc: mpcCurrent,
      subcycle: 2,
      nextSubcycle: 3,
      subcycleMode: true,
      microText: mi.text,
      description: `${isPt ? "[Subciclo 2/4]" : "[Subcycle 2/4]"} ${mi.getComment(this.lang)}`,
      subcycles: this._currentSubcyclesText.slice(),
      active: [...active].sort(),
      cacheEvent: null,
      cacheUsed: null,
      macroDone: false,
    };
    return this.lastTrace;
  }

  _runSubcycle3() {
    const isPt = this.lang === "pt";
    const mi = this._miInExecution;
    const mpcCurrent = this._mpcInExecution;
    const usesA = this._usesACurrent;
    const active = new Set();

    let amuxOrigin;
    if (mi.amux === AMUX_MBR) {
      this.amuxIn = this.mbr;
      active.add("MBR");
      active.add("FIO_MBR_AMUX");
      active.add("AMUX");
      amuxOrigin = `MBR (${toS16(this.mbr)})`;
    } else {
      this.amuxIn = this.latchA;
      if (usesA) {
        active.add("LATCH_A");
        active.add("FIO_LATCHA_AMUX");
        active.add("AMUX");
      }
      amuxOrigin = `Latch A (${toS16(this.latchA)})`;
    }

    let aluResult;
    let opName;
    if (mi.alu === ALU_ADD) {
      aluResult = toU16(this.amuxIn + this.latchB);
      opName = "A + B";
    } else if (mi.alu === ALU_AND) {
      aluResult = toU16(this.amuxIn & this.latchB);
      opName = "A AND B";
    } else if (mi.alu === ALU_A) {
      aluResult = toU16(this.amuxIn);
      opName = "A";
    } else {
      aluResult = toU16(~this.amuxIn);
      opName = "NOT A";
    }

    this.aluOut = aluResult;
    this.flagN = aluResult & 0x8000 ? 1 : 0;
    this.flagZ = aluResult === 0 ? 1 : 0;

    const usesAlu =
      usesA ||
      mi.amux === AMUX_MBR ||
      ((mi.alu === ALU_ADD || mi.alu === ALU_AND) &&
        (mi.enc === 1 || mi.mbr === 1 || mi.cond === COND_N || mi.cond === COND_Z));
    if (usesAlu) {
      active.add("FIO_AMUX_ULA");
      active.add("ULA");
      active.add("FIO_ULA_SH");
      active.add("DESLOCADOR");
      if (mi.alu === ALU_ADD || mi.alu === ALU_AND) {
        active.add("LATCH_B");
        active.add("FIO_LATCHB_ULA");
      }
    }

    let shName;
    if (mi.sh === SH_LEFT) {
      this.shifterOut = toU16(aluResult << 1);
      shName = "lshift(1)";
    } else if (mi.sh === SH_RIGHT) {
      const sign = aluResult & 0x8000;
      this.shifterOut = toU16((aluResult >>> 1) | sign);
      shName = "rshift(1)";
    } else {
      this.shifterOut = aluResult;
      shName = isPt ? "sem desloc." : "none";
    }

    let marMsg = "";
    if (mi.mar === 1) {
      this.mar = this.latchB & 0x0fff;
      active.add("LATCH_B");
      active.add("FIO_LATCHB_MAR");
      active.add("MAR");
      marMsg = ` | MAR ← ${this.mar} (${toHex12(this.mar)})`;
    }

    const aluLabel = isPt ? "ULA" : "ALU";
    const text = isPt
      ? `Subciclo 3 (ULA/SH): AMUX=${amuxOrigin}, ${aluLabel}(${opName})=${toHex16(aluResult)} [N=${this.flagN}, Z=${this.flagZ}], SH(${shName})=${toHex16(this.shifterOut)}${marMsg}`
      : `Subcycle 3 (ALU/SH): AMUX=${amuxOrigin}, ${aluLabel}(${opName})=${toHex16(aluResult)} [N=${this.flagN}, Z=${this.flagZ}], SH(${shName})=${toHex16(this.shifterOut)}${marMsg}`;

    this._currentSubcyclesText.push(text);
    for (const id of active) this._accumulatedActive.add(id);
    this.subcycleExecuted = 3;
    this.nextSubcycle = 4;

    this.lastTrace = {
      cycle: this.microCycles,
      mpcExecuted: mpcCurrent,
      nextMpc: mpcCurrent,
      subcycle: 3,
      nextSubcycle: 4,
      subcycleMode: true,
      microText: mi.text,
      description: `${isPt ? "[Subciclo 3/4]" : "[Subcycle 3/4]"} ${mi.getComment(this.lang)}`,
      subcycles: this._currentSubcyclesText.slice(),
      active: [...active].sort(),
      cacheEvent: null,
      cacheUsed: null,
      macroDone: false,
    };
    return this.lastTrace;
  }

  _runSubcycle4() {
    const isPt = this.lang === "pt";
    const mi = this._miInExecution;
    const mpcCurrent = this._mpcInExecution;
    const active = new Set();
    const actions = [];

    if (mi.enc === 1) {
      if (!READONLY_REGS.has(mi.c)) {
        this.registers[mi.c] = this.shifterOut;
      }
      active.add("DESLOCADOR");
      active.add("BUS_C");
      active.add("BANCO_REGS");
      actions.push(
        `${REG_NAMES[mi.c]} ← ${toS16(this.shifterOut)} (${toHex16(this.shifterOut)})`,
      );
    }

    if (mi.mbr === 1) {
      this.mbr = this.shifterOut;
      active.add("DESLOCADOR");
      active.add("BUS_C");
      active.add("MBR");
      actions.push(`MBR ← ${toHex16(this.mbr)}`);
    }

    let cacheEvent = null;
    let cacheUsed = null;

    if (mi.rd === 1) {
      this.wrCycles = 0;
      this.rdCycles += 1;
      if (this.rdCycles === 1) {
        this.readIsInstruction = mpcCurrent === 0;
        cacheUsed = this.readIsInstruction ? "ICACHE" : "DCACHE";
        active.add("MAR");
        active.add(cacheUsed);
        actions.push(
          isPt
            ? `RD ciclo 1/2 (${this.readIsInstruction ? "I-Cache" : "D-Cache"} em ${toHex12(this.mar)})`
            : `RD cycle 1/2 (${this.readIsInstruction ? "I-Cache" : "D-Cache"} at ${toHex12(this.mar)})`,
        );
      } else {
        const targetCache = this.readIsInstruction ? this.iCache : this.dCache;
        cacheUsed = this.readIsInstruction ? "ICACHE" : "DCACHE";
        const { value: readVal, hit, event } = targetCache.read(this.mar);
        this.mbr = readVal;
        this.rdCycles = 0;
        cacheEvent = event;
        active.add("MAR");
        active.add("MBR");
        active.add(cacheUsed);
        if (!hit) active.add("RAM");
        const cacheLabel = this.readIsInstruction ? "I-Cache" : "D-Cache";
        let detail;
        if (hit) {
          detail = `${cacheLabel} HIT`;
        } else {
          const cat = formatMissCategory(event.missCategory, this.lang) || "MISS";
          const extras = [];
          if (event.stallCycles) extras.push(`+${event.stallCycles} stall`);
          if (event.writeBack) extras.push("Write-Back");
          const suffix = extras.length > 0 ? ` (${extras.join(", ")})` : "";
          detail = `${cacheLabel} MISS [${cat}] → RAM${suffix}`;
        }
        actions.push(
          isPt
            ? `RD ciclo 2/2 (${detail}): MBR ← ${toHex16(readVal)}`
            : `RD cycle 2/2 (${detail}): MBR ← ${toHex16(readVal)}`,
        );
      }
    } else {
      this.rdCycles = 0;
    }

    if (mi.wr === 1) {
      this.rdCycles = 0;
      this.wrCycles += 1;
      cacheUsed = "DCACHE";
      if (this.wrCycles === 1) {
        active.add("MAR");
        active.add("MBR");
        active.add("DCACHE");
        actions.push(
          isPt
            ? `WR ciclo 1/2 (D-Cache em ${toHex12(this.mar)})`
            : `WR cycle 1/2 (D-Cache at ${toHex12(this.mar)})`,
        );
      } else {
        const { hit, event } = this.dCache.write(this.mar, this.mbr);
        let flushedForCoherence = false;
        if (this.iCache.hasAddress(this.mar)) {
          flushedForCoherence = this.dCache.flushAddress(this.mar);
          this.iCache.invalidateAddress(this.mar);
        }
        this.wrCycles = 0;
        cacheEvent = event;
        active.add("MAR");
        active.add("MBR");
        active.add("DCACHE");
        const touchedRam =
          this.dCache.writePolicy === "write_through" ||
          !hit ||
          Boolean(event.writeBack) ||
          flushedForCoherence;
        if (touchedRam) active.add("RAM");
        const polLabel =
          this.dCache.writePolicy === "write_through" ? "Write-Through" : "Write-Back";
        let detail;
        if (hit) {
          const hitExtra =
            this.dCache.writePolicy === "write_through"
              ? " + RAM"
              : flushedForCoherence
                ? isPt
                  ? " (Flush p/ I-Cache)"
                  : " (Flushed for I-Cache)"
                : " (Dirty=1)";
          detail = `D-Cache HIT • ${polLabel}${hitExtra}`;
        } else {
          const cat = formatMissCategory(event.missCategory, this.lang) || "MISS";
          const alloc = event.allocated ? "Write-Alloc" : "No-Write-Alloc";
          const extras = [alloc];
          if (event.writeBack) extras.push(isPt ? "Evicção WB" : "Eviction WB");
          if (flushedForCoherence) extras.push(isPt ? "Flush Coerência" : "Coherence Flush");
          if (event.stallCycles) extras.push(`+${event.stallCycles} stall`);
          detail = `D-Cache MISS [${cat}] • ${polLabel} (${extras.join(", ")})`;
        }
        actions.push(
          isPt
            ? `WR ciclo 2/2 (${detail}): m[${toHex12(this.mar)}] ← ${toHex16(this.mbr)}`
            : `WR cycle 2/2 (${detail}): m[${toHex12(this.mar)}] ← ${toHex16(this.mbr)}`,
        );
      }
    } else {
      this.wrCycles = 0;
    }

    const branch =
      mi.cond === COND_ALWAYS ||
      (mi.cond === COND_N && this.flagN === 1) ||
      (mi.cond === COND_Z && this.flagZ === 1);
    this.mmuxBranched = branch;
    active.add("FIO_FLAGS_SEQ");
    active.add("LOGICA_SEQ");
    active.add("FIO_SEQ_MMUX");
    active.add("MMUX");
    active.add("FIO_MMUX_MPC");
    active.add("MPC");

    let nextMpc;
    if (branch) {
      nextMpc = mi.addr;
      active.add("ADDR");
    } else {
      nextMpc = (mpcCurrent + 1) & 0xff;
      active.add("FIO_MPC_INC");
      active.add("INCREMENTADOR");
      active.add("FIO_INC_MMUX");
    }

    this.mpc = nextMpc;
    this.microCycles += 1;

    const macroDone = nextMpc === 0 && mpcCurrent !== 0;
    if (macroDone) {
      this.macroCount += 1;
      const currentIr = this.registers[3];
      const newPc = this.registers[0] & 0x0fff;
      if ((currentIr & 0xf000) === 0x6000 && newPc === this.currentMacroPc) {
        this.halted = true;
        this.stopReason = "halt";
        actions.push(
          isPt
            ? "HALT detectado (JUMP para o próprio endereço)"
            : "HALT detected (JUMP to self)",
        );
      }
    }

    actions.push(
      isPt
        ? `Próximo MPC ← ${nextMpc}${branch ? " (desvio)" : " (MPC+1)"}`
        : `Next MPC ← ${nextMpc}${branch ? " (branch)" : " (MPC+1)"}`,
    );
    const text = isPt
      ? `Subciclo 4 (Escrita/Próx. MPC): ${actions.join(" | ")}`
      : `Subcycle 4 (Write/Next MPC): ${actions.join(" | ")}`;

    this._currentSubcyclesText.push(text);
    for (const id of active) this._accumulatedActive.add(id);
    this.subcycleExecuted = 4;
    this.nextSubcycle = 1;

    this.lastTrace = {
      cycle: this.microCycles,
      mpcExecuted: mpcCurrent,
      nextMpc,
      subcycle: 4,
      nextSubcycle: 1,
      subcycleMode: true,
      microText: mi.text,
      description: `${isPt ? "[Subciclo 4/4]" : "[Subcycle 4/4]"} ${mi.getComment(this.lang)}`,
      subcycles: this._currentSubcyclesText.slice(),
      active: [...active].sort(),
      cacheEvent,
      cacheUsed,
      macroDone,
    };

    const cacheSummary = cacheEvent
      ? `${cacheUsed === "ICACHE" ? "I-Cache" : "D-Cache"} ${cacheEvent.result}` +
        (cacheEvent.missCategory
          ? ` (${formatMissCategory(cacheEvent.missCategory, this.lang)})`
          : "")
      : "";

    this.history.push({
      cycle: this.microCycles,
      mpc: mpcCurrent,
      pc: this.registers[0] & 0x0fff,
      ac: toS16(this.registers[1]),
      text: mi.text,
      comment: mi.getComment(this.lang),
      cache: cacheSummary,
    });
    if (this.history.length > MAX_HISTORY) {
      this.history = this.history.slice(-MAX_HISTORY);
    }

    return this.lastTrace;
  }

  /** Executes one full microinstruction (all remaining subcycles 1..4). */
  stepMicro(_saveUndo = true) {
    if (this.halted) return this.lastTrace;
    if (_saveUndo) this._saveSnapshot();
    this.stopReason = null;

    while (!this.halted) {
      this.stepSubcycle(false);
      if (this.nextSubcycle === 1) break;
    }

    this.lastTrace = {
      ...this.lastTrace,
      active: [...this._accumulatedActive].sort(),
      subcycleMode: false,
      description: this._miInExecution
        ? this._miInExecution.getComment(this.lang)
        : this.lastTrace.description,
    };
    return this.lastTrace;
  }

  /** Executes microinstructions until the current macroinstruction completes (MPC == 0). */
  stepMacro(maxMicros = 40, _saveUndo = true) {
    if (this.halted) return [];
    if (_saveUndo) this._saveSnapshot();

    const steps = [];
    for (let i = 0; i < maxMicros; i += 1) {
      if (this.halted) break;
      const trace = this.stepMicro(false);
      steps.push(trace);
      if (this.mpc === 0) break;
    }
    return steps;
  }

  /** Runs until HALT, a breakpoint, or `maxMacros` (validated in 1..10000). */
  runAll(maxMacros = 500, respectBreakpoints = true) {
    if (
      typeof maxMacros !== "number" ||
      !Number.isInteger(maxMacros) ||
      maxMacros < 1 ||
      maxMacros > 10000
    ) {
      throw new RangeError(
        this.lang === "pt"
          ? `maxMacros deve ser um inteiro entre 1 e 10000 (recebido: ${String(maxMacros)}).`
          : `maxMacros must be an integer between 1 and 10000 (got ${String(maxMacros)}).`,
      );
    }
    if (this.halted) {
      this.stopReason = "halt";
      return 0;
    }

    this._saveSnapshot();
    this.stopReason = null;

    let executed = 0;
    const maxMicros = maxMacros * 40;

    for (let i = 0; i < maxMicros; i += 1) {
      const trace = this.stepMicro(false);
      if (trace.macroDone) {
        executed += 1;
      }
      if (this.halted) {
        this.stopReason = "halt";
        break;
      }
      if (respectBreakpoints) {
        if (this.breakpointsMpc.has(this.mpc)) {
          this.stopReason = "breakpoint_mpc";
          break;
        }
        if (this.mpc === 0 && this.breakpointsPc.has(this.registers[0] & 0x0fff)) {
          this.stopReason = "breakpoint_pc";
          break;
        }
      }
      if (executed >= maxMacros && this.mpc === 0) {
        break;
      }
    }

    if (!this.halted && this.stopReason === null) {
      this.stopReason = "limit";
    }

    return executed;
  }

  /** Returns the 79 active control-store microinstructions (0..78). */
  getControlStore() {
    return this.controlStore.slice(0, 79).map((mi) => mi.toObject(this.lang));
  }

  /** Exports the full serializable simulator state matching Contract A. */
  exportState() {
    const registers = REG_NAMES.map((name, index) => {
      const u16 = this.registers[index];
      return {
        index,
        name,
        u16,
        s16: toS16(u16),
        hex: toHex16(u16),
        bin: toBin16(u16),
        readonly: READONLY_REGS.has(index),
      };
    });

    const symbolsByAddr = new Map();
    for (const [label, addr] of Object.entries(this.symbols)) {
      symbolsByAddr.set(addr, label);
    }

    const selected = new Set();
    const addIfRoom = (addr) => {
      if (selected.size < MAX_VISIBLE_MEMORY) {
        selected.add(addr & 0x0fff);
      }
    };

    for (const entry of this.listing) addIfRoom(entry.address);
    for (const addr of Object.values(this.symbols)) addIfRoom(addr);
    const sp = this.registers[2] & 0x0fff;
    for (let e = Math.max(0, sp - 4); e < Math.min(4096, sp + 12); e += 1) addIfRoom(e);
    for (let e = 4088; e < 4096; e += 1) addIfRoom(e);
    for (let e = 0; e < this.memory.words.length; e += 1) {
      if (this.memory.words[e] !== 0) {
        addIfRoom(e);
        if (selected.size >= MAX_VISIBLE_MEMORY) break;
      }
    }
    const baseWindowEnd = Math.min(64, Math.max(32, this.listing.length + 12));
    for (let e = 0; e < baseWindowEnd; e += 1) {
      addIfRoom(e);
      if (selected.size >= MAX_VISIBLE_MEMORY) break;
    }

    const memory = [...selected]
      .sort((a, b) => a - b)
      .map((address) => {
        const u16 = this.memory.words[address];
        return {
          address,
          addressHex: toHex12(address),
          label: symbolsByAddr.get(address) || "",
          u16,
          s16: toS16(u16),
          hex: toHex16(u16),
          bin: toBin16(u16),
          disassembled: disassembleWord(u16, address, symbolsByAddr),
        };
      });

    const iCache = this.iCache.exportState();
    const dCache = this.dCache.exportState();
    const stallCycles = iCache.stallCycles + dCache.stallCycles;
    const totalCycles = this.microCycles + stallCycles;
    const cpiBase = this.macroCount > 0 ? round2(this.microCycles / this.macroCount) : 0;
    const cpiEffective = this.macroCount > 0 ? round2(totalCycles / this.macroCount) : 0;

    return {
      lang: this.lang,
      microCycles: this.microCycles,
      stallCycles,
      totalCycles,
      cpiBase,
      cpiEffective,
      totalRamTraffic: iCache.ramTraffic + dCache.ramTraffic,
      macroCount: this.macroCount,
      halted: this.halted,
      stopReason: this.stopReason,
      mpc: this.mpc,
      mar: this.mar,
      marHex: toHex12(this.mar),
      mbr: this.mbr,
      mbrS16: toS16(this.mbr),
      mbrHex: toHex16(this.mbr),
      latchA: this.latchA,
      latchAS16: toS16(this.latchA),
      latchB: this.latchB,
      latchBS16: toS16(this.latchB),
      amuxIn: this.amuxIn,
      aluOut: this.aluOut,
      aluOutS16: toS16(this.aluOut),
      shifterOut: this.shifterOut,
      shifterOutS16: toS16(this.shifterOut),
      flagN: this.flagN,
      flagZ: this.flagZ,
      mmuxBranched: this.mmuxBranched,
      subcycleExecuted: this.subcycleExecuted,
      nextSubcycle: this.nextSubcycle,
      inSubcycle: this.nextSubcycle !== 1,
      canUndo: this._undoStack.length > 0,
      undoCount: this._undoStack.length,
      breakpointsPc: [...this.breakpointsPc].sort((a, b) => a - b),
      breakpointsMpc: [...this.breakpointsMpc].sort((a, b) => a - b),
      mir: this.mir.toObject(this.lang),
      nextMir: this.controlStore[this.mpc].toObject(this.lang),
      registers,
      iCache,
      dCache,
      memory,
      listing: this.listing.slice(),
      trace: {
        ...this.lastTrace,
        subcycles: this.lastTrace.subcycles.slice(),
        active: this.lastTrace.active.slice(),
      },
      history: this.history.slice(-EXPORTED_HISTORY_LIMIT).reverse(),
    };
  }
}

/**
 * Runs the same MAC-1 assembly program across 6 classic L1 cache configurations.
 * @param {string} source
 * @param {number} [missPenalty=4] Clamped to 0..100.
 * @param {number} [maxMacros=500] Clamped to 1..5000.
 * @param {"pt"|"en"} [lang="pt"]
 */
export function compareCacheConfigs(source, missPenalty = 4, maxMacros = 500, lang = "pt") {
  const activeLang = normalizeLang(lang);
  const isPt = activeLang === "pt";

  if (typeof missPenalty !== "number" || !Number.isFinite(missPenalty)) {
    throw new RangeError(
      isPt
        ? `missPenalty deve ser um número finito (recebido: ${String(missPenalty)}).`
        : `missPenalty must be a finite number (got ${String(missPenalty)}).`,
    );
  }
  if (typeof maxMacros !== "number" || !Number.isFinite(maxMacros)) {
    throw new RangeError(
      isPt
        ? `maxMacros deve ser um número finito (recebido: ${String(maxMacros)}).`
        : `maxMacros must be a finite number (got ${String(maxMacros)}).`,
    );
  }

  const penalty = Math.max(0, Math.min(100, Math.trunc(missPenalty)));
  const limit = Math.max(1, Math.min(5000, Math.trunc(maxMacros)));

  const scenarios = [
    {
      name: isPt ? "Direto 4×1 • Bloco 1 • WT" : "Direct 4×1 • Block 1 • WT",
      description: isPt
        ? "4 palavras (sem localidade espacial)"
        : "4 words (no spatial locality)",
      numSets: 4, ways: 1, wordsPerBlock: 1,
      replacementPolicy: "lru", writePolicy: "write_through", writeAllocPolicy: "write_allocate",
    },
    {
      name: isPt ? "Direto 4×1 • Bloco 4 • WT" : "Direct 4×1 • Block 4 • WT",
      description: isPt
        ? "16 palavras (Mapeamento Direto clássico)"
        : "16 words (classic direct-mapped)",
      numSets: 4, ways: 1, wordsPerBlock: 4,
      replacementPolicy: "lru", writePolicy: "write_through", writeAllocPolicy: "write_allocate",
    },
    {
      name: isPt ? "Assoc. 2-vias LRU • Bloco 4 • WT" : "2-way Assoc. LRU • Block 4 • WT",
      description: isPt
        ? "16 palavras (2 conj. × 2 vias, LRU)"
        : "16 words (2 sets × 2 ways, LRU)",
      numSets: 2, ways: 2, wordsPerBlock: 4,
      replacementPolicy: "lru", writePolicy: "write_through", writeAllocPolicy: "write_allocate",
    },
    {
      name: isPt ? "Assoc. 2-vias FIFO • Bloco 4 • WT" : "2-way Assoc. FIFO • Block 4 • WT",
      description: isPt
        ? "16 palavras (2 conj. × 2 vias, FIFO)"
        : "16 words (2 sets × 2 ways, FIFO)",
      numSets: 2, ways: 2, wordsPerBlock: 4,
      replacementPolicy: "fifo", writePolicy: "write_through", writeAllocPolicy: "write_allocate",
    },
    {
      name: isPt ? "Assoc. 2-vias LRU • Bloco 4 • WB" : "2-way Assoc. LRU • Block 4 • WB",
      description: isPt
        ? "16 palavras (Write-Back + Write-Allocate)"
        : "16 words (Write-Back + Write-Allocate)",
      numSets: 2, ways: 2, wordsPerBlock: 4,
      replacementPolicy: "lru", writePolicy: "write_back", writeAllocPolicy: "write_allocate",
    },
    {
      name: isPt ? "Totalm. Assoc. LRU • Bloco 4 • WB" : "Fully Assoc. LRU • Block 4 • WB",
      description: isPt
        ? "16 palavras (1 conj. × 4 vias, zero conflito)"
        : "16 words (1 set × 4 ways, zero conflict)",
      numSets: 1, ways: 4, wordsPerBlock: 4,
      replacementPolicy: "lru", writePolicy: "write_back", writeAllocPolicy: "write_allocate",
    },
  ];

  return scenarios.map((cfg) => {
    const sim = new Mic1Simulator({ lang: activeLang });
    sim.configureCaches({
      numSets: cfg.numSets,
      ways: cfg.ways,
      wordsPerBlock: cfg.wordsPerBlock,
      replacementPolicy: cfg.replacementPolicy,
      writePolicy: cfg.writePolicy,
      writeAllocPolicy: cfg.writeAllocPolicy,
      missPenalty: penalty,
    });
    sim.loadAssembly(source);
    sim.runAll(limit, false);
    const st = sim.exportState();
    const ic = st.iCache;
    const dc = st.dCache;

    return {
      name: cfg.name,
      description: cfg.description,
      halted: st.halted,
      macroCount: st.macroCount,
      microCycles: st.microCycles,
      stallCycles: st.stallCycles,
      totalCycles: st.totalCycles,
      cpiEffective: st.cpiEffective,
      iCacheHit: ic.hitRate,
      dCacheHit: dc.hitRate,
      iCacheAmat: ic.amat,
      dCacheAmat: dc.amat,
      misses3c: {
        compulsory: ic.misses3c.compulsory + dc.misses3c.compulsory,
        capacity: ic.misses3c.capacity + dc.misses3c.capacity,
        conflict: ic.misses3c.conflict + dc.misses3c.conflict,
      },
      ramTraffic: st.totalRamTraffic,
      writeBacks: dc.writeBacks,
      dirtyLines: dc.dirtyLines,
    };
  });
}
