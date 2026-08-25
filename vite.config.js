import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Dev-only endpoint so review comments made in the 3D view land in a real file
 * (comments.json at the project root) instead of being trapped in the browser.
 *   GET  /__comments  -> the current list
 *   POST /__comments  -> replace the list
 */
function commentApi() {
  const file = path.resolve(process.cwd(), 'comments.json');
  return {
    name: 'comment-api',
    configureServer(server) {
      server.middlewares.use('/__comments', (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        if (req.method === 'GET') {
          res.end(fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '[]');
          return;
        }
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (c) => { body += c; });
          req.on('end', () => {
            try {
              JSON.parse(body);                       // reject malformed writes
              fs.writeFileSync(file, body, 'utf8');
              res.end('{"ok":true}');
            } catch {
              res.statusCode = 400;
              res.end('{"ok":false}');
            }
          });
          return;
        }
        res.statusCode = 405;
        res.end('{"ok":false}');
      });
    }
  };
}

/**
 * Dev-only endpoint for the plan-underlay calibration.  The sheet alignment is
 * measured BY HAND with the nudge sliders — that is a human judging linework
 * against geometry, and it beats anything automatic.  But it lives in
 * localStorage, so it is invisible to a fresh browser profile and to every
 * headless screenshot.  This lets one click push it to disk, from where it can
 * be baked into src/data/sheets.js as the default.
 *   POST /__calib  -> write underlay-calibration.json
 */
function calibApi() {
  const file = path.resolve(process.cwd(), 'underlay-calibration.json');
  return {
    name: 'calib-api',
    configureServer(server) {
      server.middlewares.use('/__calib', (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        if (req.method === 'GET') {
          res.end(fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '{}');
          return;
        }
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (c) => { body += c; });
          req.on('end', () => {
            try {
              JSON.parse(body);
              fs.writeFileSync(file, body, 'utf8');
              res.end('{"ok":true}');
            } catch {
              res.statusCode = 400;
              res.end('{"ok":false}');
            }
          });
          return;
        }
        res.statusCode = 405;
        res.end('{"ok":false}');
      });
    }
  };
}

/**
 * Refuse to finish a build that would publish the architect's originals.
 *
 * Everything in public/ is copied verbatim into dist/. .gitignore has no say
 * in that, so a file can be correctly excluded from the repository and still
 * be served at a guessable URL the moment the site is deployed. The originals
 * live in private/ for that reason; this fails the build loudly if any of them
 * ever come back.
 */
function noOriginals() {
  const FORBIDDEN = [/\.pdf$/i, /sheets[\/][gft]\.jpg$/i];
  const walk = (dir, hits = []) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full, hits);
      else if (FORBIDDEN.some((re) => re.test(full))) hits.push(full);
    }
    return hits;
  };
  return {
    name: 'no-originals',
    closeBundle() {
      const out = path.resolve(process.cwd(), 'dist');
      if (!fs.existsSync(out)) return;
      const hits = walk(out);
      if (hits.length) {
        throw new Error(
          'Build would publish the original drawings: ' + hits.join(', ') +
          ' -- move them out of public/ (see private/) and rebuild.'
        );
      }
    }
  };
}

export default defineConfig({
  plugins: [react(), commentApi(), calibApi(), noOriginals()],
  base: './',
  server: { port: 5173, open: true },
  build: { outDir: 'dist', chunkSizeWarningLimit: 1600 }
});
