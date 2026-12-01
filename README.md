<div align="center">

# ColorLab

**Laboratório de Transformações Lineares e Percepção das Cores**

Veja, pixel a pixel, como uma matriz 3×3 transforma as cores de uma imagem,
e como modelos científicos simulam a visão de pessoas com daltonismo.

[**▶ Abrir o ColorLab**](https://colorlab-edu.pages.dev/)

[![Testar e publicar](https://github.com/LucianoBarral/ColorLab/actions/workflows/deploy.yml/badge.svg)](https://github.com/LucianoBarral/ColorLab/actions/workflows/deploy.yml)

</div>

![Estúdio de Filtros: filtro sépia aplicado com a matriz A exibida ao lado](docs/img/estudio.png)

> [!NOTE]
> Ferramenta **educativa**. As simulações são aproximações computacionais de modelos publicados, e o Desafio das Cores **não** é um teste clínico nem um diagnóstico.

## A ideia em uma equação

Cada pixel é um vetor de cor **v** = [R, G, B]ᵀ. Um filtro é uma transformação

```math
T(\mathbf{v}) = A\mathbf{v} + \mathbf{b}
```

- com **b = 0** é **linear** (cinza, sépia, simulações de daltonismo);
- com **b ≠ 0** é **afim**, como o negativo: T(v) = −I·v + [255, 255, 255]ᵀ.

O ColorLab mostra a conta de verdade e as partes **não lineares** que ficam em volta dela:
- **clipping** para 0–255;
- **arredondamento**;
- **curva gama do sRGB**, porque as simulações exigem RGB linear.

## Módulos

### 1. Estúdio de Filtros
Os filtros vermelho, verde, azul, cinza, negativo e sépia, além de uma matriz 3×3 editável.
- **Controles:** intensidade A(t) = (1 − t)·I + t·A, comparação antes/depois e exportação em PNG na resolução original.
- **Inspetor de pixel:** clique na imagem e veja a conta passo a passo.
- **Painéis de teoria:**
  - aditividade e homogeneidade, testadas antes do clipping;
  - composição de transformações e por que a ordem importa;
  - classificação linear × afim × não linear.

### 2. Simulador de Daltonismo
![Simulador de Daltonismo: deuteranopia com a matriz de simulação exibida](docs/img/simulador.png)

- **Protanopia e deuteranopia:** severidade ajustável pelo modelo de **Machado, Oliveira & Fernandes (2009)**, aplicado em RGB linear.
- **Tritanopia:** modelo **linear por partes** de **Brettel, Viénot & Mollon (1997)**. Os próprios autores de Machado avisam que o modelo deles não serve para tritanopia.
- **Recursos extras:**
  - demonstração do erro de ignorar a gama;
  - exemplos do cotidiano com a diferença de cor ΔE*ab calculada na hora;
  - a matriz usada e o determinante (≈ 0 na dicromacia: a cor é projetada num plano).

### 3. Desafio das Cores
![Desafio das Cores: placa de pontos com um número escondido](docs/img/desafio.png)

As placas de pontos são geradas na hora e escondem um número. A cor da figura e a do fundo diferem por um vetor do **núcleo** da matriz de dicromacia (Φ·n = 0). Por isso, quem tem visão típica vê o número, e na visão simulada as duas cores quase se igualam.
- **Placas:** três níveis de dificuldade, mais placas de controle.
- **Visão simulada:** cada placa pode ser vista pelo simulador.
- **Resultado:** tela final com a explicação de cada placa.

## Executar localmente

Requer **Node.js 20.19+ ou 22.12+**.

```bash
npm install
npm run dev              # servidor de desenvolvimento
npm test                 # testes do núcleo matemático (Vitest + fast-check)
npx playwright install   # uma vez: baixa os navegadores de teste
npm run test:e2e         # build + testes no Chromium, Firefox, WebKit e celular
npm run build            # versão de produção em dist/
npm run preview          # serve a versão de produção em http://localhost:4173/
```

**Para apresentar sem internet:** rode `npm run build` e depois `npm run preview`. Tudo roda localmente.

## Qualidade

| Verificação | Ferramenta |
|---|---|
| Casos matemáticos T1–T23 da fundamentação + testes de propriedade | Vitest + fast-check |
| Fluxos dos três módulos em Chromium, Firefox, WebKit e celular | Playwright |
| Acessibilidade WCAG 2.2 A/AA nos temas claro e escuro | axe-core |
| Imagens de 1 px a 24 MP, com transparência | Playwright (testes de carga) |

Os resultados medidos, os defeitos encontrados e o que **não** foi verificado estão em [docs/04-testes.md](docs/04-testes.md).

## Publicação

A cada push na `main`, o workflow [`deploy.yml`](.github/workflows/deploy.yml) roda, em ordem:
1. checagem de tipos;
2. testes do núcleo;
3. build;
4. testes de navegador.

Só se tudo passar ele publica em [colorlab-edu.pages.dev](https://colorlab-edu.pages.dev/) (Cloudflare Pages). Se algum teste falhar, o site continua na versão anterior.

## Arquitetura

```
src/core/        matemática pura, sem DOM e testada: álgebra linear, sRGB/CIELAB,
                 filtros, Machado 2009, Brettel 1997, composição, geração das placas
src/workers/     Web Worker: pré-visualização e exportação fora da thread da interface
src/hooks/       ligação entre os módulos e o worker (com coalescência de requisições)
src/modules/     Estúdio, Simulador e Desafio
src/components/  componentes reutilizáveis (matrizes, vetores, comparação, controles)
tests/unit/      testes do núcleo matemático
tests/e2e/       testes de navegador, acessibilidade e carga
docs/            planejamento, fundamentação matemática, referências, testes e dados
```

O inspetor de pixel e o processamento da imagem inteira usam **a mesma função** do núcleo, e um teste garante que os dois dão o mesmo resultado.

## Privacidade e tecnologia

Sem backend, sem serviços externos e sem rastreamento: **nenhuma imagem sai do seu dispositivo**. As fontes são auto-hospedadas e o site é publicado com Content-Security-Policy.

Vite 8 · React 19 · TypeScript 7 · Canvas 2D + Typed Arrays · Web Worker · Vitest 5 + fast-check 4 · Playwright · lucide-react · Inter e JetBrains Mono

## Documentação

| Documento | Conteúdo |
|---|---|
| [01 — Planejamento](docs/01-planejamento.md) | Objetivos, decisões e riscos |
| [02 — Fundamentação matemática](docs/02-fundamentacao-matematica.md) | Matrizes, pipeline de cor, decisões `INTENT` e casos de teste |
| [03 — Referências](docs/03-referencias.md) | Fontes consultadas e o que foi usado de cada uma |
| [04 — Testes](docs/04-testes.md) | Resultados, medidas de desempenho e limitações |
| [05 — Apresentação](docs/05-apresentacao.md) | Roteiro da oficina (15–30 min), exemplos com valores reais, atividades e perguntas do professor |
| [Slides (PDF)](docs/slides/ColorLab-apresentacao.pdf) | 26 páginas em Beamer (22 slides + 4 divisórias) para a oficina de 30 min; fonte em [`docs/slides/colorlab-slides.tex`](docs/slides/colorlab-slides.tex) |
| [Dados](docs/data/) | Matrizes de Machado (2009) e coeficientes de Brettel (1997) em JSON |

## Status do projeto

| Etapa | Situação |
|---|---|
| 1. Planejamento | ✅ Concluída |
| 2. Fundamentação matemática | ✅ Concluída |
| 3. Desenvolvimento | ✅ Concluída |
| 4. Integração e testes | ✅ Concluída |
| 5. Publicação | ✅ Concluída |
| 6. Preparação para a apresentação | 🟡 Concluída, aguardando aprovação |

## Equipe

- Luciano Barral ([@LucianoBarral](https://github.com/LucianoBarral))
- Guilherme Pires ([@guiwz333](https://github.com/guiwz333))

## Licença

[MIT](LICENSE) © 2026 Luciano Barral e Guilherme Pires. Os dados de Machado et al. (2009) e de Brettel et al. (1997) em `docs/data/` são reproduzidos das publicações originais, com a fonte citada.

## Referências principais

- MACHADO, G. M.; OLIVEIRA, M. M.; FERNANDES, L. A. F. *A Physiologically-based Model for Simulation of Color Vision Deficiency.* IEEE TVCG, v. 15, n. 6, p. 1291–1298, 2009.
- BRETTEL, H.; VIÉNOT, F.; MOLLON, J. D. *Computerized simulation of color appearance for dichromats.* JOSA A, v. 14, n. 10, p. 2647–2655, 1997.
