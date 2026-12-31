import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The whole game becomes one self-contained HTML file: dist/index.html.
export default defineConfig({ plugins: [viteSingleFile()] });
