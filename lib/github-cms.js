"use strict";

const fs = require("fs");
const path = require("path");

const DEFAULT_REPOS = [
  {
    owner: "SUDARSHNACHAND",
    repo: "profile-",
    branch: "main",
    enabled: true,
    files: ["site-config.json", "notification-config.js"],
    pagesUrl: "https://sudarshnachand.github.io/profile-/",
  },
  {
    owner: "SUDARSHNACHAND",
    repo: "static-portfolio",
    branch: "main",
    enabled: false,
    files: ["site-config.json", "notification-config.js"],
    pagesUrl: "https://sudarshnachand.github.io/static-portfolio/",
  },
];

const DEFAULT_COMMIT_MESSAGE = "chore(cms): publish site-config & notification settings";
const ALLOWED_FILES = new Set(["site-config.json", "notification-config.js"]);

function createDefaultCmsSettings() {
  return {
    autoDeployOnSave: false,
    defaultCommitMessage: DEFAULT_COMMIT_MESSAGE,
    repos: DEFAULT_REPOS.map((r) => ({ ...r, files: [...r.files] })),
    lastDeployAt: null,
    lastDeployStatus: "never",
    lastDeploySummary: "",
    history: [],
  };
}

function getApiBase() {
  const raw = String(process.env.GITHUB_API_BASE || "https://api.github.com").trim();
  return raw.replace(/\/+$/, "");
}

function sanitizeSlug(val, fallback = "") {
  const clean = String(val || "").trim();
  if (/^[A-Za-z0-9_.-]{1,100}$/.test(clean) && clean !== "." && clean !== "..") {
    return clean;
  }
  return fallback;
}

function sanitizeBranch(val, fallback = "main") {
  const clean = String(val || "").trim();
  if (/^[A-Za-z0-9_.\/-]{1,120}$/.test(clean) && !clean.includes("..")) {
    return clean.replace(/^\/+|\/+$/g, "") || fallback;
  }
  return fallback;
}

function sanitizeRepoEntry(item) {
  if (!item || typeof item !== "object") return null;
  const owner = sanitizeSlug(item.owner);
  const repo = sanitizeSlug(item.repo);
  if (!owner || !repo) return null;
  const branch = sanitizeBranch(item.branch, "main");
  const files = Array.isArray(item.files)
    ? item.files.map((f) => String(f || "").trim()).filter((f) => ALLOWED_FILES.has(f))
    : [];
  const defaultPages = `https://${owner.toLowerCase()}.github.io/${repo}/`;
  let pagesUrl = defaultPages;
  if (typeof item.pagesUrl === "string" && /^https:\/\//i.test(item.pagesUrl.trim())) {
    pagesUrl = item.pagesUrl.trim().slice(0, 220);
  }
  return {
    owner,
    repo,
    branch,
    enabled: Boolean(item.enabled),
    files: files.length > 0 ? Array.from(new Set(files)) : ["site-config.json", "notification-config.js"],
    pagesUrl,
  };
}

function sanitizeCmsSettings(raw) {
  const def = createDefaultCmsSettings();
  if (!raw || typeof raw !== "object") return def;

  let repos = def.repos;
  if (Array.isArray(raw.repos)) {
    const cleaned = raw.repos.map(sanitizeRepoEntry).filter(Boolean).slice(0, 8);
    if (cleaned.length > 0) repos = cleaned;
  }

  const msg =
    typeof raw.defaultCommitMessage === "string" && raw.defaultCommitMessage.trim()
      ? raw.defaultCommitMessage.trim().slice(0, 140)
      : def.defaultCommitMessage;

  const history = Array.isArray(raw.history)
    ? raw.history
        .filter((h) => h && typeof h === "object")
        .slice(0, 25)
    : [];

  return {
    autoDeployOnSave: Boolean(raw.autoDeployOnSave),
    defaultCommitMessage: msg,
    repos,
    lastDeployAt: typeof raw.lastDeployAt === "string" ? raw.lastDeployAt : null,
    lastDeployStatus: typeof raw.lastDeployStatus === "string" ? raw.lastDeployStatus : "never",
    lastDeploySummary: typeof raw.lastDeploySummary === "string" ? raw.lastDeploySummary : "",
    history,
  };
}

