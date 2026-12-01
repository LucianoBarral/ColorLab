# ColorLab — ETAPA 1: Planejamento

> **Status:** proposta aguardando aprovação. Nenhum código foi escrito nesta etapa.
> **Data:** 2026-11-29

---

## 1. Análise da proposta

O ColorLab é uma **ferramenta educativa** de álgebra linear aplicada a cores, não um editor de imagens. Toda decisão técnica abaixo é subordinada a três princípios:

1. **A matemática é visível.** Cada pixel transformado deve poder ser explicado por uma conta mostrada na tela (matriz × vetor). Nada de `filter: sepia()` em CSS escondendo o cálculo.
2. **Honestidade matemática.** A interface distingue explicitamente o que é *linear*, *afim* e *não linear* (clipping, arredondamento, gama). Nunca afirma que "tudo é linear".
3. **Honestidade científica.** Simulações de daltonismo são aproximações computacionais de um modelo publicado (Machado et al., 2009); o Desafio das Cores não é teste clínico e a pontuação não é diagnóstico.

### Escopo funcional resumido

| Módulo | Núcleo matemático | Requisito crítico |
|---|---|---|
| 1. Estúdio de Filtros | `T(v) = A·v (+ b)` sobre RGB | Matriz editável ao vivo, inspetor de pixel com a conta, propriedades e composição |
| 2. Simulador de Daltonismo | `v_lin' = M(s)·v_lin`, com sRGB ↔ RGB linear | Coeficientes de Machado 2009, severidade 0–1, espaço de cor correto |
| 3. Desafio das Cores | Pontos coloridos em linhas de confusão + simulação | Placas geradas proceduralmente, ΔE medido antes/depois da simulação |

---

## 2. Dificuldades técnicas identificadas

| # | Dificuldade | Por que é difícil | Mitigação planejada |
|---|---|---|---|
| D1 | **Espaço de cor do modelo de Machado** | As matrizes do artigo operam em RGB **linear**; aplicá-las direto em valores sRGB codificados (0–255) produz resultados incorretos — erro comum em implementações publicadas. | Pipeline explícito: decodificar sRGB → linear → `M·v` → codificar sRGB. A conversão é mostrada na interface. Verificação na Etapa 2 contra a página oficial dos autores. |
| D2 | **Exemplos didáticos vs. correção física** | O exemplo do enunciado (`[200,100,50] → [200,50,50]`) só funciona em valores codificados. Filtros clássicos (sépia, cinza) também são definidos historicamente sobre valores codificados. | Estúdio opera por padrão em **sRGB codificado** (bate com os exemplos de sala de aula), com alternador "RGB linear" para quem quiser comparar. O Simulador opera **sempre** em linear, como o modelo exige. |
| D3 | **Imagens de alta resolução** | Uma foto de celular de 24 MP ocupa ~96 MB em RGBA; processar em tempo real na thread principal trava a interface. iOS Safari limita a área de canvas (~16,7 MP). | Pré-visualização reduzida (≤ ~1,5 MP) processada em Web Worker; exportação na resolução original em Worker, em faixas (tiles) quando necessário. |
| D4 | **Precisão numérica** | `Uint8ClampedArray` arredonda e satura silenciosamente — o que destrói a verificação de aditividade/homogeneidade. | Núcleo trabalha em `Float32Array`/`number`; clipping e arredondamento são etapas explícitas e separadas, exibidas como "operações não lineares". |
| D5 | **Composição vs. filtros em sequência** | `B·(A·v)` = `(BA)·v` só vale sem clipping entre as etapas. Aplicar filtros salvos como imagens 8 bits quebra a igualdade. | Mostrar as duas vias lado a lado e **contar** (de verdade) quantos pixels diferem entre "produto de matrizes" e "filtros em sequência com clipping". |
| D6 | **Placas estilo Ishihara proceduralmente** | Gerar pontos sem sobreposição, esconder um dígito, e escolher cores que se confundam *apenas* sob certa deficiência. Pistas de luminância entregam a resposta. | Empacotamento de círculos por amostragem de Poisson; máscara do dígito renderizada em canvas oculto; cores escolhidas ao longo de linhas de confusão; variação aleatória de luminância para eliminar a pista de brilho. ΔE calculado e exibido. |
| D7 | **Tritanopia no modelo de Machado** | *(Corrigido na Etapa 2.)* Os autores declaram que o modelo **não se destina à tritanopia**: simula apenas tritanomalia, como aproximação. Ver [02 §5.5](02-fundamentacao-matematica.md). | Usar a matriz tritan de Machado **rotulada como aproximação** e documentar a limitação na interface e no README. |
| D8 | **Formatos de imagem** | HEIC não é decodificado pela maioria dos navegadores; imagens Display P3 / com perfil ICC; orientação EXIF. | `createImageBitmap` (respeita EXIF); `getImageData` com `colorSpace: 'srgb'`; mensagem de erro clara para formatos não suportados; limite de tamanho com aviso. |
| D9 | **Acessibilidade de um app sobre cor** | Ironia evidente: um app sobre daltonismo não pode depender só de cor. Sliders de comparação e seletores de pixel costumam ser inacessíveis por teclado. | Estados sempre com texto + ícone; slider de comparação com `role="slider"` e setas; inspetor de pixel movível por setas; contraste WCAG 2.2 AA; `prefers-reduced-motion`. |
| D10 | **GitHub Pages com repositório privado** | No plano gratuito, Pages só publica repositórios **públicos**. O repositório `LucianoBarral/ColorLab` está **privado** hoje. | Decisão do dono do repositório (ver §12). |
| D11 | **Estabilidade na apresentação** | Wi-Fi de auditório falha. | PWA com cache offline + instruções para rodar localmente (`npm run preview`). |

