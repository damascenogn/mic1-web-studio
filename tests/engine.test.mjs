import test from "node:test";
import assert from "node:assert/strict";

import {
  REG_NAMES,
  REG_INDEX,
  READONLY_REGS,
  HARDWARE_CONSTANTS,
  MEMORY_SIZE,
  INITIAL_SP,
  toU16,
  toS16,
  toBin16,
  toHex16,
  toHex12,
} from "../src/engine/constants.js";
import { MainMemory } from "../src/engine/memory.js";
import { Microinstruction, createControlStore } from "../src/engine/microprogram.js";
import {
  AssemblyError,
  assemble,
  disassembleWord,
} from "../src/engine/assembler.js";
import { Cache, runAddressTrace } from "../src/engine/cache.js";
import {
  Mic1Simulator,
  compareCacheConfigs,
} from "../src/engine/processor.js";
import {
  convert16Bit,
  computeAlu16,
  decodeIeee754,
  encodeIeee754FromBits,
} from "../src/engine/converter.js";
import { MAC1_EXAMPLES, CACHE_TRACE_PRESETS } from "../src/examples.js";

const CONTRACT_B_IDS = new Set([
  "BANCO_REGS", "MAR", "MBR", "LATCH_A", "LATCH_B", "AMUX", "ULA",
  "DESLOCADOR", "INCREMENTADOR", "MMUX", "MPC", "ROM_CONTROLE", "MIR",
  "LOGICA_SEQ", "ICACHE", "DCACHE", "RAM", "BUS_A", "BUS_B", "BUS_C",
  "FIO_LATCHB_MAR", "FIO_LATCHA_AMUX", "FIO_MBR_AMUX", "FIO_AMUX_ULA",
  "FIO_LATCHB_ULA", "FIO_ULA_SH", "FIO_FLAGS_SEQ", "FIO_INC_MMUX",
  "FIO_MMUX_MPC", "FIO_MPC_ROM", "FIO_MPC_INC", "FIO_ROM_MIR", "ADDR",
  "FIO_SEQ_MMUX",
]);

function runProgram(source, opts = {}) {
  const sim = new Mic1Simulator();
  if (opts.cache) {
    sim.configureCaches(opts.cache);
  }
  sim.loadAssembly(source);
  sim.runAll(opts.maxMacros ?? 500, opts.respectBreakpoints ?? true);
  return { sim, state: sim.exportState() };
}

// ============================================================
// 1. Constants & Memory
// ============================================================

test("constants expose expected registers, hardware constants, and formatters", () => {
  assert.equal(REG_NAMES.length, 16);
  assert.equal(REG_INDEX.PC, 0);
  assert.equal(REG_INDEX.SP, 2);
  assert.equal(REG_INDEX["+1"], 6);
  assert.equal(REG_INDEX["-1"], 7);
  assert.equal(REG_INDEX.F, 15);
  assert.deepEqual([...READONLY_REGS].sort(), [5, 6, 7, 8, 9]);
  assert.equal(HARDWARE_CONSTANTS[5], 0x0000);
  assert.equal(HARDWARE_CONSTANTS[6], 0x0001);
  assert.equal(HARDWARE_CONSTANTS[7], 0xffff);
  assert.equal(HARDWARE_CONSTANTS[8], 0x0fff);
  assert.equal(HARDWARE_CONSTANTS[9], 0x00ff);
  assert.equal(MEMORY_SIZE, 4096);
  assert.equal(INITIAL_SP, 4096);

  assert.equal(toU16(-1), 65535);
  assert.equal(toU16(65536), 0);
  assert.equal(toS16(0xffff), -1);
  assert.equal(toS16(0x8000), -32768);
  assert.equal(toS16(0x7fff), 32767);
  assert.equal(toBin16(0x002a), "0000 0000 0010 1010");
  assert.equal(toHex16(42), "0x002A");
  assert.equal(toHex12(0x102a), "0x02A");
});

test("MainMemory supports read/write masking and loadProgram from Map and object", () => {
  const mem = new MainMemory();
  mem.write(0x1005, -2);
  assert.equal(mem.read(0x005), 0xfffe);

  mem.loadProgram(new Map([[10, 0x1234], [20, -1]]));
  assert.equal(mem.read(0x005), 0); // cleared before loading
  assert.equal(mem.read(10), 0x1234);
  assert.equal(mem.read(20), 0xffff);

  mem.loadProgram({ 3: 42, 4: 99 });
  assert.equal(mem.read(10), 0);
  assert.equal(mem.read(3), 42);
  assert.equal(mem.read(4), 99);
});

// ============================================================
// 2. Control Store / Microprogram
// ============================================================

test("createControlStore builds 256 microinstructions with canonical POPI micro 56", () => {
  const rom = createControlStore();
  assert.equal(rom.length, 256);
  assert.ok(rom[0] instanceof Microinstruction);
  assert.equal(rom[79].text, "nop");
  assert.equal(rom[255].text, "nop");

  // Micro 56: mar := sp; sp := sp + 1; rd; -> a="+1"(6), b="SP"(2)
  const mi56 = rom[56].toObject();
  assert.equal(mi56.aName, "+1");
  assert.equal(mi56.bName, "SP");
  assert.equal(mi56.cName, "SP");
  assert.equal(mi56.mar, 1);
  assert.equal(mi56.rd, 1);
  assert.equal(mi56.enc, 1);
  assert.equal(mi56.bits32.length, 32);
  assert.match(mi56.hex32, /^0x[0-9A-F]{8}$/);
  assert.ok(rom[2].encode32() > 0x7fffffff); // AMUX bit 31 = 1 stays unsigned!

  const expectedKeys = [
    "address", "text", "comment", "amux", "cond", "alu", "sh", "mbr", "mar",
    "rd", "wr", "enc", "c", "cName", "b", "bName", "a", "aName", "addr",
    "bits32", "hex32",
  ];
  for (const key of expectedKeys) {
    assert.ok(key in mi56, `missing key ${key}`);
  }
});

