# ColorLab — ETAPA 6: Preparação para a apresentação

> **Status:** concluída, aguardando aprovação.
> **Data:** 2026-12-01
> Todos os valores numéricos deste roteiro foram calculados com as funções do próprio núcleo do ColorLab (`src/core`) nesta data. Eles são os mesmos que aparecem na tela durante a demonstração.

**Site:** https://colorlab-edu.pages.dev
**Slides:** [`slides/ColorLab-apresentacao.pdf`](slides/ColorLab-apresentacao.pdf) (26 páginas: 22 slides + 4 divisórias, Beamer; fonte em [`slides/colorlab-slides.tex`](slides/colorlab-slides.tex), compilada no Oleafly com XeTeX)

---

## 1. O ColorLab em 30 segundos

> Uma imagem digital é uma grade de pixels, e cada pixel é um **vetor** de três números: v = [R, G, B]ᵀ. Aplicar um filtro é multiplicar esse vetor por uma **matriz 3×3**: T(v) = A·v. O ColorLab mostra essa conta acontecendo em cada pixel e usa a mesma ideia para simular como pessoas com daltonismo enxergam. A simulação também é uma matriz, publicada por pesquisadores. Por fim, ele cria um desafio em que a própria álgebra linear escolhe cores que "somem" para quem tem daltonismo.

## 2. Cada módulo é uma transformação linear

| Módulo | Transformação | Conceito de álgebra linear em destaque |
|---|---|---|
| **Estúdio de Filtros** | T(v) = A·v (+ b no negativo) | Matriz como transformação; combinação linear das linhas; aditividade e homogeneidade; composição = produto de matrizes; ordem importa (AB ≠ BA) |
| **Simulador de Daltonismo** | v′ = Φ·v, em RGB linear | Matriz de projeção; **determinante ≈ 0** (dicromacia achata o espaço 3D de cores num plano); interpolação entre matrizes (severidade) |
| **Desafio das Cores** | Φ·(c + t·n) = Φ·c | **Núcleo** (espaço nulo): figura e fundo diferem por um vetor n com Φ·n = 0, então ficam iguais depois da simulação |

## 3. Como as matrizes processam a imagem

Para cada pixel, o ColorLab faz:

```
byte sRGB (0–255) → [decodifica a gama*] → T(v) = A·v + b → clipping [0,1] → [codifica a gama*] → arredonda → byte
```

\* No Estúdio, por padrão a matriz é aplicada direto nos valores sRGB, como fazem os filtros CSS do W3C. Há um botão para usar RGB linear. No Simulador, a passagem por RGB linear é **obrigatória**, porque o modelo de Machado foi feito para ela.

**Exemplo que dá para conferir à mão.** O filtro cinza tem as três linhas iguais a [0,2126 0,7152 0,0722]. Para um pixel laranja [255, 128, 0]:

R′ = G′ = B′ = 0,2126·255 + 0,7152·128 + 0,0722·0 = 54,2 + 91,5 + 0 = 145,7 → **146**

O inspetor de pixel mostra essa conta, linha por linha, ao clicar na imagem.

**Desempenho.** Uma imagem de 12 MP tem 12 milhões dessas multiplicações. Elas rodam num Web Worker, com tabelas pré-calculadas para a curva gama. A pré-visualização leva cerca de 70 ms e a exportação de 12 MP cerca de 1 s (medidas na ETAPA 4).

## 4. Demonstrando as propriedades

Uma transformação é **linear** quando vale:
- **Aditividade:** T(u + v) = T(u) + T(v)
- **Homogeneidade:** T(k·u) = k·T(u)

O app testa as duas **antes do clipping**. Depois do clipping, nada é linear, e esse é justamente outro ponto da aula.

**Cinza (linear).** Com u = [100, 50, 20] e v = [60, 30, 10], então u + v = [160, 80, 30]:

| | Valor (cada canal) |
|---|---|
| T(u) | 58,46 |
| T(v) | 34,93 |
| T(u) + T(v) | 93,39 |
| T(u + v) | **93,40** ✅ (a diferença está no arredondamento da exibição) |

**Negativo (afim).** T(v) = −I·v + [255, 255, 255]ᵀ:

| | Valor |
|---|---|
| T(u) + T(v) | [155, 205, 235] + [195, 225, 245] = **[350, 430, 480]** |
| T(u + v) | **[95, 175, 225]** ❌ |
| diferença | exatamente **[255, 255, 255] = b** |

**Homogeneidade do negativo:** T(2u) = [55, 155, 215], mas 2·T(u) = [310, 410, 470] ❌.

**Composição.** Aba "Composição" do Estúdio:

