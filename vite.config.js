import { existsSync, mkdirSync, renameSync } from 'fs';
import { resolve } from 'path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// Serves /family in dev and emits dist/family/index.html in builds so
// static servers resolve /family without extra rewrite rules.
function familyRoute() {
  let outDir = resolve(__dirname, 'dist');
  let isBuild = false;

  return {
    name: 'family-route',
    configResolved(config) {
      isBuild = config.command === 'build';
      outDir = resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [pathname, query] = (req.url || '').split('?');
        if (pathname === '/family' || pathname === '/family/') {
          req.url = `/family.html${query ? `?${query}` : ''}`;
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [pathname, query] = (req.url || '').split('?');
        if (pathname === '/family' || pathname === '/family/') {
          req.url = `/family/index.html${query ? `?${query}` : ''}`;
        }
        next();
      });
    },
    closeBundle() {
      if (!isBuild) return;
      const from = resolve(outDir, 'family.html');
      const to = resolve(outDir, 'family', 'index.html');
      if (existsSync(from)) {
        mkdirSync(resolve(outDir, 'family'), { recursive: true });
        renameSync(from, to);
      }
    },
  };
}

export default defineConfig({
  plugins: [
    tailwindcss(),
    familyRoute(),
  ],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        family_doh: resolve(__dirname, 'family.html'),
      },
    },
  },
});