// ============================================================
// 3. Assembler & Disassembler
// ============================================================

test("assemble supports EQU, ORG with pending label, DATA lists, .BLOCK/RESW, bases, and comments", () => {
  const src = `
    // Leading comment
    BASE    EQU 0x10
    NEG:    EQU -5 # inline hash comment
    BIN_V   EQU 0b1010 ; inline semicolon
    OCT_V   EQU 0o12

    START:
            ORG BASE
            LODD VEC
            ADDD NEG_W
            STOD BUF
            HALT

    VEC:    DATA 10, -5, 0x0F, 0b11, 0o7, START
    ALT:    .WORD 1, 2
    ALT2:   WORD 3
    NEG_W:  DATA NEG
    BUF:    .BLOCK 3
    BUF2:   RESW 2
    INLINE_ORG: ORG 0x040
            DATA BIN_V, OCT_V
  `;

  const res = assemble(src);
  assert.equal(res.constants.BASE, 16);
  assert.equal(res.constants.NEG, -5);
  assert.equal(res.constants.BIN_V, 10);
  assert.equal(res.constants.OCT_V, 10);
  assert.equal(res.symbols.START, 16);
  assert.equal(res.symbols.INLINE_ORG, 0x040);

  // HALT at address 19 encodes JUMP 19
  assert.equal(res.memory.get(19), 0x6000 | 19);
  // VEC items
  assert.equal(res.memory.get(20), 10);
  assert.equal(res.memory.get(21), toU16(-5));
  assert.equal(res.memory.get(22), 15);
  assert.equal(res.memory.get(23), 3);
  assert.equal(res.memory.get(24), 7);
  assert.equal(res.memory.get(25), 16); // forward/backward ref to START
  assert.equal(res.memory.get(0x040), 10);
  assert.equal(res.memory.get(0x041), 10);

  const bufEntries = res.listing.filter((e) => e.address >= res.symbols.BUF && e.address < res.symbols.BUF + 3);
  assert.equal(bufEntries.length, 3);
  assert.ok(bufEntries.every((e) => e.word === 0 && e.isData === true));

  const buf2Entries = res.listing.filter((e) => e.address >= res.symbols.BUF2 && e.address < res.symbols.BUF2 + 2);
  assert.equal(buf2Entries.length, 2);
  assert.ok(buf2Entries.every((e) => e.word === 0 && e.isData === true));
});

test("assemble rejects invalid syntax, EQU shadowing, duplicates, overflow, and empty programs", () => {
  const cases = [
    ["empty", ""],
    ["comments only", "; nothing\n// still nothing\n# nope"],
    ["only EQU", "X EQU 5"],
    ["EQU shadows LODD", "LODD EQU 1\nHALT"],
    ["EQU shadows HALT", "HALT: EQU 1\nLOCO 0"],
    ["EQU shadows DATA", "DATA EQU 2\nLOCO 0"],
    ["EQU shadows .WORD", ".WORD EQU 2\nLOCO 0"],
    ["EQU shadows WORD", "WORD EQU 2\nLOCO 0"],
    ["EQU shadows ORG", "ORG EQU 2\nLOCO 0"],
    ["EQU shadows EQU", "EQU EQU 2\nLOCO 0"],
    ["EQU shadows .BLOCK", ".BLOCK EQU 2\nLOCO 0"],
    ["EQU shadows RESW", "RESW EQU 2\nLOCO 0"],
    ["duplicate symbol/constant", "FOO EQU 5\nFOO: HALT"],
    ["duplicate constant/symbol", "FOO: HALT\nFOO EQU 5"],
    ["DATA overflow high", "DATA 65536"],
    ["DATA overflow low", "DATA -32769"],
    ["DATA empty item", "DATA 1, , 3"],
    ["DATA trailing comma", "DATA 1, 2,"],
    ["DATA space separated", "DATA 1 2"],
    [".BLOCK zero", ".BLOCK 0"],
    [".BLOCK overflow", "ORG 4090\n.BLOCK 10"],
    ["ORG out of bounds", "ORG 4096\nHALT"],
    ["12-bit operand out of bounds", "LOCO 4096\nHALT"],
    ["8-bit operand out of bounds", "INSP 256\nHALT"],
    ["unknown mnemonic", "NOPE 1"],
    ["extra operand", "LOCO 1 2"],
    ["HALT operand", "HALT 1"],
    ["SWAP operand", "SWAP 1"],
  ];

  for (const [name, src] of cases) {
    assert.throws(
      () => assemble(src),
      (err) => err instanceof AssemblyError,
      `Expected AssemblyError for case: ${name}`,
    );
  }
});

test("disassembleWord handles 1-arg, HALT detection, plain object and Map symbols, and skips LOCO labels", () => {
  assert.equal(disassembleWord(0x7005), "LOCO 5");
  assert.equal(disassembleWord(0x6003, 3), "HALT");
  assert.equal(disassembleWord(0x6005, 3), "JUMP 5");
  assert.equal(disassembleWord(0x000a, 0, { 10: "VAR" }), "LODD 10 (VAR)");
  assert.equal(disassembleWord(0x000a, 0, new Map([[10, "VAR"]])), "LODD 10 (VAR)");
  assert.equal(disassembleWord(0x700a, 0, { 10: "VAR" }), "LOCO 10");
  assert.equal(disassembleWord(0xf400), "PUSH");
  assert.equal(disassembleWord(0xfc03), "INSP 3");
  assert.equal(disassembleWord(0xfe02), "DESP 2");
});

