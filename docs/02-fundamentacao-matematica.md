# ColorLab — ETAPA 2: Fundamentação matemática

> **Status:** concluída, aguardando aprovação.
> **Data:** 2026-11-29
> **Verificação:** todos os coeficientes foram extraídos programaticamente das fontes primárias (ver [03-referencias.md](03-referencias.md)) e todos os resultados esperados da §10 foram **calculados por script** nesta etapa, não à mão.

---

## 1. Representação de um pixel

Cada pixel é um vetor coluna em ℝ³:

```
v = [R, G, B]ᵀ
```

O ColorLab usa **duas codificações** desse mesmo vetor, e sempre diz qual está em uso:

| Nome na interface | Faixa | O que representa |
|---|---|---|
| **sRGB codificado** | 0–255 (inteiros no arquivo) | O valor gravado na imagem. Não é proporcional à luz emitida (tem "gama"). |
| **RGB linear** | 0–1 (reais) | Proporcional à quantidade de luz. É onde a mistura física de luzes é aditiva. |

---

## 2. Conversões sRGB ↔ RGB linear

Fonte: W3C *CSS Color Module Level 4*, §19 (código de referência `lin_sRGB` / `gam_sRGB`), que implementa a função de transferência da norma IEC 61966-2-1.

Com `c = valor/255`:

```
decodificar (sRGB → linear):
    c ≤ 0,04045   →  c_lin = c / 12,92
    c > 0,04045   →  c_lin = ((c + 0,055) / 1,055)^2,4

codificar (linear → sRGB):
    c_lin ≤ 0,0031308  →  c = 12,92 · c_lin
    c_lin > 0,0031308  →  c = 1,055 · c_lin^(1/2,4) − 0,055
```

**Classificação:** **não linear** (função por partes com potência). É por isso que um pipeline com conversão de espaço de cor **não é linear de ponta a ponta**, mesmo quando a etapa central é uma matriz.

**Verificado:** ida e volta para os 256 valores possíveis tem erro máximo de 2,8 × 10⁻¹⁴.

---

## 3. Pipeline de processamento

Toda transformação é executada nesta ordem, e **cada etapa é rotulada na interface**:

```
     v₈ ∈ {0..255}³
        │  ÷255 e decodificar  (só se o espaço = RGB linear)     ← NÃO LINEAR
        ▼
     v  ∈ ℝ³
        │  T(v) = A·v + b                                        ← LINEAR (b=0) ou AFIM (b≠0)
        ▼
     v' ∈ ℝ³   ← as demonstrações matemáticas leem AQUI
        │  clipping para [0,255] ou [0,1]                         ← NÃO LINEAR
        │  codificar (só se o espaço = RGB linear)                ← NÃO LINEAR
        │  arredondar para inteiro                                ← NÃO LINEAR
        ▼
     v'₈ ∈ {0..255}³   ← o que aparece na tela e no arquivo exportado
```

**Regra:** aditividade, homogeneidade e composição são verificadas em `v'`, **antes** do clipping e do arredondamento, como pede o enunciado. O inspetor de pixel mostra os três momentos: `A·v` exato, depois do clipping e depois do arredondamento.

---

## 4. Filtros do Estúdio

### 4.1 Espaço de cor dos filtros

`INTENT:` o enunciado usa o exemplo `[200,100,50] → [200,50,50]` em valores 0–255, e a especificação W3C *Filter Effects* §5 diz, literalmente: *"Filter Functions must operate in the sRGB color space."* As duas fontes concordam: **os filtros do Estúdio operam por padrão em sRGB codificado.** Um alternador "RGB linear" permite comparar; a interface explica que o resultado muda porque a gama não é linear.

### 4.2 Catálogo

