/**
 * Control Store (256 x 32-bit words) containing Tanenbaum's canonical
 * MIC-1 microprogram (addresses 0..78; 79..255 filled with nop).
 *
 * 32-bit MIR word layout:
 *   Bit 31     : AMUX (1 bit)  - 0 = Latch A, 1 = MBR
 *   Bits 30-29 : COND (2 bits) - 0 = none, 1 = if N=1, 2 = if Z=1, 3 = always
 *   Bits 28-27 : ALU  (2 bits) - 0 = A+B, 1 = A AND B, 2 = A, 3 = NOT A
 *   Bits 26-25 : SH   (2 bits) - 0 = none, 1 = lshift, 2 = rshift (arith.)
 *   Bit 24     : MBR  (1 bit)  - 1 = write shifter output to MBR
 *   Bit 23     : MAR  (1 bit)  - 1 = write Latch B (low 12 bits) to MAR
 *   Bit 22     : RD   (1 bit)  - 1 = memory read signal
 *   Bit 21     : WR   (1 bit)  - 1 = memory write signal
 *   Bit 20     : ENC  (1 bit)  - 1 = enable write to register C
 *   Bits 19-16 : C    (4 bits) - destination register on C bus
 *   Bits 15-12 : B    (4 bits) - source register on B bus
 *   Bits 11-8  : A    (4 bits) - source register on A bus
 *   Bits 7-0   : ADDR (8 bits) - next microinstruction branch address
 */

import {
  REG_INDEX,
  REG_NAMES,
  AMUX_LATCH_A,
  AMUX_MBR,
  COND_NONE,
  COND_N,
  COND_Z,
  COND_ALWAYS,
  ALU_ADD,
  ALU_AND,
  ALU_A,
  ALU_NOT_A,
  SH_NONE,
  SH_LEFT,
} from "./constants.js";

export class Microinstruction {
  constructor({
    address,
    text,
    comment = "",
    amux = AMUX_LATCH_A,
    cond = COND_NONE,
    alu = ALU_A,
    sh = SH_NONE,
    mbr = 0,
    mar = 0,
    rd = 0,
    wr = 0,
    enc = 0,
    c = 0,
    b = 0,
    a = 0,
    addr = 0,
  }) {
    this.address = address;
    this.text = text;
    this.comment = comment;
    this.amux = amux;
    this.cond = cond;
    this.alu = alu;
    this.sh = sh;
    this.mbr = mbr;
    this.mar = mar;
    this.rd = rd;
    this.wr = wr;
    this.enc = enc;
    this.c = c;
    this.b = b;
    this.a = a;
    this.addr = addr;
  }

  /** Encodes all control fields into an unsigned 32-bit MIR word. */
  encode32() {
    return (
      (((this.amux & 0x1) << 31) |
        ((this.cond & 0x3) << 29) |
        ((this.alu & 0x3) << 27) |
        ((this.sh & 0x3) << 25) |
        ((this.mbr & 0x1) << 24) |
        ((this.mar & 0x1) << 23) |
        ((this.rd & 0x1) << 22) |
        ((this.wr & 0x1) << 21) |
        ((this.enc & 0x1) << 20) |
        ((this.c & 0xf) << 16) |
        ((this.b & 0xf) << 12) |
        ((this.a & 0xf) << 8) |
        (this.addr & 0xff)) >>>
      0
    );
  }

  /** Serializes this microinstruction to a plain object for UI/inspection. */
  toObject() {
    const word = this.encode32();
    return {
      address: this.address,
      text: this.text,
      comment: this.comment,
      amux: this.amux,
      cond: this.cond,
      alu: this.alu,
      sh: this.sh,
      mbr: this.mbr,
      mar: this.mar,
      rd: this.rd,
      wr: this.wr,
      enc: this.enc,
      c: this.c,
      cName: REG_NAMES[this.c],
      b: this.b,
      bName: REG_NAMES[this.b],
      a: this.a,
      aName: REG_NAMES[this.a],
      addr: this.addr,
      bits32: word.toString(2).padStart(32, "0"),
      hex32: `0x${word.toString(16).toUpperCase().padStart(8, "0")}`,
    };
  }
}

function mi(address, text, comment = "", fields = {}) {
  const resolved = { ...fields };
  for (const key of ["a", "b", "c"]) {
    if (typeof resolved[key] === "string") {
      if (!(resolved[key] in REG_INDEX)) {
        throw new Error(`Unknown register name '${resolved[key]}' at micro ${address}.`);
      }
      resolved[key] = REG_INDEX[resolved[key]];
    }
  }
  return new Microinstruction({ address, text, comment, ...resolved });
}