// ============================================================
// 4. All 23 MAC-1 Instructions, Examples, & Two's Complement Edges
// ============================================================

test("all 5 built-in MAC1_EXAMPLES halt cleanly with expected AC results", () => {
  const expected = {
    "01_soma_simples": 42,
    "02_laco_cache": 15,
    "03_subrotina_pilha": 14,
    "04_indireto_swap": 42,
    "05_conflito_cache": 38,
  };

  for (const ex of MAC1_EXAMPLES) {
    const { state } = runProgram(ex.code);
    assert.equal(state.halted, true, `${ex.id} should halt`);
    assert.equal(state.stopReason, "halt", `${ex.id} stopReason`);
    assert.equal(state.registers[REG_INDEX.AC].s16, expected[ex.id], `${ex.id} AC`);
  }
});

test("all 23 MAC-1 instructions execute correctly", () => {
  const src = `
    LOCO 100
    STOD X          ; STOD, LOCO
    LODD X          ; LODD
    ADDD TWENTY     ; ADDD -> 120
    SUBD FIVE       ; SUBD -> 115
    PUSH            ; PUSH (SP=4095, m[4095]=115)
    LOCO 50
    PUSH            ; PUSH (SP=4094, m[4094]=50)
    LODL 1          ; LODL -> 115
    ADDL 0          ; ADDL -> 165
    SUBL 0          ; SUBL -> 115
    STOL 0          ; STOL (m[4094]=115)
    POP             ; POP -> 115 (SP=4095)
    POP             ; POP -> 115 (SP=4096)

    ; Indirect PSHI / POPI
    LOCO SRC
    PSHI            ; m[4095] = 777 (SP=4095)
    LOCO DST
    POPI            ; m[DST] = 777 (SP=4096)

    ; SWAP, DESP, INSP
    DESP 3          ; SP=4093
    SWAP            ; AC=4093, SP=DST
    SWAP            ; AC=DST, SP=4093
    INSP 3          ; SP=4096

    ; Branches: JPOS, JZER, JNEG, JNZE, JUMP
    LOCO 0
    JZER Z_OK
    JUMP FAIL
Z_OK:
    JPOS P_OK       ; AC=0 must take JPOS!
    JUMP FAIL
P_OK:
    LODD NEG_ONE
    JPOS FAIL
    JNEG N_OK
    JUMP FAIL
N_OK:
    JNZE NZ_OK
    JUMP FAIL
NZ_OK:
    CALL SUB_FN
    SUBD DST_EXPECT ; AC should be 0
    JZER DONE
FAIL:
    LOCO 999
    HALT

SUB_FN:
    LODD DST
    RETN

X:          DATA 0
TWENTY:     DATA 20
FIVE:       DATA 5
NEG_ONE:    DATA -1
SRC:        DATA 777
DST:        DATA 0
DST_EXPECT: DATA 777

DONE:
    LODD DST
    HALT
  `;

  const { state } = runProgram(src);
  assert.equal(state.halted, true);
  assert.equal(state.registers[REG_INDEX.AC].s16, 777);
  assert.equal(state.registers[REG_INDEX.SP].u16, INITIAL_SP);
});

test("two's-complement edges (-32768, 32767) and JPOS with AC = 0", () => {
  const src = `
    ; 32767 + 1 wraps to -32768
    LODD MAX_S16
    ADDD ONE
    STOD WRAPPED_NEG
    JPOS BAD          ; -32768 is negative, must NOT jump
    JNEG NEG_OK
    JUMP BAD

NEG_OK:
    ; -32768 - 1 wraps to 32767
    SUBD ONE
    STOD WRAPPED_POS
    JNEG BAD
    LOCO 0
    JPOS ZERO_OK
    JUMP BAD

ZERO_OK:
    LODD WRAPPED_POS
    HALT

BAD:
    LOCO 0
    HALT

MAX_S16:     DATA 32767
ONE:         DATA 1
WRAPPED_NEG: DATA 0
WRAPPED_POS: DATA 0
  `;

  const { sim, state } = runProgram(src);
  assert.equal(state.halted, true);
  assert.equal(toS16(sim.memory.read(sim.symbols.WRAPPED_NEG)), -32768);
  assert.equal(toS16(sim.memory.read(sim.symbols.WRAPPED_POS)), 32767);
  assert.equal(state.registers[REG_INDEX.AC].s16, 32767);
});

// ============================================================
// 5. Cache Unit Tests, Policies, 3Cs, Trace, & Coherence
// ============================================================

