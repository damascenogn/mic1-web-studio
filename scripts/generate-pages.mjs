#!/usr/bin/env node
/**
 * Deterministic static multi-page HTML & sitemap generator for MIC-1 Web Studio.
 * Generates 6 dedicated tool pages (PT + EN), 6 legal/editorial pages (PT + EN),
 * and sitemap.xml with xhtml:link hreflang alternates. Zero external dependencies.
 *
 * Usage: node scripts/generate-pages.mjs
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

const SITE_URL = "https://damascenogn.github.io/mic1-web-studio";
const OG_IMAGE = `${SITE_URL}/assets/og-image.png`;
const LASTMOD = "2026-12-27";
const CONTACT_EMAIL = "contato@SEU-DOMINIO.com";
const REPO_URL = "https://github.com/damascenogn/mic1-web-studio";
const CSP_CONTENT =
  "default-src 'self'; script-src 'self' https://pagead2.googlesyndication.com https://media.ethicalads.io; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https:; frame-src https://googleads.g.doubleclick.net https://tpc.googlesyndication.com; object-src 'none'; base-uri 'self';";

const FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Space+Grotesk:wght@400;500;600;700&display=swap";

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function safeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replaceAll("<", "\\u003c");
}

function writeOut(relPath, content) {
  const full = resolve(ROOT, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, "utf8");
  console.log(`generated: ${relPath}`);
}

/* ==========================================================================
   Localized Raw HTML Copy (for immediate SSR-grade rendering & SEO)
   ========================================================================== */

const UI_TEXT = {
  pt: {
    htmlLang: "pt-BR",
    ogLocale: "pt_BR",
    ogAltLocale: "en_US",
    skipMain: "Ir para o conteúdo principal",
    appTitle: "MIC-1 Web Studio",
    appSubtitle: "Simulador interativo MIC-1 / MAC-1, Laboratório de Cache L1 e Conversor 16-bit / IEEE-754",
    navAria: "Ferramentas do estúdio",
    navMic1: "Simulador MIC-1",
    navCacheLab: "Lab de Cache",
    navConverter: "Conversor 16-bit",
    btnLang: "EN",
    btnLangTitle: "Alternar idioma (Português / English)",
    btnShare: "Compartilhar",
    btnShareTitle: "Copiar link com o código MAC-1 atual",
    btnPrint: "Relatório PDF",
    btnPrintTitle: "Imprimir relatório da sessão",
    noscript:
      "O MIC-1 Web Studio requer JavaScript habilitado para executar o simulador, o laboratório de cache e o conversor no seu navegador. O guia didático abaixo continua acessível sem JavaScript.",
    printTitle: "Relatório de Laboratório — MIC-1 Web Studio",
    printSubtitle: "Execução 100% client-side · Microarquitetura MIC-1 / MAC-1, Cache L1 e Aritmética 16-bit",
    ctrlGroupAria: "Controles de execução",
    ctrlSubcycle: "Subciclo",
    ctrlSubcycleTitle: "Avançar 1 subciclo da microinstrução (F7)",
    ctrlMicro: "Micro",
    ctrlMicroTitle: "Executar 1 microinstrução completa (F8)",
    ctrlMacro: "Macro",
    ctrlMacroTitle: "Executar 1 instrução MAC-1 completa",
    ctrlRun: "Executar",
    ctrlRunTitle: "Executar até HALT, breakpoint ou limite (F9)",
    ctrlUndo: "Desfazer",
    ctrlUndoTitle: "Voltar ao passo anterior (Ctrl+Z)",
    ctrlReset: "Resetar",
    ctrlResetTitle: "Reiniciar CPU mantendo o programa montado",
    ctrlPlay: "Play",
    ctrlPlayTitle: "Execução animada contínua",
    ctrlMode: "Modo",
    ctrlModeSub: "Subciclo",
    ctrlModeMicro: "Micro",
    ctrlModeMacro: "Macro",
    playModeAria: "Modo de reprodução",
    ctrlSpeed: "Velocidade",
    playSpeedAria: "Velocidade da animação",
    kpiMicro: "Micro",
    kpiStalls: "Stalls",
    kpiMacros: "Macros",
    statusReady: "Pronto",
    viewMic1Aria: "Simulador MIC-1 / MAC-1",
    viewCacheLabAria: "Laboratório de Cache L1",
    viewConverterAria: "Conversor 16-bit e IEEE-754",
    svgTitle: "Esquemático interativo do caminho de dados, hierarquia de memória cache L1 e unidade de controle da MIC-1",
    svgZoneDatapath: "Caminho de Dados (Datapath · 16 bits)",
    svgZoneMemory: "Hierarquia de Memória (L1 & RAM 4K×16)",
    svgZoneControl: "Unidade de Controle (Microprograma 256×32)",
    svgZoneLegend: "Legenda do Esquemático",
    svgLegendActive: "Ativo no subciclo",
    svgLegendHit: "Cache HIT",
    svgLegendMiss: "Cache MISS",
    svgLegendCtrl: "Controle",
    svgLegendShortcuts: "Atalhos: Ctrl+Enter Montar · F7 Subciclo · F8 Micro · F9 Executar · Ctrl+Z Desfazer",
    svgBusA: "BUS A",
    svgBusB: "B",
    svgBusC: "BUS C (escrita)",
    svgBusAddr: "ADDR",
    svgRegBank: "Banco de Registradores",
    svgAlu: "ULA (16 bits)",
    svgShifter: "Deslocador",
    svgIcache: "I-Cache (L1 Instruções)",
    svgDcache: "D-Cache (L1 Dados)",
    svgRam: "RAM Principal",
    svgRamSize: "4096 × 16 bits",
    svgRamInit: "RAM: 0 pal.",
    svgSeq: "Lógica Seq.",
    svgSeqInit: "Próx.: S1",
    svgInc: "Inc (+1)",
    svgRom: "ROM de Controle (256 × 32 bits)",
    svgShInit: "NO → 0x0000",
    phaseAria: "Fases do relógio de 4 subciclos",
    phase1Label: "Subciclo 1",
    phase1Name: "Carga MIR",
    phase2Label: "Subciclo 2",
    phase2Name: "Leitura A/B → Latch",
    phase3Label: "Subciclo 3",
    phase3Name: "ULA / Shift / Mem",
    phase4Label: "Subciclo 4",
    phase4Name: "Bus C & Próx. MPC",
    traceReadyTitle: "Pronto para iniciar",
    traceReadyDesc: "Clique em Subciclo (F7), Micro (F8) ou Play para acompanhar cada fase do ciclo de clock.",
    tabsAria: "Painéis de inspeção",
    tabAssembler: "Montador",
    tabRegs: "Registradores",
    tabCaches: "Caches L1",
    tabMem: "Memória",
    tabRom: "ROM",
    tabHist: "Histórico",
    editorExample: "Exemplo",
    editorAssemble: "Montar",
    editorAssembleTitle: "Montar código MAC-1 e carregar na memória (Ctrl+Enter)",
    editorAria: "Código Assembly MAC-1",
    editorPlaceholder: "Digite código Assembly MAC-1 aqui...",
    msgWaitingAssemble: "Aguardando montagem.",
    listingTitle: "Listagem Montada",
    clearBps: "Limpar BPs",
    colAddr: "End.",
    colHex: "Hex",
    colSource: "Assembly",
    mirTitle: "Decodificador MIR (32 bits)",
    colReg: "Reg",
    colBin: "Binário",
    cacheMode: "Mapeamento",
    cacheModeDirect: "Direto (1-way)",
    cacheModeAssoc2: "Assoc. 2-way",
    cacheModeAssoc4: "Assoc. 4-way",
    cacheModeFa4: "Total Assoc. (4)",
    cacheModeFa8: "Total Assoc. (8)",
    cacheSets: "Conjuntos",
    cacheBlock: "Bloco (pal.)",
    cacheBlockLong: "Palavras / Bloco",
    cacheRepl: "Substituição",
    cacheWrite: "Escrita",
    cacheWriteWt: "Write-Through",
    cacheWriteWb: "Write-Back",
    cacheAlloc: "Alocação",
    cacheAllocWa: "Write-Allocate",
    cacheAllocNwa: "No-Write-Allocate",
    cachePenalty: "Penalidade",
    pen0: "0 ciclos",
    pen2: "2 ciclos",
    pen4: "4 ciclos",
    pen8: "8 ciclos",
    pen12: "12 ciclos",
    cacheApply: "Aplicar Cache",
    cacheFlush: "Flush D-Cache",
    kpiDirty: "Sujas",
    kpiAmat: "AMAT",
    kpiRam: "RAM",
    kpi3cs: "3Cs",
    waitingAccess: "Aguardando primeiro acesso à cache",
    noAccess: "Sem acesso",
    icache: "I-Cache (Instruções)",
    dcache: "D-Cache (Dados)",
    colSet: "Conj.",
    colWay: "Via",
    colWords: "Palavras",
    colMeta: "Meta",
    cmpTitle: "Comparativo de Arquiteturas de Cache",
    cmpBtn: "Comparar 6 Cenários",
    cmpConfig: "Cenário",
    cmpHitRate: "Hit Rate",
    cmpMisses: "Misses",
    cmpStalls: "Stalls",
    cmpCycles: "Ciclos",
    cmpRam: "RAM",
    memTitle: "Memória Principal (4096 × 16 bits)",
    memFilter: "Filtrar endereço, rótulo ou instrução...",
    memFilterAria: "Filtrar memória principal",
    colLabel: "Rótulo",
    colDisasm: "Desmontado",
    romTitle: "Memória de Controle (ROM 256 × 32 bits)",
    colMicro: "Microinstrução",
    colComment: "Comentário",
    histFilter: "Filtrar ciclo, PC, microinstrução ou cache...",
    histFilterAria: "Filtrar histórico",
    exportCsv: "Exportar CSV",
    exportJson: "Exportar JSON",
    colCycle: "Ciclo",
    colCache: "Cache",
    labTitle: "Laboratório Independente de Cache",
    labSubtitle: "Teste traces manuais de endereços (R/W) em diferentes geometrias e políticas.",
    labRun: "Simular Trace",
    labFlush: "Limpar / Resetar",
    labPreset: "Trace de exemplo",
    labTraceLabel: "Trace de endereços (ex.: R 0x010 ou W 24)",
    labTableTitle: "Estado Final da Cache",
    labEventsTitle: "Eventos de Acesso",
    labColOp: "Op",
    labColResult: "Resultado",
    labCol3c: "Tipo 3C",
    labColDetail: "Detalhes",
    convTitle: "Conversor 16-bit & Complemento de 2",
    convSubtitle: "Representação em complemento de 2, manipulação direta de bits e operações de ULA.",
    convDec: "Decimal (S16: -32768 a 32767)",
    convU16: "Sem sinal (U16: 0 a 65535)",
    convHex: "Hexadecimal",
    convOct: "Octal",
    convBitsTitle: "Bits (15 → 0) — clique para inverter",
    convOnes: "Complemento de 1",
    convTwos: "Complemento de 2 (-x)",
    convTwosSteps: "Passo a passo do Complemento de 2",
    aluTitle: "Simulador de ULA 16-bit",
    aluA: "Operando A (S16)",
    aluB: "Operando B (S16)",
    aluOp: "Operação",
    aluOpAdd: "ADD (A + B)",
    aluOpSub: "SUB (A − B)",
    aluOpAnd: "AND (A & B)",
    aluOpOr: "OR (A | B)",
    aluOpXor: "XOR (A ^ B)",
    aluOpNotA: "NOT (~A)",
    aluOpShl: "SHL (A << 1)",
    aluOpSar: "SAR (A >> 1 aritm.)",
    aluOpShr: "SHR (A >>> 1 lógico)",
    aluResult: "Resultado (S16 / U16)",
    aluFlags: "Flags (N / Z / C / V)",
    ieeeTitle: "Inspetor IEEE-754 (32-bit)",
    ieeeValue: "Valor decimal",
    ieeeBits: "32 bits (binário ou hex)",
    ieeeVisualAria: "Visualização de sinal, expoente e mantissa IEEE-754",
    ieeeSign: "Sinal (1 bit)",
    ieeeExp: "Expoente (8 bits)",
    ieeeMantissa: "Mantissa (23 bits)",
    ieeeHex: "Hexadecimal",
    ieeeClass: "Classificação",
    ieeeFormula: "Fórmula decodificada",
    adLabel: "Publicidade",
    consentAria: "Preferências de cookies",
    footerDisclaimer: "Projeto educacional independente — não afiliado a Andrew S. Tanenbaum ou Pearson Education.",
    footerPrivacy: "100% client-side — seus programas ficam apenas no seu navegador.",
    footerToolsAria: "Páginas das ferramentas",
    footerLinksAria: "Links institucionais",
    footerAbout: "Sobre",
    footerPrivacyLink: "Privacidade",
    footerTerms: "Termos",
    footerBackToSim: "Voltar ao Simulador",
    altLangLabel: "English",
  },
  en: {
    htmlLang: "en",
    ogLocale: "en_US",
    ogAltLocale: "pt_BR",
    skipMain: "Skip to main content",
    appTitle: "MIC-1 Web Studio",
    appSubtitle: "Interactive MIC-1 / MAC-1 simulator, L1 Cache Lab, and 16-bit / IEEE-754 Converter",
    navAria: "Studio tools",
    navMic1: "MIC-1 Simulator",
    navCacheLab: "Cache Lab",
    navConverter: "16-bit Converter",
    btnLang: "PT",
    btnLangTitle: "Switch language (English / Português)",
    btnShare: "Share",
    btnShareTitle: "Copy link with current MAC-1 code",
    btnPrint: "PDF Report",
    btnPrintTitle: "Print session report",
    noscript:
      "MIC-1 Web Studio requires JavaScript enabled to run the simulator, cache lab, and converter in your browser. The study guide below remains readable without JavaScript.",
    printTitle: "Lab Report — MIC-1 Web Studio",
    printSubtitle: "100% client-side execution · MIC-1 / MAC-1 Microarchitecture, L1 Cache & 16-bit Arithmetic",
    ctrlGroupAria: "Execution controls",
    ctrlSubcycle: "Subcycle",
    ctrlSubcycleTitle: "Step 1 microinstruction subcycle (F7)",
    ctrlMicro: "Micro",
    ctrlMicroTitle: "Execute 1 full microinstruction (F8)",
    ctrlMacro: "Macro",
    ctrlMacroTitle: "Execute 1 full MAC-1 instruction",
    ctrlRun: "Run",
    ctrlRunTitle: "Run until HALT, breakpoint, or limit (F9)",
    ctrlUndo: "Undo",
    ctrlUndoTitle: "Undo last step (Ctrl+Z)",
    ctrlReset: "Reset",
    ctrlResetTitle: "Reset CPU keeping assembled program",
    ctrlPlay: "Play",
    ctrlPlayTitle: "Continuous animated execution",
    ctrlMode: "Mode",
    ctrlModeSub: "Subcycle",
    ctrlModeMicro: "Micro",
    ctrlModeMacro: "Macro",
    playModeAria: "Playback mode",
    ctrlSpeed: "Speed",
    playSpeedAria: "Animation speed",
    kpiMicro: "Micro",
    kpiStalls: "Stalls",
    kpiMacros: "Macros",
    statusReady: "Ready",
    viewMic1Aria: "MIC-1 / MAC-1 Simulator",
    viewCacheLabAria: "L1 Cache Lab",
    viewConverterAria: "16-bit & IEEE-754 Converter",
    svgTitle: "Interactive schematic of the MIC-1 datapath, L1 cache memory hierarchy, and control unit",
    svgZoneDatapath: "Datapath (16-bit)",
    svgZoneMemory: "Memory Hierarchy (L1 & RAM 4K×16)",
    svgZoneControl: "Control Unit (Control Store 256×32)",
    svgZoneLegend: "Schematic Legend",
    svgLegendActive: "Active in subcycle",
    svgLegendHit: "Cache HIT",
    svgLegendMiss: "Cache MISS",
    svgLegendCtrl: "Control",
    svgLegendShortcuts: "Shortcuts: Ctrl+Enter Assemble · F7 Subcycle · F8 Micro · F9 Run · Ctrl+Z Undo",
    svgBusA: "BUS A",
    svgBusB: "B",
    svgBusC: "BUS C (write)",
    svgBusAddr: "ADDR",
    svgRegBank: "Register Bank",
    svgAlu: "ALU (16-bit)",
    svgShifter: "Shifter",
    svgIcache: "I-Cache (L1 Instructions)",
    svgDcache: "D-Cache (L1 Data)",
    svgRam: "Main RAM",
    svgRamSize: "4096 × 16 bits",
    svgRamInit: "RAM: 0 w",
    svgSeq: "Seq. Logic",
    svgSeqInit: "Next: S1",
    svgInc: "Inc (+1)",
    svgRom: "Control Store ROM (256 × 32 bits)",
    svgShInit: "NO → 0x0000",
    phaseAria: "4-subcycle clock phases",
    phase1Label: "Subcycle 1",
    phase1Name: "Load MIR",
    phase2Label: "Subcycle 2",
    phase2Name: "Read A/B → Latch",
    phase3Label: "Subcycle 3",
    phase3Name: "ALU / Shift / Mem",
    phase4Label: "Subcycle 4",
    phase4Name: "Bus C & Next MPC",
    traceReadyTitle: "Ready to start",
    traceReadyDesc: "Click Subcycle (F7), Micro (F8), or Play to trace each clock phase step by step.",
    tabsAria: "Inspector panels",
    tabAssembler: "Assembler",
    tabRegs: "Registers",
    tabCaches: "L1 Caches",
    tabMem: "Memory",
    tabRom: "ROM",
    tabHist: "History",
    editorExample: "Example",
    editorAssemble: "Assemble",
    editorAssembleTitle: "Assemble MAC-1 code and load into memory (Ctrl+Enter)",
    editorAria: "MAC-1 Assembly source code",
    editorPlaceholder: "Write MAC-1 Assembly code here...",
    msgWaitingAssemble: "Waiting to assemble.",
    listingTitle: "Assembled Listing",
    clearBps: "Clear BPs",
    colAddr: "Addr",
    colHex: "Hex",
    colSource: "Assembly",
    mirTitle: "MIR Decoder (32-bit)",
    colReg: "Reg",
    colBin: "Binary",
    cacheMode: "Mapping",
    cacheModeDirect: "Direct (1-way)",
    cacheModeAssoc2: "2-Way Assoc.",
    cacheModeAssoc4: "4-Way Assoc.",
    cacheModeFa4: "Full Assoc. (4)",
    cacheModeFa8: "Full Assoc. (8)",
    cacheSets: "Sets",
    cacheBlock: "Block (w)",
    cacheBlockLong: "Words / Block",
    cacheRepl: "Replacement",
    cacheWrite: "Write Policy",
    cacheWriteWt: "Write-Through",
    cacheWriteWb: "Write-Back",
    cacheAlloc: "Allocation",
    cacheAllocWa: "Write-Allocate",
    cacheAllocNwa: "No-Write-Allocate",
    cachePenalty: "Miss Penalty",
    pen0: "0 cycles",
    pen2: "2 cycles",
    pen4: "4 cycles",
    pen8: "8 cycles",
    pen12: "12 cycles",
    cacheApply: "Apply Cache",
    cacheFlush: "Flush D-Cache",
    kpiDirty: "Dirty",
    kpiAmat: "AMAT",
    kpiRam: "RAM",
    kpi3cs: "3Cs",
    waitingAccess: "Waiting for first cache access",
    noAccess: "No access",
    icache: "I-Cache (Instructions)",
    dcache: "D-Cache (Data)",
    colSet: "Set",
    colWay: "Way",
    colWords: "Words",
    colMeta: "Meta",
    cmpTitle: "Cache Architecture Comparison",
    cmpBtn: "Compare 6 Scenarios",
    cmpConfig: "Scenario",
    cmpHitRate: "Hit Rate",
    cmpMisses: "Misses",
    cmpStalls: "Stalls",
    cmpCycles: "Cycles",
    cmpRam: "RAM",
    memTitle: "Main Memory (4096 × 16-bit)",
    memFilter: "Filter address, label, or instruction...",
    memFilterAria: "Filter main memory",
    colLabel: "Label",
    colDisasm: "Disassembly",
    romTitle: "Control Store (ROM 256 × 32-bit)",
    colMicro: "Microinstruction",
    colComment: "Comment",
    histFilter: "Filter cycle, PC, microinstruction, or cache...",
    histFilterAria: "Filter history",
    exportCsv: "Export CSV",
    exportJson: "Export JSON",
    colCycle: "Cycle",
    colCache: "Cache",
    labTitle: "Standalone Cache Lab",
    labSubtitle: "Test manual address traces (R/W) across cache geometries and policies.",
    labRun: "Simulate Trace",
    labFlush: "Clear / Reset",
    labPreset: "Sample trace",
    labTraceLabel: "Address trace (e.g. R 0x010 or W 24)",
    labTableTitle: "Final Cache State",
    labEventsTitle: "Access Events",
    labColOp: "Op",
    labColResult: "Result",
    labCol3c: "3C Type",
    labColDetail: "Details",
    convTitle: "16-bit Converter & Two's Complement",
    convSubtitle: "Two's complement representation, clickable bit toggles, and ALU operations.",
    convDec: "Signed Decimal (S16: -32768 to 32767)",
    convU16: "Unsigned (U16: 0 to 65535)",
    convHex: "Hexadecimal",
    convOct: "Octal",
    convBitsTitle: "Bits (15 → 0) — click to toggle",
    convOnes: "One's Complement",
    convTwos: "Two's Complement (-x)",
    convTwosSteps: "Two's Complement Step-by-Step",
    aluTitle: "16-bit ALU Simulator",
    aluA: "Operand A (S16)",
    aluB: "Operand B (S16)",
    aluOp: "Operation",
    aluOpAdd: "ADD (A + B)",
    aluOpSub: "SUB (A − B)",
    aluOpAnd: "AND (A & B)",
    aluOpOr: "OR (A | B)",
    aluOpXor: "XOR (A ^ B)",
    aluOpNotA: "NOT (~A)",
    aluOpShl: "SHL (A << 1)",
    aluOpSar: "SAR (A >> 1 arith.)",
    aluOpShr: "SHR (A >>> 1 logic)",
    aluResult: "Result (S16 / U16)",
    aluFlags: "Flags (N / Z / C / V)",
    ieeeTitle: "IEEE-754 Inspector (32-bit)",
    ieeeValue: "Decimal value",
    ieeeBits: "32 bits (binary or hex)",
    ieeeVisualAria: "IEEE-754 sign, exponent, and mantissa bit visualization",
    ieeeSign: "Sign (1 bit)",
    ieeeExp: "Exponent (8 bits)",
    ieeeMantissa: "Mantissa (23 bits)",
    ieeeHex: "Hexadecimal",
    ieeeClass: "Classification",
    ieeeFormula: "Decoded formula",
    adLabel: "Advertisement",
    consentAria: "Cookie preferences",
    footerDisclaimer: "Independent educational project — not affiliated with Andrew S. Tanenbaum or Pearson Education.",
    footerPrivacy: "100% client-side — your programs stay exclusively in your browser.",
    footerToolsAria: "Tool pages",
    footerLinksAria: "Legal and institutional links",
    footerAbout: "About",
    footerPrivacyLink: "Privacy",
    footerTerms: "Terms",
    footerBackToSim: "Back to Simulator",
    altLangLabel: "Português",
  },
};