---

## 3. Comparação de tecnologias

### 3.1 Linguagem / runtime de processamento

| Opção | Prós | Contras | Veredito |
|---|---|---|---|
| **TypeScript no navegador** | Roda 100% client-side, tipagem ajuda na matemática, testável com Vitest, hospedagem estática | Mais lento que nativo (irrelevante para 3×3 por pixel) | ✅ **Escolhido** |
| Python + NumPy/SciPy (backend) | Ótimo para prototipar | Exige servidor; imagens sairiam do dispositivo (fere privacidade e hospedagem estática) | ❌ |
| Pyodide (Python no navegador) | Sem servidor | ~10 MB de download, inicialização lenta, ruim em celular | ❌ |
| WebAssembly (Rust/C) | Rápido | Complexidade desnecessária: 9 multiplicações por pixel já são rápidas em JS | ❌ |

**Python** pode ser usado **apenas como ferramenta de verificação offline** na Etapa 2 (ex.: conferir coeficientes com um script NumPy independente), sem fazer parte do produto. Opcional.

### 3.2 Renderização / processamento de pixels

| Opção | Prós | Contras | Veredito |
|---|---|---|---|
| **Canvas 2D + Typed Arrays + Web Worker** | Uma única implementação (a mesma que é testada), suportada em todos os navegadores, resultado bit-a-bit idêntico ao exibido no inspetor de pixel | Mais lenta que GPU | ✅ **Escolhido** |
| WebGL2 (shader) | Muito rápido | Segunda implementação da mesma matemática → risco de divergência entre o que é testado e o que é exibido; leitura de pixels exata é delicada | ⏸ Reserva: só se a medição na Etapa 3 mostrar < 30 fps na pré-visualização |
| WebGPU | Moderno | Suporte ainda irregular, sem ganho real aqui | ❌ |
| Filtros CSS / SVG | Triviais | Escondem a matemática — **vedado pelo enunciado** | ❌ |

**Estimativa (a confirmar por medição na Etapa 3):** 1,5 MP × (3 LUT + 9 mult + 6 soma) ≈ 30 M operações → ~10–25 ms em JS moderno → tempo real viável em Worker.

### 3.3 Framework de interface

| Opção | Prós | Contras | Veredito |
|---|---|---|---|
| **React 18 + Vite** | Componentização madura para matrizes, sliders e painéis com muito estado; ecossistema de testes; listado no enunciado | ~45 KB gzip | ✅ **Escolhido** |
| Next.js | SSR/rotas | SSR é inútil num app 100% client-side com canvas; export estático do Next adiciona atrito no Pages | ❌ |
| Svelte | Bundle menor | Fora da lista sugerida; menor familiaridade para manutenção acadêmica | ❌ (alternativa válida) |
| Vanilla TS | Zero dependências | Três módulos com estado sincronizado viram código difícil de manter | ❌ |

### 3.4 Estilo