/**
 * Creates the 256-entry MIC-1 Control Store with instructions 0..78 populated.
 * @returns {Microinstruction[]}
 */
export function createControlStore() {
  const rom = Array.from(
    { length: 256 },
    (_, i) => mi(i, "nop", "Unused control store slot"),
  );

  const definitions = [
    // --- Fetch & Decode Entry ---
    mi(0, "mar := pc; rd;", "Fetch instruction: load PC into MAR and start I-Cache read", {
      b: "PC", mar: 1, rd: 1,
    }),
    mi(1, "pc := pc + 1; rd;", "Increment PC and complete instruction read into MBR", {
      a: "PC", b: "+1", alu: ALU_ADD, c: "PC", enc: 1, rd: 1,
    }),
    mi(2, "ir := mbr; if n then goto 28;", "Save instruction in IR; branch on bit 15 (0xxx vs 1xxx)", {
      amux: AMUX_MBR, alu: ALU_A, c: "IR", enc: 1, cond: COND_N, addr: 28,
    }),
    mi(3, "tir := lshift(ir + ir); if n then goto 19;", "Test bit 14 (00xx vs 01xx) and shift IR into TIR", {
      a: "IR", b: "IR", alu: ALU_ADD, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 19,
    }),
    mi(4, "tir := lshift(tir); if n then goto 11;", "Test bit 13 (000x vs 001x)", {
      a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 11,
    }),
    mi(5, "alu := tir; if n then goto 9;", "Test bit 12 (0000=LODD vs 0001=STOD)", {
      a: "TIR", alu: ALU_A, cond: COND_N, addr: 9,
    }),

    // --- 0000: LODD x (ac := m[x]) ---
    mi(6, "mar := ir; rd;", "LODD: load address x (low 12 bits of IR) into MAR and start D-Cache read", {
      b: "IR", mar: 1, rd: 1,
    }),
    mi(7, "rd;", "LODD/LODL: complete memory read into MBR", {
      rd: 1,
    }),
    mi(8, "ac := mbr; goto 0;", "LODD/LODL: move read data (MBR) to AC and return to fetch", {
      amux: AMUX_MBR, alu: ALU_A, c: "AC", enc: 1, cond: COND_ALWAYS, addr: 0,
    }),

    // --- 0001: STOD x (m[x] := ac) ---
    mi(9, "mar := ir; mbr := ac; wr;", "STOD: MAR gets x, MBR gets AC, start D-Cache write", {
      a: "AC", b: "IR", alu: ALU_A, mar: 1, mbr: 1, wr: 1,
    }),
    mi(10, "wr; goto 0;", "Complete write to D-Cache/RAM and return to fetch", {
      wr: 1, cond: COND_ALWAYS, addr: 0,
    }),

    // --- 0010: ADDD x / 0011: SUBD x ---
    mi(11, "alu := tir; if n then goto 15;", "Test bit 12 (0010=ADDD vs 0011=SUBD)", {
      a: "TIR", alu: ALU_A, cond: COND_N, addr: 15,
    }),
    mi(12, "mar := ir; rd;", "ADDD: load address x into MAR and start read", {
      b: "IR", mar: 1, rd: 1,
    }),
    mi(13, "rd;", "ADDD/ADDL: complete operand read into MBR", {
      rd: 1,
    }),
    mi(14, "ac := mbr + ac; goto 0;", "ADDD/ADDL: add MBR + AC and store in AC", {
      amux: AMUX_MBR, b: "AC", alu: ALU_ADD, c: "AC", enc: 1, cond: COND_ALWAYS, addr: 0,
    }),
    mi(15, "mar := ir; rd;", "SUBD: load address x into MAR and start read", {
      b: "IR", mar: 1, rd: 1,
    }),
    mi(16, "ac := ac + 1; rd;", "SUBD/SUBL: prepare two's complement (x - y = x + 1 + NOT y)", {
      a: "AC", b: "+1", alu: ALU_ADD, c: "AC", enc: 1, rd: 1,
    }),
    mi(17, "a := inv(mbr);", "SUBD/SUBL: invert operand bits (NOT MBR) into A", {
      amux: AMUX_MBR, alu: ALU_NOT_A, c: "A", enc: 1,
    }),
    mi(18, "ac := ac + a; goto 0;", "SUBD/SUBL: finish subtraction (AC + 1 + NOT MBR)", {
      a: "AC", b: "A", alu: ALU_ADD, c: "AC", enc: 1, cond: COND_ALWAYS, addr: 0,
    }),

    // --- 01xx: JPOS, JZER, JUMP, LOCO ---
    mi(19, "tir := lshift(tir); if n then goto 25;", "Test bit 13 (010x vs 011x)", {
      a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 25,
    }),
    mi(20, "alu := tir; if n then goto 23;", "Test bit 12 (0100=JPOS vs 0101=JZER)", {
      a: "TIR", alu: ALU_A, cond: COND_N, addr: 23,
    }),
    mi(21, "alu := ac; if n then goto 0;", "JPOS: if AC < 0 (N=1), do not jump and return to fetch", {
      a: "AC", alu: ALU_A, cond: COND_N, addr: 0,
    }),
    mi(22, "pc := band(ir, amask); goto 0;", "Branch taken: PC gets 12-bit address (IR AND AMASK)", {
      a: "IR", b: "AMASK", alu: ALU_AND, c: "PC", enc: 1, cond: COND_ALWAYS, addr: 0,
    }),
    mi(23, "alu := ac; if z then goto 22;", "JZER: if AC == 0 (Z=1), jump via micro 22", {
      a: "AC", alu: ALU_A, cond: COND_Z, addr: 22,
    }),
    mi(24, "goto 0;", "JZER: branch not taken (AC != 0), return to fetch", {
      cond: COND_ALWAYS, addr: 0,
    }),
    mi(25, "alu := tir; if n then goto 27;", "Test bit 12 (0110=JUMP vs 0111=LOCO)", {
      a: "TIR", alu: ALU_A, cond: COND_N, addr: 27,
    }),
    mi(26, "pc := band(ir, amask); goto 0;", "JUMP: unconditional branch to address x", {
      a: "IR", b: "AMASK", alu: ALU_AND, c: "PC", enc: 1, cond: COND_ALWAYS, addr: 0,
    }),
    mi(27, "ac := band(ir, amask); goto 0;", "LOCO: load 12-bit immediate (0..4095) into AC", {
      a: "IR", b: "AMASK", alu: ALU_AND, c: "AC", enc: 1, cond: COND_ALWAYS, addr: 0,
    }),

    // --- 10xx: LODL, STOL, ADDL, SUBL ---
    mi(28, "tir := lshift(ir + ir); if n then goto 40;", "Test bit 14 (10xx vs 11xx)", {
      a: "IR", b: "IR", alu: ALU_ADD, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 40,
    }),
    mi(29, "tir := lshift(tir); if n then goto 35;", "Test bit 13 (100x vs 101x)", {
      a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 35,
    }),
    mi(30, "alu := tir; if n then goto 33;", "Test bit 12 (1000=LODL vs 1001=STOL)", {
      a: "TIR", alu: ALU_A, cond: COND_N, addr: 33,
    }),
    mi(31, "a := ir + sp;", "LODL: compute effective address SP + x", {
      a: "IR", b: "SP", alu: ALU_ADD, c: "A", enc: 1,
    }),
    mi(32, "mar := a; rd; goto 7;", "LODL: start read at m[SP + x] and reuse micro 7", {
      b: "A", mar: 1, rd: 1, cond: COND_ALWAYS, addr: 7,
    }),
    mi(33, "a := ir + sp;", "STOL: compute effective address SP + x", {
      a: "IR", b: "SP", alu: ALU_ADD, c: "A", enc: 1,
    }),
    mi(34, "mar := a; mbr := ac; wr; goto 10;", "STOL: start writing AC to m[SP + x]", {
      a: "AC", b: "A", alu: ALU_A, mar: 1, mbr: 1, wr: 1, cond: COND_ALWAYS, addr: 10,
    }),
    mi(35, "alu := tir; if n then goto 38;", "Test bit 12 (1010=ADDL vs 1011=SUBL)", {
      a: "TIR", alu: ALU_A, cond: COND_N, addr: 38,
    }),
    mi(36, "a := ir + sp;", "ADDL: compute effective address SP + x", {
      a: "IR", b: "SP", alu: ALU_ADD, c: "A", enc: 1,
    }),
    mi(37, "mar := a; rd; goto 13;", "ADDL: start read at m[SP + x] and reuse micro 13", {
      b: "A", mar: 1, rd: 1, cond: COND_ALWAYS, addr: 13,
    }),
    mi(38, "a := ir + sp;", "SUBL: compute effective address SP + x", {
      a: "IR", b: "SP", alu: ALU_ADD, c: "A", enc: 1,
    }),
    mi(39, "mar := a; rd; goto 16;", "SUBL: start read at m[SP + x] and reuse micro 16", {
      b: "A", mar: 1, rd: 1, cond: COND_ALWAYS, addr: 16,
    }),

    // --- 11xx: JNEG, JNZE, CALL, and 1111 group ---
    mi(40, "tir := lshift(tir); if n then goto 46;", "Test bit 13 (110x vs 111x)", {
      a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 46,
    }),
    mi(41, "alu := tir; if n then goto 44;", "Test bit 12 (1100=JNEG vs 1101=JNZE)", {
      a: "TIR", alu: ALU_A, cond: COND_N, addr: 44,
    }),
    mi(42, "alu := ac; if n then goto 22;", "JNEG: if AC < 0 (N=1), jump via micro 22", {
      a: "AC", alu: ALU_A, cond: COND_N, addr: 22,
    }),
    mi(43, "goto 0;", "JNEG: branch not taken (AC >= 0)", {
      cond: COND_ALWAYS, addr: 0,
    }),
    mi(44, "alu := ac; if z then goto 0;", "JNZE: if AC == 0 (Z=1), do not jump", {
      a: "AC", alu: ALU_A, cond: COND_Z, addr: 0,
    }),
    mi(45, "pc := band(ir, amask); goto 0;", "JNZE: AC != 0, branch to address x", {
      a: "IR", b: "AMASK", alu: ALU_AND, c: "PC", enc: 1, cond: COND_ALWAYS, addr: 0,
    }),
    mi(46, "tir := lshift(tir); if n then goto 50;", "Test bit 12 (1110=CALL vs 1111=extended)", {
      a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 50,
    }),

    // --- 1110: CALL x (push PC and jump to x) ---
    mi(47, "sp := sp + (-1);", "CALL: decrement stack pointer SP", {
      a: "SP", b: "-1", alu: ALU_ADD, c: "SP", enc: 1,
    }),
    mi(48, "mar := sp; mbr := pc; wr;", "CALL: prepare writing return address (PC) to stack", {
      a: "PC", b: "SP", alu: ALU_A, mar: 1, mbr: 1, wr: 1,
    }),
    mi(49, "pc := band(ir, amask); wr; goto 0;", "CALL: finish stack write and jump to subroutine x", {
      a: "IR", b: "AMASK", alu: ALU_AND, c: "PC", enc: 1, wr: 1, cond: COND_ALWAYS, addr: 0,
    }),

    // --- 1111: PSHI, POPI, PUSH, POP, RETN, SWAP, INSP, DESP ---
    mi(50, "tir := lshift(tir); if n then goto 65;", "1111: test bit 11 (11110xx vs 11111xx)", {
      a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 65,
    }),
    mi(51, "tir := lshift(tir); if n then goto 59;", "11110: test bit 10 (PSHI/POPI vs PUSH/POP)", {
      a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 59,
    }),
    mi(52, "alu := tir; if n then goto 56;", "111100: test bit 9 (PSHI vs POPI)", {
      a: "TIR", alu: ALU_A, cond: COND_N, addr: 56,
    }),

    // --- 1111000: PSHI (sp := sp - 1; m[sp] := m[ac]) ---
    mi(53, "mar := ac; rd;", "PSHI: start indirect read at m[AC]", {
      b: "AC", mar: 1, rd: 1,
    }),
    mi(54, "sp := sp + (-1); rd;", "PSHI: decrement SP while finishing read of m[AC]", {
      a: "SP", b: "-1", alu: ALU_ADD, c: "SP", enc: 1, rd: 1,
    }),
    mi(55, "mar := sp; wr; goto 10;", "PSHI: write MBR (m[AC]) to top of stack m[SP]", {
      b: "SP", mar: 1, wr: 1, cond: COND_ALWAYS, addr: 10,
    }),

    // --- 1111001: POPI (m[ac] := m[sp]; sp := sp + 1) ---
    // MAR reads from Bus B, so place SP on B and +1 on A (A + B = +1 + SP).
    mi(56, "mar := sp; sp := sp + 1; rd;", "POPI: read top of stack (old m[SP]) and increment SP", {
      a: "+1", b: "SP", alu: ALU_ADD, c: "SP", enc: 1, mar: 1, rd: 1,
    }),
    mi(57, "rd;", "POPI: finish reading top of stack into MBR", {
      rd: 1,
    }),
    mi(58, "mar := ac; wr; goto 10;", "POPI: write MBR to address pointed to by AC (m[AC])", {
      b: "AC", mar: 1, wr: 1, cond: COND_ALWAYS, addr: 10,
    }),

    // --- 1111010: PUSH / 1111011: POP ---
    mi(59, "alu := tir; if n then goto 62;", "111101: test bit 9 (PUSH vs POP)", {
      a: "TIR", alu: ALU_A, cond: COND_N, addr: 62,
    }),
    mi(60, "sp := sp + (-1);", "PUSH: decrement SP", {
      a: "SP", b: "-1", alu: ALU_ADD, c: "SP", enc: 1,
    }),
    mi(61, "mar := sp; mbr := ac; wr; goto 10;", "PUSH: write AC onto stack m[SP]", {
      a: "AC", b: "SP", alu: ALU_A, mar: 1, mbr: 1, wr: 1, cond: COND_ALWAYS, addr: 10,
    }),
    mi(62, "mar := sp; sp := sp + 1; rd;", "POP: start reading m[SP] and increment SP", {
      a: "+1", b: "SP", alu: ALU_ADD, c: "SP", enc: 1, mar: 1, rd: 1,
    }),
    mi(63, "rd;", "POP: finish reading top of stack", {
      rd: 1,
    }),
    mi(64, "ac := mbr; goto 0;", "POP: move popped value into AC", {
      amux: AMUX_MBR, alu: ALU_A, c: "AC", enc: 1, cond: COND_ALWAYS, addr: 0,
    }),

    // --- 1111100: RETN / 1111101: SWAP ---
    mi(65, "tir := lshift(tir); if n then goto 73;", "11111: test bit 10 (RETN/SWAP vs INSP/DESP)", {
      a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 73,
    }),
    mi(66, "alu := tir; if n then goto 70;", "111110: test bit 9 (RETN vs SWAP)", {
      a: "TIR", alu: ALU_A, cond: COND_N, addr: 70,
    }),
    mi(67, "mar := sp; sp := sp + 1; rd;", "RETN: start reading return address from stack and increment SP", {
      a: "+1", b: "SP", alu: ALU_ADD, c: "SP", enc: 1, mar: 1, rd: 1,
    }),
    mi(68, "rd;", "RETN: finish reading return address", {
      rd: 1,
    }),
    mi(69, "pc := mbr; goto 0;", "RETN: restore PC from stack", {
      amux: AMUX_MBR, alu: ALU_A, c: "PC", enc: 1, cond: COND_ALWAYS, addr: 0,
    }),
    mi(70, "a := ac;", "SWAP: save AC temporarily into register A", {
      a: "AC", alu: ALU_A, c: "A", enc: 1,
    }),
    mi(71, "ac := sp;", "SWAP: copy SP into AC", {
      a: "SP", alu: ALU_A, c: "AC", enc: 1,
    }),
    mi(72, "sp := a; goto 0;", "SWAP: copy saved AC (from A) into SP", {
      a: "A", alu: ALU_A, c: "SP", enc: 1, cond: COND_ALWAYS, addr: 0,
    }),

    // --- 1111110: INSP y / 1111111: DESP y ---
    mi(73, "alu := tir; if n then goto 76;", "111111: test bit 9 (INSP vs DESP)", {
      a: "TIR", alu: ALU_A, cond: COND_N, addr: 76,
    }),
    mi(74, "a := band(ir, smask);", "INSP: extract 8-bit constant y (IR AND SMASK)", {
      a: "IR", b: "SMASK", alu: ALU_AND, c: "A", enc: 1,
    }),
    mi(75, "sp := sp + a; goto 0;", "INSP/DESP: update SP by adding offset A", {
      a: "SP", b: "A", alu: ALU_ADD, c: "SP", enc: 1, cond: COND_ALWAYS, addr: 0,
    }),
    mi(76, "a := band(ir, smask);", "DESP: extract 8-bit constant y (IR AND SMASK)", {
      a: "IR", b: "SMASK", alu: ALU_AND, c: "A", enc: 1,
    }),
    mi(77, "a := inv(a);", "DESP: invert bits of y (step 1 of two's complement)", {
      a: "A", alu: ALU_NOT_A, c: "A", enc: 1,
    }),
    mi(78, "a := a + 1; goto 75;", "DESP: add +1 to form -y and jump to micro 75", {
      a: "A", b: "+1", alu: ALU_ADD, c: "A", enc: 1, cond: COND_ALWAYS, addr: 75,
    }),
  ];

  for (const def of definitions) {
    rom[def.address] = def;
  }

  return rom;
}