function maskToken(token) {
  const s = String(token || "").trim();
  if (!s) return "";
  if (s.length <= 8) return "••••••••";
  return `${s.slice(0, 4)}••••${s.slice(-4)}`;
}

function formatNotificationJs(notificationConfig) {
  const notif = {
    title: notificationConfig?.title || "Run these commands",
    commands: Array.isArray(notificationConfig?.commands)
      ? notificationConfig.commands
      : ["git clone portfolio", "sudhanfetch", "projects", "skills", "resume"],
    speed: Number(notificationConfig?.speed) || 5,
    startDelayMs: Number(notificationConfig?.startDelayMs) || 450,
    showOnce: Boolean(notificationConfig?.showOnce),
  };
  return [
    "/**",
    " * Central configuration for the Paper Plane Notification component.",
    " * Auto-managed by Local-to-Live Git-Based CMS & Admin Panel.",
    " */",
    `window.notificationConfig = ${JSON.stringify(notif, null, 2)};`,
    "",
  ].join("\n");
}

function buildFilesPayload(siteConfig) {
  return {
    "site-config.json": `${JSON.stringify(siteConfig, null, 2)}\n`,
    "notification-config.js": formatNotificationJs(siteConfig?.notification || {}),
  };
}

async function githubRequest(urlPath, { method = "GET", token, body } = {}) {
  const apiBase = getApiBase();
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Sudarshna-Git-CMS/1.0",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${apiBase}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch (_err) {
    json = null;
  }

  const rateRemaining = res.headers.get("x-ratelimit-remaining");
  return {
    ok: res.ok,
    status: res.status,
    json,
    message: json && typeof json.message === "string" ? json.message : res.statusText,
    rateRemaining: rateRemaining !== null ? Number(rateRemaining) : null,
  };
}