| Filtro | Matriz `A` | `b` | Tipo | Fonte | Observação matemática |
|---|---|---|---|---|---|
| **Vermelho** | `diag(1, 0, 0)` | 0 | Linear | Definição (projeção no eixo R) | Posto 1, det = 0, idempotente (`A² = A`). Informação perdida não volta. |
| **Verde** | `diag(0, 1, 0)` | 0 | Linear | Definição | Idem |
| **Azul** | `diag(0, 0, 1)` | 0 | Linear | Definição | Idem |
| **Escala de cinza** | 3 linhas iguais a `[0,2126 0,7152 0,0722]` | 0 | Linear | W3C Filter Effects §13.1.1 `grayscale` | Posto 1, det = 0. Coeficientes de luminância Rec. 709. |
| **Sépia** | `[0,393 0,769 0,189]` `[0,349 0,686 0,168]` `[0,272 0,534 0,131]` | 0 | Linear | W3C Filter Effects §13.1.2 `sepia` | \|det\| < 5×10⁻⁷ (quase singular). Leva o branco a `[344,5; 306,8; 238,9]`, que precisa de **clipping**. |
| **Negativo** | `−I` | `[255,255,255]ᵀ` | **Afim** | W3C Filter Effects §13.1.5 `invert` (tabela `[amount, 1−amount]`) | `T(0) = [255,255,255] ≠ 0`, portanto **não é linear**. |
| **Personalizada** | editável, cada entrada em [−10, 10] | 0 (ou `b` editável no painel "Linear × Afim") | Linear ou afim | — | Determinante, posto e inversibilidade calculados ao vivo. |

### 4.3 Intensidade

Para os filtros lineares, a intensidade `t ∈ [0, 1]` é:

```
A(t) = (1 − t)·I + t·A
```

**Verificado na fonte:** é exatamente a forma da W3C. Por exemplo, o cinza tem entrada `(0,2126 + 0,7874·[1 − amount])`, e `0,2126 + 0,7874·(1−t) = (1−t)·1 + t·0,2126`.

**Consequência didática:** `A(t)` é combinação de duas matrizes, logo **continua linear** para todo `t`.

Para o negativo (afim), a mesma interpolação dá `T_t(v) = (1 − 2t)·v + 255t·𝟙`, que é **afim para todo t > 0**. Esse resultado coincide com a tabela `[amount, 1−amount]` da W3C.

---

## 5. Simulação de deficiência na visão das cores (Machado et al., 2009)

### 5.1 O modelo como transformação linear

O artigo obtém a matriz de simulação como **composição de duas transformações lineares** (Eq. 11 do artigo):

```
Φ_CVD = Γ_normal⁻¹ · Γ_CVD
```

- `Γ_CVD` leva RGB ao espaço de cores oponentes (claro-escuro, amarelo-azul, vermelho-verde) **de quem tem a deficiência**.
- `Γ_normal⁻¹` volta desse espaço para RGB **como um tricromata normal o interpretaria**.

Para a apresentação, isso é uma **mudança de base**: um exemplo real de composição e de matriz inversa.

### 5.2 Coeficientes

- Fonte: Tabela 1 da página suplementar dos autores, com 33 matrizes (protanomalia, deuteranomalia e tritanomalia, severidades 0,0 a 1,0, passo 0,1).
- Transcrição: extraída **por programa** do HTML arquivado (Wayback Machine, captura de 16/12/2024; o servidor da UFRGS não resolveu DNS em 29/11/2026).
- Arquivo versionado: [`docs/data/machado2009.json`](data/machado2009.json).

**Verificações executadas:**

| Verificação | Resultado |
|---|---|
| Quantidade de matrizes | 33 ✅ |
| Severidade 0,0 = identidade (as 3) | ✅ |
| Cada linha soma 1 (o branco continua branco) | erro máximo 1,0 × 10⁻⁶ (arredondamento da tabela) ✅ |
| Protanopia 1,0, conferida com a tabela | `[0,152286 1,052583 −0,204868; 0,114503 0,786281 0,099216; −0,003882 −0,048116 1,051998]` ✅ |

Matrizes de severidade 1,0:

```
Protan   [ 0,152286   1,052583  −0,204868 ]   det ≈ 0,000000
         [ 0,114503   0,786281   0,099216 ]
         [−0,003882  −0,048116   1,051998 ]

Deutan   [ 0,367322   0,860646  −0,227968 ]   det ≈ 0,000001
         [ 0,280085   0,672501   0,047413 ]
         [−0,011820   0,042940   0,968881 ]

Tritan   [ 1,255528  −0,076749  −0,178779 ]   det = 0,235629
         [−0,078411   0,930809   0,147602 ]
         [ 0,004733   0,691367   0,303900 ]
```