/* ==========================================================================
   SEO Metadata & FAQ Definitions (5 real Q&A per language)
   ========================================================================== */

const FAQ_DATA = {
  pt: [
    {
      q: "Qual é a diferença entre microinstrução e macroinstrução na arquitetura MIC-1?",
      a: "Uma macroinstrução é um comando em Assembly MAC-1 (como ADDD X, SUBD Y ou CALL FN). Cada macroinstrução é executada por uma sequência de microinstruções de 32 bits armazenadas na ROM de controle, que acionam diretamente os barramentos A/B/C, o AMUX, a ULA, o deslocador e a hierarquia de memória.",
    },
    {
      q: "Como o simulador calcula o CPI efetivo quando ocorrem misses na cache L1?",
      a: "O CPI base conta apenas as microinstruções executadas por macroinstrução. Quando uma busca na I-Cache ou acesso na D-Cache sofre miss, o simulador adiciona ciclos de stall iguais à penalidade configurada (por exemplo, 4 ou 8 ciclos) para trazer o bloco da RAM, elevando o CPI efetivo proporcionalmente à taxa de falha.",
    },
    {
      q: "Como reduzir misses de conflito mantendo a mesma capacidade total de cache?",
      a: "Aumente a associatividade do mapeamento — por exemplo, passando de mapeamento direto (4 conjuntos × 1 via) para associativo por conjuntos 2-way (2 conjuntos × 2 vias) ou totalmente associativo (1 conjunto × 4 vias). No Lab de Cache, use Comparar 6 Cenários para medir o impacto em AMAT e tráfego de RAM.",
    },
    {
      q: "Quando a política Write-Back supera a política Write-Through?",
      a: "Write-Back tende a gerar menos tráfego na RAM quando o programa escreve repetidamente nos mesmos endereços (contadores de loop, acumuladores ou variáveis locais na pilha), pois as modificações ficam retidas na linha suja (D=1) até a evicção ou um flush explícito.",
    },
    {
      q: "Meus programas Assembly MAC-1 ou traces de cache são enviados para algum servidor?",
      a: "Não. O MIC-1 Web Studio funciona 100% client-side no navegador via JavaScript ES Modules. Preferências e código permanecem no seu localStorage, e o botão Compartilhar grava o programa apenas no fragmento (#) da URL, que não é enviado em requisições HTTP.",
    },
  ],
  en: [
    {
      q: "What is the difference between a microinstruction and a macroinstruction in MIC-1?",
      a: "A macroinstruction is a MAC-1 Assembly command (such as ADDD X, SUBD Y, or CALL FN). Each macroinstruction is implemented by a sequence of 32-bit microinstructions stored in the control store ROM, which directly drive the A/B/C buses, AMUX, ALU, shifter, and memory hierarchy.",
    },
    {
      q: "How does cache miss penalty affect effective CPI in the simulator?",
      a: "Base CPI measures only microinstructions executed per completed macroinstruction. Whenever an I-Cache fetch or D-Cache access misses, the simulator adds stall cycles equal to the configured miss penalty (for example, 4 or 8 cycles) to transfer the block from RAM, increasing effective CPI accordingly.",
    },
    {
      q: "How can conflict misses be eliminated without enlarging the L1 cache?",
      a: "By increasing set associativity—for instance, moving from direct-mapped (4 sets × 1 way) to 2-way set-associative (2 sets × 2 ways) or fully associative (1 set × 4 ways). In Cache Lab, run Compare 6 Scenarios on an alternating trace to inspect the drop in conflict misses and AMAT.",
    },
    {
      q: "When does Write-Back outperform Write-Through?",
      a: "Write-Back cuts RAM traffic whenever code repeatedly updates the same addresses—such as loop counters, accumulators, or local stack variables—because writes accumulate in the dirty cache line (D=1) and reach RAM only on eviction or an explicit flush.",
    },
    {
      q: "Are my MAC-1 Assembly programs or cache traces uploaded to a server?",
      a: "No. MIC-1 Web Studio runs 100% client-side in your browser using vanilla JavaScript ES Modules. Preferences and code stay in localStorage, and the Share button encodes code strictly in the URL hash fragment (#), which is never transmitted to HTTP servers.",
    },
  ],
};

const TOOL_PAGES = [
  {
    file: "index.html",
    urlPath: "/",
    ptPath: "/",
    enPath: "/en/",
    tool: "mic1",
    lang: "pt",
    base: "./",
    title: "MIC-1 Web Studio — Simulador MIC-1 / MAC-1 Online com Cache L1",
    description:
      "Simulador MIC-1 / MAC-1 gratuito e 100% no navegador com caminho de dados SVG animado, ciclo de 4 subciclos, ROM 256×32, breakpoints, cache L1 (I-Cache/D-Cache) e exportação CSV/JSON/PDF.",
    appName: "MIC-1 Web Studio — Simulador MIC-1 / MAC-1",
    keywords:
      "simulador MIC-1, MAC-1 online, arquitetura de computadores, caminho de dados SVG, microarquitetura, Tanenbaum, cache L1, assembly educacional",
  },
  {
    file: "cache-lab/index.html",
    urlPath: "/cache-lab/",
    ptPath: "/cache-lab/",
    enPath: "/en/cache-lab/",
    tool: "cache-lab",
    lang: "pt",
    base: "../",
    title: "Laboratório de Cache L1 Online — 3Cs, AMAT, LRU/FIFO, WT/WB | MIC-1 Web Studio",
    description:
      "Simulador interativo de cache L1 para traces R/W: mapeamento direto, associativo 2/4 vias e totalmente associativo, LRU/FIFO/Random, Write-Through vs Write-Back, 3Cs, AMAT e comparativo de 6 cenários.",
    appName: "MIC-1 Web Studio — Laboratório de Cache L1",
    keywords:
      "simulador de cache L1, laboratório de cache, AMAT, 3Cs cache, LRU FIFO, write-back, write-through, mapeamento direto, associatividade",
  },
  {
    file: "converter/index.html",
    urlPath: "/converter/",
    ptPath: "/converter/",
    enPath: "/en/converter/",
    tool: "converter",
    lang: "pt",
    base: "../",
    title: "Conversor 16-bit, Complemento de 2, ULA & IEEE-754 32-bit | MIC-1 Web Studio",
    description:
      "Ferramenta online para conversão de inteiros 16-bit (S16, U16, hex, octal e bits clicáveis), passo a passo de complemento de 2, mini-ULA com flags N/Z/C/V e inspetor IEEE-754 de 32 bits.",
    appName: "MIC-1 Web Studio — Conversor 16-bit & IEEE-754",
    keywords:
      "conversor complemento de 2, 16 bits, IEEE-754 32 bits, ponto flutuante, simulador de ULA, hexadecimal binário, flags N Z C V",
  },
  {
    file: "en/index.html",
    urlPath: "/en/",
    ptPath: "/",
    enPath: "/en/",
    tool: "mic1",
    lang: "en",
    base: "../",
    title: "MIC-1 Web Studio — Online MIC-1 / MAC-1 Simulator with L1 Cache",
    description:
      "Free 100% browser-based MIC-1 / MAC-1 simulator featuring an animated SVG datapath, 4-subcycle clock stepping, 256×32 control store ROM, breakpoints, L1 caches, and CSV/JSON/PDF export.",
    appName: "MIC-1 Web Studio — MIC-1 / MAC-1 Simulator",
    keywords:
      "MIC-1 simulator, MAC-1 assembler, computer architecture, animated datapath, microprogram, L1 cache simulator, Tanenbaum",
  },
  {
    file: "en/cache-lab/index.html",
    urlPath: "/en/cache-lab/",
    ptPath: "/cache-lab/",
    enPath: "/en/cache-lab/",
    tool: "cache-lab",
    lang: "en",
    base: "../../",
    title: "Online L1 Cache Lab — 3Cs, AMAT, LRU/FIFO, WT/WB | MIC-1 Web Studio",
    description:
      "Interactive L1 cache simulator for manual R/W traces: direct-mapped, 2/4-way set-associative, and fully associative caches with LRU/FIFO/Random, Write-Through/Write-Back, 3C miss classification, and AMAT.",
    appName: "MIC-1 Web Studio — L1 Cache Lab",
    keywords:
      "L1 cache simulator, cache lab, AMAT calculator, 3C misses, compulsory capacity conflict, LRU FIFO, write-back write-through",
  },
  {
    file: "en/converter/index.html",
    urlPath: "/en/converter/",
    ptPath: "/converter/",
    enPath: "/en/converter/",
    tool: "converter",
    lang: "en",
    base: "../../",
    title: "16-bit Two's Complement, ALU & IEEE-754 32-bit Converter | MIC-1 Web Studio",
    description:
      "Convert 16-bit integers across signed decimal (S16), unsigned (U16), hex, octal, and clickable bits with two's complement walkthrough, 16-bit ALU with N/Z/C/V flags, and IEEE-754 single-precision inspector.",
    appName: "MIC-1 Web Studio — 16-bit & IEEE-754 Converter",
    keywords:
      "two's complement converter, 16-bit ALU simulator, IEEE-754 32-bit inspector, binary hex converter, floating point decoder",
  },
];

/* ==========================================================================
   Long-form Educational Guides (~1,400 words PT / ~1,200 words EN)
   ========================================================================== */

