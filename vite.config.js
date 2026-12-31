import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Each page becomes one self-contained HTML file. PAGE=dig.html builds the 3D digging test.
export default defineConfig({
  plugins: [viteSingleFile()],
  build: { emptyOutDir: false, rollupOptions: { input: process.env.PAGE ?? 'index.html' } },
});
