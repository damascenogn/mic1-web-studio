/**
 * MIC-1 Control Store (256 × 32-bit ROM) — bilingual PT/EN edition.
 * Implements the standard 79-word Tanenbaum microprogram (slots 0..78; 79..255 = nop).
 *
 * Bit fields (MSB → LSB):
 *   31     AMUX  | 30..29 COND | 28..27 ALU | 26..25 SH
 *   24     MBR   | 23     MAR  | 22     RD  | 21     WR  | 20 ENC
 *   19..16 C     | 15..12 B    | 11..8  A   | 7..0   ADDR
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
  normalizeLang,
} from "./constants.js";

export class Microinstruction {
  constructor({
    address,
    text,
    comment = "",
    commentPt = "",
    commentEn = "",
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
    this.commentPt = commentPt || comment;
    this.commentEn = commentEn || comment;
    this.comment = comment || this.commentEn || this.commentPt;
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

  /** Returns the localized comment for the requested language ("pt" or "en"). */
  getComment(lang = "en") {
    return normalizeLang(lang) === "pt" ? this.commentPt : this.commentEn;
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

  /** Serializes this microinstruction to a plain object in the requested language. */
  toObject(lang = "en") {
    const word = this.encode32();
    return {
      address: this.address,
      text: this.text,
      comment: this.getComment(lang),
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

function mi(address, text, commentPt, commentEn, fields = {}, activeLang = "en") {
  const resolved = { ...fields };
  for (const key of ["a", "b", "c"]) {
    if (typeof resolved[key] === "string") {
      if (!(resolved[key] in REG_INDEX)) {
        throw new Error(`Unknown register name '${resolved[key]}' at micro ${address}.`);
      }
      resolved[key] = REG_INDEX[resolved[key]];
    }
  }
  const comment = normalizeLang(activeLang) === "pt" ? commentPt : commentEn;
  return new Microinstruction({ address, text, comment, commentPt, commentEn, ...resolved });
}

/**
 * Builds the 256-entry MIC-1 Control Store with instructions 0..78 populated.
 * @param {"pt"|"en"} [lang="en"] Default language exposed on `mi.comment`.
 * @returns {Microinstruction[]}
 */
export function createControlStore(lang = "en") {
  const activeLang = normalizeLang(lang);
  const rom = Array.from(
    { length: 256 },
    (_, i) => mi(i, "nop", "Posição não utilizada", "Unused control store slot", {}, activeLang),
  );

  const definitions = [
    // Fetch & decode entry
    mi(0, "mar := pc; rd;",
      "Busca instrução: MAR recebe PC e inicia leitura na I-Cache",
      "Fetch instruction: load PC into MAR and start I-Cache read",
      { b: "PC", mar: 1, rd: 1 }, activeLang),
    mi(1, "pc := pc + 1; rd;",
      "Incrementa PC e conclui leitura da instrução para MBR",
      "Increment PC and complete instruction read into MBR",
      { a: "PC", b: "+1", alu: ALU_ADD, c: "PC", enc: 1, rd: 1 }, activeLang),
    mi(2, "ir := mbr; if n then goto 28;",
      "Salva instrução em IR; testa bit 15 (0xxx vs 1xxx)",
      "Save instruction in IR; branch on bit 15 (0xxx vs 1xxx)",
      { amux: AMUX_MBR, alu: ALU_A, c: "IR", enc: 1, cond: COND_N, addr: 28 }, activeLang),
    mi(3, "tir := lshift(ir + ir); if n then goto 19;",
      "Testa bit 14 (00xx vs 01xx) e desloca IR para TIR",
      "Test bit 14 (00xx vs 01xx) and shift IR into TIR",
      { a: "IR", b: "IR", alu: ALU_ADD, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 19 }, activeLang),
    mi(4, "tir := lshift(tir); if n then goto 11;",
      "Testa bit 13 (000x vs 001x)",
      "Test bit 13 (000x vs 001x)",
      { a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 11 }, activeLang),
    mi(5, "alu := tir; if n then goto 9;",
      "Testa bit 12 (0000=LODD vs 0001=STOD)",
      "Test bit 12 (0000=LODD vs 0001=STOD)",
      { a: "TIR", alu: ALU_A, cond: COND_N, addr: 9 }, activeLang),

    // 0000: LODD x
    mi(6, "mar := ir; rd;",
      "LODD: carrega endereço x (12 bits de IR) no MAR e lê D-Cache",
      "LODD: load address x (low 12 bits of IR) into MAR and start D-Cache read",
      { b: "IR", mar: 1, rd: 1 }, activeLang),
    mi(7, "rd;",
      "LODD/LODL: conclui leitura da memória para MBR",
      "LODD/LODL: complete memory read into MBR",
      { rd: 1 }, activeLang),
    mi(8, "ac := mbr; goto 0;",
      "LODD/LODL: copia dado lido (MBR) para AC e retorna à busca",
      "LODD/LODL: move read data (MBR) to AC and return to fetch",
      { amux: AMUX_MBR, alu: ALU_A, c: "AC", enc: 1, cond: COND_ALWAYS, addr: 0 }, activeLang),

    // 0001: STOD x
    mi(9, "mar := ir; mbr := ac; wr;",
      "STOD: MAR recebe x, MBR recebe AC e inicia escrita na D-Cache",
      "STOD: MAR gets x, MBR gets AC, start D-Cache write",
      { a: "AC", b: "IR", alu: ALU_A, mar: 1, mbr: 1, wr: 1 }, activeLang),
    mi(10, "wr; goto 0;",
      "Conclui escrita na D-Cache/RAM e retorna à busca",
      "Complete write to D-Cache/RAM and return to fetch",
      { wr: 1, cond: COND_ALWAYS, addr: 0 }, activeLang),

    // 0010: ADDD x / 0011: SUBD x
    mi(11, "alu := tir; if n then goto 15;",
      "Testa bit 12 (0010=ADDD vs 0011=SUBD)",
      "Test bit 12 (0010=ADDD vs 0011=SUBD)",
      { a: "TIR", alu: ALU_A, cond: COND_N, addr: 15 }, activeLang),
    mi(12, "mar := ir; rd;",
      "ADDD: carrega endereço x no MAR e inicia leitura",
      "ADDD: load address x into MAR and start read",
      { b: "IR", mar: 1, rd: 1 }, activeLang),
    mi(13, "rd;",
      "ADDD/ADDL: conclui leitura do operando para MBR",
      "ADDD/ADDL: complete operand read into MBR",
      { rd: 1 }, activeLang),
    mi(14, "ac := mbr + ac; goto 0;",
      "ADDD/ADDL: soma MBR + AC e armazena em AC",
      "ADDD/ADDL: add MBR + AC and store in AC",
      { amux: AMUX_MBR, b: "AC", alu: ALU_ADD, c: "AC", enc: 1, cond: COND_ALWAYS, addr: 0 }, activeLang),
    mi(15, "mar := ir; rd;",
      "SUBD: carrega endereço x no MAR e inicia leitura",
      "SUBD: load address x into MAR and start read",
      { b: "IR", mar: 1, rd: 1 }, activeLang),
    mi(16, "ac := ac + 1; rd;",
      "SUBD/SUBL: prepara complemento de 2 (x - y = x + 1 + NOT y)",
      "SUBD/SUBL: prepare two's complement (x - y = x + 1 + NOT y)",
      { a: "AC", b: "+1", alu: ALU_ADD, c: "AC", enc: 1, rd: 1 }, activeLang),
    mi(17, "a := inv(mbr);",
      "SUBD/SUBL: inverte bits do operando (NOT MBR) em A",
      "SUBD/SUBL: invert operand bits (NOT MBR) into A",
      { amux: AMUX_MBR, alu: ALU_NOT_A, c: "A", enc: 1 }, activeLang),
    mi(18, "ac := ac + a; goto 0;",
      "SUBD/SUBL: conclui subtração (AC + 1 + NOT MBR)",
      "SUBD/SUBL: finish subtraction (AC + 1 + NOT MBR)",
      { a: "AC", b: "A", alu: ALU_ADD, c: "AC", enc: 1, cond: COND_ALWAYS, addr: 0 }, activeLang),

    // 01xx: JPOS, JZER, JUMP, LOCO
    mi(19, "tir := lshift(tir); if n then goto 25;",
      "Testa bit 13 (010x vs 011x)",
      "Test bit 13 (010x vs 011x)",
      { a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 25 }, activeLang),
    mi(20, "alu := tir; if n then goto 23;",
      "Testa bit 12 (0100=JPOS vs 0101=JZER)",
      "Test bit 12 (0100=JPOS vs 0101=JZER)",
      { a: "TIR", alu: ALU_A, cond: COND_N, addr: 23 }, activeLang),
    mi(21, "alu := ac; if n then goto 0;",
      "JPOS: se AC < 0 (N=1), não desvia e retorna à busca",
      "JPOS: if AC < 0 (N=1), do not jump and return to fetch",
      { a: "AC", alu: ALU_A, cond: COND_N, addr: 0 }, activeLang),
    mi(22, "pc := band(ir, amask); goto 0;",
      "Desvio tomado: PC recebe endereço de 12 bits (IR AND AMASK)",
      "Branch taken: PC gets 12-bit address (IR AND AMASK)",
      { a: "IR", b: "AMASK", alu: ALU_AND, c: "PC", enc: 1, cond: COND_ALWAYS, addr: 0 }, activeLang),
    mi(23, "alu := ac; if z then goto 22;",
      "JZER: se AC == 0 (Z=1), salta via micro 22",
      "JZER: if AC == 0 (Z=1), jump via micro 22",
      { a: "AC", alu: ALU_A, cond: COND_Z, addr: 22 }, activeLang),
    mi(24, "goto 0;",
      "JZER: desvio não tomado (AC != 0), retorna à busca",
      "JZER: branch not taken (AC != 0), return to fetch",
      { cond: COND_ALWAYS, addr: 0 }, activeLang),
    mi(25, "alu := tir; if n then goto 27;",
      "Testa bit 12 (0110=JUMP vs 0111=LOCO)",
      "Test bit 12 (0110=JUMP vs 0111=LOCO)",
      { a: "TIR", alu: ALU_A, cond: COND_N, addr: 27 }, activeLang),
    mi(26, "pc := band(ir, amask); goto 0;",
      "JUMP: salto incondicional para endereço x",
      "JUMP: unconditional branch to address x",
      { a: "IR", b: "AMASK", alu: ALU_AND, c: "PC", enc: 1, cond: COND_ALWAYS, addr: 0 }, activeLang),
    mi(27, "ac := band(ir, amask); goto 0;",
      "LOCO: carrega imediato de 12 bits (0..4095) em AC",
      "LOCO: load 12-bit immediate (0..4095) into AC",
      { a: "IR", b: "AMASK", alu: ALU_AND, c: "AC", enc: 1, cond: COND_ALWAYS, addr: 0 }, activeLang),

    // 10xx: LODL, STOL, ADDL, SUBL
    mi(28, "tir := lshift(ir + ir); if n then goto 40;",
      "Testa bit 14 (10xx vs 11xx)",
      "Test bit 14 (10xx vs 11xx)",
      { a: "IR", b: "IR", alu: ALU_ADD, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 40 }, activeLang),
    mi(29, "tir := lshift(tir); if n then goto 35;",
      "Testa bit 13 (100x vs 101x)",
      "Test bit 13 (100x vs 101x)",
      { a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 35 }, activeLang),
    mi(30, "alu := tir; if n then goto 33;",
      "Testa bit 12 (1000=LODL vs 1001=STOL)",
      "Test bit 12 (1000=LODL vs 1001=STOL)",
      { a: "TIR", alu: ALU_A, cond: COND_N, addr: 33 }, activeLang),
    mi(31, "a := ir + sp;",
      "LODL: calcula endereço efetivo SP + x",
      "LODL: compute effective address SP + x",
      { a: "IR", b: "SP", alu: ALU_ADD, c: "A", enc: 1 }, activeLang),
    mi(32, "mar := a; rd; goto 7;",
      "LODL: inicia leitura em m[SP + x] e reutiliza micro 7",
      "LODL: start read at m[SP + x] and reuse micro 7",
      { b: "A", mar: 1, rd: 1, cond: COND_ALWAYS, addr: 7 }, activeLang),
    mi(33, "a := ir + sp;",
      "STOL: calcula endereço efetivo SP + x",
      "STOL: compute effective address SP + x",
      { a: "IR", b: "SP", alu: ALU_ADD, c: "A", enc: 1 }, activeLang),
    mi(34, "mar := a; mbr := ac; wr; goto 10;",
      "STOL: inicia escrita de AC em m[SP + x]",
      "STOL: start writing AC to m[SP + x]",
      { a: "AC", b: "A", alu: ALU_A, mar: 1, mbr: 1, wr: 1, cond: COND_ALWAYS, addr: 10 }, activeLang),
    mi(35, "alu := tir; if n then goto 38;",
      "Testa bit 12 (1010=ADDL vs 1011=SUBL)",
      "Test bit 12 (1010=ADDL vs 1011=SUBL)",
      { a: "TIR", alu: ALU_A, cond: COND_N, addr: 38 }, activeLang),
    mi(36, "a := ir + sp;",
      "ADDL: calcula endereço efetivo SP + x",
      "ADDL: compute effective address SP + x",
      { a: "IR", b: "SP", alu: ALU_ADD, c: "A", enc: 1 }, activeLang),
    mi(37, "mar := a; rd; goto 13;",
      "ADDL: inicia leitura em m[SP + x] e reutiliza micro 13",
      "ADDL: start read at m[SP + x] and reuse micro 13",
      { b: "A", mar: 1, rd: 1, cond: COND_ALWAYS, addr: 13 }, activeLang),
    mi(38, "a := ir + sp;",
      "SUBL: calcula endereço efetivo SP + x",
      "SUBL: compute effective address SP + x",
      { a: "IR", b: "SP", alu: ALU_ADD, c: "A", enc: 1 }, activeLang),
    mi(39, "mar := a; rd; goto 16;",
      "SUBL: inicia leitura em m[SP + x] e reutiliza micro 16",
      "SUBL: start read at m[SP + x] and reuse micro 16",
      { b: "A", mar: 1, rd: 1, cond: COND_ALWAYS, addr: 16 }, activeLang),

    // 11xx: JNEG, JNZE, CALL, and 1111 group
    mi(40, "tir := lshift(tir); if n then goto 46;",
      "Testa bit 13 (110x vs 111x)",
      "Test bit 13 (110x vs 111x)",
      { a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 46 }, activeLang),
    mi(41, "alu := tir; if n then goto 44;",
      "Testa bit 12 (1100=JNEG vs 1101=JNZE)",
      "Test bit 12 (1100=JNEG vs 1101=JNZE)",
      { a: "TIR", alu: ALU_A, cond: COND_N, addr: 44 }, activeLang),
    mi(42, "alu := ac; if n then goto 22;",
      "JNEG: se AC < 0 (N=1), salta via micro 22",
      "JNEG: if AC < 0 (N=1), jump via micro 22",
      { a: "AC", alu: ALU_A, cond: COND_N, addr: 22 }, activeLang),
    mi(43, "goto 0;",
      "JNEG: desvio não tomado (AC >= 0)",
      "JNEG: branch not taken (AC >= 0)",
      { cond: COND_ALWAYS, addr: 0 }, activeLang),
    mi(44, "alu := ac; if z then goto 0;",
      "JNZE: se AC == 0 (Z=1), não desvia",
      "JNZE: if AC == 0 (Z=1), do not jump",
      { a: "AC", alu: ALU_A, cond: COND_Z, addr: 0 }, activeLang),
    mi(45, "pc := band(ir, amask); goto 0;",
      "JNZE: AC != 0, desvia para endereço x",
      "JNZE: AC != 0, branch to address x",
      { a: "IR", b: "AMASK", alu: ALU_AND, c: "PC", enc: 1, cond: COND_ALWAYS, addr: 0 }, activeLang),
    mi(46, "tir := lshift(tir); if n then goto 50;",
      "Testa bit 12 (1110=CALL vs 1111=estendidas)",
      "Test bit 12 (1110=CALL vs 1111=extended)",
      { a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 50 }, activeLang),

    // 1110: CALL x
    mi(47, "sp := sp + (-1);",
      "CALL: decrementa ponteiro de pilha SP",
      "CALL: decrement stack pointer SP",
      { a: "SP", b: "-1", alu: ALU_ADD, c: "SP", enc: 1 }, activeLang),
    mi(48, "mar := sp; mbr := pc; wr;",
      "CALL: prepara gravação do endereço de retorno (PC) na pilha",
      "CALL: prepare writing return address (PC) to stack",
      { a: "PC", b: "SP", alu: ALU_A, mar: 1, mbr: 1, wr: 1 }, activeLang),
    mi(49, "pc := band(ir, amask); wr; goto 0;",
      "CALL: conclui escrita na pilha e salta para sub-rotina x",
      "CALL: finish stack write and jump to subroutine x",
      { a: "IR", b: "AMASK", alu: ALU_AND, c: "PC", enc: 1, wr: 1, cond: COND_ALWAYS, addr: 0 }, activeLang),

    // 1111: PSHI, POPI, PUSH, POP, RETN, SWAP, INSP, DESP
    mi(50, "tir := lshift(tir); if n then goto 65;",
      "1111: testa bit 11 (11110xx vs 11111xx)",
      "1111: test bit 11 (11110xx vs 11111xx)",
      { a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 65 }, activeLang),
    mi(51, "tir := lshift(tir); if n then goto 59;",
      "11110: testa bit 10 (PSHI/POPI vs PUSH/POP)",
      "11110: test bit 10 (PSHI/POPI vs PUSH/POP)",
      { a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 59 }, activeLang),
    mi(52, "alu := tir; if n then goto 56;",
      "111100: testa bit 9 (PSHI vs POPI)",
      "111100: test bit 9 (PSHI vs POPI)",
      { a: "TIR", alu: ALU_A, cond: COND_N, addr: 56 }, activeLang),

    // 1111000: PSHI
    mi(53, "mar := ac; rd;",
      "PSHI: inicia leitura indireta em m[AC]",
      "PSHI: start indirect read at m[AC]",
      { b: "AC", mar: 1, rd: 1 }, activeLang),
    mi(54, "sp := sp + (-1); rd;",
      "PSHI: decrementa SP enquanto conclui leitura de m[AC]",
      "PSHI: decrement SP while finishing read of m[AC]",
      { a: "SP", b: "-1", alu: ALU_ADD, c: "SP", enc: 1, rd: 1 }, activeLang),
    mi(55, "mar := sp; wr; goto 10;",
      "PSHI: grava MBR (m[AC]) no topo da pilha m[SP]",
      "PSHI: write MBR (m[AC]) to top of stack m[SP]",
      { b: "SP", mar: 1, wr: 1, cond: COND_ALWAYS, addr: 10 }, activeLang),

    // 1111001: POPI (SP on B-bus for MAR, +1 on A-bus for SP+1)
    mi(56, "mar := sp; sp := sp + 1; rd;",
      "POPI: lê topo da pilha (m[SP] antigo) e incrementa SP",
      "POPI: read top of stack (old m[SP]) and increment SP",
      { a: "+1", b: "SP", alu: ALU_ADD, c: "SP", enc: 1, mar: 1, rd: 1 }, activeLang),
    mi(57, "rd;",
      "POPI: conclui leitura do topo da pilha para MBR",
      "POPI: finish reading top of stack into MBR",
      { rd: 1 }, activeLang),
    mi(58, "mar := ac; wr; goto 10;",
      "POPI: grava MBR no endereço apontado por AC (m[AC])",
      "POPI: write MBR to address pointed to by AC (m[AC])",
      { b: "AC", mar: 1, wr: 1, cond: COND_ALWAYS, addr: 10 }, activeLang),

    // 1111010: PUSH / 1111011: POP
    mi(59, "alu := tir; if n then goto 62;",
      "111101: testa bit 9 (PUSH vs POP)",
      "111101: test bit 9 (PUSH vs POP)",
      { a: "TIR", alu: ALU_A, cond: COND_N, addr: 62 }, activeLang),
    mi(60, "sp := sp + (-1);",
      "PUSH: decrementa SP",
      "PUSH: decrement SP",
      { a: "SP", b: "-1", alu: ALU_ADD, c: "SP", enc: 1 }, activeLang),
    mi(61, "mar := sp; mbr := ac; wr; goto 10;",
      "PUSH: empilha AC em m[SP]",
      "PUSH: write AC onto stack m[SP]",
      { a: "AC", b: "SP", alu: ALU_A, mar: 1, mbr: 1, wr: 1, cond: COND_ALWAYS, addr: 10 }, activeLang),
    mi(62, "mar := sp; sp := sp + 1; rd;",
      "POP: inicia leitura de m[SP] e incrementa SP",
      "POP: start reading m[SP] and increment SP",
      { a: "+1", b: "SP", alu: ALU_ADD, c: "SP", enc: 1, mar: 1, rd: 1 }, activeLang),
    mi(63, "rd;",
      "POP: conclui leitura do topo da pilha",
      "POP: finish reading top of stack",
      { rd: 1 }, activeLang),
    mi(64, "ac := mbr; goto 0;",
      "POP: copia valor desempilhado para AC",
      "POP: move popped value into AC",
      { amux: AMUX_MBR, alu: ALU_A, c: "AC", enc: 1, cond: COND_ALWAYS, addr: 0 }, activeLang),

    // 1111100: RETN / 1111101: SWAP
    mi(65, "tir := lshift(tir); if n then goto 73;",
      "11111: testa bit 10 (RETN/SWAP vs INSP/DESP)",
      "11111: test bit 10 (RETN/SWAP vs INSP/DESP)",
      { a: "TIR", alu: ALU_A, sh: SH_LEFT, c: "TIR", enc: 1, cond: COND_N, addr: 73 }, activeLang),
    mi(66, "alu := tir; if n then goto 70;",
      "111110: testa bit 9 (RETN vs SWAP)",
      "111110: test bit 9 (RETN vs SWAP)",
      { a: "TIR", alu: ALU_A, cond: COND_N, addr: 70 }, activeLang),
    mi(67, "mar := sp; sp := sp + 1; rd;",
      "RETN: inicia leitura do endereço de retorno e incrementa SP",
      "RETN: start reading return address from stack and increment SP",
      { a: "+1", b: "SP", alu: ALU_ADD, c: "SP", enc: 1, mar: 1, rd: 1 }, activeLang),
    mi(68, "rd;",
      "RETN: conclui leitura do endereço de retorno",
      "RETN: finish reading return address",
      { rd: 1 }, activeLang),
    mi(69, "pc := mbr; goto 0;",
      "RETN: restaura PC a partir da pilha",
      "RETN: restore PC from stack",
      { amux: AMUX_MBR, alu: ALU_A, c: "PC", enc: 1, cond: COND_ALWAYS, addr: 0 }, activeLang),
    mi(70, "a := ac;",
      "SWAP: salva AC temporariamente no registrador A",
      "SWAP: save AC temporarily into register A",
      { a: "AC", alu: ALU_A, c: "A", enc: 1 }, activeLang),
    mi(71, "ac := sp;",
      "SWAP: copia SP para AC",
      "SWAP: copy SP into AC",
      { a: "SP", alu: ALU_A, c: "AC", enc: 1 }, activeLang),
    mi(72, "sp := a; goto 0;",
      "SWAP: copia AC salvo (de A) para SP",
      "SWAP: copy saved AC (from A) into SP",
      { a: "A", alu: ALU_A, c: "SP", enc: 1, cond: COND_ALWAYS, addr: 0 }, activeLang),

    // 1111110: INSP y / 1111111: DESP y
    mi(73, "alu := tir; if n then goto 76;",
      "111111: testa bit 9 (INSP vs DESP)",
      "111111: test bit 9 (INSP vs DESP)",
      { a: "TIR", alu: ALU_A, cond: COND_N, addr: 76 }, activeLang),
    mi(74, "a := band(ir, smask);",
      "INSP: extrai constante de 8 bits y (IR AND SMASK)",
      "INSP: extract 8-bit constant y (IR AND SMASK)",
      { a: "IR", b: "SMASK", alu: ALU_AND, c: "A", enc: 1 }, activeLang),
    mi(75, "sp := sp + a; goto 0;",
      "INSP/DESP: atualiza SP somando o deslocamento A",
      "INSP/DESP: update SP by adding offset A",
      { a: "SP", b: "A", alu: ALU_ADD, c: "SP", enc: 1, cond: COND_ALWAYS, addr: 0 }, activeLang),
    mi(76, "a := band(ir, smask);",
      "DESP: extrai constante de 8 bits y (IR AND SMASK)",
      "DESP: extract 8-bit constant y (IR AND SMASK)",
      { a: "IR", b: "SMASK", alu: ALU_AND, c: "A", enc: 1 }, activeLang),
    mi(77, "a := inv(a);",
      "DESP: inverte os bits de y (passo 1 do complemento de 2)",
      "DESP: invert bits of y (step 1 of two's complement)",
      { a: "A", alu: ALU_NOT_A, c: "A", enc: 1 }, activeLang),
    mi(78, "a := a + 1; goto 75;",
      "DESP: soma +1 para formar -y e salta para a micro 75",
      "DESP: add +1 to form -y and jump to micro 75",
      { a: "A", b: "+1", alu: ALU_ADD, c: "A", enc: 1, cond: COND_ALWAYS, addr: 75 }, activeLang),
  ];

  for (const def of definitions) {
    rom[def.address] = def;
  }

  return rom;
}
