/**
 * Editorial content for MIC-1 Web Studio hybrid portal (PT-BR & EN).
 * Exports:
 *   - TRACK_CHAPTERS: 4 interactive Living Book chapters (~700-1000 words/lang each)
 *   - ARTICLES: 4 evergreen deep-dive articles (~850-1200 words/lang each) with FAQPage data
 *   - TOOL_GUIDES: concise single-language tool-specific guides & FAQs
 *
 * All HTML fragments are static author-controlled content (zero user input).
 */

export const TRACK_CHAPTERS = [
  {
    id: "modulo-1-binario",
    order: 1,
    slugPt: "binario-complemento-de-2",
    slugEn: "binary-twos-complement",
    durationMin: 18,
    widgetType: "twos-complement",
    widgetAttrs: { "data-initial": "-42" },
    toolPathPt: "/converter/",
    toolPathEn: "/en/converter/",
    pt: {
      title: "Representação Binária, Complemento de 2 e Overflow em 16 bits",
      subtitle: "Módulo 1 · Da eletrônica de dois estados até a aritmética com sinal usada pela MAC-1",
      description:
        "Entenda como palavras de 16 bits representam inteiros com e sem sinal, domine o passo a passo do complemento de 2 e saiba diferenciar Carry de Overflow com exemplos resolvidos.",
      objectives: [
        "Converter valores entre decimal com sinal (S16), sem sinal (U16), hexadecimal e binário agrupado em nibbles.",
        "Calcular o complemento de 2 de qualquer inteiro de 16 bits sem memorizar fórmulas obscuras.",
        "Explicar por que a ULA usa um único somador para números positivos e negativos.",
        "Identificar overflow aritmético em somas e subtrações e distingui-lo do bit de carry.",
      ],
      widgetIntro:
        "Altere o valor decimal ou clique diretamente nos 16 bits abaixo para observar o sinal (bit 15), o complemento de 1 e o complemento de 2 sendo recalculados em tempo real.",
      sections: [
        {
          heading: "Por que a arquitetura MAC-1 trabalha com palavras de 16 bits",
          html: `<p>Em qualquer computador digital, informações são armazenadas como sequências finitas de bits (<code>0</code> e <code>1</code>). Na máquina acadêmica <strong>MAC-1</strong>, executada sobre a microarquitetura <strong>MIC-1</strong>, cada célula da memória principal e cada registrador (<code>PC</code>, <code>AC</code>, <code>SP</code>, <code>IR</code>) guarda exatamente <strong>16 bits</strong> — dois bytes.</p>
<p>Com 16 bits existem <code>2<sup>16</sup> = 65.536</code> combinações distintas. A forma como o hardware ou o programador interpreta essas combinações define o tipo numérico: se todos os bits tiverem peso positivo (<code>2<sup>15</sup></code> até <code>2<sup>0</sup></code>), obtemos inteiros sem sinal (<code>U16</code>) no intervalo de <code>0</code> a <code>65.535</code>. Quando precisamos representar temperaturas, saldos ou deslocamentos negativos, dividimos esse mesmo espaço ao meio usando <strong>complemento de 2</strong> (<code>S16</code>), indo de <code>-32.768</code> até <code>+32.767</code>.</p>
<table class="data-table">
  <thead>
    <tr><th>Sistema</th><th>Menor valor</th><th>Maior valor</th><th>Representações de zero</th><th>Uso típico na MIC-1</th></tr>
  </thead>
  <tbody>
    <tr><td>Sem sinal (U16)</td><td class="mono">0 (0x0000)</td><td class="mono">65535 (0xFFFF)</td><td>1 (0x0000)</td><td>Endereços, máscaras (AMASK/SMASK)</td></tr>
    <tr><td>Sinal-Magnitude</td><td class="mono">-32767</td><td class="mono">+32767</td><td>2 (+0 e -0)</td><td>Exige circuito extra na ULA (raro)</td></tr>
    <tr><td>Complemento de 1</td><td class="mono">-32767</td><td class="mono">+32767</td><td>2 (0x0000 e 0xFFFF)</td><td>Passo intermediário didático</td></tr>
    <tr><td>Complemento de 2 (S16)</td><td class="mono">-32768 (0x8000)</td><td class="mono">+32767 (0x7FFF)</td><td>1 (0x0000)</td><td>Acumulador AC, dados e desvios</td></tr>
  </tbody>
</table>`,
        },
        {
          heading: "Anatomia do Complemento de 2: passo a passo com -42",
          html: `<p>O complemento de 2 atribui peso negativo (<code>-2<sup>15</sup> = -32.768</code>) ao bit mais significativo (bit 15, chamado <strong>MSB</strong>) e pesos positivos aos demais bits (<code>2<sup>14</sup></code> até <code>2<sup>0</sup></code>). Graças a essa escolha matemática, o número <code>-1</code> vira <code>1111 1111 1111 1111</code> (<code>0xFFFF</code>), que é exatamente a constante de hardware armazenada no registrador somente-leitura <code>-1</code> da MIC-1.</p>
<p>Na prática, há uma receita direta em três etapas para encontrar a codificação de <code>-42</code> em 16 bits:</p>
<ol>
  <li><strong>Escreva o módulo em binário (16 bits):</strong> <code>42 = 32 + 8 + 2 = 0000 0000 0010 1010<sub>2</sub></code> (<code>0x002A</code>).</li>
  <li><strong>Inverta todos os bits (Complemento de 1):</strong> <code>1111 1111 1101 0101<sub>2</sub></code> (<code>0xFFD5</code>).</li>
  <li><strong>Some 1 ao resultado:</strong> <code>1111 1111 1101 0110<sub>2</sub></code> (<code>0xFFD6</code>).</li>
</ol>
<p>Para verificar que não houve erro, basta somar <code>+42</code> e <code>-42</code> em módulo <code>2<sup>16</sup></code>: <code>0x002A + 0xFFD6 = 0x10000</code>. Descartando o 17º bit (o <em>carry out</em>), restam exatamente 16 zeros (<code>0x0000</code>). O grande benefício para a engenharia de processadores é que <strong>não é preciso construir um subtrator separado</strong>: subtrair <code>B</code> de <code>A</code> equivale a somar <code>A + (~B) + 1</code> usando o mesmo somador binário da ULA.</p>
<p>Outro truque mental valioso para provas: para converter rapidamente <code>0xFFD6</code> de volta para decimal, note o peso do MSB (<code>-32768</code>) e some os bits ligados, ou simplesmente aplique o mesmo processo de inversão + 1. Como a operação de complemento de 2 é sua própria inversa, inverter <code>0xFFD6</code> (<code>0x0029</code>) e somar <code>1</code> devolve imediatamente <code>0x002A = 42</code>, revelando o valor original <code>-42</code>.</p>`,
          adAfter: true,
        },
        {
          heading: "Hexadecimal como atalho seguro para leitura humana",
          html: `<p>Ler 16 dígitos binários seguidos induz erros facilmente. Como <code>16 = 2<sup>4</sup></code>, cada dígito hexadecimal representa exatamente um grupo de 4 bits (um <em>nibble</em>). Na MIC-1, todas as instruções MAC-1 seguem essa divisão natural: por exemplo, <code>LODD 0x010</code> vira <code>0x0010</code>, enquanto <code>LOCO 42</code> vira <code>0x702A</code> (o primeiro dígito <code>7</code> identifica o opcode <code>0111<sub>2</sub></code> e os três últimos guardam o operando de 12 bits).</p>
<p>Uma regra prática imediata ao olhar para um valor hexadecimal de 16 bits em complemento de 2: se o primeiro dígito estiver entre <code>0</code> e <code>7</code>, o bit 15 é <code>0</code> (número não negativo). Se estiver entre <code>8</code> e <code>F</code>, o bit 15 é <code>1</code> (número negativo). Isso permite inspecionar o registrador <code>AC</code> e detectar desvios <code>JNEG</code> num piscar de olhos.</p>`,
        },
        {
          heading: "Carry vs. Overflow: a armadilha clássica em 16 bits",
          html: `<p>Um erro recorrente ao estudar aritmética computacional é confundir a flag de <strong>Carry (C)</strong> com a flag de <strong>Overflow (V)</strong>. O Carry sinaliza que uma soma sem sinal ultrapassou <code>65.535</code> (ou que uma subtração precisou de empréstimo). Já o Overflow indica que o resultado matemático correto saiu da faixa representável <strong>com sinal</strong> (<code>-32.768</code> a <code>+32.767</code>).</p>
<table class="data-table">
  <thead>
    <tr><th>Operação (16 bits)</th><th>Hex resultante</th><th>S16 lido</th><th>C (Carry)</th><th>V (Overflow)</th><th>Diagnóstico</th></tr>
  </thead>
  <tbody>
    <tr><td class="mono">(-1) + (+1)</td><td class="mono">0x0000</td><td class="mono">0</td><td class="mono">1</td><td class="mono">0</td><td>Correto em S16 (Z=1)</td></tr>
    <tr><td class="mono">32767 + 1</td><td class="mono">0x8000</td><td class="mono">-32768</td><td class="mono">0</td><td class="mono">1</td><td>Overflow positivo → negativo!</td></tr>
    <tr><td class="mono">-32768 + (-1)</td><td class="mono">0x7FFF</td><td class="mono">+32767</td><td class="mono">1</td><td class="mono">1</td><td>Overflow negativo → positivo!</td></tr>
    <tr><td class="mono">15 + 27</td><td class="mono">0x002A</td><td class="mono">42</td><td class="mono">0</td><td class="mono">0</td><td>Correto em U16 e S16</td></tr>
  </tbody>
</table>
<p>A regra de detecção de overflow na soma em complemento de 2 é elegante: <strong>só ocorre overflow quando dois operandos de mesmo sinal produzem um resultado de sinal oposto</strong>. Em lógica booleana: <code>V = (A<sub>15</sub> = B<sub>15</sub>) ∧ (R<sub>15</sub> ≠ A<sub>15</sub>)</code>. Somar um positivo com um negativo nunca estoura o intervalo de 16 bits. Note ainda o caso extremo da negação de <code>-32.768</code> (<code>0x8000</code>): inverter os bits gera <code>0x7FFF</code> e somar <code>1</code> devolve novamente <code>0x8000</code> — o único número em complemento de 2 sem positivo correspondente em 16 bits.</p>`,
        },
      ],
      keyTakeaways: [
        "16 bits em complemento de 2 vão de -32768 (0x8000) a +32767 (0x7FFF) com apenas um zero (0x0000).",
        "O bit 15 define o sinal: primeiro dígito hex 0–7 é não negativo; 8–F é negativo.",
        "Negar um número equivale a ~x + 1, permitindo reutilizar o somador da ULA para subtrações.",
        "Carry (C) pertence à aritmética sem sinal; Overflow (V) ocorre quando operandos de mesmo sinal geram resultado de sinal oposto.",
      ],
    },
    en: {
      title: "Binary Representation, Two's Complement, and 16-bit Overflow",
      subtitle: "Module 1 · From two-state electronics to signed arithmetic in MAC-1",
      description:
        "Learn how 16-bit words encode signed and unsigned integers, master two's complement step by step, and tell Carry apart from Overflow using worked numerical examples.",
      objectives: [
        "Convert values between signed decimal (S16), unsigned (U16), hexadecimal, and nibble-grouped binary.",
        "Compute the two's complement of any 16-bit integer without memorizing brittle shortcuts.",
        "Explain why an ALU uses a single adder circuit for both positive and negative numbers.",
        "Spot arithmetic overflow in addition/subtraction and distinguish it from the Carry flag.",
      ],
      widgetIntro:
        "Edit the decimal value or click any of the 16 bit buttons below to watch the sign bit (bit 15), one's complement, and two's complement update in real time.",
      sections: [
        {
          heading: "Why the MAC-1 architecture uses 16-bit words",
          html: `<p>Digital computers store information as finite strings of bits (<code>0</code> and <code>1</code>). In the academic <strong>MAC-1</strong> machine running on the <strong>MIC-1</strong> microarchitecture, every main-memory cell and every register (<code>PC</code>, <code>AC</code>, <code>SP</code>, <code>IR</code>) holds exactly <strong>16 bits</strong> — two bytes.</p>
<p>Sixteen bits provide <code>2<sup>16</sup> = 65,536</code> distinct patterns. How hardware or software interprets those patterns determines the numeric type. If every bit carries a positive weight (<code>2<sup>15</sup></code> down to <code>2<sup>0</sup></code>), we obtain unsigned integers (<code>U16</code>) from <code>0</code> to <code>65,535</code>. When we need negative values such as deltas or signed loop counters, we split the range with <strong>two's complement</strong> (<code>S16</code>), covering <code>-32,768</code> through <code>+32,767</code>.</p>
<table class="data-table">
  <thead>
    <tr><th>Encoding</th><th>Minimum</th><th>Maximum</th><th>Zero patterns</th><th>Typical MIC-1 role</th></tr>
  </thead>
  <tbody>
    <tr><td>Unsigned (U16)</td><td class="mono">0 (0x0000)</td><td class="mono">65535 (0xFFFF)</td><td>1 (0x0000)</td><td>Addresses, masks (AMASK/SMASK)</td></tr>
    <tr><td>Sign-Magnitude</td><td class="mono">-32767</td><td class="mono">+32767</td><td>2 (+0 and -0)</td><td>Requires extra ALU logic (rare)</td></tr>
    <tr><td>One's Complement</td><td class="mono">-32767</td><td class="mono">+32767</td><td>2 (0x0000 and 0xFFFF)</td><td>Intermediate teaching step</td></tr>
    <tr><td>Two's Complement (S16)</td><td class="mono">-32768 (0x8000)</td><td class="mono">+32767 (0x7FFF)</td><td>1 (0x0000)</td><td>Accumulator AC, data, branches</td></tr>
  </tbody>
</table>`,
        },
        {
          heading: "Anatomy of Two's Complement: walking through -42",
          html: `<p>Two's complement assigns a negative weight (<code>-2<sup>15</sup> = -32,768</code>) to the most significant bit (bit 15, the <strong>MSB</strong>) and positive weights to bits 14 through 0. Because of that weighting, <code>-1</code> is encoded as <code>1111 1111 1111 1111</code> (<code>0xFFFF</code>), matching the read-only constant register <code>-1</code> inside the MIC-1 register bank.</p>
<p>Follow three reliable steps to encode <code>-42</code> in 16 bits:</p>
<ol>
  <li><strong>Write the magnitude in 16-bit binary:</strong> <code>42 = 32 + 8 + 2 = 0000 0000 0010 1010<sub>2</sub></code> (<code>0x002A</code>).</li>
  <li><strong>Invert every bit (One's Complement):</strong> <code>1111 1111 1101 0101<sub>2</sub></code> (<code>0xFFD5</code>).</li>
  <li><strong>Add 1:</strong> <code>1111 1111 1101 0110<sub>2</sub></code> (<code>0xFFD6</code>).</li>
</ol>
<p>Cross-checking in modulo <code>2<sup>16</sup></code> arithmetic confirms the math: <code>0x002A + 0xFFD6 = 0x10000</code>. Dropping the 17th carry-out bit leaves exactly 16 zeros (<code>0x0000</code>). This is why real CPUs avoid separate subtraction hardware: computing <code>A - B</code> is just <code>A + (~B) + 1</code> inside the same binary adder.</p>
<p>Because negation is its own inverse, decoding <code>0xFFD6</code> works identically: invert all bits to get <code>0x0029</code>, add <code>1</code> to get <code>0x002A</code> (<code>42</code>), and reapply the minus sign to read <code>-42</code>.</p>`,
          adAfter: true,
        },
        {
          heading: "Hexadecimal as a human-friendly shorthand",
          html: `<p>Reading 16 raw binary digits in a row invites transcription mistakes. Because <code>16 = 2<sup>4</sup></code>, every hexadecimal digit maps cleanly to one 4-bit group (a <em>nibble</em>). MAC-1 instruction words take advantage of that alignment: <code>LODD 0x010</code> encodes to <code>0x0010</code>, while <code>LOCO 42</code> encodes to <code>0x702A</code> (top nibble <code>7</code> is opcode <code>0111<sub>2</sub></code>; the remaining 12 bits hold the operand).</p>
<p>A fast visual check for signed 16-bit hex: if the leading digit is <code>0</code>–<code>7</code>, bit 15 is <code>0</code> (non-negative). If it is <code>8</code>–<code>F</code>, bit 15 is <code>1</code> (negative). That lets you predict <code>JNEG</code> and <code>JPOS</code> branches while stepping through <code>AC</code> instantly.</p>`,
        },
        {
          heading: "Carry vs. Overflow: the classic 16-bit pitfall",
          html: `<p>A frequent exam mistake is treating <strong>Carry (C)</strong> and <strong>Overflow (V)</strong> as interchangeable. Carry reports that an <em>unsigned</em> addition exceeded <code>65,535</code> (or that a subtraction borrowed). Overflow reports that a <em>signed</em> result escaped <code>[-32,768, +32,767]</code>.</p>
<table class="data-table">
  <thead>
    <tr><th>16-bit operation</th><th>Result hex</th><th>Signed S16</th><th>C (Carry)</th><th>V (Overflow)</th><th>Interpretation</th></tr>
  </thead>
  <tbody>
    <tr><td class="mono">(-1) + (+1)</td><td class="mono">0x0000</td><td class="mono">0</td><td class="mono">1</td><td class="mono">0</td><td>Valid signed result (Z=1)</td></tr>
    <tr><td class="mono">32767 + 1</td><td class="mono">0x8000</td><td class="mono">-32768</td><td class="mono">0</td><td class="mono">1</td><td>Signed overflow (+ to -)</td></tr>
    <tr><td class="mono">-32768 + (-1)</td><td class="mono">0x7FFF</td><td class="mono">+32767</td><td class="mono">1</td><td class="mono">1</td><td>Signed overflow (- to +)</td></tr>
    <tr><td class="mono">15 + 27</td><td class="mono">0x002A</td><td class="mono">42</td><td class="mono">0</td><td class="mono">0</td><td>Valid in both U16 and S16</td></tr>
  </tbody>
</table>
<p>The signed overflow condition is clean: <strong>addition overflows only when two operands of the same sign produce a result of the opposite sign</strong>, written as <code>V = (A<sub>15</sub> = B<sub>15</sub>) ∧ (R<sub>15</sub> ≠ A<sub>15</sub>)</code>. Adding a positive and a negative number can never overflow 16 bits. Note also the edge case of negating <code>-32,768</code> (<code>0x8000</code>): inverting gives <code>0x7FFF</code> and adding <code>1</code> wraps right back to <code>0x8000</code>.</p>`,
        },
      ],
      keyTakeaways: [
        "16-bit two's complement covers -32,768 (0x8000) to +32,767 (0x7FFF) with a single zero (0x0000).",
        "MSB sign check: leading hex digit 0–7 means non-negative; 8–F means negative.",
        "Negating via ~x + 1 lets the ALU reuse one adder circuit for subtraction.",
        "Carry (C) signals unsigned wrap-around; Overflow (V) signals signed range escape.",
      ],
    },
  },
  {
    id: "modulo-2-ula-ieee754",
    order: 2,
    slugPt: "ula-ieee-754",
    slugEn: "alu-ieee-754",
    durationMin: 20,
    widgetType: "ieee754",
    widgetAttrs: { "data-initial": "-12.75" },
    toolPathPt: "/converter/",
    toolPathEn: "/en/converter/",
    pt: {
      title: "ULA de 16 bits, Flags (N/Z) e Ponto Flutuante IEEE-754",
      subtitle: "Módulo 2 · Como a ULA executa operações lógicas/aritméticas e como números reais cabem em 32 bits",
      description:
        "Descubra o papel das quatro funções da ULA na MIC-1, o deslocador aritmético e lógico, e a anatomia completa de um float IEEE-754 de precisão simples.",
      objectives: [
        "Relacionar os bits de controle ALU e SH do MIR às operações realizadas pela ULA e pelo deslocador.",
        "Interpretar as flags N (negativo) e Z (zero) geradas pela ULA e usadas na lógica de desvio condicional.",
        "Decompor um float IEEE-754 de 32 bits em sinal (1), expoente enviesado (8) e mantissa (23).",
        "Explicar o motivo técnico pelo qual 0.1 + 0.2 não é exatamente 0.3 em binário.",
      ],
      widgetIntro:
        "Digite valores como -12.75, 0.1, Infinity ou NaN para inspecionar instantaneamente os 32 bits coloridos por campo (sinal, expoente e mantissa) e a fórmula decodificada.",
      sections: [
        {
          heading: "As operações da ULA da MIC-1 e o deslocador de 2 bits",
          html: `<p>Enquanto processadores completos trazem dezenas de instruções aritméticas, a <strong>ULA da MIC-1</strong> prova que quatro funções primitivas controladas por apenas <strong>2 bits</strong> (<code>ALU</code>) bastam para executar todo o repertório MAC-1:</p>
<table class="data-table">
  <thead>
    <tr><th>Campo ALU</th><th>Operação</th><th>Uso típico no microprograma</th></tr>
  </thead>
  <tbody>
    <tr><td class="mono">00 (0)</td><td class="mono">A + B</td><td>Incrementar <code>PC</code>, somar operandos (<code>ADDD</code>), ajustar <code>SP</code></td></tr>
    <tr><td class="mono">01 (1)</td><td class="mono">A AND B</td><td>Aplicar máscaras <code>AMASK</code> (0x0FFF) e <code>SMASK</code> (0x00FF)</td></tr>
    <tr><td class="mono">10 (2)</td><td class="mono">A</td><td>Transferir registrador ou <code>MBR</code> sem alterar o valor</td></tr>
    <tr><td class="mono">11 (3)</td><td class="mono">NOT A (~A)</td><td>Base do complemento de 2 para subtrações (<code>SUBD</code>, <code>SUBL</code>)</td></tr>
  </tbody>
</table>
<p>Logo após a ULA há o <strong>deslocador (Shifter)</strong>, controlado pelo campo <code>SH</code> de 2 bits: <code>00</code> mantém o valor intacto; <code>01</code> realiza deslocamento à esquerda (<code>lshift</code>, multiplicando por 2 e útil para examinar o próximo bit do opcode em <code>TIR</code>); e <code>10</code> realiza deslocamento aritmético à direita (<code>rshift</code>, dividindo por 2 enquanto preserva o bit de sinal).</p>
<p>Simultaneamente, a ULA produz apenas duas flags usadas pela unidade de controle da MIC-1: <strong>N = 1</strong> quando o bit 15 da saída é <code>1</code> (resultado negativo) e <strong>Z = 1</strong> quando todos os 16 bits resultam em <code>0</code>. Instruções como <code>JPOS</code>, <code>JNEG</code>, <code>JZER</code> e <code>JNZE</code> dependem exclusivamente dessas duas linhas ligadas à lógica de sequenciamento.</p>`,
        },
        {
          heading: "Anatomia do padrão IEEE-754 de 32 bits (precisão simples)",
          html: `<p>Inteiros de 16 bits não representam números muito grandes (como a distância entre planetas) nem frações contínuas (como <code>3.14159</code>). Para cobrir uma faixa astronômica com tamanho fixo, o padrão <strong>IEEE-754 (float32)</strong> adota notação científica binária dividida em três campos:</p>
<ul>
  <li><strong>Sinal (1 bit, bit 31):</strong> <code>0</code> indica positivo; <code>1</code> indica negativo.</li>
  <li><strong>Expoente enviesado (8 bits, bits 30–23):</strong> armazena <code>E + 127</code> (bias 127), permitindo expoentes reais entre <code>-126</code> e <code>+127</code> sem usar um segundo bit de sinal.</li>
  <li><strong>Mantissa ou fração (23 bits, bits 22–0):</strong> guarda apenas os dígitos <em>depois</em> da vírgula binária, porque todo número normalizado começa com um bit implícito <code>1.</code> — ganhando 24 bits efetivos de precisão pagando apenas 23 bits de espaço.</li>
</ul>
<p>A fórmula para valores normalizados (<code>1 ≤ exp ≤ 254</code>) é: <code>(-1)<sup>S</sup> × (1 + F) × 2<sup>(exp - 127)</sup></code>.</p>`,
          adAfter: true,
        },
        {
          heading: "Exemplo resolvido: codificando -12.75 em 0xC14C0000",
          html: `<p>Vamos converter <code>-12.75</code> para IEEE-754 de precisão simples passo a passo:</p>
<ol>
  <li><strong>Sinal:</strong> negativo → <code>S = 1</code>.</li>
  <li><strong>Parte inteira e fracionária em binário:</strong> <code>12 = 1100<sub>2</sub></code> e <code>0.75 = 0.5 + 0.25 = .11<sub>2</sub></code>. Juntando: <code>1100.11<sub>2</sub></code>.</li>
  <li><strong>Normalização:</strong> movemos o ponto 3 casas à esquerda: <code>1.10011<sub>2</sub> × 2<sup>3</sup></code>. Portanto <code>E = 3</code>.</li>
  <li><strong>Expoente enviesado:</strong> <code>exp = 3 + 127 = 130 = 10000010<sub>2</sub></code>.</li>
  <li><strong>Mantissa (23 bits):</strong> descartando o <code>1</code> implícito à esquerda do ponto, sobram <code>10011</code> preenchidos com zeros à direita: <code>10011000000000000000000</code>.</li>
  <li><strong>Palavra final:</strong> <code>1 10000010 10011000000000000000000</code> = <code>0xC14C0000</code>.</li>
</ol>
<p>Por que <code>0.1</code> falha em exatidão? Em base 2, <code>1/10</code> gera a dízima periódica infinita <code>0.0001100110011…<sub>2</sub></code>. Normalizando (<code>1.100110011… × 2<sup>-4</sup></code>), a mantissa é arredondada para 23 bits como <code>0x3DCCCCCD</code>, cujo valor real é aproximadamente <code>0.10000000149011612</code>. Esse minúsculo erro de arredondamento é o motivo pelo qual código financeiro usa inteiros (centavos) ou tipos decimais exatos.</p>`,
        },
        {
          heading: "Valores especiais: zero, subnormais, infinito e NaN",
          html: `<table class="data-table">
  <thead>
    <tr><th>Expoente (exp)</th><th>Mantissa (F)</th><th>Classificação</th><th>Significado prático</th></tr>
  </thead>
  <tbody>
    <tr><td class="mono">0 (0x00)</td><td class="mono">0</td><td>±0</td><td>Zero com sinal (útil em limites numéricos)</td></tr>
    <tr><td class="mono">0 (0x00)</td><td class="mono">≠ 0</td><td>Subnormal</td><td>Gradual underflow: <code>(-1)^S × 0.F × 2^-126</code></td></tr>
    <tr><td class="mono">1..254</td><td>qualquer</td><td>Normal</td><td><code>(-1)^S × 1.F × 2^(exp-127)</code></td></tr>
    <tr><td class="mono">255 (0xFF)</td><td class="mono">0</td><td>±Infinity</td><td>Overflow (ex.: <code>1.0 / 0.0</code>)</td></tr>
    <tr><td class="mono">255 (0xFF)</td><td class="mono">≠ 0</td><td>NaN</td><td>Indeterminações como <code>0.0 / 0.0</code> ou <code>√-1</code></td></tr>
  </tbody>
</table>`,
        },
      ],
      keyTakeaways: [
        "A ULA da MIC-1 precisa de apenas 4 operações (A+B, A AND B, A, NOT A) mais o deslocador (0=NO, 1=LSH, 2=RSH).",
        "As flags N (negativo) e Z (zero) alimentam diretamente os desvios condicionais da unidade de controle.",
        "IEEE-754 float32 reserva 1 bit de sinal, 8 de expoente (bias 127) e 23 de fração com bit 1 implícito.",
        "Frações simples em base 10 como 0.1 são dízimas infinitas em base 2 e sofrem arredondamento em 23 bits.",
      ],
    },
    en: {
      title: "16-bit ALU, N/Z Flags, and IEEE-754 Floating Point",
      subtitle: "Module 2 · How the ALU executes logic/arithmetic and how real numbers fit in 32 bits",
      description:
        "Explore the four primitive operations of the MIC-1 ALU, arithmetic vs. logical shifting, and the complete anatomy of a single-precision IEEE-754 float.",
      objectives: [
        "Map the MIR ALU and SH control fields to concrete hardware operations.",
        "Interpret the N (negative) and Z (zero) flags driving conditional microbranches.",
        "Break down a 32-bit IEEE-754 float into sign (1), biased exponent (8), and mantissa (23).",
        "Explain why 0.1 + 0.2 does not equal exactly 0.3 in binary floating point.",
      ],
      widgetIntro:
        "Enter values such as -12.75, 0.1, Infinity, or NaN to inspect the color-coded 32-bit layout (sign, exponent, mantissa) and decoded scientific formula live.",
      sections: [
        {
          heading: "The MIC-1 ALU operations and 2-bit shifter",
          html: `<p>While full commercial CPUs expose dozens of arithmetic instructions, the <strong>MIC-1 ALU</strong> shows that just four primitive operations selected by a <strong>2-bit</strong> field (<code>ALU</code>) suffice to implement the entire MAC-1 instruction set:</p>
<table class="data-table">
  <thead>
    <tr><th>ALU field</th><th>Operation</th><th>Typical microprogram use</th></tr>
  </thead>
  <tbody>
    <tr><td class="mono">00 (0)</td><td class="mono">A + B</td><td>Increment <code>PC</code>, add operands (<code>ADDD</code>), adjust <code>SP</code></td></tr>
    <tr><td class="mono">01 (1)</td><td class="mono">A AND B</td><td>Apply address/stack masks <code>AMASK</code> (0x0FFF) and <code>SMASK</code> (0x00FF)</td></tr>
    <tr><td class="mono">10 (2)</td><td class="mono">A</td><td>Pass a register or <code>MBR</code> straight through to the shifter</td></tr>
    <tr><td class="mono">11 (3)</td><td class="mono">NOT A (~A)</td><td>One's complement building block for subtraction (<code>SUBD</code>, <code>SUBL</code>)</td></tr>
  </tbody>
</table>
<p>Immediately below the ALU sits the <strong>Shifter</strong>, driven by the 2-bit <code>SH</code> field: <code>00</code> passes the value unchanged; <code>01</code> shifts left (<code>lshift</code>, multiplying by 2 and exposing opcode bits inside <code>TIR</code>); and <code>10</code> performs an arithmetic shift right (<code>rshift</code>, dividing by 2 while preserving the sign bit).</p>
<p>At the same time, the ALU outputs two status flags consumed by the control unit: <strong>N = 1</strong> when output bit 15 is <code>1</code> (negative) and <strong>Z = 1</strong> when all 16 bits are <code>0</code>. Macro branches such as <code>JPOS</code>, <code>JNEG</code>, <code>JZER</code>, and <code>JNZE</code> rely directly on those two signals.</p>`,
        },
        {
          heading: "Anatomy of IEEE-754 single precision (32-bit float)",
          html: `<p>Sixteen-bit integers cannot represent astronomical magnitudes or continuous fractions like <code>3.14159</code>. To span huge dynamic ranges inside a fixed word size, <strong>IEEE-754 (float32)</strong> uses binary scientific notation packed into three fields:</p>
<ul>
  <li><strong>Sign (1 bit, bit 31):</strong> <code>0</code> means positive; <code>1</code> means negative.</li>
  <li><strong>Biased exponent (8 bits, bits 30–23):</strong> stores <code>E + 127</code>, enabling unbiased exponents from <code>-126</code> to <code>+127</code> without needing a separate sign bit for the exponent.</li>
  <li><strong>Mantissa / fraction (23 bits, bits 22–0):</strong> stores only digits <em>after</em> the binary point, because normalized numbers always start with an implicit leading <code>1.</code> — yielding 24 effective bits of precision for the cost of 23 stored bits.</li>
</ul>
<p>For normalized numbers (<code>1 ≤ exp ≤ 254</code>), the value equals <code>(-1)<sup>S</sup> × (1 + F) × 2<sup>(exp - 127)</sup></code>.</p>`,
          adAfter: true,
        },
        {
          heading: "Worked example: encoding -12.75 as 0xC14C0000",
          html: `<p>Let us encode <code>-12.75</code> in IEEE-754 single precision step by step:</p>
<ol>
  <li><strong>Sign:</strong> negative → <code>S = 1</code>.</li>
  <li><strong>Integer and fractional parts in binary:</strong> <code>12 = 1100<sub>2</sub></code> and <code>0.75 = 0.5 + 0.25 = .11<sub>2</sub></code>, giving <code>1100.11<sub>2</sub></code>.</li>
  <li><strong>Normalize:</strong> shift the binary point 3 places left: <code>1.10011<sub>2</sub> × 2<sup>3</sup></code>, so <code>E = 3</code>.</li>
  <li><strong>Biased exponent:</strong> <code>exp = 3 + 127 = 130 = 10000010<sub>2</sub></code>.</li>
  <li><strong>Mantissa (23 bits):</strong> drop the implicit leading <code>1</code> and right-pad with zeros: <code>10011000000000000000000</code>.</li>
  <li><strong>Final 32-bit word:</strong> <code>1 10000010 10011000000000000000000</code> = <code>0xC14C0000</code>.</li>
</ol>
<p>Why is <code>0.1</code> slightly inaccurate? In base 2, <code>1/10</code> becomes the repeating binary fraction <code>0.0001100110011…<sub>2</sub></code>. Rounded to 23 fraction bits, it is stored as <code>0x3DCCCCCD</code> (roughly <code>0.10000000149011612</code>). That rounding gap is why financial software relies on scaled integers (cents) or decimal types rather than binary floats.</p>`,
        },
        {
          heading: "Special encodings: zero, subnormals, infinity, and NaN",
          html: `<table class="data-table">
  <thead>
    <tr><th>Exponent (exp)</th><th>Mantissa (F)</th><th>Class</th><th>Practical meaning</th></tr>
  </thead>
  <tbody>
    <tr><td class="mono">0 (0x00)</td><td class="mono">0</td><td>±0</td><td>Signed zero (helpful in numerical limits)</td></tr>
    <tr><td class="mono">0 (0x00)</td><td class="mono">≠ 0</td><td>Subnormal</td><td>Gradual underflow: <code>(-1)^S × 0.F × 2^-126</code></td></tr>
    <tr><td class="mono">1..254</td><td>any</td><td>Normal</td><td><code>(-1)^S × 1.F × 2^(exp-127)</code></td></tr>
    <tr><td class="mono">255 (0xFF)</td><td class="mono">0</td><td>±Infinity</td><td>Overflow (e.g., <code>1.0 / 0.0</code>)</td></tr>
    <tr><td class="mono">255 (0xFF)</td><td class="mono">≠ 0</td><td>NaN</td><td>Indeterminate forms like <code>0.0 / 0.0</code> or <code>√-1</code></td></tr>
  </tbody>
</table>`,
        },
      ],
      keyTakeaways: [
        "The MIC-1 ALU needs only 4 operations (A+B, A AND B, A, NOT A) plus a 2-bit shifter (0=NO, 1=LSH, 2=RSH).",
        "Flags N (negative) and Z (zero) drive all conditional control-unit microbranches.",
        "IEEE-754 float32 stores 1 sign bit, 8 exponent bits (bias 127), and 23 fraction bits with an implicit leading 1.",
        "Simple base-10 fractions like 0.1 repeat endlessly in base 2 and suffer rounding error in 23 bits.",
      ],
    },
  },
  {
    id: "modulo-3-mic1",
    order: 3,
    slugPt: "microarquitetura-mic1",
    slugEn: "mic1-microarchitecture",
    durationMin: 22,
    widgetType: "mic1-stepper",
    widgetAttrs: { "data-program": "01_soma_simples" },
    toolPathPt: "/mic1/",
    toolPathEn: "/en/mic1/",
    pt: {
      title: "Microarquitetura MIC-1, Caminho de Dados e os 4 Subciclos",
      subtitle: "Módulo 3 · Como uma microinstrução de 32 bits governa registradores, barramentos e memória",
      description:
        "Acompanhe o ciclo de busca-decodificação-execução na MIC-1 de Tanenbaum, entenda os 13 campos do registrador MIR e veja o programa 15 + 27 = 42 passo a passo.",
      objectives: [
        "Identificar os barramentos A, B e C, os latches temporários e os registradores de memória MAR/MBR.",
        "Explicar cada um dos 4 subciclos de clock de uma microinstrução MIC-1.",
        "Decodificar uma palavra MIR de 32 bits nos seus 13 campos de controle.",
        "Traçar o fluxo completo da busca inicial (MPC 0 → 1 → 2) até o resultado final em AC.",
      ],
      widgetIntro:
        "Use os botões abaixo para avançar o programa de soma simples (15 + 27 = 42) microinstrução por microinstrução e observe PC, AC, MAR, MBR e MPC mudando em tempo real.",
      sections: [
        {
          heading: "Dois níveis de abstração: MAC-1 acima da MIC-1",
          html: `<p>Ao escrever <code>ADDD VAL_B</code> em Assembly MAC-1, você opera no nível da <strong>arquitetura do conjunto de instruções (ISA)</strong>. O computador real, porém, é um circuito síncrono que não entende mnemônicos diretamente: ele executa um <em>microprograma</em> gravado numa ROM de controle (<code>256 × 32 bits</code>). Cada macroinstrução MAC-1 é traduzida pelo hardware em uma pequena sequência de microinstruções da <strong>MIC-1</strong>.</p>
<p>O banco de registradores contém 16 entradas de 16 bits. As cinco primeiras são visíveis ou auxiliares diretas (<code>PC</code>, <code>AC</code>, <code>SP</code>, <code>IR</code>, <code>TIR</code>); as cinco seguintes são constantes fixas somente-leitura (<code>0</code>, <code>+1</code>, <code>-1</code>, <code>AMASK=0x0FFF</code>, <code>SMASK=0x00FF</code>); e as seis últimas (<code>A</code> a <code>F</code>) servem como rascunho interno para rotinas mais longas, como <code>SWAP</code> e <code>CALL</code>.</p>`,
        },
        {
          heading: "Os 4 subciclos de clock dentro de cada microinstrução",
          html: `<p>Para impedir corridas elétricas (ler e escrever no mesmo registrador simultaneamente), cada ciclo de clock da MIC-1 é dividido em quatro fases distintas — exatamente as mesmas animadas no simulador completo:</p>
<ol>
  <li><strong>Subciclo 1 (Carga da MIR):</strong> o endereço contido em <code>MPC</code> lê a palavra de 32 bits da ROM de Controle e carrega no registrador <code>MIR</code>, estabilizando todos os sinais de controle.</li>
  <li><strong>Subciclo 2 (Leitura A/B → Latches):</strong> os registradores escolhidos pelos campos <code>A</code> e <code>B</code> são colocados nos barramentos A e B e capturados em <code>Latch A</code> e <code>Latch B</code>.</li>
  <li><strong>Subciclo 3 (ULA / Shifter / MAR):</strong> o <code>AMUX</code> escolhe entre <code>Latch A</code> e <code>MBR</code>; a <code>ULA</code> calcula o resultado e as flags <code>N/Z</code>; o deslocador aplica shift e, se <code>MAR=1</code>, os 12 bits baixos de <code>Latch B</code> entram em <code>MAR</code>.</li>
  <li><strong>Subciclo 4 (Bus C, Memória e próximo MPC):</strong> se <code>ENC=1</code>, o resultado volta pelo <code>BUS C</code> ao registrador de destino; se <code>MBR=1</code>, vai para <code>MBR</code>. Sinais <code>RD</code>/<code>WR</code> acessam as caches L1 (2 ciclos de barramento cada). Por fim, o <code>MMUX</code> decide se o próximo <code>MPC</code> recebe <code>MPC + 1</code> ou o endereço de desvio <code>ADDR</code>.</li>
</ol>`,
          adAfter: true,
        },
        {
          heading: "A palavra MIR de 32 bits e o ciclo de busca (MPC 0 → 2)",
          html: `<p>Cada microinstrução codifica seus 13 sinais de controle em exatamente 32 bits:</p>
<table class="data-table">
  <thead>
    <tr><th>Bits</th><th>Campo</th><th>Largura</th><th>Função</th></tr>
  </thead>
  <tbody>
    <tr><td class="mono">31</td><td class="mono">AMUX</td><td>1 bit</td><td>0 = Latch A · 1 = MBR</td></tr>
    <tr><td class="mono">30–29</td><td class="mono">COND</td><td>2 bits</td><td>0 = sem desvio · 1 = se N=1 · 2 = se Z=1 · 3 = sempre</td></tr>
    <tr><td class="mono">28–27</td><td class="mono">ALU</td><td>2 bits</td><td>0 = A+B · 1 = A AND B · 2 = A · 3 = NOT A</td></tr>
    <tr><td class="mono">26–25</td><td class="mono">SH</td><td>2 bits</td><td>0 = nenhum · 1 = lshift · 2 = rshift (aritm.)</td></tr>
    <tr><td class="mono">24–20</td><td class="mono">MBR MAR RD WR ENC</td><td>5 bits</td><td>Escrita em MBR/MAR, leitura/escrita memória, habilita Bus C</td></tr>
    <tr><td class="mono">19–8</td><td class="mono">C · B · A</td><td>3 × 4 bits</td><td>Índices dos registradores de destino (C) e origem (B, A)</td></tr>
    <tr><td class="mono">7–0</td><td class="mono">ADDR</td><td>8 bits</td><td>Endereço de destino na ROM quando o desvio é tomado</td></tr>
  </tbody>
</table>
<p>As três primeiras linhas da ROM formam o laço principal de busca de qualquer programa MAC-1:</p>
<ul>
  <li><code>MPC = 0:</code> <code>mar := pc; rd;</code> — inicia a leitura da próxima instrução na memória via I-Cache.</li>
  <li><code>MPC = 1:</code> <code>pc := pc + 1; rd;</code> — enquanto a leitura termina (2º ciclo), já avança o <code>PC</code> para economizar tempo.</li>
  <li><code>MPC = 2:</code> <code>ir := mbr; if n then goto 28;</code> — copia a instrução para <code>IR</code> e inicia a árvore de decodificação binária testando o bit mais significativo (opcode).</li>
</ul>`,
        },
        {
          heading: "Por que MAR/MBR tornam o desacoplamento possível",
          html: `<p>Note que durante <code>MPC = 1</code>, o registrador <code>PC</code> é incrementado em paralelo ao término do <code>rd</code> iniciado em <code>MPC = 0</code>. Isso funciona apenas porque o endereço enviado à memória foi copiado para o <strong>MAR</strong> (<em>Memory Address Register</em>) e o dado que retorna da memória entra primeiro no <strong>MBR</strong> (<em>Memory Buffer Register</em>). Separar o núcleo de execução da interface de memória é o mesmo princípio presente em barramentos e pipelines modernos.</p>`,
        },
      ],
      keyTakeaways: [
        "Cada macroinstrução MAC-1 é executada por uma sequência de microinstruções de 32 bits na ROM (256 × 32).",
        "Os 4 subciclos evitam conflitos de leitura/escrita simultânea nos mesmos registradores.",
        "O ciclo de busca (MPC 0 → 1 → 2) já incrementa PC em paralelo ao segundo ciclo de leitura da I-Cache.",
        "A decodificação de opcodes usa testes sucessivos dos bits de IR/TIR combinados com deslocamentos à esquerda.",
      ],
    },
    en: {
      title: "MIC-1 Microarchitecture, Datapath, and the 4 Subcycles",
      subtitle: "Module 3 · How a 32-bit microinstruction orchestrates registers, buses, and memory",
      description:
        "Follow the fetch-decode-execute loop inside Tanenbaum's MIC-1, unpack all 13 fields of the MIR register, and step through 15 + 27 = 42 live.",
      objectives: [
        "Identify buses A, B, and C, the temporary latches, and the MAR/MBR memory interface registers.",
        "Explain each of the 4 clock subcycles executed by a MIC-1 microinstruction.",
        "Decode a 32-bit MIR word into all 13 control signals.",
        "Trace the initial fetch cycle (MPC 0 → 1 → 2) through to the final result in AC.",
      ],
      widgetIntro:
        "Use the stepper below to advance the simple addition program (15 + 27 = 42) one microinstruction at a time and watch PC, AC, MAR, MBR, and MPC change live.",
      sections: [
        {
          heading: "Two abstraction layers: MAC-1 above MIC-1",
          html: `<p>When you write <code>ADDD VAL_B</code> in MAC-1 assembly, you work at the <strong>Instruction Set Architecture (ISA)</strong> layer. The physical circuit underneath knows nothing about mnemonics: it executes a <em>microprogram</em> stored inside a control ROM (<code>256 × 32 bits</code>). Each MAC-1 macroinstruction expands into a short sequence of <strong>MIC-1</strong> microinstructions.</p>
<p>The register bank holds 16 sixteen-bit entries: the first five are programmer-facing or decoding registers (<code>PC</code>, <code>AC</code>, <code>SP</code>, <code>IR</code>, <code>TIR</code>); the next five are hardwired read-only constants (<code>0</code>, <code>+1</code>, <code>-1</code>, <code>AMASK=0x0FFF</code>, <code>SMASK=0x00FF</code>); and the last six (<code>A</code> through <code>F</code>) are internal scratch registers for longer routines like <code>SWAP</code> and <code>CALL</code>.</p>`,
        },
        {
          heading: "The 4 clock subcycles inside every microinstruction",
          html: `<p>To prevent race conditions (reading and overwriting the same register at the exact same instant), every MIC-1 clock cycle is split into four phases matching the full simulator animation:</p>
<ol>
  <li><strong>Subcycle 1 (Load MIR):</strong> the address in <code>MPC</code> reads the 32-bit word from Control ROM into <code>MIR</code>, stabilizing every control signal.</li>
  <li><strong>Subcycle 2 (Read A/B → Latches):</strong> registers selected by fields <code>A</code> and <code>B</code> are driven onto buses A and B and captured into <code>Latch A</code> and <code>Latch B</code>.</li>
  <li><strong>Subcycle 3 (ALU / Shifter / MAR):</strong> <code>AMUX</code> selects <code>Latch A</code> or <code>MBR</code>; the <code>ALU</code> computes the output and <code>N/Z</code> flags; the shifter runs; and if <code>MAR=1</code>, the low 12 bits of <code>Latch B</code> load into <code>MAR</code>.</li>
  <li><strong>Subcycle 4 (Bus C, Memory, and Next MPC):</strong> if <code>ENC=1</code>, Bus C writes the shifter output into register <code>C</code>; if <code>MBR=1</code>, it writes <code>MBR</code>. Signals <code>RD</code>/<code>WR</code> access the L1 caches (2 bus cycles each). Finally, <code>MMUX</code> chooses between <code>MPC + 1</code> and branch target <code>ADDR</code>.</li>
</ol>`,
          adAfter: true,
        },
        {
          heading: "The 32-bit MIR word and the fetch cycle (MPC 0 → 2)",
          html: `<p>Each microinstruction packs 13 control signals into exactly 32 bits:</p>
<table class="data-table">
  <thead>
    <tr><th>Bits</th><th>Field</th><th>Width</th><th>Function</th></tr>
  </thead>
  <tbody>
    <tr><td class="mono">31</td><td class="mono">AMUX</td><td>1 bit</td><td>0 = Latch A · 1 = MBR</td></tr>
    <tr><td class="mono">30–29</td><td class="mono">COND</td><td>2 bits</td><td>0 = none · 1 = if N=1 · 2 = if Z=1 · 3 = always</td></tr>
    <tr><td class="mono">28–27</td><td class="mono">ALU</td><td>2 bits</td><td>0 = A+B · 1 = A AND B · 2 = A · 3 = NOT A</td></tr>
    <tr><td class="mono">26–25</td><td class="mono">SH</td><td>2 bits</td><td>0 = none · 1 = lshift · 2 = rshift (arith.)</td></tr>
    <tr><td class="mono">24–20</td><td class="mono">MBR MAR RD WR ENC</td><td>5 bits</td><td>Write MBR/MAR, memory read/write, enable Bus C</td></tr>
    <tr><td class="mono">19–8</td><td class="mono">C · B · A</td><td>3 × 4 bits</td><td>Destination (C) and source (B, A) register indices</td></tr>
    <tr><td class="mono">7–0</td><td class="mono">ADDR</td><td>8 bits</td><td>ROM branch target when COND triggers</td></tr>
  </tbody>
</table>
<p>The first three ROM words form the main fetch loop shared by every MAC-1 program:</p>
<ul>
  <li><code>MPC = 0:</code> <code>mar := pc; rd;</code> — begins fetching the next instruction through I-Cache.</li>
  <li><code>MPC = 1:</code> <code>pc := pc + 1; rd;</code> — overlaps incrementing <code>PC</code> with the second cycle of the read.</li>
  <li><code>MPC = 2:</code> <code>ir := mbr; if n then goto 28;</code> — loads <code>IR</code> and starts the binary opcode decode tree on bit 15.</li>
</ul>`,
        },
        {
          heading: "Why MAR and MBR decouple execution from memory",
          html: `<p>Notice that during <code>MPC = 1</code>, <code>PC</code> advances while the read initiated at <code>MPC = 0</code> is still completing. That overlap works only because the address was latched into <strong>MAR</strong> (<em>Memory Address Register</em>) and incoming data lands in <strong>MBR</strong> (<em>Memory Buffer Register</em>). Decoupling the execution core from memory timing mirrors the architecture of modern buses and pipelines.</p>`,
        },
      ],
      keyTakeaways: [
        "Every MAC-1 macroinstruction expands into a sequence of 32-bit microinstructions inside a 256 × 32 Control ROM.",
        "The 4 subcycles eliminate simultaneous read/write hazards on shared registers.",
        "Fetch overlap (MPC 0 → 1 → 2) increments PC during the second cycle of the I-Cache read.",
        "Opcode decoding inspects IR/TIR sign bits iteratively using left shifts and conditional branches.",
      ],
    },
  },
  {
    id: "modulo-4-cache-3cs",
    order: 4,
    slugPt: "memoria-cache-3cs",
    slugEn: "cache-memory-3cs",
    durationMin: 22,
    widgetType: "cache-mini",
    widgetAttrs: { "data-preset": "thrashing_direct" },
    toolPathPt: "/cache-lab/",
    toolPathEn: "/en/cache-lab/",
    pt: {
      title: "Hierarquia de Memória, Cache L1, AMAT e Modelo dos 3Cs",
      subtitle: "Módulo 4 · Como Tag, Índice e Offset aceleram laços e por que ocorrem misses de conflito",
      description:
        "Entenda localidade temporal e espacial, aprenda a dividir endereços de 12 bits em Tag/Índice/Offset, calcule o AMAT e elimine thrashing comparando mapeamento direto vs. 2-way.",
      objectives: [
        "Explicar localidade temporal e espacial usando exemplos práticos de programas MAC-1.",
        "Decompor um endereço de 12 bits em Tag, Índice e Offset para qualquer geometria de cache.",
        "Calcular o AMAT a partir de Hit Time, Miss Rate e Miss Penalty.",
        "Classificar misses em Compulsório, Capacidade e Conflito (modelo dos 3Cs).",
      ],
      widgetIntro:
        "Alterne entre mapeamento Direto (4×1) e 2-Way (2×2) no trace de conflito abaixo e veja como dobrar a associatividade mantendo a mesma capacidade total derruba drasticamente os misses.",
      sections: [
        {
          heading: "Por que existe uma cache L1 entre a CPU e a RAM",
          html: `<p>Processadores evoluíram muito mais rápido do que memórias DRAM. Buscar cada instrução e cada variável diretamente na RAM impõe ciclos de espera (<em>stalls</em>) que desperdiçam capacidade de cálculo. A solução universal é organizar a memória em pirâmide: uma <strong>cache L1</strong> pequena e muito rápida (1 ciclo de acesso) próxima da CPU guarda cópias dos trechos mais usados da RAM.</p>
<p>Essa estratégia funciona graças a dois princípios observados em quase todos os programas reais:</p>
<ul>
  <li><strong>Localidade temporal:</strong> se o programa acessou o endereço <code>CONT</code> agora dentro de um laço, provavelmente o acessará novamente nos próximos ciclos.</li>
  <li><strong>Localidade espacial:</strong> se a CPU leu a instrução no endereço <code>0x000</code>, é altamente provável que leia <code>0x001</code>, <code>0x002</code> e <code>0x003</code> em seguida — por isso a cache traz <em>blocos inteiros</em> de várias palavras por vez.</li>
</ul>`,
        },
        {
          heading: "Dividindo um endereço de 12 bits em Tag, Índice e Offset",
          html: `<p>Na MIC-1, a memória possui <code>4096 = 2<sup>12</sup></code> palavras, portanto cada endereço tem <strong>12 bits</strong> (<code>0x000</code> a <code>0xFFF</code>). A cache divide esses bits em três fatias:</p>
<ul>
  <li><code>bitsOffset = log<sub>2</sub>(palavras por bloco)</code> — escolhe qual palavra dentro do bloco trazido.</li>
  <li><code>bitsIndex = log<sub>2</sub>(número de conjuntos)</code> — escolhe em qual conjunto (linha) procurar.</li>
  <li><code>bitsTag = 12 - bitsIndex - bitsOffset</code> — identifica qual bloco da RAM está morando ali.</li>
</ul>
<table class="data-table">
  <thead>
    <tr><th>Geometria (capacidade = 16 pal.)</th><th>Conjuntos × Vias</th><th>Bloco</th><th>Tag / Índice / Offset</th></tr>
  </thead>
  <tbody>
    <tr><td>Mapeamento Direto</td><td class="mono">4 × 1</td><td class="mono">4 pal.</td><td class="mono">8 / 2 / 2 bits</td></tr>
    <tr><td>Associativa 2-way</td><td class="mono">2 × 2</td><td class="mono">4 pal.</td><td class="mono">9 / 1 / 2 bits</td></tr>
    <tr><td>Totalmente Associativa</td><td class="mono">1 × 4</td><td class="mono">4 pal.</td><td class="mono">10 / 0 / 2 bits</td></tr>
  </tbody>
</table>
<p>Observe a regra fundamental: quanto maior a associatividade para a mesma capacidade total, menos bits de índice existem e mais bits de tag precisam ser comparados em paralelo.</p>`,
          adAfter: true,
        },
        {
          heading: "Calculando o AMAT e o impacto real dos stalls",
          html: `<p>A métrica clássica de desempenho de cache é o <strong>AMAT</strong> (<em>Average Memory Access Time</em>):</p>
<p><code>AMAT = Hit Time + Miss Rate × Miss Penalty</code></p>
<p>Suponha <code>Hit Time = 1 ciclo</code> e <code>Miss Penalty = 10 ciclos</code>. Uma cache com <strong>90% de hits</strong> (<code>Miss Rate = 0.10</code>) entrega <code>AMAT = 1 + 0.10 × 10 = 2.00 ciclos</code>. Melhorar a taxa de acerto para <strong>95%</strong> reduz o tempo médio para <code>1.50 ciclos</code> (ganho de 25% em cada acesso à memória!). Em compensação, se ocorrer <em>thrashing</em> com 30% de misses, o AMAT dispara para <code>4.00 ciclos</code>. Quando há Write-Back e a linha substituída está suja (<code>dirty=1</code>), o stall soma ainda a gravação do bloco na RAM.</p>`,
        },
        {
          heading: "O modelo dos 3Cs: diagnosticando cada miss",
          html: `<p>Para saber se vale aumentar o bloco, crescer a cache ou subir a associatividade, classificamos todo miss em uma de três causas:</p>
<ol>
  <li><strong>Compulsório (Cold):</strong> primeiro acesso ao bloco na execução. Não é evitado aumentando vias; reduz-se trazendo blocos maiores (explorando localidade espacial).</li>
  <li><strong>Capacidade:</strong> o conjunto de trabalho ativo não cabe nem em uma cache totalmente associativa LRU de mesmo tamanho total. Só cai aumentando a capacidade da cache ou reestruturando o algoritmo.</li>
  <li><strong>Conflito (Colisão):</strong> o bloco caberia se pudesse ocupar outro conjunto, mas disputou o mesmo índice com um rival (como <code>0x000</code> e <code>0x010</code> em cache 4×1 com bloco de 4 palavras). Cai drasticamente subindo para 2-way ou totalmente associativa.</li>
</ol>`,
        },
      ],
      keyTakeaways: [
        "Caches L1 exploram localidade temporal (reúso) e espacial (blocos de múltiplas palavras).",
        "Em 12 bits: bitsTag = 12 - log2(conjuntos) - log2(palavras/bloco).",
        "AMAT = Hit Time + Miss Rate × Miss Penalty mede o custo médio real por acesso.",
        "Misses de conflito desaparecem aumentando a associatividade; misses de capacidade exigem mais linhas totais.",
      ],
    },
    en: {
      title: "Memory Hierarchy, L1 Cache, AMAT, and the 3Cs Model",
      subtitle: "Module 4 · How Tag, Index, and Offset accelerate loops and why conflict misses happen",
      description:
        "Learn temporal and spatial locality, slice 12-bit addresses into Tag/Index/Offset, compute AMAT, and eliminate thrashing by comparing direct-mapped vs. 2-way caches.",
      objectives: [
        "Explain temporal and spatial locality with concrete MAC-1 program patterns.",
        "Split a 12-bit address into Tag, Index, and Offset for any cache geometry.",
        "Calculate AMAT from Hit Time, Miss Rate, and Miss Penalty.",
        "Classify misses into Compulsory, Capacity, and Conflict using the 3Cs model.",
      ],
      widgetIntro:
        "Switch between Direct-Mapped (4×1) and 2-Way (2×2) on the conflict trace below to see how increasing associativity at the exact same capacity wipes out thrashing.",
      sections: [
        {
          heading: "Why an L1 cache sits between CPU and RAM",
          html: `<p>Processor logic scaled far faster than DRAM latency. Fetching every instruction and variable straight from main RAM stalls execution constantly. Real systems solve that gap with a pyramid: a small, fast <strong>L1 cache</strong> (1-cycle hit time) near the CPU keeps copies of the hottest regions of RAM.</p>
<p>Caching works because real programs obey two forms of locality:</p>
<ul>
  <li><strong>Temporal locality:</strong> if a loop reads variable <code>CONT</code> now, it will likely read it again a few cycles later.</li>
  <li><strong>Spatial locality:</strong> if the CPU fetches instruction <code>0x000</code>, it will almost certainly fetch <code>0x001</code>, <code>0x002</code>, and <code>0x003</code> next — so caches transfer multi-word <em>blocks</em>.</li>
</ul>`,
        },
        {
          heading: "Splitting a 12-bit address into Tag, Index, and Offset",
          html: `<p>The MIC-1 memory contains <code>4096 = 2<sup>12</sup></code> words, giving <strong>12-bit</strong> addresses (<code>0x000</code> to <code>0xFFF</code>). Cache hardware slices each address into three fields:</p>
<ul>
  <li><code>bitsOffset = log<sub>2</sub>(words per block)</code> — picks a word inside the cached block.</li>
  <li><code>bitsIndex = log<sub>2</sub>(number of sets)</code> — picks which set to inspect.</li>
  <li><code>bitsTag = 12 - bitsIndex - bitsOffset</code> — uniquely identifies which RAM block lives there.</li>
</ul>
<table class="data-table">
  <thead>
    <tr><th>Geometry (capacity = 16 words)</th><th>Sets × Ways</th><th>Block</th><th>Tag / Index / Offset</th></tr>
  </thead>
  <tbody>
    <tr><td>Direct-Mapped</td><td class="mono">4 × 1</td><td class="mono">4 words</td><td class="mono">8 / 2 / 2 bits</td></tr>
    <tr><td>2-Way Set-Associative</td><td class="mono">2 × 2</td><td class="mono">4 words</td><td class="mono">9 / 1 / 2 bits</td></tr>
    <tr><td>Fully Associative</td><td class="mono">1 × 4</td><td class="mono">4 words</td><td class="mono">10 / 0 / 2 bits</td></tr>
  </tbody>
</table>
<p>At fixed capacity, higher associativity trades index bits for extra tag bits compared in parallel.</p>`,
          adAfter: true,
        },
        {
          heading: "Calculating AMAT and the real cost of stalls",
          html: `<p>The standard cache metric is <strong>AMAT</strong> (<em>Average Memory Access Time</em>):</p>
<p><code>AMAT = Hit Time + Miss Rate × Miss Penalty</code></p>
<p>Assume <code>Hit Time = 1 cycle</code> and <code>Miss Penalty = 10 cycles</code>. A <strong>90% hit rate</strong> (<code>Miss Rate = 0.10</code>) yields <code>AMAT = 1 + 0.10 × 10 = 2.00 cycles</code>. Pushing hit rate to <strong>95%</strong> drops AMAT to <code>1.50 cycles</code> (25% faster memory accesses!). Conversely, thrashing at 30% misses pushes AMAT to <code>4.00 cycles</code>. Under Write-Back, evicting a dirty line adds an extra write-back penalty too.</p>`,
        },
        {
          heading: "The 3Cs model: diagnosing every cache miss",
          html: `<p>To pick the right hardware fix, classify each miss into one of three buckets:</p>
<ol>
  <li><strong>Compulsory (Cold):</strong> first access to a block. Adding ways does not prevent it; larger blocks can reduce it via spatial locality.</li>
  <li><strong>Capacity:</strong> the active working set does not fit even in a fully associative LRU cache of the same total size. Only a larger cache (or smaller working set) helps.</li>
  <li><strong>Conflict:</strong> the block would fit elsewhere, but collided on the same set index (e.g., <code>0x000</code> and <code>0x010</code> on a 4×1 cache with 4-word blocks). Higher associativity eliminates conflict misses sharply.</li>
</ol>
<p>When a multi-way set is completely full and a new block arrives, the <strong>replacement policy</strong> selects the victim line: <strong>LRU</strong> (Least Recently Used) evicts the block untouched for the longest time and excels on loops like <code>02_laco_cache</code>; <strong>FIFO</strong> (First-In, First-Out) evicts the oldest loaded block regardless of recent reuse; and <strong>Random</strong> chooses a line uniformly with minimal hardware overhead. Comparing LRU vs. FIFO in the Cache Lab reveals immediately why keeping frequently reused loop variables resident matters so much.</p>`,
        },
      ],
      keyTakeaways: [
        "L1 caches exploit temporal locality (reuse) and spatial locality (multi-word blocks).",
        "In 12-bit addresses: bitsTag = 12 - log2(sets) - log2(words/block).",
        "AMAT = Hit Time + Miss Rate × Miss Penalty captures the real average memory access cost.",
        "Conflict misses fall with associativity; capacity misses require larger total cache storage.",
      ],
    },
  },
];

