export function About() {
  return (
    <div className="container page" style={{ maxWidth: 900 }}>
      <div className="page-head">
        <div className="eyebrow">Sobre</div>
        <h1>Sobre o ColorLab</h1>
        <p>
          Projeto acadêmico desenvolvido para uma oficina sobre transformações lineares. O objetivo é mostrar, de forma
          visual e verificável, como matrizes atuam sobre as cores de uma imagem.
        </p>
      </div>

      <div className="stack">
        <section className="card">
          <h2>Como a matemática é garantida</h2>
          <p>
            Toda a matemática fica num núcleo separado da interface (<code>src/core</code>), coberto por testes
            automatizados. Isso inclui os exemplos numéricos da documentação e testes de propriedade que verificam
            aditividade e homogeneidade com milhares de vetores aleatórios.
          </p>
          <p style={{ margin: 0 }}>
            O valor mostrado no inspetor de pixel é calculado pela mesma função que processa a imagem inteira — a
            equivalência entre as duas também é testada.
          </p>
        </section>

        <section className="card">
          <h2>Limitações</h2>
          <ul>
            <li>As simulações são aproximações computacionais de modelos publicados e não reproduzem exatamente a experiência de cada pessoa.</li>
            <li>
              Os autores do modelo de Machado et al. (2009) declaram que ele não se destina à tritanopia. Por isso, a
              tritanopia usa o modelo de Brettel, Viénot e Mollon (1997), que não tem parâmetro de severidade.
            </li>
            <li>
              As matrizes de Brettel foram calculadas para os primários sRGB com as funções de cone de Smith e Pokorny
              (1975), e com o branco sRGB como eixo neutro — adaptações documentadas em
              <code> docs/02-fundamentacao-matematica.md</code>.
            </li>
            <li>
              O Desafio das Cores não é um teste clínico. Os limites de dificuldade são parâmetros de design educativo, e
              a cor exibida depende da tela e do ambiente.
            </li>
          </ul>
        </section>

        <section className="card">
          <h2>Referências</h2>
          <ol>
            <li>
              MACHADO, G. M.; OLIVEIRA, M. M.; FERNANDES, L. A. F. A Physiologically-based Model for Simulation of Color
              Vision Deficiency. <em>IEEE Transactions on Visualization and Computer Graphics</em>, v. 15, n. 6, p.
              1291–1298, 2009.
            </li>
            <li>
              BRETTEL, H.; VIÉNOT, F.; MOLLON, J. D. Computerized simulation of color appearance for dichromats.{' '}
              <em>Journal of the Optical Society of America A</em>, v. 14, n. 10, p. 2647–2655, 1997.
            </li>
            <li>SMITH, V. C.; POKORNY, J. Funções de cone 2° (1975), via Colour &amp; Vision Research Laboratory (CVRL).</li>
            <li>W3C. <em>Filter Effects Module Level 1</em> — matrizes de escala de cinza, sépia e inversão.</li>
            <li>W3C. <em>CSS Color Module Level 4</em> — função de transferência sRGB, conversão para XYZ e CIELAB.</li>
          </ol>
          <p className="faint" style={{ margin: 0 }}>
            Detalhes, URLs e o que foi usado de cada fonte: <code>docs/03-referencias.md</code> no repositório.
          </p>
        </section>

        <section className="card">
          <h2>Privacidade e tecnologia</h2>
          <p>
            Aplicação estática (Vite, React e TypeScript). As imagens são processadas no navegador, com Canvas 2D, Typed
            Arrays e um Web Worker; nenhuma imagem é enviada a servidores e não há rastreamento.
          </p>
          <p style={{ margin: 0 }}>
            Código-fonte e documentação:{' '}
            <a href="https://github.com/LucianoBarral/ColorLab" rel="noreferrer">github.com/LucianoBarral/ColorLab</a>
          </p>
        </section>
      </div>
    </div>
  );
}
