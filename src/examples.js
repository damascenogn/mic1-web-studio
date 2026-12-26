/**
 * Built-in MAC-1 assembly examples and L1 Cache address-trace presets (PT/EN).
 */

export const MAC1_EXAMPLES = [
  {
    id: "01_soma_simples",
    titlePt: "01 • Soma Simples",
    titleEn: "01 • Simple Addition",
    descPt: "Soma dois valores em memória (15 + 27 = 42) usando LODD, ADDD, STOD e HALT.",
    descEn: "Adds two memory values (15 + 27 = 42) using LODD, ADDD, STOD, and HALT.",
    code: `; Soma simples: RES = A + B (15 + 27 = 42)
        LODD VAL_A      ; AC := m[VAL_A]
        ADDD VAL_B      ; AC := AC + m[VAL_B]
        STOD RES        ; m[RES] := AC
        HALT            ; Parada (JUMP para o próprio endereço)

VAL_A:  DATA 15
VAL_B:  DATA 27
RES:    DATA 0
`,
  },
  {
    id: "02_laco_cache",
    titlePt: "02 • Laço e Cache (Somatório)",
    titleEn: "02 • Loop & Cache (Summation)",
    descPt: "Calcula 1 + 2 + ... + 5 = 15 em laço, evidenciando hits na I-Cache e D-Cache.",
    descEn: "Computes 1 + 2 + ... + 5 = 15 in a loop, demonstrating I-Cache and D-Cache hits.",
    code: `; Somatório 1..5 usando laço (bom para observar Hits de I-Cache e D-Cache)
        LOCO 0
        STOD SOMA       ; SOMA := 0

LOOP:   LODD CONT
        JZER FIM        ; Se CONT == 0, sai do laço
        LODD SOMA
        ADDD CONT
        STOD SOMA       ; SOMA += CONT
        LODD CONT
        SUBD UM
        STOD CONT       ; CONT--
        JUMP LOOP

FIM:    LODD SOMA       ; Carrega resultado final (15) em AC
        HALT

CONT:   DATA 5
SOMA:   DATA 0
UM:     DATA 1
`,
  },
  {
    id: "03_subrotina_pilha",
    titlePt: "03 • Sub-rotina e Pilha",
    titleEn: "03 • Subroutine & Stack Frame",
    descPt: "Passagem de parâmetros pela pilha com CALL, PUSH, POP, LODL, STOL, ADDL, SUBL e RETN.",
    descEn: "Stack-based parameter passing using CALL, PUSH, POP, LODL, STOL, ADDL, SUBL, and RETN.",
    code: `; Sub-rotina CALC(x, y) -> (x + y) - 3 usando frame na pilha
        LOCO 10
        PUSH            ; Empilha x = 10
        LOCO 7
        PUSH            ; Empilha y = 7
        CALL CALC       ; Empilha retorno e salta para CALC
        STOD RESULT     ; RESULT := 14
        INSP 2          ; Descarta x e y da pilha (SP += 2)
        HALT

CALC:   DESP 1          ; Reserva 1 variável local (temp em SP+0)
        LODL 2          ; y está em SP+2 (local + retorno + y)
        ADDL 3          ; x está em SP+3
        STOL 0          ; temp := x + y
        LODL 0
        SUBD TRES       ; AC := temp - 3
        INSP 1          ; Libera variável local
        RETN            ; Retorna para o chamador com resultado em AC

TRES:   DATA 3
RESULT: DATA 0
`,
  },
  {
    id: "04_indireto_swap",
    titlePt: "04 • Indireto, SWAP e Desvios",
    titleEn: "04 • Indirect, SWAP & Branches",
    descPt: "Demonstra PSHI, POPI, SWAP, JNEG, JNZE, INSP, DESP, EQU, ORG e .BLOCK.",
    descEn: "Demonstrates PSHI, POPI, SWAP, JNEG, JNZE, INSP, DESP, EQU, ORG, and .BLOCK.",
    code: `; Teste das instruções estendidas e diretivas avançadas
NEG_V   EQU -12

        LOCO ORIG       ; AC := endereço de ORIG
        PSHI            ; Empilha m[ORIG] indiretamente (42)
        LOCO DEST       ; AC := endereço de DEST
        POPI            ; Desempilha em m[DEST] indiretamente

        ; Verifica JNEG com valor negativo (-12)
        LODD VAL_NEG
        JNEG EH_NEG     ; Deve desviar
        JUMP ERRO

EH_NEG: SWAP            ; Troca AC (-12) com SP (4096)
        SWAP            ; Troca de volta (AC = -12, SP = 4096)
        LOCO 0
        JNZE ERRO       ; Não deve desviar (AC == 0)
        LOCO 5
        JNZE OK         ; Deve desviar (AC != 0)

ERRO:   LOCO 99
        HALT

OK:     DESP 4          ; Reserva 4 posições na pilha
        INSP 4          ; Restaura SP para 4096
        LODD DEST       ; AC := 42
        HALT

        ORG 0x030
ORIG:   DATA 42
VAL_NEG: DATA NEG_V
DEST:   .BLOCK 1
`,
  },
  {
    id: "05_conflito_cache",
    titlePt: "05 • Conflito de Cache e Write-Back",
    titleEn: "05 • Cache Conflict & Write-Back",
    descPt: "Acessa 0x040 e 0x050 em laço (mesmo conjunto no Direto 4×1 bloco 4), gerando conflito e write-back.",
    descEn: "Alternates 0x040 and 0x050 (same set in 4×1 block=4 direct-mapped), causing conflict misses and write-backs.",
    code: `; Thrashing de Cache: 0x040 e 0x050 diferem por 16 palavras (4 conj. × 4 pal.)
; No Mapeamento Direto 4×1 (bloco 4), ambos disputam o Conjunto 0!
        LOCO 4
        STOD ITERS

LOOP:   LODD ITERS
        JZER DONE
        SUBD ONE
        STOD ITERS

        LODD VAR_A      ; Conjunto 0, Tag 4
        ADDD ONE
        STOD VAR_A      ; Escrita suja (Write-Back) ou tráfego extra (Write-Through)

        LODD VAR_B      ; Conjunto 0, Tag 5 (evicção em Mapeamento Direto!)
        ADDD ONE
        STOD VAR_B

        JUMP LOOP

DONE:   LODD VAR_A
        ADDD VAR_B      ; AC := 10 + 4 + 20 + 4 = 38
        HALT

ONE:    DATA 1
ITERS:  DATA 0

        ORG 0x040
VAR_A:  DATA 10

        ORG 0x050
VAR_B:  DATA 20
`,
  },
];

