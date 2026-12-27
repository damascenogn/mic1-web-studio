# MIC-1 Web Studio

Bancada educacional **100% client-side** (JavaScript ES Modules, sem build step e sem backend) para estudo de Arquitetura e Organização de Computadores diretamente no navegador, agora em arquitetura **multi-página HTML dedicada PT-BR + EN (12 páginas)**.

> **Aviso de não afiliação:** projeto independente e autoral sob licença MIT, inspirado nos conceitos clássicos de MIC-1 / MAC-1. Não é afiliado, endossado ou patrocinado por Andrew S. Tanenbaum ou Pearson Education.

## Páginas geradas (PT-BR e EN)

| Ferramenta / Página | Português (PT-BR) | English (EN) |
| --- | --- | --- |
| Simulador MIC-1 / MAC-1 | `index.html` (`/`) | `en/index.html` (`/en/`) |
| Laboratório de Cache L1 | `cache-lab/index.html` (`/cache-lab/`) | `en/cache-lab/index.html` (`/en/cache-lab/`) |
| Conversor 16-bit, ULA & IEEE-754 | `converter/index.html` (`/converter/`) | `en/converter/index.html` (`/en/converter/`) |
| Sobre / About | `about.html` | `en/about.html` |
| Privacidade / Privacy | `privacy.html` | `en/privacy.html` |
| Termos / Terms | `terms.html` | `en/terms.html` |

Todas as 12 páginas HTML e o `sitemap.xml` (com `xhtml:link rel="alternate" hreflang`) são gerados de forma determinística e sem dependências externas por:

```bash
node scripts/generate-pages.mjs
```

> Nunca edite manualmente os 12 HTMLs sem refletir a alteração em `scripts/generate-pages.mjs`.

## Ferramentas incluídas

1. **Simulador MIC-1 / MAC-1** — Montador MAC-1 com editor sincronizado, 23 macroinstruções + `HALT` + diretivas (`ORG`, `EQU`, `DATA`, `.BLOCK`), caminho de dados SVG animado, ciclo de 4 subciclos, ROM 256×32, breakpoints PC/MPC, Undo, Play (`Subciclo` / `Micro` / `Macro`), exportação CSV/JSON, compartilhamento via hash (`#`) e relatório PDF.
2. **Laboratório Independente de Cache L1** — Traces manuais `R`/`W`, mapeamento direto, associativo 2/4 vias e totalmente associativo (4/8 linhas), `LRU`/`FIFO`/`Random`, `Write-Through`/`Write-Back`, `Write-Allocate`/`No-Write-Allocate`, penalidade `0..12`, AMAT, classificação dos **3Cs** e comparativo de 6 cenários.
3. **Conversor 16-bit, ULA & IEEE-754** — Conversão `S16`/`U16`/Hex/Octal com bits clicáveis, passo a passo de complemento de 2, mini-ULA com flags `N/Z/C/V` e inspetor bidirecional IEEE-754 de 32 bits.

## Como rodar localmente e testar

Sirva o diretório via HTTP local (necessário para ES Modules):

```bash
python3 -m http.server 8000
```

Acesse `http://localhost:8000` (ou `/cache-lab/`, `/converter/`, `/en/`).

Testes automatizados (Node.js nativo):

```bash
node --test tests/engine.test.mjs
```

(Ou `npm test`.)

## Deploy e infraestrutura

- **GitHub Pages (`.github/workflows/pages.yml`):** no push em `main`, o workflow monta uma pasta limpa `_site/` contendo **apenas** arquivos públicos web (`index.html`, `about.html`, `privacy.html`, `terms.html`, `cache-lab/`, `converter/`, `en/`, `assets/`, `src/`, `styles/`, `favicon.svg`, `manifest.webmanifest`, `robots.txt`, `sitemap.xml`) — excluindo `tests/`, `scripts/`, `package.json` e `README.md`.
- **Cloudflare Pages (`_headers`):** inclui cabeçalhos `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` e `Cache-Control` para `/assets/*` e `/styles/*`.
- **Anúncios (`ads.txt.example`):** template pronto para renomear para `ads.txt` apenas quando Google AdSense for ativado.

## Checklist de 3 passos manuais para lançamento em domínio próprio

1. **Domínio próprio:** aponte o DNS para GitHub Pages ou Cloudflare Pages e substitua `https://damascenogn.github.io/mic1-web-studio` em `scripts/generate-pages.mjs` e `robots.txt`; depois execute `node scripts/generate-pages.mjs` para regerar as 12 páginas e o `sitemap.xml`.
2. **E-mail de contato real:** troque o placeholder `contato@SEU-DOMINIO.com` em `scripts/generate-pages.mjs` e execute `node scripts/generate-pages.mjs`.
3. **Monetização opcional (`src/config.js`):** por padrão, anúncios ficam desativados (`.ad-slot--hidden` e `#consent-banner` oculto). Para ativar:
   - **AdSense:** preencha `enabled: true`, `provider: "adsense"`, `adsenseClient`, `adsenseSlotMid` (e `requireConsent: true` se aplicável), e renomeie `ads.txt.example` → `ads.txt` com seu Publisher ID.
   - **EthicalAds:** preencha `enabled: true`, `provider: "ethicalads"` e `ethicalAdsPublisher`.

## Estrutura do projeto

```text
mic1-web-studio/
├── scripts/generate-pages.mjs  # Gerador determinístico (12 HTMLs + sitemap.xml)
├── index.html                  # Simulador MIC-1 (PT-BR)
├── cache-lab/index.html        # Lab de Cache L1 (PT-BR)
├── converter/index.html        # Conversor 16-bit & IEEE-754 (PT-BR)
├── en/                         # Espelho completo em inglês (6 páginas)
├── about.html / privacy.html / terms.html
├── assets/                     # og-image.png, icon-192.png, icon-512.png, apple-touch-icon.png
├── styles/main.css             # Design system editorial responsivo + reduced-motion + print ativo
├── src/                        # Engine, UI e i18n (ES Modules, zero deps)
├── _headers                    # Cabeçalhos de segurança e cache (Cloudflare Pages)
├── ads.txt.example             # Template AdSense
├── manifest.webmanifest        # PWA com ícones PNG + SVG
├── robots.txt / sitemap.xml    # SEO multi-idioma com hreflang
└── .github/workflows/pages.yml # Publicação limpa via _site/
```

## English Summary

**MIC-1 Web Studio** is a free, zero-dependency, 100% client-side multi-page Computer Architecture workbench (12 static HTML pages across PT-BR and EN generated deterministically via `node scripts/generate-pages.mjs`).

- Run locally: `python3 -m http.server 8000`
- Run tests: `node --test tests/engine.test.mjs`
- Hosting: `.github/workflows/pages.yml` deploys a clean `_site/` artifact; `_headers` provides Cloudflare Pages CSP/security headers; `ads.txt.example` is ready for optional AdSense activation in `src/config.js`.

*Independent educational project — not affiliated with Andrew S. Tanenbaum or Pearson Education.*

## Licença

[MIT](LICENSE) © 2026 Nicolas Damasceno de Souza