| Opção | Veredito |
|---|---|
| **CSS Modules + design tokens em CSS custom properties** | ✅ Escolhido. Zero dependência, tema claro/escuro por variáveis, identidade visual própria (evita a "cara de template" do Tailwind padrão). |
| Tailwind CSS | ❌ Dependência e configuração extra sem ganho real para um design system pequeno e autoral. |

---

## 4. Stack recomendada (com justificativa)

### Dependências de produção

| Pacote | Função | Justificativa |
|---|---|---|
| `react`, `react-dom` | UI | Ver §3.3 |
| `lucide-react` | Ícones | Conjunto consistente, *tree-shakable* (só os ícones usados entram no bundle), licença ISC |
| `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono` | Tipografia | Fontes **auto-hospedadas** → funcionam offline; Inter para texto, JetBrains Mono para matrizes e números (dígitos tabulares alinham colunas) |

**Total: 4 grupos de dependências de produção.** Sem roteador (rotas por `#hash` em ~30 linhas — evita o problema de 404 do GitHub Pages), sem biblioteca de estado (React `useReducer` + Context basta), sem KaTeX (matrizes 3×3 e vetores são renderizados com CSS Grid, mais leve e acessível).

### Dependências de desenvolvimento

| Pacote | Função | Justificativa |
|---|---|---|
| `vite`, `@vitejs/plugin-react`, `typescript` | Build e dev server | Build rápido, saída estática, suporte nativo a Web Workers (`new Worker(new URL(...), { type: 'module' })`) |
| `vitest` | Testes unitários do núcleo matemático | Mesmo pipeline do Vite, sem configuração extra |
| `fast-check` | Testes baseados em propriedades | Encaixe perfeito: testa `T(u+v) = T(u)+T(v)` e `T(kv) = kT(v)` com milhares de vetores aleatórios, não só 3 exemplos |
| `@playwright/test` + `@axe-core/playwright` | Testes E2E e acessibilidade | Verifica fluxos reais no navegador, ausência de erros no console e violações WCAG automatizáveis |
| `vite-plugin-pwa` | Funcionamento offline | Service worker gerado automaticamente; garante a apresentação sem internet |
| `eslint` + `typescript-eslint`, `prettier` | Qualidade de código | Padrão de mercado |

---

## 5. Necessidade de backend

**Não há necessidade de backend.** Todas as funcionalidades (decodificação de imagem, álgebra linear, simulação, geração de placas, exportação, pontuação) rodam no navegador.

Consequências positivas:
- **Privacidade:** imagens nunca saem do dispositivo. Sem upload, sem analytics, sem cookies.
- **Hospedagem gratuita e estática** (GitHub Pages).
- **Sem custo operacional** e sem superfície de ataque de servidor.

Pontuação do desafio é mantida apenas em memória durante a sessão (opcionalmente o melhor resultado em `localStorage`, sem dados pessoais).

---

## 6. Arquitetura

```
┌──────────────────────────── UI (React) ────────────────────────────┐
│  pages/  Home · Estúdio · Simulador · Desafio · Sobre              │
│  modules/ filter-studio · color-vision · color-challenge           │
│  components/ ui · layout · mathematics (MatrixView, VectorView,    │
│              EquationRow, PropertyCheck) · image (CompareSlider,   │
│              PixelInspector, Dropzone)                             │
└───────────────┬─────────────────────────────────▲──────────────────┘
                │ hooks/useImagePipeline           │ ImageBitmap / resultado
                ▼                                  │
┌──────────── workers/pipeline.worker.ts ──────────┴─────────────────┐
│  recebe: buffer da imagem + Transform (matriz, offset, espaço)     │
│  devolve: buffer processado (transferable, sem cópia)              │
└───────────────┬────────────────────────────────────────────────────┘
                ▼
┌──────────── core/ (TypeScript puro, ZERO dependência de DOM/React) ┐
│  linear-algebra/  Mat3, Vec3, mul, compose, det, inverse, lerp     │
│  color-spaces/    sRGB ↔ linear (fórmula IEC 61966-2-1 + LUTs)     │
│  transformations/ tipo Transform {kind: linear|affine, A, b}       │
│  filters/         catálogo de filtros com matriz + fonte           │
│  simulations/     Machado 2009: tabelas de severidade + interpol.  │
│  image-processing/ applyTransform(buffer, T, opts) — clip explícito│
│  challenge/       geração de placas, ΔE (CIELAB)                   │
└────────────────────────────────────────────────────────────────────┘
```

