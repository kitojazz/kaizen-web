const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createTestDatabase, dropTestDatabase } = require("./db");
const { startServer } = require("./server");

function textOf(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    // Los valores de<input> (email, imagen de hero, etc.) viven en atributos.
    .replace(/<input\b[^>]*\bvalue="([^"]*)"[^>]*>/gi, (_match, value) => ` ${value} `)
    .replace(/<[^>]+>/g, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

async function setupTestApp() {
  await createTestDatabase();
  const traceFile = path.join(
    os.tmpdir(),
    `kaizen-sql-trace-${process.pid}-${Date.now()}.log`,
  );
  const server = await startServer({ traceFile });
  return {
    server,
    baseUrl: server.baseUrl,
    cookie: server.cookie,
    traceFile,
    request: (urlPath, options) => server.request(urlPath, options),
    textOf,
    async teardown() {
      server.stop();
      await dropTestDatabase();
      fs.rmSync(traceFile, { force: true });
    },
  };
}

module.exports = { setupTestApp, textOf };
