/**
 * Pure ESM educational data module for Wave 2 static page generation:
 * - EXERCISES: 6 complete solved exercises (MIC-1, Cache, Binary/IEEE-754)
 * - QUIZ_QUESTIONS: 5 exam-style multiple-choice questions (PT / EN)
 * - MAC1_ISA_REFERENCE: All 23 MAC-1 instructions + 2 directives (ORG, EQU)
 * - VISUAL_GLOSSARY: 18 essential architecture terms with crisp light-theme inline SVGs
 */

function encodeUtf8Base64Url(str) {
  const bytes = new TextEncoder().encode(String(str ?? ""));
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function makeShareHash({ code = "", cacheCfg = null } = {}) {
  const parts = [`code=${encodeUtf8Base64Url(code)}`];
  if (cacheCfg && typeof cacheCfg === "object") {
    parts.push(`cfg=${encodeUtf8Base64Url(JSON.stringify(cacheCfg))}`);
  }
  return `#${parts.join("&")}`;
}

/* ==========================================================================
   1. Solved Exercises (6 complete items)
   ========================================================================== */

const EX1_CODE = `LODD X
ADDD Y
SUBD Z
STOD OUT
HALT
X: DATA 18
Y: DATA 27
Z: DATA 5
OUT: DATA 0`;

const EX2_CODE = `LOCO 9
PUSH
LOCO 6
PUSH
CALL SOMA_DUPLA
STOD RESULT
INSP 2
HALT

SOMA_DUPLA: DESP 1
LODL 2
ADDL 3
STOL 0
LODL 0
ADDL 2
INSP 1
RETN

RESULT: DATA 0`;

const EX3_CODE = `NEG_K EQU -15
        LOCO ORIG
        PSHI
        LOCO DEST
        POPI
        LODD VAL
        JNEG NEG_OK
        JUMP FAIL
NEG_OK: SWAP
        SWAP
        LODD DEST
        JNZE DONE
FAIL:   LOCO 0
DONE:   HALT

        ORG 0x030
ORIG:   DATA 42
VAL:    DATA NEG_K
DEST:   .BLOCK 1`;

const EX4_CODE = `        LOCO 0
        STOD TOTAL
        LODD V0
        ADDD V1
        ADDD V2
        ADDD V3
        STOD TOTAL
        HALT

        ORG 0x040
V0:     DATA 10
V1:     DATA 20
V2:     DATA 30
V3:     DATA 40
TOTAL:  DATA 0`;

const EX4_CFG = {
  numSets: 4,
  ways: 1,
  wordsPerBlock: 4,
  replacementPolicy: "lru",
  writePolicy: "write_through",
  writeAllocPolicy: "write_allocate",
  missPenalty: 4,
};

const EX5_CODE = `        LOCO 4
        STOD ITERS
LOOP:   LODD ITERS
        JZER DONE
        SUBD ONE
        STOD ITERS
        LODD A
        ADDD ONE
        STOD A
        LODD B
        ADDD ONE
        STOD B
        JUMP LOOP
DONE:   LODD A
        ADDD B
        HALT

ONE:    DATA 1
ITERS:  DATA 0
        ORG 0x040
A:      DATA 10
        ORG 0x050
B:      DATA 20`;

const EX5_CFG = {
  numSets: 4,
  ways: 1,
  wordsPerBlock: 4,
  replacementPolicy: "lru",
  writePolicy: "write_back",
  writeAllocPolicy: "write_allocate",
  missPenalty: 4,
};

const EX6_CODE = `LODD MAX16
ADDD ONE
STOD WRAP_NEG
SUBD ONE
STOD WRAP_POS
HALT
MAX16: DATA 32767
ONE: DATA 1
WRAP_NEG: DATA 0
WRAP_POS: DATA 0`;

export const EXERCISES = [
  {
    slugPt: "rastreio-ciclo-mic1-soma-subtracao",
    slugEn: "mic1-cycle-trace-add-sub",
    topic: "mic1",
    difficulty: "basic",
    toolTarget: "mic1",
    simulatorCode: EX1_CODE,
    simulatorCacheCfg: null,
    simHash: makeShareHash({ code: EX1_CODE }),
    pt: {
      title: "Rastreio de AC, PC, MAR e MBR em Soma e Subtração MAC-1",
      description:
        "Acompanhe passo a passo a execução das macroinstruções LODD, ADDD, SUBD e STOD no caminho de dados MIC-1.",
      badge: "MIC-1 • Básico",
      statementHtml: `<p>Considere o programa MAC-1 abaixo carregado a partir do endereço <code>0x000</code>:</p>
<pre><code>${EX1_CODE}</code></pre>
<p>Determine: (a) o endereço de cada instrução e variável; (b) o valor de <code>AC</code>, <code>MAR</code> e <code>MBR</code> após <code>SUBD Z</code>; (c) o conteúdo final de <code>OUT</code> e o motivo da parada em <code>HALT</code>.</p>`,
      hints: [
        "No MIC-1, cada instrução ou palavra DATA ocupa exatamente 1 endereço de 16 bits.",
        "Lembre-se de que SUBD Z usa complemento de 2 no microprograma: AC := AC + 1 + NOT MBR (micros 15..18).",
        "HALT é uma pseudo-instrução montada como JUMP para o próprio endereço (0x004 -> 0x6004).",
      ],
      solutionHtml: `<ol>
<li><strong>Mapa de memória:</strong> <code>0x000: LODD 5</code>, <code>0x001: ADDD 6</code>, <code>0x002: SUBD 7</code>, <code>0x003: STOD 8</code>, <code>0x004: HALT (JUMP 4)</code>, <code>0x005 (X)=18</code>, <code>0x006 (Y)=27</code>, <code>0x007 (Z)=5</code>, <code>0x008 (OUT)=0</code>.</li>
<li><strong>Após <code>LODD X</code>:</strong> <code>MAR=0x005</code>, <code>MBR=18</code>, <code>AC=18</code>, <code>PC=0x001</code>.</li>
<li><strong>Após <code>ADDD Y</code>:</strong> <code>MAR=0x006</code>, <code>MBR=27</code>, <code>AC=18+27=45</code>, <code>PC=0x002</code>.</li>
<li><strong>Após <code>SUBD Z</code>:</strong> <code>MAR=0x007</code>, <code>MBR=5 (0x0005)</code>. Micro 16 calcula <code>AC=45+1=46</code>; micro 17 calcula <code>A=NOT 5=-6</code>; micro 18 calcula <code>AC=46+(-6)=40 (0x0028)</code>, <code>PC=0x003</code>.</li>
<li><strong>Após <code>STOD OUT</code>:</strong> grava <code>40</code> em <code>m[0x008]</code>. Em <code>0x004</code>, <code>JUMP 4</code> mantém <code>PC == PC_atual</code>, encerrando a simulação como <code>HALT</code>.</li>
</ol>`,
      takeaway:
        "No MIC-1 de Tanenbaum não existe instrução de subtração nativa na ULA: SUBD sintetiza A - B com A + 1 + NOT B em 3 microinstruções.",
      relatedGuideSlug: "arquitetura-mic1-barramento-datapath",
    },
    en: {
      title: "Tracing AC, PC, MAR, and MBR Through MAC-1 Add and Subtract",
      description:
        "Step through LODD, ADDD, SUBD, and STOD across the MIC-1 datapath and verify final register and memory values.",
      badge: "MIC-1 • Basic",
      statementHtml: `<p>Consider the following MAC-1 program loaded starting at address <code>0x000</code>:</p>
<pre><code>${EX1_CODE}</code></pre>
<p>Determine: (a) the address of every instruction and variable; (b) <code>AC</code>, <code>MAR</code>, and <code>MBR</code> after <code>SUBD Z</code>; (c) the final value stored in <code>OUT</code> and how <code>HALT</code> stops the CPU.</p>`,
      hints: [
        "Every MAC-1 instruction or DATA word occupies exactly one 16-bit memory slot.",
        "SUBD Z computes two's-complement subtraction in microcode: AC := AC + 1 + NOT MBR (micros 15..18).",
        "HALT is a pseudo-instruction assembled as a JUMP to its own address (0x004 -> 0x6004).",
      ],
      solutionHtml: `<ol>
<li><strong>Memory map:</strong> <code>0x000: LODD 5</code>, <code>0x001: ADDD 6</code>, <code>0x002: SUBD 7</code>, <code>0x003: STOD 8</code>, <code>0x004: HALT (JUMP 4)</code>, <code>0x005 (X)=18</code>, <code>0x006 (Y)=27</code>, <code>0x007 (Z)=5</code>, <code>0x008 (OUT)=0</code>.</li>
<li><strong>After <code>LODD X</code>:</strong> <code>MAR=0x005</code>, <code>MBR=18</code>, <code>AC=18</code>, <code>PC=0x001</code>.</li>
<li><strong>After <code>ADDD Y</code>:</strong> <code>MAR=0x006</code>, <code>MBR=27</code>, <code>AC=18+27=45</code>, <code>PC=0x002</code>.</li>
<li><strong>After <code>SUBD Z</code>:</strong> <code>MAR=0x007</code>, <code>MBR=5 (0x0005)</code>. Micro 16 sets <code>AC=45+1=46</code>; micro 17 sets <code>A=NOT 5=-6</code>; micro 18 sets <code>AC=46+(-6)=40 (0x0028)</code>, <code>PC=0x003</code>.</li>
<li><strong>After <code>STOD OUT</code>:</strong> writes <code>40</code> to <code>m[0x008]</code>. At <code>0x004</code>, <code>JUMP 4</code> leaves <code>PC == macroPC</code>, triggering <code>HALT</code>.</li>
</ol>`,
      takeaway:
        "Because the MIC-1 ALU has no subtract opcode, SUBD synthesizes A - B as A + 1 + NOT B across multiple microinstructions.",
      relatedGuideSlug: "mic1-architecture-bus-datapath",
    },
  },
  {
    slugPt: "frame-pilha-call-desp-lodl-retn",
    slugEn: "stack-frame-call-desp-lodl-retn",
    topic: "mic1",
    difficulty: "intermediate",
    toolTarget: "mic1",
    simulatorCode: EX2_CODE,
    simulatorCacheCfg: null,
    simHash: makeShareHash({ code: EX2_CODE }),
    pt: {
      title: "Frame de Pilha com CALL, DESP, LODL, STOL e RETN",
      description:
        "Calcule a evolução de SP e os deslocamentos relativos (SP + offset) em uma sub-rotina com variável local.",
      badge: "MIC-1 • Intermediário",
      statementHtml: `<p>Partindo de <code>SP = 4096 (0x1000)</code>, trace a execução da sub-rotina abaixo:</p>
<pre><code>${EX2_CODE}</code></pre>
<p>Responda: (a) qual o valor de <code>SP</code> imediatamente após <code>DESP 1</code>? (b) quais endereços correspondem a <code>LODL 2</code> e <code>ADDL 3</code>? (c) qual o valor final de <code>RESULT</code> e de <code>SP</code> após <code>INSP 2</code>?</p>`,
      hints: [
        "PUSH e CALL sempre decrementam SP antes de escrever na memória (pilha cresce para endereços menores).",
        "DESP y subtrai y de SP (reserva variáveis locais); INSP y soma y a SP (libera espaço).",
        "Com 1 variável local (SP+0) e endereço de retorno (SP+1), os argumentos ficam em SP+2 e SP+3.",
      ],
      solutionHtml: `<ol>
<li><code>PUSH 9</code> → <code>SP=4095, m[4095]=9</code>. <code>PUSH 6</code> → <code>SP=4094, m[4094]=6</code>.</li>
<li><code>CALL SOMA_DUPLA</code> → <code>SP=4093, m[4093]=0x0005</code> (endereço de retorno: <code>STOD RESULT</code>).</li>
<li><code>DESP 1</code> → <code>SP=4092</code> (aloca 1 palavra local em <code>SP+0 = 4092</code>).</li>
<li><code>LODL 2</code> lê <code>m[4092+2]=m[4094]=6</code>. <code>ADDL 3</code> soma <code>m[4092+3]=m[4095]=9</code>, dando <code>AC=15</code>.</li>
<li><code>STOL 0</code> grava <code>15</code> em <code>m[4092]</code>. <code>LODL 0</code> + <code>ADDL 2</code> calcula <code>15+6=21</code> em <code>AC</code>.</li>
<li><code>INSP 1</code> volta <code>SP=4093</code>; <code>RETN</code> lê <code>PC=0x0005</code> e incrementa <code>SP=4094</code>; <code>STOD RESULT</code> grava <strong>21</strong>; <code>INSP 2</code> restaura <code>SP=4096</code>.</li>
</ol>`,
      takeaway:
        "No MAC-1, toda alocação local (DESP) desloca os offsets dos parâmetros empilhados pelo chamador; esquecer o INSP antes de RETN corrompe o endereço de retorno.",
      relatedGuideSlug: "pilha-subrotinas-mac1",
    },
    en: {
      title: "Stack Frame Trace with CALL, DESP, LODL, STOL, and RETN",
      description:
        "Track SP changes and relative stack offsets (SP + x) inside a subroutine with a local variable.",
      badge: "MIC-1 • Intermediate",
      statementHtml: `<p>Starting from <code>SP = 4096 (0x1000)</code>, trace this subroutine:</p>
<pre><code>${EX2_CODE}</code></pre>
<p>Answer: (a) what is <code>SP</code> right after <code>DESP 1</code>? (b) which memory addresses do <code>LODL 2</code> and <code>ADDL 3</code> read? (c) what are the final values of <code>RESULT</code> and <code>SP</code> after <code>INSP 2</code>?</p>`,
      hints: [
        "PUSH and CALL decrement SP before writing to memory (stack grows downward).",
        "DESP y subtracts y from SP (allocates locals); INSP y adds y to SP (deallocates).",
        "With 1 local at SP+0 and the return address at SP+1, caller arguments sit at SP+2 and SP+3.",
      ],
      solutionHtml: `<ol>
<li><code>PUSH 9</code> → <code>SP=4095, m[4095]=9</code>. <code>PUSH 6</code> → <code>SP=4094, m[4094]=6</code>.</li>
<li><code>CALL SOMA_DUPLA</code> → <code>SP=4093, m[4093]=0x0005</code> (return address: <code>STOD RESULT</code>).</li>
<li><code>DESP 1</code> → <code>SP=4092</code> (allocates 1 local word at <code>SP+0 = 4092</code>).</li>
<li><code>LODL 2</code> reads <code>m[4092+2]=m[4094]=6</code>. <code>ADDL 3</code> adds <code>m[4092+3]=m[4095]=9</code>, giving <code>AC=15</code>.</li>
<li><code>STOL 0</code> saves <code>15</code> at <code>m[4092]</code>. <code>LODL 0</code> + <code>ADDL 2</code> yields <code>15+6=21</code> in <code>AC</code>.</li>
<li><code>INSP 1</code> sets <code>SP=4093</code>; <code>RETN</code> pops <code>PC=0x0005</code> and increments <code>SP=4094</code>; <code>STOD RESULT</code> writes <strong>21</strong>; <code>INSP 2</code> restores <code>SP=4096</code>.</li>
</ol>`,
      takeaway:
        "Every DESP shifts parameter offsets upward by the local count, and omitting the matching INSP before RETN breaks the return address.",
      relatedGuideSlug: "mac1-stack-subroutines",
    },
  },
  {
    slugPt: "pshi-popi-swap-e-desvios-sinalizados",
    slugEn: "pshi-popi-swap-signed-branches",
    topic: "mic1",
    difficulty: "exam",
    toolTarget: "mic1",
    simulatorCode: EX3_CODE,
    simulatorCacheCfg: null,
    simHash: makeShareHash({ code: EX3_CODE }),
    pt: {
      title: "Operações Indiretas (PSHI/POPI), SWAP e Bug Clássico da Micro 56",
      description:
        "Analise transferência indireta via pilha, troca AC↔SP e por que POPI coloca +1 no Barramento A e SP no Barramento B.",
      badge: "MIC-1 • Prova",
      statementHtml: `<p>Examine o programa abaixo (que usa <code>EQU</code>, <code>ORG</code> e <code>.BLOCK</code>):</p>
<pre><code>${EX3_CODE}</code></pre>
<p>Responda: (a) qual valor termina em <code>m[DEST]</code> e em <code>AC</code>? (b) por que a microinstrução 56 (<code>POPI</code>) precisa configurar <code>a = "+1", b = "SP"</code> em vez de <code>a = "SP", b = "+1"</code>? (c) o desvio <code>JNEG NEG_OK</code> é tomado?</p>`,
      hints: [
        "No caminho de dados MIC-1, o registrador MAR só pode receber dados provenientes do Latch B.",
        "POPI lê m[SP antigo] e incrementa SP na mesma microinstrução.",
        "NEG_K vale -15 (bit 15 = 1, flag N = 1).",
      ],
      solutionHtml: `<ol>
<li><code>LOCO ORIG</code> coloca <code>0x030</code> em <code>AC</code>. <code>PSHI</code> lê <code>m[0x030]=42</code>, decrementa <code>SP=4095</code> e grava <code>42</code> em <code>m[4095]</code>. <code>LOCO DEST</code> coloca <code>0x032</code> em <code>AC</code>; <code>POPI</code> desempilha <code>42</code> e grava em <code>m[0x032]</code>, restaurando <code>SP=4096</code>.</li>
<li><strong>Hardware da micro 56:</strong> o <code>MAR</code> carrega obrigatoriamente a saída do <code>Latch B</code>. Se colocássemos <code>+1</code> em <code>B</code>, o <code>MAR</code> receberia o endereço <code>1</code> em vez de <code>SP</code>! Ao colocar <code>SP</code> em <code>B</code> e <code>+1</code> em <code>A</code>, temos simultaneamente <code>MAR := SP</code> e <code>SP := (+1) + SP</code> (a soma é comutativa).</li>
<li><code>LODD VAL</code> carrega <code>-15 (0xFFF1)</code> → bit de sinal <code>N=1</code> → <code>JNEG NEG_OK</code> é tomado. Dois <code>SWAP</code> restauram <code>AC=-15, SP=4096</code>. Por fim, <code>LODD DEST</code> carrega <strong>42</strong> em <code>AC</code> e <code>JNZE DONE</code> encerra em <code>HALT</code>.</li>
</ol>`,
      takeaway:
        "Questão clássica de prova: MAR só enxerga o Barramento B, então qualquer microinstrução que faz mar := R; R := R + 1 exige a = +1 e b = R.",
      relatedGuideSlug: "arquitetura-mic1-barramento-datapath",
    },
    en: {
      title: "Indirect Stack Ops (PSHI/POPI), SWAP, and the Classic Micro 56 Trap",
      description:
        "Trace indirect stack transfers, AC↔SP swaps, and explain why POPI routes +1 on Bus A and SP on Bus B.",
      badge: "MIC-1 • Exam",
      statementHtml: `<p>Inspect this program using <code>EQU</code>, <code>ORG</code>, and <code>.BLOCK</code>:</p>
<pre><code>${EX3_CODE}</code></pre>
<p>Answer: (a) what value ends up in <code>m[DEST]</code> and <code>AC</code>? (b) why must microinstruction 56 (<code>POPI</code>) encode <code>a = "+1", b = "SP"</code> instead of <code>a = "SP", b = "+1"</code>? (c) is <code>JNEG NEG_OK</code> taken?</p>`,
      hints: [
        "In the MIC-1 datapath, MAR can only latch data coming from Latch B.",
        "POPI must read m[old SP] and increment SP inside the same microcycle.",
        "NEG_K equals -15 (bit 15 = 1, flag N = 1).",
      ],
      solutionHtml: `<ol>
<li><code>LOCO ORIG</code> sets <code>AC = 0x030</code>. <code>PSHI</code> reads <code>m[0x030]=42</code>, decrements <code>SP=4095</code>, and stores <code>42</code> at <code>m[4095]</code>. <code>LOCO DEST</code> sets <code>AC = 0x032</code>; <code>POPI</code> pops <code>42</code> into <code>m[0x032]</code> and restores <code>SP=4096</code>.</li>
<li><strong>Micro 56 hardware constraint:</strong> <code>MAR</code> is wired exclusively to <code>Latch B</code>. Putting <code>+1</code> on Bus B would load <code>MAR = 1</code> instead of <code>MAR = SP</code>! Placing <code>SP</code> on B and <code>+1</code> on A achieves both <code>MAR := SP</code> and <code>SP := (+1) + SP</code> simultaneously.</li>
<li><code>LODD VAL</code> loads <code>-15 (0xFFF1)</code> → <code>N=1</code> → <code>JNEG NEG_OK</code> is taken. Two <code>SWAP</code> instructions restore <code>AC=-15, SP=4096</code>. Finally, <code>LODD DEST</code> loads <strong>42</strong> and <code>JNZE DONE</code> halts cleanly.</li>
</ol>`,
      takeaway:
        "Exam favorite: MAR only reads Bus B, so every simultaneous mar := R; R := R + 1 microinstruction must put +1 on A and R on B.",
      relatedGuideSlug: "mic1-architecture-bus-datapath",
    },
  },
  {
    slugPt: "mapeamento-direto-tag-indice-offset",
    slugEn: "direct-mapped-tag-index-offset",
    topic: "cache",
    difficulty: "basic",
    toolTarget: "cache-lab",
    simulatorCode: EX4_CODE,
    simulatorCacheCfg: EX4_CFG,
    simHash: makeShareHash({ code: EX4_CODE, cacheCfg: EX4_CFG }),
    pt: {
      title: "Decomposição Tag / Índice / Offset e Localidade Espacial",
      description:
        "Divida endereços de 12 bits em Tag, Conjunto e Offset para uma cache de mapeamento direto 4×1 com bloco de 4 palavras.",
      badge: "Cache • Básico",
      statementHtml: `<p>Uma D-Cache MAC-1 (endereços de 12 bits) possui <strong>4 conjuntos</strong>, <strong>1 via (Mapeamento Direto)</strong> e <strong>4 palavras por bloco</strong>. Considere a leitura sequencial de <code>V0..V3</code> iniciada em <code>0x040</code>:</p>
<pre><code>${EX4_CODE}</code></pre>
<p>Determine: (a) quantos bits vão para <code>Offset</code>, <code>Índice</code> e <code>Tag</code>; (b) a decomposição de <code>0x040</code> e <code>0x043</code>; (c) quantos hits e misses ocorrem nos 4 acessos de leitura <code>V0, V1, V2, V3</code>.</p>`,
      hints: [
        "bitsOffset = log2(palavrasPorBloco); bitsIndex = log2(numSets).",
        "0x040 em binário de 12 bits é 0000 0100 0000.",
        "Quando V0 sofre miss, o bloco inteiro (0x040..0x043) é trazido da RAM de uma vez.",
      ],
      solutionHtml: `<ol>
<li><strong>Partição de 12 bits:</strong> <code>Offset = log2(4) = 2 bits</code>, <code>Índice = log2(4) = 2 bits</code>, <code>Tag = 12 - 2 - 2 = 8 bits</code>.</li>
<li><strong><code>0x040</code>:</strong> <code>00000100 | 00 | 00</code> → Tag=<code>0x04</code>, Conjunto=<code>0</code>, Offset=<code>0</code>.<br>
<strong><code>0x043</code>:</strong> <code>00000100 | 00 | 11</code> → Tag=<code>0x04</code>, Conjunto=<code>0</code>, Offset=<code>3</code>.</li>
<li><strong>Localidade espacial:</strong> <code>V0</code> gera <strong>1 Miss Compulsório</strong> e carrega as 4 palavras do bloco <code>0x040..0x043</code>. Os acessos seguintes (<code>V1</code>, <code>V2</code>, <code>V3</code>) acertam em cheio no mesmo bloco → <strong>3 Hits e 1 Miss (75% de Hit Rate)</strong>!</li>
</ol>`,
      takeaway:
        "Blocos maiores exploram localidade espacial: o primeiro miss paga a busca na RAM e entrega as palavras vizinhas de graça.",
      relatedGuideSlug: "memoria-cache-3cs-mapeamento",
    },
    en: {
      title: "Tag / Index / Offset Decoding and Spatial Locality",
      description:
        "Split 12-bit MAC-1 addresses into Tag, Set Index, and Block Offset for a 4×1 direct-mapped cache with 4-word blocks.",
      badge: "Cache • Basic",
      statementHtml: `<p>A MAC-1 D-Cache (12-bit address space) has <strong>4 sets</strong>, <strong>1 way (Direct-Mapped)</strong>, and <strong>4 words per block</strong>. Consider reading <code>V0..V3</code> starting at <code>0x040</code>:</p>
<pre><code>${EX4_CODE}</code></pre>
<p>Find: (a) bit widths for <code>Offset</code>, <code>Index</code>, and <code>Tag</code>; (b) the breakdown of <code>0x040</code> and <code>0x043</code>; (c) how many hits and misses occur across the four reads <code>V0..V3</code>.</p>`,
      hints: [
        "bitsOffset = log2(wordsPerBlock); bitsIndex = log2(numSets).",
        "0x040 in 12-bit binary is 0000 0100 0000.",
        "On the miss to V0, the entire 4-word block (0x040..0x043) is fetched from RAM.",
      ],
      solutionHtml: `<ol>
<li><strong>12-bit layout:</strong> <code>Offset = log2(4) = 2 bits</code>, <code>Index = log2(4) = 2 bits</code>, <code>Tag = 12 - 2 - 2 = 8 bits</code>.</li>
<li><strong><code>0x040</code>:</strong> <code>00000100 | 00 | 00</code> → Tag=<code>0x04</code>, Set=<code>0</code>, Offset=<code>0</code>.<br>
<strong><code>0x043</code>:</strong> <code>00000100 | 00 | 11</code> → Tag=<code>0x04</code>, Set=<code>0</code>, Offset=<code>3</code>.</li>
<li><strong>Spatial locality:</strong> <code>V0</code> incurs <strong>1 Compulsory Miss</strong> and fills the cache line with <code>0x040..0x043</code>. The next three reads (<code>V1</code>, <code>V2</code>, <code>V3</code>) hit immediately → <strong>3 Hits / 1 Miss (75% Hit Rate)</strong>!</li>
</ol>`,
      takeaway:
        "Multi-word cache lines harvest spatial locality: one RAM refill pays for the whole neighborhood of sequential addresses.",
      relatedGuideSlug: "cache-memory-3cs-mapping",
    },
  },
  {
    slugPt: "conflito-thrashing-amat-write-back",
    slugEn: "conflict-thrashing-amat-write-back",
    topic: "cache",
    difficulty: "exam",
    toolTarget: "cache-lab",
    simulatorCode: EX5_CODE,
    simulatorCacheCfg: EX5_CFG,
    simHash: makeShareHash({ code: EX5_CODE, cacheCfg: EX5_CFG }),
    pt: {
      title: "Thrashing por Conflito (3Cs), Write-Back e Cálculo de AMAT",
      description:
        "Diagnostique misses de conflito entre 0x040 e 0x050, calcule o AMAT com penalidade de miss e veja como 2-vias resolve o problema.",
      badge: "Cache • Prova",
      statementHtml: `<p>No programa abaixo, <code>A</code> está em <code>0x040</code> e <code>B</code> em <code>0x050</code> (distância de 16 palavras):</p>
<pre><code>${EX5_CODE}</code></pre>
<p>Em uma cache <strong>4×1 (bloco 4)</strong> com <code>hitTime = 1</code> e <code>missPenalty = 4</code>: (a) por que <code>A</code> e <code>B</code> geram <em>Conflict Miss</em>? (b) calcule o AMAT de uma cache com <code>Hit Rate = 62,5%</code> (sem write-back extra) versus <code>22,5%</code>; (c) o que acontece em <code>Write-Back</code> quando uma linha <em>dirty</em> sofre evicção?</p>`,
      hints: [
        "Tamanho total da cache = 4 conjuntos × 4 palavras = 16 palavras (stride de 16 mapeia para o mesmo conjunto!).",
        "Fórmula base: AMAT = hitTime + missRate × missPenalty.",
        "Em Write-Back, substituir uma linha dirty exige gravar o bloco inteiro na RAM antes de ler o novo.",
      ],
      solutionHtml: `<ol>
<li><strong>Conflito no Conjunto 0:</strong> <code>0x040</code> tem bits de índice <code>00</code> (Tag <code>0x04</code>) e <code>0x050</code> também tem índice <code>00</code> (Tag <code>0x05</code>). Como há apenas 1 via, ambos expulsam um ao outro repetidamente mesmo havendo 3 conjuntos vazios/disponíveis — definição exata de <strong>Conflict Miss</strong> (3Cs).</li>
<li><strong>Cálculo de AMAT:</strong>
<ul>
<li>Com 22,5% Hit (<code>missRate = 0,775</code>): <code>AMAT = 1 + 0,775 × 4 = 4,10 ciclos</code>.</li>
<li>Com 62,5% Hit (<code>missRate = 0,375</code>): <code>AMAT = 1 + 0,375 × 4 = 2,50 ciclos</code> (redução de 39% no tempo médio!).</li>
</ul></li>
<li><strong>Evicção Dirty em Write-Back:</strong> o bloco modificado precisa ser descarregado (<em>write-back</em>) para a RAM antes do carregamento do novo bloco, adicionando mais uma penalidade de miss (<code>+4</code> ciclos de stall no simulador).</li>
</ol>`,
      takeaway:
        "Aumentar a associatividade de 1-via para 2-vias elimina o pingue-pongue entre A e B mantendo exatamente a mesma capacidade total em bytes.",
      relatedGuideSlug: "memoria-cache-3cs-mapeamento",
    },
    en: {
      title: "Conflict Thrashing (3Cs), Write-Back, and AMAT Calculation",
      description:
        "Diagnose conflict misses between 0x040 and 0x050, compute AMAT under miss penalties, and see how 2-way associativity stops thrashing.",
      badge: "Cache • Exam",
      statementHtml: `<p>In the program below, <code>A</code> sits at <code>0x040</code> and <code>B</code> at <code>0x050</code> (stride of 16 words):</p>
<pre><code>${EX5_CODE}</code></pre>
<p>With a <strong>4×1 (block 4)</strong> cache, <code>hitTime = 1</code>, and <code>missPenalty = 4</code>: (a) why do <code>A</code> and <code>B</code> cause <em>Conflict Misses</em>? (b) compute AMAT at <code>62.5%</code> Hit Rate vs <code>22.5%</code> (without extra WB stalls); (c) what happens under <code>Write-Back</code> when a dirty line is evicted?</p>`,
      hints: [
        "Total cache size = 4 sets × 4 words = 16 words (a stride of 16 maps to the exact same set!).",
        "Base formula: AMAT = hitTime + missRate × missPenalty.",
        "Under Write-Back, evicting a dirty line requires flushing that block to RAM before loading the new one.",
      ],
      solutionHtml: `<ol>
<li><strong>Set 0 collision:</strong> both <code>0x040</code> (Tag <code>0x04</code>) and <code>0x050</code> (Tag <code>0x05</code>) have index bits <code>00</code>. With only 1 way, they endlessly evict each other while the rest of the cache sits idle — classic <strong>Conflict Misses</strong>.</li>
<li><strong>AMAT calculation:</strong>
<ul>
<li>At 22.5% Hit (<code>missRate = 0.775</code>): <code>AMAT = 1 + 0.775 × 4 = 4.10 cycles</code>.</li>
<li>At 62.5% Hit (<code>missRate = 0.375</code>): <code>AMAT = 1 + 0.375 × 4 = 2.50 cycles</code> (39% lower average access time).</li>
</ul></li>
<li><strong>Dirty eviction in Write-Back:</strong> the modified block must be written back to RAM before fetching the replacement block, incurring an extra miss penalty stall (<code>+4</code> cycles in our simulator).</li>
</ol>`,
      takeaway:
        "Switching from direct-mapped to 2-way set-associative eliminates A/B ping-ponging without adding a single extra word of cache capacity.",
      relatedGuideSlug: "cache-memory-3cs-mapping",
    },
  },
  {
    slugPt: "overflow-complemento-de-2-e-ieee754",
    slugEn: "twos-complement-overflow-and-ieee754",
    topic: "binary",
    difficulty: "intermediate",
    toolTarget: "converter",
    simulatorCode: EX6_CODE,
    simulatorCacheCfg: null,
    simHash: makeShareHash({ code: EX6_CODE }),
    pt: {
      title: "Overflow em 16 Bits (Complemento de 2) e Codificação IEEE-754 de -13,625",
      description:
        "Verifique as flags N, Z, C e V em 32767 + 1 e codifique passo a passo o float32 -13,625 em hexadecimal.",
      badge: "Binário • Intermediário",
      statementHtml: `<p><strong>Parte A (16 bits):</strong> ao somar <code>32767 (0x7FFF) + 1 (0x0001)</code> em complemento de 2, qual o resultado em decimal com sinal e quais os valores de <code>N, Z, C, V</code>?</p>
<p><strong>Parte B (IEEE-754 32 bits):</strong> converta <code>-13,625</code> para sinal, expoente polarizado (viés 127), mantissa de 23 bits e palavra hexadecimal final.</p>`,
      hints: [
        "Overflow com sinal (V=1) ocorre quando dois operandos positivos geram resultado negativo (ou dois negativos geram positivo).",
        "13 = 1101₂ e 0,625 = 0,5 + 0,125 = 0,101₂.",
        "Normalize 1101,101₂ como 1,101101₂ × 2³ e some o viés 127 ao expoente 3.",
      ],
      solutionHtml: `<ol>
<li><strong>Parte A (<code>0x7FFF + 0x0001</code>):</strong> soma binária = <code>0x8000</code>, que em complemento de 2 representa <strong>-32768</strong>. Flags: <code>N=1</code> (MSB=1), <code>Z=0</code>, <code>C=0</code> (não houve carry fora do bit 15), <strong><code>V=1</code></strong> (dois positivos viraram negativo!).</li>
<li><strong>Parte B (<code>-13,625</code> em IEEE-754):</strong>
<ul>
<li><strong>Sinal:</strong> negativo → <code>1</code>.</li>
<li><strong>Binário:</strong> <code>13,625 = 1101,101₂ = 1,101101₂ × 2³</code>.</li>
<li><strong>Expoente:</strong> <code>3 + 127 = 130 = 10000010₂</code>.</li>
<li><strong>Mantissa (23 bits, sem o 1 implícito):</strong> <code>10110100000000000000000</code>.</li>
<li><strong>Resultado:</strong> <code>1 10000010 10110100000000000000000</code> = <strong><code>0xC15A0000</code></strong>.</li>
</ul></li>
</ol>`,
      takeaway:
        "Carry (C) detecta estouro sem sinal; Overflow (V) detecta estouro com sinal. Em IEEE-754, o viés 127 permite comparar expoentes como inteiros sem sinal.",
      relatedGuideSlug: "complemento-de-2-e-ieee754",
    },
    en: {
      title: "16-Bit Two's-Complement Overflow & IEEE-754 Encoding of -13.625",
      description:
        "Check N, Z, C, V flags for 32767 + 1 and encode -13.625 step by step into IEEE-754 single-precision hex.",
      badge: "Binary • Intermediate",
      statementHtml: `<p><strong>Part A (16-bit):</strong> when adding <code>32767 (0x7FFF) + 1 (0x0001)</code> in two's complement, what is the signed result and what are flags <code>N, Z, C, V</code>?</p>
<p><strong>Part B (IEEE-754 32-bit):</strong> encode <code>-13.625</code> into sign, biased exponent (bias 127), 23-bit mantissa, and final hex word.</p>`,
      hints: [
        "Signed overflow (V=1) happens when two positives produce a negative (or two negatives produce a positive).",
        "13 = 1101₂ and 0.625 = 0.5 + 0.125 = 0.101₂.",
        "Normalize 1101.101₂ as 1.101101₂ × 2³ and add bias 127 to exponent 3.",
      ],
      solutionHtml: `<ol>
<li><strong>Part A (<code>0x7FFF + 0x0001</code>):</strong> binary sum = <code>0x8000</code>, which equals <strong>-32768</strong> in signed 16-bit two's complement. Flags: <code>N=1</code> (MSB=1), <code>Z=0</code>, <code>C=0</code> (no carry out of bit 15), <strong><code>V=1</code></strong> (two positives yielded a negative!).</li>
<li><strong>Part B (<code>-13.625</code> in IEEE-754):</strong>
<ul>
<li><strong>Sign:</strong> negative → <code>1</code>.</li>
<li><strong>Binary:</strong> <code>13.625 = 1101.101₂ = 1.101101₂ × 2³</code>.</li>
<li><strong>Biased exponent:</strong> <code>3 + 127 = 130 = 10000010₂</code>.</li>
<li><strong>Mantissa (23 bits, dropping implicit leading 1):</strong> <code>10110100000000000000000</code>.</li>
<li><strong>Result:</strong> <code>1 10000010 10110100000000000000000</code> = <strong><code>0xC15A0000</code></strong>.</li>
</ul></li>
</ol>`,
      takeaway:
        "Carry (C) flags unsigned wraparound; Overflow (V) flags signed wraparound. IEEE-754 bias 127 lets hardware compare exponents as unsigned bytes.",
      relatedGuideSlug: "twos-complement-and-ieee754",
    },
  },
];

/* ==========================================================================
   2. Quick Exam Quiz (5 questions per language)
   ========================================================================== */

export const QUIZ_QUESTIONS = {
  pt: [
    {
      id: "q-mic1-popi",
      topic: "mic1",
      question: "Na microinstrução 56 (POPI: mar := sp; sp := sp + 1; rd;), por que SP vai no Barramento B e +1 no Barramento A?",
      options: [
        "Porque o registrador MAR só lê o Latch B, e A + B é comutativa.",
        "Porque o deslocador só desloca valores vindos do Barramento B.",
        "Porque a constante +1 não pode trafegar no Barramento B.",
        "Porque o AMUX bloqueia o registrador SP no Barramento A.",
      ],
      answerIndex: 0,
      explanation:
        "No datapath MIC-1, MAR está conectado exclusivamente ao Latch B. Colocar SP em B garante MAR := SP antigo enquanto A + B = (+1) + SP atualiza SP.",
    },
    {
      id: "q-cache-3cs",
      topic: "cache",
      question: "Um acesso a um bloco já visto antes falha em uma cache 4×1 direta, mas teria acertado em uma cache totalmente associativa LRU de mesma capacidade. Qual é o tipo desse miss (3Cs)?",
      options: [
        "Miss Compulsório",
        "Miss de Capacidade",
        "Miss de Conflito",
        "Miss de Coerência",
      ],
      answerIndex: 2,
      explanation:
        "Se uma cache totalmente associativa de mesmo tamanho manteria o bloco residente, o miss ocorreu apenas pela restrição de mapeamento — logo, é um Miss de Conflito.",
    },
    {
      id: "q-cache-amat",
      topic: "cache",
      question: "Qual é o AMAT de uma cache com tempo de hit = 1 ciclo, taxa de hit = 80% e penalidade de miss = 5 ciclos?",
      options: ["1,8 ciclo", "2,0 ciclos", "4,0 ciclos", "5,0 ciclos"],
      answerIndex: 1,
      explanation:
        "AMAT = hitTime + missRate × missPenalty = 1 + 0,20 × 5 = 1 + 1 = 2,0 ciclos.",
    },
    {
      id: "q-bin-overflow",
      topic: "binary",
      question: "Em aritmética de 16 bits em complemento de 2, qual soma ativa obrigatoriamente a flag de Overflow (V = 1)?",
      options: [
        "(-1) + 1",
        "100 + (-50)",
        "32767 + 1",
        "0 + 32767",
      ],
      answerIndex: 2,
      explanation:
        "32767 (0x7FFF) é o maior inteiro com sinal em 16 bits; somar +1 produz 0x8000 (-32768), invertendo o sinal indevidamente (V=1). Já (-1)+1 gera apenas Carry (C=1, V=0).",
    },
    {
      id: "q-ieee-bias",
      topic: "binary",
      question: "No formato IEEE-754 de 32 bits (precisão simples), qual é o expoente armazenado (8 bits) para um número normalizado com expoente real 2³?",
      options: ["3 (00000011₂)", "124 (01111100₂)", "127 (01111111₂)", "130 (10000010₂)"],
      answerIndex: 3,
      explanation:
        "Em IEEE-754 single-precision, o expoente armazenado soma o viés 127: 3 + 127 = 130 = 10000010₂.",
    },
  ],
  en: [
    {
      id: "q-mic1-popi",
      topic: "mic1",
      question: "In microinstruction 56 (POPI: mar := sp; sp := sp + 1; rd;), why is SP placed on Bus B and +1 on Bus A?",
      options: [
        "Because MAR can only latch Bus B, and addition (A + B) is commutative.",
        "Because the shifter only shifts values coming from Bus B.",
        "Because constant +1 cannot be driven onto Bus B.",
        "Because AMUX blocks SP on Bus A.",
      ],
      answerIndex: 0,
      explanation:
        "MAR is hardwired to Latch B. Routing SP on B captures the old SP into MAR while (+1) + SP computes the incremented stack pointer in parallel.",
    },
    {
      id: "q-cache-3cs",
      topic: "cache",
      question: "An access to a previously seen block misses in a 4×1 direct-mapped cache, yet would hit in an equally sized fully associative LRU cache. Which 3Cs miss is this?",
      options: [
        "Compulsory Miss",
        "Capacity Miss",
        "Conflict Miss",
        "Coherence Miss",
      ],
      answerIndex: 2,
      explanation:
        "Because a fully associative cache of the same capacity would still hold the block, the miss is caused purely by set placement restrictions — a Conflict Miss.",
    },
    {
      id: "q-cache-amat",
      topic: "cache",
      question: "What is the AMAT of a cache with hit time = 1 cycle, hit rate = 80%, and miss penalty = 5 cycles?",
      options: ["1.8 cycles", "2.0 cycles", "4.0 cycles", "5.0 cycles"],
      answerIndex: 1,
      explanation:
        "AMAT = hitTime + missRate × missPenalty = 1 + 0.20 × 5 = 1 + 1 = 2.0 cycles.",
    },
    {
      id: "q-bin-overflow",
      topic: "binary",
      question: "In 16-bit two's-complement arithmetic, which addition sets the signed Overflow flag (V = 1)?",
      options: [
        "(-1) + 1",
        "100 + (-50)",
        "32767 + 1",
        "0 + 32767",
      ],
      answerIndex: 2,
      explanation:
        "32767 (0x7FFF) is the largest signed 16-bit integer; adding 1 yields 0x8000 (-32768), wrapping the sign bit (V=1). (-1)+1 sets Carry (C=1) with V=0.",
    },
    {
      id: "q-ieee-bias",
      topic: "binary",
      question: "In IEEE-754 32-bit single precision, what biased 8-bit exponent is stored for a normalized value with true exponent 2³?",
      options: ["3 (00000011₂)", "124 (01111100₂)", "127 (01111111₂)", "130 (10000010₂)"],
      answerIndex: 3,
      explanation:
        "IEEE-754 single precision adds a bias of 127 to the true exponent: 3 + 127 = 130 = 10000010₂.",
    },
  ],
};

/* ==========================================================================
   3. Complete MAC-1 ISA Reference (23 instructions + ORG & EQU = 25 entries)
   ========================================================================== */

const RAW_ISA = [
  {
    mnemonic: "LODD", opcodeHex: "0x0xxx", opcodeBin: "0000 xxxx xxxx xxxx",
    category: "memory", romAddr: "6..8", rtl: "AC := m[x]",
    sampleCode: "LODD V\nHALT\nV: DATA 42",
    pt: { summary: "Carrega no acumulador (AC) a palavra armazenada no endereço absoluto x.", notes: "Operando de 12 bits (0..4095). Utiliza leitura na D-Cache (2 ciclos de RD)." },
    en: { summary: "Loads the 16-bit word at absolute address x into the accumulator (AC).", notes: "12-bit operand (0..4095). Performs a 2-cycle D-Cache read." },
  },
  {
    mnemonic: "STOD", opcodeHex: "0x1xxx", opcodeBin: "0001 xxxx xxxx xxxx",
    category: "memory", romAddr: "9..10", rtl: "m[x] := AC",
    sampleCode: "LOCO 77\nSTOD OUT\nHALT\nOUT: DATA 0",
    pt: { summary: "Armazena o conteúdo atual de AC no endereço de memória x.", notes: "Respeita as políticas Write-Through/Write-Back e invalida I-Cache com flush se necessário." },
    en: { summary: "Stores the current value of AC into memory address x.", notes: "Follows Write-Through/Write-Back rules and flushes before invalidating I-Cache on code writes." },
  },
  {
    mnemonic: "ADDD", opcodeHex: "0x2xxx", opcodeBin: "0010 xxxx xxxx xxxx",
    category: "alu", romAddr: "12..14", rtl: "AC := AC + m[x]",
    sampleCode: "LODD A\nADDD B\nHALT\nA: DATA 10\nB: DATA 32",
    pt: { summary: "Soma o valor em m[x] ao acumulador AC (módulo 2¹⁶).", notes: "Reutiliza o ciclo de leitura RD para colocar o operando em MBR antes de somar." },
    en: { summary: "Adds the word at m[x] to AC (modulo 2¹⁶).", notes: "Uses a 2-cycle RD to load MBR, then computes MBR + AC." },
  },
  {
    mnemonic: "SUBD", opcodeHex: "0x3xxx", opcodeBin: "0011 xxxx xxxx xxxx",
    category: "alu", romAddr: "15..18", rtl: "AC := AC - m[x]",
    sampleCode: "LODD A\nSUBD B\nHALT\nA: DATA 50\nB: DATA 8",
    pt: { summary: "Subtrai m[x] de AC usando complemento de 2.", notes: "Executada em 4 micros: AC := AC + 1; A := NOT MBR; AC := AC + A." },
    en: { summary: "Subtracts m[x] from AC using two's-complement arithmetic.", notes: "Runs in 4 micros: AC := AC + 1; A := NOT MBR; AC := AC + A." },
  },
  {
    mnemonic: "JPOS", opcodeHex: "0x4xxx", opcodeBin: "0100 xxxx xxxx xxxx",
    category: "branch", romAddr: "21..22", rtl: "if AC >= 0 then PC := x",
    sampleCode: "LOCO 0\nJPOS OK\nLOCO 1\nOK: HALT",
    pt: { summary: "Desvia para x se AC for não negativo (flag N = 0).", notes: "Atenção: AC = 0 também tem N = 0, portanto JPOS é tomado quando AC == 0!" },
    en: { summary: "Branches to x if AC is non-negative (flag N = 0).", notes: "Watch out: AC = 0 has N = 0, so JPOS is taken when AC == 0!" },
  },
  {
    mnemonic: "JZER", opcodeHex: "0x5xxx", opcodeBin: "0101 xxxx xxxx xxxx",
    category: "branch", romAddr: "23..24", rtl: "if AC == 0 then PC := x",
    sampleCode: "LOCO 0\nJZER OK\nLOCO 1\nOK: HALT",
    pt: { summary: "Desvia para x se AC for exatamente zero (flag Z = 1).", notes: "Avalia alu := ac na micro 23; se Z=1 reaproveita a micro 22 para atualizar PC." },
    en: { summary: "Branches to x if AC equals zero (flag Z = 1).", notes: "Evaluates alu := ac at micro 23; if Z=1 reuses micro 22 to update PC." },
  },
  {
    mnemonic: "JUMP", opcodeHex: "0x6xxx", opcodeBin: "0110 xxxx xxxx xxxx",
    category: "branch", romAddr: "26", rtl: "PC := x",
    sampleCode: "JUMP FIM\nLOCO 99\nFIM: HALT",
    pt: { summary: "Salto incondicional para o endereço de 12 bits x.", notes: "JUMP para o próprio endereço é codificado pelo montador como a pseudo-instrução HALT." },
    en: { summary: "Unconditional jump to 12-bit address x.", notes: "Jumping to the instruction's own address is used for the HALT pseudo-instruction." },
  },
  {
    mnemonic: "LOCO", opcodeHex: "0x7xxx", opcodeBin: "0111 xxxx xxxx xxxx",
    category: "memory", romAddr: "27", rtl: "AC := x (0..4095)",
    sampleCode: "LOCO 123\nHALT",
    pt: { summary: "Carrega a constante imediata sem sinal de 12 bits (0..4095) em AC.", notes: "Usa IR AND AMASK (0x0FFF) sem acessar a memória de dados." },
    en: { summary: "Loads the unsigned 12-bit immediate constant (0..4095) into AC.", notes: "Computes IR AND AMASK (0x0FFF) with zero D-Cache accesses." },
  },
  {
    mnemonic: "LODL", opcodeHex: "0x8xxx", opcodeBin: "1000 xxxx xxxx xxxx",
    category: "stack", romAddr: "31..32, 7..8", rtl: "AC := m[SP + x]",
    sampleCode: "LOCO 55\nPUSH\nLODL 0\nINSP 1\nHALT",
    pt: { summary: "Lê uma palavra da pilha usando endereçamento relativo a SP.", notes: "Calcula A := IR + SP e reutiliza as micros 7..8 de LODD." },
    en: { summary: "Loads a word from the stack at SP-relative offset x.", notes: "Computes A := IR + SP and shares micros 7..8 with LODD." },
  },
  {
    mnemonic: "STOL", opcodeHex: "0x9xxx", opcodeBin: "1001 xxxx xxxx xxxx",
    category: "stack", romAddr: "33..34, 10", rtl: "m[SP + x] := AC",
    sampleCode: "DESP 1\nLOCO 33\nSTOL 0\nLODL 0\nINSP 1\nHALT",
    pt: { summary: "Grava AC na posição m[SP + x] do frame de pilha atual.", notes: "Calcula A := IR + SP e reutiliza a micro 10 de escrita." },
    en: { summary: "Stores AC into the current stack frame at m[SP + x].", notes: "Computes A := IR + SP and reuses micro 10 to finish the write." },
  },
  {
    mnemonic: "ADDL", opcodeHex: "0xAxxx", opcodeBin: "1010 xxxx xxxx xxxx",
    category: "alu", romAddr: "36..37, 13..14", rtl: "AC := AC + m[SP + x]",
    sampleCode: "LOCO 12\nPUSH\nLOCO 8\nADDL 0\nINSP 1\nHALT",
    pt: { summary: "Soma ao AC a variável local ou parâmetro em m[SP + x].", notes: "Reaproveita micros 13..14 de ADDD após calcular SP + x." },
    en: { summary: "Adds stack word m[SP + x] to AC.", notes: "Shares micros 13..14 with ADDD after computing SP + x." },
  },
  {
    mnemonic: "SUBL", opcodeHex: "0xBxxx", opcodeBin: "1011 xxxx xxxx xxxx",
    category: "alu", romAddr: "38..39, 16..18", rtl: "AC := AC - m[SP + x]",
    sampleCode: "LOCO 5\nPUSH\nLOCO 25\nSUBL 0\nINSP 1\nHALT",
    pt: { summary: "Subtrai m[SP + x] de AC usando complemento de 2.", notes: "Reaproveita micros 16..18 de SUBD após calcular SP + x." },
    en: { summary: "Subtracts stack word m[SP + x] from AC using two's complement.", notes: "Shares micros 16..18 with SUBD after computing SP + x." },
  },
  {
    mnemonic: "JNEG", opcodeHex: "0xCxxx", opcodeBin: "1100 xxxx xxxx xxxx",
    category: "branch", romAddr: "42..43", rtl: "if AC < 0 then PC := x",
    sampleCode: "LODD V\nJNEG OK\nLOCO 1\nOK: HALT\nV: DATA -5",
    pt: { summary: "Desvia para x se AC for estritamente negativo (flag N = 1).", notes: "Complemento exato de JPOS: testa o bit 15 (sinal) de AC." },
    en: { summary: "Branches to x if AC is strictly negative (flag N = 1).", notes: "Exact complement of JPOS; checks bit 15 (sign) of AC." },
  },
  {
    mnemonic: "JNZE", opcodeHex: "0xDxxx", opcodeBin: "1101 xxxx xxxx xxxx",
    category: "branch", romAddr: "44..45", rtl: "if AC != 0 then PC := x",
    sampleCode: "LOCO 3\nJNZE OK\nLOCO 0\nOK: HALT",
    pt: { summary: "Desvia para x se AC for diferente de zero (flag Z = 0).", notes: "Muito útil para loops decrescentes que param quando o contador zera." },
    en: { summary: "Branches to x if AC is non-zero (flag Z = 0).", notes: "Handy for countdown loops that terminate when the counter hits zero." },
  },
  {
    mnemonic: "CALL", opcodeHex: "0xExxx", opcodeBin: "1110 xxxx xxxx xxxx",
    category: "stack", romAddr: "47..49", rtl: "SP := SP - 1; m[SP] := PC; PC := x",
    sampleCode: "CALL FN\nHALT\nFN: LOCO 42\nRETN",
    pt: { summary: "Empilha o endereço de retorno (PC já incrementado) e salta para x.", notes: "A sobreposição de escrita WR e troca de PC economiza um ciclo na micro 49." },
    en: { summary: "Pushes the return PC onto the stack and jumps to subroutine x.", notes: "Overlaps the second WR cycle with updating PC at micro 49." },
  },
  {
    mnemonic: "PSHI", opcodeHex: "0xF000", opcodeBin: "1111 0000 0000 0000",
    category: "stack", romAddr: "53..55, 10", rtl: "SP := SP - 1; m[SP] := m[AC]",
    sampleCode: "LOCO SRC\nPSHI\nPOP\nHALT\nSRC: DATA 99",
    pt: { summary: "Empilha indiretamente o conteúdo da memória apontado por AC.", notes: "Útil para dereferenciar ponteiros e copiar elementos de vetores para a pilha." },
    en: { summary: "Indirectly pushes the word at memory address AC onto the stack.", notes: "Useful for pointer dereferencing and pushing array elements." },
  },
  {
    mnemonic: "POPI", opcodeHex: "0xF200", opcodeBin: "1111 0010 0000 0000",
    category: "stack", romAddr: "56..58, 10", rtl: "m[AC] := m[SP]; SP := SP + 1",
    sampleCode: "LOCO 88\nPUSH\nLOCO DST\nPOPI\nLODD DST\nHALT\nDST: DATA 0",
    pt: { summary: "Desempilha o topo e grava indiretamente em m[AC].", notes: "A micro 56 coloca +1 no Barramento A e SP no Barramento B para que MAR receba o SP antigo." },
    en: { summary: "Pops the top of stack and stores it indirectly at m[AC].", notes: "Micro 56 routes +1 on Bus A and SP on Bus B so MAR latches the old SP." },
  },
  {
    mnemonic: "PUSH", opcodeHex: "0xF400", opcodeBin: "1111 0100 0000 0000",
    category: "stack", romAddr: "60..61, 10", rtl: "SP := SP - 1; m[SP] := AC",
    sampleCode: "LOCO 21\nPUSH\nPOP\nHALT",
    pt: { summary: "Decrementa SP e empilha o valor de AC no topo da pilha.", notes: "Com SP inicial = 4096, o primeiro PUSH grava em m[4095] (0xFFF)." },
    en: { summary: "Decrements SP and pushes AC onto the top of the stack.", notes: "With initial SP = 4096, the first PUSH writes to m[4095] (0xFFF)." },
  },
  {
    mnemonic: "POP", opcodeHex: "0xF600", opcodeBin: "1111 0110 0000 0000",
    category: "stack", romAddr: "62..64", rtl: "AC := m[SP]; SP := SP + 1",
    sampleCode: "LOCO 64\nPUSH\nLOCO 0\nPOP\nHALT",
    pt: { summary: "Lê o topo da pilha para AC e incrementa SP em +1.", notes: "Também usa a=+1, b=SP para ler o topo antigo antes de incrementar." },
    en: { summary: "Pops the top of stack into AC and increments SP by 1.", notes: "Also uses a=+1, b=SP to read the old top while incrementing SP." },
  },
  {
    mnemonic: "RETN", opcodeHex: "0xF800", opcodeBin: "1111 1000 0000 0000",
    category: "stack", romAddr: "67..69", rtl: "PC := m[SP]; SP := SP + 1",
    sampleCode: "CALL F\nHALT\nF: LOCO 7\nRETN",
    pt: { summary: "Desempilha o endereço de retorno para PC, retornando da sub-rotina.", notes: "Exige que SP aponte exatamente para o valor salvo pelo CALL." },
    en: { summary: "Pops the return address into PC to exit a subroutine.", notes: "Requires SP to point back at the exact slot saved by CALL." },
  },
  {
    mnemonic: "SWAP", opcodeHex: "0xFA00", opcodeBin: "1111 1010 0000 0000",
    category: "stack", romAddr: "70..72", rtl: "AC ↔ SP",
    sampleCode: "LOCO 4090\nSWAP\nSWAP\nHALT",
    pt: { summary: "Troca atomicamente os conteúdos de AC e SP usando o registrador auxiliar A.", notes: "Útil para manipular múltiplas pilhas ou inspecionar o valor exato de SP." },
    en: { summary: "Swaps the contents of AC and SP using scratch register A.", notes: "Handy for switching stacks or inspecting the current value of SP." },
  },
  {
    mnemonic: "INSP", opcodeHex: "0xFCyy", opcodeBin: "1111 1100 yyyy yyyy",
    category: "stack", romAddr: "74..75", rtl: "SP := SP + y (0..255)",
    sampleCode: "DESP 4\nINSP 4\nHALT",
    pt: { summary: "Soma a constante de 8 bits y (0..255) ao ponteiro SP, liberando espaço.", notes: "Extrai y com IR AND SMASK (0x00FF) na micro 74." },
    en: { summary: "Adds 8-bit constant y (0..255) to SP, deallocating stack space.", notes: "Extracts y via IR AND SMASK (0x00FF) at micro 74." },
  },
  {
    mnemonic: "DESP", opcodeHex: "0xFEyy", opcodeBin: "1111 1110 yyyy yyyy",
    category: "stack", romAddr: "76..78, 75", rtl: "SP := SP - y (0..255)",
    sampleCode: "DESP 2\nLOCO 9\nSTOL 0\nINSP 2\nHALT",
    pt: { summary: "Subtrai y (0..255) de SP, reservando palavras para variáveis locais.", notes: "Calcula -y em complemento de 2 (NOT y + 1) e reutiliza a micro 75." },
    en: { summary: "Subtracts y (0..255) from SP, reserving local stack words.", notes: "Forms -y via two's complement (NOT y + 1) and jumps to micro 75." },
  },
  {
    mnemonic: "ORG", opcodeHex: "—", opcodeBin: "Diretiva / Directive",
    category: "directive", romAddr: "—", rtl: "PC_asm := addr",
    sampleCode: "ORG 0x010\nLOCO 1\nHALT",
    pt: { summary: "Diretiva do montador que posiciona as próximas instruções/dados no endereço addr (0..4095).", notes: "Atualiza rótulos pendentes na mesma linha ou na linha anterior; não gera opcode próprio." },
    en: { summary: "Assembler directive that moves the location counter to addr (0..4095).", notes: "Updates pending labels on the same or previous line; emits no machine word." },
  },
  {
    mnemonic: "EQU", opcodeHex: "—", opcodeBin: "Diretiva / Directive",
    category: "directive", romAddr: "—", rtl: "CONST := val",
    sampleCode: "K EQU 15\nLOCO K\nHALT",
    pt: { summary: "Define uma constante simbólica em tempo de montagem (NOME EQU valor).", notes: "Proibido sobrescrever mnemônicos ou diretivas reservadas (ex.: LODD, HALT, ORG)." },
    en: { summary: "Defines an assembly-time symbolic constant (NAME EQU value).", notes: "Shadowing reserved mnemonics or directives (e.g., LODD, HALT, ORG) raises an error." },
  },
];

export const MAC1_ISA_REFERENCE = RAW_ISA.map((item) => ({
  ...item,
  sampleHash: makeShareHash({ code: item.sampleCode }),
}));

/* ==========================================================================
   4. Visual Glossary (18 essential terms with clean light-theme inline SVGs)
   ========================================================================== */

function svgWrap(ariaLabel, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 84" role="img" aria-label="${ariaLabel}" style="width:100%;max-width:240px;height:auto;display:block">${body}</svg>`;
}

export const VISUAL_GLOSSARY = [
  {
    id: "mir",
    category: "mic1",
    svgDiagram: svgWrap("MIR 32-bit layout", `<rect x="4" y="20" width="232" height="32" rx="4" fill="#eff6ff" stroke="#1d4ed8"/><line x1="22" y1="20" x2="22" y2="52" stroke="#93c5fd"/><line x1="60" y1="20" x2="60" y2="52" stroke="#93c5fd"/><line x1="122" y1="20" x2="122" y2="52" stroke="#93c5fd"/><line x1="184" y1="20" x2="184" y2="52" stroke="#93c5fd"/><text x="13" y="39" font-size="7" font-family="monospace" text-anchor="middle" fill="#1e40af">AX</text><text x="41" y="39" font-size="7" font-family="monospace" text-anchor="middle" fill="#1e40af">CN/AL</text><text x="91" y="39" font-size="7" font-family="monospace" text-anchor="middle" fill="#1e40af">SH/MEM/ENC</text><text x="153" y="39" font-size="7" font-family="monospace" text-anchor="middle" fill="#1e40af">C / B / A</text><text x="210" y="39" font-size="7" font-family="monospace" text-anchor="middle" fill="#1e40af">ADDR</text><text x="120" y="70" font-size="8" font-family="sans-serif" text-anchor="middle" fill="#475569">32 bits (bit 31 → bit 0)</text>`),
    pt: { term: "MIR (Microinstruction Register)", shortDef: "Registrador de 32 bits que guarda a microinstrução ativa.", detail: "Cada campo de bits comanda diretamente um componente do caminho de dados (AMUX, COND, ALU, SH, MBR, MAR, RD, WR, ENC, C, B, A e ADDR)." },
    en: { term: "MIR (Microinstruction Register)", shortDef: "32-bit register holding the currently executing microinstruction.", detail: "Each bitfield drives hardware control lines directly: AMUX, COND, ALU, SH, MBR, MAR, RD, WR, ENC, C, B, A, and ADDR." },
  },
  {
    id: "mpc",
    category: "mic1",
    svgDiagram: svgWrap("MPC next address", `<rect x="10" y="22" width="58" height="36" rx="5" fill="#dbeafe" stroke="#1d4ed8"/><text x="39" y="44" font-size="10" font-weight="bold" font-family="monospace" text-anchor="middle" fill="#1e40af">MPC</text><rect x="92" y="10" width="56" height="24" rx="4" fill="#f8fafc" stroke="#94a3b8"/><text x="120" y="25" font-size="8" font-family="monospace" text-anchor="middle" fill="#334155">MPC+1</text><rect x="92" y="46" width="56" height="24" rx="4" fill="#fef3c7" stroke="#d97706"/><text x="120" y="61" font-size="8" font-family="monospace" text-anchor="middle" fill="#92400e">ADDR</text><polygon points="172,18 224,28 224,54 172,64" fill="#dcfce7" stroke="#15803d"/><text x="198" y="44" font-size="9" font-family="monospace" text-anchor="middle" fill="#166534">MMUX</text><line x1="68" y1="30" x2="92" y2="22" stroke="#1d4ed8" stroke-width="1.5"/><line x1="148" y1="22" x2="172" y2="32" stroke="#64748b" stroke-width="1.5"/><line x1="148" y1="58" x2="172" y2="50" stroke="#d97706" stroke-width="1.5"/>`),
    pt: { term: "MPC (Microprogram Counter)", shortDef: "Ponteiro de 8 bits da próxima microinstrução na ROM de Controle.", detail: "Ao final do Subciclo 4, o MMUX carrega no MPC ou MPC + 1 ou o campo ADDR, dependendo de COND e das flags N/Z." },
    en: { term: "MPC (Microprogram Counter)", shortDef: "8-bit pointer addressing the next microinstruction in Control Store.", detail: "At the end of Subcycle 4, MMUX loads either MPC + 1 or MIR.ADDR into MPC based on COND and ALU flags N/Z." },
  },
  {
    id: "mar-mbr",
    category: "mic1",
    svgDiagram: svgWrap("MAR and MBR interface", `<rect x="12" y="14" width="76" height="24" rx="4" fill="#eff6ff" stroke="#1d4ed8"/><text x="50" y="29" font-size="9" font-weight="bold" font-family="monospace" text-anchor="middle" fill="#1e40af">MAR (12b)</text><rect x="12" y="48" width="76" height="24" rx="4" fill="#dcfce7" stroke="#15803d"/><text x="50" y="63" font-size="9" font-weight="bold" font-family="monospace" text-anchor="middle" fill="#166534">MBR (16b)</text><rect x="136" y="14" width="90" height="58" rx="6" fill="#f8fafc" stroke="#475569"/><text x="181" y="40" font-size="9" font-weight="bold" font-family="sans-serif" text-anchor="middle" fill="#0f172a">Cache L1 /</text><text x="181" y="54" font-size="9" font-weight="bold" font-family="sans-serif" text-anchor="middle" fill="#0f172a">RAM</text><line x1="88" y1="26" x2="136" y2="26" stroke="#1d4ed8" stroke-width="2"/><line x1="88" y1="60" x2="136" y2="60" stroke="#15803d" stroke-width="2"/>`),
    pt: { term: "MAR / MBR", shortDef: "Interface de endereço (12 bits) e dados (16 bits) com a memória.", detail: "MAR recebe exclusivamente o Latch B; MBR envia dados na escrita e recebe palavras da I-Cache/D-Cache após 2 ciclos de RD." },
    en: { term: "MAR / MBR", shortDef: "12-bit address and 16-bit data buffer registers facing memory.", detail: "MAR latches Bus B only; MBR drives outgoing writes and captures incoming cache/RAM words after 2 RD cycles." },
  },
  {
    id: "bus-abc",
    category: "mic1",
    svgDiagram: svgWrap("MIC-1 Buses A, B, C", `<rect x="10" y="12" width="52" height="60" rx="4" fill="#f8fafc" stroke="#334155"/><text x="36" y="45" font-size="9" font-weight="bold" text-anchor="middle" fill="#0f172a">Regs</text><line x1="62" y1="24" x2="128" y2="24" stroke="#1d4ed8" stroke-width="2.5"/><text x="95" y="19" font-size="8" font-family="monospace" text-anchor="middle" fill="#1d4ed8">Bus A</text><line x1="62" y1="42" x2="128" y2="42" stroke="#0369a1" stroke-width="2.5"/><text x="95" y="38" font-size="8" font-family="monospace" text-anchor="middle" fill="#0369a1">Bus B</text><rect x="128" y="16" width="58" height="36" rx="5" fill="#fef3c7" stroke="#d97706"/><text x="157" y="37" font-size="8" font-weight="bold" font-family="monospace" text-anchor="middle" fill="#92400e">ALU+SH</text><path d="M186 34 L212 34 L212 66 L62 66" fill="none" stroke="#15803d" stroke-width="2.5"/><text x="145" y="79" font-size="8" font-family="monospace" text-anchor="middle" fill="#15803d">Bus C (writeback)</text>`),
    pt: { term: "Barramentos A, B e C", shortDef: "Dois barramentos de leitura (A/B) e um de escrita (C) no datapath.", detail: "Permitem ler dois registradores, operar na ULA/deslocador e gravar o resultado de volta em um único ciclo de relógio." },
    en: { term: "Buses A, B, and C", shortDef: "Two source buses (A/B) and one writeback bus (C) in the datapath.", detail: "They let the CPU read two registers, compute in ALU+shifter, and store the result back in one clock cycle." },
  },
  {
    id: "four-subcycles",
    category: "mic1",
    svgDiagram: svgWrap("Four clock subcycles", `<rect x="8" y="22" width="50" height="34" rx="4" fill="#dbeafe" stroke="#1d4ed8"/><text x="33" y="37" font-size="8" font-weight="bold" text-anchor="middle" fill="#1e40af">S1</text><text x="33" y="49" font-size="6.5" text-anchor="middle" fill="#1e40af">MIR</text><rect x="66" y="22" width="50" height="34" rx="4" fill="#e0f2fe" stroke="#0369a1"/><text x="91" y="37" font-size="8" font-weight="bold" text-anchor="middle" fill="#075985">S2</text><text x="91" y="49" font-size="6.5" text-anchor="middle" fill="#075985">Latch A/B</text><rect x="124" y="22" width="50" height="34" rx="4" fill="#fef3c7" stroke="#d97706"/><text x="149" y="37" font-size="8" font-weight="bold" text-anchor="middle" fill="#92400e">S3</text><text x="149" y="49" font-size="6.5" text-anchor="middle" fill="#92400e">ALU/SH</text><rect x="182" y="22" width="50" height="34" rx="4" fill="#dcfce7" stroke="#15803d"/><text x="207" y="37" font-size="8" font-weight="bold" text-anchor="middle" fill="#166534">S4</text><text x="207" y="49" font-size="6.5" text-anchor="middle" fill="#166534">Bus C/MPC</text><text x="120" y="72" font-size="8" text-anchor="middle" fill="#475569">1 microciclo = S1 → S2 → S3 → S4</text>`),
    pt: { term: "Ciclo de 4 Subciclos", shortDef: "Divisão temporal de cada microinstrução em 4 fases.", detail: "S1 busca MIR na ROM; S2 carrega Latches A/B; S3 executa AMUX→ULA→SH e MAR; S4 grava Bus C/MBR, acessa cache e atualiza MPC." },
    en: { term: "4-Subcycle Clock", shortDef: "Four sequential timing phases that make up one microcycle.", detail: "S1 fetches MIR; S2 loads Latches A/B; S3 runs AMUX→ALU→SH and MAR; S4 writes Bus C/MBR, touches cache, and updates MPC." },
  },
  {
    id: "amat",
    category: "cache",
    svgDiagram: svgWrap("AMAT formula", `<rect x="8" y="18" width="224" height="44" rx="6" fill="#eff6ff" stroke="#1d4ed8"/><text x="120" y="37" font-size="10" font-weight="bold" font-family="monospace" text-anchor="middle" fill="#1e40af">AMAT = t_hit + m_rate × pen</text><text x="120" y="53" font-size="8" text-anchor="middle" fill="#475569">Ex.: 1 + 0,25 × 4 = 2,0 ciclos</text>`),
    pt: { term: "AMAT", shortDef: "Average Memory Access Time — tempo médio de acesso à memória.", detail: "Combina tempo de hit com a penalidade média de misses (incluindo stalls de write-back na evicção de linhas dirty)." },
    en: { term: "AMAT", shortDef: "Average Memory Access Time across hits and misses.", detail: "Combines hit latency with expected miss stalls, including write-back penalties on dirty line evictions." },
  },
  {
    id: "compulsory-miss",
    category: "cache",
    svgDiagram: svgWrap("Compulsory miss", `<rect x="14" y="20" width="76" height="36" rx="5" fill="#f8fafc" stroke="#94a3b8" stroke-dasharray="4 2"/><text x="52" y="42" font-size="8" text-anchor="middle" fill="#64748b">Vazio / Empty</text><text x="116" y="42" font-size="14" text-anchor="middle" fill="#b91c1c">→</text><rect x="142" y="20" width="84" height="36" rx="5" fill="#fee2e2" stroke="#dc2626"/><text x="184" y="36" font-size="8" font-weight="bold" text-anchor="middle" fill="#991b1b">1º acesso</text><text x="184" y="49" font-size="7" text-anchor="middle" fill="#991b1b">Cold Miss</text>`),
    pt: { term: "Compulsory Miss (Cold Miss)", shortDef: "Primeiro acesso absoluto a um bloco de memória.", detail: "Inevitável mesmo em uma cache infinita; só é reduzido aumentando o tamanho do bloco para aproveitar localidade espacial." },
    en: { term: "Compulsory Miss (Cold Miss)", shortDef: "Very first reference to a memory block.", detail: "Unavoidable even in an infinite cache; mitigated mainly by larger blocks that prefetch neighboring words." },
  },
  {
    id: "capacity-miss",
    category: "cache",
    svgDiagram: svgWrap("Capacity miss", `<rect x="14" y="18" width="90" height="46" rx="4" fill="#fef3c7" stroke="#d97706"/><text x="59" y="34" font-size="7.5" font-family="monospace" text-anchor="middle" fill="#92400e">B0 B1 B2 B3</text><text x="59" y="49" font-size="7" text-anchor="middle" fill="#92400e">Cache cheia</text><rect x="140" y="24" width="86" height="34" rx="4" fill="#fee2e2" stroke="#dc2626"/><text x="183" y="44" font-size="8" font-weight="bold" text-anchor="middle" fill="#991b1b">B4 excede cap.</text><line x1="104" y1="41" x2="140" y2="41" stroke="#dc2626" stroke-width="1.5"/>`),
    pt: { term: "Capacity Miss", shortDef: "Ocorre quando o conjunto de trabalho excede o tamanho total da cache.", detail: "Mesmo uma cache totalmente associativa sofreria o miss porque não há linhas suficientes para guardar todos os blocos ativos." },
    en: { term: "Capacity Miss", shortDef: "Occurs when the active working set exceeds total cache capacity.", detail: "Even a fully associative cache of the same size would miss because there are simply not enough lines." },
  },
  {
    id: "conflict-miss",
    category: "cache",
    svgDiagram: svgWrap("Conflict miss", `<rect x="12" y="16" width="54" height="22" rx="3" fill="#fee2e2" stroke="#dc2626"/><text x="39" y="30" font-size="8" font-family="monospace" text-anchor="middle" fill="#991b1b">0x040</text><rect x="12" y="46" width="54" height="22" rx="3" fill="#fee2e2" stroke="#dc2626"/><text x="39" y="60" font-size="8" font-family="monospace" text-anchor="middle" fill="#991b1b">0x050</text><line x1="66" y1="27" x2="112" y2="40" stroke="#dc2626" stroke-width="1.5"/><line x1="66" y1="57" x2="112" y2="44" stroke="#dc2626" stroke-width="1.5"/><rect x="112" y="20" width="114" height="44" rx="4" fill="#f8fafc" stroke="#475569"/><text x="169" y="37" font-size="8" font-weight="bold" text-anchor="middle" fill="#991b1b">Conj. 0 disputa!</text><text x="169" y="52" font-size="7" text-anchor="middle" fill="#64748b">Conj. 1..3 vazios</text>`),
    pt: { term: "Conflict Miss", shortDef: "Colisão de blocos diferentes no mesmo conjunto de cache.", detail: "Eliminado aumentando a associatividade (ex.: de Direto 4×1 para 2-vias ou Totalmente Associativo)." },
    en: { term: "Conflict Miss", shortDef: "Two blocks competing for the exact same cache set.", detail: "Eliminated by increasing set associativity (e.g., direct-mapped 4×1 to 2-way or fully associative)." },
  },
  {
    id: "wb-vs-wt",
    category: "cache",
    svgDiagram: svgWrap("Write-Back vs Write-Through", `<rect x="8" y="12" width="106" height="58" rx="5" fill="#eff6ff" stroke="#1d4ed8"/><text x="61" y="28" font-size="8" font-weight="bold" text-anchor="middle" fill="#1e40af">Write-Through</text><text x="61" y="45" font-size="7" text-anchor="middle" fill="#334155">Escreve sempre</text><text x="61" y="58" font-size="7" text-anchor="middle" fill="#334155">na Cache + RAM</text><rect x="126" y="12" width="106" height="58" rx="5" fill="#fef3c7" stroke="#d97706"/><text x="179" y="28" font-size="8" font-weight="bold" text-anchor="middle" fill="#92400e">Write-Back</text><text x="179" y="45" font-size="7" text-anchor="middle" fill="#334155">Marca Dirty=1;</text><text x="179" y="58" font-size="7" text-anchor="middle" fill="#334155">grava na evicção</text>`),
    pt: { term: "Write-Back vs Write-Through", shortDef: "Estratégias de propagação de escrita da cache para a RAM.", detail: "Write-Through mantém RAM sempre atualizada (mais tráfego). Write-Back usa bit Dirty e reduz tráfego agrupando escritas até a evicção ou flush." },
    en: { term: "Write-Back vs Write-Through", shortDef: "Policies deciding when writes propagate to main memory.", detail: "Write-Through updates RAM immediately (higher traffic). Write-Back sets a Dirty bit and defers RAM writes until eviction or flush." },
  },
  {
    id: "write-allocate",
    category: "cache",
    svgDiagram: svgWrap("Write-Allocate vs No-Write-Allocate", `<rect x="8" y="16" width="106" height="50" rx="5" fill="#dcfce7" stroke="#15803d"/><text x="61" y="34" font-size="8" font-weight="bold" text-anchor="middle" fill="#166534">Write-Allocate</text><text x="61" y="50" font-size="7" text-anchor="middle" fill="#166534">Traz bloco p/ cache</text><rect x="126" y="16" width="106" height="50" rx="5" fill="#f8fafc" stroke="#64748b"/><text x="179" y="34" font-size="8" font-weight="bold" text-anchor="middle" fill="#334155">No-Write-Alloc</text><text x="179" y="50" font-size="7" text-anchor="middle" fill="#475569">Direto na RAM</text>`),
    pt: { term: "Write-Allocate", shortDef: "Define se um write miss carrega o bloco para dentro da cache.", detail: "Costuma ser pareado com Write-Back; já No-Write-Allocate (write-around) evita poluir a cache em escritas sem leitura posterior." },
    en: { term: "Write-Allocate", shortDef: "Controls whether a write miss loads the block into cache.", detail: "Typically paired with Write-Back; No-Write-Allocate (write-around) writes straight to RAM to avoid cache pollution." },
  },
  {
    id: "lru-vs-fifo",
    category: "cache",
    svgDiagram: svgWrap("LRU vs FIFO replacement", `<rect x="10" y="16" width="100" height="50" rx="5" fill="#eff6ff" stroke="#1d4ed8"/><text x="60" y="33" font-size="8" font-weight="bold" text-anchor="middle" fill="#1e40af">LRU</text><text x="60" y="49" font-size="7" text-anchor="middle" fill="#334155">Remove menos usado</text><text x="60" y="59" font-size="7" text-anchor="middle" fill="#334155">recentemente</text><rect x="130" y="16" width="100" height="50" rx="5" fill="#f8fafc" stroke="#64748b"/><text x="180" y="33" font-size="8" font-weight="bold" text-anchor="middle" fill="#334155">FIFO</text><text x="180" y="49" font-size="7" text-anchor="middle" fill="#475569">Remove o mais</text><text x="180" y="59" font-size="7" text-anchor="middle" fill="#475569">antigo na fila</text>`),
    pt: { term: "LRU vs FIFO", shortDef: "Políticas de substituição de vítima em conjuntos cheios.", detail: "LRU preserva blocos quentes re-acessados recentemente; FIFO olha apenas a ordem de entrada e pode descartar blocos ainda usados." },
    en: { term: "LRU vs FIFO", shortDef: "Victim selection policies for full cache sets.", detail: "LRU keeps recently reused hot blocks; FIFO ignores hits and may evict frequently accessed older lines." },
  },
  {
    id: "locality",
    category: "cache",
    svgDiagram: svgWrap("Temporal and spatial locality", `<rect x="10" y="16" width="104" height="50" rx="5" fill="#dcfce7" stroke="#15803d"/><text x="62" y="33" font-size="8" font-weight="bold" text-anchor="middle" fill="#166534">Temporal</text><text x="62" y="49" font-size="7" font-family="monospace" text-anchor="middle" fill="#166534">X, X, X (laço)</text><rect x="126" y="16" width="104" height="50" rx="5" fill="#dbeafe" stroke="#1d4ed8"/><text x="178" y="33" font-size="8" font-weight="bold" text-anchor="middle" fill="#1e40af">Espacial / Spatial</text><text x="178" y="49" font-size="7" font-family="monospace" text-anchor="middle" fill="#1e40af">A[0], A[1], A[2]</text>`),
    pt: { term: "Localidade Temporal e Espacial", shortDef: "Padrões estatísticos que tornam a cache extremamente eficaz.", detail: "Temporal: endereços recém-usados tendem a ser reutilizados logo. Espacial: vizinhos de um endereço acessado tendem a ser usados em seguida." },
    en: { term: "Temporal & Spatial Locality", shortDef: "Access patterns that make small caches remarkably effective.", detail: "Temporal: recently used words are likely reused soon. Spatial: words adjacent to an accessed word are likely needed next." },
  },
  {
    id: "twos-complement",
    category: "binary",
    svgDiagram: svgWrap("Two's complement steps", `<rect x="8" y="16" width="66" height="44" rx="4" fill="#f8fafc" stroke="#64748b"/><text x="41" y="35" font-size="8" font-family="monospace" text-anchor="middle" fill="#0f172a">0000 0101</text><text x="41" y="50" font-size="7" text-anchor="middle" fill="#475569">+5</text><text x="82" y="42" font-size="10" text-anchor="middle" fill="#1d4ed8">~</text><rect x="90" y="16" width="64" height="44" rx="4" fill="#eff6ff" stroke="#1d4ed8"/><text x="122" y="35" font-size="8" font-family="monospace" text-anchor="middle" fill="#1e40af">1111 1010</text><text x="122" y="50" font-size="7" text-anchor="middle" fill="#1e40af">C1</text><text x="162" y="42" font-size="9" text-anchor="middle" fill="#15803d">+1</text><rect x="170" y="16" width="62" height="44" rx="4" fill="#dcfce7" stroke="#15803d"/><text x="201" y="35" font-size="8" font-family="monospace" text-anchor="middle" fill="#166534">1111 1011</text><text x="201" y="50" font-size="7" text-anchor="middle" fill="#166534">-5 (C2)</text>`),
    pt: { term: "Complemento de 2", shortDef: "Representação padrão de inteiros com sinal sem zero negativo.", detail: "Em 16 bits cobre de -32768 (0x8000) a +32767 (0x7FFF) e unifica o circuito de soma e subtração na ULA." },
    en: { term: "Two's Complement", shortDef: "Standard signed integer encoding with a single zero.", detail: "In 16 bits it spans -32768 (0x8000) to +32767 (0x7FFF) and lets one adder circuit handle both addition and subtraction." },
  },
  {
    id: "overflow-v",
    category: "binary",
    svgDiagram: svgWrap("Signed overflow V=1", `<rect x="8" y="18" width="224" height="44" rx="6" fill="#fee2e2" stroke="#dc2626"/><text x="120" y="37" font-size="9" font-weight="bold" font-family="monospace" text-anchor="middle" fill="#991b1b">0x7FFF + 0x0001 = 0x8000</text><text x="120" y="53" font-size="7.5" text-anchor="middle" fill="#991b1b">+32767 + 1 → -32768 (V = 1)</text>`),
    pt: { term: "Overflow (Flag V)", shortDef: "Estouro de faixa em operações aritméticas com sinal.", detail: "Dispara quando dois positivos geram negativo ou dois negativos geram positivo. É independente da flag de Carry (C)." },
    en: { term: "Overflow (V Flag)", shortDef: "Out-of-range wraparound in signed arithmetic.", detail: "Triggered when two positives yield a negative or two negatives yield a positive. Independent from unsigned Carry (C)." },
  },
  {
    id: "ieee754-bias",
    category: "binary",
    svgDiagram: svgWrap("IEEE-754 32-bit fields", `<rect x="8" y="20" width="22" height="32" rx="3" fill="#fee2e2" stroke="#dc2626"/><text x="19" y="39" font-size="8" font-weight="bold" text-anchor="middle" fill="#991b1b">S</text><rect x="34" y="20" width="68" height="32" rx="3" fill="#dbeafe" stroke="#1d4ed8"/><text x="68" y="39" font-size="8" font-weight="bold" text-anchor="middle" fill="#1e40af">Exp (8b)</text><rect x="106" y="20" width="126" height="32" rx="3" fill="#dcfce7" stroke="#15803d"/><text x="169" y="39" font-size="8" font-weight="bold" text-anchor="middle" fill="#166534">Mantissa (23b)</text><text x="120" y="69" font-size="8" font-family="monospace" text-anchor="middle" fill="#475569">E = e + 127 (bias)</text>`),
    pt: { term: "IEEE-754 Viés 127", shortDef: "Deslocamento que armazena expoentes negativos e positivos como unsigned.", detail: "No float de 32 bits, E = 1..254 representa expoentes reais de -126 a +127; E = 0 e E = 255 são reservados para zero, subnormais, ±∞ e NaN." },
    en: { term: "IEEE-754 Bias 127", shortDef: "Offset storing signed exponents as unsigned 8-bit values.", detail: "In 32-bit floats, E = 1..254 encodes true exponents -126..+127; E = 0 and E = 255 are reserved for zero, subnormals, ±∞, and NaN." },
  },
  {
    id: "subnormal",
    category: "binary",
    svgDiagram: svgWrap("Subnormal numbers near zero", `<line x1="16" y1="44" x2="224" y2="44" stroke="#64748b" stroke-width="1.5"/><circle cx="48" cy="44" r="4" fill="#0f172a"/><text x="48" y="60" font-size="7.5" text-anchor="middle" fill="#0f172a">0</text><circle cx="72" cy="44" r="3" fill="#d97706"/><circle cx="92" cy="44" r="3" fill="#d97706"/><circle cx="112" cy="44" r="3" fill="#d97706"/><text x="92" y="29" font-size="7.5" text-anchor="middle" fill="#92400e">Subnormais</text><circle cx="152" cy="44" r="4" fill="#1d4ed8"/><text x="176" y="60" font-size="7.5" text-anchor="middle" fill="#1e40af">Normais (2⁻¹²⁶)</text>`),
    pt: { term: "Número Subnormal", shortDef: "Valores minúsculos com expoente 0 e mantissa ≠ 0.", detail: "Removem o '1' implícito, formando (0 + frac) × 2⁻¹²⁶ para oferecer underflow gradual até zero." },
    en: { term: "Subnormal Number", shortDef: "Tiny values encoded with biased exponent 0 and mantissa ≠ 0.", detail: "They drop the implicit leading 1, forming (0 + frac) × 2⁻¹²⁶ for gradual underflow toward zero." },
  },
  {
    id: "stack-sp",
    category: "mic1",
    svgDiagram: svgWrap("Stack growth in MAC-1", `<rect x="70" y="10" width="100" height="20" rx="2" fill="#f8fafc" stroke="#94a3b8"/><text x="120" y="23" font-size="7.5" font-family="monospace" text-anchor="middle" fill="#334155">4094: local</text><rect x="70" y="30" width="100" height="20" rx="2" fill="#dbeafe" stroke="#1d4ed8"/><text x="120" y="43" font-size="7.5" font-family="monospace" text-anchor="middle" fill="#1e40af">4095: ret PC</text><rect x="70" y="50" width="100" height="20" rx="2" fill="#fef3c7" stroke="#d97706"/><text x="120" y="63" font-size="7.5" font-family="monospace" text-anchor="middle" fill="#92400e">4096: base SP</text><text x="38" y="42" font-size="8" font-family="monospace" text-anchor="middle" fill="#1d4ed8">SP ↓</text><line x1="52" y1="22" x2="52" y2="56" stroke="#1d4ed8" stroke-width="1.5"/>`),
    pt: { term: "Pilha (SP / CALL / RETN)", shortDef: "Região LIFO que cresce do endereço 4096 para baixo.", detail: "PUSH e CALL decrementam SP antes de gravar; POP e RETN leem m[SP] e incrementam SP. Permite recursão e passagem de parâmetros." },
    en: { term: "Stack (SP / CALL / RETN)", shortDef: "LIFO region growing downward from address 4096.", detail: "PUSH and CALL decrement SP before writing; POP and RETN read m[SP] and increment SP, enabling recursion and stack frames." },
  },
];