**Resultado didático importante:** as matrizes de **protanopia e deuteranopia têm determinante ≈ 0**. São singulares: projetam o cubo de cores 3D num **plano 2D**. Essa é, em linguagem de álgebra linear, a visão dicromática: duas dimensões de cor em vez de três. Cores diferentes caem no mesmo ponto, e nenhuma matriz pode desfazer isso. Com severidade 0,5, o determinante é 0,33 (protan) e 0,31 (deutan): a deformação existe, mas ainda é inversível.

### 5.3 Espaço de cor exigido

`INTENT:` a página dos autores **não diz explicitamente** se as matrizes se aplicam a RGB linear ou codificado. O artigo, porém, constrói `Γ` **projetando as distribuições espectrais de potência das primárias RGB**, φR(λ), φG(λ) e φB(λ) (Eq. 8). Essa operação pressupõe que a cor é a **soma ponderada da luz** emitida pelas primárias, o que só vale em **RGB linear**. **Decisão: o Simulador aplica `Φ_CVD` em RGB linear, sempre.**

Pipeline do Simulador:

```
v₈ → ÷255 → decodificar sRGB → Φ_CVD(s) · v → clipping [0,1] → codificar sRGB → ×255 → arredondar
```

A diferença não é pequena. Para o vermelho puro `[255, 0, 0]` com protanopia:

| Método | Resultado |
|---|---|
| ✅ Correto (em RGB linear) | `[109, 95, 0]` |
| ❌ Matriz aplicada direto nos valores 0–255 | `[39, 29, 0]` |

A interface terá um botão **"o que acontece se ignorarmos a gama?"** que mostra a versão incorreta lado a lado. É um exemplo concreto de por que a distinção entre sRGB e linear importa.

### 5.4 Severidade

Os autores recomendam (página suplementar, texto literal): *"to compute the matrix for a case of severity 0.873, the matrices 0.8 and 0.9 can be interpolated with a weight of 0.73"*. Implementação:

```
s ∈ [0, 1],  i = ⌊10s⌋,  w = 10s − i
Φ(s) = (1 − w)·Φ_i + w·Φ_{i+1}
```

Interpolar entre matrizes vizinhas dá uma combinação de duas matrizes, logo `Φ(s)` **continua linear**.

### 5.5 Tritanopia: limitação declarada pelos autores

`INTENT:` o enunciado pede "Tritanopia". O artigo afirma, literalmente:

> *"our model is not intended to handle tritanopia […] we simulate tritanomaly based on the shift paradigm only (Eq. 19) as an approximation to the actual phenomenon and restrain our model from trying to model tritanopia."*

A matemática confirma: a matriz "tritan 1,0" tem **det = 0,236 ≠ 0**. Ela não projeta num plano como as outras duas, ou seja, **não é uma simulação de dicromacia**.

Também corrijo a afirmação da Etapa 1 (D7): o que está verificado não é uma "imprecisão reconhecida", e sim que **os autores excluem a tritanopia do escopo do modelo**. A validação experimental do artigo foi feita com o teste Farnsworth-Munsell 100-Hue.

**Decisão aprovada:** a tritanopia usa o modelo de **Brettel, Viénot & Mollon (1997)**. A tritanomalia de Machado sai do app, para não haver duas opções "tritan" confusas.

### 5.6 Tritanopia: Brettel, Viénot & Mollon (1997)

**O modelo (verificado no texto do artigo, Eqs. 6–11).** As cores são representadas no espaço LMS (respostas dos cones L, M e S). Para quem tem tritanopia, o cone S não contribui. O algoritmo substitui o valor S de cada cor pela **projeção, paralela ao eixo S, sobre uma de duas "asas"** (semiplanos). Ambas contêm o eixo neutro OE:

- asa ancorada em **485 nm** (azul-esverdeado);
- asa ancorada em **660 nm** (vermelho).

As âncoras vêm de um caso de tritanopia adquirida em um olho só, citado pelos autores. Cada asa é o plano por O, E e a âncora A. A equação do plano é `(E × A)·Q' = 0`, que dá `S' = −(a·L + b·M)/c`, com `(a, b, c) = E × A`.

**Regra de escolha da asa.** A tabela do artigo está em imagem e não pôde ser extraída. A regra foi **derivada da geometria descrita no texto**: a projeção é paralela a S, então a cor permanece do mesmo lado do plano que contém OE e o eixo S, cuja normal é `n = E × [0,0,1]`. Ela é projetada na asa cuja âncora está **do mesmo lado**:

```
se sinal(n · LMS(v)) = sinal(n · LMS(485 nm))  →  T(v) = M_485 · v
senão                                          →  T(v) = M_660 · v
```

**Coeficientes para sRGB, calculados nesta etapa.** O artigo dá valores para o monitor CRT específico dos autores (Hitachi CM2086A3SG, Tabela 1), não para sRGB. A cadeia de cálculo é:

1. RGB linear → XYZ: matriz racional da W3C CSS Color 4.
2. XYZ → LMS: funções dos cones de **Smith & Pokorny (1975)**, que são uma transformação linear do XYZ de Judd-Vos.

   `INTENT:` o artigo usou as funções de Stockman et al. (1993), que não têm conversão linear exata a partir do CIE 1931 XYZ, o sistema que define o sRGB. Smith & Pokorny têm, por definição. Os coeficientes dessa transformação aparecem no CVRL só como imagem de equação. Por isso a matriz foi **recuperada por mínimos quadrados** a partir dos dados tabelados (`sp.csv` contra `ciexyzjv.csv`), com resíduo relativo máximo de 1,2×10⁻⁵ (L), 1,9×10⁻⁵ (M) e 1,3×10⁻⁴ (S). O resíduo maior no S é compatível com a nota do próprio CVRL sobre a função S. Resultado:

   ```
   L =  0,15515·X + 0,54314·Y − 0,03286·Z
   M = −0,15515·X + 0,45686·Y + 0,03286·Z      (L + M = Y, verificado)
   S ∝ Z
   ```
3. Âncoras: LMS dos comprimentos de onda de 485 e 660 nm, a partir das funções de Judd-Vos.
4. `INTENT:` **eixo neutro = branco sRGB (RGB = 1,1,1)**, e não o estímulo equienergético E do artigo. Os autores escolheram E porque era o neutro do equipamento deles. Num monitor sRGB, o branco de adaptação é o D65. Calculado com E, o branco vira `[255, 254, 255]` e o cinza 128 vira `[128, 128, 130]`; com o branco D65, ambos ficam exatos. A diferença máxima entre as duas escolhas nas cores testadas é de 9 níveis (amarelo: B 233 × 242).

Matrizes resultantes (em RGB linear), arquivo [`data/brettel1997_tritan_srgb.json`](data/brettel1997_tritan_srgb.json):

```
M_485 = [ 0,938300   0,196520  −0,134819 ]      M_660 = [ 1,012813   0,143263  −0,156076 ]
        [ 0,053779   0,828710   0,117511 ]              [−0,011168   0,875130   0,136039 ]
        [−0,351024   1,118034   0,232991 ]              [ 0,072897   0,815046   0,112057 ]
```

**Verificações executadas:**

| Verificação | Resultado |
|---|---|
| det(M_485), det(M_660) | ≈ 10⁻¹⁷, ambas **singulares**: projeção num plano, como deve ser numa dicromacia ✅ |
| Branco e cinzas preservados | `M·[1,1,1] = [1,1,1]` nas duas ✅ |
| Continuidade na fronteira entre as asas | diferença 1,7×10⁻¹⁶ ✅ (as duas matrizes coincidem sobre o plano divisório) |
| Verificação cruzada do método: Brettel-protan × Machado-protan 1,0 | vermelho `[107,91,14]` × `[109,95,0]`; verde `[255,238,0]` × `[255,229,0]` ✅ (dois modelos independentes chegam a resultados próximos, o que confirma a cadeia sRGB → LMS) |

### 5.7 Tritanopia é linear? Não: linear por partes

Dentro de cada asa, a transformação é uma matriz. Mas **qual matriz** depende da cor, e isso quebra a linearidade:

| Propriedade | Vale? | Demonstração (calculada) |
|---|---|---|
| Homogeneidade `T(kv) = kT(v)`, k ≥ 0 | ✅ | O plano divisório passa pela origem, e multiplicar por k > 0 não troca de lado. Erro = 0. |
| Aditividade `T(u+v) = T(u)+T(v)` | ❌ | `u` = verde (asa 485) e `v` = vermelho (asa 660): `T(u+v) = [1,156; 0,864; 0,888]`, mas `T(u)+T(v) = [1,209; 0,818; 1,191]` (diferença de 0,30). |