test("Cache validates geometry, caps, penalties, and rejects empty/invalid policy strings", () => {
  const mem = new MainMemory();
  assert.throws(() => new Cache("c", mem, { numSets: 3, ways: 1, wordsPerBlock: 1 }), RangeError);
  assert.throws(() => new Cache("c", mem, { numSets: 4, ways: 1, wordsPerBlock: 3 }), RangeError);
  assert.throws(() => new Cache("c", mem, { numSets: 4, ways: 65, wordsPerBlock: 1 }), RangeError);
  assert.throws(() => new Cache("c", mem, { numSets: 16, ways: 16, wordsPerBlock: 1 }), RangeError); // 256 > 128
  assert.throws(() => new Cache("c", mem, { numSets: 1, ways: 1, wordsPerBlock: 32 }), RangeError); // > 16
  assert.throws(() => new Cache("c", mem, { missPenalty: -1 }), RangeError);
  assert.throws(() => new Cache("c", mem, { missPenalty: 101 }), RangeError);
  assert.throws(() => new Cache("c", mem, { hitTime: 0 }), RangeError);
  assert.throws(() => new Cache("c", mem, { replacementPolicy: "" }), RangeError);
  assert.throws(() => new Cache("c", mem, { replacementPolicy: "mru" }), RangeError);
  assert.throws(() => new Cache("c", mem, { writePolicy: "" }), RangeError);
  assert.throws(() => new Cache("c", mem, { writePolicy: "write_later" }), RangeError);
  assert.throws(() => new Cache("c", mem, { writeAllocPolicy: "" }), RangeError);
  assert.throws(() => new Cache("c", mem, { writeAllocPolicy: "maybe" }), RangeError);

  // Max allowed geometry: 128 total lines, 16 words per block
  const validMax = new Cache("max", mem, { numSets: 8, ways: 16, wordsPerBlock: 16, missPenalty: 100 });
  assert.equal(validMax.totalLines, 128);
});

test("Cache Write-Back keeps RAM stale until eviction or flush/flushAddress", () => {
  const mem = new MainMemory();
  mem.write(0x040, 10);
  mem.write(0x050, 20);
  const cache = new Cache("dc", mem, {
    numSets: 4,
    ways: 1,
    wordsPerBlock: 4,
    writePolicy: "write_back",
    writeAllocPolicy: "write_allocate",
    missPenalty: 4,
  });

  cache.write(0x040, 99);
  assert.equal(mem.read(0x040), 10); // RAM still has old value
  assert.equal(cache.countDirtyLines(), 1);
  assert.equal(cache.hasAddress(0x040), true);

  // Accessing 0x050 maps to same set 0 -> evicts dirty 0x040 block (write-back)
  const r = cache.read(0x050);
  assert.equal(r.hit, false);
  assert.equal(r.event.evicted, true);
  assert.equal(r.event.writeBack, true);
  assert.equal(mem.read(0x040), 99);
  assert.equal(cache.writeBacks, 1);

  // Dirty write + explicit flushAddress
  cache.write(0x050, 555);
  assert.equal(mem.read(0x050), 20);
  assert.equal(cache.flushAddress(0x050), true);
  assert.equal(cache.flushAddress(0x050), false); // no longer dirty
  assert.equal(mem.read(0x050), 555);

  // Dirty write + full flush()
  cache.write(0x051, 777);
  assert.equal(cache.flush(), 1);
  assert.equal(mem.read(0x051), 777);
});

test("Cache No-Write-Allocate bypasses cache on write miss", () => {
  const mem = new MainMemory();
  const cache = new Cache("dc", mem, {
    numSets: 4,
    ways: 1,
    wordsPerBlock: 4,
    writePolicy: "write_back",
    writeAllocPolicy: "no_write_allocate",
  });

  const { hit, event } = cache.write(0x040, 123);
  assert.equal(hit, false);
  assert.equal(event.allocated, false);
  assert.equal(cache.hasAddress(0x040), false);
  assert.equal(mem.read(0x040), 123);
});

test("LRU outperforms FIFO on the lru_vs_fifo preset and Random is deterministic", () => {
  const preset = CACHE_TRACE_PRESETS.find((p) => p.id === "lru_vs_fifo");
  const lruRes = runAddressTrace(preset.trace, {
    numSets: 1,
    ways: 2,
    wordsPerBlock: 1,
    replacementPolicy: "lru",
  });
  const fifoRes = runAddressTrace(preset.trace, {
    numSets: 1,
    ways: 2,
    wordsPerBlock: 1,
    replacementPolicy: "fifo",
  });
  assert.ok(lruRes.summary.hits > fifoRes.summary.hits, `LRU (${lruRes.summary.hits}) > FIFO (${fifoRes.summary.hits})`);

  // Mulberry32 determinism
  const mem1 = new MainMemory();
  const mem2 = new MainMemory();
  const r1 = new Cache("r1", mem1, { numSets: 1, ways: 2, wordsPerBlock: 1, replacementPolicy: "random", randomSeed: 77 });
  const r2 = new Cache("r2", mem2, { numSets: 1, ways: 2, wordsPerBlock: 1, replacementPolicy: "random", randomSeed: 77 });
  const seq = [0, 1, 2, 0, 3, 1, 2, 3, 0, 1];
  const hits1 = seq.map((a) => r1.read(a).hit);
  const hits2 = seq.map((a) => r2.read(a).hit);
  assert.deepEqual(hits1, hits2);

  // RestoreState restores PRNG state accurately
  const snap = r1.cloneState();
  const nextA = [4, 5, 0, 2, 1].map((a) => r1.read(a).hit);
  r1.restoreState(snap);
  const nextB = [4, 5, 0, 2, 1].map((a) => r1.read(a).hit);
  assert.deepEqual(nextA, nextB);
});