export const ARTICLES = [
  {
    slugPt: "como-funciona-mic1-tanenbaum",
    slugEn: "how-mic1-tanenbaum-works",
    category: "mic1",
    readTimeMin: 9,
    updatedAt: "2026-12-27",
    toolPathPt: "/mic1/",
    toolPathEn: "/en/mic1/",
    pt: {
      title: "Como funciona a arquitetura MIC-1 / MAC-1 de Tanenbaum (passo a passo)",
      description:
        "Guia definitivo da microarquitetura MIC-1: banco de registradores, barramentos A/B/C, ciclo de 4 subciclos, decodificação de opcodes na ROM e execução completa de uma soma em MAC-1.",
      badge: "Microarquitetura",
      intro:
        "Criada por Andrew S. Tanenbaum no clássico Organização Estruturada de Computadores, a dupla MIC-1 (nível de microarquitetura) e MAC-1 (nível de linguagem de máquina) continua sendo a ponte mais clara para compreender o que acontece dentro de uma CPU entre buscar um opcode e atualizar um registrador.",
      sections: [
        {
          heading: "Separação entre máquina visível (MAC-1) e motor interno (MIC-1)",
          html: `<p>Quando um aluno lê um programa Assembly simples como <code>LODD VAL_A; ADDD VAL_B; STOD RES; HALT</code>, parece que cada instrução acontece de forma mágica em um único passo. Na realidade, a <strong>MAC-1</strong> é apenas uma interface abstrata — o conjunto de 23 instruções que o programador enxerga, com um acumulador (<code>AC</code>), um contador de programa (<code>PC</code>), um ponteiro de pilha (<code>SP</code>) e 4.096 palavras de 16 bits.</p>
<p>Abaixo dessa camada vive a <strong>MIC-1</strong>, um caminho de dados (<em>datapath</em>) síncrono muito enxuto: 16 registradores de 16 bits, dois barramentos de leitura (<code>A</code> e <code>B</code>), dois registradores temporários (<code>Latch A</code> e <code>Latch B</code>), um multiplexador <code>AMUX</code>, uma ULA de 4 operações, um deslocador de 2 bits, o barramento de escrita <code>C</code> e os registradores de fronteira com a memória (<code>MAR</code> e <code>MBR</code>). Tudo é coordenado por uma ROM de controle com 256 palavras de 32 bits.</p>
<h3>Os 16 registradores da MIC-1</h3>
<table class="data-table">
  <thead>
    <tr><th>Índice</th><th>Nome</th><th>Acesso</th><th>Papel na microarquitetura</th></tr>
  </thead>
  <tbody>
    <tr><td class="mono">0–4</td><td class="mono">PC, AC, SP, IR, TIR</td><td>Leitura/Escrita</td><td>Estado MAC-1 e registradores de decodificação de opcode</td></tr>
    <tr><td class="mono">5–9</td><td class="mono">0, +1, -1, AMASK, SMASK</td><td>Somente leitura</td><td>Constantes fixas em hardware (0x0000, 0x0001, 0xFFFF, 0x0FFF, 0x00FF)</td></tr>
    <tr><td class="mono">10–15</td><td class="mono">A, B, C, D, E, F</td><td>Leitura/Escrita</td><td>Rascunho interno para instruções compostas (ex.: SWAP e CALL)</td></tr>
  </tbody>
</table>`,
        },
        {
          heading: "Por que a MIC-1 divide cada ciclo de clock em 4 subciclos",
          html: `<p>Um erro comum ao imaginar circuitos digitais é supor que podemos ler <code>PC</code>, somar <code>+1</code> e gravar o resultado de volta em <code>PC</code> no mesmo instante sem isolar o sinal. Se o registrador mudasse enquanto a ULA ainda lê sua saída, ocorreria realimentação caótica. A MIC-1 resolve isso com <strong>quatro subciclos</strong> rigorosamente ordenados:</p>
<ol>
  <li><strong>Subciclo 1 — Busca da microinstrução:</strong> o endereço guardado em <code>MPC</code> lê uma palavra de 32 bits da ROM de controle e a deposita no registrador <code>MIR</code>.</li>
  <li><strong>Subciclo 2 — Leitura dos operandos:</strong> os campos <code>A</code> e <code>B</code> do MIR habilitam dois registradores nos barramentos A e B, carregando <code>Latch A</code> e <code>Latch B</code>.</li>
  <li><strong>Subciclo 3 — Processamento e endereço:</strong> <code>AMUX</code> seleciona entre <code>Latch A</code> (0) e <code>MBR</code> (1). A ULA executa <code>A+B</code>, <code>A AND B</code>, <code>A</code> ou <code>NOT A</code> e gera as flags <code>N</code> e <code>Z</code>. O deslocador aplica nenhum, esquerda ou aritmético à direita. Em paralelo, se <code>MAR=1</code>, os 12 bits baixos de <code>Latch B</code> vão para <code>MAR</code>.</li>
  <li><strong>Subciclo 4 — Escrita, memória e sequenciamento:</strong> se <code>ENC=1</code>, o resultado volta pelo barramento C ao registrador indicado pelo campo <code>C</code>; se <code>MBR=1</code>, grava também <code>MBR</code>. Sinais <code>RD</code>/<code>WR</code> acionam as caches L1 (2 ciclos por operação completa). Ao final, <code>MMUX</code> escolhe entre <code>MPC + 1</code> e o campo <code>ADDR</code> caso a condição <code>COND</code> (<code>N</code>, <code>Z</code> ou incondicional) seja satisfeita.</li>
</ol>`,
          adAfter: true,
        },
        {
          heading: "Rastreamento completo: como LODD VAL_A é buscada e executada",
          html: `<p>Suponha o programa <code>01_soma_simples</code> com <code>VAL_A = 15</code> no endereço <code>0x004</code> e a instrução <code>LODD 0x004</code> (<code>0x0004</code>) no endereço <code>0x000</code>:</p>
<ul>
  <li><strong>MPC 0 (<code>mar := pc; rd;</code>):</strong> copia <code>PC=0x000</code> para <code>MAR</code> e inicia o 1º ciclo de leitura na I-Cache.</li>
  <li><strong>MPC 1 (<code>pc := pc + 1; rd;</code>):</strong> enquanto o 2º ciclo de leitura conclui e entrega <code>0x0004</code> em <code>MBR</code>, a ULA já avança <code>PC</code> para <code>0x001</code>.</li>
  <li><strong>MPC 2 (<code>ir := mbr; if n then goto 28;</code>):</strong> carrega <code>IR = 0x0004</code>. Como o bit 15 é <code>0</code> (<code>N=0</code>), o desvio não é tomado.</li>
  <li><strong>Decodificação por deslocamento:</strong> o microprograma desloca <code>IR</code> para <code>TIR</code> à esquerda testando os bits de opcode <code>0000</code> (LODD). Identificado <code>LODD</code>, o endereço é mascarado com <code>AMASK</code> (<code>0x0FFF</code>) e carregado em <code>MAR</code>.</li>
  <li><strong>Leitura do dado:</strong> dois ciclos de <code>rd</code> buscam <code>m[0x004] = 15</code> pela D-Cache até <code>MBR</code>, e a microinstrução final executa <code>ac := mbr; goto 0;</code>, deixando <code>AC = 15</code> e retornando ao início da busca!</li>
</ul>
<h3>Por que o microprograma usa 2 ciclos para RD e WR?</h3>
<p>Na MIC-1 clássica, a memória principal responde mais devagar do que os registradores internos. Exigir dois <code>rd</code> ou dois <code>wr</code> consecutivos permite que o projetista sobreponha trabalho útil (como incrementar <code>PC</code> em <code>MPC = 1</code>) ao tempo morto do barramento — um ancestral direto do <em>pipelining</em> e do escalonamento de instruções em CPUs contemporâneas.</p>`,
        },
        {
          heading: "Comparando MIC-1 didática com CPUs reais",
          html: `<p>Embora um processador x86 ou ARM moderno possua bilhões de transistores, execução fora de ordem e múltiplos núcleos, os conceitos aprendidos na MIC-1 continuam idênticos na prática: todo processador ainda separa busca de instruções de acesso a dados (arquitetura Harvard nas caches L1 I/D), isola sinais de leitura/escrita com registradores intermediários, decodifica opcodes em sinais de controle e mede seu custo real através de <strong>CPI efetivo</strong> (ciclos base mais stalls de memória).</p>`,
        },
      ],
      faqs: [
        {
          q: "Qual é a diferença entre MIC-1 e MAC-1?",
          a: "MAC-1 é a arquitetura de conjunto de instruções (ISA) visível ao programador (23 instruções de 16 bits como LODD, ADDD e CALL). MIC-1 é a microarquitetura interna que interpreta e executa essas instruções usando um microprograma de 32 bits na ROM.",
        },
        {
          q: "Por que os registradores 0, +1, -1, AMASK e SMASK existem no banco?",
          a: "Ter constantes fixas em hardware economiza campos imediatos dentro da microinstrução de 32 bits e permite incrementar PC, decrementar SP e mascarar endereços (12 bits) ou offsets de pilha (8 bits) em um único ciclo de ULA.",
        },
        {
          q: "Como a instrução HALT para o simulador se não existe opcode HALT na MAC-1 original?",
          a: "O montador implementa HALT como uma pseudo-instrução (JUMP para o próprio endereço, ou sentinela 0xFFFF reconhecida didaticamente), interrompendo o clock com segurança e preservando todas as métricas de ciclos e cache.",
        },
      ],
    },
    en: {
      title: "How Tanenbaum's MIC-1 / MAC-1 Architecture Works (Step by Step)",
      description:
        "Complete guide to the MIC-1 microarchitecture: register bank, buses A/B/C, the 4-subcycle clock, opcode decoding in Control ROM, and a full trace of a MAC-1 addition.",
      badge: "Microarchitecture",
      intro:
        "Introduced by Andrew S. Tanenbaum in Structured Computer Organization, the pair MIC-1 (microarchitecture level) and MAC-1 (machine instruction level) remains the clearest bridge for seeing what actually happens inside a CPU between fetching an opcode and updating a register.",
      sections: [
        {
          heading: "Separating the visible ISA (MAC-1) from the internal engine (MIC-1)",
          html: `<p>When reading a short assembly program like <code>LODD VAL_A; ADDD VAL_B; STOD RES; HALT</code>, each command looks like an atomic step. Under the hood, <strong>MAC-1</strong> is purely an abstraction — 23 programmer-visible instructions operating on an accumulator (<code>AC</code>), program counter (<code>PC</code>), stack pointer (<code>SP</code>), and 4,096 sixteen-bit memory words.</p>
<p>Beneath it lives <strong>MIC-1</strong>, a remarkably clean synchronous datapath: 16 sixteen-bit registers, two read buses (<code>A</code> and <code>B</code>), two holding latches (<code>Latch A</code>, <code>Latch B</code>), an <code>AMUX</code> multiplexer, a 4-function ALU, a 2-bit shifter, write bus <code>C</code>, and memory boundary registers (<code>MAR</code>, <code>MBR</code>). Everything runs under a 256 × 32-bit Control ROM.</p>
<h3>The 16 MIC-1 registers</h3>
<table class="data-table">
  <thead>
    <tr><th>Index</th><th>Name</th><th>Access</th><th>Microarchitectural role</th></tr>
  </thead>
  <tbody>
    <tr><td class="mono">0–4</td><td class="mono">PC, AC, SP, IR, TIR</td><td>Read/Write</td><td>MAC-1 state and opcode decoding registers</td></tr>
    <tr><td class="mono">5–9</td><td class="mono">0, +1, -1, AMASK, SMASK</td><td>Read-only</td><td>Hardwired constants (0x0000, 0x0001, 0xFFFF, 0x0FFF, 0x00FF)</td></tr>
    <tr><td class="mono">10–15</td><td class="mono">A, B, C, D, E, F</td><td>Read/Write</td><td>Internal scratch registers for multi-step ops (SWAP, CALL)</td></tr>
  </tbody>
</table>`,
        },
        {
          heading: "Why MIC-1 splits every clock cycle into 4 subcycles",
          html: `<p>A common beginner mistake is imagining you can read <code>PC</code>, add <code>+1</code>, and overwrite <code>PC</code> instantaneously with no latch boundary. If a register changed while the ALU was still reading it, signals would race uncontrollably. MIC-1 prevents that with <strong>four ordered subcycles</strong>:</p>
<ol>
  <li><strong>Subcycle 1 — Fetch microinstruction:</strong> <code>MPC</code> addresses the Control ROM and loads the 32-bit word into <code>MIR</code>.</li>
  <li><strong>Subcycle 2 — Read operands:</strong> MIR fields <code>A</code> and <code>B</code> drive two registers onto buses A and B and capture them in <code>Latch A</code> and <code>Latch B</code>.</li>
  <li><strong>Subcycle 3 — Compute and latch address:</strong> <code>AMUX</code> selects <code>Latch A</code> (0) or <code>MBR</code> (1). The ALU runs <code>A+B</code>, <code>A AND B</code>, <code>A</code>, or <code>NOT A</code> and updates <code>N</code>/<code>Z</code> flags. The shifter executes none, left, or arithmetic right. Meanwhile, if <code>MAR=1</code>, the low 12 bits of <code>Latch B</code> load into <code>MAR</code>.</li>
  <li><strong>Subcycle 4 — Write-back, memory, and sequencing:</strong> if <code>ENC=1</code>, Bus C writes the shifter output to register <code>C</code>; if <code>MBR=1</code>, it updates <code>MBR</code>. Signals <code>RD</code>/<code>WR</code> trigger L1 caches (2 bus cycles each). Finally, <code>MMUX</code> picks <code>MPC + 1</code> or branch address <code>ADDR</code> based on <code>COND</code> (<code>N</code>, <code>Z</code>, or unconditional).</li>
</ol>`,
          adAfter: true,
        },
        {
          heading: "Complete trace: fetching and executing LODD VAL_A",
          html: `<p>Consider <code>01_soma_simples</code> with <code>VAL_A = 15</code> at address <code>0x004</code> and instruction <code>LODD 0x004</code> (<code>0x0004</code>) at <code>0x000</code>:</p>
<ul>
  <li><strong>MPC 0 (<code>mar := pc; rd;</code>):</strong> copies <code>PC=0x000</code> into <code>MAR</code> and starts cycle 1 of the I-Cache read.</li>
  <li><strong>MPC 1 (<code>pc := pc + 1; rd;</code>):</strong> while cycle 2 finishes and places <code>0x0004</code> into <code>MBR</code>, the ALU advances <code>PC</code> to <code>0x001</code> in parallel.</li>
  <li><strong>MPC 2 (<code>ir := mbr; if n then goto 28;</code>):</strong> copies the word into <code>IR</code>. Bit 15 is <code>0</code> (<code>N=0</code>), so no branch occurs.</li>
  <li><strong>Shift-based opcode decode:</strong> microcode shifts <code>IR</code> into <code>TIR</code> leftwards to test the leading bits <code>0000</code> (LODD), masks the operand with <code>AMASK</code> (<code>0x0FFF</code>), and writes <code>MAR = 0x004</code>.</li>
  <li><strong>Data read:</strong> two <code>rd</code> cycles fetch <code>m[0x004] = 15</code> through D-Cache into <code>MBR</code>, and the final line executes <code>ac := mbr; goto 0;</code>, leaving <code>AC = 15</code> ready for the next instruction.</li>
</ul>
<h3>Why do RD and WR take 2 microcycles?</h3>
<p>In classic MIC-1, memory responds slower than internal registers. Requiring two consecutive <code>rd</code> or <code>wr</code> signals lets microcode overlap useful work (like advancing <code>PC</code> in <code>MPC = 1</code>) with bus wait time — a direct ancestor of modern CPU pipelining.</p>`,
        },
        {
          heading: "Comparing teaching MIC-1 to modern CPUs",
          html: `<p>Modern x86 and ARM cores contain billions of transistors, out-of-order execution, and multiple cores, yet every core concept from MIC-1 survives intact: split L1 I/D caches (Harvard interface), latched stages separating read from write, control signal decoding, and performance measured through <strong>effective CPI</strong> (base cycles plus memory stall cycles).</p>`,
        },
      ],
      faqs: [
        {
          q: "What is the difference between MIC-1 and MAC-1?",
          a: "MAC-1 is the programmer-visible Instruction Set Architecture (23 sixteen-bit instructions like LODD, ADDD, and CALL). MIC-1 is the internal microarchitecture that interprets those instructions using 32-bit microcode in ROM.",
        },
        {
          q: "Why are 0, +1, -1, AMASK, and SMASK hardwired in the register bank?",
          a: "Hardwired constants avoid spending immediate bits inside the 32-bit microinstruction and let microcode increment PC, decrement SP, and mask 12-bit addresses or 8-bit stack offsets in a single ALU cycle.",
        },
        {
          q: "How does HALT stop execution if original MAC-1 has no HALT opcode?",
          a: "The assembler implements HALT as a teaching pseudo-instruction (self-jump / 0xFFFF sentinel), stopping the simulator cleanly while preserving every cycle and cache statistic.",
        },
      ],
    },
  },
  {
    slugPt: "memoria-cache-amat-3cs",
    slugEn: "cache-memory-amat-3cs",
    category: "cache",
    readTimeMin: 10,
    updatedAt: "2026-12-27",
    toolPathPt: "/cache-lab/",
    toolPathEn: "/en/cache-lab/",
    pt: {
      title: "Memória Cache L1, cálculo de AMAT e o modelo dos 3Cs na prática",
      description:
        "Domine mapeamento direto, associativo por conjuntos e totalmente associativo, calcule Tag/Índice/Offset, simule AMAT com exemplos reais e elimine misses de conflito (thrashing).",
      badge: "Cache L1",
      intro:
        "A diferença de velocidade entre a CPU e a memória principal é o maior gargalo clássico da arquitetura de computadores. Entender como uma cache L1 decide HIT ou MISS, quanto custa cada penalidade no AMAT e como diagnosticar os 3Cs transforma teoria de prova em raciocínio de engenharia.",
      sections: [
        {
          heading: "Anatomia do endereço: Tag, Índice e Offset em 12 bits",
          html: `<p>Toda vez que a MIC-1 coloca um endereço no <code>MAR</code> (0 a 4095, portanto 12 bits), o controlador de cache fatia essa sequência binária em três partes da direita para a esquerda:</p>
<ul>
  <li><strong>Offset (<code>log<sub>2</sub>(B)</code> bits):</strong> seleciona a palavra específica dentro de um bloco de tamanho <code>B</code>. Se <code>B = 4</code> palavras, os 2 bits menos significativos apontam para os offsets <code>0, 1, 2 ou 3</code>.</li>
  <li><strong>Índice (<code>log<sub>2</sub>(S)</code> bits):</strong> seleciona qual dos <code>S</code> conjuntos (<em>sets</em>) pode armazenar aquele bloco.</li>
  <li><strong>Tag (<code>12 - índice - offset</code> bits):</strong> identifica de forma única qual bloco da RAM está gravado naquela linha, diferenciando todos os blocos que disputam o mesmo índice.</li>
</ul>
<p>Exemplo concreto: endereço <code>0x012</code> (<code>0000 0001 0010<sub>2</sub></code>) numa cache de <strong>4 conjuntos × 1 via, bloco de 4 palavras</strong> (<code>Tag=8, Índice=2, Offset=2</code>):</p>
<table class="data-table">
  <thead>
    <tr><th>Campo</th><th>Bits</th><th>Valor decimal / hex</th><th>Significado</th></tr>
  </thead>
  <tbody>
    <tr><td>Tag</td><td class="mono">00000001</td><td class="mono">1 (0x01)</td><td>Bloco pertencente à região 0x01x</td></tr>
    <tr><td>Índice</td><td class="mono">00</td><td class="mono">Conjunto 0</td><td>Procura apenas na linha 0</td></tr>
    <tr><td>Offset</td><td class="mono">10</td><td class="mono">Palavra 2</td><td>3ª palavra do bloco base 0x010 (0x010..0x013)</td></tr>
  </tbody>
</table>`,
        },
        {
          heading: "Mapeamento Direto vs. Associativo por Conjuntos vs. Totalmente Associativo",
          html: `<p>Para a mesma capacidade total de <strong>16 palavras</strong> (blocos de 4 palavras, ou seja, 4 linhas ao todo), podemos organizar a cache de três formas distintas:</p>
<table class="data-table">
  <thead>
    <tr><th>Organização</th><th>Sets × Vias</th><th>Política de troca</th><th>Risco de conflito</th><th>Custo de hardware</th></tr>
  </thead>
  <tbody>
    <tr><td>Direto</td><td class="mono">4 × 1</td><td>Nenhuma (única posição)</td><td>Alto (thrashing)</td><td>1 comparador de tag</td></tr>
    <tr><td>Associativo 2-way</td><td class="mono">2 × 2</td><td>LRU / FIFO / Random</td><td>Baixo/Moderado</td><td>2 comparadores em paralelo</td></tr>
    <tr><td>Totalmente Assoc.</td><td class="mono">1 × 4</td><td>LRU / FIFO / Random</td><td>Zero conflito</td><td>4 comparadores em paralelo</td></tr>
  </tbody>
</table>
<h3>Exemplo de Thrashing: 0% vs. 75% de Hit Rate</h3>
<p>Execute o trace <code>R 0x000, R 0x010, R 0x000, R 0x010, R 0x000, R 0x010, R 0x000, R 0x010</code> em duas caches de 16 palavras (<code>B=4</code>):</p>
<ul>
  <li><strong>Direto (4×1):</strong> <code>0x000</code> tem índice <code>00</code> (bloco 0 mod 4 = 0) e <code>0x010</code> também tem índice <code>00</code> (bloco 4 mod 4 = 0). Cada leitura expulsa a outra: <strong>8 misses em 8 acessos (0% Hit Rate!)</strong> — 2 compulsórios e 6 de <strong>conflito</strong>.</li>
  <li><strong>Associativo 2-way (2×2 LRU):</strong> ambos cabem nas duas vias do Conjunto 0! Resultado: <strong>2 misses compulsórios e 6 hits (75% Hit Rate)</strong> — sem aumentar um único byte de capacidade total!</li>
</ul>`,
          adAfter: true,
        },
        {
          heading: "AMAT: transformando taxas de acerto em ciclos economizados",
          html: `<p>O <strong>AMAT (Average Memory Access Time)</strong> resume a eficiência de toda a hierarquia em um único número:</p>
<p><code>AMAT = Hit Time + Miss Rate × Miss Penalty</code></p>
<p>Considere um programa com <strong>1.000 acessos à memória</strong>, <code>Hit Time = 1 ciclo</code> e <code>Miss Penalty = 8 ciclos</code>:</p>
<ul>
  <li><strong>Cache ruim (70% hits, 30% misses):</strong> <code>AMAT = 1 + 0.30 × 8 = 3.40 ciclos</code> → <strong>3.400 ciclos</strong> totais.</li>
  <li><strong>Cache intermediária (90% hits, 10% misses):</strong> <code>AMAT = 1 + 0.10 × 8 = 1.80 ciclos</code> → <strong>1.800 ciclos</strong> totais.</li>
  <li><strong>Cache otimizada (96% hits, 4% misses):</strong> <code>AMAT = 1 + 0.04 × 8 = 1.32 ciclos</code> → <strong>1.320 ciclos</strong> totais.</li>
</ul>
<p>Repare como o custo marginal pesa muito: cortar os misses pela metade (de 10% para 5%) reduz o AMAT de <code>1.80</code> para <code>1.40</code> ciclos — uma aceleração percebida de <strong>28,5%</strong> em toda operação de memória, mesmo com a RAM inalterada!</p>`,
        },
        {
          heading: "O modelo dos 3Cs e a escolha da política de substituição",
          html: `<p>O modelo de Hill &amp; Smith separa todo miss em três categorias acionáveis:</p>
<ul>
  <li><strong>Compulsório (Cold):</strong> primeira vez que o bloco é requisitado. Diminui com blocos maiores (pré-busca espacial), desde que a aplicação realmente use palavras vizinhas.</li>
  <li><strong>Capacidade:</strong> o conjunto de trabalho ativo excede o tamanho total da cache. Mede-se comparando contra uma cache totalmente associativa LRU de mesma capacidade (técnica de <em>shadow cache</em> usada pelo motor deste site!).</li>
  <li><strong>Conflito:</strong> o bloco não estava na cache real, mas <em>estaria</em> na shadow cache totalmente associativa. Resolve-se aumentando vias ou evitando strides potências de 2 em vetores.</li>
</ul>
<p>Quando ocorre colisão num conjunto cheio em caches associativas, entram as políticas de substituição: <strong>LRU</strong> (expulsa a linha usada há mais tempo — ótima para laços temporais), <strong>FIFO</strong> (expulsa a mais antiga inserida — pode sofrer anomalia de Belady em padrões específicos) e <strong>Random</strong> (barata em hardware e surpreendentemente competitiva em caches maiores).</p>`,
        },
      ],
      faqs: [
        {
          q: "Aumentar o tamanho do bloco sempre melhora o Hit Rate?",
          a: "Não. Blocos maiores reduzem misses compulsórios graças à localidade espacial, mas diminuem a quantidade total de linhas (para a mesma capacidade), o que pode elevar misses de conflito e o tráfego de RAM desperdiçado se o programa faz acessos aleatórios.",
        },
        {
          q: "Qual a diferença entre miss de Capacidade e miss de Conflito?",
          a: "Se o bloco também faltaria em uma cache totalmente associativa LRU do mesmo tamanho total, o miss é de Capacidade. Se ele ainda estaria presente na cache totalmente associativa (mas foi expulso na cache real por colisão de índice), o miss é de Conflito.",
        },
        {
          q: "Por que a I-Cache e a D-Cache são separadas na MIC-1 Web Studio?",
          a: "A arquitetura Harvard L1 evita que buscas de instruções expulsem dados recém-lidos (e vice-versa), além de permitir observar separadamente a alta localidade espacial do código contra os acessos variáveis da pilha e de vetores.",
        },
      ],
    },
    en: {
      title: "L1 Cache Memory, AMAT Calculations, and the 3Cs Model in Practice",
      description:
        "Master direct-mapped, set-associative, and fully associative caches, split Tag/Index/Offset bits, compute AMAT with real numbers, and fix conflict thrashing.",
      badge: "L1 Cache",
      intro:
        "The speed gap between CPU logic and DRAM remains the defining bottleneck of computer architecture. Knowing how an L1 cache decides HIT vs. MISS, how each miss penalty impacts AMAT, and how to read the 3Cs turns exam theory into real systems intuition.",
      sections: [
        {
          heading: "Address anatomy: Tag, Index, and Offset in 12 bits",
          html: `<p>Every time MIC-1 places an address into <code>MAR</code> (0–4095, 12 bits), the cache controller slices the binary address from right to left into three fields:</p>
<ul>
  <li><strong>Offset (<code>log<sub>2</sub>(B)</code> bits):</strong> selects the requested word inside a <code>B</code>-word block. When <code>B = 4</code>, the lowest 2 bits choose offset <code>0, 1, 2, or 3</code>.</li>
  <li><strong>Index (<code>log<sub>2</sub>(S)</code> bits):</strong> selects which of the <code>S</code> sets can hold that block.</li>
  <li><strong>Tag (<code>12 - index - offset</code> bits):</strong> uniquely identifies which RAM block currently lives in the line, distinguishing blocks that share the same set index.</li>
</ul>
<p>Concrete example: address <code>0x012</code> (<code>0000 0001 0010<sub>2</sub></code>) on a <strong>4 sets × 1 way, 4-word block</strong> cache (<code>Tag=8, Index=2, Offset=2</code>):</p>
<table class="data-table">
  <thead>
    <tr><th>Field</th><th>Bits</th><th>Decimal / Hex</th><th>Meaning</th></tr>
  </thead>
  <tbody>
    <tr><td>Tag</td><td class="mono">00000001</td><td class="mono">1 (0x01)</td><td>Block inside 0x01x range</td></tr>
    <tr><td>Index</td><td class="mono">00</td><td class="mono">Set 0</td><td>Checks line 0 only</td></tr>
    <tr><td>Offset</td><td class="mono">10</td><td class="mono">Word 2</td><td>3rd word of block base 0x010 (0x010..0x013)</td></tr>
  </tbody>
</table>`,
        },
        {
          heading: "Direct-Mapped vs. Set-Associative vs. Fully Associative",
          html: `<p>At a fixed total capacity of <strong>16 words</strong> (4-word blocks, 4 cache lines total), three geometries offer clear trade-offs:</p>
<table class="data-table">
  <thead>
    <tr><th>Organization</th><th>Sets × Ways</th><th>Replacement</th><th>Conflict risk</th><th>Hardware cost</th></tr>
  </thead>
  <tbody>
    <tr><td>Direct-Mapped</td><td class="mono">4 × 1</td><td>None (fixed slot)</td><td>High (thrashing)</td><td>1 tag comparator</td></tr>
    <tr><td>2-Way Set-Assoc.</td><td class="mono">2 × 2</td><td>LRU / FIFO / Random</td><td>Low/Moderate</td><td>2 parallel comparators</td></tr>
    <tr><td>Fully Associative</td><td class="mono">1 × 4</td><td>LRU / FIFO / Random</td><td>Zero conflict</td><td>4 parallel comparators</td></tr>
  </tbody>
</table>
<h3>Thrashing example: 0% vs. 75% Hit Rate</h3>
<p>Run the trace <code>R 0x000, R 0x010, R 0x000, R 0x010, R 0x000, R 0x010, R 0x000, R 0x010</code> on two 16-word caches (<code>B=4</code>):</p>
<ul>
  <li><strong>Direct-Mapped (4×1):</strong> <code>0x000</code> maps to set <code>00</code> (block 0 mod 4 = 0) and <code>0x010</code> also maps to set <code>00</code> (block 4 mod 4 = 0). Every read evicts the other: <strong>8 misses out of 8 accesses (0% Hit Rate!)</strong> — 2 compulsory and 6 <strong>conflict</strong> misses.</li>
  <li><strong>2-Way Set-Associative (2×2 LRU):</strong> both blocks coexist in the two ways of Set 0! Result: <strong>2 compulsory misses and 6 hits (75% Hit Rate)</strong> — with zero extra bytes of storage.</li>
</ul>`,
          adAfter: true,
        },
        {
          heading: "AMAT: translating hit rates into saved cycles",
          html: `<p><strong>AMAT (Average Memory Access Time)</strong> collapses memory performance into one formula:</p>
<p><code>AMAT = Hit Time + Miss Rate × Miss Penalty</code></p>
<p>Take <strong>1,000 memory accesses</strong> with <code>Hit Time = 1 cycle</code> and <code>Miss Penalty = 8 cycles</code>:</p>
<ul>
  <li><strong>Thrashing cache (70% hits, 30% misses):</strong> <code>AMAT = 1 + 0.30 × 8 = 3.40 cycles</code> → <strong>3,400 total cycles</strong>.</li>
  <li><strong>Average cache (90% hits, 10% misses):</strong> <code>AMAT = 1 + 0.10 × 8 = 1.80 cycles</code> → <strong>1,800 total cycles</strong>.</li>
  <li><strong>Tuned cache (96% hits, 4% misses):</strong> <code>AMAT = 1 + 0.04 × 8 = 1.32 cycles</code> → <strong>1,320 total cycles</strong>.</li>
</ul>
<p>Cutting misses from 10% down to 5% lowers AMAT from <code>1.80</code> to <code>1.40</code> cycles — a <strong>28.5% speedup</strong> across memory accesses without making DRAM any faster.</p>`,
        },
        {
          heading: "The 3Cs model and replacement policies",
          html: `<p>The classic Hill &amp; Smith taxonomy separates misses into three actionable causes:</p>
<ul>
  <li><strong>Compulsory (Cold):</strong> first time a block is touched. Reduced by larger blocks when spatial locality holds.</li>
  <li><strong>Capacity:</strong> the active working set exceeds total cache size. Measured via a fully associative LRU <em>shadow cache</em> (the exact O(1) method implemented inside this studio's engine).</li>
  <li><strong>Conflict:</strong> absent from the real cache even though it would still reside in the shadow cache of identical size. Reduced by raising associativity or breaking power-of-two array strides.</li>
</ul>
<p>When a set fills up, replacement policies choose the victim: <strong>LRU</strong> (evicts least recently used — excels on loops), <strong>FIFO</strong> (oldest loaded — simpler, occasionally suffers Belady's anomaly), and <strong>Random</strong> (tiny hardware footprint and competitive on large caches).</p>`,
        },
      ],
      faqs: [
        {
          q: "Does increasing block size always improve Hit Rate?",
          a: "No. Larger blocks lower compulsory misses via spatial locality, but leave fewer total lines at fixed capacity, which can raise conflict misses and waste RAM bandwidth on random access patterns.",
        },
        {
          q: "What distinguishes a Capacity miss from a Conflict miss?",
          a: "If the block would also miss in an equally sized fully associative LRU cache, it is a Capacity miss. If it would have hit there (meaning set collisions kicked it out early), it is a Conflict miss.",
        },
        {
          q: "Why does MIC-1 Web Studio split I-Cache and D-Cache?",
          a: "A Harvard L1 split stops instruction fetches from evicting hot data (and vice versa), making it clear how sequential code locality differs from variable stack and array traffic.",
        },
      ],
    },
  },
  {
    slugPt: "write-back-vs-write-through",
    slugEn: "write-back-vs-write-through",
    category: "cache",
    readTimeMin: 8,
    updatedAt: "2026-12-27",
    toolPathPt: "/cache-lab/",
    toolPathEn: "/en/cache-lab/",
    pt: {
      title: "Write-Back vs. Write-Through e Write-Allocate vs. No-Write-Allocate",
      description:
        "Entenda quando usar Write-Back com dirty bit ou Write-Through, compare tráfego de RAM em laços com contas reais e saiba escolher entre Write-Allocate e No-Write-Allocate.",
      badge: "Cache L1",
      intro:
        "Leituras em cache são fáceis de raciocinar: se der HIT, entrega a palavra em 1 ciclo. Escritas exigem decisões arquiteturais mais sutis porque é preciso manter a coerência entre a cópia rápida na cache e a memória principal. As duas escolhas clássicas — política de escrita e política de alocação no write miss — mudam drasticamente o tráfego de RAM.",
      sections: [
        {
          heading: "Write-Through vs. Write-Back: consistência imediata ou economia de banda",
          html: `<p>Quando uma instrução <code>STOD</code> ou <code>STOL</code> acerta a D-Cache (<strong>Write Hit</strong>), o controlador segue uma de duas estratégias:</p>
<ul>
  <li><strong>Write-Through (WT):</strong> atualiza a palavra na cache <em>e</em> envia imediatamente a escrita para a RAM (ou nível L2). A memória inferior está sempre atualizada, o hardware não precisa de <em>dirty bit</em> e a evicção de qualquer linha é instantânea — mas o tráfego de escrita na RAM pode saturar o barramento.</li>
  <li><strong>Write-Back (WB):</strong> atualiza apenas a linha na cache e liga o bit de modificação <strong>D = 1 (dirty bit)</strong>. A RAM permanece temporariamente desatualizada até que essa linha seja substituída (evicção) ou descarregada explicitamente (<em>flush</em>). Quando sai da cache, o bloco inteiro é gravado de volta em uma única rajada.</li>
</ul>
<table class="data-table">
  <thead>
    <tr><th>Critério</th><th>Write-Through (WT)</th><th>Write-Back (WB)</th></tr>
  </thead>
  <tbody>
    <tr><td>Dirty bit por linha</td><td>Não necessário</td><td>Obrigatório (1 bit)</td></tr>
    <tr><td>Tráfego de escrita em laços</td><td>Alto (1 escrita RAM por store)</td><td>Baixo (agrupa várias escritas no bloco)</td></tr>
    <tr><td>Custo na evicção de linha</td><td>Zero (RAM já está igual)</td><td>Alto se <code>D=1</code> (escreve bloco inteiro)</td></tr>
    <tr><td>Coerência / falhas de energia</td><td>Mais simples e previsível</td><td>Exige flush e lógica de coerência</td></tr>
  </tbody>
</table>`,
        },
        {
          heading: "Comparação numérica: 100 escritas no mesmo acumulador",
          html: `<p>Imagine o laço do exemplo <code>02_laco_cache</code>, porém rodando <strong>100 iterações</strong> que atualizam a variável <code>SOMA</code> localizada em um bloco de <strong>4 palavras</strong> já residente na D-Cache:</p>
<ul>
  <li><strong>Com Write-Through:</strong> cada uma das 100 instruções <code>STOD SOMA</code> envia 1 palavra à RAM = <strong>100 palavras escritas</strong> no barramento (mais eventuais stalls de buffer cheio).</li>
  <li><strong>Com Write-Back:</strong> as 100 escritas atualizam apenas a linha na cache (<code>D=1</code>). Somente no <em>flush</em> final ou na evicção, o bloco de 4 palavras é copiado à RAM = <strong>4 palavras escritas</strong> — uma redução de <strong>96% no tráfego de escrita</strong>!</li>
</ul>
<p>E quando o Write-Back perde? Se um programa escreve <em>uma única palavra isolada</em> de cada bloco de 8 palavras em dezenas de endereços espalhados, o Write-Through envia apenas <code>1 palavra</code> por endereço, enquanto o Write-Back com Write-Allocate acaba lendo 8 palavras no miss e escrevendo 8 palavras na evicção (<code>16 palavras</code> no total!).</p>`,
          adAfter: true,
        },
        {
          heading: "O que acontece no Write Miss: Write-Allocate vs. No-Write-Allocate",
          html: `<p>Se o endereço gravado <em>não</em> está na cache (<strong>Write Miss</strong>), entra a segunda dimensão independente:</p>
<ul>
  <li><strong>Write-Allocate (WA / Fetch-on-Write):</strong> primeiro traz o bloco inteiro da RAM para a cache e só depois aplica a escrita na palavra desejada. Combina naturalmente com <strong>Write-Back</strong>, porque futuras leituras ou escritas no mesmo bloco passam a dar HIT.</li>
  <li><strong>No-Write-Allocate (NWA / Write-Around):</strong> escreve diretamente na RAM sem trazer o bloco para a cache (não desperdiça linhas quentes). Combina naturalmente com <strong>Write-Through</strong> em fluxos de saída (ex.: limpar um buffer grande com zeros que não serão lidos logo em seguida).</li>
</ul>
<h3>As 4 combinações possíveis na prática</h3>
<table class="data-table">
  <thead>
    <tr><th>Combinação</th><th>Frequência real</th><th>Quando faz sentido</th></tr>
  </thead>
  <tbody>
    <tr><td>Write-Back + Write-Allocate</td><td>Padrão em L1/L2/L3</td><td>Laços intensivos, variáveis locais na pilha e arrays reutilizados</td></tr>
    <tr><td>Write-Through + No-Write-Allocate</td><td>Comum em I/O e L1 simples</td><td>Simplicidade de hardware ou escritas em streaming sem reúso</td></tr>
    <tr><td>Write-Through + Write-Allocate</td><td>Didático / intermediário</td><td>Quando leituras subsequentes precisam acertar imediatamente</td></tr>
    <tr><td>Write-Back + No-Write-Allocate</td><td>Raro</td><td>Geralmente perde a vantagem de coalescer escritas na cache</td></tr>
  </tbody>
</table>`,
        },
        {
          heading: "Como testar no Lab de Cache da MIC-1 Web Studio",
          html: `<p>Abra o preset <code>Escritas repetidas (WT vs WB)</code> no Lab de Cache. Rode primeiro com <code>Write-Through + No-Write-Allocate</code> e anote o <strong>Tráfego RAM</strong>. Em seguida, troque para <code>Write-Back + Write-Allocate</code>, rode novamente e repare no indicador de linhas sujas (<code>D=1</code>) e na queda acentuada do número total de palavras trafegadas até a memória principal.</p>`,
        },
      ],
      faqs: [
        {
          q: "Por que Write-Back quase sempre usa Write-Allocate?",
          a: "Porque se o objetivo do Write-Back é acumular várias escritas no mesmo bloco antes de falar com a RAM, faz todo sentido trazer o bloco para a cache já no primeiro write miss para que os stores seguintes acertem em 1 ciclo.",
        },
        {
          q: "Quando o botão Flush D-Cache muda a memória principal?",
          a: "Em modo Write-Back, qualquer linha modificada (D=1) só existe com o valor novo dentro da D-Cache. Acionar Flush percorre as linhas sujas, grava seus blocos de volta na RAM e limpa o bit D para 0.",
        },
        {
          q: "Write-Through elimina todos os stalls de escrita?",
          a: "Não. Mesmo quando há hit na cache, uma escrita Write-Through gera tráfego até a RAM (ou até um write buffer). Em simuladores e sistemas sem write buffer infinito, esse tráfego elevado limita a escalabilidade de múltiplos núcleos.",
        },
      ],
    },
    en: {
      title: "Write-Back vs. Write-Through and Write-Allocate vs. No-Write-Allocate",
      description:
        "Learn when to choose Write-Back with dirty bits or Write-Through, compare RAM traffic inside loops using real numbers, and pair Write-Allocate vs. No-Write-Allocate properly.",
      badge: "L1 Cache",
      intro:
        "Cache reads are straightforward: on a HIT, return the word in 1 cycle. Writes demand harder design choices because the fast cache copy and main memory must stay consistent. Two orthogonal policies — write policy and write-miss allocation — dramatically alter RAM traffic.",
      sections: [
        {
          heading: "Write-Through vs. Write-Back: immediate consistency vs. bandwidth savings",
          html: `<p>When a <code>STOD</code> or <code>STOL</code> hits in D-Cache (<strong>Write Hit</strong>), the controller follows one of two paths:</p>
<ul>
  <li><strong>Write-Through (WT):</strong> updates the cache line <em>and</em> immediately forwards the write to RAM (or L2). Lower memory is always up to date, no dirty bit is needed, and eviction is instant — but write traffic can saturate the bus.</li>
  <li><strong>Write-Back (WB):</strong> updates only the cache line and sets the <strong>dirty bit (D = 1)</strong>. RAM remains stale until the line is evicted or explicitly flushed, at which point the whole modified block writes back in one burst.</li>
</ul>
<table class="data-table">
  <thead>
    <tr><th>Criterion</th><th>Write-Through (WT)</th><th>Write-Back (WB)</th></tr>
  </thead>
  <tbody>
    <tr><td>Dirty bit per line</td><td>Not needed</td><td>Required (1 bit)</td></tr>
    <tr><td>Loop write traffic</td><td>High (1 RAM write per store)</td><td>Low (coalesces stores in block)</td></tr>
    <tr><td>Line eviction cost</td><td>Zero (RAM already matches)</td><td>Extra write-back if <code>D=1</code></td></tr>
    <tr><td>Coherence / fault simplicity</td><td>Simpler and predictable</td><td>Requires flush &amp; coherence protocol</td></tr>
  </tbody>
</table>`,
        },
        {
          heading: "Worked comparison: 100 stores to the same accumulator",
          html: `<p>Suppose the loop from <code>02_laco_cache</code> runs <strong>100 iterations</strong> updating variable <code>SOMA</code> inside a <strong>4-word block</strong> already loaded in D-Cache:</p>
<ul>
  <li><strong>With Write-Through:</strong> all 100 <code>STOD SOMA</code> stores send 1 word to RAM = <strong>100 words written</strong> across the bus.</li>
  <li><strong>With Write-Back:</strong> all 100 stores hit inside the cache (<code>D=1</code>). Only on final flush or eviction are the 4 words written to RAM = <strong>4 words written</strong> — a <strong>96% write-traffic reduction</strong>!</li>
</ul>
<p>When does Write-Back lose? If a program modifies just <em>one isolated word</em> inside many scattered 8-word blocks with zero reuse, Write-Through sends only <code>1 word</code> per write, whereas Write-Back with Write-Allocate reads 8 words on the miss and writes 8 words back on eviction (<code>16 words</code> total).</p>`,
          adAfter: true,
        },
        {
          heading: "Handling a Write Miss: Write-Allocate vs. No-Write-Allocate",
          html: `<p>When a written address is absent from cache (<strong>Write Miss</strong>), a second independent policy applies:</p>
<ul>
  <li><strong>Write-Allocate (WA / Fetch-on-Write):</strong> fetches the full block into cache first, then updates the word. Pairs naturally with <strong>Write-Back</strong> so subsequent accesses hit in cache.</li>
  <li><strong>No-Write-Allocate (NWA / Write-Around):</strong> writes straight to RAM without pulling the block into cache, protecting hot lines during streaming writes (such as zeroing a large output buffer).</li>
</ul>
<h3>The 4 policy combinations in practice</h3>
<table class="data-table">
  <thead>
    <tr><th>Combination</th><th>Real-world prevalence</th><th>Best fit</th></tr>
  </thead>
  <tbody>
    <tr><td>Write-Back + Write-Allocate</td><td>Standard in L1/L2/L3</td><td>Tight loops, stack frames, reused arrays</td></tr>
    <tr><td>Write-Through + No-Write-Allocate</td><td>Common in I/O &amp; simple L1</td><td>Simple hardware or write-once streaming</td></tr>
    <tr><td>Write-Through + Write-Allocate</td><td>Teaching / transitional</td><td>Read-after-write workloads needing immediate hits</td></tr>
    <tr><td>Write-Back + No-Write-Allocate</td><td>Rare</td><td>Usually forfeits coalescing benefits</td></tr>
  </tbody>
</table>`,
        },
        {
          heading: "Experimenting inside the Cache Lab",
          html: `<p>Load the <code>Repeated writes (WT vs WB)</code> preset in the Cache Lab. Run it with <code>Write-Through + No-Write-Allocate</code> and note the <strong>RAM Traffic</strong>. Switch to <code>Write-Back + Write-Allocate</code>, run again, and observe the dirty indicator (<code>D=1</code>) alongside the steep drop in total words transferred to main memory.</p>
<h3>Real hardware nuance: write buffers and multi-core coherence</h3>
<p>In physical processors, neither policy operates in isolation. Write-Through caches usually attach a small FIFO <strong>write buffer</strong> so the CPU core can continue executing immediately after queueing a store instead of stalling for full DRAM latency; stalls return only if bursts fill the buffer faster than DRAM drains it. Meanwhile, Write-Back caches dominate modern multi-core L1/L2 hierarchies precisely because cutting bus bandwidth frees shared interconnects for other cores. To keep cores from observing stale values, hardware enforces cache coherence protocols such as <strong>MESI</strong> (Modified, Exclusive, Shared, Invalid) or <strong>MOESI</strong>, transferring ownership of dirty lines on demand.</p>
<h3>Checklist: picking a policy for your workload</h3>
<ul>
  <li><strong>Heavy counter/accumulator updates or stack frames:</strong> choose <code>Write-Back + Write-Allocate</code> to coalesce repeated writes and avoid redundant RAM stores.</li>
  <li><strong>Single-pass streaming writes (logging, frame clearing):</strong> choose <code>Write-Through + No-Write-Allocate</code> (or non-temporal stores) so write-once data never evicts hot working sets.</li>
  <li><strong>Self-modifying code or DMA buffers:</strong> remember to flush dirty D-Cache lines explicitly before another agent (such as an instruction fetcher or I/O device) reads the backing RAM address.</li>
</ul>`,
        },
      ],
      faqs: [
        {
          q: "Why does Write-Back almost always pair with Write-Allocate?",
          a: "Because Write-Back aims to absorb repeated writes locally inside the cache line; bringing the block in on the first write miss lets subsequent stores hit in 1 cycle instead of hitting RAM every time.",
        },
        {
          q: "What does the Flush D-Cache button actually do?",
          a: "Under Write-Back, modified lines (D=1) hold newer values than main RAM. Flushing scans every dirty line, writes its block back to RAM, and resets D back to 0.",
        },
        {
          q: "Does Write-Through eliminate write stalls completely?",
          a: "No. Even on a cache hit, Write-Through sends traffic down to RAM (or a finite write buffer), limiting scalability across multi-core systems under heavy store pressure.",
        },
      ],
    },
  },
  {
    slugPt: "ieee-754-ponto-flutuante-explicado",
    slugEn: "ieee-754-floating-point-explained",
    category: "binary",
    readTimeMin: 9,
    updatedAt: "2026-12-27",
    toolPathPt: "/converter/",
    toolPathEn: "/en/converter/",
    pt: {
      title: "IEEE-754 explicado: sinal, expoente, mantissa e por que 0.1 + 0.2 ≠ 0.3",
      description:
        "Guia prático de ponto flutuante IEEE-754 de 32 bits: conversão passo a passo de -12.75 e 0.1, expoente com bias 127, bit implícito, subnormais, Infinity e NaN.",
      badge: "Binário & IEEE-754",
      intro:
        "Todo desenvolvedor já esbarrou no clássico 0.1 + 0.2 === 0.30000000000000004 em JavaScript, Python ou C. Isso não é um bug da linguagem — é uma consequência matemática direta de representar frações decimais usando o padrão binário IEEE-754.",
      sections: [
        {
          heading: "Os três campos de um número IEEE-754 de 32 bits",
          html: `<p>O padrão <strong>IEEE-754 binary32</strong> (<code>float</code> em C/Java, base didática do nosso inspetor) codifica qualquer valor real aproximado usando exatamente 32 bits:</p>
<table class="data-table">
  <thead>
    <tr><th>Campo</th><th>Posição</th><th>Largura</th><th>Função matemática</th></tr>
  </thead>
  <tbody>
    <tr><td>Sinal (S)</td><td class="mono">bit 31</td><td>1 bit</td><td><code>0</code> = positivo, <code>1</code> = negativo (<code>(-1)^S</code>)</td></tr>
    <tr><td>Expoente (exp)</td><td class="mono">bits 30–23</td><td>8 bits</td><td>Expoente enviesado: <code>E = exp - 127</code></td></tr>
    <tr><td>Mantissa / Fração (F)</td><td class="mono">bits 22–0</td><td>23 bits</td><td>Parte fracionária após o bit implícito <code>1.</code></td></tr>
  </tbody>
</table>
<p>Por que usar <strong>viés (bias) 127</strong> no expoente em vez de complemento de 2? Porque com bias, números flutuantes positivos ficam ordenados exatamente na mesma sequência lexicográfica de inteiros sem sinal de 32 bits! Comparar dois floats em hardware fica tão rápido quanto comparar dois inteiros.</p>`,
        },
        {
          heading: "Exemplo 1: por que -12.75 é exato (0xC14C0000)",
          html: `<p>Frações cujos denominadores são potências de 2 (<code>0.5</code>, <code>0.25</code>, <code>0.75</code>, <code>0.125</code>) têm representação finita exata em binário. Veja <code>-12.75</code>:</p>
<ol>
  <li><code>S = 1</code> (negativo).</li>
  <li>Parte inteira: <code>12 = 8 + 4 = 1100<sub>2</sub></code>. Parte fracionária: <code>0.75 = 1/2 + 1/4 = .11<sub>2</sub></code>.</li>
  <li>Valor em binário: <code>1100.11<sub>2</sub> = 1.10011<sub>2</sub> × 2<sup>3</sup></code>.</li>
  <li>Expoente enviesado: <code>exp = 3 + 127 = 130 = 10000010<sub>2</sub></code>.</li>
  <li>Mantissa (23 bits): <code>10011000000000000000000</code>.</li>
  <li>Concatenação: <code>1100 0001 0100 1100 0000 0000 0000 0000<sub>2</sub> = 0xC14C0000</code>.</li>
</ol>
<p>Zero perda de informação: reconverter <code>0xC14C0000</code> devolve exatamente <code>-12.75</code>.</p>`,
          adAfter: true,
        },
        {
          heading: "Exemplo 2: a origem exata de 0.1 + 0.2 ≠ 0.3",
          html: `<p>Da mesma forma que <code>1/3 = 0.3333…</code> não termina em base 10, <code>1/10 = 0.1</code> não termina em base 2 porque <code>10 = 2 × 5</code> contém o fator primo <code>5</code>:</p>
<p><code>0.1<sub>10</sub> = 0.00011001100110011001100110011…<sub>2</sub></code></p>
<p>Normalizando: <code>1.100110011001100110011001100… × 2<sup>-4</sup></code>. Como a precisão simples só guarda 23 bits após a vírgula, o padrão aplica <em>round-to-nearest-even</em>, arredondando para cima o último bit:</p>
<ul>
  <li><code>0.1</code> em float32 → <code>0x3DCCCCCD</code> (expoente <code>exp = 123</code>, <code>E = -4</code>) ≈ <code>0.10000000149011612</code>.</li>
  <li><code>0.2</code> em float32 → <code>0x3E4CCCCD</code> (expoente <code>exp = 124</code>, <code>E = -3</code>) ≈ <code>0.20000000298023224</code>.</li>
  <li>Em float64 (64 bits, usado pelo <code>Number</code> do JavaScript), o mesmo fenômeno acontece na casa de <code>10<sup>-17</sup></code>, produzindo <code>0.30000000000000004</code>!</li>
</ul>
<h3>Boas práticas em código de produção</h3>
<p>Nunca compare floats calculados com igualdade estrita (<code>a === b</code>). Use tolerância (<code>Math.abs(a - b) &lt; 1e-6</code>) para cálculos científicos/gráficos e use inteiros em centavos (ou bibliotecas decimais arbitrárias) para valores monetários.</p>`,
        },
        {
          heading: "Precisão vs. alcance: por que existem números subnormais",
          html: `<p>O menor float32 normalizado positivo é <code>1.0 × 2<sup>-126</sup> ≈ 1.175 × 10<sup>-38</sup></code>. Sem números subnormais (<code>exp = 0, F ≠ 0</code>), haveria um salto abrupto até <code>0</code> — fazendo expressões válidas como <code>x - y === 0</code> retornarem verdadeiro quando <code>x ≠ y</code>! Os subnormais abrem mão do bit implícito <code>1.</code> (<code>0.F × 2<sup>-126</sup></code>), garantindo <em>underflow gradual</em> até <code>2<sup>-149</sup> ≈ 1.4 × 10<sup>-45</sup></code>.</p>
<h3>Tabela de referência rápida: padrões especiais IEEE-754</h3>
<table class="data-table">
  <thead>
    <tr><th>Padrão</th><th>Expoente (exp)</th><th>Mantissa (F)</th><th>Exemplo hex</th><th>Significado</th></tr>
  </thead>
  <tbody>
    <tr><td>+0 / -0</td><td class="mono">0x00</td><td class="mono">0</td><td class="mono">0x00000000 / 0x80000000</td><td>Zero com sinal</td></tr>
    <tr><td>Subnormal</td><td class="mono">0x00</td><td class="mono">≠ 0</td><td class="mono">0x00000001</td><td>Valor mínimo (~1.4e-45)</td></tr>
    <tr><td>Normal</td><td class="mono">0x01–0xFE</td><td>qualquer</td><td class="mono">0x3F800000 (1.0)</td><td>Float normalizado padrão</td></tr>
    <tr><td>+Inf / -Inf</td><td class="mono">0xFF</td><td class="mono">0</td><td class="mono">0x7F800000 / 0xFF800000</td><td>Overflow acima de ~3.4e38</td></tr>
    <tr><td>NaN</td><td class="mono">0xFF</td><td class="mono">≠ 0</td><td class="mono">0x7FC00000</td><td>Operação indefinida (0/0, √-1)</td></tr>
  </tbody>
</table>
<h3>Cuidado com o cancelamento catastrófico</h3>
<p>Outro efeito clássico da mantissa finita de 23 bits é o <strong>cancelamento catastrófico</strong>: subtrair dois números muito próximos (ex.: <code>1.0000002 - 1.0000001</code>) anula os dígitos mais significativos exatos e amplia o ruído de arredondamento nos bits finais. Experimente digitar <code>16777216</code> (<code>2<sup>24</sup></code>) e depois <code>16777217</code> no inspetor acima: a partir desse limiar, o espaçamento entre floats consecutivos chega a <code>1.0</code>, fazendo <code>16777216 + 1 === 16777216</code> em precisão simples!</p>`,
        },
      ],
      faqs: [
        {
          q: "Por que existem +0 e -0 no padrão IEEE-754?",
          a: "Como o bit de sinal é independente dos demais campos, zerar expoente e mantissa mantém S=0 ou S=1. O padrão exige que +0 == -0 seja verdadeiro, mas preserva o sinal em operações como 1/+0 (+Infinity) e 1/-0 (-Infinity).",
        },
        {
          q: "Qual é a diferença entre IEEE-754 de 32 bits e 64 bits?",
          a: "Float32 usa 1+8+23 bits (bias 127, ~7 dígitos decimais precisos). Float64 usa 1+11+52 bits (bias 1023, ~15–17 dígitos decimais precisos), reduzindo erros de arredondamento sem eliminá-los para frações como 0.1.",
        },
        {
          q: "O que significa NaN em IEEE-754?",
          a: "NaN (Not a Number) ocorre quando exp=255 e a mantissa não é zero. Representa resultados indefinidos como 0.0/0.0 ou raiz quadrada de negativo, e tem a propriedade única de que NaN === NaN é sempre falso.",
        },
      ],
    },
    en: {
      title: "IEEE-754 Explained: Sign, Exponent, Mantissa, and Why 0.1 + 0.2 ≠ 0.3",
      description:
        "Practical guide to 32-bit IEEE-754 floating point: step-by-step conversions of -12.75 and 0.1, bias-127 exponent, implicit leading bit, subnormals, Infinity, and NaN.",
      badge: "Binary & IEEE-754",
      intro:
        "Every developer eventually hits 0.1 + 0.2 === 0.30000000000000004 in JavaScript, Python, or C. It is not a language bug — it is a direct mathematical consequence of storing decimal fractions inside binary IEEE-754 hardware.",
      sections: [
        {
          heading: "The three fields of a 32-bit IEEE-754 float",
          html: `<p>The <strong>IEEE-754 binary32</strong> standard (<code>float</code> in C/Java, mirrored in our inspector) packs an approximate real value into 32 bits:</p>
<table class="data-table">
  <thead>
    <tr><th>Field</th><th>Bit range</th><th>Width</th><th>Mathematical role</th></tr>
  </thead>
  <tbody>
    <tr><td>Sign (S)</td><td class="mono">bit 31</td><td>1 bit</td><td><code>0</code> = positive, <code>1</code> = negative (<code>(-1)^S</code>)</td></tr>
    <tr><td>Exponent (exp)</td><td class="mono">bits 30–23</td><td>8 bits</td><td>Biased exponent: <code>E = exp - 127</code></td></tr>
    <tr><td>Mantissa / Fraction (F)</td><td class="mono">bits 22–0</td><td>23 bits</td><td>Fractional bits after the implicit leading <code>1.</code></td></tr>
  </tbody>
</table>
<p>Why use a <strong>bias of 127</strong> instead of two's complement? Biased exponents keep positive floating-point encodings sorted in the exact same order as 32-bit unsigned integers, allowing fast hardware comparison.</p>`,
        },
        {
          heading: "Example 1: why -12.75 is exact (0xC14C0000)",
          html: `<p>Fractions whose denominators are powers of two (<code>0.5</code>, <code>0.25</code>, <code>0.75</code>, <code>0.125</code>) terminate cleanly in binary. Trace <code>-12.75</code>:</p>
<ol>
  <li><code>S = 1</code> (negative).</li>
  <li>Integer part: <code>12 = 8 + 4 = 1100<sub>2</sub></code>. Fraction: <code>0.75 = 1/2 + 1/4 = .11<sub>2</sub></code>.</li>
  <li>Binary value: <code>1100.11<sub>2</sub> = 1.10011<sub>2</sub> × 2<sup>3</sup></code>.</li>
  <li>Biased exponent: <code>exp = 3 + 127 = 130 = 10000010<sub>2</sub></code>.</li>
  <li>Mantissa (23 bits): <code>10011000000000000000000</code>.</li>
  <li>Concatenated: <code>1100 0001 0100 1100 0000 0000 0000 0000<sub>2</sub> = 0xC14C0000</code>.</li>
</ol>
<p>Zero rounding loss: decoding <code>0xC14C0000</code> returns exactly <code>-12.75</code>.</p>`,
          adAfter: true,
        },
        {
          heading: "Example 2: the exact origin of 0.1 + 0.2 ≠ 0.3",
          html: `<p>Just as <code>1/3 = 0.3333…</code> repeats forever in base 10, <code>1/10 = 0.1</code> repeats forever in base 2 because <code>10 = 2 × 5</code> contains the prime factor <code>5</code>:</p>
<p><code>0.1<sub>10</sub> = 0.00011001100110011001100110011…<sub>2</sub></code></p>
<p>Normalized: <code>1.100110011001100110011001100… × 2<sup>-4</sup></code>. With only 23 stored fraction bits, IEEE-754 applies <em>round-to-nearest-even</em>:</p>
<ul>
  <li><code>0.1</code> in float32 → <code>0x3DCCCCCD</code> (<code>exp = 123</code>, <code>E = -4</code>) ≈ <code>0.10000000149011612</code>.</li>
  <li><code>0.2</code> in float32 → <code>0x3E4CCCCD</code> (<code>exp = 124</code>, <code>E = -3</code>) ≈ <code>0.20000000298023224</code>.</li>
  <li>In float64 (JavaScript's <code>Number</code>), the exact same rounding occurs around <code>10<sup>-17</sup></code>, giving <code>0.30000000000000004</code>.</li>
</ul>
<h3>Practical engineering habits</h3>
<p>Never test computed floats with strict equality (<code>a === b</code>). Use an epsilon tolerance (<code>Math.abs(a - b) &lt; 1e-6</code>) for geometry or physics, and store money as integer minor units (cents) or decimal types.</p>`,
        },
        {
          heading: "Precision vs. range: why subnormal numbers exist",
          html: `<p>The smallest positive normal float32 is <code>1.0 × 2<sup>-126</sup> ≈ 1.175 × 10<sup>-38</sup></code>. Without subnormals (<code>exp = 0, F ≠ 0</code>), values would snap abruptly to zero, breaking the invariant that <code>x - y === 0</code> implies <code>x === y</code>. Subnormals drop the implicit <code>1.</code> (<code>0.F × 2<sup>-126</sup></code>), offering <em>gradual underflow</em> down to <code>2<sup>-149</sup> ≈ 1.4 × 10<sup>-45</sup></code>.</p>
<h3>Quick reference for IEEE-754 special bit patterns</h3>
<table class="data-table">
  <thead>
    <tr><th>Pattern</th><th>Exponent (exp)</th><th>Mantissa (F)</th><th>Example hex</th><th>Meaning</th></tr>
  </thead>
  <tbody>
    <tr><td>+0 / -0</td><td class="mono">0x00</td><td class="mono">0</td><td class="mono">0x00000000 / 0x80000000</td><td>Signed zero</td></tr>
    <tr><td>Subnormal</td><td class="mono">0x00</td><td class="mono">≠ 0</td><td class="mono">0x00000001</td><td>Tiny value near zero (~1.4e-45)</td></tr>
    <tr><td>Normal</td><td class="mono">0x01–0xFE</td><td>any</td><td class="mono">0x3F800000 (1.0)</td><td>Standard normalized float</td></tr>
    <tr><td>+Inf / -Inf</td><td class="mono">0xFF</td><td class="mono">0</td><td class="mono">0x7F800000 / 0xFF800000</td><td>Overflow beyond ~3.4e38</td></tr>
    <tr><td>NaN</td><td class="mono">0xFF</td><td class="mono">≠ 0</td><td class="mono">0x7FC00000</td><td>Invalid op (0/0, √-1)</td></tr>
  </tbody>
</table>
<h3>Watch out for catastrophic cancellation</h3>
<p>Another subtle consequence of finite 23-bit mantissas is <strong>catastrophic cancellation</strong>: subtracting two nearly equal floats (for example, <code>1.0000002 - 1.0000001</code>) cancels out the high-order accurate digits and magnifies the low-order rounding error into dominating noise. In scientific computing, rearranging formulas (such as rationalizing a numerator or computing variance with Welford's online algorithm) avoids losing significant digits. Inside the MIC-1 Web Studio inspector, try typing <code>16777216</code> (<code>2<sup>24</sup></code>) and then <code>16777217</code> to see how float32 spacing reaches <code>1.0</code> — beyond that threshold, adding <code>1</code> to a float32 literally leaves the number unchanged!</p>`,
        },
      ],
      faqs: [
        {
          q: "Why does IEEE-754 have both +0 and -0?",
          a: "Because the sign bit is independent of exponent and mantissa. The standard guarantees +0 == -0 evaluates true, yet keeps the sign to distinguish limits like 1/+0 (+Infinity) from 1/-0 (-Infinity).",
        },
        {
          q: "How does 32-bit float differ from 64-bit double?",
          a: "Float32 uses 1+8+23 bits (bias 127, ~7 decimal digits). Float64 uses 1+11+52 bits (bias 1023, ~15–17 decimal digits), shrinking rounding noise without removing it for fractions like 0.1.",
        },
        {
          q: "What does NaN mean in IEEE-754?",
          a: "NaN (Not a Number) uses exp=255 with a non-zero mantissa. It represents undefined results such as 0.0/0.0 or sqrt(-1) and uniquely satisfies NaN === NaN === false.",
        },
      ],
    },
  },
];

