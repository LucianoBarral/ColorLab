import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Content-Security-Policy só no build de produção: o servidor de desenvolvimento
 * do Vite injeta scripts inline (hot reload), que uma CSP estrita bloquearia.
 * Nenhuma conexão externa é permitida: as imagens nunca saem do dispositivo.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

const cspPlugin = (): Plugin => ({
  name: 'colorlab-csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace('<meta name="color-scheme"', '<meta http-equiv="Content-Security-Policy" content="' + CSP + '" />\n    <meta name="color-scheme"'),
});

// base '/ColorLab/' = caminho do GitHub Pages (https://<usuário>.github.io/ColorLab/)
export default defineConfig({
  base: '/ColorLab/',
  plugins: [react(), cspPlugin()],
  worker: { format: 'es' },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
} as never);