test("Example 05 exposes 3Cs conflict misses in direct-mapped and eliminates them when fully associative", () => {
  const ex5 = MAC1_EXAMPLES.find((e) => e.id === "05_conflito_cache");
  const dm = runProgram(ex5.code, {
    cache: {
      numSets: 4,
      ways: 1,
      wordsPerBlock: 4,
      writePolicy: "write_back",
      writeAllocPolicy: "write_allocate",
    },
  }).state;
  const fa = runProgram(ex5.code, {
    cache: {
      numSets: 1,
      ways: 4,
      wordsPerBlock: 4,
      writePolicy: "write_back",
      writeAllocPolicy: "write_allocate",
    },
  }).state;

  assert.ok(dm.dCache.misses3c.conflict > 0, "Direct-mapped must incur conflict misses");
  assert.ok(dm.dCache.writeBacks > 0, "Direct-mapped WB must trigger write-backs on conflict eviction");
  assert.equal(fa.dCache.misses3c.conflict, 0, "Fully associative must have 0 conflict misses");
});

test("runAddressTrace executes all presets and supports implicit reads and writes without value", () => {
  for (const preset of CACHE_TRACE_PRESETS) {
    const res = runAddressTrace(preset.trace, { numSets: 4, ways: 1, wordsPerBlock: 4 });
    assert.ok(res.summary.accesses > 0);
    assert.equal(res.events.length, res.summary.accesses);
  }
  const mixed = runAddressTrace("0x010\nW 16\nW 0x010 55\nR 0x010", {
    numSets: 4,
    ways: 1,
    wordsPerBlock: 4,
  });
  assert.equal(mixed.summary.accesses, 4);
  assert.equal(mixed.summary.reads, 2);
  assert.equal(mixed.summary.writes, 2);
  assert.equal(mixed.events[3].value, 55);
});

test("Write-Back + I-Cache coherence fix executes self-modified instruction instead of stale RAM", () => {
  // Loop modifies TARGET from `LOCO 1` (0x7001) to `LOCO 42` (0x702A) while TARGET is already in I-Cache!
  const src = `
        LOCO 0
        STOD DONE_FLAG

TARGET: LOCO 1          ; Modified on first pass to LOCO 42 (0x702A)
        STOD RES        ; First pass stores 1, second pass stores 42
        LODD DONE_FLAG
        JNZE FIN        ; Exit after second pass

        LOCO 1
        STOD DONE_FLAG
        LODD NEW_INSTR  ; 0x702A = LOCO 42
        STOD TARGET     ; Writes to an address currently cached in I-Cache under Write-Back!
        JUMP TARGET     ; Must fetch the NEW LOCO 42 from RAM, not stale LOCO 1!

FIN:    LODD RES
        HALT

DONE_FLAG: DATA 0
RES:       DATA 0
NEW_INSTR: DATA 0x702A  ; LOCO 42
  `;

  const sim = new Mic1Simulator();
  sim.configureCaches({
    numSets: 4,
    ways: 1,
    wordsPerBlock: 4,
    writePolicy: "write_back",
    writeAllocPolicy: "write_allocate",
    missPenalty: 4,
  });
  sim.loadAssembly(src);

  // Confirm TARGET starts in I-Cache before STOD TARGET runs, and RAM receives flush on write
  let sawRamOnCoherenceWrite = false;
  for (let i = 0; i < 400 && !sim.halted; i += 1) {
    const t = sim.stepMicro();
    if (
      t.cacheUsed === "DCACHE" &&
      t.cacheEvent &&
      t.cacheEvent.type === "WRITE" &&
      t.cacheEvent.address === sim.symbols.TARGET
    ) {
      sawRamOnCoherenceWrite = t.active.includes("RAM");
    }
  }
  const st = sim.exportState();
  assert.equal(st.halted, true);
  assert.equal(sawRamOnCoherenceWrite, true, "active must include RAM when coherence flush occurs");
  assert.equal(st.registers[REG_INDEX.AC].s16, 42, "CPU must execute self-modified LOCO 42");
});

// ============================================================
// 6. Processor: Subcycles, Undo, Breakpoints, History, Compare
// ============================================================

test("Processor executes subcycles 1->4 using only Contract B active IDs and supports undo", () => {
  const sim = new Mic1Simulator();
  sim.loadAssembly(MAC1_EXAMPLES[0].code);

  for (let phase = 1; phase <= 4; phase += 1) {
    const t = sim.stepSubcycle();
    assert.equal(t.subcycle, phase);
    assert.equal(t.nextSubcycle, phase === 4 ? 1 : phase + 1);
    assert.equal(t.subcycleMode, true);
    for (const id of t.active) {
      assert.ok(CONTRACT_B_IDS.has(id), `Unexpected active ID: ${id}`);
    }
  }

  assert.equal(sim.microCycles, 1);
  assert.equal(sim.exportState().inSubcycle, false);
  assert.equal(sim.exportState().canUndo, true);
  assert.equal(sim.exportState().undoCount, 4);

  assert.equal(sim.stepBack(), true);
  assert.equal(sim.microCycles, 0);
  assert.equal(sim.nextSubcycle, 4);

  // Undo after stepMicro and stepMacro
  sim.stepMicro();
  assert.equal(sim.microCycles, 1);
  sim.stepBack();
  assert.equal(sim.microCycles, 0);

  sim.stepMacro();
  assert.equal(sim.macroCount, 1);
  sim.stepBack();
  assert.equal(sim.macroCount, 0);

  // Undo after runAll
  sim.runAll(500);
  assert.equal(sim.halted, true);
  sim.stepBack();
  assert.equal(sim.halted, false);

  // configureCaches clears undo stack and stopReason
  sim.runAll(500);
  assert.equal(sim.stopReason, "halt");
  assert.ok(sim.exportState().undoCount > 0);
  sim.configureCaches({ numSets: 4, ways: 1, wordsPerBlock: 4, writePolicy: "write_back" });
  const afterCfg = sim.exportState();
  assert.equal(afterCfg.canUndo, false);
  assert.equal(afterCfg.undoCount, 0);
  assert.equal(afterCfg.stopReason, null);
});

