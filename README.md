# MIC-1 Web Studio

Portal educacional **100% client-side** (JavaScript ES Modules, zero dependências externas, sem build step) para Arquitetura e Organização de Computadores. Combina **3 ferramentas interativas isoladas** com um **Livro Vivo em 4 módulos**, **Biblioteca de Artigos**, **Banco de Exercícios Resolvidos com Simulado**, **Referência Técnica MAC-1** e **Glossário Visual** — totalizando **50 páginas HTML estáticas (25 PT-BR + 25 EN)**.

> **Aviso de não afiliação:** projeto independente e autoral sob licença MIT, inspirado nos conceitos clássicos de MIC-1 / MAC-1. Não é afiliado, endossado ou patrocinado por Andrew S. Tanenbaum ou Pearson Education.

## Arquitetura do Portal (50 páginas)

| Seção | Português (PT-BR) | English (EN) | Qtd. |
| --- | --- | --- | --- |
| Portal Hub | `index.html` (`/`) | `en/index.html` (`/en/`) | 2 |
| Ferramentas isoladas | `mic1/`, `cache-lab/`, `converter/` | `en/mic1/`, `en/cache-lab/`, `en/converter/` | 6 |
| Livro Vivo (Trilhas) | `trilhas/` + 4 capítulos | `en/tracks/` + 4 chapters | 10 |
| Biblioteca de Artigos | `artigos/` + 4 artigos | `en/articles/` + 4 articles | 10 |
| Exercícios & Simulado | `exercicios/` + 6 resolvidos | `en/exercises/` + 6 solved | 14 |
| Referência MAC-1 & Glossário | `referencia/` | `en/reference/` | 2 |
| Institucionais / Legais | `about.html`, `privacy.html`, `terms.html` | `en/about.html`, `en/privacy.html`, `en/terms.html` | 6 |

Todas as **50 páginas** (idioma único puro por DOM, sem duplicação PT/EN na mesma página) e o `sitemap.xml` (com `xhtml:link rel="alternate" hreflang`) são gerados de forma determinística por:

```bash
node scripts/generate-pages.mjs
```

Os conteúdos vivem em módulos dedicados:
- `scripts/content/tracks-and-articles.mjs` (4 módulos do Livro Vivo, 4 artigos aprofundados e guias das 3 ferramentas)
- `scripts/content/exercises-and-ref.mjs` (6 exercícios resolvidos, 5 questões de simulado por idioma, 25 entradas MAC-1 e 18 termos de glossário com SVGs inline)

## Entrypoints client-side

- **`src/portal.js`** — entrypoint leve para Hub, Trilhas, Artigos, Exercícios, Referência e páginas legais (menu mobile, consentimento, ad slots e mini-widgets interativos reais via `src/ui/live-widgets.js`).
- **`src/main.js`** — carregado apenas nas 6 páginas isoladas de ferramenta (`/mic1/`, `/cache-lab/`, `/converter/` e espelhos `/en/`).

## Como rodar localmente e testar

```bash
python3 -m http.server 8000
```

Abra `http://localhost:8000`. Para rodar os testes automatizados da engine e integridade:

```bash
npm test
```

## Deploy e configuração

- **GitHub Pages (`.github/workflows/pages.yml`):** no push em `main`, copia somente arquivos públicos web (`index.html`, `about.html`, `privacy.html`, `terms.html`, `mic1`, `cache-lab`, `converter`, `trilhas`, `artigos`, `exercicios`, `referencia`, `en`, `assets`, `src`, `styles`, `favicon.svg`, `manifest.webmanifest`, `robots.txt`, `sitemap.xml`) para `_site/`.
- **Cloudflare Pages (`_headers`):** CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` e cache longo para `/assets/*`.
- **Checklist manual para domínio próprio / anúncios:**
  1. Troque `https://damascenogn.github.io/mic1-web-studio` em `scripts/generate-pages.mjs` e `robots.txt` e rode `node scripts/generate-pages.mjs`.
  2. Substitua o placeholder `contato@SEU-DOMINIO.com` em `scripts/generate-pages.mjs` e `src/config.js`.
  3. Anúncios ficam desativados por padrão. Para ativar Google AdSense ou EthicalAds, ajuste `APP_CONFIG.ads` em `src/config.js` e renomeie `ads.txt.example` para `ads.txt`.

## English Summary

**MIC-1 Web Studio** is a free, zero-dependency, 100% client-side Computer Architecture portal comprising **50 deterministic static HTML pages** (25 PT-BR + 25 EN): 3 standalone tools (`mic1/`, `cache-lab/`, `converter/`), a 4-chapter Living Book with live embedded widgets, 4 in-depth articles, 6 step-by-step solved exercises + quick quiz, a searchable 25-entry MAC-1 reference + 18-term visual SVG glossary, and GDPR/LGPD legal pages.

Generate all pages and `sitemap.xml` with `node scripts/generate-pages.mjs`. Serve locally with `python3 -m http.server 8000`.

*Independent educational project — not affiliated with Andrew S. Tanenbaum or Pearson Education.*

## Licença

[MIT](LICENSE) © 2026 Nicolas Damasceno de Souza
