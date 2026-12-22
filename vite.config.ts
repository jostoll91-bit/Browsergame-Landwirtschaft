import { defineConfig } from 'vite';
// Relative Pfade, damit das Spiel unter jeder Adresse läuft (GitHub Pages, Datei-Ablage, Artefakt).
export default defineConfig({
  base: './',
  build: { target: 'es2022', rollupOptions: { input: { spiel: 'index.html', muster: 'muster.html' } } },
});