const EDU_GUIDE_PT = `
<div class="edu-lang__inner">
  <header class="edu-header">
    <h2>Guia Completo de Arquitetura MIC-1, Hierarquia de Cache L1 e Aritmética Binária</h2>
    <p>
      Este material de estudo reúne os fundamentos teóricos e práticos necessários para acompanhar disciplinas de
      Organização e Arquitetura de Computadores usando o <strong>MIC-1 Web Studio</strong>. Todos os exemplos
      abaixo podem ser reproduzidos diretamente no Simulador MIC-1, no Laboratório de Cache L1 e no Conversor
      16-bit / IEEE-754, sem instalar programas e com execução integral no navegador.
    </p>
  </header>

  <section class="edu-section">
    <h3>1. A microarquitetura MIC-1 e o ciclo de 4 subciclos</h3>
    <p>
      A <strong>MIC-1</strong> é uma máquina didática microprogramada projetada para tornar visível a ponte entre
      o hardware (registradores, barramentos, unidade lógica e aritmética e memória) e a linguagem de máquina
      <strong>MAC-1</strong>. Em vez de implementar cada instrução diretamente em circuitos combinacionais fixos,
      a unidade de controle armazena um pequeno programa interno — o <em>microprograma</em> — em uma memória ROM
      de 256 palavras por 32 bits. Cada linha dessa ROM é uma <strong>microinstrução</strong> que especifica,
      no mesmo ciclo de clock, quais registradores serão lidos, qual operação a ULA executará, se haverá
      deslocamento de bits, se a memória principal será acessada e qual será o próximo endereço de controle
      carregado no <code>MPC</code>.
    </p>
    <p>
      No nível físico, um ciclo completo de microinstrução divide-se em <strong>quatro subciclos</strong> bem
      demarcados. Ativar o botão <strong>Subciclo (F7)</strong> no simulador permite inspecionar cada transferência
      no esquemático SVG em tempo real e consolidar a noção de temporização síncrona:
    </p>
    <div class="edu-cycles-grid">
      <div class="edu-cycle-item">
        <span class="step-tag">SUBCICLO 1</span>
        <h4>Busca e Carga da MIR</h4>
        <p>O endereço presente no <code>MPC</code> (Microprogram Counter) seleciona uma palavra de 32 bits na ROM de Controle e a grava no registrador <code>MIR</code> (Microinstruction Register), estabilizando os sinais de controle da instrução.</p>
      </div>
      <div class="edu-cycle-item">
        <span class="step-tag">SUBCICLO 2</span>
        <h4>Leitura A/B para Latches</h4>
        <p>Os campos de 4 bits <code>A</code> e <code>B</code> da <code>MIR</code> escolhem dois registradores do banco (incluindo constantes de hardware como <code>0</code>, <code>+1</code>, <code>-1</code>, <code>AMASK</code> e <code>SMASK</code>) e retêm seus valores em <code>Latch A</code> e <code>Latch B</code>.</p>
      </div>
      <div class="edu-cycle-item">
        <span class="step-tag">SUBCICLO 3</span>
        <h4>ULA, Shifter e Memória</h4>
        <p>O multiplexador <code>AMUX</code> escolhe entre <code>Latch A</code> e <code>MBR</code>. A <code>ULA</code> executa soma, AND, passagem de A ou inversão (<code>~A</code>), gerando as flags <code>N</code> e <code>Z</code>; o deslocador aplica shift à esquerda ou direita; acessos <code>RD</code>/<code>WR</code> consultam a I-Cache ou D-Cache.</p>
      </div>
      <div class="edu-cycle-item">
        <span class="step-tag">SUBCICLO 4</span>
        <h4>Bus C e Próximo MPC</h4>
        <p>O resultado do deslocador retorna pelo barramento <code>BUS C</code> para gravar o registrador destino (e/ou <code>MBR</code>). Em paralelo, a lógica sequencial avalia o campo <code>COND</code> junto com as flags <code>N</code> e <code>Z</code> para comandar o <code>MMUX</code>: seguir para <code>MPC + 1</code> ou saltar para <code>ADDR</code>.</p>
      </div>
    </div>
    <p>
      Repare no papel crucial dos <strong>latches</strong> no subciclo 2: como a mesma palavra de 16 bits pode ser
      lida no início do ciclo e reescrita no final pelo barramento C (por exemplo, em <code>pc := pc + 1;</code>),
      os latches fotografam os valores de entrada antes que a saída da ULA altere o banco de registradores. Isso
      evita condições de corrida e permite que uma operação completa aconteça em um único ciclo de clock principal.
    </p>
  </section>

  <section class="edu-section">
    <h3>2. Conjunto de instruções MAC-1, pseudo-instrução HALT e diretivas</h3>
    <p>
      Acima da microarquitetura vive a ISA <strong>MAC-1</strong>, com espaço de endereçamento de 12 bits
      (<code>0x000</code> a <code>0xFFF</code>, isto é, 4.096 palavras de 16 bits) e pilha descendente controlada
      pelo registrador <code>SP</code> (inicializado em <code>4096</code>). As instruções de 0x0 a 0xE reservam
      os 4 bits mais significativos para o opcode e os 12 bits inferiores para o endereço ou constante. Já o
      prefixo <code>1111</code> (<code>0xF</code>) expande o formato para instruções de pilha, retorno de
      sub-rotina, troca de registradores e ajuste relativo de <code>SP</code>.
    </p>
    <p>
      O montador embutido reconhece rótulos seguidos de dois-pontos (<code>LOOP:</code>), comentários iniciados
      por ponto e vírgula (<code>;</code>), literais decimais negativos ou positivos e valores hexadecimais com
      prefixo <code>0x</code>. Além das 23 macroinstruções clássicas, ele oferece a pseudo-instrução
      <code>HALT</code> (codificada como <code>0xFFFF</code> para encerrar laços com segurança no simulador) e
      quatro diretivas úteis: <code>ORG</code>, <code>EQU</code>, <code>DATA</code> e <code>.BLOCK</code>.
    </p>
    <div class="tabela-wrap tabela-wrap--tall">
      <table>
        <thead>
          <tr>
            <th>Mnemônico</th>
            <th>Opcode (Binário / Hex)</th>
            <th>Operação (RTL)</th>
            <th>Descrição didática</th>
          </tr>
        </thead>
        <tbody>
          <tr><td class="mono">LODD x</td><td class="mono">0000 / 0x0xxx</td><td class="mono">AC := m[x]</td><td>Carrega em AC o valor armazenado no endereço direto x</td></tr>
          <tr><td class="mono">STOD x</td><td class="mono">0001 / 0x1xxx</td><td class="mono">m[x] := AC</td><td>Grava o conteúdo de AC na palavra m[x]</td></tr>
          <tr><td class="mono">ADDD x</td><td class="mono">0010 / 0x2xxx</td><td class="mono">AC := AC + m[x]</td><td>Soma o valor de m[x] ao acumulador AC</td></tr>
          <tr><td class="mono">SUBD x</td><td class="mono">0011 / 0x3xxx</td><td class="mono">AC := AC - m[x]</td><td>Subtrai o valor de m[x] de AC (em complemento de 2)</td></tr>
          <tr><td class="mono">JPOS x</td><td class="mono">0100 / 0x4xxx</td><td class="mono">if AC ≥ 0 then PC := x</td><td>Desvia para x quando o bit de sinal N=0</td></tr>
          <tr><td class="mono">JZER x</td><td class="mono">0101 / 0x5xxx</td><td class="mono">if AC = 0 then PC := x</td><td>Desvia para x quando a flag Z=1</td></tr>
          <tr><td class="mono">JUMP x</td><td class="mono">0110 / 0x6xxx</td><td class="mono">PC := x</td><td>Salto incondicional para o endereço x</td></tr>
          <tr><td class="mono">LOCO c</td><td class="mono">0111 / 0x7xxx</td><td class="mono">AC := c</td><td>Carrega imediato não negativo c (0..4095) em AC</td></tr>
          <tr><td class="mono">LODL x</td><td class="mono">1000 / 0x8xxx</td><td class="mono">AC := m[SP + x]</td><td>Lê variável local ou parâmetro relativo a SP</td></tr>
          <tr><td class="mono">STOL x</td><td class="mono">1001 / 0x9xxx</td><td class="mono">m[SP + x] := AC</td><td>Escreve AC em slot relativo ao topo da pilha</td></tr>
          <tr><td class="mono">ADDL x</td><td class="mono">1010 / 0xAxxx</td><td class="mono">AC := AC + m[SP + x]</td><td>Soma variável local m[SP + x] a AC</td></tr>
          <tr><td class="mono">SUBL x</td><td class="mono">1011 / 0xBxxx</td><td class="mono">AC := AC - m[SP + x]</td><td>Subtrai variável local m[SP + x] de AC</td></tr>
          <tr><td class="mono">JNEG x</td><td class="mono">1100 / 0xCxxx</td><td class="mono">if AC &lt; 0 then PC := x</td><td>Desvia para x quando AC é negativo (N=1)</td></tr>
          <tr><td class="mono">JNZE x</td><td class="mono">1101 / 0xDxxx</td><td class="mono">if AC ≠ 0 then PC := x</td><td>Desvia para x quando AC é diferente de zero (Z=0)</td></tr>
          <tr><td class="mono">CALL x</td><td class="mono">1110 / 0xExxx</td><td class="mono">SP := SP - 1; m[SP] := PC; PC := x</td><td>Salva endereço de retorno na pilha e chama função</td></tr>
          <tr><td class="mono">PSHI</td><td class="mono">1111 0000 / 0xF000</td><td class="mono">SP := SP - 1; m[SP] := m[AC]</td><td>Empilha indiretamente o conteúdo apontado por AC</td></tr>
          <tr><td class="mono">POPI</td><td class="mono">1111 0010 / 0xF200</td><td class="mono">m[AC] := m[SP]; SP := SP + 1</td><td>Desempilha indiretamente para o endereço em AC</td></tr>
          <tr><td class="mono">PUSH</td><td class="mono">1111 0100 / 0xF400</td><td class="mono">SP := SP - 1; m[SP] := AC</td><td>Empilha diretamente o valor de AC</td></tr>
          <tr><td class="mono">POP</td><td class="mono">1111 0110 / 0xF600</td><td class="mono">AC := m[SP]; SP := SP + 1</td><td>Remove topo da pilha e carrega em AC</td></tr>
          <tr><td class="mono">RETN</td><td class="mono">1111 1000 / 0xF800</td><td class="mono">PC := m[SP]; SP := SP + 1</td><td>Retorna de sub-rotina restaurando PC</td></tr>
          <tr><td class="mono">SWAP</td><td class="mono">1111 1010 / 0xFA00</td><td class="mono">AC ↔ SP</td><td>Permuta os registradores AC e SP via registrador A</td></tr>
          <tr><td class="mono">INSP y</td><td class="mono">1111 1100 / 0xFCyy</td><td class="mono">SP := SP + y</td><td>Libera y palavras no quadro da pilha (0..255)</td></tr>
          <tr><td class="mono">DESP y</td><td class="mono">1111 1110 / 0xFEyy</td><td class="mono">SP := SP - y</td><td>Reserva y palavras no quadro da pilha (0..255)</td></tr>
          <tr><td class="mono">HALT</td><td class="mono">Pseudo / 0xFFFF</td><td class="mono">stop</td><td>Para o relógio no simulador educacional</td></tr>
          <tr><td class="mono">ORG addr</td><td class="mono">Diretiva</td><td class="mono">—</td><td>Posiciona o contador de montagem no endereço addr</td></tr>
          <tr><td class="mono">NOME EQU val</td><td class="mono">Diretiva</td><td class="mono">—</td><td>Define constante simbólica para legibilidade</td></tr>
          <tr><td class="mono">DATA val</td><td class="mono">Diretiva</td><td class="mono">—</td><td>Inicializa uma palavra de 16 bits com o valor val</td></tr>
          <tr><td class="mono">.BLOCK n</td><td class="mono">Diretiva</td><td class="mono">—</td><td>Aloca n palavras consecutivas preenchidas com zero</td></tr>
        </tbody>
      </table>
    </div>
    <p>
      Uma dica prática ao depurar sub-rotinas recursivas na MAC-1 é observar o par <code>SP</code> e
      <code>AC</code> na aba <strong>Registradores</strong> e posicionar breakpoints clicando nos endereços da
      Listagem Montada ou da ROM. Cada chamada <code>CALL</code> decrementa <code>SP</code> e armazena o retorno;
      se o programa esquecer um <code>INSP</code> após <code>DESP</code>, o endereço lido por <code>RETN</code>
      apontará para um dado incorreto e desviará o fluxo de execução.
    </p>
  </section>

  <section class="edu-section">
    <h3>3. Hierarquia de memória, políticas de cache L1 e classificação dos 3Cs</h3>
    <p>
      Processadores modernos e o modelo estendido deste estúdio separam o acesso em cache de instruções
      (<strong>I-Cache</strong>) e cache de dados (<strong>D-Cache</strong>) — arquitetura Harvard no nível L1 —
      antes de recorrer à RAM principal. Essa divisão elimina conflitos estruturais quando a CPU busca a próxima
      instrução ao mesmo tempo em que lê ou escreve variáveis.
    </p>
    <p>
      A métrica central para avaliar o desempenho é o <strong>AMAT</strong> (<em>Average Memory Access Time</em>):
      <code>AMAT = Hit Time + Miss Rate × Miss Penalty</code>. Se o acerto leva 1 ciclo, a penalidade de falha é
      de 4 ciclos e a taxa de miss é 25%, o tempo médio cai de 5 para 2 ciclos por acesso em relação à RAM sem
      cache. O ganho real nasce de dois princípios: <strong>localidade temporal</strong> (um endereço lido agora
      tende a ser lido novamente em breve, como instruções em loops) e <strong>localidade espacial</strong>
      (endereços contíguos tendem a ser acessados em sequência, como vetores e blocos de código — motivo pelo qual
      blocos de 2, 4 ou 8 palavras frequentemente elevam a taxa de hit).
    </p>
    <div class="edu-two-col">
      <div>
        <h4>Mapeamento e substituição</h4>
        <ul>
          <li><strong>Mapeamento Direto (1-way):</strong> cada endereço pertence a um único conjunto determinado por <code>(endereço / tamanho_bloco) mod num_conjuntos</code>. Comparação rápida e hardware mínimo, mas vulnerável a <em>thrashing</em> quando dois endereços frequentes colidem no mesmo índice.</li>
          <li><strong>Associativo por Conjuntos (2-way / 4-way):</strong> divide a cache em conjuntos com múltiplas vias. Ao encher um conjunto, a vítima é escolhida por <strong>LRU</strong> (menos recentemente usada), <strong>FIFO</strong> (mais antiga carregada) ou <strong>Random</strong>.</li>
          <li><strong>Totalmente Associativo (4 ou 8 linhas):</strong> um único conjunto comporta qualquer bloco da RAM. Não existem misses de conflito, apenas compulsórios e de capacidade, embora exija comparar todas as tags em paralelo.</li>
        </ul>
      </div>
      <div>
        <h4>Escrita e diagnóstico dos 3Cs</h4>
        <ul>
          <li><strong>Write-Through vs. Write-Back:</strong> em <em>Write-Through</em>, toda gravação também atualiza a RAM imediatamente, mantendo coerência simples ao custo de mais tráfego de escrita. Em <em>Write-Back</em>, a linha é marcada com o bit sujo (<code>D=1</code>) e só é descarregada na RAM na evicção ou em um <em>Flush</em>.</li>
          <li><strong>Write-Allocate vs. No-Write-Allocate:</strong> controla se uma falha de escrita carrega o bloco inteiro na cache antes de atualizar a palavra (comum com Write-Back) ou escreve diretamente na RAM sem alocar linha (comum com Write-Through).</li>
          <li><strong>Modelo dos 3Cs:</strong> todo miss pertence a uma categoria: <em>Compulsório</em> (primeiro acesso histórico ao bloco), <em>Capacidade</em> (o conjunto ativo de blocos excede a capacidade total da cache) ou <em>Conflito</em> (o bloco foi expulso por colisão de índice mesmo havendo espaço em outros conjuntos).</li>
        </ul>
      </div>
    </div>
    <p>
      Experimente abrir o <a href="./cache-lab/">Laboratório de Cache L1</a>, selecionar um trace com acesso
      alternado a múltiplos blocos do mesmo índice e clicar em <strong>Comparar 6 Cenários</strong>. Em poucos
      segundos você visualiza lado a lado a queda de misses, a redução de AMAT e a economia de palavras trafegadas
      na RAM quando se troca mapeamento direto por 2-way ou Write-Through por Write-Back.
    </p>
  </section>

  <section class="edu-section">
    <h3>4. Complemento de 2 (16 bits), flags da ULA e ponto flutuante IEEE-754</h3>
    <div class="edu-two-col">
      <div>
        <h4>Aritmética inteira em 16 bits</h4>
        <p>
          Uma palavra de 16 bits armazena 65.536 padrões distintos: de <code>0</code> a <code>65535</code> sem sinal
          (<code>U16</code>), ou de <code>-32768</code> a <code>+32767</code> em <strong>complemento de 2</strong>
          (<code>S16</code>). O bit 15 funciona como sinal negativo de peso <code>-32768</code>. Para obter o oposto
          <code>-x</code>, inverte-se cada bit (complemento de 1) e soma-se <code>1</code>. Como resultado, a soma
          binária produz automaticamente o resultado correto para positivos e negativos e existe apenas uma
          codificação para o zero (<code>0x0000</code>).
        </p>
        <p>
          Na mini-ULA do <a href="./converter/">Conversor 16-bit</a>, quatro flags acompanham cada operação:
          <code>N</code> (negativo, bit 15 = 1), <code>Z</code> (zero), <code>C</code> (<em>carry out</em> sem sinal)
          e <code>V</code> (<em>overflow</em> com sinal, quando somar dois números de mesmo sinal gera resultado de
          sinal oposto — como <code>32767 + 1 = -32768</code>).
        </p>
      </div>
      <div>
        <h4>IEEE-754 Precisão Simples (32 bits)</h4>
        <p>
          Para números reais com grande faixa dinâmica, o padrão <strong>IEEE-754</strong> de 32 bits separa o valor
          em <strong>1 bit de sinal</strong> (<code>S</code>), <strong>8 bits de expoente com viés 127</strong>
          (<code>exp</code>) e <strong>23 bits de fração/mantissa</strong> (<code>F</code>). Para números
          normalizados (<code>0 &lt; exp &lt; 255</code>), existe um bit <code>1</code> implícito à esquerda da
          vírgula binária: <code>(-1)^S × (1 + F) × 2^(exp - 127)</code>.
        </p>
        <p>
          Por exemplo, <code>-12.75</code> escreve-se como <code>-1100.11₂ = -1.10011₂ × 2³</code>: logo
          <code>S = 1</code>, <code>exp = 127 + 3 = 130 (10000010₂)</code> e <code>F = 10011000...0₂</code>,
          resultando em <code>0xC14C0000</code>. Valores especiais cobrem zero com sinal (<code>±0</code>),
          subnormais (<code>exp = 0, F ≠ 0</code>), infinitos (<code>exp = 255, F = 0</code>) e <code>NaN</code>
          (<code>exp = 255, F ≠ 0</code>).
        </p>
      </div>
    </div>
    <div class="edu-callout">
      <strong>Experimento rápido:</strong> digite <code>0.1</code> no Inspetor IEEE-754 e observe a mantissa
      periódica truncada em 23 bits. Esse é o motivo exato pelo qual frações decimais simples como <code>0.1 + 0.2</code>
      apresentam pequenos desvios de arredondamento em linguagens que usam ponto flutuante binário.
    </div>
  </section>

  <section class="edu-section">
    <h3>5. Perguntas frequentes</h3>
    <div class="faq-list">
      ${FAQ_DATA.pt
        .map(
          (item) => `<details class="faq-item">
        <summary>${esc(item.q)}</summary>
        <p>${esc(item.a)}</p>
      </details>`
        )
        .join("\n      ")}
    </div>
  </section>
</div>
`;

