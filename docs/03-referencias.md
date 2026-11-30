# ColorLab — Referências

Somente referências **efetivamente consultadas** neste projeto. Para cada uma: o que foi usado e como foi verificado.

## Fontes primárias consultadas

1. **MACHADO, Gustavo M.; OLIVEIRA, Manuel M.; FERNANDES, Leandro A. F.** A Physiologically-based Model for Simulation of Color Vision Deficiency. *IEEE Transactions on Visualization and Computer Graphics*, v. 15, n. 6, p. 1291–1298, nov./dez. 2009.
   - Usado: modelo `Φ_CVD = Γ_normal⁻¹Γ_CVD` (Eq. 11), construção por projeção das distribuições espectrais das primárias (Eq. 8), limitação declarada sobre tritanopia, validação com o teste FM100H.
   - Texto consultado: PDF *"Machado_Oliveira_Fernandes_CVD_Vis2009_final.pdf"* (versão com as Eqs. 17 e 18 corrigidas), obtido pelo Internet Archive.

2. **MACHADO, G. M.; OLIVEIRA, M. M.; FERNANDES, L. A. F.** Página suplementar do artigo, Tabela 1: *Simulation matrices Φ_CVD*.
   - URL original: <https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html>
   - Captura usada (o servidor não resolveu DNS em 29/11/2026): <https://web.archive.org/web/20241216132726/https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html>
   - Usado: 33 matrizes (transcrição programática em [`data/machado2009.json`](data/machado2009.json)) e a recomendação de interpolação entre severidades.

3. **W3C.** *Filter Effects Module Level 1*. Working Draft, 18 dez. 2018. <https://www.w3.org/TR/filter-effects-1/>
   - Usado: §5 ("Filter Functions must operate in the sRGB color space"); §13.1.1 `grayscale`, §13.1.2 `sepia` e §13.1.5 `invert`, com coeficientes e a forma do parâmetro `amount`.

4. **W3C.** *CSS Color Module Level 4*. Candidate Recommendation Draft. <https://www.w3.org/TR/css-color-4/>
   - Usado: §19 "Sample code for color conversions": funções `lin_sRGB` / `gam_sRGB` (função de transferência sRGB), matriz racional sRGB linear → XYZ (D65), constantes ε = 216/24389 e κ = 24389/27 para CIELAB, e cromaticidade D65 (x = 0,3127; y = 0,3290).

5. **BRETTEL, Hans; VIÉNOT, Françoise; MOLLON, John D.** Computerized simulation of color appearance for dichromats. *Journal of the Optical Society of America A*, v. 14, n. 10, p. 2647–2655, out. 1997.
   - Cópia do autor: <http://vision.psychol.cam.ac.uk/jdmollon/papers/Dichromat_simulation.pdf>
   - Usado: algoritmo de projeção nas duas asas (Eqs. 6–11), âncoras de 485 e 660 nm para a tritanopia, e linearidade do sinal de vídeo (seção de calibração).

6. **SMITH, V. C.; POKORNY, J.** (1975). Funções dos cones 2°, conforme publicadas pelo **CVRL** (Colour & Vision Research Laboratory, UCL).
   - Dados: <http://www.cvrl.org/database/data/cones/sp.csv> e notas em <http://www.cvrl.org/database/text/cones/sp.htm>.
   - Usado: relação linear com o XYZ de Judd-Vos, recuperada por mínimos quadrados.

7. **Funções de igualação de cores CIE 1931 2°, com a modificação de Judd-Vos**, também via CVRL: <http://www.cvrl.org/database/data/cmfs/ciexyzjv.csv>.
   - Usado: XYZ dos comprimentos de onda das âncoras (485 e 660 nm) e do estímulo equienergético.

## Normas citadas pelas fontes acima (não consultadas diretamente)

- **IEC 61966-2-1:1999.** *Multimedia systems and equipment — Colour measurement and management — Part 2-1: Default RGB colour space — sRGB.* Norma paga; os valores usados vêm da implementação de referência da W3C (item 4).

## Referências a acrescentar nas próximas etapas

Serão incluídas somente depois de consultadas: livro-texto de álgebra linear para a seção didática, e as diretrizes WCAG 2.2 (acessibilidade).
