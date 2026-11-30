import { useEffect, useState } from 'react';
import { Eye, Grid3x3, Info, Moon, SlidersHorizontal, Sun } from 'lucide-react';
import { ROUTES, type Route } from '../../router';

type Theme = 'light' | 'dark';

function currentTheme(): Theme {
  const set = document.documentElement.dataset.theme;
  if (set === 'light' || set === 'dark') return set;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function Logo() {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--text)" />
      <circle cx="12" cy="13" r="7" fill="#e5484d" fillOpacity=".92" />
      <circle cx="20" cy="13" r="7" fill="#30a46c" fillOpacity=".85" />
      <circle cx="16" cy="20" r="7" fill="#3e63dd" fillOpacity=".85" />
    </svg>
  );
}

const LINKS: { route: Route; label: string; short: string; Icon: typeof Eye }[] = [
  { route: 'studio', label: 'Estúdio de Filtros', short: 'Estúdio', Icon: SlidersHorizontal },
  { route: 'vision', label: 'Simulador', short: 'Simulador', Icon: Eye },
  { route: 'challenge', label: 'Desafio', short: 'Desafio', Icon: Grid3x3 },
  { route: 'about', label: 'Sobre', short: 'Sobre', Icon: Info },
];

export function Header({ route }: { route: Route }) {
  const [theme, setTheme] = useState<Theme>(() => currentTheme());

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('colorlab-theme', theme);
    } catch {
      /* armazenamento indisponível: o tema vale só nesta visita */
    }
  }, [theme]);

  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  return (
    <header className="header">
      <div className="container header-inner">
        <a className="brand" href={ROUTES.home} aria-label="ColorLab — página inicial">
          <Logo />
          <span>ColorLab</span>
          <small>Transformações Lineares e Percepção das Cores</small>
        </a>
        <nav className="nav" aria-label="Módulos">
          {LINKS.map(({ route: r, label, short, Icon }) => (
            <a key={r} href={ROUTES[r]} aria-current={route === r ? 'page' : undefined}>
              <Icon size={17} aria-hidden="true" />
              <span className="nav-label">{label}</span>
              <span className="nav-label-short">{short}</span>
            </a>
          ))}
        </nav>
        <button
          type="button"
          className="icon-btn"
          onClick={() => setTheme(next)}
          aria-label={next === 'dark' ? 'Ativar tema escuro' : 'Ativar tema claro'}
          title={next === 'dark' ? 'Tema escuro' : 'Tema claro'}
        >
          {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}
