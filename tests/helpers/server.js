// Arranca la app Next de producción contra la BD efímera y expone helpers
// para hacer requests HTTP con cookie de sesión y medir las queries SQL.
const { spawn } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");
const { getConnection } = require("./db");

const ROOT = path.resolve(__dirname, "../..");

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
    server.on("error", reject);
  });
}

async function startServer({ traceFile }) {
  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(port),
      HOST: "127.0.0.1",
      KAIZEN_SQL_TRACE: "1",
      KAIZEN_SQL_TRACE_FILE: traceFile,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let output = "";
  child.stdout.on("data", (chunk) => (output += chunk.toString()));
  child.stderr.on("data", (chunk) => (output += chunk.toString()));

  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`El servidor salió antes de arrancar:\n${output}`);
    }
    try {
      const res = await fetch(`${baseUrl}/admin/login`);
      if (res.ok) break;
    } catch {
      // todavía no escucha
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  const cookie = await createSession();

  return {
    baseUrl,
    port,
    cookie,
    async request(urlPath, options = {}) {
      const before = traceSize(traceFile);
      const res = await fetch(`${baseUrl}${urlPath}`, {
        redirect: "manual",
        ...options,
        headers: {
          ...(cookie ? { cookie: `kaizen_admin=${cookie}` } : {}),
          ...(options.headers || {}),
        },
      });
      const body = await res.text();
      return {
        status: res.status,
        body,
        location: res.headers.get("location"),
        sql: readTraceSince(traceFile, before),
      };
    },
    stop() {
      if (child.exitCode === null) child.kill("SIGTERM");
    },
    get output() {
      return output;
    },
  };
}

function traceSize(file) {
  try {
    return fs.statSync(file).size;
  } catch {
    return 0;
  }
}

function readTraceSince(file, offset) {
  try {
    const fd = fs.openSync(file, "r");
    try {
      const size = fs.fstatSync(fd).size;
      const length = Math.max(0, size - offset);
      const buf = Buffer.alloc(length);
      fs.readSync(fd, buf, 0, length, offset);
      return buf
        .toString("utf8")
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line).sql);
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return [];
  }
}

async function createSession() {
  const conn = await getConnection();
  try {
    const [[user]] = await conn.query(
      "SELECT id FROM users WHERE role_key = 'super_admin' LIMIT 1",
    );
    if (!user) throw new Error("No existe Super Admin en la BD de test");
    const token = crypto.randomBytes(32).toString("base64url");
    const hash = crypto.createHash("sha256").update(token).digest("hex");
    const now = new Date();
    const expires = new Date(now.getTime() + 8 * 3600 * 1000);
    await conn.query(
      `INSERT INTO user_sessions
        (id, user_id, token_hash, ip, user_agent, created_at, last_seen_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        user.id,
        hash,
        "127.0.0.1",
        "kaizen-tests",
        now,
        now,
        expires,
      ],
    );
    return token;
  } finally {
    await conn.end();
  }
}

module.exports = { startServer };
