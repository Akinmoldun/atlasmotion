import type { IncomingMessage, ServerResponse } from "node:http";
import type { ContactInquiryPayload } from "../src/types";

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

const MAX_JSON_BODY_BYTES = 64 * 1024;

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function readJsonBody(req: VercelRequest): Promise<ContactInquiryPayload> {
  if (req.body !== undefined) {
    if (typeof req.body === "string") {
      if (Buffer.byteLength(req.body, "utf8") > MAX_JSON_BODY_BYTES) {
        return Promise.reject(new Error("Payload too large"));
      }
      try {
        return Promise.resolve(
          req.body ? (JSON.parse(req.body) as ContactInquiryPayload) : {}
        );
      } catch (err) {
        return Promise.reject(err);
      }
    }
    if (req.body && typeof req.body === "object") {
      const serializedSize = Buffer.byteLength(JSON.stringify(req.body), "utf8");
      if (serializedSize > MAX_JSON_BODY_BYTES) {
        return Promise.reject(new Error("Payload too large"));
      }
      return Promise.resolve(req.body as ContactInquiryPayload);
    }
  }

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

export default async function handler(
  req: VercelRequest,
  res: ServerResponse
): Promise<void> {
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
}
