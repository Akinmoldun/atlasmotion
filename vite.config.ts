import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, type Connect, type Plugin } from "vite";
import type { ContactInquiryPayload, ContactInquiryRecord } from "./src/types";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "public");

const PAGE_ROUTES: Record<string, string> = {
  "": "index.html",
  "thesis": "thesis/index.html",
  "writing": "writing/index.html",
  "writing/atlas-testing": "writing/atlas-testing/index.html",
  "blog/tested-beyond-the-limit": "blog/tested-beyond-the-limit/index.html",
  "contact": "contact/index.html",
  "order": "order/index.html",
  "order/singles": "order/singles/index.html",
  "actuator-interest": "actuator-interest/index.html",
  "motors/2207": "motors/2207/index.html",
  "motors/2207/single": "motors/2207/single/index.html",
  "motors/3115": "motors/3115/index.html",
  "motors/3115/single": "motors/3115/single/index.html",
  "motors/4112": "motors/4112/index.html",
  "motors/4112/single": "motors/4112/single/index.html",
  "terms-and-conditions": "terms-and-conditions/index.html",
  "privacy-policy": "privacy-policy/index.html",
  "returns-and-refunds": "returns-and-refunds/index.html",
  "shipping-policy": "shipping-policy/index.html",
};

const MEDIA_FILES: Record<string, string> = {
  "/media/motor-test": path.join(
    PUBLIC_DIR,
    "videos/research/tested-beyond-the-limit/motor-test.mp4"
  ),
  "/media/thermal-test": path.join(
    PUBLIC_DIR,
    "videos/research/tested-beyond-the-limit/thermal-test.mp4"
  ),
};

const inquiries: ContactInquiryRecord[] = [];

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const json = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(json);
}

const MAX_JSON_BODY_BYTES = 64 * 1024;

function readJsonBody(req: IncomingMessage): Promise<ContactInquiryPayload> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let aborted = false;

    req.on("data", (chunk: Buffer) => {
      if (aborted) return;
      totalBytes += chunk.length;
      if (totalBytes > MAX_JSON_BODY_BYTES) {
        aborted = true;
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (aborted) return;
      try {
        const text = Buffer.concat(chunks).toString("utf8");
        resolve(text ? (JSON.parse(text) as ContactInquiryPayload) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", (err) => {
      if (!aborted) reject(err);
    });
  });
}

function streamVideoFile(
  req: IncomingMessage,
  res: ServerResponse,
  filePath: string
): boolean {
  if (!fs.existsSync(filePath)) return false;
  const stat = fs.statSync(filePath);
  const total = stat.size;
  const rangeHeader = req.headers.range;

  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Content-Type", "video/mp4");

  if (rangeHeader) {
    const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
    if (match) {
      const start = Number(match[1]);
      const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
      if (start >= total || start > end) {
        res.statusCode = 416;
        res.setHeader("Content-Range", `bytes */${total}`);
        res.end();
        return true;
      }
      res.statusCode = 206;
      res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
      res.setHeader("Content-Length", String(end - start + 1));
      if (req.method === "HEAD") {
        res.end();
        return true;
      }
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return true;
    }
  }

  res.statusCode = 200;
  res.setHeader("Content-Length", String(total));
  if (req.method === "HEAD") {
    res.end();
    return true;
  }
  fs.createReadStream(filePath).pipe(res);
  return true;
}

function serve404Page(res: ServerResponse, rootDir: string): void {
  const notFoundPath = path.join(rootDir, "404.html");
  res.statusCode = 404;
  if (fs.existsSync(notFoundPath)) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    fs.createReadStream(notFoundPath).pipe(res);
    return;
  }
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.end("Not found");
}