**Regra de ouro:** `core/` é testável em Node sem navegador. A UI e o Worker apenas chamam `core/`. O valor exibido no inspetor de pixel é calculado pela **mesma função** que processa a imagem — não há "versão de exibição" da matemática.

### Modelo de dados central

```ts
// esboço conceitual — não é código final
type Transform = {
  kind: 'linear' | 'affine';
  A: Mat3;            // 3×3
  b: Vec3;            // [0,0,0] quando linear
  space: 'srgb-encoded' | 'linear-rgb';
  source: Reference;  // de onde vieram os coeficientes
};
```

O pipeline é explícito e cada etapa é rotulada na interface:

```
decodificar (sRGB→linear, se aplicável) → A·v + b → [CLIPPING] → codificar → [ARREDONDAMENTO]
        não linear                         linear/afim  não linear  não linear   não linear
```

---

## 7. Estrutura de arquivos

```
ColorLab/
├── .github/workflows/deploy.yml     # build + testes + publicação no Pages
├── public/
│   ├── images/demo/                 # imagens de demonstração (licença registrada)
│   └── icons/                       # favicon, ícones PWA
├── src/
│   ├── core/                        # matemática pura (sem DOM)
│   │   ├── linear-algebra/
│   │   ├── color-spaces/
│   │   ├── transformations/
│   │   ├── filters/
│   │   ├── simulations/
│   │   ├── image-processing/
│   │   └── challenge/
│   ├── workers/pipeline.worker.ts
│   ├── hooks/                       # useImagePipeline, useImageImport, useTheme
│   ├── components/
│   │   ├── ui/                      # Button, Slider, Tabs, Toggle, Card, Toast
│   │   ├── layout/                  # Header, Nav, Footer, ThemeSwitch
│   │   ├── mathematics/             # MatrixView, MatrixEditor, VectorView, ColorSwatch
│   │   └── image/                   # Dropzone, CompareSlider, PixelInspector, ExportButton
│   ├── modules/
│   │   ├── filter-studio/
│   │   ├── color-vision/
│   │   └── color-challenge/
│   ├── pages/                       # Home, About
│   ├── styles/                      # tokens.css, globals.css
│   ├── router.ts                    # roteamento por hash
│   └── main.tsx
├── tests/
│   ├── unit/                        # espelha src/core (Vitest + fast-check)
│   └── e2e/                         # Playwright + axe
├── docs/
│   ├── 01-planejamento.md           # este documento
│   ├── 02-fundamentacao-matematica.md
│   ├── 03-referencias.md
│   ├── 04-apresentacao.md
│   └── ASSETS.md                    # origem e licença de cada imagem
├── README.md
└── package.json
```

---

## 8. Organização da interface

### Navegação
Barra superior fixa: **ColorLab** · Estúdio · Simulador · Desafio · Sobre · alternador de tema. Em celular, barra inferior com os 3 módulos (alcance do polegar).

### Página inicial
- Hero com a ideia central: um pixel `[R, G, B]ᵀ` animado sendo multiplicado por uma matriz (respeita `prefers-reduced-motion`).
- Três cartões de entrada para os módulos, cada um com a pergunta que responde ("O que uma matriz faz com uma cor?", "Como outra pessoa pode ver esta imagem?", "Você consegue ver o número?").
- Aviso curto: *ferramenta educativa, não diagnóstica; suas imagens não saem do seu dispositivo.*

### Layout dos módulos (desktop)
```
┌───────────────────────────────────────┬──────────────────────┐
│                                       │  Painel de controle  │
│     Área visual                       │  · filtro / tipo     │
│     (comparação antes|depois          │  · intensidade       │
│      com slider arrastável)           │  · espaço de cor     │
│                                       ├──────────────────────┤
│                                       │  Matriz atual        │
├───────────────────────────────────────┤  (editável/somente   │
│  Inspetor de pixel:                   │   leitura)           │
│  [R G B]ᵀ  →  A · v  =  [R' G' B']ᵀ   ├──────────────────────┤
│  conta passo a passo + amostras       │  Explicação          │
└───────────────────────────────────────┴──────────────────────┘
│  Abas inferiores: Propriedades · Composição · Linear×Afim×Não linear │
```
Tablet/celular: empilhamento vertical (imagem → controles → matriz → explicação), painéis recolhíveis.