| Exemplo | O que acontece |
|---|---|
| **Dobrar → metade** | A matriz composta é ½I · 2I = **I** (identidade). Mas, aplicando passo a passo com clipping, o pixel [200, 100, 50] vira [400→255, 200, 100] e depois **[128, 100, 50]**. O app conta quantos pixels da imagem divergem. |
| **Vermelho → troca R↔G** | Pixel [200, 100, 50]: vermelho e depois troca dá **[0, 200, 0]**; troca e depois vermelho dá **[100, 0, 0]**. O produto de matrizes **não é comutativo**. |

## 5. Linear × afim × não linear

| Tipo | Forma | Exemplos no ColorLab | Teste rápido |
|---|---|---|---|
| **Linear** | T(v) = A·v | cinza, sépia, filtros R/G/B, troca de canais, simulações de Machado | T(0) = 0 |
| **Afim** | T(v) = A·v + b, b ≠ 0 | negativo | T(0) = b ≠ 0, logo não é linear |
| **Linear por partes** | uma matriz para cada região | tritanopia (Brettel 1997): duas matrizes, escolhidas pelo lado de um plano | homogeneidade vale para k ≥ 0, aditividade falha |
| **Não linear** | sem forma matricial | clipping para 0–255, arredondamento, curva gama do sRGB | — |

**Mensagem central:** o ColorLab é um "sanduíche". A parte do meio (a matriz) é linear, e as camadas de fora (gama, clipping, arredondamento) não são. Por isso o app verifica as propriedades **antes** do clipping.

## 6. Exemplos práticos (valores reais)

| Situação | Visão típica | Simulada | O que mostrar |
|---|---|---|---|
| Vermelho puro [255, 0, 0] | — | protanopia **[109, 95, 0]** · deuteranopia **[163, 144, 0]** · tritanopia **[255, 0, 76]** | O vermelho vira um marrom-oliva escuro na protanopia |
| Erro de ignorar a gama (protanopia) | [255, 0, 0] | correto [109, 95, 0] × errado **[39, 29, 0]** | Por que a gama importa: a mesma matriz dá resultados muito diferentes |
| Semáforo: vermelho [220, 40, 40] × verde [40, 170, 80] | ΔE = **121,5** | deuteranopia ΔE = **20,4** ([143, 128, 30] × [157, 144, 87]) · protanopia ΔE = **29,6** | Por que semáforos usam também **posição**, e não só cor |
| Determinante | — | det Φ_protan(100%) = −1,4·10⁻⁷ · det Φ_protan(50%) = **0,332** | Dicromacia "achata" o espaço; anomalia parcial não |
| Par de cores do Desafio (deuteranopia, nível fácil) | [203, 144, 188] × [99, 183, 186], ΔE = **54,2** | ΔE = **0,5** | Núcleo: n = [0,9221, −0,3860, 0,0284], Φ·n ≈ 0 |

## 7. Como demonstrar numa oficina de 15 a 30 minutos

### Versão de 15 minutos

| Tempo | Momento | Na tela |
|---|---|---|
| 0–2 | Pixel = vetor; filtro = matriz | Página inicial → Estúdio |
| 2–6 | Filtro cinza + inspetor de pixel (conta à mão do laranja) | Estúdio, demonstração "Espectro e primárias" |
| 6–8 | Negativo: por que é afim | Aba "Propriedades" |
| 8–12 | Simulador: protanopia, matriz, determinante, erro da gama | Simulador |
| 12–15 | Uma rodada rápida do Desafio com o público | Desafio |

### Versão de 30 minutos

| Tempo | Momento | Na tela |
|---|---|---|
| 0–3 | Pixel = vetor; filtro = matriz | Início |
| 3–9 | Filtros, intensidade A(t) = (1 − t)I + tA, inspetor | Estúdio |
| 9–13 | Propriedades: cinza ✅ × negativo ❌ | Aba "Propriedades" |
| 13–17 | Composição: dobrar → metade; ordem importa | Aba "Composição" |
| 17–23 | Simulador: os 3 tipos, severidade, det ≈ 0, gama, semáforo | Simulador |
| 23–28 | Desafio com o público + visão simulada + núcleo | Desafio |
| 28–30 | Limites do modelo e perguntas | Página "Sobre" |

## 8. Roteiro de apresentação (com divisão entre duas pessoas)

A divisão abaixo é uma **sugestão** para a dupla. **A** conduz a parte de filtros e propriedades, e **B** conduz a parte de visão das cores e o desafio. Troquem os papéis como preferirem.

