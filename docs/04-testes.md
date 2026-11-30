# ColorLab — ETAPA 4: Integração e testes

> **Status:** concluída, aguardando aprovação.
> **Data:** 2026-11-30
> Todos os números deste documento vêm de execuções reais nesta data. Para reproduzir: `npm test` e `npm run test:e2e`.

## 1. Resultado geral

| Suíte | Ferramenta | Resultado |
|---|---|---|
| Núcleo matemático (casos T1–T23, propriedades, equivalência imagem × inspetor) | Vitest + fast-check | **69 / 69** ✅ |
| Fluxos no navegador, acessibilidade e carga | Playwright 1.65 | **82 aprovados, 0 falhas**, 26 pulados de propósito ✅ |
| Checagem de tipos | TypeScript 7 | sem erros ✅ |

**Navegadores:** Chromium, Firefox e WebKit (motor do Safari), no desktop, mais um perfil de celular (Pixel 7, Chromium).
**Por que há testes pulados:** a varredura de acessibilidade e os testes de carga rodam só no Chromium, porque o resultado não depende do motor e o tempo de execução fica menor. Os testes de teclado e de download são pulados no perfil de celular.

## 2. O que os testes de navegador verificam

| Área | Verificação |
|---|---|
| Navegação | As 5 páginas carregam, cada uma com seu título, **sem nenhum erro no console**. |
| Filtros | Para os 6 filtros, o pixel processado na tela é comparado com a conta feita **de forma independente** pelo próprio teste (por exemplo, cinza = round(0,2126R + 0,7152G + 0,0722B)). |
| Intensidade | Em 0%, a imagem processada é idêntica à original. |
| Inspetor de pixel | Um clique na imagem mostra as 3 equações do pixel; pelo teclado, as setas escolhem o pixel. |
| Valores extremos | Matriz com 10 e −10: o resultado é limitado a 255 e 0, aparece o aviso de clipping e não há erro. Entradas inválidas ("abc", 99) são marcadas como inválidas. |
| Propriedades | Valem para o cinza (linear) e falham para o negativo (afim). |
| Composição | "Dobrar → metade" gera pixels divergentes (contagem real maior que 0); "vermelho → troca R↔G" mostra que a ordem importa. |
| Exportação | O PNG baixado tem **1200×800**, a resolução original, conferida pelo cabeçalho do arquivo. |
| Importação | Um arquivo que não é imagem mostra a mensagem "não é uma imagem". |
| Simulador | Tritanopia confere com o caso T22 (vermelho → 255,0,76), e a severidade fica desativada. Protanopia dá 109,95,0; com a demonstração do erro de gama, 39,29,0. |
| Desafio | Rodada completa de 8 placas, conferência das respostas, alternância para a visão simulada (a imagem muda) e tela de resultados com 8 linhas. |
| Preferências | O tema escuro persiste após recarregar a página; com `prefers-reduced-motion`, as transições ficam desativadas. |

## 3. Desempenho medido (Chromium, nesta máquina)

| Caso | Medida |
|---|---|
| Imagem de 24 MP (6000×4000): carregar e mostrar a 1ª pré-visualização | 1.346 ms |
| Pré-visualização no Web Worker (imagem reduzida a ~1,5 MP) | 67 ms |
| Exportação de 24 MP | 1.041 ms; PNG de **5017×3344** (reduzido, com aviso ao usuário) |
| Exportação de 12 MP (4000×3000) | 1.021 ms; PNG de **4000×3000** (resolução original) |
| Pré-visualização da demonstração de 1200×800 | 34–52 ms |
| Geração de uma rodada do Desafio (8 placas) | 162 ms |

**Limite conhecido:** imagens acima de 16.777.216 pixels (por exemplo, 24 MP) passam da área máxima segura de canvas nos navegadores (o Safari é o mais restritivo). Elas são exportadas reduzidas, com proporção mantida e **aviso explícito na tela**.

## 4. Defeitos encontrados pelos testes e corrigidos

| Defeito | Causa | Correção |
|---|---|---|
| Com a matriz personalizada, o processamento ficava em ciclo infinito ("calculando…" para sempre, CPU ocupada) | O vetor `b` era um array novo `[0,0,0]` a cada renderização, o que mudava a dependência do `useMemo` | Constante de módulo `ZERO_B` |
| Nome acessível do logotipo não continha o texto visível (WCAG 2.5.3) | `aria-label` diferente do texto exibido | `aria-label` removido |
| Tabelas e contas com rolagem horizontal inacessíveis pelo teclado (celular) | Região rolável sem foco | `tabIndex=0`, `role="region"` e nome acessível |
| Sem margem lateral nas páginas (ETAPA 3) | `.page { padding: … 0 … }` sobrescrevia o `.container` | Só o padding vertical |
| Barra de navegação do celular aparecia no topo (ETAPA 3) | `backdrop-filter` cria um bloco de contenção para elementos `fixed` | Efeito desativado no celular |

## 5. Acessibilidade

- **Varredura automática (axe-core, WCAG 2.0/2.1/2.2 A e AA):** sem violações sérias ou críticas em todas as telas (início, sobre, estúdio com os 4 painéis, simulador, desafio na configuração e na placa), nos temas **claro e escuro**, no desktop e no celular.
- **Teclado:** pular para o conteúdo, navegação, divisória de comparação (setas, Home e End), seleção de pixel pelas setas, abas pelas setas e campos da matriz pelas setas para cima e para baixo.
- **Informação sem depender de cor:** avisos sempre com ícone e texto, canais identificados pela letra R, G e B, e resultado do desafio com ícone e texto ("certo"/"errado").

## 6. O que NÃO foi verificado

- **Leitor de tela real** (NVDA, VoiceOver): a semântica ARIA foi verificada pelo axe, mas ninguém escutou a navegação. Recomendo um teste manual antes da apresentação.
- **Dispositivos físicos:** o perfil de celular é uma emulação do Chromium, não um celular real. O Safari foi testado pelo motor WebKit do Playwright, não pelo Safari do macOS ou do iOS.
- **Gerenciamento de cor do navegador de teste:** no Chromium headless desta máquina, `#ff0000` desenhado num canvas é lido como [255, 1, 1], sem nenhum código do ColorLab envolvido. O app processa fielmente o que o navegador entrega; em navegadores comuns isso não deve ocorrer, mas não foi verificado em outra máquina.
- **Desempenho em computadores fracos:** as medidas acima são desta máquina de desenvolvimento.
- **Limiares do Desafio com pessoas:** os níveis ainda não foram testados com usuários reais.
