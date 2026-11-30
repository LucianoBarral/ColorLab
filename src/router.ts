/**
 * Roteamento por hash (#/estudio). Funciona no GitHub Pages sem configuração de servidor:
 * recarregar a página nunca gera 404, porque o caminho real é sempre index.html.
 */
import { useEffect, useState } from 'react';

export type Route = 'home' | 'studio' | 'vision' | 'challenge' | 'about';

export const ROUTES: Readonly<Record<Route, string>> = {
  home: '#/',
  studio: '#/estudio',
  vision: '#/simulador',
  challenge: '#/desafio',
  about: '#/sobre',
};

function parse(hash: string): Route {
  const found = (Object.keys(ROUTES) as Route[]).find((r) => ROUTES[r] === hash);
  return found ?? 'home';
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export const navigate = (r: Route) => {
  window.location.hash = ROUTES[r];
};
