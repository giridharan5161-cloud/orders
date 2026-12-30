/**
 * OrderNote — Lightweight Zero-Dependency Linux Server
 * Serves the PWA frontend + Real-Time Multi-User Sync (REST + SSE)
 * Run: node server.js   (or PORT=8080 node server.js)
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
};

function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
      if (parsed && typeof parsed === "object") {
        parsed.workspaces = Array.isArray(parsed.workspaces) ? parsed.workspaces : null;
        parsed.rooms = parsed.rooms && typeof parsed.rooms === "object" ? parsed.rooms : {};
        return parsed;
      }
    }
  } catch (err) {
    console.error("Failed to read db.json:", err.message);
  }
  return { workspaces: null, rooms: {}, updatedAt: Date.now() };
}

let db = loadDb();
let saveTimer = null;

function persistDb() {
  db.updatedAt = Date.now();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      const tmp = DB_FILE + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify(db), "utf8");
      fs.renameSync(tmp, DB_FILE);
    } catch (err) {
      console.error("Failed to write db.json:", err.message);
    }
  }, 150);
}

// Connected SSE clients for instant real-time broadcast
const sseClients = new Set();

function broadcastUpdate(payload) {
  const msg = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(msg);
    } catch {
      sseClients.delete(res);
    }
  }
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(body);
}

function readRequestBody(req, maxBytes = 15 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : null);
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

function cleanId(str) {
  return String(str || "the-square").replace(/[^a-zA-Z0-9_-]/g, "") || "the-square";
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = urlObj.pathname;

  // CORS preflight
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    res.end();
    return;
  }

  // Health check
  if (pathname === "/api/health" && req.method === "GET") {
    sendJson(res, 200, { ok: true, mode: "linux-realtime", clients: sseClients.size });
    return;
  }

  // Real-time Server-Sent Events stream
  if (pathname === "/api/events" && req.method === "GET") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*",
    });
    res.write(`data: ${JSON.stringify({ type: "connected", ts: Date.now() })}\n\n`);
    sseClients.add(res);

    const keepAlive = setInterval(() => {
      try {
        res.write(": ping\n\n");
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 25000);

    req.on("close", () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
    return;
  }

  // Workspaces list GET / PUT
  if (pathname === "/api/workspaces") {
    if (req.method === "GET") {
      sendJson(res, 200, { workspaces: db.workspaces });
      return;
    }
    if (req.method === "PUT") {
      try {
        const body = await readRequestBody(req);
        if (Array.isArray(body)) {
          db.workspaces = body;
          persistDb();
          broadcastUpdate({ type: "workspaces", ts: Date.now() });
        }
        sendJson(res, 200, { ok: true });
      } catch (e) {
        sendJson(res, 400, { error: e.message });
      }
      return;
    }
  }

  // Room state GET: /api/state/:room
  const roomMatch = pathname.match(/^\/api\/state\/([^/]+)$/);
  if (roomMatch && req.method === "GET") {
    const room = cleanId(roomMatch[1]);
    sendJson(res, 200, {
      room,
      workspaces: db.workspaces,
      data: db.rooms[room] || null,
    });
    return;
  }

  // Room key PUT: /api/state/:room/:key (orders | menu | staff | tax)
  const keyMatch = pathname.match(/^\/api\/state\/([^/]+)\/(orders|menu|staff|tax)$/);
  if (keyMatch && req.method === "PUT") {
    const room = cleanId(keyMatch[1]);
    const key = keyMatch[2];
    try {
      const body = await readRequestBody(req);
      if (!db.rooms[room]) db.rooms[room] = {};
      db.rooms[room][key] = body;
      persistDb();
      broadcastUpdate({ type: "update", room, key, ts: Date.now() });
      sendJson(res, 200, { ok: true });
    } catch (e) {
      sendJson(res, 400, { error: e.message });
    }
    return;
  }

  // Serve static files cleanly
  let reqPath = pathname === "/" ? "/index.html" : pathname;
  reqPath = decodeURIComponent(reqPath);
  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, "");
  const fullPath = path.join(ROOT_DIR, safePath);

  // Block access to server.js, data/, .git/, csvs
  if (
    !fullPath.startsWith(ROOT_DIR) ||
    safePath.startsWith("data") ||
    safePath.startsWith(".git") ||
    safePath.endsWith(".csv") ||
    safePath === "server.js"
  ) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(fullPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, {
      "Content-Type": mime,
      "Cache-Control": ext === ".html" || ext === ".js" || ext === ".css" ? "no-cache" : "public, max-age=86400",
    });
    fs.createReadStream(fullPath).pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`OrderNote Real-Time Server running at http://${HOST}:${PORT}`);
});