### Identidade visual (proposta, refinada na Etapa 3)
- **Conceito:** "laboratório de precisão" — fundo neutro grafite/papel, a cor aparece **só** onde é conteúdo (imagens, amostras, matrizes coloridas por canal). Isso também evita que a própria interface interfira na percepção das imagens.
- Acento: um gradiente R→G→B discreto, usado apenas no logotipo e no indicador de foco.
- Tipografia: Inter (texto), JetBrains Mono (números, matrizes — dígitos tabulares).
- Canais identificados por **cor + letra** (R, G, B), nunca só por cor.

---

## 9. Plano de processamento de imagens

1. **Importação:** `<input type="file">` + arrastar-e-soltar + colar (Ctrl+V) → `createImageBitmap(file)` (respeita orientação EXIF). Validação de tipo e tamanho com mensagem clara.
2. **Duas resoluções:**
   - *Pré-visualização:* reduzida para ≤ ~1,5 MP (proporção mantida) — usada no tempo real.
   - *Original:* mantida como `ImageBitmap`; usada **somente** na exportação.
3. **Processamento:** Worker recebe `ArrayBuffer` (transferível, sem cópia) + `Transform`. Usa LUT de 256 entradas para sRGB→linear e LUT de 4096 entradas para linear→sRGB. Saída via `ImageData` → canvas.
4. **Tempo real:** alterações de slider/matriz são agrupadas por `requestAnimationFrame`; se um cálculo estiver em andamento, só a última requisição é processada (descarta intermediárias).
5. **Inspetor de pixel:** clique/toque (ou setas do teclado) seleciona coordenada na **imagem original**; o cálculo `A·v + b` é feito em `number` (precisão dupla) pela função do `core/` e exibido antes do clipping, depois do clipping e após arredondamento.
6. **Exportação:** processa a imagem original no Worker (em faixas se > 16 MP), gera PNG via `OffscreenCanvas.convertToBlob` (com *fallback* para `canvas.toBlob` no Safari antigo), download local.
7. **Fallback:** se `OffscreenCanvas`/Worker módulo indisponível, processamento na thread principal em faixas com `await` entre elas para não congelar.

---

## 10. Problemas de desempenho previstos

| Risco | Sintoma | Mitigação | Como será medido |
|---|---|---|---|
| Foto de 24+ MP | Travamento / falta de memória em celular | Pré-visualização reduzida; exportação em faixas | Teste E2E com imagem de 6000×4000 |
| Slider de matriz disparando dezenas de cálculos | Interface "atrasada" | Coalescência por `rAF` + descarte de requisições obsoletas | `performance.now()` no Worker, meta < 33 ms na pré-visualização |
| Geração de placas com milhares de pontos | Demora ao trocar de desafio | Amostragem de Poisson com grade espacial O(n); pré-gerar próxima placa | Meta < 200 ms por placa |
| Re-renderização React em cascata | Painéis piscando | Estado da imagem fora do React (refs); só metadados em estado | React Profiler |

---

## 11. Estratégia de testes

### 11.1 Unitários (`core/`, Vitest) — os mais importantes
- Multiplicação matriz×vetor e matriz×matriz contra resultados calculados à mão (incluindo o exemplo do enunciado `[200,100,50] → [200,50,50]`).
- Composição: `(BA)v == B(Av)` sem clipping; e um contraexemplo explícito **com** clipping onde a igualdade falha.
- Ordem: par de matrizes com `AB ≠ BA` documentado.
- sRGB ↔ linear: ida e volta, pontos de referência da norma IEC 61966-2-1 (incluindo o trecho linear abaixo de 0,04045).
- Machado 2009: cada matriz carregada confere com a tabela oficial; severidade 0 = identidade; interpolação entre níveis tabelados.
- Negativo é afim: `T(0) ≠ 0` (prova automática de que **não** é linear).
- Filtros de intensidade: `(1−t)I + tA` reproduz `I` em t=0 e `A` em t=1.

### 11.2 Baseados em propriedades (fast-check)
- Para qualquer matriz e quaisquer vetores reais: `T(u+v) ≈ T(u)+T(v)` e `T(kv) ≈ kT(v)` (tolerância de ponto flutuante).
- Para transformações afins: as propriedades **falham** (o teste afirma a falha).