const EDU_GUIDE_EN = `
<div class="edu-lang__inner">
  <header class="edu-header">
    <h2>Complete Study Guide: MIC-1 Architecture, L1 Cache Hierarchy &amp; Binary Arithmetic</h2>
    <p>
      A practical reference companion for Computer Organization and Architecture courses using
      <strong>MIC-1 Web Studio</strong>. Every concept below maps directly to interactive controls inside the
      MIC-1 Simulator, the standalone L1 Cache Lab, and the 16-bit / IEEE-754 Converter—running entirely inside
      your browser with zero installation.
    </p>
  </header>

  <section class="edu-section">
    <h3>1. The MIC-1 microarchitecture and the 4-subcycle clock</h3>
    <p>
      <strong>MIC-1</strong> is a classic educational microprogrammed CPU designed to bridge physical hardware
      (registers, buses, ALU, shifter, and memory) with the <strong>MAC-1</strong> instruction set architecture.
      Instead of hardwiring every macroinstruction into fixed combinational logic, the control unit stores an
      internal <em>microprogram</em> inside a 256×32-bit ROM. Each 32-bit word is a
      <strong>microinstruction</strong> that coordinates bus selection, ALU computation, shifting, memory reads
      or writes, and next-address sequencing in a single master clock cycle.
    </p>
    <p>
      Physically, every microinstruction executes across <strong>four distinct subcycles</strong>. Use the
      <strong>Subcycle (F7)</strong> button to step through each phase on the SVG schematic and observe how
      synchronous register transfers prevent data races:
    </p>
    <div class="edu-cycles-grid">
      <div class="edu-cycle-item">
        <span class="step-tag">SUBCYCLE 1</span>
        <h4>Fetch &amp; Load MIR</h4>
        <p>The control store address in <code>MPC</code> (Microprogram Counter) indexes the 256×32 ROM and latches the active 32-bit microinstruction into <code>MIR</code>, asserting all control lines for the cycle.</p>
      </div>
      <div class="edu-cycle-item">
        <span class="step-tag">SUBCYCLE 2</span>
        <h4>Read A/B into Latches</h4>
        <p>The 4-bit <code>A</code> and <code>B</code> fields of <code>MIR</code> drive two registers—including hardwired constants <code>0</code>, <code>+1</code>, <code>-1</code>, <code>AMASK</code>, and <code>SMASK</code>—onto Buses A and B, capturing them inside <code>Latch A</code> and <code>Latch B</code>.</p>
      </div>
      <div class="edu-cycle-item">
        <span class="step-tag">SUBCYCLE 3</span>
        <h4>ALU, Shifter &amp; Memory</h4>
        <p><code>AMUX</code> selects either <code>Latch A</code> or <code>MBR</code>. The <code>ALU</code> computes addition, bitwise AND, pass A, or bitwise NOT (<code>~A</code>) and updates <code>N</code>/<code>Z</code> flags; the shifter performs optional shifts while <code>RD</code>/<code>WR</code> access I-Cache or D-Cache.</p>
      </div>
      <div class="edu-cycle-item">
        <span class="step-tag">SUBCYCLE 4</span>
        <h4>Bus C Write &amp; Next MPC</h4>
        <p>The shifter result travels back over <code>BUS C</code> to update the destination register (and/or <code>MBR</code>). Meanwhile, sequencing logic tests <code>COND</code> against <code>N</code> and <code>Z</code> so <code>MMUX</code> selects either <code>MPC + 1</code> or the branch target <code>ADDR</code>.</p>
      </div>
    </div>
    <p>
      Input latches are essential whenever a register is both read and updated in the same cycle (such as
      <code>pc := pc + 1;</code>). Because <code>Latch A</code> and <code>Latch B</code> freeze the operand values
      during subcycle 2, the new result arriving on Bus C during subcycle 4 cannot corrupt the current ALU inputs.
    </p>
  </section>

  <section class="edu-section">
    <h3>2. MAC-1 instruction set reference, HALT pseudo-instruction, and directives</h3>
    <p>
      Sitting atop MIC-1 is the <strong>MAC-1</strong> macroarchitecture, offering a 12-bit word-addressed space
      (<code>0x000</code> to <code>0xFFF</code>, or 4,096 words of 16 bits) and a downward-growing stack pointed
      to by <code>SP</code> (initialized to <code>4096</code>). Opcodes <code>0x0</code> through <code>0xE</code>
      use the upper 4 bits for the operation and the lower 12 bits for an address or constant; prefix
      <code>1111</code> (<code>0xF</code>) expands into stack, subroutine return, register swap, and SP adjustment
      instructions.
    </p>
    <p>
      The built-in assembler accepts colon-terminated labels (<code>LOOP:</code>), semicolon comments
      (<code>;</code>), signed decimal or hexadecimal literals (<code>0x</code>), all 23 standard MAC-1
      instructions, the educational <code>HALT</code> pseudo-instruction (<code>0xFFFF</code>), and directives
      <code>ORG</code>, <code>EQU</code>, <code>DATA</code>, and <code>.BLOCK</code>.
    </p>
    <div class="tabela-wrap tabela-wrap--tall">
      <table>
        <thead>
          <tr>
            <th>Mnemonic</th>
            <th>Opcode (Binary / Hex)</th>
            <th>Operation (RTL)</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          <tr><td class="mono">LODD x</td><td class="mono">0000 / 0x0xxx</td><td class="mono">AC := m[x]</td><td>Load word at direct memory address x into AC</td></tr>
          <tr><td class="mono">STOD x</td><td class="mono">0001 / 0x1xxx</td><td class="mono">m[x] := AC</td><td>Store AC into direct memory address x</td></tr>
          <tr><td class="mono">ADDD x</td><td class="mono">0010 / 0x2xxx</td><td class="mono">AC := AC + m[x]</td><td>Add memory word m[x] to accumulator AC</td></tr>
          <tr><td class="mono">SUBD x</td><td class="mono">0011 / 0x3xxx</td><td class="mono">AC := AC - m[x]</td><td>Subtract memory word m[x] from AC</td></tr>
          <tr><td class="mono">JPOS x</td><td class="mono">0100 / 0x4xxx</td><td class="mono">if AC ≥ 0 then PC := x</td><td>Jump to x if AC is zero or positive (N=0)</td></tr>
          <tr><td class="mono">JZER x</td><td class="mono">0101 / 0x5xxx</td><td class="mono">if AC = 0 then PC := x</td><td>Jump to x if AC equals zero (Z=1)</td></tr>
          <tr><td class="mono">JUMP x</td><td class="mono">0110 / 0x6xxx</td><td class="mono">PC := x</td><td>Unconditional branch to address x</td></tr>
          <tr><td class="mono">LOCO c</td><td class="mono">0111 / 0x7xxx</td><td class="mono">AC := c</td><td>Load 12-bit unsigned constant c (0..4095) into AC</td></tr>
          <tr><td class="mono">LODL x</td><td class="mono">1000 / 0x8xxx</td><td class="mono">AC := m[SP + x]</td><td>Load local variable relative to stack pointer SP</td></tr>
          <tr><td class="mono">STOL x</td><td class="mono">1001 / 0x9xxx</td><td class="mono">m[SP + x] := AC</td><td>Store AC into stack frame slot at SP + x</td></tr>
          <tr><td class="mono">ADDL x</td><td class="mono">1010 / 0xAxxx</td><td class="mono">AC := AC + m[SP + x]</td><td>Add local stack slot m[SP + x] to AC</td></tr>
          <tr><td class="mono">SUBL x</td><td class="mono">1011 / 0xBxxx</td><td class="mono">AC := AC - m[SP + x]</td><td>Subtract local stack slot m[SP + x] from AC</td></tr>
          <tr><td class="mono">JNEG x</td><td class="mono">1100 / 0xCxxx</td><td class="mono">if AC &lt; 0 then PC := x</td><td>Jump to x if AC is negative (N=1)</td></tr>
          <tr><td class="mono">JNZE x</td><td class="mono">1101 / 0xDxxx</td><td class="mono">if AC ≠ 0 then PC := x</td><td>Jump to x if AC is non-zero (Z=0)</td></tr>
          <tr><td class="mono">CALL x</td><td class="mono">1110 / 0xExxx</td><td class="mono">SP := SP - 1; m[SP] := PC; PC := x</td><td>Push return PC onto stack and call subroutine x</td></tr>
          <tr><td class="mono">PSHI</td><td class="mono">1111 0000 / 0xF000</td><td class="mono">SP := SP - 1; m[SP] := m[AC]</td><td>Indirectly push memory word pointed to by AC</td></tr>
          <tr><td class="mono">POPI</td><td class="mono">1111 0010 / 0xF200</td><td class="mono">m[AC] := m[SP]; SP := SP + 1</td><td>Indirectly pop top of stack into m[AC]</td></tr>
          <tr><td class="mono">PUSH</td><td class="mono">1111 0100 / 0xF400</td><td class="mono">SP := SP - 1; m[SP] := AC</td><td>Push accumulator AC onto the stack</td></tr>
          <tr><td class="mono">POP</td><td class="mono">1111 0110 / 0xF600</td><td class="mono">AC := m[SP]; SP := SP + 1</td><td>Pop top of stack into accumulator AC</td></tr>
          <tr><td class="mono">RETN</td><td class="mono">1111 1000 / 0xF800</td><td class="mono">PC := m[SP]; SP := SP + 1</td><td>Return from subroutine by popping PC</td></tr>
          <tr><td class="mono">SWAP</td><td class="mono">1111 1010 / 0xFA00</td><td class="mono">AC ↔ SP</td><td>Exchange contents of AC and SP via scratch register A</td></tr>
          <tr><td class="mono">INSP y</td><td class="mono">1111 1100 / 0xFCyy</td><td class="mono">SP := SP + y</td><td>Increment SP by 8-bit constant y (0..255)</td></tr>
          <tr><td class="mono">DESP y</td><td class="mono">1111 1110 / 0xFEyy</td><td class="mono">SP := SP - y</td><td>Decrement SP by 8-bit constant y (0..255)</td></tr>
          <tr><td class="mono">HALT</td><td class="mono">Pseudo / 0xFFFF</td><td class="mono">stop</td><td>Halt execution cleanly in the simulator</td></tr>
          <tr><td class="mono">ORG addr</td><td class="mono">Directive</td><td class="mono">—</td><td>Set current assembly origin address</td></tr>
          <tr><td class="mono">NAME EQU val</td><td class="mono">Directive</td><td class="mono">—</td><td>Declare a symbolic constant</td></tr>
          <tr><td class="mono">DATA val</td><td class="mono">Directive</td><td class="mono">—</td><td>Emit an initialized 16-bit word</td></tr>
          <tr><td class="mono">.BLOCK n</td><td class="mono">Directive</td><td class="mono">—</td><td>Reserve n consecutive zero-initialized words</td></tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="edu-section">
    <h3>3. Memory hierarchy, L1 cache policies, and the 3C miss model</h3>
    <p>
      MIC-1 Web Studio models split Level-1 caches—an instruction cache (<strong>I-Cache</strong>) and a data
      cache (<strong>D-Cache</strong>)—sitting between the CPU and main RAM. This Harvard L1 organization avoids
      structural hazards during simultaneous instruction fetches and data accesses.
    </p>
    <p>
      Performance is summarized by <strong>AMAT</strong> (<em>Average Memory Access Time</em>):
      <code>AMAT = Hit Time + Miss Rate × Miss Penalty</code>. Caches pay off by exploiting
      <strong>temporal locality</strong> (reusing recently touched addresses such as loop bodies) and
      <strong>spatial locality</strong> (loading neighboring words inside the same block—2, 4, or 8 words per
      line—so sequential array scans turn misses into fast hits).
    </p>
    <div class="edu-two-col">
      <div>
        <h4>Mapping &amp; replacement</h4>
        <ul>
          <li><strong>Direct-Mapped (1-way):</strong> every block maps to one fixed index given by <code>(address / block_size) mod num_sets</code>. Simple and fast, but prone to conflict thrashing when active addresses share the same index.</li>
          <li><strong>Set-Associative (2-way / 4-way):</strong> groups lines into sets with multiple ways. Victims are selected using <strong>LRU</strong> (least recently used), <strong>FIFO</strong> (oldest loaded), or <strong>Random</strong>.</li>
          <li><strong>Fully Associative (4 or 8 lines):</strong> places any memory block in any line, eliminating conflict misses entirely while requiring parallel tag comparison.</li>
        </ul>
      </div>
      <div>
        <h4>Write policies &amp; 3C classification</h4>
        <ul>
          <li><strong>Write-Through vs. Write-Back:</strong> <em>Write-Through</em> mirrors every write to RAM immediately for simple consistency; <em>Write-Back</em> sets a dirty bit (<code>D=1</code>) and defers RAM writes until eviction or flush, cutting write bandwidth.</li>
          <li><strong>Write-Allocate vs. No-Write-Allocate:</strong> decides whether a write miss loads the block into the cache first (commonly paired with Write-Back) or writes straight to RAM without caching it.</li>
          <li><strong>3C Misses:</strong> every miss is classified as <em>Compulsory</em> (cold first access), <em>Capacity</em> (working set exceeds total cache size), or <em>Conflict</em> (evicted by index collision despite spare capacity elsewhere).</li>
        </ul>
      </div>
    </div>
    <p>
      Try opening the <a href="../en/cache-lab/">Standalone Cache Lab</a>, picking a conflicting address trace,
      and clicking <strong>Compare 6 Scenarios</strong> to contrast direct-mapped vs. associative geometries and
      Write-Through vs. Write-Back RAM traffic side by side.
    </p>
  </section>

  <section class="edu-section">
    <h3>4. Two's complement (16-bit), ALU flags, and IEEE-754 floats (32-bit)</h3>
    <div class="edu-two-col">
      <div>
        <h4>16-bit integer representation</h4>
        <p>
          A 16-bit word spans 65,536 bit patterns: <code>0..65535</code> unsigned (<code>U16</code>) or
          <code>-32768..+32767</code> signed using <strong>two's complement</strong> (<code>S16</code>). Bit 15
          carries weight <code>-32768</code>. Negating any value <code>x</code> flips every bit (one's complement)
          and adds <code>1</code>, giving a unique zero (<code>0x0000</code>) and letting one adder handle signed
          and unsigned arithmetic uniformly.
        </p>
        <p>
          Inside the <a href="../en/converter/">16-bit Converter</a>, the mini-ALU reports four flags:
          <code>N</code> (negative), <code>Z</code> (zero), <code>C</code> (unsigned carry out), and <code>V</code>
          (signed overflow, such as <code>32767 + 1 = -32768</code>).
        </p>
      </div>
      <div>
        <h4>IEEE-754 Single Precision (32-bit)</h4>
        <p>
          Floating-point values split 32 bits into <strong>1 sign bit</strong> (<code>S</code>),
          <strong>8 biased exponent bits</strong> (<code>bias = 127</code>), and <strong>23 fraction bits</strong>
          (<code>F</code>). Normalized numbers (<code>0 &lt; exp &lt; 255</code>) carry an implicit leading
          <code>1</code>: <code>(-1)^S × (1 + F) × 2^(exp - 127)</code>.
        </p>
        <p>
          For instance, <code>-12.75 = -1.10011₂ × 2³</code> encodes as <code>S = 1</code>,
          <code>exp = 130 (10000010₂)</code>, and <code>F = 10011000...0₂</code>, giving <code>0xC14C0000</code>.
          Special bit patterns encode signed zero (<code>±0</code>), subnormals (<code>exp = 0</code>), infinities
          (<code>exp = 255, F = 0</code>), and <code>NaN</code> (<code>exp = 255, F ≠ 0</code>).
        </p>
      </div>
    </div>
    <div class="edu-callout">
      <strong>Try this:</strong> enter <code>0.1</code> in the IEEE-754 Inspector to observe the repeating binary
      mantissa rounded to 23 bits—that explains why <code>0.1 + 0.2</code> shows slight rounding error in binary
      floating-point arithmetic.
    </div>
  </section>

  <section class="edu-section">
    <h3>5. Frequently asked questions</h3>
    <div class="faq-list">
      ${FAQ_DATA.en
        .map(
          (item) => `<details class="faq-item">
        <summary>${esc(item.q)}</summary>
        <p>${esc(item.a)}</p>
      </details>`
        )
        .join("\n      ")}
    </div>
  </section>
</div>
`;

/* ==========================================================================
   Tool Page Renderer
   ========================================================================== */