async function publishFileToRepo({ token, owner, repo, branch, filePath, contentUtf8, message }) {
  const encodedPath = filePath.split("/").map(encodeURIComponent).join("/");
  const getUrl = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`;
  const existing = await githubRequest(getUrl, { method: "GET", token });

  let sha;
  if (existing.ok && existing.json) {
    sha = existing.json.sha;
    if (typeof existing.json.content === "string") {
      const currentText = Buffer.from(existing.json.content.replace(/\s+/g, ""), "base64").toString("utf8");
      if (currentText === contentUtf8) {
        return {
          repo: `${owner}/${repo}`,
          branch,
          filePath,
          status: "unchanged",
          sha,
          commitSha: null,
          commitUrl: existing.json.html_url || null,
        };
      }
    }
  } else if (existing.status !== 404) {
    throw new Error(`${owner}/${repo}:${filePath} lookup failed (${existing.status}): ${existing.message}`);
  }

  const putUrl = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;
  const putRes = await githubRequest(putUrl, {
    method: "PUT",
    token,
    body: {
      message,
      branch,
      content: Buffer.from(contentUtf8, "utf8").toString("base64"),
      ...(sha ? { sha } : {}),
    },
  });

  if (!putRes.ok || !putRes.json) {
    throw new Error(`${owner}/${repo}:${filePath} commit failed (${putRes.status}): ${putRes.message}`);
  }

  return {
    repo: `${owner}/${repo}`,
    branch,
    filePath,
    status: sha ? "updated" : "created",
    sha: putRes.json.content?.sha || null,
    commitSha: putRes.json.commit?.sha || null,
    commitUrl: putRes.json.commit?.html_url || null,
  };
}

function createGitHubCms({ dataDir }) {
  const cmsPath = path.join(dataDir, "github-cms.json");

  function ensureDir() {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }

  function readSettings() {
    ensureDir();
    if (!fs.existsSync(cmsPath)) {
      const initial = createDefaultCmsSettings();
      fs.writeFileSync(cmsPath, JSON.stringify(initial, null, 2), "utf8");
      return initial;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(cmsPath, "utf8"));
      return sanitizeCmsSettings(parsed);
    } catch (_err) {
      return createDefaultCmsSettings();
    }
  }

  function writeSettings(next) {
    ensureDir();
    const clean = sanitizeCmsSettings(next);
    fs.writeFileSync(cmsPath, JSON.stringify(clean, null, 2), "utf8");
    return clean;
  }

  function appendHistory(entry) {
    const cur = readSettings();
    cur.history = [entry, ...(cur.history || [])].slice(0, 25);
    cur.lastDeployAt = entry.timestamp;
    cur.lastDeployStatus = entry.ok ? "ok" : "error";
    cur.lastDeploySummary = entry.summary;
    return writeSettings(cur);
  }

  function getStatusSummary(envConfig) {
    const settings = readSettings();
    const token = String(envConfig?.GITHUB_TOKEN || "").trim();
    return {
      tokenConfigured: Boolean(token),
      tokenMask: maskToken(token),
      apiBase: getApiBase(),
      autoDeployOnSave: settings.autoDeployOnSave,
      defaultCommitMessage: settings.defaultCommitMessage,
      repos: settings.repos,
      lastDeployAt: settings.lastDeployAt,
      lastDeployStatus: settings.lastDeployStatus,
      lastDeploySummary: settings.lastDeploySummary,
      history: settings.history,
    };
  }

  async function testConnection(envConfig, opts = {}) {
    const token = String(opts.token || envConfig?.GITHUB_TOKEN || "").trim();
    if (!token) {
      return {
        ok: false,
        message: "No GitHub Personal Access Token (GITHUB_TOKEN) configured yet.",
      };
    }

    const userRes = await githubRequest("/user", { method: "GET", token });
    if (!userRes.ok) {
      return {
        ok: false,
        status: userRes.status,
        message: `GitHub authentication failed (${userRes.status}): ${userRes.message}`,
      };
    }

    const settings = readSettings();
    const targets = Array.isArray(opts.repos)
      ? opts.repos.map(sanitizeRepoEntry).filter(Boolean)
      : settings.repos;

    const repoChecks = [];
    for (const r of targets) {
      const check = await githubRequest(
        `/repos/${encodeURIComponent(r.owner)}/${encodeURIComponent(r.repo)}`,
        { method: "GET", token }
      );
      repoChecks.push({
        repo: `${r.owner}/${r.repo}`,
        branch: r.branch,
        enabled: r.enabled,
        ok: check.ok,
        status: check.status,
        canPush: Boolean(check.json?.permissions?.push),
        defaultBranch: check.json?.default_branch || r.branch,
        message: check.ok ? "Connected" : check.message,
      });
    }

    return {
      ok: true,
      user: {
        login: userRes.json?.login || "authenticated",
        name: userRes.json?.name || "",
      },
      rateRemaining: userRes.rateRemaining,
      repos: repoChecks,
      message: `Authenticated as @${userRes.json?.login || "github"} (${repoChecks.filter((r) => r.ok).length}/${repoChecks.length} repos reachable).`,
    };
  }

  async function publish({ siteConfig, envConfig, commitMessage, trigger = "manual", reposOverride }) {
    const token = String(envConfig?.GITHUB_TOKEN || "").trim();
    const settings = readSettings();
    if (!token) {
      const entry = {
        id: `dep_${Date.now()}`,
        timestamp: new Date().toISOString(),
        trigger,
        ok: false,
        commitMessage: commitMessage || settings.defaultCommitMessage,
        summary: "Missing GITHUB_TOKEN in server .env",
        results: [],
      };
      const updated = appendHistory(entry);
      return { ok: false, message: entry.summary, entry, status: updated };
    }

    const targetRepos = (
      Array.isArray(reposOverride)
        ? reposOverride.map(sanitizeRepoEntry).filter(Boolean)
        : settings.repos
    ).filter((r) => r.enabled);

    if (targetRepos.length === 0) {
      return {
        ok: false,
        message: "Enable at least one GitHub repository target before publishing.",
      };
    }

    const msg =
      typeof commitMessage === "string" && commitMessage.trim()
        ? commitMessage.trim().slice(0, 140)
        : settings.defaultCommitMessage;

    const filesPayload = buildFilesPayload(siteConfig);
    const results = [];
    let anyError = false;

    for (const target of targetRepos) {
      for (const filePath of target.files) {
        if (!(filePath in filesPayload)) continue;
        try {
          const res = await publishFileToRepo({
            token,
            owner: target.owner,
            repo: target.repo,
            branch: target.branch,
            filePath,
            contentUtf8: filesPayload[filePath],
            message: `${msg} [${filePath}]`,
          });
          results.push(res);
        } catch (err) {
          anyError = true;
          results.push({
            repo: `${target.owner}/${target.repo}`,
            branch: target.branch,
            filePath,
            status: "error",
            error: err.message,
          });
        }
      }
    }

    const updatedCount = results.filter((r) => r.status === "updated" || r.status === "created").length;
    const unchangedCount = results.filter((r) => r.status === "unchanged").length;
    const errorCount = results.filter((r) => r.status === "error").length;

    const summary = anyError
      ? `Completed with ${errorCount} error(s): ${updatedCount} pushed, ${unchangedCount} unchanged.`
      : updatedCount > 0
      ? `Published ${updatedCount} file(s) to ${targetRepos.map((r) => `${r.owner}/${r.repo}`).join(", ")}${unchangedCount ? ` (${unchangedCount} unchanged)` : ""}.`
      : `Remote already up-to-date (${unchangedCount} file(s) unchanged).`;

    const entry = {
      id: `dep_${Date.now()}`,
      timestamp: new Date().toISOString(),
      trigger,
      ok: !anyError,
      commitMessage: msg,
      summary,
      results,
    };

    const nextSettings = appendHistory(entry);
    return {
      ok: !anyError,
      message: summary,
      entry,
      cms: {
        ...nextSettings,
        tokenConfigured: true,
        tokenMask: maskToken(token),
        apiBase: getApiBase(),
      },
    };
  }

  async function pullFromRepo({ envConfig, owner, repo, branch }) {
    const token = String(envConfig?.GITHUB_TOKEN || "").trim();
    const settings = readSettings();
    const fallbackRepo = settings.repos.find((r) => r.enabled) || settings.repos[0];
    const targetOwner = sanitizeSlug(owner, fallbackRepo.owner);
    const targetRepo = sanitizeSlug(repo, fallbackRepo.repo);
    const targetBranch = sanitizeBranch(branch, fallbackRepo.branch);

    const url = `/repos/${encodeURIComponent(targetOwner)}/${encodeURIComponent(targetRepo)}/contents/site-config.json?ref=${encodeURIComponent(targetBranch)}`;
    const res = await githubRequest(url, { method: "GET", token });
    if (!res.ok || !res.json || typeof res.json.content !== "string") {
      throw new Error(
        `Unable to pull site-config.json from ${targetOwner}/${targetRepo}@${targetBranch} (${res.status}): ${res.message}`
      );
    }

    const decoded = Buffer.from(res.json.content.replace(/\s+/g, ""), "base64").toString("utf8");
    const parsed = JSON.parse(decoded);
    const entry = {
      id: `pull_${Date.now()}`,
      timestamp: new Date().toISOString(),
      trigger: "pull",
      ok: true,
      commitMessage: `Pulled site-config.json from ${targetOwner}/${targetRepo}@${targetBranch}`,
      summary: `Pulled live site-config.json from ${targetOwner}/${targetRepo}@${targetBranch}`,
      results: [
        {
          repo: `${targetOwner}/${targetRepo}`,
          branch: targetBranch,
          filePath: "site-config.json",
          status: "pulled",
          sha: res.json.sha || null,
        },
      ],
    };
    const nextSettings = appendHistory(entry);
    return {
      ok: true,
      config: parsed,
      sha: res.json.sha || null,
      repo: `${targetOwner}/${targetRepo}`,
      branch: targetBranch,
      cms: {
        ...nextSettings,
        tokenConfigured: Boolean(token),
        tokenMask: maskToken(token),
        apiBase: getApiBase(),
      },
    };
  }

  return {
    readSettings,
    writeSettings,
    getStatusSummary,
    testConnection,
    publish,
    pullFromRepo,
    formatNotificationJs,
  };
}

module.exports = {
  DEFAULT_REPOS,
  DEFAULT_COMMIT_MESSAGE,
  createDefaultCmsSettings,
  createGitHubCms,
  formatNotificationJs,
  maskToken,
  sanitizeCmsSettings,
};