export const CACHE_TRACE_PRESETS = [
  {
    id: "thrashing_direct",
    titlePt: "Thrashing Mapeamento Direto",
    titleEn: "Direct-Mapped Thrashing",
    descPt: "0x040 e 0x050 colidem no Conjunto 0 em cache 4×1 (bloco 4); 2-vias elimina o conflito.",
    descEn: "0x040 and 0x050 collide on Set 0 in a 4×1 (block 4) cache; 2-way eliminates conflict misses.",
    trace: `; Stride = 16 palavras -> mesmo conjunto em Direto 4x1 Bloco 4
R 0x040
R 0x050
R 0x040
R 0x050
R 0x040
R 0x050
R 0x040
R 0x050
`,
  },
  {
    id: "spatial_locality",
    titlePt: "Localidade Espacial (Bloco 4)",
    titleEn: "Spatial Locality (Block 4)",
    descPt: "Varredura sequencial em 0x040..0x047: bloco 4 obtém 75% de hit logo na 1ª passagem.",
    descEn: "Sequential scan over 0x040..0x047: block size 4 achieves 75% hits on the first pass.",
    trace: `; Leitura sequencial de 8 palavras (2 blocos de 4 palavras)
R 0x040
R 0x041
R 0x042
R 0x043
R 0x044
R 0x045
R 0x046
R 0x047
R 0x040
R 0x041
R 0x042
R 0x043
`,
  },
  {
    id: "lru_vs_fifo",
    titlePt: "LRU vs FIFO (Capacidade 2)",
    titleEn: "LRU vs FIFO (2-Line Cache)",
    descPt: "Em 1 conj. × 2 vias (bloco 1), LRU mantém o bloco quente (0x000) enquanto FIFO o descarta.",
    descEn: "With 1 set × 2 ways (block 1), LRU keeps the hot block (0x000) while FIFO evicts it.",
    trace: `; Teste com numSets=1, ways=2, wordsPerBlock=1
R 0x000
R 0x001
R 0x000
R 0x002
R 0x000
R 0x001
R 0x000
R 0x002
`,
  },
  {
    id: "repeated_writes_wt_wb",
    titlePt: "Escritas Repetidas (WT vs WB)",
    titleEn: "Repeated Writes (WT vs WB)",
    descPt: "8 escritas no mesmo endereço mostram redução drástica de tráfego RAM em Write-Back.",
    descEn: "8 writes to the same address showcase dramatic RAM traffic savings under Write-Back.",
    trace: `; Compare Write-Through vs Write-Back (e Write-Allocate vs No-Write-Allocate)
W 0x040 1
W 0x040 2
W 0x040 3
W 0x040 4
W 0x040 5
W 0x040 6
W 0x040 7
W 0x040 8
R 0x040
`,
  },
];