test("Undo supports flushDataCache and enforces cap of 80", () => {
  const sim = new Mic1Simulator();
  sim.configureCaches({ numSets: 1, ways: 4, wordsPerBlock: 4, writePolicy: "write_back" });
  sim.loadAssembly(MAC1_EXAMPLES[4].code);
  sim.runAll(500);
  assert.ok(sim.dCache.countDirtyLines() > 0);
  const dirtyBefore = sim.dCache.countDirtyLines();
  assert.ok(sim.flushDataCache() > 0);
  assert.equal(sim.dCache.countDirtyLines(), 0);
  assert.equal(sim.stepBack(), true);
  assert.equal(sim.dCache.countDirtyLines(), dirtyBefore);

  // Cap check
  sim.loadAssembly(MAC1_EXAMPLES[1].code);
  for (let i = 0; i < 100; i += 1) {
    sim.stepSubcycle();
  }
  assert.equal(sim.exportState().undoCount, 80);
});

test("Breakpoints on PC and MPC, stopReason, runAll bounds, and history export", () => {
  const sim = new Mic1Simulator();
  sim.loadAssembly(MAC1_EXAMPLES[1].code);

  // Validation on runAll maxMacros
  assert.throws(() => sim.runAll(0), RangeError);
  assert.throws(() => sim.runAll(10001), RangeError);
  assert.throws(() => sim.runAll(NaN), RangeError);

  // PC breakpoint
  assert.equal(sim.toggleBreakpointPc(2), true);
  sim.runAll(500, true);
  assert.equal(sim.stopReason, "breakpoint_pc");
  assert.equal(sim.registers[0], 2);
  assert.equal(sim.toggleBreakpointPc(2), false);

  // MPC breakpoint
  assert.equal(sim.toggleBreakpointMpc(1), true);
  sim.runAll(500, true);
  assert.equal(sim.stopReason, "breakpoint_mpc");
  assert.equal(sim.mpc, 1);

  // Limit stopReason
  sim.clearBreakpoints();
  sim.loadAssembly(MAC1_EXAMPLES[1].code);
  sim.runAll(3, true);
  assert.equal(sim.stopReason, "limit");
  assert.equal(sim.halted, false);

  // Enriched history in reverse order, capped at 120
  sim.runAll(500, true);
  const st = sim.exportState();
  assert.ok(st.history.length > 0 && st.history.length <= 120);
  assert.ok(st.history[0].cycle > st.history[st.history.length - 1].cycle);
  for (const key of ["cycle", "mpc", "pc", "ac", "text", "comment", "cache"]) {
    assert.ok(key in st.history[0]);
  }

  // Exact Contract A top-level keys
  const requiredStateKeys = [
    "microCycles", "stallCycles", "totalCycles", "cpiBase", "cpiEffective",
    "totalRamTraffic", "macroCount", "halted", "stopReason", "mpc", "mar",
    "marHex", "mbr", "mbrS16", "mbrHex", "latchA", "latchAS16", "latchB",
    "latchBS16", "amuxIn", "aluOut", "aluOutS16", "shifterOut", "shifterOutS16",
    "flagN", "flagZ", "mmuxBranched", "subcycleExecuted", "nextSubcycle",
    "inSubcycle", "canUndo", "undoCount", "breakpointsPc", "breakpointsMpc",
    "mir", "nextMir", "registers", "iCache", "dCache", "memory", "listing",
    "trace", "history",
  ];
  for (const key of requiredStateKeys) {
    assert.ok(key in st, `exportState missing ${key}`);
  }
  assert.ok(st.memory.length <= 512);
  assert.equal(sim.getControlStore().length, 79);
});

test("compareCacheConfigs returns 6 scenarios and clamps parameters", () => {
  const results = compareCacheConfigs(MAC1_EXAMPLES[4].code, 250, 9999);
  assert.equal(results.length, 6);
  for (const r of results) {
    assert.equal(r.halted, true);
    assert.ok(r.macroCount > 0);
    assert.ok("misses3c" in r && "compulsory" in r.misses3c);
    assert.ok("ramTraffic" in r && "writeBacks" in r && "dirtyLines" in r);
  }
});

// ============================================================
// 7. Converter, ALU 16-bit, IEEE-754
// ============================================================

test("convert16Bit handles dec, u16, hex, oct, bin and invalid inputs", () => {
  const neg = convert16Bit("-1", "dec");
  assert.equal(neg.ok, true);
  assert.equal(neg.u16, 65535);
  assert.equal(neg.s16, -1);
  assert.equal(neg.hex, "0xFFFF");
  assert.equal(neg.bin, "1111 1111 1111 1111");
  assert.equal(neg.binRaw, "1111111111111111");
  assert.equal(neg.oct, "0o177777");
  assert.equal(neg.onesComplementBin, "1111 1111 1111 1110");
  assert.equal(neg.twosComplementBin, "1111 1111 1111 1111");
  assert.equal(neg.twosSteps.length, 3);

  const minS = convert16Bit("-32768", "dec");
  assert.equal(minS.ok, true);
  assert.equal(minS.hex, "0x8000");

  assert.equal(convert16Bit("65535", "u16").s16, -1);
  assert.equal(convert16Bit("0x002A", "hex").s16, 42);
  assert.equal(convert16Bit("0o52", "oct").s16, 42);
  assert.equal(convert16Bit("0b0010 1010", "bin").s16, 42);

  assert.equal(convert16Bit("32768", "dec").ok, false);
  assert.equal(convert16Bit("-1", "u16").ok, false);
  assert.equal(convert16Bit("0x10000", "hex").ok, false);
  assert.equal(convert16Bit("1".repeat(17), "bin").ok, false);
  assert.equal(convert16Bit("", "dec").ok, false);
});