1. **[A] Abertura (1 min).** "Toda foto no celular de vocês é uma grade de vetores. Hoje vamos multiplicar esses vetores por matrizes e ver o que acontece."
2. **[A] Estúdio, filtro cinza (3 min).** Carregar a demonstração "Espectro e primárias" e escolher **Cinza**. Mostrar a matriz com três linhas iguais e perguntar ao público por que a imagem fica cinza. Resposta: R′ = G′ = B′. Clicar num pixel laranja e ler a conta do inspetor.
3. **[A] Intensidade (1 min).** Arrastar de 0% a 100%: "A(t) = (1 − t)I + tA é uma média ponderada entre não fazer nada e o filtro."
4. **[A] Propriedades (3 min).** Na aba **Propriedades**, as duas valem para o cinza. Trocar para **Negativo** e as duas falham. "O culpado é o vetor b = [255, 255, 255]: o negativo é afim, não linear."
5. **[A] Composição (3 min).** Mostrar **Dobrar → metade**: "Em teoria ½·2 = 1, nada muda. Mas há N pixels diferentes." Ler o número que o app mostra e explicar que o clipping no meio quebra a conta. Depois mostrar **Vermelho → troca**: a ordem importa.
6. **[B] Simulador (5 min).** Escolher **Protanopia** e apontar a matriz Φ e o **det ≈ 0**: "O espaço de cores 3D foi achatado num plano. Duas cores diferentes podem cair no mesmo ponto." Ligar **"ignorar a gama"**: o vermelho vai de [109, 95, 0] para [39, 29, 0], o mesmo modelo dando outro resultado só por pular a decodificação da gama. Mostrar a tabela "Exemplos do cotidiano": o semáforo cai de ΔE 121,5 para 20,4 na deuteranopia.
7. **[B] Tritanopia (1 min).** "Aqui não existe uma matriz só: são duas, e o app escolhe uma por pixel. É linear por partes."
8. **[B] Desafio (5 min).** Ver a atividade 1 da seção 9. Depois de cada resposta, ligar **"Ver através da simulação"**: o número some. "Escolhemos as duas cores separadas por um vetor do **núcleo** de Φ, então Φ·figura = Φ·fundo."
9. **[A + B] Encerramento (2 min).** O ColorLab é um sanduíche: matriz linear no meio, gama e clipping não lineares por fora. Ressaltar que é uma aproximação e não diagnostica nada. Abrir para perguntas.

## 9. Atividades interativas

1. **Desafio ao vivo com votação.** Projetar uma placa, o público vota no número com a mão levantada, e só então revelar a resposta e ligar a visão simulada.
   ⚠️ O projetor altera as cores. Avise o público: "O projetor não é calibrado; o resultado aqui não diz nada sobre a visão de ninguém."
2. **Adivinhe a matriz.** Sem mostrar a matriz, aplicar **Troca R↔G** (na aba Composição) ou o filtro **Azul** e pedir que o público proponha a matriz 3×3. Depois revelar.
3. **Quebre a linearidade.** Pedir um número "grande demais" a alguém da plateia e colocar 10 na matriz personalizada. O app avisa que houve clipping, e o público vê a linearidade sumir na prática.
4. **Design inclusivo em 2 minutos.** Mostrar o exemplo "Gráfico com duas séries" no Simulador e perguntar como consertar sem trocar as cores. Respostas esperadas: rótulos, padrões, formas e posição. Ligar ao fato de o próprio ColorLab nunca usar só cor para informar.
5. **No celular de cada um.** Mostrar o endereço **colorlab-edu.pages.dev**, ou um QR code na lousa, e deixar o público tirar uma foto e passá-la pelo simulador. A imagem não sai do celular: todo o processamento é local.

## 10. Possíveis perguntas do professor e respostas

**1. Por que não aplicar a matriz de simulação direto nos valores 0–255?**
Porque os valores sRGB estão "comprimidos" por uma curva gama. A luz que a tela emite não é proporcional ao número armazenado. O modelo de Machado é uma transformação linear **da luz**, então precisa de RGB linear. O botão "ignorar a gama" mostra o erro: o vermelho dá [39, 29, 0] em vez de [109, 95, 0].

**2. O negativo é uma transformação linear?**
Não, é **afim**. T(0) = [255, 255, 255] ≠ 0, e toda transformação linear leva o vetor nulo no vetor nulo. Na aba Propriedades, T(u) + T(v) e T(u + v) diferem exatamente por b = [255, 255, 255].

**3. Se a dicromacia projeta num plano, por que o determinante mostrado não é exatamente zero?**
Os autores publicaram os coeficientes com 6 casas decimais, e esse arredondamento deixa det ≈ −1,4·10⁻⁷ em vez de 0. Com precisão infinita, a matriz teria posto 2. Numericamente ela é "quase singular", e é por isso que o app mostra o valor real em vez de escrever 0.

