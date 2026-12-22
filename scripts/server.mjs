import { readdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
  ".svg": "image/svg+xml",
};
const files = new Map();
for (const name of await readdir("dist")) {
  const type = types[extname(name)];
  if (type) files.set(`/${name}`, { type, data: await readFile(`dist/${name}`) });
}
files.set("/", files.get("/index.html"));
const port = Number(process.env.PORT ?? 4173);
createServer((req, res) => {
  const file = files.get(req.url.split("?")[0]);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; object-src 'none'",
  );
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cache-Control", "no-cache");
  if (!["GET", "HEAD"].includes(req.method)) res.writeHead(405, { Allow: "GET, HEAD" }).end();
  else if (!file) res.writeHead(404).end();
  else res.writeHead(200, { "Content-Type": file.type }).end(file.data);
}).listen(port, "127.0.0.1", () => console.log(`Каскад • http://127.0.0.1:${port}`));