A interface terá essa demonstração no painel "Linear × Afim × Não linear". O Simulador mostra **as duas matrizes** e indica qual delas foi usada no pixel inspecionado.

**Severidade:** o modelo de Brettel descreve só a dicromacia completa. O controle de severidade fica **desativado** na tritanopia, com a explicação ao lado. O enunciado prevê esse caso ("quando o modelo científico adotado oferecer suporte").

---

## 6. Propriedades das transformações lineares

### 6.1 Demonstrações interativas (painel "Propriedades", no Estúdio)

**Aditividade:** o usuário edita `u`, `v` e `A`. A tela mostra:

```
T(u + v)    =  A·(u+v)          [amostra de cor]
T(u) + T(v) =  A·u + A·v        [amostra de cor]
diferença máxima entre os dois lados: 0  →  "✔ iguais" (texto + ícone, não só cor)
```

**Homogeneidade:** o usuário edita `v`, `k` e `A`. A tela compara `T(k·v)` com `k·T(v)` do mesmo modo.

**Contraexemplo (alternador "usar Negativo"):** com o negativo, as igualdades **falham** e a tela mostra por quanto. É a prova visual de que o negativo é afim.

As amostras de cor de valores fora de 0–255 são exibidas com clipping e um aviso: *"o valor matemático é −45; a tela não consegue mostrar cores negativas"*.

### 6.2 Tolerância numérica

Comparação com tolerância `|lado₁ − lado₂| ≤ 10⁻⁹ · max(1, |lado₁|)`, para não chamar de "diferente" um erro de ponto flutuante.

---

## 7. Composição de transformações

### 7.1 Produto de matrizes

O usuário empilha até 3 filtros na ordem desejada (`A₁` primeiro). A matriz composta é:

```
C = A₃ · A₂ · A₁      (a primeira transformação aplicada fica mais à direita)
```

A tela mostra `C` calculada e aplica `C` à imagem numa única passada.

### 7.2 A ordem importa

Exemplo fixo da interface: `R = diag(1,0,0)` (só vermelho) e `P` = troca R↔G.

```
P·R = [0 0 0; 1 0 0; 0 0 0]     (P·R)·[200,100,50] = [0, 200, 0]   → verde
R·P = [0 1 0; 0 0 0; 0 0 0]     (R·P)·[200,100,50] = [100, 0, 0]   → vermelho
```

`PR ≠ RP`: a multiplicação de matrizes **não é comutativa**.

### 7.3 Composição matemática × filtros em sequência

A interface mostra as duas vias lado a lado:

- **Via matemática:** `C·v`, com clipping só no final.
- **Via "editor de imagens":** aplica `A₁`, faz clipping e arredonda; aplica `A₂`, faz clipping e arredonda; e assim por diante.

Contraexemplo fixo: `A = 2I` (dobra) e depois `B = ½I` (divide por 2).

```
(B·A)·[200,100,50] = I·v              = [200, 100, 50]   ← volta ao original
B·clip(A·v) = B·clip([400,200,100])   = [127,5; 100; 50]  ← o vermelho foi "cortado" em 255
```

A tela exibe uma **contagem real** dos pixels da imagem atual em que as duas vias diferem, calculada pelo mesmo núcleo que processa a imagem.

---

## 8. Classificação: linear, afim ou não linear

| Operação | Classe | Critério |
|---|---|---|
| Filtros R/G/B, cinza, sépia, matriz personalizada | **Linear** | `T(v) = A·v`, `T(0) = 0` |
| Intensidade `(1−t)I + tA` de um filtro linear | **Linear** | Combinação de duas matrizes |
| Machado `Φ_CVD(s)` (em RGB linear) | **Linear** | `Φ = Γ_normal⁻¹Γ_CVD`; interpolação preserva a linearidade |
| Tritanopia (Brettel 1997) | **Linear por partes (não linear)** | Duas matrizes escolhidas pela posição da cor; a aditividade falha (§5.7) |
| Negativo `255 − v` | **Afim** | `T(0) ≠ 0` |
| Matriz personalizada + vetor `b ≠ 0` | **Afim** | Idem |
| Clipping para [0, 255] | **Não linear** | `clip(2·200) ≠ 2·clip(200)` |
| Arredondamento | **Não linear** | `round(0,4) + round(0,4) ≠ round(0,8)` |
| Conversão sRGB ↔ linear (gama) | **Não linear** | Potência 2,4 |
| Pipeline completo do Simulador | **Não linear** | Contém gama e clipping, mesmo com o núcleo linear |
| ΔE (distância entre cores em CIELAB) | **Não linear** | Raiz cúbica + norma euclidiana |