function renderToolPage(page) {
  const { file, urlPath, ptPath, enPath, tool, lang, base, title, description, appName, keywords } = page;
  const u = UI_TEXT[lang];
  const canonicalUrl = `${SITE_URL}${urlPath}`;
  const ptUrl = `${SITE_URL}${ptPath}`;
  const enUrl = `${SITE_URL}${enPath}`;

  // Relative paths for footer tool links & legal links (derived cleanly from base)
  const ptHome = `${base}`;
  const ptCache = `${base}cache-lab/`;
  const ptConv = `${base}converter/`;
  const enHome = `${base}en/`;
  const enCache = `${base}en/cache-lab/`;
  const enConv = `${base}en/converter/`;
  const legalBase = lang === "en" ? `${base}en/` : base;
  const altLangHref = lang === "en" ? `${base}${ptPath.replace(/^\//, "")}` : `${base}${enPath.replace(/^\//, "")}`;

  const isActive = (name) => tool === name;
  const tabCls = (name) => (isActive(name) ? "tool-tab active" : "tool-tab");
  const viewCls = (name) => (isActive(name) ? "tool-view active" : "tool-view");
  const pressed = (name) => (isActive(name) ? "true" : "false");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: appName,
        url: canonicalUrl,
        image: OG_IMAGE,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web Browser",
        inLanguage: lang === "pt" ? "pt-BR" : "en",
        description,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: lang === "pt" ? "BRL" : "USD",
        },
        author: {
          "@type": "Person",
          name: "Nicolas Damasceno de Souza",
        },
        license: "https://opensource.org/licenses/MIT",
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ_DATA[lang].map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  // Fix guide internal link paths relative to current page depth
  const guidePt = EDU_GUIDE_PT.replaceAll('href="./cache-lab/"', `href="${ptCache}"`).replaceAll(
    'href="./converter/"',
    `href="${ptConv}"`
  );
  const guideEn = EDU_GUIDE_EN.replaceAll('href="../en/cache-lab/"', `href="${enCache}"`).replaceAll(
    'href="../en/converter/"',
    `href="${enConv}"`
  );

  const html = `<!DOCTYPE html>
<html lang="${u.htmlLang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="${CSP_CONTENT}">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="keywords" content="${esc(keywords)}">
  <meta name="author" content="Nicolas Damasceno de Souza">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#1d4ed8">

  <link rel="canonical" href="${canonicalUrl}">
  <link rel="alternate" hreflang="pt-BR" href="${ptUrl}">
  <link rel="alternate" hreflang="en" href="${enUrl}">
  <link rel="alternate" hreflang="x-default" href="${ptUrl}">

  <!-- Open Graph -->
  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${OG_IMAGE}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="${u.ogLocale}">
  <meta property="og:locale:alternate" content="${u.ogAltLocale}">

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${OG_IMAGE}">

  <link rel="icon" type="image/svg+xml" href="${base}favicon.svg">
  <link rel="apple-touch-icon" href="${base}assets/apple-touch-icon.png">
  <link rel="manifest" href="${base}manifest.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${FONTS_HREF}" rel="stylesheet">
  <link rel="stylesheet" href="${base}styles/main.css">

  <script type="application/ld+json">
${safeJsonLd(jsonLd)}
  </script>
</head>
<body data-default-tool="${tool}" data-default-lang="${lang}" data-base-path="${base}">
  <a class="skip-link" href="#main-content" data-i18n="aria.skipLink">${esc(u.skipMain)}</a>

  <!-- Global Accessible Toast -->
  <div id="global-toast" class="toast hidden" role="status" aria-live="polite"></div>

  <!-- Global Header -->
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="${lang === "en" ? enHome : ptHome}" aria-label="MIC-1 Web Studio">
        <img class="brand-mark" src="${base}favicon.svg" alt="" width="34" height="34">
        <span class="brand-text">
          <h1 data-i18n="app.title">${esc(u.appTitle)}</h1>
          <span class="brand-sub" data-i18n="app.subtitle">${esc(u.appSubtitle)}</span>
        </span>
      </a>

      <nav id="nav-tools" class="tool-nav" aria-label="${esc(u.navAria)}" data-i18n-aria-label="nav.aria">
        <button class="${tabCls("mic1")}" type="button" data-tool="mic1" aria-pressed="${pressed("mic1")}" data-i18n="nav.mic1">${esc(u.navMic1)}</button>
        <button class="${tabCls("cache-lab")}" type="button" data-tool="cache-lab" aria-pressed="${pressed("cache-lab")}" data-i18n="nav.cacheLab">${esc(u.navCacheLab)}</button>
        <button class="${tabCls("converter")}" type="button" data-tool="converter" aria-pressed="${pressed("converter")}" data-i18n="nav.converter">${esc(u.navConverter)}</button>
      </nav>

      <div class="header-actions">
        <button id="btn-lang" class="btn btn-sm btn-ghost" type="button" data-i18n="btn.lang" data-i18n-title="btn.lang.title" title="${esc(u.btnLangTitle)}">${esc(u.btnLang)}</button>
        <button id="btn-share" class="btn btn-sm" type="button" data-i18n="btn.share" data-i18n-title="btn.share.title" title="${esc(u.btnShareTitle)}">${esc(u.btnShare)}</button>
        <button id="btn-print-report" class="btn btn-sm btn-primary" type="button" data-i18n="btn.print" data-i18n-title="btn.print.title" title="${esc(u.btnPrintTitle)}">${esc(u.btnPrint)}</button>
      </div>
    </div>
  </header>

  <noscript>
    <div class="noscript-banner">${esc(u.noscript)}</div>
  </noscript>

  <main id="main-content" class="page-main">
    <!-- Print-only Engineering Lab Report Header -->
    <div class="print-report-header">
      <div>
        <h2>${esc(u.printTitle)}</h2>
        <p>${esc(u.printSubtitle)}</p>
      </div>
      <p>${canonicalUrl}</p>
    </div>

    <!-- ==================================================================
         VIEW 1: MIC-1 / MAC-1 SIMULATOR
         ================================================================== -->
    <section id="view-mic1" class="${viewCls("mic1")}" aria-label="${esc(u.viewMic1Aria)}" data-i18n-aria-label="aria.mic1View">
      <div class="toolbar">
        <div class="toolbar-group" role="group" aria-label="${esc(u.ctrlGroupAria)}" data-i18n-aria-label="aria.controls">
          <button id="btn-subcycle" class="btn btn-subcycle" type="button" data-i18n="ctrl.subcycle" data-i18n-title="ctrl.subcycle.title" title="${esc(u.ctrlSubcycleTitle)}">${esc(u.ctrlSubcycle)}</button>
          <button id="btn-micro" class="btn btn-primary" type="button" data-i18n="ctrl.micro" data-i18n-title="ctrl.micro.title" title="${esc(u.ctrlMicroTitle)}">${esc(u.ctrlMicro)}</button>
          <button id="btn-macro" class="btn" type="button" data-i18n="ctrl.macro" data-i18n-title="ctrl.macro.title" title="${esc(u.ctrlMacroTitle)}">${esc(u.ctrlMacro)}</button>
          <button id="btn-run" class="btn" type="button" data-i18n="ctrl.run" data-i18n-title="ctrl.run.title" title="${esc(u.ctrlRunTitle)}">${esc(u.ctrlRun)}</button>
          <button id="btn-undo" class="btn btn-ghost" type="button" data-i18n="ctrl.undo" data-i18n-title="ctrl.undo.title" title="${esc(u.ctrlUndoTitle)}">${esc(u.ctrlUndo)}</button>
          <button id="btn-reset" class="btn btn-danger-outline" type="button" data-i18n="ctrl.reset" data-i18n-title="ctrl.reset.title" title="${esc(u.ctrlResetTitle)}">${esc(u.ctrlReset)}</button>
          <span class="toolbar-sep" aria-hidden="true"></span>
          <button id="btn-play" class="btn btn-play" type="button" data-i18n="ctrl.play" data-i18n-title="ctrl.play.title" title="${esc(u.ctrlPlayTitle)}">${esc(u.ctrlPlay)}</button>
          <label class="field-inline" for="cfg-play-mode">
            <span class="sr-only" data-i18n="ctrl.mode">${esc(u.ctrlMode)}</span>
            <select id="cfg-play-mode" class="select" aria-label="${esc(u.playModeAria)}" data-i18n-aria-label="aria.playMode">
              <option value="subcycle" data-i18n="ctrl.mode.subcycle">${esc(u.ctrlModeSub)}</option>
              <option value="micro" data-i18n="ctrl.mode.micro" selected>${esc(u.ctrlModeMicro)}</option>
              <option value="macro" data-i18n="play.mode.macro">${esc(u.ctrlModeMacro)}</option>
            </select>
          </label>
          <label class="field-inline" for="cfg-play-speed">
            <span class="sr-only" data-i18n="ctrl.speed">${esc(u.ctrlSpeed)}</span>
            <select id="cfg-play-speed" class="select" aria-label="${esc(u.playSpeedAria)}" data-i18n-aria-label="aria.playSpeed">
              <option value="900">900 ms</option>
              <option value="450" selected>450 ms</option>
              <option value="220">220 ms</option>
              <option value="90">90 ms</option>
            </select>
          </label>
        </div>

        <div class="toolbar-stats" aria-live="polite">
          <span class="stat-chip"><span data-i18n="kpi.microCycles">${esc(u.kpiMicro)}</span> <strong id="cnt-micro">0</strong></span>
          <span class="stat-chip"><span data-i18n="kpi.stalls">${esc(u.kpiStalls)}</span> <strong id="cnt-stall">0</strong></span>
          <span class="stat-chip"><span data-i18n="kpi.macros">${esc(u.kpiMacros)}</span> <strong id="cnt-macro">0</strong></span>
          <span class="stat-chip">CPI <strong id="cnt-cpi">0.00</strong></span>
          <span id="badge-status" class="badge badge-info" data-i18n="status.ready">${esc(u.statusReady)}</span>
        </div>
      </div>

      <div class="mic1-grid">
        <div class="mic1-col-left">
          <div class="card svg-card">
            <div class="svg-wrap">
              <svg id="svg-mic1" viewBox="0 0 880 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="svg-mic1-title">
                <title id="svg-mic1-title" data-i18n="svg.title">${esc(u.svgTitle)}</title>
                <defs>
                  <marker id="arr-gray" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 7 4 L 0 7 z" fill="#64748b"/>
                  </marker>
                  <marker id="arr-blue" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 7 4 L 0 7 z" fill="#1d4ed8"/>
                  </marker>
                </defs>

                <!-- Engineering Zones -->
                <rect class="zona-box" x="14" y="14" width="424" height="436" rx="10"/>
                <text class="zona-txt" x="26" y="30" data-i18n="svg.zone.datapath">${esc(u.svgZoneDatapath)}</text>

                <rect class="zona-box" x="454" y="14" width="412" height="202" rx="10"/>
                <text class="zona-txt" x="466" y="30" data-i18n="svg.zone.memory">${esc(u.svgZoneMemory)}</text>

                <rect class="zona-box" x="454" y="232" width="412" height="314" rx="10"/>
                <text class="zona-txt" x="466" y="248" data-i18n="svg.zone.control">${esc(u.svgZoneControl)}</text>

                <!-- Legend Zone -->
                <rect class="zona-box" x="14" y="466" width="424" height="80" rx="10"/>
                <text class="zona-txt" x="26" y="484" data-i18n="svg.zone.legend">${esc(u.svgZoneLegend)}</text>
                <rect x="26" y="497" width="14" height="10" rx="2" fill="#eff6ff" stroke="#1d4ed8" stroke-width="1.6"/>
                <text class="legend-txt" x="46" y="506" data-i18n="svg.legend.active">${esc(u.svgLegendActive)}</text>
                <rect x="150" y="497" width="14" height="10" rx="2" fill="#dcfce7" stroke="#15803d" stroke-width="1.6"/>
                <text class="legend-txt" x="170" y="506" data-i18n="svg.legend.hit">${esc(u.svgLegendHit)}</text>
                <rect x="248" y="497" width="14" height="10" rx="2" fill="#fee2e2" stroke="#991b1b" stroke-width="1.6"/>
                <text class="legend-txt" x="268" y="506" data-i18n="svg.legend.miss">${esc(u.svgLegendMiss)}</text>
                <line x1="350" y1="502" x2="376" y2="502" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 3"/>
                <text class="legend-txt" x="382" y="506" data-i18n="svg.legend.control">${esc(u.svgLegendCtrl)}</text>
                <text class="legend-txt" x="26" y="530" data-i18n="svg.legend.shortcuts">${esc(u.svgLegendShortcuts)}</text>

                <!-- WIRES & BUSES -->
                <g id="comp-BUS_A" class="comp-fio">
                  <path class="fio-bus" d="M 58 112 L 40 112 L 40 226 L 58 226" marker-end="url(#arr-gray)"/>
                  <text class="bus-lbl" x="34" y="172" text-anchor="end" transform="rotate(-90 34 172)" data-i18n="svg.bus.a">${esc(u.svgBusA)}</text>
                </g>

                <g id="comp-BUS_B" class="comp-fio">
                  <path class="fio-bus" d="M 226 112 L 244 112 L 244 192 L 216 192 L 216 204" marker-end="url(#arr-gray)"/>
                  <text class="bus-lbl" x="248" y="152">${esc(u.svgBusB)}</text>
                </g>

                <g id="comp-FIO_LATCHB_MAR" class="comp-fio">
                  <path d="M 262 222 L 274 222 L 274 68 L 296 68" marker-end="url(#arr-gray)"/>
                </g>

                <g id="comp-FIO_LATCHA_AMUX" class="comp-fio">
                  <path d="M 102 248 L 102 270" marker-end="url(#arr-gray)"/>
                </g>

                <g id="comp-FIO_MBR_AMUX" class="comp-fio">
                  <path d="M 358 168 L 358 259 L 138 259 L 138 270" marker-end="url(#arr-gray)"/>
                </g>

                <g id="comp-FIO_AMUX_ULA" class="comp-fio">
                  <path d="M 122 308 L 122 326" marker-end="url(#arr-gray)"/>
                </g>

                <g id="comp-FIO_LATCHB_ULA" class="comp-fio">
                  <path d="M 216 248 L 216 326" marker-end="url(#arr-gray)"/>
                </g>

                <g id="comp-FIO_ULA_SH" class="comp-fio">
                  <path d="M 170 374 L 170 388" marker-end="url(#arr-gray)"/>
                </g>

                <g id="comp-BUS_C" class="comp-fio">
                  <path class="fio-bus" d="M 170 426 L 170 438 L 24 438 L 24 58 L 58 58" marker-end="url(#arr-gray)"/>
                  <path class="fio-bus" d="M 170 438 L 284 438 L 284 150 L 296 150" marker-end="url(#arr-gray)"/>
                  <text class="bus-lbl" x="92" y="440" data-i18n="svg.bus.c">${esc(u.svgBusC)}</text>
                </g>

                <g id="comp-FIO_FLAGS_SEQ" class="comp-fio">
                  <path class="fio-controle" d="M 244 350 L 444 350 L 444 300 L 472 300" marker-end="url(#arr-gray)"/>
                  <text class="bus-lbl" x="342" y="345" text-anchor="middle">N, Z</text>
                </g>

                <g id="comp-ADDR" class="comp-fio">
                  <path class="fio-bus" d="M 420 68 L 446 68 L 446 72 L 472 72" marker-end="url(#arr-gray)"/>
                  <path class="fio-bus" d="M 446 68 L 446 152 L 472 152" marker-end="url(#arr-gray)"/>
                  <text class="bus-lbl" x="444" y="61" text-anchor="middle" data-i18n="svg.bus.addr">${esc(u.svgBusAddr)}</text>
                </g>

                <path class="fio" d="M 420 144 L 462 144 L 462 174 L 472 174" marker-end="url(#arr-gray)" marker-start="url(#arr-gray)"/>
                <path class="fio" d="M 654 78 L 694 78" marker-end="url(#arr-gray)" marker-start="url(#arr-gray)"/>
                <path class="fio" d="M 654 164 L 694 164" marker-end="url(#arr-gray)" marker-start="url(#arr-gray)"/>

                <g id="comp-FIO_SEQ_MMUX" class="comp-fio">
                  <path d="M 594 294 L 626 294" marker-end="url(#arr-gray)"/>
                </g>

                <g id="comp-FIO_INC_MMUX" class="comp-fio">
                  <path d="M 800 268 L 800 256 L 678 256 L 678 268" marker-end="url(#arr-gray)"/>
                </g>

                <g id="comp-FIO_MMUX_MPC" class="comp-fio">
                  <path d="M 678 318 L 678 338" marker-end="url(#arr-gray)"/>
                </g>

                <g id="comp-FIO_MPC_INC" class="comp-fio">
                  <path d="M 730 362 L 800 362 L 800 318" marker-end="url(#arr-gray)"/>
                </g>

                <g id="comp-FIO_MPC_ROM" class="comp-fio">
                  <path d="M 678 386 L 678 408" marker-end="url(#arr-gray)"/>
                </g>

                <g id="comp-FIO_ROM_MIR" class="comp-fio">
                  <path d="M 662 468 L 662 486" marker-end="url(#arr-gray)"/>
                </g>

                <!-- DATAPATH BLOCKS -->
                <g id="comp-BANCO_REGS" class="comp-bloco">
                  <rect class="bloco-rect" x="58" y="42" width="168" height="142" rx="7"/>
                  <text class="bloco-titulo" x="142" y="59" text-anchor="middle" data-i18n="svg.block.regbank">${esc(u.svgRegBank)}</text>
                  <line x1="66" y1="65" x2="218" y2="65" stroke="#e2e8f0" stroke-width="1"/>
                  <text class="reg-lbl" x="72" y="82">PC</text>
                  <text id="svg-pc" class="reg-val" x="212" y="82" text-anchor="end">0x0000</text>
                  <text class="reg-lbl" x="72" y="99">AC</text>
                  <text id="svg-ac" class="reg-val" x="212" y="99" text-anchor="end">0x0000</text>
                  <text class="reg-lbl" x="72" y="116">SP</text>
                  <text id="svg-sp" class="reg-val" x="212" y="116" text-anchor="end">0x1000</text>
                  <text class="reg-lbl" x="72" y="133">IR</text>
                  <text id="svg-ir" class="reg-val" x="212" y="133" text-anchor="end">0x0000</text>
                  <text class="reg-lbl" x="72" y="150">TIR</text>
                  <text id="svg-tir" class="reg-val" x="212" y="150" text-anchor="end">0x0000</text>
                  <text class="reg-lbl" x="72" y="167">A</text>
                  <text id="svg-regA" class="reg-val" x="212" y="167" text-anchor="end">0x0000</text>
                </g>

                <g id="comp-MAR" class="comp-bloco">
                  <rect class="bloco-rect" x="296" y="42" width="124" height="50" rx="7"/>
                  <text class="bloco-titulo" x="358" y="61" text-anchor="middle">MAR</text>
                  <text id="svg-mar" class="svg-mono" x="358" y="80" text-anchor="middle">0x000</text>
                </g>

                <g id="comp-MBR" class="comp-bloco">
                  <rect class="bloco-rect" x="296" y="116" width="124" height="52" rx="7"/>
                  <text class="bloco-titulo" x="358" y="135" text-anchor="middle">MBR</text>
                  <text id="svg-mbr" class="svg-mono" x="358" y="155" text-anchor="middle">0x0000</text>
                </g>

                <g id="comp-LATCH_A" class="comp-bloco">
                  <rect class="bloco-rect" x="58" y="204" width="96" height="44" rx="6"/>
                  <text class="bloco-titulo" x="106" y="221" text-anchor="middle">Latch A</text>
                  <text id="svg-latch-a" class="svg-mono" x="106" y="238" text-anchor="middle">0x0000</text>
                </g>

                <g id="comp-LATCH_B" class="comp-bloco">
                  <rect class="bloco-rect" x="166" y="204" width="96" height="44" rx="6"/>
                  <text class="bloco-titulo" x="214" y="221" text-anchor="middle">Latch B</text>
                  <text id="svg-latch-b" class="svg-mono" x="214" y="238" text-anchor="middle">0x0000</text>
                </g>

                <g id="comp-AMUX" class="comp-bloco">
                  <rect class="bloco-rect" x="62" y="270" width="120" height="38" rx="6"/>
                  <text class="bloco-titulo" x="122" y="286" text-anchor="middle">AMUX</text>
                  <text id="svg-amux" class="svg-mono-sm" x="122" y="301" text-anchor="middle">A:0x0000</text>
                </g>

                <g id="comp-ULA" class="comp-bloco">
                  <rect class="bloco-rect" x="96" y="326" width="148" height="48" rx="7"/>
                  <text class="bloco-titulo" x="170" y="342" text-anchor="middle" data-i18n="svg.block.alu">${esc(u.svgAlu)}</text>
                  <text id="svg-ula-op" class="svg-mono-sm" x="170" y="356" text-anchor="middle">+ → 0x0000</text>
                  <text id="svg-ula-flags" class="svg-mono-sm" x="170" y="368" text-anchor="middle">N=0 Z=1</text>
                </g>

                <g id="comp-DESLOCADOR" class="comp-bloco">
                  <rect class="bloco-rect" x="96" y="388" width="148" height="38" rx="6"/>
                  <text class="bloco-titulo" x="170" y="403" text-anchor="middle" data-i18n="svg.block.shifter">${esc(u.svgShifter)}</text>
                  <text id="svg-sh" class="svg-mono-sm" x="170" y="418" text-anchor="middle">${esc(u.svgShInit)}</text>
                </g>

                <!-- MEMORY HIERARCHY -->
                <g id="comp-ICACHE" class="comp-bloco comp-mem">
                  <rect class="bloco-rect" x="472" y="44" width="182" height="68" rx="7"/>
                  <text class="bloco-titulo" x="563" y="66" text-anchor="middle" data-i18n="svg.block.icache">${esc(u.svgIcache)}</text>
                  <text id="svg-icache" class="svg-mono" x="563" y="90" text-anchor="middle">0.0% (0H/0M)</text>
                </g>

                <g id="comp-DCACHE" class="comp-bloco comp-mem">
                  <rect class="bloco-rect" x="472" y="130" width="182" height="68" rx="7"/>
                  <text class="bloco-titulo" x="563" y="152" text-anchor="middle" data-i18n="svg.block.dcache">${esc(u.svgDcache)}</text>
                  <text id="svg-dcache" class="svg-mono" x="563" y="176" text-anchor="middle">0.0% (0H/0M)</text>
                </g>

                <g id="comp-RAM" class="comp-bloco comp-mem">
                  <rect class="bloco-rect" x="694" y="44" width="154" height="154" rx="8"/>
                  <text class="bloco-titulo" x="771" y="98" text-anchor="middle" data-i18n="svg.block.ram">${esc(u.svgRam)}</text>
                  <text class="bloco-sub" x="771" y="116" text-anchor="middle" data-i18n="svg.block.ramSub">${esc(u.svgRamSize)}</text>
                  <text id="svg-ram" class="svg-mono" x="771" y="142" text-anchor="middle">${esc(u.svgRamInit)}</text>
                </g>

                <!-- CONTROL UNIT -->
                <g id="comp-LOGICA_SEQ" class="comp-bloco comp-ctrl">
                  <rect class="bloco-rect" x="472" y="268" width="122" height="58" rx="7"/>
                  <text class="bloco-titulo" x="533" y="289" text-anchor="middle" data-i18n="svg.block.seq">${esc(u.svgSeq)}</text>
                  <text id="svg-seq" class="svg-mono-sm" x="533" y="310" text-anchor="middle">${esc(u.svgSeqInit)}</text>
                </g>

                <g id="comp-MMUX" class="comp-bloco comp-ctrl">
                  <rect class="bloco-rect" x="626" y="268" width="104" height="50" rx="7"/>
                  <text class="bloco-titulo" x="678" y="287" text-anchor="middle">MMUX</text>
                  <text id="svg-mmux" class="svg-mono-sm" x="678" y="306" text-anchor="middle">SEQ → 1</text>
                </g>

                <g id="comp-INCREMENTADOR" class="comp-bloco comp-ctrl">
                  <rect class="bloco-rect" x="752" y="268" width="96" height="50" rx="7"/>
                  <text class="bloco-titulo" x="800" y="287" text-anchor="middle" data-i18n="svg.block.inc">${esc(u.svgInc)}</text>
                  <text id="svg-inc" class="svg-mono-sm" x="800" y="306" text-anchor="middle">1 (0x01)</text>
                </g>

                <g id="comp-MPC" class="comp-bloco comp-ctrl">
                  <rect class="bloco-rect" x="626" y="338" width="104" height="48" rx="7"/>
                  <text class="bloco-titulo" x="678" y="357" text-anchor="middle">MPC</text>
                  <text id="svg-mpc" class="svg-mono" x="678" y="376" text-anchor="middle">0 (0x00)</text>
                </g>

                <g id="comp-ROM_CONTROLE" class="comp-bloco comp-ctrl">
                  <rect class="bloco-rect" x="472" y="408" width="376" height="60" rx="7"/>
                  <text class="bloco-titulo" x="660" y="424" text-anchor="middle" data-i18n="svg.block.rom">${esc(u.svgRom)}</text>
                  <text id="svg-micro-txt" class="svg-mono-sm" x="660" y="441" text-anchor="middle">mar := pc; rd;</text>
                  <text id="svg-micro-prox" class="svg-mono-sm" x="660" y="456" text-anchor="middle">pc := pc + 1; rd;</text>
                </g>

                <g id="comp-MIR" class="comp-bloco comp-ctrl">
                  <rect class="bloco-rect" x="472" y="486" width="376" height="48" rx="7"/>
                  <text class="bloco-titulo" x="488" y="504">MIR</text>
                  <text id="svg-mir-hex" class="svg-mono" x="832" y="504" text-anchor="end">0x00000000</text>
                  <text id="svg-mir-sinais" class="svg-mono-sm" x="488" y="522">MAR RD</text>
                </g>
              </svg>
            </div>
          </div>

          <!-- 4-Subcycle Clock & Trace Box -->
          <div class="ciclo-box">
            <div id="fases-relogio" class="fases-relogio" aria-label="${esc(u.phaseAria)}" data-i18n-aria-label="aria.clockPhases">
              <div class="fase-item" data-fase="1">
                <span class="fase-num" data-i18n="phase.1.num">${esc(u.phase1Label)}</span>
                <span class="fase-nome" data-i18n="phase.1.name">${esc(u.phase1Name)}</span>
              </div>
              <div class="fase-item" data-fase="2">
                <span class="fase-num" data-i18n="phase.2.num">${esc(u.phase2Label)}</span>
                <span class="fase-nome" data-i18n="phase.2.name">${esc(u.phase2Name)}</span>
              </div>
              <div class="fase-item" data-fase="3">
                <span class="fase-num" data-i18n="phase.3.num">${esc(u.phase3Label)}</span>
                <span class="fase-nome" data-i18n="phase.3.name">${esc(u.phase3Name)}</span>
              </div>
              <div class="fase-item" data-fase="4">
                <span class="fase-num" data-i18n="phase.4.num">${esc(u.phase4Label)}</span>
                <span class="fase-nome" data-i18n="phase.4.name">${esc(u.phase4Name)}</span>
              </div>
            </div>

            <div class="rastro-header">
              <div id="rastro-titulo" data-i18n="rastro.initial.title">${esc(u.traceReadyTitle)}</div>
              <div id="rastro-desc" data-i18n="rastro.initial.desc">${esc(u.traceReadyDesc)}</div>
            </div>
            <ol id="lista-subciclos" class="lista-subciclos"></ol>
          </div>
        </div>

        <div class="mic1-col-right">
          <div class="inspector-card">
            <nav class="abas" role="tablist" aria-label="${esc(u.tabsAria)}" data-i18n-aria-label="aria.inspectorTabs">
              <button class="aba ativa" type="button" role="tab" aria-selected="true" aria-controls="aba-montador" data-aba="aba-montador" data-i18n="tab.assembler">${esc(u.tabAssembler)}</button>
              <button class="aba" type="button" role="tab" aria-selected="false" aria-controls="aba-regs" data-aba="aba-regs" data-i18n="regs.title">${esc(u.tabRegs)}</button>
              <button class="aba" type="button" role="tab" aria-selected="false" aria-controls="aba-caches" data-aba="aba-caches" data-i18n="tab.cache">${esc(u.tabCaches)}</button>
              <button class="aba" type="button" role="tab" aria-selected="false" aria-controls="aba-mem" data-aba="aba-mem" data-i18n="tab.memory">${esc(u.tabMem)}</button>
              <button class="aba" type="button" role="tab" aria-selected="false" aria-controls="aba-rom" data-aba="aba-rom" data-i18n="tab.rom">${esc(u.tabRom)}</button>
              <button class="aba" type="button" role="tab" aria-selected="false" aria-controls="aba-hist" data-aba="aba-hist" data-i18n="tab.history">${esc(u.tabHist)}</button>
            </nav>

            <!-- Tab 1: Assembler & Listing -->
            <div id="aba-montador" class="aba-painel ativa" role="tabpanel">
              <div class="panel-toolbar">
                <div class="panel-toolbar-left">
                  <label class="field-inline" for="select-example">
                    <span data-i18n="editor.example">${esc(u.editorExample)}</span>
                    <select id="select-example" class="select"></select>
                  </label>
                </div>
                <div class="panel-toolbar-right">
                  <button id="btn-assemble" class="btn btn-primary btn-sm" type="button" data-i18n="editor.assemble" data-i18n-title="editor.assemble.title" title="${esc(u.editorAssembleTitle)}">${esc(u.editorAssemble)}</button>
                </div>
              </div>

              <div class="editor-shell">
                <div id="editor-gutter" aria-hidden="true">1</div>
                <textarea id="editor-asm" aria-label="${esc(u.editorAria)}" data-i18n-aria-label="aria.editorAsm" spellcheck="false" data-i18n-placeholder="editor.placeholder" placeholder="${esc(u.editorPlaceholder)}"></textarea>
              </div>

              <div id="msg-assembler" class="msg-assembler" aria-live="polite" data-i18n="editor.waitingAssemble">${esc(u.msgWaitingAssemble)}</div>

              <div class="panel-toolbar">
                <span class="card-sub" data-i18n="listing.title">${esc(u.listingTitle)}</span>
                <div class="panel-toolbar-right">
                  <span id="bp-count-asm" class="badge">0 BP(s)</span>
                  <button id="btn-clear-bps-asm" class="btn btn-sm btn-ghost" type="button" data-i18n="editor.clearBps">${esc(u.clearBps)}</button>
                </div>
              </div>

              <div class="tabela-wrap tabela-wrap--compact">
                <table>
                  <thead>
                    <tr>
                      <th data-i18n="listing.col.addr">${esc(u.colAddr)}</th>
                      <th data-i18n="listing.col.hex">${esc(u.colHex)}</th>
                      <th>Bin</th>
                      <th data-i18n="listing.col.source">${esc(u.colSource)}</th>
                    </tr>
                  </thead>
                  <tbody id="tbody-listing"></tbody>
                </table>
              </div>
            </div>

            <!-- Tab 2: Registers & MIR Decoder -->
            <div id="aba-regs" class="aba-painel" role="tabpanel">
              <div class="mir-box">
                <div class="mir-top">
                  <span class="mir-label" data-i18n="mir.title">${esc(u.mirTitle)}</span>
                  <span id="mir-hex">0x00000000</span>
                </div>
                <div id="mir-bin">0000 0000 0000 0000 0000 0000 0000 0000</div>
                <div id="mir-fields" class="mir-fields"></div>
              </div>

              <div class="tabela-wrap tabela-wrap--tall">
                <table>
                  <thead>
                    <tr>
                      <th data-i18n="regs.col.reg">${esc(u.colReg)}</th>
                      <th data-i18n="regs.col.dec">S16</th>
                      <th data-i18n="regs.col.u16">U16</th>
                      <th data-i18n="regs.col.hex">${esc(u.colHex)}</th>
                      <th data-i18n="regs.col.bin">${esc(u.colBin)}</th>
                    </tr>
                  </thead>
                  <tbody id="tbody-regs"></tbody>
                </table>
              </div>
            </div>

            <!-- Tab 3: L1 Caches -->
            <div id="aba-caches" class="aba-painel" role="tabpanel">
              <div class="cache-config-grid">
                <label class="field" for="cfg-mode">
                  <span class="field-label" data-i18n="cache.mode">${esc(u.cacheMode)}</span>
                  <select id="cfg-mode" class="select">
                    <option value="direto" data-i18n="cache.mode.direto">${esc(u.cacheModeDirect)}</option>
                    <option value="assoc2" data-i18n="cache.mode.assoc2">${esc(u.cacheModeAssoc2)}</option>
                    <option value="assoc4" data-i18n="cache.mode.assoc4">${esc(u.cacheModeAssoc4)}</option>
                    <option value="fa4" data-i18n="cache.mode.fa4">${esc(u.cacheModeFa4)}</option>
                    <option value="fa8" data-i18n="cache.mode.fa8">${esc(u.cacheModeFa8)}</option>
                  </select>
                </label>

                <label class="field" for="cfg-sets">
                  <span class="field-label" data-i18n="cache.sets">${esc(u.cacheSets)}</span>
                  <select id="cfg-sets" class="select">
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="4" selected>4</option>
                    <option value="8">8</option>
                  </select>
                </label>

                <label class="field" for="cfg-block">
                  <span class="field-label" data-i18n="cache.block">${esc(u.cacheBlock)}</span>
                  <select id="cfg-block" class="select">
                    <option value="1" selected>1</option>
                    <option value="2">2</option>
                    <option value="4">4</option>
                    <option value="8">8</option>
                  </select>
                </label>

                <label class="field" for="cfg-repl">
                  <span class="field-label" data-i18n="cache.repl">${esc(u.cacheRepl)}</span>
                  <select id="cfg-repl" class="select">
                    <option value="lru" selected>LRU</option>
                    <option value="fifo">FIFO</option>
                    <option value="random">Random</option>
                  </select>
                </label>

                <label class="field" for="cfg-write">
                  <span class="field-label" data-i18n="cache.write">${esc(u.cacheWrite)}</span>
                  <select id="cfg-write" class="select">
                    <option value="write_through" data-i18n="cache.write.wt">${esc(u.cacheWriteWt)}</option>
                    <option value="write_back" data-i18n="cache.write.wb">${esc(u.cacheWriteWb)}</option>
                  </select>
                </label>

                <label class="field" for="cfg-alloc">
                  <span class="field-label" data-i18n="cache.alloc">${esc(u.cacheAlloc)}</span>
                  <select id="cfg-alloc" class="select">
                    <option value="write_allocate" data-i18n="cache.alloc.wa">${esc(u.cacheAllocWa)}</option>
                    <option value="no_write_allocate" data-i18n="cache.alloc.nwa">${esc(u.cacheAllocNwa)}</option>
                  </select>
                </label>

                <label class="field" for="cfg-penalty">
                  <span class="field-label" data-i18n="cache.penalty">${esc(u.cachePenalty)}</span>
                  <select id="cfg-penalty" class="select">
                    <option value="0" data-i18n="opt.cycles.0">${esc(u.pen0)}</option>
                    <option value="2" data-i18n="opt.cycles.2">${esc(u.pen2)}</option>
                    <option value="4" data-i18n="opt.cycles.4" selected>${esc(u.pen4)}</option>
                    <option value="8" data-i18n="opt.cycles.8">${esc(u.pen8)}</option>
                    <option value="12" data-i18n="opt.cycles.12">${esc(u.pen12)}</option>
                  </select>
                </label>
              </div>

              <div class="panel-toolbar">
                <div class="panel-toolbar-left">
                  <button id="btn-apply-cache" class="btn btn-primary btn-sm" type="button" data-i18n="cache.apply">${esc(u.cacheApply)}</button>
                  <button id="btn-flush-cache" class="btn btn-sm" type="button" data-i18n="cache.flush">${esc(u.cacheFlush)}</button>
                </div>
                <span class="stat-chip"><span data-i18n="kpi.dirty">${esc(u.kpiDirty)}</span> <strong id="cnt-dirty">0</strong></span>
              </div>

              <div class="cache-kpis">
                <div class="kpi-card">
                  <span class="kpi-label" data-i18n="kpi.amat">${esc(u.kpiAmat)}</span>
                  <span id="kpi-amat" class="kpi-value">1.00</span>
                </div>
                <div class="kpi-card">
                  <span class="kpi-label" data-i18n="kpi.stalls">${esc(u.kpiStalls)}</span>
                  <span id="kpi-stalls" class="kpi-value">0</span>
                </div>
                <div class="kpi-card">
                  <span class="kpi-label" data-i18n="kpi.ramTraffic">${esc(u.kpiRam)}</span>
                  <span id="kpi-ram" class="kpi-value">0</span>
                </div>
                <div class="kpi-card">
                  <span class="kpi-label" data-i18n="kpi.3cs">${esc(u.kpi3cs)}</span>
                  <span id="kpi-3cs" class="kpi-value kpi-value--sm">0/0/0</span>
                </div>
              </div>

              <div class="access-box">
                <div class="access-head">
                  <span id="access-title" data-i18n="cache.waitingAccess">${esc(u.waitingAccess)}</span>
                  <span id="access-badge" class="badge badge-muted" data-i18n="cache.noAccess">${esc(u.noAccess)}</span>
                </div>
                <div id="access-bits"></div>
              </div>

              <div class="cache-section-head">
                <span class="cache-section-title">
                  <span data-i18n="cache.icache">${esc(u.icache)}</span>
                  <span id="icache-badge" class="badge">0.0% (0H / 0M)</span>
                </span>
                <span id="icache-info" class="cache-meta"></span>
              </div>
              <div class="tabela-wrap tabela-wrap--compact">
                <table>
                  <thead>
                    <tr>
                      <th data-i18n="cache.col.set">${esc(u.colSet)}</th>
                      <th data-i18n="cache.col.way">${esc(u.colWay)}</th>
                      <th data-i18n="cache.col.v">V</th>
                      <th data-i18n="cache.col.tag">Tag</th>
                      <th data-i18n="cache.col.base">Base</th>
                      <th data-i18n="cache.col.words">${esc(u.colWords)}</th>
                      <th data-i18n="cache.col.meta">${esc(u.colMeta)}</th>
                    </tr>
                  </thead>
                  <tbody id="tbody-icache"></tbody>
                </table>
              </div>

              <div class="cache-section-head">
                <span class="cache-section-title">
                  <span data-i18n="cache.dcache">${esc(u.dcache)}</span>
                  <span id="dcache-badge" class="badge">0.0% (0H / 0M)</span>
                </span>
                <span id="dcache-info" class="cache-meta"></span>
              </div>
              <div class="tabela-wrap tabela-wrap--compact">
                <table>
                  <thead>
                    <tr>
                      <th data-i18n="cache.col.set">${esc(u.colSet)}</th>
                      <th data-i18n="cache.col.way">${esc(u.colWay)}</th>
                      <th data-i18n="cache.col.v">V</th>
                      <th data-i18n="cache.col.d">D</th>
                      <th data-i18n="cache.col.tag">Tag</th>
                      <th data-i18n="cache.col.base">Base</th>
                      <th data-i18n="cache.col.words">${esc(u.colWords)}</th>
                      <th data-i18n="cache.col.meta">${esc(u.colMeta)}</th>
                    </tr>
                  </thead>
                  <tbody id="tbody-dcache"></tbody>
                </table>
              </div>

              <div class="panel-toolbar">
                <span class="card-sub" data-i18n="cache.compareTitle">${esc(u.cmpTitle)}</span>
                <button id="btn-compare" class="btn btn-sm" type="button" data-i18n="cache.compare">${esc(u.cmpBtn)}</button>
              </div>
              <div id="wrap-compare" class="hidden">
                <div class="tabela-wrap tabela-wrap--compact">
                  <table>
                    <thead>
                      <tr>
                        <th data-i18n="cache.cmp.config">${esc(u.cmpConfig)}</th>
                        <th data-i18n="cache.cmp.hitRate">${esc(u.cmpHitRate)}</th>
                        <th data-i18n="cache.cmp.misses">${esc(u.cmpMisses)}</th>
                        <th data-i18n="cache.cmp.amat">AMAT</th>
                        <th data-i18n="cache.cmp.stalls">${esc(u.cmpStalls)}</th>
                        <th data-i18n="cache.cmp.cycles">${esc(u.cmpCycles)}</th>
                        <th data-i18n="cache.cmp.ram">${esc(u.cmpRam)}</th>
                      </tr>
                    </thead>
                    <tbody id="tbody-compare"></tbody>
                  </table>
                </div>
                <div id="compare-bars" class="compare-bars"></div>
              </div>
            </div>

            <!-- Tab 4: Main Memory -->
            <div id="aba-mem" class="aba-painel" role="tabpanel">
              <div class="panel-toolbar">
                <span class="card-sub" data-i18n="mem.title">${esc(u.memTitle)}</span>
                <input id="mem-filter" type="search" data-i18n-placeholder="mem.filter" placeholder="${esc(u.memFilter)}" aria-label="${esc(u.memFilterAria)}" data-i18n-aria-label="aria.memFilter">
              </div>
              <div class="tabela-wrap tabela-wrap--tall">
                <table>
                  <thead>
                    <tr>
                      <th data-i18n="mem.col.addr">${esc(u.colAddr)}</th>
                      <th data-i18n="mem.col.label">${esc(u.colLabel)}</th>
                      <th data-i18n="mem.col.hex">${esc(u.colHex)}</th>
                      <th data-i18n="mem.col.s16">S16</th>
                      <th data-i18n="mem.col.u16">U16</th>
                      <th data-i18n="mem.col.disasm">${esc(u.colDisasm)}</th>
                    </tr>
                  </thead>
                  <tbody id="tbody-mem"></tbody>
                </table>
              </div>
            </div>

            <!-- Tab 5: Control Store ROM -->
            <div id="aba-rom" class="aba-painel" role="tabpanel">
              <div class="panel-toolbar">
                <span class="card-sub" data-i18n="rom.title">${esc(u.romTitle)}</span>
                <div class="panel-toolbar-right">
                  <span id="bp-count-rom" class="badge">0 BP(s)</span>
                  <button id="btn-clear-bps-rom" class="btn btn-sm btn-ghost" type="button" data-i18n="editor.clearBps">${esc(u.clearBps)}</button>
                </div>
              </div>
              <div class="tabela-wrap tabela-wrap--tall">
                <table>
                  <thead>
                    <tr>
                      <th data-i18n="rom.col.bp">BP</th>
                      <th data-i18n="rom.col.mpc">MPC</th>
                      <th data-i18n="rom.col.hex">${esc(u.colHex)}</th>
                      <th data-i18n="rom.col.micro">${esc(u.colMicro)}</th>
                      <th data-i18n="rom.col.comment">${esc(u.colComment)}</th>
                    </tr>
                  </thead>
                  <tbody id="tbody-rom"></tbody>
                </table>
              </div>
            </div>

            <!-- Tab 6: Execution History -->
            <div id="aba-hist" class="aba-painel" role="tabpanel">
              <div class="panel-toolbar">
                <input id="filter-hist" type="search" data-i18n-placeholder="hist.filter" placeholder="${esc(u.histFilter)}" aria-label="${esc(u.histFilterAria)}" data-i18n-aria-label="aria.histFilter">
                <div class="panel-toolbar-right">
                  <span id="hist-count" class="badge">0</span>
                  <button id="btn-export-csv" class="btn btn-sm" type="button" data-i18n="hist.exportCsv">${esc(u.exportCsv)}</button>
                  <button id="btn-export-json" class="btn btn-sm" type="button" data-i18n="hist.exportJson">${esc(u.exportJson)}</button>
                </div>
              </div>
              <div class="tabela-wrap tabela-wrap--tall">
                <table>
                  <thead>
                    <tr>
                      <th data-i18n="hist.col.cycle">${esc(u.colCycle)}</th>
                      <th data-i18n="hist.col.mpc">MPC</th>
                      <th data-i18n="hist.col.pc">PC</th>
                      <th data-i18n="hist.col.ac">AC</th>
                      <th data-i18n="hist.col.micro">${esc(u.colMicro)}</th>
                      <th data-i18n="hist.col.cache">${esc(u.colCache)}</th>
                    </tr>
                  </thead>
                  <tbody id="tbody-hist"></tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================================================================
         VIEW 2: STANDALONE CACHE LAB
         ================================================================== -->
    <section id="view-cache-lab" class="${viewCls("cache-lab")}" aria-label="${esc(u.viewCacheLabAria)}" data-i18n-aria-label="aria.cacheLabView">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title" data-i18n="lab.title">${esc(u.labTitle)}</h2>
            <p class="card-sub" data-i18n="lab.subtitle">${esc(u.labSubtitle)}</p>
          </div>
          <div class="panel-toolbar-right">
            <button id="btn-run-trace" class="btn btn-primary" type="button" data-i18n="lab.run">${esc(u.labRun)}</button>
            <button id="btn-flush-lab" class="btn" type="button" data-i18n="lab.flush">${esc(u.labFlush)}</button>
            <button id="btn-lab-compare" class="btn btn-subcycle" type="button" data-i18n="lab.compare">${esc(u.cmpBtn)}</button>
          </div>
        </div>

        <div class="lab-grid">
          <div class="lab-stack">
            <label class="field" for="trace-preset">
              <span class="field-label" data-i18n="lab.preset">${esc(u.labPreset)}</span>
              <select id="trace-preset" class="select"></select>
            </label>

            <label class="field" for="trace-input">
              <span class="field-label" data-i18n="lab.traceLabel">${esc(u.labTraceLabel)}</span>
              <textarea id="trace-input" spellcheck="false" placeholder="R 0x000&#10;R 0x001&#10;W 0x010&#10;R 0x000"></textarea>
            </label>

            <div class="cache-config-grid">
              <label class="field" for="lab-mode">
                <span class="field-label" data-i18n="cache.mode">${esc(u.cacheMode)}</span>
                <select id="lab-mode" class="select">
                  <option value="direto" data-i18n="cache.mode.direto">${esc(u.cacheModeDirect)}</option>
                  <option value="assoc2" data-i18n="cache.mode.assoc2">${esc(u.cacheModeAssoc2)}</option>
                  <option value="assoc4" data-i18n="cache.mode.assoc4">${esc(u.cacheModeAssoc4)}</option>
                  <option value="fa4" data-i18n="cache.mode.fa4">${esc(u.cacheModeFa4)}</option>
                  <option value="fa8" data-i18n="cache.mode.fa8">${esc(u.cacheModeFa8)}</option>
                </select>
              </label>

              <label class="field" for="lab-sets">
                <span class="field-label" data-i18n="cache.sets">${esc(u.cacheSets)}</span>
                <select id="lab-sets" class="select">
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="4" selected>4</option>
                  <option value="8">8</option>
                </select>
              </label>

              <label class="field" for="lab-block">
                <span class="field-label" data-i18n="cache.block">${esc(u.cacheBlockLong)}</span>
                <select id="lab-block" class="select">
                  <option value="1" selected>1</option>
                  <option value="2">2</option>
                  <option value="4">4</option>
                  <option value="8">8</option>
                </select>
              </label>

              <label class="field" for="lab-repl">
                <span class="field-label" data-i18n="cache.repl">${esc(u.cacheRepl)}</span>
                <select id="lab-repl" class="select">
                  <option value="lru" selected>LRU</option>
                  <option value="fifo">FIFO</option>
                  <option value="random">Random</option>
                </select>
              </label>

              <label class="field" for="lab-write">
                <span class="field-label" data-i18n="cache.write">${esc(u.cacheWrite)}</span>
                <select id="lab-write" class="select">
                  <option value="write_through" data-i18n="cache.write.wt">${esc(u.cacheWriteWt)}</option>
                  <option value="write_back" data-i18n="cache.write.wb">${esc(u.cacheWriteWb)}</option>
                </select>
              </label>

              <label class="field" for="lab-alloc">
                <span class="field-label" data-i18n="cache.alloc">${esc(u.cacheAlloc)}</span>
                <select id="lab-alloc" class="select">
                  <option value="write_allocate" data-i18n="cache.alloc.wa">${esc(u.cacheAllocWa)}</option>
                  <option value="no_write_allocate" data-i18n="cache.alloc.nwa">${esc(u.cacheAllocNwa)}</option>
                </select>
              </label>

              <label class="field" for="lab-penalty">
                <span class="field-label" data-i18n="cache.penalty">${esc(u.cachePenalty)}</span>
                <select id="lab-penalty" class="select">
                  <option value="0" data-i18n="opt.cycles.0">${esc(u.pen0)}</option>
                  <option value="2" data-i18n="opt.cycles.2">${esc(u.pen2)}</option>
                  <option value="4" data-i18n="opt.cycles.4" selected>${esc(u.pen4)}</option>
                  <option value="8" data-i18n="opt.cycles.8">${esc(u.pen8)}</option>
                  <option value="12" data-i18n="opt.cycles.12">${esc(u.pen12)}</option>
                </select>
              </label>
            </div>
          </div>

          <div class="lab-stack">
            <div class="cache-kpis">
              <div class="kpi-card">
                <span class="kpi-label">Hit Rate</span>
                <span id="lab-kpi-hit" class="kpi-value">0.0%</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label" data-i18n="kpi.amat">${esc(u.kpiAmat)}</span>
                <span id="lab-kpi-amat" class="kpi-value">1.00</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label" data-i18n="kpi.3cs">${esc(u.kpi3cs)}</span>
                <span id="lab-kpi-3cs" class="kpi-value kpi-value--sm">0/0/0</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label" data-i18n="kpi.ramTraffic">${esc(u.kpiRam)}</span>
                <span id="lab-kpi-ram" class="kpi-value">0</span>
              </div>
            </div>

            <div class="cache-section-head">
              <span class="cache-section-title">
                <span data-i18n="lab.tableTitle">${esc(u.labTableTitle)}</span>
                <span id="lab-badge" class="badge">0.0% (0H / 0M)</span>
              </span>
              <span id="lab-info" class="cache-meta"></span>
            </div>
            <div class="tabela-wrap tabela-wrap--compact">
              <table>
                <thead>
                  <tr>
                    <th data-i18n="cache.col.set">${esc(u.colSet)}</th>
                    <th data-i18n="cache.col.way">${esc(u.colWay)}</th>
                    <th data-i18n="cache.col.v">V</th>
                    <th data-i18n="cache.col.d">D</th>
                    <th data-i18n="cache.col.tag">Tag</th>
                    <th data-i18n="cache.col.base">Base</th>
                    <th data-i18n="cache.col.words">${esc(u.colWords)}</th>
                    <th data-i18n="cache.col.meta">${esc(u.colMeta)}</th>
                  </tr>
                </thead>
                <tbody id="lab-tbody-lines"></tbody>
              </table>
            </div>

            <div class="cache-section-head">
              <span class="cache-section-title" data-i18n="lab.eventsTitle">${esc(u.labEventsTitle)}</span>
            </div>
            <div class="tabela-wrap tabela-wrap--compact">
              <table>
                <thead>
                  <tr>
                    <th data-i18n="lab.events.col.step">#</th>
                    <th data-i18n="lab.events.col.op">${esc(u.labColOp)}</th>
                    <th data-i18n="lab.events.col.addr">${esc(u.colAddr)}</th>
                    <th data-i18n="lab.events.col.result">${esc(u.labColResult)}</th>
                    <th data-i18n="lab.events.col.3c">${esc(u.labCol3c)}</th>
                    <th data-i18n="lab.events.col.detail">${esc(u.labColDetail)}</th>
                  </tr>
                </thead>
                <tbody id="lab-tbody-events"></tbody>
              </table>
            </div>

            <div id="lab-compare-wrap" class="hidden">
              <div class="cache-section-head">
                <span class="cache-section-title" data-i18n="cache.compareTitle">${esc(u.cmpTitle)}</span>
              </div>
              <div class="tabela-wrap tabela-wrap--compact">
                <table>
                  <thead>
                    <tr>
                      <th data-i18n="cache.cmp.config">${esc(u.cmpConfig)}</th>
                      <th data-i18n="cache.cmp.hitRate">${esc(u.cmpHitRate)}</th>
                      <th data-i18n="cache.cmp.misses">${esc(u.cmpMisses)}</th>
                      <th data-i18n="cache.cmp.amat">AMAT</th>
                      <th data-i18n="cache.cmp.stalls">${esc(u.cmpStalls)}</th>
                      <th data-i18n="cache.cmp.cycles">${esc(u.cmpCycles)}</th>
                      <th data-i18n="cache.cmp.ram">${esc(u.cmpRam)}</th>
                    </tr>
                  </thead>
                  <tbody id="lab-compare-tbody"></tbody>
                </table>
              </div>
              <div id="lab-compare-bars" class="compare-bars"></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================================================================
         VIEW 3: 16-BIT, ALU & IEEE-754 CONVERTER
         ================================================================== -->
    <section id="view-converter" class="${viewCls("converter")}" aria-label="${esc(u.viewConverterAria)}" data-i18n-aria-label="aria.converterView">
      <div class="converter-grid">
        <div class="card card-full">
          <div class="card-header">
            <div>
              <h2 class="card-title" data-i18n="conv.title">${esc(u.convTitle)}</h2>
              <p class="card-sub" data-i18n="conv.subtitle">${esc(u.convSubtitle)}</p>
            </div>
          </div>

          <div class="form-grid-4">
            <label class="field" for="conv-dec">
              <span class="field-label" data-i18n="conv.dec">${esc(u.convDec)}</span>
              <input id="conv-dec" class="mono" type="text" value="42">
            </label>
            <label class="field" for="conv-u16">
              <span class="field-label" data-i18n="conv.u16">${esc(u.convU16)}</span>
              <input id="conv-u16" class="mono" type="text" value="42">
            </label>
            <label class="field" for="conv-hex">
              <span class="field-label" data-i18n="conv.hex">${esc(u.convHex)}</span>
              <input id="conv-hex" class="mono" type="text" value="0x002A">
            </label>
            <label class="field" for="conv-oct">
              <span class="field-label" data-i18n="conv.oct">${esc(u.convOct)}</span>
              <input id="conv-oct" class="mono" type="text" value="52">
            </label>
          </div>

          <div style="margin-top: 0.9rem;">
            <span class="field-label" data-i18n="conv.bitsTitle" style="display:block;margin-bottom:0.35rem;">${esc(u.convBitsTitle)}</span>
            <div id="conv-bits-strip" class="bits-strip"></div>
          </div>

          <div class="readout-list" style="margin-top: 0.9rem;">
            <div class="readout-box">
              <span data-i18n="conv.ones">${esc(u.convOnes)}</span>
              <strong id="conv-ones">1111 1111 1101 0101</strong>
            </div>
            <div class="readout-box">
              <span data-i18n="conv.twos">${esc(u.convTwos)}</span>
              <strong id="conv-twos">1111 1111 1101 0110 (-42)</strong>
            </div>
          </div>

          <div style="margin-top: 0.75rem;">
            <span class="field-label" data-i18n="conv.twosSteps" style="display:block;margin-bottom:0.3rem;">${esc(u.convTwosSteps)}</span>
            <div id="conv-twos-steps" class="steps-box"></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title" data-i18n="alu.title">${esc(u.aluTitle)}</h2>
          </div>

          <div class="form-grid-3">
            <label class="field" for="alu-a">
              <span class="field-label" data-i18n="alu.a">${esc(u.aluA)}</span>
              <input id="alu-a" class="mono" type="number" value="15" min="-32768" max="65535">
            </label>
            <label class="field" for="alu-b">
              <span class="field-label" data-i18n="alu.b">${esc(u.aluB)}</span>
              <input id="alu-b" class="mono" type="number" value="27" min="-32768" max="65535">
            </label>
            <label class="field" for="alu-op">
              <span class="field-label" data-i18n="alu.op">${esc(u.aluOp)}</span>
              <select id="alu-op" class="select">
                <option value="add">${esc(u.aluOpAdd)}</option>
                <option value="sub">${esc(u.aluOpSub)}</option>
                <option value="and">${esc(u.aluOpAnd)}</option>
                <option value="or">${esc(u.aluOpOr)}</option>
                <option value="xor">${esc(u.aluOpXor)}</option>
                <option value="not_a">${esc(u.aluOpNotA)}</option>
                <option value="shl">${esc(u.aluOpShl)}</option>
                <option value="shr_arith" data-i18n="alu.op.shrArith">${esc(u.aluOpSar)}</option>
                <option value="shr_logic" data-i18n="alu.op.shrLogic">${esc(u.aluOpShr)}</option>
              </select>
            </label>
          </div>

          <div class="readout-list" style="margin-top: 0.9rem;">
            <div class="readout-box">
              <span data-i18n="alu.result">${esc(u.aluResult)}</span>
              <strong id="alu-res-s16">42 (U16: 42)</strong>
            </div>
            <div class="readout-box">
              <span data-i18n="alu.hex">${esc(u.ieeeHex)}</span>
              <strong id="alu-res-hex">0x002A</strong>
            </div>
            <div class="readout-box">
              <span data-i18n="alu.bin">${esc(u.colBin)}</span>
              <strong id="alu-res-bin">0000 0000 0010 1010</strong>
            </div>
          </div>

          <div style="margin-top: 0.85rem;">
            <span class="field-label" data-i18n="alu.flags" style="display:block;margin-bottom:0.35rem;">${esc(u.aluFlags)}</span>
            <div id="alu-flags"></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title" data-i18n="ieee.title">${esc(u.ieeeTitle)}</h2>
          </div>

          <div class="form-grid-2">
            <label class="field" for="ieee-input">
              <span class="field-label" data-i18n="ieee.value">${esc(u.ieeeValue)}</span>
              <input id="ieee-input" class="mono" type="text" value="-12.75" placeholder="-12.75, 0.1, Infinity, NaN">
            </label>
            <label class="field" for="ieee-bits-input">
              <span class="field-label" data-i18n="ieee.bits">${esc(u.ieeeBits)}</span>
              <input id="ieee-bits-input" class="mono" type="text" placeholder="0xC14C0000">
            </label>
          </div>

          <div style="margin-top: 0.85rem;">
            <div id="ieee-bits-visual" class="bits-strip" aria-label="${esc(u.ieeeVisualAria)}" data-i18n-aria-label="aria.ieeeVisual"></div>
          </div>

          <div class="readout-list" style="margin-top: 0.85rem;">
            <div class="readout-box">
              <span data-i18n="ieee.sign">${esc(u.ieeeSign)}</span>
              <strong id="ieee-sign">1 (-)</strong>
            </div>
            <div class="readout-box">
              <span data-i18n="ieee.exp">${esc(u.ieeeExp)}</span>
              <strong id="ieee-exp">10000010 (raw 130, E=3)</strong>
            </div>
            <div class="readout-box">
              <span data-i18n="ieee.mantissa">${esc(u.ieeeMantissa)}</span>
              <strong id="ieee-mantissa">10011000000000000000000</strong>
            </div>
            <div class="readout-box">
              <span data-i18n="ieee.hex">${esc(u.ieeeHex)}</span>
              <strong id="ieee-hex">0xC14C0000</strong>
            </div>
            <div class="readout-box">
              <span data-i18n="ieee.class">${esc(u.ieeeClass)}</span>
              <strong id="ieee-class">Normal</strong>
            </div>
          </div>

          <div style="margin-top: 0.75rem;">
            <span class="field-label" data-i18n="ieee.formula" style="display:block;margin-bottom:0.3rem;">${esc(u.ieeeFormula)}</span>
            <div id="ieee-formula" class="steps-box"></div>
          </div>
        </div>
      </div>
    </section>

    <!-- Discreet Reserved Ad Slot (hidden when ads disabled via src/config.js) -->
    <aside class="ad-slot ad-slot--hidden" id="ad-slot-mid" data-ad-label="${esc(u.adLabel)}" aria-label="${esc(u.adLabel)}" data-i18n-aria-label="aria.adSlot"></aside>

    <!-- SEO Educational Guide (PT + EN; active language rendered visibly) -->
    <article class="edu-guide" id="guia-didatico">
      <div class="edu-lang${lang === "pt" ? " is-active" : ""}" data-lang="pt">${guidePt}</div>
      <div class="edu-lang${lang === "en" ? " is-active" : ""}" data-lang="en">${guideEn}</div>
    </article>
  </main>

  <!-- Footer -->
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-notes">
        <p data-i18n="footer.independent">${esc(u.footerDisclaimer)}</p>
        <p data-i18n="footer.clientSide">${esc(u.footerPrivacy)}</p>
        <nav class="footer-tools-links" aria-label="${esc(u.footerToolsAria)}">
          <a href="${ptHome}">MIC-1 (PT)</a>
          <a href="${ptCache}">Cache Lab (PT)</a>
          <a href="${ptConv}">Conversor (PT)</a>
          <a href="${enHome}">MIC-1 (EN)</a>
          <a href="${enCache}">Cache Lab (EN)</a>
          <a href="${enConv}">Converter (EN)</a>
        </nav>
      </div>
      <nav class="footer-links" aria-label="${esc(u.footerLinksAria)}" data-i18n-aria-label="aria.footerLinks">
        <a href="${legalBase}about.html" data-i18n="footer.about">${esc(u.footerAbout)}</a>
        <a href="${legalBase}privacy.html" data-i18n="footer.privacy">${esc(u.footerPrivacyLink)}</a>
        <a href="${legalBase}terms.html" data-i18n="footer.terms">${esc(u.footerTerms)}</a>
        <a href="${altLangHref}" hreflang="${lang === "en" ? "pt-BR" : "en"}">${esc(u.altLangLabel)}</a>
        <a href="${REPO_URL}" rel="noopener noreferrer" target="_blank">GitHub</a>
      </nav>
    </div>
  </footer>

  <!-- Empty hidden consent banner container (populated by initConsentBanner() when ads require consent) -->
  <div id="consent-banner" class="consent-banner hidden" role="region" aria-label="${esc(u.consentAria)}" data-i18n-aria-label="consent.aria"></div>

  <script type="module" src="${base}src/main.js"></script>
</body>
</html>
`;

  writeOut(file, html);
}

