import { useEffect, useRef } from 'react';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { useRoute } from './router';
import { ImageProvider } from './state/imageStore';
import { Home } from './pages/Home';
import { About } from './pages/About';
import { FilterStudio } from './modules/filter-studio/FilterStudio';
import { ColorVision } from './modules/color-vision/ColorVision';
import { ColorChallenge } from './modules/color-challenge/ColorChallenge';

const TITLES = {
  home: 'ColorLab',
  studio: 'Estúdio de Filtros · ColorLab',
  vision: 'Simulador de Daltonismo · ColorLab',
  challenge: 'Desafio das Cores · ColorLab',
  about: 'Sobre · ColorLab',
} as const;

export function App() {
  const route = useRoute();
  const mainRef = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    document.title = TITLES[route];
    if (first.current) {
      first.current = false;
      return;
    }
    // Ao trocar de página, leva o foco ao conteúdo (leitores de tela anunciam a nova página).
    window.scrollTo(0, 0);
    mainRef.current?.focus();
  }, [route]);

  return (
    <ImageProvider>
      <a className="skip-link" href="#conteudo" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>
        Pular para o conteúdo
      </a>
      <Header route={route} />
      <main id="conteudo" ref={mainRef} tabIndex={-1} style={{ outline: 'none' }}>
        {route === 'home' && <Home />}
        {route === 'studio' && <FilterStudio />}
        {route === 'vision' && <ColorVision />}
        {route === 'challenge' && <ColorChallenge />}
        {route === 'about' && <About />}
      </main>
      <Footer />
    </ImageProvider>
  );
}