### 11.3 E2E (Playwright)
- Fluxo completo de cada módulo; importar imagem (PNG, JPEG, WebP; formato inválido → mensagem de erro).
- Exportação gera arquivo com a **resolução original**.
- Nenhum erro no console durante os fluxos.
- Varredura axe-core em todas as páginas, temas claro e escuro.
- Viewports: 375 px, 768 px, 1440 px.
- Chromium, Firefox e WebKit.

### 11.4 Manual
- Navegação completa só por teclado; leitor de tela (NVDA) nos fluxos principais; `prefers-reduced-motion`.

---

## 12. Hospedagem e publicação

- **Plataforma:** Cloudflare Pages (https://colorlab-edu.pages.dev), via GitHub Actions + `wrangler pages deploy`, disparado a cada push na `main` **somente se checagem de tipos, testes unitários e testes de navegador (Chromium) passarem**.
- **Base path:** `/` (site na raiz de colorlab-edu.pages.dev); rotas por `#hash` (sem problema de 404 em atualização de página).
- **Offline:** `npm run build && npm run preview` documentado para uso sem internet. *(O PWA com service worker previsto aqui não foi implementado; ver INTENT em [05-apresentacao.md](05-apresentacao.md).)*
- **Repositório privado:** resolvido na Etapa 5 publicando no Cloudflare Pages, que aceita repositório privado; o código continua em `LucianoBarral/ColorLab`.
- **Segurança:** Content-Security-Policy via `<meta>` (sem scripts externos, sem `eval`), nenhuma requisição de rede em tempo de execução.

---

## 13. Funcionalidades por prioridade

### P0 — Versão mínima funcional (MVP)
- Núcleo matemático completo e testado (`core/`).
- Estúdio: importação (arquivo + arrastar), 3 imagens de demonstração, filtros vermelho/verde/azul/cinza/negativo/sépia/personalizado, matriz exibida, matriz 3×3 editável ao vivo, intensidade, slider antes/depois, restaurar, exportar.
- Simulador: protanopia/deuteranopia/tritanopia com Machado 2009 em RGB linear, severidade, matriz exibida, explicação de cada tipo.
- Desafio: placas procedurais, resposta por múltipla escolha, acerto/erro, pontuação, 3 níveis, reiniciar, tela de resultados.
- Home, navegação, tema claro/escuro, responsivo, aviso não-diagnóstico.
- Deploy funcionando.

### P1 — Completa o enunciado
- Inspetor de pixel com a conta passo a passo.
- Demonstrações interativas de aditividade e homogeneidade (com amostras de cor).
- Composição de transformações: produto de matrizes, ordem, comparação com filtros em sequência com clipping (contagem real de pixels divergentes).
- Painel "Linear × Afim × Não linear".
- Desafio visto através do simulador + ΔE antes/depois.
- Exemplos cotidianos (semáforo, gráficos, mapas, frutas maduras/verdes) no Simulador.
- PWA offline; página Sobre com referências.

### P2 — Lapidação
- Colar imagem (Ctrl+V); mais imagens de demonstração; animações refinadas; atalhos de teclado.

---

## 14. Requisitos mínimos da primeira versão funcional

Uma v0.1 é considerada pronta quando, **verificado em navegador real**:
1. Todos os itens P0 funcionam nos três navegadores principais.
2. Testes unitários do `core/` passam, incluindo os coeficientes de Machado.
3. Console sem erros nos fluxos testados.
4. Publicada e acessível pela URL do Pages (ou alternativa decidida em §12).

---

## 15. Riscos que dependem da Etapa 2

- **Confirmar os coeficientes de Machado 2009** na fonte primária (página suplementar dos autores na UFRGS) e o espaço de cor exigido.
- **Confirmar a origem das matrizes de sépia e escala de cinza.** Candidata: especificação W3C *Filter Effects Module Level 1*, que define publicamente as matrizes de `sepia()` e `grayscale()` — usar a especificação como referência verificável em vez de "valores populares da internet".
- **Escolher a métrica de contraste do Desafio** (ΔE*ab em CIELAB, D65) e validar com valores de referência.

---

## 16. Próximo passo

Aguardando aprovação para iniciar a **ETAPA 2 — Fundamentação matemática**, que produzirá `docs/02-fundamentacao-matematica.md` com todas as matrizes, fontes verificadas e casos de teste com resultados esperados.