**4. Por que a tritanopia não usa o modelo de Machado?**
Os próprios autores de Machado (2009) dizem que o modelo não se aplica à tritanopia. Usamos Brettel, Viénot & Mollon (1997), que modela a dicromacia como projeção em **dois meios-planos**. Por isso são duas matrizes, e a transformação é linear por partes. A homogeneidade vale para k ≥ 0, mas a aditividade falha quando u e v caem em lados diferentes.

**5. "Dobrar e depois dividir por dois" não deveria devolver a imagem original?**
Com matrizes, sim: ½I · 2I = I. Mas, entre os passos, o valor 400 é cortado para 255. O pixel [200, 100, 50] volta como [128, 100, 50]. A composição de transformações só é o produto das matrizes se não houver nada não linear no meio.

**6. Como as cores do Desafio são escolhidas?**
Calculamos um vetor n do **núcleo** da matriz Φ (Φ·n ≈ 0), usando o produto vetorial de duas linhas de Φ. A figura e o fundo diferem por um múltiplo de n. Na visão típica a diferença é grande (ΔE 54,2 no exemplo), e depois da simulação é quase zero (ΔE 0,5). Também limitamos a diferença de luminosidade (|ΔL| ≤ 5), para que ninguém acerte só pelo brilho.

**7. O Desafio diagnostica daltonismo?**
Não. As cores dependem da tela, do brilho e do ambiente, e os limiares dos níveis são parâmetros de projeto, não valores clínicos validados. O app diz isso na própria tela. Diagnóstico é feito por oftalmologista, com testes padronizados sob iluminação controlada.

**8. A simulação mostra exatamente o que uma pessoa daltônica vê?**
Não. É uma aproximação de um modelo fisiológico médio. A percepção real varia de pessoa para pessoa, e ninguém pode "ver pelos olhos" de outra pessoa. A simulação serve para mostrar **quais cores se confundem**.

**9. Por que o Estúdio usa sRGB codificado e o Simulador usa RGB linear?**
Os filtros do Estúdio seguem a especificação **Filter Effects** do W3C, que define essas matrizes sobre valores sRGB; é o que os navegadores fazem. O Simulador segue o artigo de Machado, que exige RGB linear. O Estúdio tem um botão para aplicar em RGB linear e comparar.

**10. Como vocês sabem que as contas estão certas?**
- Há 69 testes automáticos do núcleo matemático: os casos T1–T23 da fundamentação, calculados de forma independente, e testes de propriedade com vetores aleatórios gerados pelo fast-check.
- Um teste garante que o inspetor de pixel e o processamento da imagem inteira dão o mesmo resultado.
- No navegador, os testes comparam o pixel na tela com a conta feita pelo próprio teste.

Os detalhes estão em `docs/04-testes.md`.

**11. O que é ΔE e por que ΔE76?**
É a distância euclidiana entre duas cores no espaço CIELAB, que foi construído para que distâncias iguais pareçam diferenças de cor parecidas. Escolhemos a fórmula de 1976 porque é a norma de um vetor, um conceito do curso. Fórmulas mais novas (CIEDE2000) são mais precisas para diferenças pequenas, e essa é uma limitação conhecida.

**12. A imagem é enviada para algum servidor?**
Não. O site é estático e todo o processamento acontece no navegador (Canvas 2D + Web Worker). Não há backend nem rastreamento.

**13. Qual é a severidade "50%"?**
É a matriz de Machado para anomalia parcial, tabelada pelos autores. Entre os níveis tabelados (passo de 10%), o app interpola, como os autores recomendam. Em 50%, det Φ = 0,332: a matriz é invertível, então o espaço não é achatado por completo.

## 11. Checklist antes da apresentação

- [ ] Abrir **https://colorlab-edu.pages.dev** no computador da apresentação e testar os três módulos.
- [ ] **Plano B sem internet:** no notebook, rodar `npm run build` e depois `npm run preview`, e abrir http://localhost:4173/. Não depende de rede: as fontes e todo o código são locais.
- [ ] Brilho do projetor no máximo e luz da sala reduzida. Avisar o público sobre a fidelidade das cores no Desafio.
- [ ] Deixar a demonstração "Espectro e primárias" carregada no Estúdio antes de começar.
- [ ] Zoom do navegador em 110–125% para a matriz ficar legível de longe.
- [ ] Ensaiar o roteiro uma vez cronometrando, com a dupla dividindo as partes.
- [ ] (Recomendado) Testar o site com um leitor de tela (NVDA), item que ficou pendente na ETAPA 4.

> INTENT: o planejamento (D11, §12) previa um **PWA com cache offline**. Ele **não foi implementado**: não há service worker. O plano offline real e testado é `npm run build && npm run preview`, descrito acima. Se o PWA for desejado, é uma melhoria à parte.