export const TOOL_GUIDES = {
  mic1: {
    pt: {
      title: "Guia rápido do Simulador MIC-1 / MAC-1",
      html: `<p>Use o editor para escrever ou carregar exemplos em Assembly <strong>MAC-1</strong> (23 instruções padrão, <code>HALT</code> e diretivas <code>ORG</code>, <code>EQU</code>, <code>DATA</code>, <code>.BLOCK</code>). Clique em <strong>Subciclo (F7)</strong> para observar cada fase do relógio no esquemático SVG, <strong>Micro (F8)</strong> para executar uma microinstrução inteira da ROM, ou <strong>Executar (F9)</strong> até <code>HALT</code> ou um breakpoint.</p>
<ul>
  <li><strong>Breakpoints acessíveis:</strong> clique nos marcadores <code>●</code> na Listagem Montada (por <code>PC</code>) ou na aba ROM (por <code>MPC</code>).</li>
  <li><strong>Decodificador MIR:</strong> inspecione os 13 campos de controle (<code>AMUX</code>, <code>COND</code>, <code>ALU</code>, <code>SH</code>, <code>MBR</code>, <code>MAR</code>, <code>RD</code>, <code>WR</code>, <code>ENC</code>, <code>C</code>, <code>B</code>, <code>A</code>, <code>ADDR</code>) na aba Registradores.</li>
  <li><strong>Compartilhamento 100% local:</strong> o botão <strong>Compartilhar</strong> salva código e configuração de cache no fragmento <code>#</code> da URL sem enviar dados a servidores.</li>
</ul>`,
      faqs: [
        {
          q: "Por que o CPI efetivo sobe quando ocorrem misses na cache L1?",
          a: "Cada miss adiciona ciclos de espera (stalls) iguais à penalidade configurada (mais eventual write-back de linha suja), aumentando os ciclos totais por macroinstrução.",
        },
        {
          q: "Meus programas Assembly ficam salvos em algum servidor?",
          a: "Não. Tudo roda localmente no navegador; o código persiste apenas no localStorage do seu dispositivo e no hash # da URL quando você compartilha.",
        },
      ],
    },
    en: {
      title: "Quick Guide: MIC-1 / MAC-1 Simulator",
      html: `<p>Write or load <strong>MAC-1</strong> assembly (23 standard instructions, <code>HALT</code>, and directives <code>ORG</code>, <code>EQU</code>, <code>DATA</code>, <code>.BLOCK</code>). Step with <strong>Subcycle (F7)</strong> to animate every clock phase on the SVG schematic, <strong>Micro (F8)</strong> for one ROM microinstruction, or <strong>Run (F9)</strong> until <code>HALT</code> or a breakpoint.</p>
<ul>
  <li><strong>Keyboard-accessible breakpoints:</strong> click the <code>●</code> toggle inside the Assembled Listing (<code>PC</code>) or Control ROM tab (<code>MPC</code>).</li>
  <li><strong>MIR Decoder:</strong> inspect all 13 control signals (<code>AMUX</code>, <code>COND</code>, <code>ALU</code>, <code>SH</code>, <code>MBR</code>, <code>MAR</code>, <code>RD</code>, <code>WR</code>, <code>ENC</code>, <code>C</code>, <code>B</code>, <code>A</code>, <code>ADDR</code>) under the Registers tab.</li>
  <li><strong>100% local sharing:</strong> <strong>Share</strong> encodes both your code and cache settings inside the URL <code>#</code> fragment — nothing hits a server.</li>
</ul>`,
      faqs: [
        {
          q: "Why does effective CPI rise when L1 cache misses occur?",
          a: "Every miss adds stall cycles equal to the configured penalty (plus any dirty write-back penalty), raising total cycles per macroinstruction.",
        },
        {
          q: "Is my assembly code uploaded to a server?",
          a: "No. Everything runs client-side in your browser; code stays inside localStorage or inside the URL # fragment when shared.",
        },
      ],
    },
  },
  cacheLab: {
    pt: {
      title: "Guia rápido do Laboratório de Cache L1",
      html: `<p>Cole ou escolha um trace de endereços (uma operação por linha: <code>R 0x010</code>, <code>W 24 99</code> ou apenas <code>0x004</code> para leitura implícita). Ajuste mapeamento, conjuntos, palavras por bloco, substituição (<code>LRU/FIFO/Random</code>), escrita (<code>Write-Through/Write-Back</code>), alocação (<code>Write-Allocate/No-Write-Allocate</code>) e penalidade.</p>
<ul>
  <li><strong>3Cs em O(1):</strong> os misses são classificados automaticamente em Compulsório, Capacidade e Conflito.</li>
  <li><strong>Comparar 6 Cenários:</strong> roda exatamente o mesmo trace em 6 arquiteturas clássicas com barras proporcionais de <strong>Ciclos Totais</strong> e <strong>Tráfego RAM</strong>.</li>
</ul>`,
      faqs: [
        {
          q: "Como observar thrashing em segundos?",
          a: "Escolha o preset de thrashing (acessos alternados com mesmo índice em mapeamento direto) e clique em Comparar 6 Cenários para ver os conflitos desaparecerem em 2-way e Totalmente Associativa.",
        },
        {
          q: "Qual faixa de endereços o Lab de Cache aceita?",
          a: "O espaço de 12 bits da MIC-1: inteiros de 0 a 4095 (0x000 a 0xFFF), em decimal, hex (0x), binário (0b) ou octal (0o).",
        },
      ],
    },
    en: {
      title: "Quick Guide: L1 Cache Lab",
      html: `<p>Pick a preset or paste one memory access per line (<code>R 0x010</code>, <code>W 24 99</code>, or bare <code>0x004</code> for read). Tune mapping, sets, words per block, replacement (<code>LRU/FIFO/Random</code>), write policy (<code>Write-Through/Write-Back</code>), allocation (<code>Write-Allocate/No-Write-Allocate</code>), and miss penalty.</p>
<ul>
  <li><strong>O(1) 3Cs classification:</strong> misses are grouped automatically into Compulsory, Capacity, and Conflict.</li>
  <li><strong>Compare 6 Scenarios:</strong> runs the exact same trace across 6 classic configurations with proportional bars for <strong>Total Cycles</strong> and <strong>RAM Traffic</strong>.</li>
</ul>`,
      faqs: [
        {
          q: "How can I see conflict thrashing immediately?",
          a: "Select the thrashing preset (alternating same-index addresses on direct-mapped cache) and click Compare 6 Scenarios to watch conflict misses vanish in 2-way and Fully Associative caches.",
        },
        {
          q: "What address range does the Cache Lab accept?",
          a: "MIC-1's 12-bit address space: integers 0–4095 (0x000–0xFFF) in decimal, hex (0x), binary (0b), or octal (0o).",
        },
      ],
    },
  },
  converter: {
    pt: {
      title: "Guia rápido do Conversor 16-bit, ULA e IEEE-754",
      html: `<p>Os quatro campos numéricos (<code>S16</code>, <code>U16</code>, <code>Hex</code> e <code>Octal</code>) e os 16 botões clicáveis de bit permanecem sincronizados em tempo real, exibindo o passo a passo do complemento de 2. Abaixo, teste a <strong>ULA 16-bit</strong> (flags <code>N, Z, C, V</code>) e o <strong>Inspetor IEEE-754 de 32 bits</strong> (aceita decimal, <code>Infinity</code>, <code>NaN</code>, 32 bits binários ou hex <code>0x...</code>).</p>`,
      faqs: [
        {
          q: "Por que o bit 15 aparece destacado?",
          a: "Em complemento de 2 (16 bits), o bit 15 é o MSB (bit de sinal, peso -32768). Quando vale 1, o número S16 é negativo.",
        },
        {
          q: "Posso colar um valor hexadecimal no inspetor IEEE-754?",
          a: "Sim. O campo de 32 bits aceita tanto uma sequência de 32 dígitos 0/1 quanto hexadecimal como 0xC14C0000 (-12.75).",
        },
      ],
    },
    en: {
      title: "Quick Guide: 16-bit, ALU & IEEE-754 Converter",
      html: `<p>The four numeric inputs (<code>S16</code>, <code>U16</code>, <code>Hex</code>, <code>Octal</code>) and 16 clickable bit buttons stay synced live alongside the two's complement walkthrough. Below, test the <strong>16-bit ALU</strong> (<code>N, Z, C, V</code> flags) and the <strong>32-bit IEEE-754 Inspector</strong> (accepts decimals, <code>Infinity</code>, <code>NaN</code>, 32 binary bits, or hex <code>0x...</code>).</p>`,
      faqs: [
        {
          q: "Why is bit 15 visually highlighted?",
          a: "In 16-bit two's complement, bit 15 is the MSB sign bit (weight -32,768). Whenever bit 15 is 1, the signed S16 value is negative.",
        },
        {
          q: "Can I paste a hex word into the IEEE-754 inspector?",
          a: "Yes. The 32-bit field accepts both 32 binary digits (0/1) and hex strings such as 0xC14C0000 (-12.75).",
        },
      ],
    },
  },
};