/* ==========================================================================
   Legal / Editorial Pages (6 files: PT + EN)
   ========================================================================== */

const LEGAL_PAGES = [
  {
    file: "about.html",
    urlPath: "/about.html",
    ptPath: "/about.html",
    enPath: "/en/about.html",
    lang: "pt",
    base: "./",
    title: "Sobre — MIC-1 Web Studio",
    description:
      "Conheça o MIC-1 Web Studio: reescrita autoral client-side sob licença MIT para estudo de MIC-1/MAC-1, cache L1 e aritmética binária, sem afiliação a Tanenbaum/Pearson.",
    subtitle: "Arquitetura de Computadores · Bancada Web",
    metaDate: "Última atualização: 27/12/2026 · Licença MIT",
    heading: "Sobre o MIC-1 Web Studio",
    body: `
      <p>
        O <strong>MIC-1 Web Studio</strong> é uma bancada educacional gratuita que executa
        <strong>100% no navegador (client-side)</strong>, criada para estudantes, monitores e docentes de
        Organização e Arquitetura de Computadores. Não exige cadastro, backend próprio ou instalação local.
      </p>

      <h2>As três ferramentas integradas</h2>
      <ul>
        <li><strong>Simulador MIC-1 / MAC-1:</strong> executa Assembly MAC-1 com caminho de dados SVG animado, memória de controle (ROM 256×32 e MIR), 4 subciclos de clock, breakpoints, desfazer (Undo), exportação CSV/JSON e relatório PDF.</li>
        <li><strong>Laboratório de Cache L1:</strong> testa traces manuais R/W em mapeamento direto, associativo 2/4 vias e totalmente associativo, políticas LRU/FIFO/Random, Write-Through/Write-Back, Write-Allocate/No-Write-Allocate, AMAT, 3Cs e comparativo de 6 cenários.</li>
        <li><strong>Conversor 16-bit &amp; IEEE-754:</strong> conversão bidirecional em complemento de 2, manipulação clicável de bits, mini-ULA com flags N/Z/C/V e inspetor visual de ponto flutuante IEEE-754 de 32 bits.</li>
      </ul>

      <h2>Nota de transparência e autoria</h2>
      <p>
        Este site é uma <strong>reescrita autoral e independente em JavaScript ES Modules</strong>, publicada sob a
        licença MIT com fins estritamente educacionais e inspirada nos conceitos clássicos de microarquitetura
        MIC-1 e linguagem de máquina MAC-1. O MIC-1 Web Studio <strong>não é afiliado, endossado ou patrocinado por
        Andrew S. Tanenbaum, Pearson Education ou qualquer editora</strong>.
      </p>

      <h2>Privacidade e contato</h2>
      <p>
        Todo código Assembly, trace de cache e configuração permanece no seu navegador. Nenhum programa de aluno é
        enviado a servidores externos.
      </p>
      <p>
        Desenvolvido por <strong>Nicolas Damasceno de Souza</strong>. Dúvidas ou sugestões:
        <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> ou via
        <a href="${REPO_URL}/issues" rel="noopener noreferrer" target="_blank">GitHub Issues</a>.
      </p>`,
  },
  {
    file: "privacy.html",
    urlPath: "/privacy.html",
    ptPath: "/privacy.html",
    enPath: "/en/privacy.html",
    lang: "pt",
    base: "./",
    title: "Política de Privacidade — MIC-1 Web Studio",
    description:
      "Política de Privacidade (LGPD/GDPR) do MIC-1 Web Studio: processamento 100% client-side, localStorage, fontes externas e transparência sobre anúncios.",
    subtitle: "Política de Privacidade · LGPD & GDPR",
    metaDate: "Última atualização: 27/12/2026",
    heading: "Política de Privacidade",
    body: `
      <p>
        Esta Política de Privacidade explica como o <strong>MIC-1 Web Studio</strong> trata dados durante o uso das
        suas ferramentas web, em alinhamento com a <strong>LGPD</strong> (Lei nº 13.709/2018) e o
        <strong>GDPR</strong> (Regulamento Geral de Proteção de Dados).
      </p>

      <h2>1. Ausência de servidor e não coleta de código</h2>
      <p>
        O aplicativo é totalmente estático e roda <strong>100% no seu navegador</strong>. Não há backend próprio,
        banco de dados remoto ou cadastro. Seu código Assembly MAC-1, traces de cache, breakpoints e históricos
        <strong>nunca são enviados</strong> para nossos servidores.
      </p>

      <h2>2. Armazenamento local (localStorage e URL)</h2>
      <p>
        Para conveniência do estudante, preferências como idioma (PT-BR/EN), último programa editado, configuração
        da cache e decisão de consentimento de cookies (se exibido) ficam salvos localmente em
        <code>localStorage</code>. O botão <strong>Compartilhar</strong> codifica o código apenas no fragmento
        (<code>#</code>) da URL, parte que não é transmitida em requisições HTTP.
      </p>

      <h2>3. Fontes externas e hospedagem</h2>
      <p>
        As páginas carregam fontes tipográficas via <strong>Google Fonts</strong> e são hospedadas em infraestrutura
        estática (como GitHub Pages ou Cloudflare Pages). Esses provedores podem registrar metadados técnicos padrão
        de rede (endereço IP, navegador, data/hora), regidos por suas próprias políticas de privacidade.
      </p>

      <h2>4. Cookies e publicidade (caso ativada)</h2>
      <p>
        Por padrão, anúncios permanecem desativados. Caso redes como <strong>Google AdSense</strong> ou
        <strong>EthicalAds</strong> sejam ativadas futuramente em domínio próprio para sustentar o projeto:
      </p>
      <ul>
        <li>No Google AdSense, terceiros podem usar cookies para veicular anúncios com base em visitas anteriores, sendo possível gerenciar preferências nas Configurações de Anúncios do Google e no banner de consentimento.</li>
        <li>No EthicalAds, anúncios voltados a desenvolvedores não utilizam cookies de rastreamento entre sites.</li>
      </ul>

      <h2>5. Seus direitos e contato</h2>
      <p>
        Você pode remover todas as preferências locais limpando os dados do site no navegador. Para solicitações
        relacionadas à privacidade, escreva para <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> ou abra uma
        issue em <a href="${REPO_URL}/issues" rel="noopener noreferrer" target="_blank">github.com/damascenogn/mic1-web-studio/issues</a>.
      </p>`,
  },
  {
    file: "terms.html",
    urlPath: "/terms.html",
    ptPath: "/terms.html",
    enPath: "/en/terms.html",
    lang: "pt",
    base: "./",
    title: "Termos de Uso — MIC-1 Web Studio",
    description:
      "Termos de Uso do MIC-1 Web Studio: uso educacional gratuito, licença MIT, isenção de garantias e aviso de não afiliação.",
    subtitle: "Termos de Uso",
    metaDate: "Última atualização: 27/12/2026",
    heading: "Termos de Uso",
    body: `
      <p>
        Ao acessar o <strong>MIC-1 Web Studio</strong>, você concorda com estes termos de uso. Caso discorde de
        alguma condição, interrompa o acesso ao site.
      </p>

      <h2>1. Finalidade educacional</h2>
      <p>
        As ferramentas são oferecidas gratuitamente para ensino, estudo e simulação didática de microarquitetura
        MIC-1, linguagem MAC-1, memória cache L1 e aritmética binária / IEEE-754.
      </p>

      <h2>2. Licença MIT</h2>
      <p>
        O código-fonte é distribuído sob a <strong>Licença MIT</strong> (Copyright © 2026 Nicolas Damasceno de
        Souza), disponível integralmente em
        <a href="${REPO_URL}" rel="noopener noreferrer" target="_blank">github.com/damascenogn/mic1-web-studio</a>.
      </p>

      <h2>3. Isenção de garantias</h2>
      <p>
        O software é fornecido <strong>"como está" (as is)</strong>, sem garantias expressas ou implícitas quanto à
        adequação absoluta a convenções específicas de cada disciplina. Confira sempre opcodes, latências e critérios
        de arredondamento com o material do seu professor e mantenha backups externos dos seus programas.
      </p>

      <h2>4. Não afiliação</h2>
      <p>
        Projeto educacional independente e autoral, sem vínculo, endosso ou patrocínio de Andrew S. Tanenbaum ou
        Pearson Education.
      </p>

      <h2>5. Contato</h2>
      <p>
        Para dúvidas sobre estes termos, entre em contato em
        <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> ou via
        <a href="${REPO_URL}/issues" rel="noopener noreferrer" target="_blank">GitHub Issues</a>.
      </p>`,
  },
  {
    file: "en/about.html",
    urlPath: "/en/about.html",
    ptPath: "/about.html",
    enPath: "/en/about.html",
    lang: "en",
    base: "../",
    title: "About — MIC-1 Web Studio",
    description:
      "Learn about MIC-1 Web Studio: an independent, MIT-licensed, 100% client-side workbench for MIC-1/MAC-1 simulation, L1 cache analysis, and binary arithmetic.",
    subtitle: "Computer Architecture · Web Workbench",
    metaDate: "Last updated: 2026-12-27 · MIT License",
    heading: "About MIC-1 Web Studio",
    body: `
      <p>
        <strong>MIC-1 Web Studio</strong> is a free educational suite that runs
        <strong>100% client-side in your browser</strong>, built for Computer Organization and Architecture students,
        teaching assistants, and instructors. No sign-up, backend server, or local install is required.
      </p>

      <h2>Three integrated tools</h2>
      <ul>
        <li><strong>MIC-1 / MAC-1 Simulator:</strong> runs MAC-1 Assembly with an animated SVG datapath, 256×32 control store ROM, 4-subcycle clock stepping, breakpoints, Undo, CSV/JSON export, and print-ready PDF lab reports.</li>
        <li><strong>L1 Cache Lab:</strong> tests manual R/W traces across direct-mapped, 2/4-way set-associative, and fully associative geometries, LRU/FIFO/Random, Write-Through/Write-Back, Write-Allocate/No-Write-Allocate, AMAT, 3C miss classification, and 6-scenario comparison.</li>
        <li><strong>16-bit &amp; IEEE-754 Converter:</strong> two-way two's complement conversion, clickable bit strip, 16-bit ALU with N/Z/C/V flags, and 32-bit IEEE-754 floating-point inspector.</li>
      </ul>

      <h2>Transparency &amp; authorship note</h2>
      <p>
        This project is an <strong>independent, original client-side rewrite in vanilla JavaScript ES Modules</strong>,
        released under the MIT license for educational purposes and inspired by classic MIC-1/MAC-1 teaching concepts.
        MIC-1 Web Studio is <strong>not affiliated with, endorsed by, or sponsored by Andrew S. Tanenbaum, Pearson
        Education, or any publisher</strong>.
      </p>

      <h2>Privacy &amp; contact</h2>
      <p>
        All Assembly code, cache traces, and settings stay inside your browser—nothing is transmitted to external
        servers.
      </p>
      <p>
        Created by <strong>Nicolas Damasceno de Souza</strong>. Contact:
        <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> or
        <a href="${REPO_URL}/issues" rel="noopener noreferrer" target="_blank">GitHub Issues</a>.
      </p>`,
  },
  {
    file: "en/privacy.html",
    urlPath: "/en/privacy.html",
    ptPath: "/privacy.html",
    enPath: "/en/privacy.html",
    lang: "en",
    base: "../",
    title: "Privacy Policy — MIC-1 Web Studio",
    description:
      "Privacy Policy (GDPR/LGPD) for MIC-1 Web Studio: 100% client-side execution, localStorage usage, external fonts, and advertising transparency.",
    subtitle: "Privacy Policy · GDPR & LGPD",
    metaDate: "Last updated: 2026-12-27",
    heading: "Privacy Policy",
    body: `
      <p>
        This Privacy Policy explains how <strong>MIC-1 Web Studio</strong> handles information while you use its web
        tools, following the principles of the <strong>GDPR</strong> and Brazil's <strong>LGPD</strong>.
      </p>

      <h2>1. No backend server and no code collection</h2>
      <p>
        The application is fully static and executes <strong>100% inside your browser</strong>. There is no custom
        backend, remote database, or account system. Your MAC-1 Assembly programs, cache traces, breakpoints, and
        execution history are <strong>never sent</strong> to our servers.
      </p>

      <h2>2. Local storage &amp; URL hash sharing</h2>
      <p>
        Preferences such as selected language (PT/EN), your latest editor code, cache configuration, and cookie
        consent choice (when enabled) are stored locally in <code>localStorage</code>. The <strong>Share</strong>
        button encodes your code exclusively in the URL hash fragment (<code>#</code>), which is not sent over HTTP.
      </p>

      <h2>3. External fonts &amp; static hosting</h2>
      <p>
        Pages load typography from <strong>Google Fonts</strong> and are served via static hosting (GitHub Pages or
        Cloudflare Pages). Those providers may process standard connection metadata (IP address, user agent,
        timestamp) under their own privacy policies.
      </p>

      <h2>4. Cookies &amp; future advertising</h2>
      <p>
        Advertising is disabled by default. If optional networks such as <strong>Google AdSense</strong> or
        <strong>EthicalAds</strong> are enabled later on a custom domain:
      </p>
      <ul>
        <li>Google AdSense third-party cookies may serve ads based on prior visits; users can manage consent via the consent banner and Google Ad Settings.</li>
        <li>EthicalAds serves developer-focused sponsorships without cross-site tracking cookies.</li>
      </ul>

      <h2>5. Your rights &amp; contact</h2>
      <p>
        Clear your browser's site data anytime to remove stored preferences. For privacy inquiries, email
        <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> or open an issue at
        <a href="${REPO_URL}/issues" rel="noopener noreferrer" target="_blank">github.com/damascenogn/mic1-web-studio/issues</a>.
      </p>`,
  },
  {
    file: "en/terms.html",
    urlPath: "/en/terms.html",
    ptPath: "/terms.html",
    enPath: "/en/terms.html",
    lang: "en",
    base: "../",
    title: "Terms of Use — MIC-1 Web Studio",
    description:
      "Terms of Use for MIC-1 Web Studio: free educational purpose, MIT license, warranty disclaimer, and non-affiliation notice.",
    subtitle: "Terms of Use",
    metaDate: "Last updated: 2026-12-27",
    heading: "Terms of Use",
    body: `
      <p>
        By accessing <strong>MIC-1 Web Studio</strong>, you agree to these terms. If you disagree with any part,
        please discontinue use of the site.
      </p>

      <h2>1. Educational purpose</h2>
      <p>
        All tools are provided free of charge for teaching, studying, and exploring MIC-1 microarchitecture, MAC-1
        assembly language, L1 cache memory, and 16-bit / IEEE-754 binary arithmetic.
      </p>

      <h2>2. MIT License</h2>
      <p>
        The source code is released under the <strong>MIT License</strong> (Copyright © 2026 Nicolas Damasceno de
        Souza), available at
        <a href="${REPO_URL}" rel="noopener noreferrer" target="_blank">github.com/damascenogn/mic1-web-studio</a>.
      </p>

      <h2>3. Disclaimer of warranties</h2>
      <p>
        The software is provided <strong>"as is"</strong> without express or implied warranty regarding exact
        alignment with every course's local conventions. Always double-check opcodes, cache latencies, and rounding
        rules against your syllabus, and keep backups of important source files.
      </p>

      <h2>4. Non-affiliation</h2>
      <p>
        Independent educational project—not affiliated with, endorsed by, or sponsored by Andrew S. Tanenbaum or
        Pearson Education.
      </p>

      <h2>5. Contact</h2>
      <p>
        Questions regarding these terms may be sent to
        <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> or submitted via
        <a href="${REPO_URL}/issues" rel="noopener noreferrer" target="_blank">GitHub Issues</a>.
      </p>`,
  },
];

