import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'astro/config';

/**
 * Serves extensionless media endpoints (/media/motor-test, /media/thermal-test)
 * with explicit `video/mp4` Content-Type and byte-range support during dev & preview.
 */
function extensionlessMediaPlugin() {
  const mediaFiles = new Set(['/media/motor-test', '/media/thermal-test']);

  const handler = (req, res, next) => {
    const pathname = (req.url || '').split('?')[0];
    if (!mediaFiles.has(pathname)) return next();

    const filePath = path.join(process.cwd(), 'public', pathname.slice(1));
    if (!fs.existsSync(filePath)) return next();

    const stat = fs.statSync(filePath);
    const total = stat.size;
    const range = req.headers.range;

    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Accept-Ranges', 'bytes');

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : total - 1;
      const chunkSize = end - start + 1;
      res.statusCode = 206;
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', chunkSize);
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Length', total);
    fs.createReadStream(filePath).pipe(res);
  };

  return {
    name: 'atlas-extensionless-media',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    }
  };
}

export default defineConfig({
  site: 'https://atlasmotion.com',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
    assets: '_astro'
  },
  vite: {
    plugins: [extensionlessMediaPlugin()],
    assetsInclude: ['**/*.glsl', '**/*.vert', '**/*.frag', '**/*.buf']
  }
});
