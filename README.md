# ColorLab

**Laboratório de Transformações Lineares e Percepção das Cores**

Aplicação web educativa que mostra, de forma visual e interativa, como transformações lineares (matrizes 3×3) modificam as cores de uma imagem, e como diferentes deficiências na visão das cores podem ser simuladas com modelos científicos publicados.

**▶ Acesse:** https://colorlab-edu.pages.dev/

> ⚠️ Ferramenta educativa. As simulações são aproximações computacionais e o Desafio das Cores **não** é um teste clínico nem um diagnóstico.

## Equipe

- Luciano Barral ([@LucianoBarral](https://github.com/LucianoBarral))
- Guilherme Pires ([@guiwz333](https://github.com/guiwz333))

## Status do projeto

| Etapa | Situação | Documento |
|---|---|---|
| 1. Planejamento | ✅ Aprovada | [docs/01-planejamento.md](docs/01-planejamento.md) |
| 2. Fundamentação matemática | ✅ Aprovada | [docs/02-fundamentacao-matematica.md](docs/02-fundamentacao-matematica.md) · [referências](docs/03-referencias.md) · [dados](docs/data/) |
| 3. Desenvolvimento | ✅ Aprovada | este README |
| 4. Integração e testes | ✅ Aprovada | [docs/04-testes.md](docs/04-testes.md) |
| 5. Publicação (Cloudflare Pages) | 🟡 Concluída, aguardando aprovação | [site](https://colorlab-edu.pages.dev/) · [workflow](.github/workflows/deploy.yml) |
| 6. Preparação para apresentação | ⚪ Não iniciada | — |

## Módulos

1. **Estúdio de Filtros** — filtros vermelho, verde, azul, cinza, negativo, sépia e matriz 3×3 editável; intensidade; comparação antes/depois; inspetor de pixel com a conta passo a passo; demonstrações de aditividade e homogeneidade; composição de transformações; painel linear × afim × não linear; exportação em PNG na resolução original.
2. **Simulador de Daltonismo** — protanopia e deuteranopia com severidade ajustável (Machado et al., 2009); tritanopia pelo modelo linear por partes de Brettel, Viénot & Mollon (1997); demonstração do erro de ignorar a gama; exemplos do cotidiano com ΔE calculado.
3. **Desafio das Cores** — placas de pontos geradas proceduralmente: as cores da figura e do fundo diferem por um vetor do **núcleo** da matriz de dicromacia; três níveis; placas de controle; visualização através do simulador; tela de resultados.

## Executar localmente

Requer Node.js 20 ou superior.

```bash
npm install
npm run dev        # servidor de desenvolvimento
npm test           # testes do núcleo matemático (Vitest + fast-check)
npx playwright install   # uma vez: baixa os navegadores de teste
npm run test:e2e   # build + testes no Chromium, Firefox, WebKit e celular
npm run build      # versão de produção em dist/
npm run preview    # serve a versão de produção em http://localhost:4173/
```

Para apresentar sem internet: rode `npm run build` e depois `npm run preview` (o servidor é local).

## Publicação

Cada push na `main` dispara o workflow [`deploy.yml`](.github/workflows/deploy.yml), que faz a checagem de tipos, roda os testes do núcleo, gera o build, roda os testes de navegador no Chromium e, só se tudo passar, publica `dist/` no Cloudflare Pages (colorlab-edu.pages.dev). Se algum teste falhar, o site continua na versão anterior.

## Arquitetura

```
src/core/        matemática pura, sem DOM — testada (álgebra linear, sRGB/CIELAB,
                 filtros, Machado 2009, Brettel 1997, composição, geração das placas)
src/workers/     Web Worker: processa a pré-visualização e a exportação fora da thread da interface
src/hooks/       ligação entre os módulos e o worker (com coalescência de requisições)
src/modules/     Estúdio, Simulador e Desafio
src/components/  componentes reutilizáveis (matrizes, vetores, comparação, controles)
tests/unit/      testes dos casos T1–T23 da fundamentação + testes de propriedade
docs/            planejamento, fundamentação matemática, referências e dados verificados
```

O inspetor de pixel e o processamento da imagem inteira usam **a mesma função** do núcleo, e a equivalência entre os dois é testada.

## Tecnologias

Vite 8 · React 19 · TypeScript 7 · Canvas 2D + Typed Arrays · Web Worker · Vitest 5 + fast-check 4 · lucide-react (ícones) · Inter e JetBrains Mono (fontes auto-hospedadas).
Sem backend, sem serviços externos, sem rastreamento: **nenhuma imagem sai do seu dispositivo**.

## Referências principais

- MACHADO, G. M.; OLIVEIRA, M. M.; FERNANDES, L. A. F. *A Physiologically-based Model for Simulation of Color Vision Deficiency.* IEEE TVCG, v. 15, n. 6, p. 1291–1298, 2009.
- BRETTEL, H.; VIÉNOT, F.; MOLLON, J. D. *Computerized simulation of color appearance for dichromats.* JOSA A, v. 14, n. 10, p. 2647–2655, 1997.

Lista completa e o que foi usado de cada fonte: [docs/03-referencias.md](docs/03-referencias.md).