function renderLegalPage(page) {
  const { file, urlPath, ptPath, enPath, lang, base, title, description, subtitle, metaDate, heading, body } = page;
  const u = UI_TEXT[lang];
  const canonicalUrl = `${SITE_URL}${urlPath}`;
  const ptUrl = `${SITE_URL}${ptPath}`;
  const enUrl = `${SITE_URL}${enPath}`;
  const homeHref = lang === "en" ? `${base}en/` : base;
  const legalBase = lang === "en" ? `${base}en/` : base;
  const altLangHref = lang === "en" ? `${base}${ptPath.replace(/^\//, "")}` : `${base}${enPath.replace(/^\//, "")}`;

  const html = `<!DOCTYPE html>
<html lang="${u.htmlLang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="${CSP_CONTENT}">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="author" content="Nicolas Damasceno de Souza">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#1d4ed8">

  <link rel="canonical" href="${canonicalUrl}">
  <link rel="alternate" hreflang="pt-BR" href="${ptUrl}">
  <link rel="alternate" hreflang="en" href="${enUrl}">
  <link rel="alternate" hreflang="x-default" href="${ptUrl}">

  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${OG_IMAGE}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="${u.ogLocale}">
  <meta property="og:locale:alternate" content="${u.ogAltLocale}">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${OG_IMAGE}">

  <link rel="icon" type="image/svg+xml" href="${base}favicon.svg">
  <link rel="apple-touch-icon" href="${base}assets/apple-touch-icon.png">
  <link rel="manifest" href="${base}manifest.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${FONTS_HREF}" rel="stylesheet">
  <link rel="stylesheet" href="${base}styles/main.css">
</head>
<body>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="${homeHref}">
        <img class="brand-mark" src="${base}favicon.svg" alt="" width="34" height="34">
        <span class="brand-text">
          <span class="brand-title">MIC-1 Web Studio</span>
          <span class="brand-sub">${esc(subtitle)}</span>
        </span>
      </a>
      <div class="header-actions">
        <a class="btn btn-sm btn-ghost" href="${altLangHref}" hreflang="${lang === "en" ? "pt-BR" : "en"}">${esc(u.altLangLabel)}</a>
        <a class="btn btn-sm btn-primary" href="${homeHref}">${esc(u.footerBackToSim)}</a>
      </div>
    </div>
  </header>

  <main class="editorial-main">
    <article class="editorial-card">
      <div>
        <p class="editorial-meta">${esc(metaDate)}</p>
        <h1>${esc(heading)}</h1>
      </div>
      ${body}
    </article>
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-notes">
        <p>${esc(u.footerDisclaimer)}</p>
        <p>${esc(u.footerPrivacy)}</p>
        <nav class="footer-tools-links" aria-label="${esc(u.footerToolsAria)}">
          <a href="${base}">MIC-1 (PT)</a>
          <a href="${base}cache-lab/">Cache Lab (PT)</a>
          <a href="${base}converter/">Conversor (PT)</a>
          <a href="${base}en/">MIC-1 (EN)</a>
          <a href="${base}en/cache-lab/">Cache Lab (EN)</a>
          <a href="${base}en/converter/">Converter (EN)</a>
        </nav>
      </div>
      <nav class="footer-links" aria-label="${esc(u.footerLinksAria)}">
        <a href="${legalBase}about.html">${esc(u.footerAbout)}</a>
        <a href="${legalBase}privacy.html">${esc(u.footerPrivacyLink)}</a>
        <a href="${legalBase}terms.html">${esc(u.footerTerms)}</a>
        <a href="${REPO_URL}" rel="noopener noreferrer" target="_blank">GitHub</a>
      </nav>
    </div>
  </footer>
</body>
</html>
`;

  writeOut(file, html);
}

