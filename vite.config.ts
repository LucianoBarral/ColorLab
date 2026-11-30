import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base '/ColorLab/' = caminho do GitHub Pages (https://<usuário>.github.io/ColorLab/)
export default defineConfig({
  base: '/ColorLab/',
  plugins: [react()],
  worker: { format: 'es' },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
} as never);
