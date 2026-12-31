import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained HTML file, so the test can be opened anywhere, including offline.
export default defineConfig({ plugins: [viteSingleFile()] });