/* ==========================================================================
   Sitemap Generator (12 URLs with xhtml:link hreflang alternates)
   ========================================================================== */

function generateSitemap() {
  const allEntries = [
    ...TOOL_PAGES.map((p) => ({
      loc: `${SITE_URL}${p.urlPath}`,
      pt: `${SITE_URL}${p.ptPath}`,
      en: `${SITE_URL}${p.enPath}`,
      changefreq: "weekly",
      priority: p.tool === "mic1" ? "1.0" : "0.9",
    })),
    ...LEGAL_PAGES.map((p) => ({
      loc: `${SITE_URL}${p.urlPath}`,
      pt: `${SITE_URL}${p.ptPath}`,
      en: `${SITE_URL}${p.enPath}`,
      changefreq: p.file.includes("about") ? "monthly" : "yearly",
      priority: p.file.includes("about") ? "0.6" : "0.3",
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${allEntries
  .map(
    (e) => `  <url>
    <loc>${e.loc}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
    <xhtml:link rel="alternate" hreflang="pt-BR" href="${e.pt}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${e.en}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${e.pt}"/>
  </url>`
  )
  .join("\n")}
</urlset>
`;

  writeOut("sitemap.xml", xml);
}

/* ==========================================================================
   Main
   ========================================================================== */

TOOL_PAGES.forEach(renderToolPage);
LEGAL_PAGES.forEach(renderLegalPage);
generateSitemap();
console.log(`Done: ${TOOL_PAGES.length} tool pages, ${LEGAL_PAGES.length} legal pages, and sitemap.xml.`);
