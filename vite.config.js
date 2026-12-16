import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

// /work/ares -> /work/ares/ when that folder has an index.html, the way GitHub Pages and
// Netlify answer a directory without its slash. Dev and preview only; the build is untouched.
function directorySlash() {
  const redirect = (base) => (req, res, next) => {
    const [path, query = ''] = (req.url || '').split('?');
    if (path.endsWith('/') || /\.[a-z0-9]+$/i.test(path) || !existsSync(resolve(base, `.${path}`, 'index.html'))) {
      return next();
    }
    res.statusCode = 301;
    res.setHeader('Location', `${path}/${query ? `?${query}` : ''}`);
    res.end();
  };
  return {
    name: 'directory-slash',
    // Block bodies on purpose: a function returned from these hooks would run as a post-hook
    configureServer(server) {
      server.middlewares.use(redirect(root));
    },
    configurePreviewServer(server) {
      server.middlewares.use(redirect(resolve(root, 'dist')));
    },
  };
}

export default defineConfig({
  // A multi-page site: unknown paths get a 404, like a static host, instead of the home page
  appType: 'mpa',
  plugins: [directorySlash()],
  build: {
    // Every HTML page must be listed here or it is left out of the build.
    // Case studies live at /work/<id>/ and are linked from src/content.js (caseStudy).
    rolldownOptions: {
      input: {
        main: resolve(root, 'index.html'),
        ares: resolve(root, 'work/ares/index.html'),
        mangamatch: resolve(root, 'work/mangamatch/index.html'),
        datrack: resolve(root, 'work/datrack/index.html'),
      },
    },
    // three.js (~518 kB, ~130 kB gzipped) is the only chunk past Vite's 500 kB default. It is
    // already split out and loaded on demand (after the load event, and only with WebGL), and
    // its WebGLRenderer pulls in most of the library, so named imports don't shrink it.
    // The limit sits just above it so any new oversized chunk still warns.
    chunkSizeWarningLimit: 560,
  },
});