**Frase-chave da interface:** *"o coração de cada filtro é uma transformação linear (ou afim); o pipeline completo, com gama, clipping e arredondamento, não é."*

---

## 9. Desafio das Cores: fundamentação

### 9.1 Métrica de diferença de cor

Diferença de cor ΔE*ab (CIE 1976) = **distância euclidiana** entre duas cores no espaço CIELAB. Ou seja, a norma ‖Lab₁ − Lab₂‖, outro conceito de álgebra linear.

Conversão: RGB linear → XYZ (matriz racional da W3C CSS Color 4, §19) → Lab (ε = 216/24389, κ = 24389/27, fórmulas da W3C).

`INTENT:` a W3C calcula Lab relativo ao branco D50, com adaptação cromática de Bradford. O ColorLab usa Lab **relativo ao branco D65**, o branco nativo do sRGB, sem adaptação. A CIE define Lab em relação a qualquer branco de referência, e aqui só comparamos diferenças de cor **dentro do mesmo sistema**, o que torna a adaptação desnecessária. **Verificado:** Lab(branco) = `[100, 0, 0]` e Lab(vermelho sRGB) = `[53,24; 80,09; 67,20]`, os valores de referência conhecidos para D65.

### 9.2 Geração das placas (sem inventar coeficientes)

O ColorLab **não** usa tabelas externas de "linhas de confusão". As cores de cada placa são escolhidas **pelo próprio modelo de Machado**:

1. Sortear pares de cores candidatas (figura e fundo) com luminosidade L* parecida (|ΔL*| ≤ 5), para que o brilho não entregue a resposta.
2. Aceitar o par se **ΔE_normal** for alto (visível para a visão típica) **e** **ΔE_simulado** (depois de `Φ_CVD` de severidade 1,0) for baixo (difícil de distinguir).
3. Cada ponto recebe uma pequena variação aleatória de L*, outra camada contra a pista de brilho.
4. Pontos posicionados por amostragem de disco de Poisson; o número é uma máscara renderizada em canvas oculto.

**Exemplo verificado:** figura `[200, 60, 60]` (vermelho) e fundo `[110, 140, 60]` (verde-oliva):

| Visão | ΔE*ab |
|---|---|
| Típica | **79,74** |
| Protanopia simulada | **28,53** |
| Deuteranopia simulada | **3,30** (praticamente iguais) |
| Tritan simulada | **86,75** (continua fácil) |

### 9.3 Níveis de dificuldade

| Nível | ΔE_normal | ΔE_simulado máximo |
|---|---|---|
| Fácil | ≥ 40 | ≤ 8 |
| Médio | 25–40 | ≤ 6 |
| Difícil | 12–25 | ≤ 4 |

Inclui também placas de **controle** (ΔE alto em todas as visões), que todos devem acertar.

> ⚠️ Esses limiares são **parâmetros de design educativo**, escolhidos por mim, **não valores clínicos**. A interface diz isso explicitamente. A pontuação não diagnostica nada.

O ΔE de cada placa é exibido na explicação educativa, antes e depois da simulação. Assim o desafio "mostra a conta" que reduz o contraste.

---

## 10. Casos de teste e resultados esperados

Todos os valores abaixo saíram de um script executado nesta etapa. Tolerância padrão: 10⁻⁶ (10⁻⁴ para Lab/ΔE).

