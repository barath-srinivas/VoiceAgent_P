import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createDemoApp } from "./app.js";

const packageRoot = join(fileURLToPath(import.meta.url), "..", "..");
const publicDir = join(packageRoot, "dist", "public");
const port = Number(process.env.PORT ?? 3000);

const app = createDemoApp();

const MIME: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
};

const server = createServer(async (req, res) => {
  const method = req.method ?? "GET";
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  const pathname = url.pathname;

  if (method === "GET" && !pathname.startsWith("/sessions") && pathname !== "/health") {
    const filePath = join(publicDir, pathname === "/" ? "index.html" : pathname);
    if (existsSync(filePath)) {
      const ext = extname(filePath);
      res.writeHead(200, { "content-type": MIME[ext] ?? "application/octet-stream" });
      res.end(readFileSync(filePath));
      return;
    }
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.from(chunk));
  }
  const body = Buffer.concat(chunks).toString("utf8");

  try {
    const response = await app.handleRequest({
      method,
      pathname,
      body,
      contentType: req.headers["content-type"],
    });

    res.writeHead(response.status, response.headers);
    res.end(response.body);
  } catch (error) {
    console.error(error);
    res.writeHead(500, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "internal_server_error" }));
  }
});

server.listen(port, () => {
  console.log(`Voice agent demo listening on http://localhost:${port}`);
});
