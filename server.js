"use strict";

const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");

const {
  isValidSixDigitPin,
  hashPin,
  verifyPinHash,
  parseEnvFile,
  writeEnvFile,
  signToken,
  verifySignedToken,
  parseCookies,
} = require("./lib/security");

const {
  DATA_DIR,
  createDefaultTelemetry,
  readSiteConfig,
  writeSiteConfig,
  resetSiteConfig,
  readTelemetry,
  writeTelemetry,
} = require("./lib/store");
const { createGitHubCms } = require("./lib/github-cms");

const ROOT_DIR = __dirname;
const ENV_PATH = process.env.PORTFOLIO_ENV_PATH
  ? path.resolve(process.env.PORTFOLIO_ENV_PATH)
  : path.join(ROOT_DIR, ".env");
const PROTECTED_DIR = path.join(ROOT_DIR, "protected");
const githubCms = createGitHubCms({ dataDir: DATA_DIR });

const COOKIE_NAME = "sudhan_admin_sid";
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
const MAX_BODY_BYTES = 256 * 1024;

const PUBLIC_FILES = new Set([
  "index.html",
  "styles.css",
  "script.js",
  "site-sync.js",
  "site-config.json",
  "notification-config.js",
  "paper-plane-notify.css",
  "paper-plane-notify.js",
]);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".pdf": "application/pdf",
};

let envConfig = parseEnvFile(ENV_PATH);

if (!envConfig.ADMIN_PIN_SALT || !envConfig.ADMIN_PIN_HASH || !envConfig.SESSION_SECRET) {
  console.error(
    "Missing ADMIN_PIN_SALT / ADMIN_PIN_HASH / SESSION_SECRET in .env. Run `node set-pin.js` first."
  );
  process.exit(1);
}

const PORT = Number(process.env.PORT || envConfig.PORT || 4173);
const HOST = process.env.HOST || "127.0.0.1";

const sessions = new Map(); // sid -> { sid, createdAt, expiresAt, ip }
const loginFailures = new Map(); // ip -> { count, lockedUntil }
const activeVisitors = new Map(); // streamId -> { streamId, visitorId, page, ipMasked, connectedAt, res }
const adminStreams = new Set(); // { sid, res }

let telemetryState = readTelemetry();
let telemetryDirty = false;

setInterval(() => {
  if (telemetryDirty) {
    telemetryDirty = false;
    try {
      writeTelemetry(telemetryState);
    } catch (_err) {
      // Ignore transient write errors
    }
  }
}, 2500);

function getClientIp(req) {
  const raw = req.socket?.remoteAddress || "127.0.0.1";
  return raw.replace(/^::ffff:/, "");
}

function maskIp(ip) {
  if (ip === "127.0.0.1" || ip === "::1") return "localhost";
  const parts = ip.split(".");
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.x.${parts[3]}`;
  }
  return `${ip.slice(0, 8)}...`;
}

function setSecurityHeaders(res, isSensitive = false) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", isSensitive ? "DENY" : "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "same-origin");
  if (isSensitive) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("Pragma", "no-cache");
  }
}

function sendJson(res, status, data, extraHeaders = {}) {
  setSecurityHeaders(res, true);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function sendText(res, status, message, isSensitive = true) {
  setSecurityHeaders(res, isSensitive);
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(message);
}

function serveFile(res, filePath, isSensitive = false, req = null) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".mp4" || ext === ".webm") {
    fs.stat(filePath, (err, stat) => {
      if (err || !stat.isFile()) {
        sendText(res, 404, "Not found", isSensitive);
        return;
      }
      setSecurityHeaders(res, isSensitive);
      const mime = MIME_TYPES[ext] || "application/octet-stream";
      const total = stat.size;
      const rangeHeader = req && req.headers ? req.headers.range : "";
      if (typeof rangeHeader === "string" && rangeHeader.startsWith("bytes=")) {
        const parts = rangeHeader.replace(/^bytes=/, "").split("-");
        const start = Math.max(0, Number.parseInt(parts[0], 10) || 0);
        const rawEnd = parts[1] ? Number.parseInt(parts[1], 10) : total - 1;
        const end = Math.min(total - 1, Number.isFinite(rawEnd) ? rawEnd : total - 1);
        if (start > end || start >= total) {
          res.writeHead(416, { "Content-Range": `bytes */${total}` });
          res.end();
          return;
        }
        res.writeHead(206, {
          "Content-Range": `bytes ${start}-${end}/${total}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(end - start + 1),
          "Content-Type": mime,
        });
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }
      res.writeHead(200, {
        "Content-Type": mime,
        "Content-Length": String(total),
        "Accept-Ranges": "bytes",
      });
      fs.createReadStream(filePath).pipe(res);
    });
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      sendText(res, 404, "Not found", isSensitive);
      return;
    }
    setSecurityHeaders(res, isSensitive);
    const headers = {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    };
    if (!isSensitive && (ext === ".html" || ext === ".js" || ext === ".css")) {
      headers["Cache-Control"] = "no-cache, must-revalidate";
    }
    res.writeHead(200, headers);
    res.end(content);
  });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error("BODY_TOO_LARGE"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch (_err) {
        reject(new Error("INVALID_JSON"));
      }
    });
    req.on("error", reject);
  });
}