test("computeAlu16 covers all 9 operations and N/Z/C/V flags", () => {
  const ovAdd = computeAlu16(32767, 1, "add");
  assert.equal(ovAdd.s16, -32768);
  assert.deepEqual(ovAdd.flags, { N: 1, Z: 0, C: 0, V: 1 });

  const cAdd = computeAlu16(-1, 1, "add");
  assert.equal(cAdd.u16, 0);
  assert.deepEqual(cAdd.flags, { N: 0, Z: 1, C: 1, V: 0 });

  const ovSub = computeAlu16(-32768, 1, "sub");
  assert.equal(ovSub.s16, 32767);
  assert.deepEqual(ovSub.flags, { N: 0, Z: 0, C: 0, V: 1 });

  const borrowSub = computeAlu16(0, 1, "sub");
  assert.equal(borrowSub.s16, -1);
  assert.deepEqual(borrowSub.flags, { N: 1, Z: 0, C: 1, V: 0 });

  assert.equal(computeAlu16(0x0f0f, 0x00ff, "and").u16, 0x000f);
  assert.equal(computeAlu16(0x0f00, 0x00f0, "or").u16, 0x0ff0);
  assert.equal(computeAlu16(0x00ff, 0x0f0f, "xor").u16, 0x0ff0);
  assert.equal(computeAlu16(0x0000, 0, "not_a").u16, 0xffff);

  const shl = computeAlu16(0x4000, 0, "shl");
  assert.equal(shl.u16, 0x8000);
  assert.deepEqual(shl.flags, { N: 1, Z: 0, C: 0, V: 1 });

  const shrA = computeAlu16(-4, 0, "shr_arith");
  assert.equal(shrA.s16, -2);
  assert.equal(shrA.flags.N, 1);

  const shrL = computeAlu16(-4, 0, "shr_logic");
  assert.equal(shrL.u16, 0x7ffe);
  assert.equal(shrL.flags.N, 0);

  assert.throws(() => computeAlu16(1, 2, "invalid"));
});

test("decodeIeee754 and encodeIeee754FromBits handle -12.5, 0, -0, Infinity, NaN, and subnormal", () => {
  const neg125 = decodeIeee754(-12.5);
  assert.equal(neg125.ok, true);
  assert.equal(neg125.hex, "0xC1480000");
  assert.equal(neg125.sign, 1);
  assert.equal(neg125.expBits, "10000010");
  assert.equal(neg125.expUnbiased, 3);
  assert.equal(neg125.classification, "Normal");
  assert.equal(neg125.actualValue, -12.5);

  const roundtrip = encodeIeee754FromBits("1 10000010 10010000000000000000000");
  assert.equal(roundtrip.ok, true);
  assert.equal(roundtrip.hex, "0xC1480000");
  assert.equal(roundtrip.actualValue, -12.5);

  const zero = decodeIeee754(0);
  assert.equal(zero.classification, "+0");
  assert.equal(zero.hex, "0x00000000");

  const negZero = decodeIeee754("-0");
  assert.equal(negZero.classification, "-0");
  assert.equal(negZero.hex, "0x80000000");

  const posInf = decodeIeee754(Infinity);
  assert.equal(posInf.classification, "+Infinito");
  assert.equal(posInf.hex, "0x7F800000");

  const negInf = decodeIeee754(-Infinity);
  assert.equal(negInf.classification, "-Infinito");
  assert.equal(negInf.hex, "0xFF800000");

  const nan = decodeIeee754(NaN);
  assert.equal(nan.classification, "NaN");
  assert.ok(Number.isNaN(nan.actualValue));

  const sub = encodeIeee754FromBits("00000000000000000000000000000001");
  assert.equal(sub.ok, true);
  assert.equal(sub.classification, "Subnormal");
  assert.equal(sub.expUnbiased, -126);

  assert.equal(decodeIeee754("").ok, false);
  assert.equal(encodeIeee754FromBits("101").ok, false);
  assert.equal(encodeIeee754FromBits("0".repeat(31) + "2").ok, false);
});

// ============================================================
// 8. Station 1A: Trace Cap & Strict PT/EN Localization
// ============================================================

test("runAddressTrace enforces 5000-operation cap with localized RangeError", () => {
  const okTrace = Array.from({ length: 5000 }, (_, i) => `R ${i & 0x0fff}`).join("\n");
  const okRes = runAddressTrace(okTrace, { numSets: 4, ways: 1, wordsPerBlock: 4 }, "pt");
  assert.equal(okRes.summary.accesses, 5000);

  const tooLong = `${okTrace}\n; comment ignored\nR 0x001`;
  assert.throws(
    () => runAddressTrace(tooLong, { numSets: 4, ways: 1, wordsPerBlock: 4 }, "pt"),
    (err) => err instanceof RangeError && /5000/.test(err.message) && /limite/i.test(err.message),
  );
  assert.throws(
    () => runAddressTrace(tooLong, { numSets: 4, ways: 1, wordsPerBlock: 4, lang: "en" }),
    (err) => err instanceof RangeError && /5000/.test(err.message) && /limit/i.test(err.message),
  );
});

