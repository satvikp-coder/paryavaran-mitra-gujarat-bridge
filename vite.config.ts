import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {createHash} from 'crypto';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    // "/" on Vercel; GitHub Pages serves a project site from "/<repository>/".
    base: process.env.VITE_BASE_PATH || '/',
    plugins: [
      // Writes the built file list and a content version into the service worker.
      {
        name: 'service-worker-manifest',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const dist = path.resolve(__dirname, 'dist');
          const worker = path.join(dist, 'sw.js');
          const files = (dir: string): string[] =>
            fs.readdirSync(path.join(dist, dir), {withFileTypes: true}).flatMap((e) => {
              const name = dir ? `${dir}/${e.name}` : e.name;
              return e.isDirectory() ? files(name) : [name];
            });
          const all = files('').filter((f) => f !== 'sw.js').sort();
          const hash = createHash('sha256').update(fs.readFileSync(worker));
          for (const f of all) hash.update(f).update(fs.readFileSync(path.join(dist, f)));
          // District files are cached as the citizen visits them, not up front.
          const precache = all.filter((f) => !f.startsWith('data/districts/') && !f.startsWith('src/'));
          const source = fs
            .readFileSync(worker, 'utf8')
            .replace('__SW_VERSION__', hash.digest('hex').slice(0, 12))
            .replace('self.__PRECACHE_PLACEHOLDER__ || []', JSON.stringify(precache));
          fs.writeFileSync(worker, source);
        },
      },
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