| ID | Entrada | Resultado esperado |
|---|---|---|
| T1 | `diag(1, 0,5, 1) · [200,100,50]` | `[200, 50, 50]` (exemplo do enunciado) |
| T2 | cinza(1) · `[200,100,50]` | `[117,65; 117,65; 117,65]` → arredondado `118` |
| T3 | sépia(1) · `[200,100,50]` | `[164,95; 146,80; 114,35]` |
| T3b | sépia(1) · `[255,255,255]` | `[344,505; 306,765; 238,935]` → clipping `[255; 255; 238,935]` |
| T4 | negativo `[200,100,50]` | `[55, 155, 205]` |
| T5 | cinza com t = 0,5, linha 0 da matriz | `[0,6063; 0,3576; 0,0361]`; aplicado: `[158,825; 108,825; 83,825]` |
| T6 | decodificar 0, 10, 128, 255 | `0`; `0,0030353`; `0,2158605`; `1` |
| T6b | codificar(decodificar(i)) para i = 0..255 | erro máximo < 10⁻¹² |
| T7 | det Machado 1,0 | protan ≈ 0 (\|det\| < 10⁻⁵); deutan ≈ 0; tritan `0,235629` |
| T8 | protanopia, vermelho `[255,0,0]`, pipeline correto | linear `[0,152286; 0,114503; −0,003882]` → `[109, 95, 0]` |
| T8b | deuteranopia, verde `[0,255,0]` | `[239, 214, 58]` |
| T8x | protanopia aplicada **errado** (sem gama) ao vermelho | `[39, 29, 0]` (≠ T8, prova a diferença) |
| T9 | protan s = 0,873, linha 0 | `[0,218870; 0,972159; −0,191030]` |
| T10 | `P·R` e `R·P` aplicadas a `[200,100,50]` | `[0, 200, 0]` e `[100, 0, 0]` |
| T11 | `(½I)(2I)v` × `½I·clip(2I·v)` | `[200, 100, 50]` × `[127,5; 100; 50]` |
| T12 | aditividade, `A = diag(1,0,5,1)`, `u=[100,50,25]` | ambos os lados `[300, 75, 75]` |
| T13 | homogeneidade, k = 1,5 | ambos os lados `[300, 75, 75]` |
| T14 | negativo: `T(u+v)` × `T(u)+T(v)` | `[−45, 105, 180]` × `[210, 360, 435]`; `T(0) = [255,255,255]` |
| T15 | `R·R = R`; det cinza; det sépia | verdadeiro; `0`; \|det\| < 5×10⁻⁷ |
| T16 | Lab D65 do branco e do vermelho | `[100, 0, 0]`; `[53,24; 80,09; 67,20]` |
| T17 | ΔE76 entre `[200,60,60]` e `[110,140,60]` | normal `79,74`; protan `28,53`; deutan `3,30`; tritan `86,75` |
| T18 | as 33 matrizes de Machado | cada linha soma 1 ± 2×10⁻⁶; severidade 0 = I |
| T19 | tritanopia: aditividade com `u` = verde linear, `v` = vermelho linear | asas 485 / 660; `T(u+v) = [1,156076; 0,863961; 0,887943]` ≠ `T(u)+T(v) = [1,209333; 0,817542; 1,190931]` |
| T20 | tritanopia: homogeneidade, k = 0,4 | erro 0 |
| T21 | tritanopia: det e branco | det ≈ 0 nas duas; `M·[1,1,1] = [1,1,1]` |
| T22 | tritanopia sRGB 8 bits: `[255,0,0]`, `[0,255,0]`, `[0,0,255]`, `[255,255,255]` | `[255,0,76]`, `[123,235,255]`, `[0,96,133]`, `[255,255,255]` |
| T23 | continuidade: ponto sobre o plano divisório | `|M_485·v − M_660·v| < 10⁻¹²` |

Além desses, testes baseados em propriedades (fast-check) com milhares de vetores e matrizes aleatórios:
- `A(u+v) ≈ Au + Av` e `A(kv) ≈ kAv` para qualquer `A`;
- `(BA)v ≈ B(Av)`;
- o negativo **falha** a aditividade para todo par `u, v` (pois `T(u)+T(v) − T(u+v) = [255,255,255]`, sempre).

---

## 11. Decisões que dependem da sua aprovação

1. ~~Tritanopia~~ **decidido:** Brettel 1997 (§5.6–5.7).
2. **Limiares do Desafio (§9.3):** parâmetros de design, ajustáveis na Etapa 4 depois de testar com pessoas. Com Brettel, o cálculo de ΔE_simulado da tritanopia usa o modelo linear por partes.