test("assemble emits pure PT or EN AssemblyError messages with error codes", () => {
  assert.throws(
    () => assemble("LODD EQU 1\nHALT", "pt"),
    (err) => err instanceof AssemblyError && err.code === "EQU_SHADOW" && /Linha 1:/.test(err.message) && !/Line 1:/i.test(err.message),
  );
  assert.throws(
    () => assemble("LODD EQU 1\nHALT", "en"),
    (err) => err instanceof AssemblyError && err.code === "EQU_SHADOW" && /Line 1:/.test(err.message) && !/Linha 1:/i.test(err.message),
  );
  assert.throws(
    () => assemble("", "pt"),
    (err) => err instanceof AssemblyError && err.code === "EMPTY_SOURCE" && /vazio/.test(err.message),
  );
  assert.throws(
    () => assemble("", "en"),
    (err) => err instanceof AssemblyError && err.code === "EMPTY_SOURCE" && /empty/.test(err.message),
  );
});

test("Mic1Simulator, ControlStore, and Cache stay strictly in PT or EN and switch via setLanguage", () => {
  const romPt = createControlStore("pt");
  const romEn = createControlStore("en");
  assert.match(romPt[0].toObject("pt").comment, /Busca instrução/);
  assert.match(romEn[0].toObject("en").comment, /Fetch instruction/);

  const simPt = new Mic1Simulator({ lang: "pt" });
  simPt.loadAssembly(MAC1_EXAMPLES[0].code);
  const initPt = simPt.exportState();
  assert.match(initPt.trace.microText, /Pronto para iniciar/);
  assert.match(initPt.trace.description, /Passo Subciclo/);
  assert.equal(initPt.iCache.mode, "Mapeamento Direto");

  simPt.stepMicro();
  const stPt = simPt.exportState();
  assert.match(stPt.trace.subcycles[0], /Subciclo 1 \(Busca Controle\)/);
  assert.match(stPt.trace.subcycles[3], /Próximo MPC/);
  assert.match(stPt.history[0].comment, /Busca instrução/);

  // Switch dynamically to EN
  simPt.setLanguage("en");
  const stEnAfter = simPt.exportState();
  assert.equal(stEnAfter.lang, "en");
  assert.equal(stEnAfter.iCache.mode, "Direct-Mapped");
  assert.match(stEnAfter.mir.comment, /Fetch instruction/);
  assert.match(stEnAfter.history[0].comment, /Fetch instruction/);
  assert.match(stEnAfter.trace.description, /Fetch instruction/);

  const simEn = new Mic1Simulator({ lang: "en" });
  simEn.loadAssembly(MAC1_EXAMPLES[0].code);
  simEn.stepMicro();
  const stEn = simEn.exportState();
  assert.match(stEn.trace.subcycles[0], /Subcycle 1 \(Control Fetch\)/);
  assert.match(stEn.trace.subcycles[3], /Next MPC/);
  assert.match(stEn.mir.comment, /Fetch instruction/);
  assert.match(stEn.nextMir.comment, /Increment PC/);
  assert.equal(stEn.dCache.mode, "Direct-Mapped");

  // Cache localized errors and modes
  const mem = new MainMemory();
  assert.throws(
    () => new Cache("c", mem, { numSets: 3, lang: "pt" }),
    (err) => err instanceof RangeError && /potência de 2/.test(err.message),
  );
  assert.throws(
    () => new Cache("c", mem, { numSets: 3, lang: "en" }),
    (err) => err instanceof RangeError && /power of 2/.test(err.message),
  );
});

test("compareCacheConfigs emits pure PT or EN names and descriptions without mixing", () => {
  const pt = compareCacheConfigs(MAC1_EXAMPLES[4].code, 4, 500, "pt");
  const en = compareCacheConfigs(MAC1_EXAMPLES[4].code, 4, 500, "en");
  assert.equal(pt.length, 6);
  assert.equal(en.length, 6);

  assert.match(pt[0].name, /Direto/);
  assert.match(pt[0].description, /palavras/);
  assert.doesNotMatch(pt[0].description, /words/);
  assert.match(pt[5].name, /Totalm\. Assoc\./);
  assert.match(pt[5].description, /conj\./);

  assert.match(en[0].name, /Direct/);
  assert.match(en[0].description, /words/);
  assert.doesNotMatch(en[0].description, /palavras/);
  assert.match(en[5].name, /Fully Assoc\./);
  assert.match(en[5].description, /set/);
});

test("convert16Bit, decodeIeee754, and encodeIeee754FromBits emit pure PT or EN text", () => {
  const cPt = convert16Bit("-5", "dec", "pt");
  const cEn = convert16Bit("-5", "dec", "en");
  assert.match(cPt.twosSteps[1], /Inverter/);
  assert.match(cEn.twosSteps[1], /Invert/);

  assert.match(convert16Bit("", "dec", "pt").error, /vazio/);
  assert.match(convert16Bit("", "dec", "en").error, /empty/);

  const infPt = decodeIeee754(Infinity, "pt");
  const infEn = decodeIeee754(Infinity, "en");
  assert.equal(infPt.classification, "+Infinito");
  assert.match(infPt.formula, /Expoente/);
  assert.equal(infEn.classification, "+Infinity");
  assert.match(infEn.formula, /Exponent/);

  const encPt = encodeIeee754FromBits("11111111100000000000000000000000", "pt");
  const encEn = encodeIeee754FromBits("11111111100000000000000000000000", "en");
  assert.equal(encPt.classification, "-Infinito");
  assert.equal(encEn.classification, "-Infinity");

  assert.match(encodeIeee754FromBits("101", "pt").error, /Esperados/);
  assert.match(encodeIeee754FromBits("101", "en").error, /Expected/);
});

