# MIC-1 Web Studio

Bancada educacional **100% client-side** (JavaScript ES Modules, sem build step e sem backend) para estudo de Arquitetura e Organização de Computadores diretamente no navegador.

> **Aviso de não afiliação:** projeto independente e de código aberto inspirado nos conceitos clássicos de MIC-1 / MAC-1. Não é afiliado, endossado ou patrocinado por Andrew S. Tanenbaum ou Pearson Education.

## Ferramentas incluídas

1. **Simulador MIC-1 / MAC-1**
   - Montador MAC-1 com editor de numeração de linhas sincronizada, rótulos, comentários, 23 macroinstruções padrão, pseudo-instrução `HALT` e diretivas (`ORG`, `EQU`, `DATA`, `.BLOCK`).
   - Caminho de dados SVG interativo com barramentos A/B/C, Latch A/B, AMUX, ULA, Deslocador, MAR/MBR, Unidade de Controle (ROM 256×32, MIR, MPC, Incrementador, MMUX) e hierarquia L1 (I-Cache, D-Cache, RAM 4K×16).
   - Execução por **Subciclo** (4 fases do clock), **Micro**, **Macro** ou contínua (**Play** com velocidade configurável), **Desfazer (Undo)**, breakpoints em PC/MPC, histórico filtrável com exportação CSV/JSON, compartilhamento por link (`#`) e impressão de **Relatório PDF**.
2. **Laboratório Independente de Cache L1**
   - Simulação de traces manuais (`R`/`W` em decimal ou hex) com mapeamento direto, associativo por conjuntos (2/4 vias) ou totalmente associativo (4/8 linhas).
   - Políticas `LRU`, `FIFO`, `Random`; `Write-Through` vs. `Write-Back`; `Write-Allocate` vs. `No-Write-Allocate`; penalidade configurável; cálculo de **AMAT**, tráfego de RAM, classificação dos **3Cs** (Compulsório, Capacidade e Conflito) e comparativo de 6 cenários.
3. **Conversor 16-bit, ULA & IEEE-754**
   - Conversão sincronizada entre Decimal com sinal (`S16`), sem sinal (`U16`), Hexadecimal, Octal e tira clicável de 16 bits, com passo a passo de complemento de 1 e 2.
   - Simulador de ULA 16-bit com operações lógicas/aritméticas e flags `N / Z / C / V`.
   - Inspetor bidirecional **IEEE-754 (32 bits)** decompondo sinal, expoente enviesado, mantissa, classificação e fórmula.

## Como rodar localmente

Por usar ES Modules (`<script type="module">`), sirva o diretório com um servidor HTTP local:

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000` no navegador. (Alternativa: `npm run serve`.)

## Como rodar os testes

Os testes automatizados da engine rodam via Node.js nativo (`node:test`), sem dependências externas:

```bash
node --test tests/engine.test.mjs
```

(Ou `npm test`.)

## Como ativar o GitHub Pages

O repositório já inclui o workflow oficial em `.github/workflows/pages.yml` usando `actions/deploy-pages@v4`:

1. No GitHub, acesse **Settings → Pages**.
2. Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. Faça push na branch `main` (ou dispare manualmente na aba **Actions → Deploy to GitHub Pages**).
4. O site será publicado em `https://damascenogn.github.io/mic1-web-studio/`.

## Domínio próprio e monetização opcional (`src/config.js`)

### Trocar para domínio próprio
1. Configure o DNS do domínio conforme a documentação do GitHub Pages e informe o domínio em **Settings → Pages → Custom domain**.
2. Substitua `https://damascenogn.github.io/mic1-web-studio/` pela URL final em:
   - `robots.txt`
   - `sitemap.xml`
   - `<link rel="canonical">` e tags `og:url` em `index.html`, `about.html`, `privacy.html` e `terms.html`
   - `JSON-LD` e cabeçalho de impressão em `index.html`

### Plugar Google AdSense ou EthicalAds
Por padrão, os anúncios ficam **desativados** e o slot `.ad-slot` permanece oculto em `src/config.js` sem causar *layout shift*. Para ativar no futuro:

1. Edite `APP_CONFIG.ads` em `src/config.js`:
   - **AdSense:** defina `enabled: true`, `provider: "adsense"`, `adsenseClient: "ca-pub-XXXXXXXXXXXXXXXX"`, `adsenseSlotMid: "XXXXXXXXXX"` e inclua o script oficial do AdSense (`pagead2.googlesyndication.com/pagead/js/adsbygoogle.js`).
   - **EthicalAds:** defina `enabled: true`, `provider: "ethicalads"`, `ethicalAdsPublisher: "seu-id"` e carregue `ethicalads.min.js`.
2. Revise `privacy.html` para refletir o provedor ativo e, se aplicável ao público da UE/EEE, adicione aviso de consentimento de cookies (CMP).

## Estrutura do projeto

```text
mic1-web-studio/
├── index.html                  # Interface principal, SVG MIC-1 e guia didático SEO
├── about.html                  # Sobre e aviso de não afiliação
├── privacy.html                # Política de Privacidade (LGPD / GDPR / AdSense)
├── terms.html                  # Termos de Uso
├── favicon.svg                 # Ícone vetorial
├── manifest.webmanifest        # Metadados PWA básicos
├── robots.txt                  # Regras para buscadores
├── sitemap.xml                 # Mapa XML de URLs
├── styles/main.css             # Design system editorial responsivo + @media print
├── src/                        # Engine MIC-1, Cache, Conversor, UI e i18n (ES Modules)
├── tests/engine.test.mjs       # Testes unitários da engine
├── .github/workflows/pages.yml # Deploy automático no GitHub Pages
└── LICENSE                     # Licença MIT
```

## English Summary

**MIC-1 Web Studio** is a free, zero-dependency, 100% client-side educational workbench for Computer Architecture courses:

- **MIC-1 / MAC-1 Simulator:** interactive SVG datapath, 4-subcycle clock stepper, 23 MAC-1 instructions + `HALT` + assembler directives, breakpoints, undo, CSV/JSON history export, shareable hash links, and print-ready PDF lab reports.
- **Standalone L1 Cache Lab:** direct-mapped, 2/4-way set-associative, and fully associative caches with LRU/FIFO/Random, Write-Through/Write-Back, Write-Allocate/No-Write-Allocate, AMAT, 3C miss classification, and 6-scenario comparison.
- **16-bit, ALU & IEEE-754 Converter:** live S16/U16/Hex/Oct/clickable-bits conversion, two's complement walkthrough, 16-bit ALU with N/Z/C/V flags, and 32-bit IEEE-754 float inspector.

Run locally with `python3 -m http.server 8000` and execute engine tests with `node --test tests/engine.test.mjs`.

*Independent educational project — not affiliated with Andrew S. Tanenbaum or Pearson Education.*

## Licença

[MIT](LICENSE) © 2026 Nicolas Damasceno de Souza
