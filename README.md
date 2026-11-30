# ColorLab

**Laboratório de Transformações Lineares e Percepção das Cores**

Aplicação web educativa que mostra, de forma visual e interativa, como transformações lineares (matrizes 3×3) modificam as cores de uma imagem, e como diferentes deficiências na visão das cores podem ser simuladas com o modelo de Machado, Oliveira e Fernandes (2009).

> ⚠️ Ferramenta educativa. As simulações são aproximações computacionais e o Desafio das Cores **não** é um teste clínico nem um diagnóstico.

## Status do projeto

| Etapa | Situação | Documento |
|---|---|---|
| 1. Planejamento | ✅ Aprovada | [docs/01-planejamento.md](docs/01-planejamento.md) |
| 2. Fundamentação matemática | 🟡 Aguardando aprovação | [docs/02-fundamentacao-matematica.md](docs/02-fundamentacao-matematica.md) · [referências](docs/03-referencias.md) · [matrizes de Machado](docs/data/machado2009.json) |
| 3. Desenvolvimento | ⚪ Não iniciada | — |
| 4. Integração e testes | ⚪ Não iniciada | — |
| 5. Publicação | ⚪ Não iniciada | — |
| 6. Preparação para apresentação | ⚪ Não iniciada | — |

## Módulos planejados

1. **Estúdio de Filtros** — aplique matrizes aos componentes RGB, edite uma matriz 3×3 ao vivo e veja a conta feita em cada pixel.
2. **Simulador de Daltonismo** — protanopia e deuteranopia com severidade ajustável (Machado et al., 2009); tritanopia pelo modelo linear por partes de Brettel, Viénot & Mollon (1997).
3. **Desafio das Cores** — placas de pontos coloridos geradas proceduralmente, inspiradas nas placas de Ishihara.

## Stack planejada

Vite · React · TypeScript · Canvas 2D + Typed Arrays · Web Workers · Vitest + fast-check · Playwright · GitHub Pages.
Tudo roda no navegador — **nenhuma imagem sai do seu dispositivo**.

## Referência principal

MACHADO, G. M.; OLIVEIRA, M. M.; FERNANDES, L. A. F. *A Physiologically-based Model for Simulation of Color Vision Deficiency.* IEEE Transactions on Visualization and Computer Graphics, v. 15, n. 6, p. 1291–1298, 2009.
