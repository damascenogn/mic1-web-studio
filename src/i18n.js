import { APP_CONFIG } from "./config.js";

const STORAGE_KEY = APP_CONFIG.storageKeys.lang;

const MESSAGES = {
  pt: {
    // Brand & Global Navigation
    "app.title": "MIC-1 Web Studio",
    "app.subtitle": "Simulador interativo MIC-1 / MAC-1, Laboratório de Cache L1 e Conversor 16-bit / IEEE-754",
    "nav.mic1": "Simulador MIC-1",
    "nav.cacheLab": "Lab de Cache",
    "nav.converter": "Conversor 16-bit",
    "nav.aria": "Ferramentas do estúdio",
    "btn.lang": "EN",
    "btn.lang.title": "Alternar idioma (Português / English)",
    "btn.share": "Compartilhar",
    "btn.share.title": "Copiar link com o código MAC-1 atual",
    "btn.print": "Relatório PDF",
    "btn.print.title": "Imprimir relatório da sessão",
    "btn.theme": "Tema",
    "btn.github": "GitHub",
    "footer.note": "100% client-side no navegador • Baseado na arquitetura MIC-1 / MAC-1 de Andrew S. Tanenbaum",

    // MIC-1 Editor & Assembler
    "editor.title": "Editor MAC-1",
    "editor.example": "Exemplo",
    "editor.placeholder": "Digite código Assembly MAC-1 aqui...",
    "editor.assemble": "Montar",
    "editor.assemble.title": "Montar código MAC-1 e carregar na memória (Ctrl+Enter)",
    "editor.assembledOk": "Programa montado com sucesso ({words} palavra(s)).",
    "editor.assembledCount": "{words} palavra(s) carregada(s)",
    "editor.assembleErr": "Erro de montagem: {msg}",
    "editor.clearBps": "Limpar BPs",
    "editor.bpsCount": "{count} BP(s)",
    "editor.loadedExample": "Exemplo carregado: {title}",
    "editor.linesAria": "Numeração de linhas do editor",

    // Execution Controls
    "ctrl.title": "Controles de Execução",
    "ctrl.subcycle": "Subciclo",
    "ctrl.subcycle.title": "Avançar 1 subciclo da microinstrução (F7)",
    "ctrl.micro": "Micro",
    "ctrl.micro.title": "Executar 1 microinstrução completa (F8)",
    "ctrl.macro": "Macro",
    "ctrl.macro.title": "Executar 1 instrução MAC-1 completa",
    "ctrl.run": "Executar",
    "ctrl.run.title": "Executar até HALT, breakpoint ou limite (F9)",
    "ctrl.undo": "Desfazer",
    "ctrl.undo.title": "Voltar ao passo anterior (Ctrl+Z)",
    "ctrl.reset": "Resetar",
    "ctrl.reset.title": "Reiniciar CPU mantendo o programa montado",
    "ctrl.play": "Play",
    "ctrl.pause": "Pausar",
    "ctrl.play.title": "Execução animada contínua",
    "ctrl.mode": "Modo",
    "ctrl.mode.subcycle": "Subciclo",
    "ctrl.mode.micro": "Micro",
    "ctrl.mode.macro": "Macro",
    "ctrl.speed": "Velocidade",
    "ctrl.shortcuts": "Atalhos: Ctrl+Enter Montar • F7 Subciclo • F8 Micro • F9 Executar • Ctrl+Z Desfazer",

    // Status & Stop Reasons
    "status.ready": "Pronto",
    "status.running": "Executando...",
    "status.halted": "HALT executado",
    "status.bpPc": "Breakpoint atingido em PC = {addr}",
    "status.bpMpc": "Breakpoint atingido em MPC = {addr}",
    "status.maxMacros": "Limite de {max} macroinstruções atingido.",
    "status.reset": "CPU resetada. Programa mantido na memória.",
    "status.undone": "Último passo desfeito.",
    "status.noUndo": "Não há passos anteriores para desfazer.",
    "status.error": "Erro: {msg}",
    "status.subcycle": "Subciclo {n}/4",
    "status.idle": "Ocioso",
    "status.nextSub": "Próx.: S{n}",

    // Tabs inside MIC-1 view
    "tab.datapath": "Datapath",
    "tab.assembler": "Montador",
    "tab.memory": "Memória",
    "tab.rom": "ROM",
    "tab.history": "Histórico",
    "tab.cache": "Caches",

    // Metrics & KPIs
    "kpi.microCycles": "Ciclos Micro",
    "kpi.stalls": "Stalls Cache",
    "kpi.totalCycles": "Ciclos Totais",
    "kpi.macros": "Macroinstruções",
    "kpi.cpiBase": "CPI Base",
    "kpi.cpiEff": "CPI Efetivo",
    "kpi.ramTraffic": "Tráfego RAM",
    "kpi.amat": "AMAT",
    "kpi.dirty": "Linhas Sujas",
    "kpi.3cs": "Misses 3C",
    "kpi.cyclesUnit": "ciclos",
    "kpi.wordsUnit": "pal.",

    // Registers & MIR
    "regs.title": "Registradores",
    "regs.col.reg": "Reg",
    "regs.col.dec": "S16",
    "regs.col.u16": "U16",
    "regs.col.hex": "Hex",
    "regs.col.bin": "Binário",
    "mir.title": "Decodificador MIR (32 bits)",
    "mir.current": "Microinstrução Atual",
    "mir.next": "Próxima",
    "mir.fields": "Campos de Controle",

    // Listing & Memory
    "listing.title": "Listagem Montada",
    "listing.col.bp": "BP",
    "listing.col.addr": "End.",
    "listing.col.label": "Rótulo",
    "listing.col.source": "Código",
    "listing.col.hex": "Hex",
    "mem.title": "Memória Principal (4096 × 16 bits)",
    "mem.filter": "Filtrar endereço, rótulo ou instrução...",
    "mem.col.addr": "End.",
    "mem.col.label": "Rótulo",
    "mem.col.hex": "Hex",
    "mem.col.s16": "S16",
    "mem.col.u16": "U16",
    "mem.col.disasm": "Desmontado",
    "mem.empty": "Nenhuma palavra corresponde ao filtro.",

    // ROM
    "rom.title": "Memória de Controle (ROM 256 × 32 bits)",
    "rom.col.bp": "BP",
    "rom.col.mpc": "MPC",
    "rom.col.hex": "Hex",
    "rom.col.micro": "Microinstrução",
    "rom.col.comment": "Comentário",

    // History
    "hist.title": "Histórico de Execução",
    "hist.filter": "Filtrar ciclo, PC, microinstrução ou cache...",
    "hist.exportCsv": "Exportar CSV",
    "hist.exportJson": "Exportar JSON",
    "hist.col.cycle": "Ciclo",
    "hist.col.mpc": "MPC",
    "hist.col.pc": "PC",
    "hist.col.ac": "AC",
    "hist.col.micro": "Microinstrução",
    "hist.col.cache": "Cache",
    "hist.empty": "Nenhum ciclo executado ainda.",
    "hist.exportedCsv": "Histórico exportado em CSV.",
    "hist.exportedJson": "Histórico exportado em JSON.",

    // Breakpoint button labels
    "bp.togglePc": "Alternar breakpoint no PC {addr}",
    "bp.toggleMpc": "Alternar breakpoint no MPC {addr}",
    "bp.clearedAsm": "Breakpoints de PC removidos.",
    "bp.clearedRom": "Breakpoints de MPC removidos.",

    // Cache Config & Display (MIC-1 + Standalone Lab)
    "cache.title": "Subsistema de Cache L1 (I-Cache & D-Cache)",
    "cache.mode": "Mapeamento",
    "cache.mode.direto": "Direto (1-way)",
    "cache.mode.assoc2": "Conjunto Assoc. 2-way",
    "cache.mode.assoc4": "Conjunto Assoc. 4-way",
    "cache.mode.fa4": "Total Assoc. (4 linhas)",
    "cache.mode.fa8": "Total Assoc. (8 linhas)",
    "cache.sets": "Conjuntos",
    "cache.block": "Palavras / Bloco",
    "cache.repl": "Substituição",
    "cache.write": "Política de Escrita",
    "cache.write.wt": "Write-Through",
    "cache.write.wb": "Write-Back",
    "cache.alloc": "Alocação na Escrita",
    "cache.alloc.wa": "Write-Allocate",
    "cache.alloc.nwa": "No-Write-Allocate",
    "cache.penalty": "Penalidade Miss",
    "cache.apply": "Aplicar Cache",
    "cache.flush": "Flush D-Cache",
    "cache.compare": "Comparar 6 Cenários",
    "cache.applied": "Configuração de cache aplicada (CPU resetada).",
    "cache.flushed": "D-Cache limpa ({wb} write-back(s) enviados à RAM).",
    "cache.icache": "I-Cache (Instruções)",
    "cache.dcache": "D-Cache (Dados)",
    "cache.col.set": "Conj.",
    "cache.col.way": "Via",
    "cache.col.v": "V",
    "cache.col.d": "D",
    "cache.col.tag": "Tag",
    "cache.col.base": "Base",
    "cache.col.words": "Palavras",
    "cache.col.meta": "Meta",
    "cache.waitingAccess": "Aguardando primeiro acesso à cache",
    "cache.noAccess": "Sem acesso",
    "cache.evict": "Evicção",
    "cache.wb": "Write-Back",
    "cache.wt": "Write-Through",
    "cache.stall": "Stall",
    "cache.tag": "Tag",
    "cache.index": "Índice",
    "cache.offset": "Offset",
    "cache.hit": "HIT",
    "cache.miss": "MISS",
    "cache.3c.compulsory": "Compulsório",
    "cache.3c.capacity": "Capacidade",
    "cache.3c.conflict": "Conflito",
    "cache.infoFmt": "{mode} • {sets}×{ways} • B={block} • {repl} • T:{t}/I:{i}/O:{o} bits",
    "cache.compareTitle": "Comparativo de Arquiteturas de Cache",
    "cache.cmp.config": "Cenário",
    "cache.cmp.hitRate": "Hit Rate",
    "cache.cmp.misses": "Misses",
    "cache.cmp.amat": "AMAT",
    "cache.cmp.stalls": "Stalls",
    "cache.cmp.cycles": "Ciclos Totais",
    "cache.cmp.ram": "Tráfego RAM",
    "cache.cmp.best": "Melhor",
    "cache.cmp.done": "Comparação concluída ({n} cenários).",
    "cache.cmp.barsCycles": "Ciclos Totais",
    "cache.cmp.barsRam": "Tráfego RAM (palavras)",

    // Standalone Cache Lab
    "lab.title": "Laboratório Independente de Cache",
    "lab.subtitle": "Teste traces manuais de endereços (R/W) em diferentes geometrias e políticas.",
    "lab.preset": "Trace de exemplo",
    "lab.traceLabel": "Trace de endereços (um por linha, ex.: R 0x010 ou W 24)",
    "lab.run": "Simular Trace",
    "lab.flush": "Limpar / Resetar",
    "lab.compare": "Comparar 6 Cenários",
    "lab.summary": "Resumo da Simulação",
    "lab.tableTitle": "Estado Final da Cache",
    "lab.eventsTitle": "Eventos de Acesso",
    "lab.traceDone": "Trace simulado: {n} acesso(s), Hit Rate {hr}%.",
    "lab.traceEmpty": "Informe ao menos um acesso válido no trace.",
    "lab.events.col.step": "#",
    "lab.events.col.op": "Op",
    "lab.events.col.addr": "End.",
    "lab.events.col.result": "Resultado",
    "lab.events.col.3c": "Tipo 3C",
    "lab.events.col.detail": "Detalhes",

    // Converter & IEEE-754
    "conv.title": "Conversor 16-bit & ULA",
    "conv.subtitle": "Representação em complemento de 2, manipulação direta de bits e operações de ULA.",
    "conv.dec": "Decimal (S16: -32768 a 32767)",
    "conv.u16": "Sem sinal (U16: 0 a 65535)",
    "conv.hex": "Hexadecimal (0x0000 a 0xFFFF)",
    "conv.oct": "Octal (0 a 177777)",
    "conv.bitsTitle": "Bits (15 → 0) — clique para inverter",
    "conv.ones": "Complemento de 1",
    "conv.twos": "Complemento de 2 (-x)",
    "conv.twosSteps": "Passo a passo do Complemento de 2",
    "conv.invalidInput": "Valor inválido para a base {base}.",
    "alu.title": "Simulador de ULA 16-bit",
    "alu.a": "Operando A (S16)",
    "alu.b": "Operando B (S16)",
    "alu.op": "Operação",
    "alu.result": "Resultado",
    "alu.flags": "Flags (N / Z / C / V)",
    "ieee.title": "Inspetor IEEE-754 (Precisão Simples 32-bit)",
    "ieee.value": "Valor decimal (ex.: -12.75, 0.1, Infinity, NaN)",
    "ieee.bits": "32 bits (binário ou hex)",
    "ieee.sign": "Sinal (1 bit)",
    "ieee.exp": "Expoente (8 bits)",
    "ieee.mantissa": "Mantissa (23 bits)",
    "ieee.hex": "Hexadecimal",
    "ieee.class": "Classificação",
    "ieee.formula": "Fórmula decodificada",

    // Share & Clipboard
    "share.copied": "Link com o código copiado para a área de transferência!",
    "share.fallback": "Link pronto na barra de endereços (copie manualmente).",
    "share.restored": "Código restaurado a partir do link compartilhado.",

    // SVG labels
    "svg.ramTraffic": "RAM: {w} pal.",
    "svg.cacheMini": "{hr}% ({h}H/{m}M)",
    "svg.noOp": "NO",
    "svg.rshift": "RSH",
    "svg.lshift": "LSH",
    "svg.branch": "DESV",
    "svg.seqNext": "SEQ",
  },
  en: {
    // Brand & Global Navigation
    "app.title": "MIC-1 Web Studio",
    "app.subtitle": "Interactive MIC-1 / MAC-1 simulator, L1 Cache Lab, and 16-bit / IEEE-754 Converter",
    "nav.mic1": "MIC-1 Simulator",
    "nav.cacheLab": "Cache Lab",
    "nav.converter": "16-bit Converter",
    "nav.aria": "Studio tools",
    "btn.lang": "PT",
    "btn.lang.title": "Switch language (English / Português)",
    "btn.share": "Share",
    "btn.share.title": "Copy link with current MAC-1 code",
    "btn.print": "PDF Report",
    "btn.print.title": "Print session report",
    "btn.theme": "Theme",
    "btn.github": "GitHub",
    "footer.note": "100% client-side in your browser • Based on Andrew S. Tanenbaum's MIC-1 / MAC-1 architecture",

    // MIC-1 Editor & Assembler
    "editor.title": "MAC-1 Editor",
    "editor.example": "Example",
    "editor.placeholder": "Write MAC-1 Assembly code here...",
    "editor.assemble": "Assemble",
    "editor.assemble.title": "Assemble MAC-1 code and load into memory (Ctrl+Enter)",
    "editor.assembledOk": "Program assembled successfully ({words} word(s)).",
    "editor.assembledCount": "{words} word(s) loaded",
    "editor.assembleErr": "Assembly error: {msg}",
    "editor.clearBps": "Clear BPs",
    "editor.bpsCount": "{count} BP(s)",
    "editor.loadedExample": "Loaded example: {title}",
    "editor.linesAria": "Editor line numbers",

    // Execution Controls
    "ctrl.title": "Execution Controls",
    "ctrl.subcycle": "Subcycle",
    "ctrl.subcycle.title": "Step 1 microinstruction subcycle (F7)",
    "ctrl.micro": "Micro",
    "ctrl.micro.title": "Execute 1 full microinstruction (F8)",
    "ctrl.macro": "Macro",
    "ctrl.macro.title": "Execute 1 full MAC-1 instruction",
    "ctrl.run": "Run",
    "ctrl.run.title": "Run until HALT, breakpoint, or limit (F9)",
    "ctrl.undo": "Undo",
    "ctrl.undo.title": "Undo last step (Ctrl+Z)",
    "ctrl.reset": "Reset",
    "ctrl.reset.title": "Reset CPU keeping assembled program",
    "ctrl.play": "Play",
    "ctrl.pause": "Pause",
    "ctrl.play.title": "Continuous animated execution",
    "ctrl.mode": "Mode",
    "ctrl.mode.subcycle": "Subcycle",
    "ctrl.mode.micro": "Micro",
    "ctrl.mode.macro": "Macro",
    "ctrl.speed": "Speed",
    "ctrl.shortcuts": "Shortcuts: Ctrl+Enter Assemble • F7 Subcycle • F8 Micro • F9 Run • Ctrl+Z Undo",

    // Status & Stop Reasons
    "status.ready": "Ready",
    "status.running": "Running...",
    "status.halted": "HALT executed",
    "status.bpPc": "Breakpoint hit at PC = {addr}",
    "status.bpMpc": "Breakpoint hit at MPC = {addr}",
    "status.maxMacros": "Limit of {max} macroinstructions reached.",
    "status.reset": "CPU reset. Program kept in memory.",
    "status.undone": "Last step undone.",
    "status.noUndo": "No previous steps to undo.",
    "status.error": "Error: {msg}",
    "status.subcycle": "Subcycle {n}/4",
    "status.idle": "Idle",
    "status.nextSub": "Next: S{n}",

    // Tabs inside MIC-1 view
    "tab.datapath": "Datapath",
    "tab.assembler": "Assembler",
    "tab.memory": "Memory",
    "tab.rom": "ROM",
    "tab.history": "History",
    "tab.cache": "Caches",

    // Metrics & KPIs
    "kpi.microCycles": "Micro Cycles",
    "kpi.stalls": "Cache Stalls",
    "kpi.totalCycles": "Total Cycles",
    "kpi.macros": "Macroinstructions",
    "kpi.cpiBase": "Base CPI",
    "kpi.cpiEff": "Effective CPI",
    "kpi.ramTraffic": "RAM Traffic",
    "kpi.amat": "AMAT",
    "kpi.dirty": "Dirty Lines",
    "kpi.3cs": "3C Misses",
    "kpi.cyclesUnit": "cycles",
    "kpi.wordsUnit": "w",

    // Registers & MIR
    "regs.title": "Registers",
    "regs.col.reg": "Reg",
    "regs.col.dec": "S16",
    "regs.col.u16": "U16",
    "regs.col.hex": "Hex",
    "regs.col.bin": "Binary",
    "mir.title": "MIR Decoder (32-bit)",
    "mir.current": "Current Microinstruction",
    "mir.next": "Next",
    "mir.fields": "Control Fields",

    // Listing & Memory
    "listing.title": "Assembled Listing",
    "listing.col.bp": "BP",
    "listing.col.addr": "Addr",
    "listing.col.label": "Label",
    "listing.col.source": "Source",
    "listing.col.hex": "Hex",
    "mem.title": "Main Memory (4096 × 16-bit)",
    "mem.filter": "Filter address, label, or instruction...",
    "mem.col.addr": "Addr",
    "mem.col.label": "Label",
    "mem.col.hex": "Hex",
    "mem.col.s16": "S16",
    "mem.col.u16": "U16",
    "mem.col.disasm": "Disassembly",
    "mem.empty": "No memory words match the filter.",

    // ROM
    "rom.title": "Control Store (ROM 256 × 32-bit)",
    "rom.col.bp": "BP",
    "rom.col.mpc": "MPC",
    "rom.col.hex": "Hex",
    "rom.col.micro": "Microinstruction",
    "rom.col.comment": "Comment",

    // History
    "hist.title": "Execution History",
    "hist.filter": "Filter cycle, PC, microinstruction, or cache...",
    "hist.exportCsv": "Export CSV",
    "hist.exportJson": "Export JSON",
    "hist.col.cycle": "Cycle",
    "hist.col.mpc": "MPC",
    "hist.col.pc": "PC",
    "hist.col.ac": "AC",
    "hist.col.micro": "Microinstruction",
    "hist.col.cache": "Cache",
    "hist.empty": "No cycles executed yet.",
    "hist.exportedCsv": "History exported as CSV.",
    "hist.exportedJson": "History exported as JSON.",

    // Breakpoint button labels
    "bp.togglePc": "Toggle breakpoint at PC {addr}",
    "bp.toggleMpc": "Toggle breakpoint at MPC {addr}",
    "bp.clearedAsm": "PC breakpoints cleared.",
    "bp.clearedRom": "MPC breakpoints cleared.",

    // Cache Config & Display
    "cache.title": "L1 Cache Subsystem (I-Cache & D-Cache)",
    "cache.mode": "Mapping",
    "cache.mode.direto": "Direct-Mapped (1-way)",
    "cache.mode.assoc2": "2-Way Set Associative",
    "cache.mode.assoc4": "4-Way Set Associative",
    "cache.mode.fa4": "Fully Associative (4 lines)",
    "cache.mode.fa8": "Fully Associative (8 lines)",
    "cache.sets": "Sets",
    "cache.block": "Words / Block",
    "cache.repl": "Replacement",
    "cache.write": "Write Policy",
    "cache.write.wt": "Write-Through",
    "cache.write.wb": "Write-Back",
    "cache.alloc": "Write Allocation",
    "cache.alloc.wa": "Write-Allocate",
    "cache.alloc.nwa": "No-Write-Allocate",
    "cache.penalty": "Miss Penalty",
    "cache.apply": "Apply Cache",
    "cache.flush": "Flush D-Cache",
    "cache.compare": "Compare 6 Scenarios",
    "cache.applied": "Cache configuration applied (CPU reset).",
    "cache.flushed": "D-Cache flushed ({wb} write-back(s) written to RAM).",
    "cache.icache": "I-Cache (Instructions)",
    "cache.dcache": "D-Cache (Data)",
    "cache.col.set": "Set",
    "cache.col.way": "Way",
    "cache.col.v": "V",
    "cache.col.d": "D",
    "cache.col.tag": "Tag",
    "cache.col.base": "Base",
    "cache.col.words": "Words",
    "cache.col.meta": "Meta",
    "cache.waitingAccess": "Waiting for first cache access",
    "cache.noAccess": "No access",
    "cache.evict": "Eviction",
    "cache.wb": "Write-Back",
    "cache.wt": "Write-Through",
    "cache.stall": "Stall",
    "cache.tag": "Tag",
    "cache.index": "Index",
    "cache.offset": "Offset",
    "cache.hit": "HIT",
    "cache.miss": "MISS",
    "cache.3c.compulsory": "Compulsory",
    "cache.3c.capacity": "Capacity",
    "cache.3c.conflict": "Conflict",
    "cache.infoFmt": "{mode} • {sets}×{ways} • B={block} • {repl} • T:{t}/I:{i}/O:{o} bits",
    "cache.compareTitle": "Cache Architecture Comparison",
    "cache.cmp.config": "Scenario",
    "cache.cmp.hitRate": "Hit Rate",
    "cache.cmp.misses": "Misses",
    "cache.cmp.amat": "AMAT",
    "cache.cmp.stalls": "Stalls",
    "cache.cmp.cycles": "Total Cycles",
    "cache.cmp.ram": "RAM Traffic",
    "cache.cmp.best": "Best",
    "cache.cmp.done": "Comparison complete ({n} scenarios).",
    "cache.cmp.barsCycles": "Total Cycles",
    "cache.cmp.barsRam": "RAM Traffic (words)",

    // Standalone Cache Lab
    "lab.title": "Standalone Cache Lab",
    "lab.subtitle": "Experiment with manual address traces (R/W) across cache geometries and policies.",
    "lab.preset": "Sample trace",
    "lab.traceLabel": "Address trace (one per line, e.g. R 0x010 or W 24)",
    "lab.run": "Simulate Trace",
    "lab.flush": "Clear / Reset",
    "lab.compare": "Compare 6 Scenarios",
    "lab.summary": "Simulation Summary",
    "lab.tableTitle": "Final Cache State",
    "lab.eventsTitle": "Access Events",
    "lab.traceDone": "Trace simulated: {n} access(es), Hit Rate {hr}%.",
    "lab.traceEmpty": "Enter at least one valid address access in the trace.",
    "lab.events.col.step": "#",
    "lab.events.col.op": "Op",
    "lab.events.col.addr": "Addr",
    "lab.events.col.result": "Result",
    "lab.events.col.3c": "3C Type",
    "lab.events.col.detail": "Details",

    // Converter & IEEE-754
    "conv.title": "16-bit Converter & ALU",
    "conv.subtitle": "Two's complement representation, clickable bit toggles, and ALU flag inspector.",
    "conv.dec": "Signed Decimal (S16: -32768 to 32767)",
    "conv.u16": "Unsigned (U16: 0 to 65535)",
    "conv.hex": "Hexadecimal (0x0000 to 0xFFFF)",
    "conv.oct": "Octal (0 to 177777)",
    "conv.bitsTitle": "Bits (15 → 0) — click to toggle",
    "conv.ones": "One's Complement",
    "conv.twos": "Two's Complement (-x)",
    "conv.twosSteps": "Two's Complement Step-by-Step",
    "conv.invalidInput": "Invalid value for base {base}.",
    "alu.title": "16-bit ALU Simulator",
    "alu.a": "Operand A (S16)",
    "alu.b": "Operand B (S16)",
    "alu.op": "Operation",
    "alu.result": "Result",
    "alu.flags": "Flags (N / Z / C / V)",
    "ieee.title": "IEEE-754 Inspector (Single Precision 32-bit)",
    "ieee.value": "Decimal value (e.g. -12.75, 0.1, Infinity, NaN)",
    "ieee.bits": "32 bits (binary or hex)",
    "ieee.sign": "Sign (1 bit)",
    "ieee.exp": "Exponent (8 bits)",
    "ieee.mantissa": "Mantissa (23 bits)",
    "ieee.hex": "Hexadecimal",
    "ieee.class": "Classification",
    "ieee.formula": "Decoded formula",

    // Share & Clipboard
    "share.copied": "Shareable link with code copied to clipboard!",
    "share.fallback": "Shareable link updated in the address bar (copy manually).",
    "share.restored": "Code restored from shared link.",

    // SVG labels
    "svg.ramTraffic": "RAM: {w} w",
    "svg.cacheMini": "{hr}% ({h}H/{m}M)",
    "svg.noOp": "NO",
    "svg.rshift": "RSH",
    "svg.lshift": "LSH",
    "svg.branch": "BR",
    "svg.seqNext": "SEQ",
  },
};

function detectInitialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "pt" || saved === "en") return saved;
  } catch {
    // Ignore storage errors (private mode / restricted context).
  }
  const navLang = (typeof navigator !== "undefined" && (navigator.language || navigator.userLanguage)) || "";
  if (/^en\b/i.test(navLang)) return "en";
  return "pt";
}

let currentLang = detectInitialLang();

/**
 * Returns active UI language code ("pt" | "en").
 */
export function getLang() {
  return currentLang;
}

/**
 * Updates UI language, persists in localStorage, and updates <html lang>.
 */
export function setLang(lang) {
  currentLang = lang === "en" ? "en" : "pt";
  try {
    localStorage.setItem(STORAGE_KEY, currentLang);
  } catch {
    // Ignore storage errors.
  }
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.lang = currentLang === "pt" ? "pt-BR" : "en";
  }
  return currentLang;
}

/**
 * Toggles language between Portuguese and English.
 */
export function toggleLang() {
  return setLang(currentLang === "pt" ? "en" : "pt");
}

/**
 * Translates a key with optional {param} interpolation.
 */
export function t(key, params = {}) {
  const dict = MESSAGES[currentLang] || MESSAGES.pt;
  let str = dict[key] ?? MESSAGES.pt[key] ?? key;
  if (params && typeof params === "object") {
    for (const [k, v] of Object.entries(params)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

/**
 * Applies translations to DOM elements carrying data-i18n* attributes.
 */
export function applyI18nToDom(root = document) {
  if (!root || !root.querySelectorAll) return;

  if (root === document && document.documentElement) {
    document.documentElement.lang = currentLang === "pt" ? "pt-BR" : "en";
  }

  root.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (key) el.textContent = t(key);
  });

  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (key) el.setAttribute("placeholder", t(key));
  });

  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const key = el.getAttribute("data-i18n-title");
    if (key) el.setAttribute("title", t(key));
  });

  root.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
    const key = el.getAttribute("data-i18n-aria-label");
    if (key) el.setAttribute("aria-label", t(key));
  });
}