function createAtlasMiddleware(distDir?: string) {
  return (server: { middlewares: Connect.Server }) => {
    server.middlewares.use(async (req, res, next) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
      res.setHeader("X-Frame-Options", "SAMEORIGIN");

      const rawUrl = req.url || "/";
      const parsed = new URL(rawUrl, "http://127.0.0.1");
      const pathname = parsed.pathname;

      if (pathname === "/api/health") {
        sendJson(res, 200, { ok: true });
        return;
      }

      if (pathname === "/api/ads-eligibility") {
        sendJson(res, 200, { allowed: false });
        return;
      }

      if (pathname === "/api/contact") {
        if (req.method !== "POST") {
          sendJson(res, 405, { ok: false, error: "Method not allowed." });
          return;
        }
        try {
          const payload = await readJsonBody(req);
          if (!String(payload.website || "").trim()) {
            const email = String(payload.email || "").trim();
            if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
              sendJson(res, 400, {
                ok: false,
                error: "Please enter a valid email address.",
              });
              return;
            }
            inquiries.push({
              id: `inq_${Date.now()}_${inquiries.length + 1}`,
              receivedAt: new Date().toISOString(),
              payload,
            });
          }
          sendJson(res, 200, { ok: true });
        } catch (err) {
          const status =
            err instanceof Error && err.message === "Payload too large" ? 413 : 400;
          sendJson(res, status, {
            ok: false,
            error:
              status === 413
                ? "Request payload too large."
                : "Invalid request payload.",
          });
        }
        return;
      }

      if (
        (req.method === "GET" || req.method === "HEAD") &&
        /^\/(?:models|textures|fonts|images|videos|documents|_astro)\//.test(pathname)
      ) {
        res.setHeader("Cache-Control", "public, max-age=3600");
      }

      if (
        (req.method === "GET" || req.method === "HEAD") &&
        pathname === "/videos/video.mp4"
      ) {
        const baseVideoDir = distDir ? path.join(distDir, "videos") : path.join(PUBLIC_DIR, "videos");
        const desktopVideo = path.join(baseVideoDir, "video.mp4");
        const fallbackVideo = path.join(baseVideoDir, "video_MOBILE.mp4");
        const target = fs.existsSync(desktopVideo) ? desktopVideo : fallbackVideo;
        if (streamVideoFile(req, res, target)) {
          return;
        }
      }

      const mediaPath = MEDIA_FILES[pathname];
      if (mediaPath) {
        const resolvedMedia = distDir
          ? path.join(distDir, path.relative(PUBLIC_DIR, mediaPath))
          : mediaPath;
        if (!streamVideoFile(req, res, resolvedMedia)) {
          res.statusCode = 404;
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.end("Not found");
        }
        return;
      }

      const trimmed = pathname.replace(/^\/+|\/+$/g, "");
      const matchedHtml = PAGE_ROUTES[trimmed];
      if (matchedHtml) {
        if (distDir) {
          const builtFile = path.join(distDir, matchedHtml);
          if (fs.existsSync(builtFile)) {
            res.statusCode = 200;
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            if (req.method === "HEAD") {
              res.end();
              return;
            }
            fs.createReadStream(builtFile).pipe(res);
            return;
          }
        } else {
          req.url = `/${matchedHtml}${parsed.search}`;
          next();
          return;
        }
      }

      const isInternalOrAsset =
        pathname.startsWith("/@") ||
        pathname.startsWith("/node_modules/") ||
        pathname.startsWith("/src/") ||
        pathname.startsWith("/api/") ||
        pathname.startsWith("/__vite") ||
        path.extname(pathname) !== "";

      if ((req.method === "GET" || req.method === "HEAD") && !isInternalOrAsset) {
        serve404Page(res, distDir || __dirname);
        return;
      }

      next();
    });
  };
}

function atlasMotionPlugin(): Plugin {
  return {
    name: "atlas-motion-server",
    configureServer: createAtlasMiddleware(),
    configurePreviewServer: createAtlasMiddleware(path.resolve(__dirname, "dist")),
  };
}

const rollupInputs: Record<string, string> = {
  home: path.resolve(__dirname, "index.html"),
  notFound: path.resolve(__dirname, "404.html"),
};

for (const [routeKey, relPath] of Object.entries(PAGE_ROUTES)) {
  if (!routeKey) continue;
  const entryName = routeKey.replace(/\//g, "_");
  rollupInputs[entryName] = path.resolve(__dirname, relPath);
}

export default defineConfig({
  plugins: [atlasMotionPlugin()],
  build: {
    rollupOptions: {
      input: rollupInputs,
    },
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true,
  },
});