function isSameOriginRequest(req) {
  const host = req.headers.host;
  if (!host) return false;
  const origin = req.headers.origin;
  const referer = req.headers.referer;

  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch (_err) {
      return false;
    }
  }
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch (_err) {
      return false;
    }
  }
  return true;
}

function getAuthenticatedSession(req) {
  const cookies = parseCookies(req.headers.cookie);
  const raw = cookies[COOKIE_NAME];
  if (!raw) return null;

  const sid = verifySignedToken(raw, envConfig.SESSION_SECRET);
  if (!sid) return null;

  const session = sessions.get(sid);
  if (!session) return null;

  if (Date.now() > session.expiresAt) {
    sessions.delete(sid);
    return null;
  }

  session.expiresAt = Date.now() + SESSION_TTL_MS;
  return session;
}

function buildCookieHeader(req, value, maxAgeSeconds) {
  const isHttps =
    req.socket?.encrypted || req.headers["x-forwarded-proto"] === "https";
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(value)}`,
    "HttpOnly",
    "SameSite=Strict",
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}

function recordEvent(type, page, detail, ipMasked, visitorId) {
  const entry = {
    id: crypto.randomUUID(),
    ts: new Date().toISOString(),
    type: String(type || "event").slice(0, 40),
    page: String(page || "unknown").slice(0, 24),
    detail: String(detail || "").slice(0, 140),
    ip: ipMasked || "unknown",
    visitorId: visitorId ? String(visitorId).slice(0, 12) : "",
  };

  telemetryState.recentEvents.unshift(entry);
  if (telemetryState.recentEvents.length > 150) {
    telemetryState.recentEvents.length = 150;
  }
  telemetryDirty = true;
}

function getMonitorSnapshot() {
  const uniqueActive = new Map();
  let terminalTabs = 0;
  let depotTabs = 0;

  for (const v of activeVisitors.values()) {
    if (v.page === "depot") depotTabs += 1;
    else terminalTabs += 1;

    if (!uniqueActive.has(v.visitorId)) {
      uniqueActive.set(v.visitorId, {
        visitorId: v.visitorId.slice(0, 12),
        page: v.page,
        ip: v.ipMasked,
        connectedAt: v.connectedAt,
      });
    }
  }

  const activeLocks = [];
  const now = Date.now();
  for (const [ip, rec] of loginFailures.entries()) {
    if (rec.lockedUntil && rec.lockedUntil > now) {
      activeLocks.push({
        ip: maskIp(ip),
        remainingSec: Math.ceil((rec.lockedUntil - now) / 1000),
      });
    }
  }

  return {
    serverTime: new Date().toISOString(),
    live: {
      activeUsers: uniqueActive.size,
      activeTabs: activeVisitors.size,
      terminalTabs,
      depotTabs,
      sessions: Array.from(uniqueActive.values()),
    },
    telemetry: {
      totalPageViews: telemetryState.totalPageViews,
      uniqueVisitorsTotal: telemetryState.uniqueVisitorIds.length,
      pageCounts: telemetryState.pageCounts,
      commandCounts: telemetryState.commandCounts,
      containerCounts: telemetryState.containerCounts,
      powerCounts: telemetryState.powerCounts,
      securityStats: telemetryState.securityStats,
      recentEvents: telemetryState.recentEvents,
    },
    security: {
      activeLocks,
      activeAdminSessions: sessions.size,
    },
  };
}

function broadcastMonitorSnapshot() {
  if (adminStreams.size === 0) return;
  const payload = `event: snapshot\ndata: ${JSON.stringify(getMonitorSnapshot())}\n\n`;
  for (const client of Array.from(adminStreams)) {
    try {
      client.res.write(payload);
    } catch (_err) {
      adminStreams.delete(client);
    }
  }
}

function broadcastSiteConfig(siteConfig) {
  if (activeVisitors.size === 0) return;
  const payload = `event: config\ndata: ${JSON.stringify(siteConfig)}\n\n`;
  for (const visitor of Array.from(activeVisitors.values())) {
    try {
      visitor.res.write(payload);
    } catch (_err) {
      activeVisitors.delete(visitor.streamId);
    }
  }
}

setInterval(() => {
  for (const v of activeVisitors.values()) {
    try {
      v.res.write(": keepalive\n\n");
    } catch (_err) {
      activeVisitors.delete(v.streamId);
    }
  }
  for (const client of Array.from(adminStreams)) {
    try {
      client.res.write(": keepalive\n\n");
    } catch (_err) {
      adminStreams.delete(client);
    }
  }
}, 20000);

// ===========================
// Request Router
// ===========================
const server = http.createServer(async (req, res) => {
  const method = (req.method || "GET").toUpperCase();
  let reqUrl;
  try {
    reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  } catch (_err) {
    sendText(res, 400, "Bad Request");
    return;
  }

  const pathname = decodeURIComponent(reqUrl.pathname);
  const ip = getClientIp(req);
  const ipMasked = maskIp(ip);

  // ---- Auth Endpoints ----
  if (pathname === "/api/auth/login" && method === "POST") {
    if (!isSameOriginRequest(req)) {
      sendJson(res, 403, { ok: false, error: "Forbidden origin." });
      return;
    }

    const failRec = loginFailures.get(ip) || { count: 0, lockedUntil: 0 };
    const now = Date.now();
    if (failRec.lockedUntil && failRec.lockedUntil > now) {
      const retryAfterSec = Math.ceil((failRec.lockedUntil - now) / 1000);
      sendJson(res, 429, {
        ok: false,
        locked: true,
        retryAfterSec,
        message: `Too many failed attempts. Locked for ${retryAfterSec}s.`,
      });
      return;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (_err) {
      sendJson(res, 400, { ok: false, message: "Invalid JSON payload." });
      return;
    }

    const pin = typeof body.pin === "string" ? body.pin.trim() : "";
    const valid =
      isValidSixDigitPin(pin) &&
      verifyPinHash(pin, envConfig.ADMIN_PIN_SALT, envConfig.ADMIN_PIN_HASH);

    if (!valid) {
      failRec.count += 1;
      telemetryState.securityStats.failedLogins += 1;

      if (failRec.count >= MAX_FAILED_ATTEMPTS) {
        failRec.lockedUntil = now + LOCKOUT_MS;
        telemetryState.securityStats.lockouts += 1;
        recordEvent(
          "security_lockout",
          "terminal",
          `Admin PIN locked (${MAX_FAILED_ATTEMPTS} failed tries)`,
          ipMasked
        );
        loginFailures.set(ip, failRec);
        writeTelemetry(telemetryState);
        broadcastMonitorSnapshot();
        sendJson(res, 429, {
          ok: false,
          locked: true,
          retryAfterSec: Math.ceil(LOCKOUT_MS / 1000),
          message: "Too many failed attempts. Locked for 15 minutes.",
        });
        return;
      }

      loginFailures.set(ip, failRec);
      const remaining = MAX_FAILED_ATTEMPTS - failRec.count;
      recordEvent(
        "security_failed_pin",
        "terminal",
        `Failed sudo PIN attempt (${remaining} left)`,
        ipMasked
      );
      broadcastMonitorSnapshot();

      sendJson(res, 401, {
        ok: false,
        attemptsRemaining: remaining,
        message: `Invalid 6-digit PIN (${remaining} attempts left).`,
      });
      return;
    }

    // Valid PIN: clear failures, create HttpOnly signed session
    loginFailures.delete(ip);
    const sid = crypto.randomBytes(32).toString("hex");
    sessions.set(sid, {
      sid,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
      ip: ipMasked,
    });

    telemetryState.securityStats.successfulLogins += 1;
    recordEvent("admin_login", "terminal", "Sudarshnachand authenticated", ipMasked);
    writeTelemetry(telemetryState);
    broadcastMonitorSnapshot();

    const signed = signToken(sid, envConfig.SESSION_SECRET);
    sendJson(
      res,
      200,
      { ok: true, redirectUrl: "/admin" },
      { "Set-Cookie": buildCookieHeader(req, signed, Math.floor(SESSION_TTL_MS / 1000)) }
    );
    return;
  }

  if (pathname === "/api/auth/logout" && method === "POST") {
    if (!isSameOriginRequest(req)) {
      sendJson(res, 403, { ok: false });
      return;
    }
    const session = getAuthenticatedSession(req);
    if (session) {
      sessions.delete(session.sid);
      for (const client of Array.from(adminStreams)) {
        if (client.sid === session.sid) {
          try {
            client.res.end();
          } catch (_err) {}
          adminStreams.delete(client);
        }
      }
      recordEvent("admin_logout", "admin", "Admin session locked", ipMasked);
      broadcastMonitorSnapshot();
    }
    sendJson(res, 200, { ok: true }, { "Set-Cookie": buildCookieHeader(req, "", 0) });
    return;
  }

  if (pathname === "/api/auth/change-pin" && method === "POST") {
    if (!isSameOriginRequest(req)) {
      sendJson(res, 403, { ok: false });
      return;
    }
    const session = getAuthenticatedSession(req);
    if (!session) {
      sendJson(res, 401, { ok: false, message: "Unauthorized" });
      return;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (_err) {
      sendJson(res, 400, { ok: false, message: "Invalid JSON payload." });
      return;
    }

    const currentPin = typeof body.currentPin === "string" ? body.currentPin.trim() : "";
    const newPin = typeof body.newPin === "string" ? body.newPin.trim() : "";

    if (!verifyPinHash(currentPin, envConfig.ADMIN_PIN_SALT, envConfig.ADMIN_PIN_HASH)) {
      sendJson(res, 401, { ok: false, message: "Current 6-digit PIN is incorrect." });
      return;
    }
    if (!isValidSixDigitPin(newPin)) {
      sendJson(res, 400, { ok: false, message: "New PIN must be exactly 6 numeric digits." });
      return;
    }

    const { salt, hash } = hashPin(newPin);
    envConfig = {
      ...envConfig,
      PORT: String(PORT),
      ADMIN_PIN_SALT: salt,
      ADMIN_PIN_HASH: hash,
    };
    writeEnvFile(ENV_PATH, envConfig);

    recordEvent("pin_changed", "admin", "Admin 6-digit PIN rotated", ipMasked);
    writeTelemetry(telemetryState);
    broadcastMonitorSnapshot();

    sendJson(res, 200, { ok: true, message: "PIN updated securely." });
    return;
  }

  // ---- Public Site Config & Visitor Telemetry ----
  if (pathname === "/api/site-config" && method === "GET") {
    sendJson(res, 200, readSiteConfig());
    return;
  }

  if (pathname === "/api/audio-tracks" && method === "GET") {
    const soundsDir = path.join(ROOT_DIR, "sounds");
    const tracks = {};
    try {
      const files = fs.readdirSync(soundsDir);
      const defs = [
        ["chainPull", "chain-pull"],
        ["containerOpen", "container-open"],
        ["containerDrop", "container-drop"],
      ];
      for (const [key, base] of defs) {
        const match = files.find((f) => new RegExp(`^${base}\\.(mp3|wav|ogg|m4a)$`, "i").test(f));
        if (match) tracks[key] = `sounds/${match}`;
      }
    } catch (_err) {}
    sendJson(res, 200, tracks);
    return;
  }

  if (pathname === "/api/telemetry/stream" && method === "GET") {
    const pageParam = reqUrl.searchParams.get("page");
    const page = pageParam === "depot" ? "depot" : "terminal";
    const vidRaw = reqUrl.searchParams.get("vid") || crypto.randomUUID();
    const visitorId = vidRaw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 36) || "anon";
    const streamId = crypto.randomUUID();

    setSecurityHeaders(res, true);
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      Connection: "keep-alive",
      "Cache-Control": "no-cache, no-store",
    });

    activeVisitors.set(streamId, {
      streamId,
      visitorId,
      page,
      ipMasked,
      connectedAt: new Date().toISOString(),
      res,
    });

    if (!telemetryState.uniqueVisitorIds.includes(visitorId)) {
      telemetryState.uniqueVisitorIds.push(visitorId);
      if (telemetryState.uniqueVisitorIds.length > 500) {
        telemetryState.uniqueVisitorIds.shift();
      }
      telemetryDirty = true;
    }

    res.write(`event: connected\ndata: {"ok":true}\n\n`);
    broadcastMonitorSnapshot();

    req.on("close", () => {
      activeVisitors.delete(streamId);
      broadcastMonitorSnapshot();
    });
    return;
  }

  if (pathname === "/api/telemetry/event" && method === "POST") {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (_err) {
      sendJson(res, 400, { ok: false });
      return;
    }

    const page = body.page === "depot" ? "depot" : "terminal";
    const type = typeof body.type === "string" ? body.type.slice(0, 40) : "event";
    const detail = typeof body.detail === "string" ? body.detail.slice(0, 120) : "";
    const visitorId =
      typeof body.visitorId === "string"
        ? body.visitorId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 36)
        : "";

    if (visitorId && !telemetryState.uniqueVisitorIds.includes(visitorId)) {
      telemetryState.uniqueVisitorIds.push(visitorId);
      if (telemetryState.uniqueVisitorIds.length > 500) {
        telemetryState.uniqueVisitorIds.shift();
      }
    }

    if (type === "page_open") {
      telemetryState.totalPageViews += 1;
      telemetryState.pageCounts[page] = (telemetryState.pageCounts[page] || 0) + 1;
      recordEvent("page_open", page, `Opened ${page} page`, ipMasked, visitorId);
    } else if (type === "command") {
      const cmdKey = detail || "(empty)";
      telemetryState.commandCounts[cmdKey] = (telemetryState.commandCounts[cmdKey] || 0) + 1;
      recordEvent("command", page, `$ ${cmdKey}`, ipMasked, visitorId);
    } else if (type === "container_open") {
      if (Object.prototype.hasOwnProperty.call(telemetryState.containerCounts, detail)) {
        telemetryState.containerCounts[detail] += 1;
      }
      recordEvent("container_open", "depot", `Opened container: ${detail}`, ipMasked, visitorId);
    } else if (type === "container_drop") {
      recordEvent("container_drop", "depot", `Dropped container: ${detail}`, ipMasked, visitorId);
    } else if (type === "power_action") {
      if (detail === "exit_prompt") telemetryState.powerCounts.exitPrompt += 1;
      else if (detail === "power_off") telemetryState.powerCounts.powerOff += 1;
      else if (detail === "power_on") telemetryState.powerCounts.powerOn += 1;
      recordEvent("power_action", page, `Power: ${detail}`, ipMasked, visitorId);
    }

    telemetryDirty = true;
    broadcastMonitorSnapshot();
    sendJson(res, 200, { ok: true });
    return;
  }

  // ---- Protected Admin APIs ----
  if (pathname.startsWith("/api/admin")) {
    const session = getAuthenticatedSession(req);
    if (!session) {
      sendJson(res, 401, { ok: false, message: "Authentication required." });
      return;
    }

    if (method !== "GET" && !isSameOriginRequest(req)) {
      sendJson(res, 403, { ok: false, message: "Forbidden origin." });
      return;
    }

    if (pathname === "/api/admin/monitor" && method === "GET") {
      sendJson(res, 200, {
        ...getMonitorSnapshot(),
        siteConfig: readSiteConfig(),
      });
      return;
    }

    if (pathname === "/api/admin/monitor/stream" && method === "GET") {
      setSecurityHeaders(res, true);
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        Connection: "keep-alive",
        "Cache-Control": "no-cache, no-store",
      });

      const client = { sid: session.sid, res };
      adminStreams.add(client);
      res.write(`event: snapshot\ndata: ${JSON.stringify(getMonitorSnapshot())}\n\n`);

      req.on("close", () => {
        adminStreams.delete(client);
      });
      return;
    }

    if (pathname === "/api/admin/site-config" && method === "PUT") {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (_err) {
        sendJson(res, 400, { ok: false, message: "Invalid JSON payload." });
        return;
      }

      const saved = writeSiteConfig(body);
      recordEvent("config_updated", "admin", "Updated website content/config", ipMasked);

      let githubDeploy = null;
      const cmsSettings = githubCms.readSettings();
      if (cmsSettings.autoDeployOnSave && envConfig.GITHUB_TOKEN) {
        try {
          githubDeploy = await githubCms.publish({
            siteConfig: saved,
            envConfig,
            trigger: "auto",
          });
          recordEvent(
            githubDeploy.ok ? "cms_auto_deploy" : "cms_deploy_error",
            "admin",
            githubDeploy.message || "Auto-deploy to GitHub completed",
            ipMasked
          );
        } catch (err) {
          githubDeploy = { ok: false, message: err.message };
          recordEvent("cms_deploy_error", "admin", `Auto-deploy failed: ${err.message}`, ipMasked);
        }
      }

      writeTelemetry(telemetryState);
      broadcastMonitorSnapshot();
      broadcastSiteConfig(saved);

      sendJson(res, 200, { ok: true, siteConfig: saved, githubDeploy });
      return;
    }

    if (pathname === "/api/admin/site-config/reset" && method === "POST") {
      const saved = resetSiteConfig();
      recordEvent("config_reset", "admin", "Reset website content to defaults", ipMasked);

      let githubDeploy = null;
      const cmsSettings = githubCms.readSettings();
      if (cmsSettings.autoDeployOnSave && envConfig.GITHUB_TOKEN) {
        try {
          githubDeploy = await githubCms.publish({
            siteConfig: saved,
            envConfig,
            commitMessage: "chore(cms): reset site-config to defaults",
            trigger: "auto",
          });
          recordEvent(
            githubDeploy.ok ? "cms_auto_deploy" : "cms_deploy_error",
            "admin",
            githubDeploy.message || "Auto-deploy reset completed",
            ipMasked
          );
        } catch (err) {
          githubDeploy = { ok: false, message: err.message };
          recordEvent("cms_deploy_error", "admin", `Auto-deploy reset failed: ${err.message}`, ipMasked);
        }
      }

      writeTelemetry(telemetryState);
      broadcastMonitorSnapshot();
      broadcastSiteConfig(saved);

      sendJson(res, 200, { ok: true, siteConfig: saved, githubDeploy });
      return;
    }

    if (pathname === "/api/admin/telemetry/clear" && method === "POST") {
      telemetryState = createDefaultTelemetry();
      writeTelemetry(telemetryState);
      broadcastMonitorSnapshot();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (pathname === "/api/admin/github/status" && method === "GET") {
      sendJson(res, 200, { ok: true, cms: githubCms.getStatusSummary(envConfig) });
      return;
    }

    if (pathname === "/api/admin/github/config" && method === "PUT") {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (_err) {
        sendJson(res, 400, { ok: false, message: "Invalid JSON payload." });
        return;
      }

      const prev = githubCms.readSettings();
      const nextSettings = githubCms.writeSettings({
        ...prev,
        autoDeployOnSave:
          typeof body.autoDeployOnSave === "boolean" ? body.autoDeployOnSave : prev.autoDeployOnSave,
        defaultCommitMessage:
          typeof body.defaultCommitMessage === "string"
            ? body.defaultCommitMessage
            : prev.defaultCommitMessage,
        repos: Array.isArray(body.repos) ? body.repos : prev.repos,
      });

      let envChanged = false;
      const nextEnv = { ...envConfig };
      if (body.clearToken === true) {
        delete nextEnv.GITHUB_TOKEN;
        envChanged = true;
      } else if (typeof body.token === "string" && body.token.trim()) {
        nextEnv.GITHUB_TOKEN = body.token.trim();
        envChanged = true;
      }

      if (envChanged) {
        envConfig = nextEnv;
        writeEnvFile(ENV_PATH, envConfig);
      }

      recordEvent("cms_config_updated", "admin", "Updated GitHub CMS deployment settings", ipMasked);
      writeTelemetry(telemetryState);
      broadcastMonitorSnapshot();

      sendJson(res, 200, {
        ok: true,
        cms: githubCms.getStatusSummary(envConfig),
        saved: nextSettings,
      });
      return;
    }

    if (pathname === "/api/admin/github/test" && method === "POST") {
      let body = {};
      try {
        body = await readJsonBody(req);
      } catch (_err) {
        body = {};
      }
      try {
        const result = await githubCms.testConnection(envConfig, body);
        sendJson(res, result.ok ? 200 : 400, result);
      } catch (err) {
        sendJson(res, 502, { ok: false, message: err.message });
      }
      return;
    }

    if (pathname === "/api/admin/github/publish" && method === "POST") {
      let body = {};
      try {
        body = await readJsonBody(req);
      } catch (_err) {
        body = {};
      }
      try {
        const result = await githubCms.publish({
          siteConfig: readSiteConfig(),
          envConfig,
          commitMessage: body.commitMessage,
          trigger: "manual",
          reposOverride: body.repos,
        });
        recordEvent(
          result.ok ? "cms_deploy" : "cms_deploy_error",
          "admin",
          result.message || "Manual GitHub CMS publish",
          ipMasked
        );
        writeTelemetry(telemetryState);
        broadcastMonitorSnapshot();
        sendJson(res, result.ok ? 200 : 400, result);
      } catch (err) {
        recordEvent("cms_deploy_error", "admin", `GitHub deploy error: ${err.message}`, ipMasked);
        writeTelemetry(telemetryState);
        broadcastMonitorSnapshot();
        sendJson(res, 502, { ok: false, message: err.message });
      }
      return;
    }

    if (pathname === "/api/admin/github/pull" && method === "POST") {
      let body = {};
      try {
        body = await readJsonBody(req);
      } catch (_err) {
        body = {};
      }
      try {
        const pullRes = await githubCms.pullFromRepo({
          envConfig,
          owner: body.owner,
          repo: body.repo,
          branch: body.branch,
        });
        const saved = writeSiteConfig(pullRes.config);
        recordEvent("cms_pull", "admin", `Pulled live config from ${pullRes.repo}@${pullRes.branch}`, ipMasked);
        writeTelemetry(telemetryState);
        broadcastMonitorSnapshot();
        broadcastSiteConfig(saved);
        sendJson(res, 200, {
          ok: true,
          siteConfig: saved,
          cms: pullRes.cms,
          repo: pullRes.repo,
          branch: pullRes.branch,
          message: `Synced site-config.json from ${pullRes.repo}@${pullRes.branch}`,
        });
      } catch (err) {
        sendJson(res, 400, { ok: false, message: err.message });
      }
      return;
    }

    sendJson(res, 404, { ok: false, message: "Not found" });
    return;
  }

  // ---- Protected Admin Views (Auth Gate) ----
  if (
    pathname === "/admin" ||
    pathname === "/admin.html" ||
    pathname === "/admin.css" ||
    pathname === "/admin.js"
  ) {
    const session = getAuthenticatedSession(req);
    if (!session) {
      if (pathname === "/admin" || pathname === "/admin.html") {
        setSecurityHeaders(res, true);
        res.writeHead(302, { Location: "/" });
        res.end();
      } else {
        sendText(res, 401, "Unauthorized", true);
      }
      return;
    }

    const fileMap = {
      "/admin": "admin.html",
      "/admin.html": "admin.html",
      "/admin.css": "admin.css",
      "/admin.js": "admin.js",
    };
    serveFile(res, path.join(PROTECTED_DIR, fileMap[pathname]), true);
    return;
  }

  // ---- Public Portfolio Assets (Strict Allowlist) ----
  if (method !== "GET" && method !== "HEAD") {
    sendText(res, 405, "Method Not Allowed");
    return;
  }

  const RESUME_FILENAME = "Sudarshna Chand M S - CV.pdf";
  const decodedRelPath = (() => {
    try {
      return decodeURIComponent(pathname).replace(/^\/+/, "");
    } catch (_err) {
      return "";
    }
  })();

  if (pathname === "/resume" || decodedRelPath === RESUME_FILENAME) {
    const resumePath = path.join(ROOT_DIR, RESUME_FILENAME);
    fs.readFile(resumePath, (err, content) => {
      if (err) {
        sendText(res, 404, "Resume PDF not found", false);
        return;
      }
      setSecurityHeaders(res, false);
      res.writeHead(200, {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${RESUME_FILENAME}"`,
        "Cache-Control": "no-cache, must-revalidate",
      });
      res.end(content);
    });
    return;
  }

  if (pathname !== "/" && !decodedRelPath) {
    sendText(res, 400, "Bad Request");
    return;
  }

  const relPath = pathname === "/" ? "index.html" : decodedRelPath;
  if (relPath.includes("..") || relPath.includes("\\") || relPath.includes("\0")) {
    sendText(res, 403, "Forbidden");
    return;
  }

  if (PUBLIC_FILES.has(relPath)) {
    serveFile(res, path.join(ROOT_DIR, relPath), false);
    return;
  }

  function serveSubdirAsset(subdir) {
    const resolved = path.resolve(ROOT_DIR, relPath);
    const root = path.resolve(ROOT_DIR, subdir) + path.sep;
    if (!resolved.startsWith(root)) {
      sendText(res, 403, "Forbidden");
      return;
    }
    serveFile(res, resolved, false, req);
  }

  if (/^containers\/[A-Za-z0-9_-]+\.png$/.test(relPath)) {
    serveSubdirAsset("containers");
    return;
  }

  if (/^sounds\/[A-Za-z0-9_-]+\.(mp3|wav|ogg|m4a)$/i.test(relPath)) {
    serveSubdirAsset("sounds");
    return;
  }

  if (/^modules\/[A-Za-z0-9_-]+\.js$/i.test(relPath)) {
    serveSubdirAsset("modules");
    return;
  }

  if (
    relPath.startsWith("home contact/") &&
    /\.(png|jpe?g|svg|html)$/i.test(relPath)
  ) {
    serveSubdirAsset("home contact");
    return;
  }

  if (
    relPath.startsWith("wallpaper linux/") &&
    /\.(png|jpe?g|svg)$/i.test(relPath)
  ) {
    serveSubdirAsset("wallpaper linux");
    return;
  }

  if (
    relPath.startsWith("fun action/") &&
    /\.(png|jpe?g|gif|svg|webp)$/i.test(relPath)
  ) {
    serveSubdirAsset("fun action");
    return;
  }

  if (/^assets\/[A-Za-z0-9_-]+\.(png|jpe?g|svg|webp|mp4|webm)$/i.test(relPath)) {
    serveSubdirAsset("assets");
    return;
  }

  sendText(res, 404, "Not found");
});

server.listen(PORT, HOST, () => {
  console.log(`Secure portfolio server listening on http://${HOST}:${PORT}`);
});
