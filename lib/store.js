"use strict";

const fs = require("fs");
const path = require("path");

const DATA_DIR = process.env.PORTFOLIO_DATA_DIR
  ? path.resolve(process.env.PORTFOLIO_DATA_DIR)
  : path.join(__dirname, "..", "data");
const CONFIG_PATH = path.join(DATA_DIR, "site-config.json");
const STATIC_EXPORT_CONFIG_PATH = path.join(__dirname, "..", "site-config.json");
const STATIC_NOTIFICATION_PATH = path.join(__dirname, "..", "notification-config.js");
const TELEMETRY_PATH = path.join(DATA_DIR, "telemetry.json");

const DEFAULT_SITE_CONFIG = {
  terminal: {
    name: "SUDARSHNA CHAND M S",
    dob: "04-11-2005",
    promptHost: "sudhan@linux-workstation",
    promptDir: "~/HOME",
    promptBranch: "main",
    uname:
      "Linux linux-workstation 6.8.0-45-generic #45-Ubuntu SMP PREEMPT_DYNAMIC x86_64 GNU/Linux",
    customCommands: [],
  },
  notification: {
    title: "Run these commands",
    commands: ["git clone portfolio", "sudhanfetch", "projects", "skills", "resume"],
    speed: 5,
    startDelayMs: 450,
    showOnce: false,
  },
  depot: {
    brand: "SUDARSHNA // DEPOT",
    statusYear: "2026",
    containers: {
      home: {
        kicker: "01 / HOME",
        headingBefore: "Hi, I'm ",
        headingAccent: "Sudarshna",
        headingAfter: ".",
        subtitle: "DevOps & Cloud Engineer (Fresher), Karaikudi, Tamil Nadu",
        body: "Building automated CI/CD pipelines, containerized infrastructure and scalable cloud deployments.",
      },
      projects: {
        kicker: "03 / PROJECTS",
        headingBefore: "Featured ",
        headingAccent: "projects",
        headingAfter: ".",
        items: [
          {
            title: "AutoPulse – Vehicle Health Monitoring Platform",
            stack: "Flask, Socket.IO, Docker, GitHub Actions, Kubernetes",
            desc: "Live telemetry for 4 vehicles, with 23 passing Pytest tests; 3-job GitHub Actions pipeline pushing to Docker Hub; Deployed on Minikube",
            bullets: [
              "Live telemetry for 4 vehicles, with 23 passing Pytest tests",
              "3-job GitHub Actions pipeline pushing to Docker Hub",
              "Deployed on Minikube",
            ],
            repoUrl: "https://github.com/SUDARSHNACHAND/auto_pulse",
            repoLabel: "github.com/SUDARSHNACHAND/auto_pulse",
          },
          {
            title: "CI/CD Pipeline and Cloud-Native Deployment of a Flask App",
            stack: "Jenkins, Docker, Kubernetes, Terraform, Prometheus, Grafana",
            desc: "Jenkins pipeline triggered by GitHub Webhooks, deploying on Kubernetes; Infrastructure as code with Terraform; Monitoring with Prometheus and Grafana, exposed via Cloudflare Tunnel",
            bullets: [
              "Jenkins pipeline triggered by GitHub Webhooks, deploying on Kubernetes",
              "Infrastructure as code with Terraform",
              "Monitoring with Prometheus and Grafana, exposed via Cloudflare Tunnel",
            ],
          },
          {
            title: "Automated CI/CD Deployment on AWS EC2",
            stack: "Jenkins, Docker, Linux, AWS EC2",
            desc: "Push-to-deploy pipeline from GitHub to an EC2 instance",
            bullets: ["Push-to-deploy pipeline from GitHub to an EC2 instance"],
          },
        ],
      },
      skills: {
        kicker: "04 / SKILLS",
        headingBefore: "What's in the ",
        headingAccent: "stack",
        headingAfter: ".",
        groups: [
          { label: "CI/CD", chips: ["Jenkins", "GitHub Actions", "Git", "GitHub"] },
          { label: "Containers", chips: ["Docker", "Docker Compose", "Kubernetes", "Minikube"] },
          { label: "Cloud/IaC", chips: ["AWS EC2", "Terraform"] },
          { label: "Monitoring", chips: ["Prometheus", "Grafana"] },
          { label: "OS and Networking", chips: ["Linux", "TCP/IP", "DNS", "HTTP/HTTPS"] },
          { label: "Languages", chips: ["Python", "Java", "C++", "JavaScript"] },
          { label: "Web and DB", chips: ["HTML", "CSS", "Flask", "MySQL"] },
          { label: "Tools", chips: ["Pandas", "NumPy", "Scikit-learn", "OpenCV", "Pytest", "Figma"] },
        ],
        chips: [
          "Jenkins",
          "GitHub Actions",
          "Git",
          "GitHub",
          "Docker",
          "Docker Compose",
          "Kubernetes",
          "Minikube",
          "AWS EC2",
          "Terraform",
          "Prometheus",
          "Grafana",
          "Linux",
          "Python",
          "Flask",
          "MySQL",
        ],
      },
      about: {
        kicker: "02 / ABOUT",
        headingBefore: "A little ",
        headingAccent: "about",
        headingAfter: " me.",
        body: "Final-year CSE student seeking an entry-level DevOps or Cloud Engineer role. Experience with Jenkins, GitHub Actions, Docker, Kubernetes, Terraform, Prometheus and Grafana.",
        education: [
          "B.E. CSE, Mount Zion College of Engineering and Technology, Pudukkottai, 2023–2027, CGPA 7.40/10.",
          "Class XII: 63.67%.",
        ],
        internships: [
          "DevOps Intern, Elevate Labs (Remote), Oct–Dec 2026",
          "UI/UX Design Intern, Approtech R&D Solutions, Chennai, Jun–Jul 2026",
          "AI Intern, SD Pro Solutions, Trichy, Jun–Jul 2025",
          "IoT Intern, Imbed Software, Karaikudi, Mar 2024",
        ],
        courses: ["Decoding DevOps – From Basics to Advanced Projects with AI (Udemy), in progress"],
      },
      contact: {
        kicker: "05 / CONTACT",
        headingBefore: "Let's ",
        headingAccent: "connect",
        headingAfter: ".",
        body: "Open to entry-level DevOps & Cloud Engineer opportunities.",
        email: "sudarshanachand007@gmail.com",
        phone: "+91 7598411449",
        githubUrl: "https://github.com/SUDARSHNACHAND",
        linkedinUrl: "https://www.linkedin.com/in/sudarshna-chand-m-s-8a8917291",
      },
    },
  },
};

function createDefaultTelemetry() {
  return {
    totalPageViews: 0,
    uniqueVisitorIds: [],
    pageCounts: { terminal: 0, depot: 0 },
    commandCounts: {},
    containerCounts: {
      home: 0,
      projects: 0,
      skills: 0,
      about: 0,
      contact: 0,
    },
    powerCounts: { exitPrompt: 0, powerOff: 0, powerOn: 0 },
    securityStats: {
      failedLogins: 0,
      lockouts: 0,
      successfulLogins: 0,
    },
    recentEvents: [],
  };
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function str(val, fallback, maxLen = 400) {
  if (typeof val !== "string") return fallback;
  const cleaned = val.trim();
  return cleaned ? cleaned.slice(0, maxLen) : fallback;
}

function safeUrl(val, fallback) {
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.slice(0, 300);
  }
  return fallback;
}

function sanitizeSiteConfig(raw = {}) {
  const def = clone(DEFAULT_SITE_CONFIG);
  const src = raw && typeof raw === "object" ? raw : {};

  const t = src.terminal && typeof src.terminal === "object" ? src.terminal : {};
  def.terminal.name = str(t.name, def.terminal.name, 80);
  def.terminal.dob = str(t.dob, def.terminal.dob, 32);
  def.terminal.promptHost = str(t.promptHost, def.terminal.promptHost, 60);
  def.terminal.promptDir = str(t.promptDir, def.terminal.promptDir, 40);
  def.terminal.promptBranch = str(t.promptBranch, def.terminal.promptBranch, 30);
  def.terminal.uname = str(t.uname, def.terminal.uname, 200);
  if (Array.isArray(t.customCommands)) {
    def.terminal.customCommands = t.customCommands
      .filter((item) => item && typeof item === "object")
      .map((item) => ({
        cmd: str(item.cmd, "", 44).replace(/^\$+\s*/, "").trim().slice(0, 40),
        output:
          typeof item.output === "string"
            ? item.output.replace(/\r\n/g, "\n").trim().slice(0, 2000)
            : "",
      }))
      .filter((item) => item.cmd && item.output)
      .slice(0, 30);
  }

  const n =
    src.notification && typeof src.notification === "object"
      ? src.notification
      : {};
  def.notification.title = str(n.title, def.notification.title, 80);
  if (Array.isArray(n.commands)) {
    const cmds = n.commands
      .map((c) => (typeof c === "string" ? c.trim().slice(0, 80) : ""))
      .filter(Boolean)
      .slice(0, 12);
    if (cmds.length > 0) def.notification.commands = cmds;
  }
  const speedNum = Number(n.speed);
  if (Number.isFinite(speedNum)) {
    def.notification.speed = Math.min(10, Math.max(1, Math.round(speedNum)));
  }
  const delayNum = Number(n.startDelayMs);
  if (Number.isFinite(delayNum)) {
    def.notification.startDelayMs = Math.min(5000, Math.max(0, Math.round(delayNum)));
  }
  def.notification.showOnce = Boolean(n.showOnce);

  const d = src.depot && typeof src.depot === "object" ? src.depot : {};
  def.depot.brand = str(d.brand, def.depot.brand, 50);
  def.depot.statusYear = str(d.statusYear, def.depot.statusYear, 12);

  const c =
    d.containers && typeof d.containers === "object" ? d.containers : {};
  for (const key of ["home", "about"]) {
    const srcBox = c[key] && typeof c[key] === "object" ? c[key] : {};
    const target = def.depot.containers[key];
    target.kicker = str(srcBox.kicker, target.kicker, 30);
    target.headingBefore =
      typeof srcBox.headingBefore === "string"
        ? srcBox.headingBefore.slice(0, 60)
        : target.headingBefore;
    target.headingAccent = str(srcBox.headingAccent, target.headingAccent, 40);
    target.headingAfter =
      typeof srcBox.headingAfter === "string"
        ? srcBox.headingAfter.slice(0, 20)
        : target.headingAfter;
    target.body = str(srcBox.body, target.body, 500);
    if (key === "home") {
      target.subtitle = str(srcBox.subtitle, target.subtitle, 160);
    }
    if (key === "about") {
      for (const tabKey of ["education", "internships", "courses"]) {
        if (Array.isArray(srcBox[tabKey])) {
          const cleanList = srcBox[tabKey]
            .map((line) => (typeof line === "string" ? line.trim().slice(0, 220) : ""))
            .filter(Boolean)
            .slice(0, 10);
          if (cleanList.length > 0) target[tabKey] = cleanList;
        }
      }
    }
  }

  const p = c.projects && typeof c.projects === "object" ? c.projects : {};
  const pTarget = def.depot.containers.projects;
  pTarget.kicker = str(p.kicker, pTarget.kicker, 30);
  pTarget.headingBefore =
    typeof p.headingBefore === "string"
      ? p.headingBefore.slice(0, 60)
      : pTarget.headingBefore;
  pTarget.headingAccent = str(p.headingAccent, pTarget.headingAccent, 40);
  pTarget.headingAfter =
    typeof p.headingAfter === "string"
      ? p.headingAfter.slice(0, 20)
      : pTarget.headingAfter;
  if (Array.isArray(p.items)) {
    const items = p.items
      .filter((item) => item && typeof item === "object")
      .map((item) => {
        const cleanDesc = str(item.desc, "", 400);
        const rawBullets = Array.isArray(item.bullets)
          ? item.bullets
            .map((b) => (typeof b === "string" ? b.trim().slice(0, 200) : ""))
            .filter(Boolean)
            .slice(0, 6)
          : cleanDesc
            .split(/\s*[;\n]\s*/)
            .map((b) => b.trim())
            .filter(Boolean)
            .slice(0, 6);
        const out = {
          title: str(item.title, "", 100),
          stack: str(item.stack, "", 180),
          desc: cleanDesc,
          bullets: rawBullets,
        };
        if (typeof item.repoUrl === "string" && /^https?:\/\//i.test(item.repoUrl.trim())) {
          out.repoUrl = item.repoUrl.trim().slice(0, 240);
          out.repoLabel = str(item.repoLabel, out.repoUrl.replace(/^https?:\/\//i, ""), 120);
        }
        return out;
      })
      .filter((item) => item.title && (item.desc || item.bullets.length > 0))
      .slice(0, 6);
    if (items.length > 0) pTarget.items = items;
  }

  const s = c.skills && typeof c.skills === "object" ? c.skills : {};
  const sTarget = def.depot.containers.skills;
  sTarget.kicker = str(s.kicker, sTarget.kicker, 30);
  sTarget.headingBefore =
    typeof s.headingBefore === "string"
      ? s.headingBefore.slice(0, 60)
      : sTarget.headingBefore;
  sTarget.headingAccent = str(s.headingAccent, sTarget.headingAccent, 40);
  sTarget.headingAfter =
    typeof s.headingAfter === "string"
      ? s.headingAfter.slice(0, 20)
      : sTarget.headingAfter;
  if (Array.isArray(s.chips)) {
    const chips = s.chips
      .map((chip) => (typeof chip === "string" ? chip.trim().slice(0, 40) : ""))
      .filter(Boolean)
      .slice(0, 40);
    if (chips.length > 0) sTarget.chips = chips;
  }
  if (Array.isArray(s.groups)) {
    const groups = s.groups
      .filter((g) => g && typeof g === "object")
      .map((g) => ({
        label: str(g.label, "", 40),
        chips: Array.isArray(g.chips)
          ? g.chips.map((ch) => (typeof ch === "string" ? ch.trim().slice(0, 40) : "")).filter(Boolean).slice(0, 12)
          : [],
      }))
      .filter((g) => g.label && g.chips.length > 0)
      .slice(0, 12);
    if (groups.length > 0) sTarget.groups = groups;
  }

  const ct = c.contact && typeof c.contact === "object" ? c.contact : {};
  const ctTarget = def.depot.containers.contact;
  ctTarget.kicker = str(ct.kicker, ctTarget.kicker, 30);
  ctTarget.headingBefore =
    typeof ct.headingBefore === "string"
      ? ct.headingBefore.slice(0, 60)
      : ctTarget.headingBefore;
  ctTarget.headingAccent = str(ct.headingAccent, ctTarget.headingAccent, 40);
  ctTarget.headingAfter =
    typeof ct.headingAfter === "string"
      ? ct.headingAfter.slice(0, 20)
      : ctTarget.headingAfter;
  ctTarget.body = str(ct.body, ctTarget.body, 300);
  ctTarget.email = str(ct.email, ctTarget.email, 120);
  ctTarget.phone = str(ct.phone, ctTarget.phone, 40);
  ctTarget.githubUrl = safeUrl(ct.githubUrl, ctTarget.githubUrl);
  ctTarget.linkedinUrl = safeUrl(ct.linkedinUrl, ctTarget.linkedinUrl);

  return def;
}

function readSiteConfig() {
  ensureDataDir();
  if (!fs.existsSync(CONFIG_PATH)) {
    const initial = clone(DEFAULT_SITE_CONFIG);
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
    return sanitizeSiteConfig(parsed);
  } catch (_err) {
    return clone(DEFAULT_SITE_CONFIG);
  }
}

function formatNotificationJsLocal(notification) {
  const notif = {
    title: notification?.title || "Run these commands",
    commands: Array.isArray(notification?.commands)
      ? notification.commands
      : ["git clone portfolio", "sudhanfetch", "projects", "skills", "resume"],
    speed: Number(notification?.speed) || 5,
    startDelayMs: Number(notification?.startDelayMs) || 450,
    showOnce: Boolean(notification?.showOnce),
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

function writeSiteConfig(nextConfig) {
  ensureDataDir();
  const clean = sanitizeSiteConfig(nextConfig);
  const serialized = JSON.stringify(clean, null, 2);
  fs.writeFileSync(CONFIG_PATH, serialized, "utf8");
  if (!process.env.PORTFOLIO_DATA_DIR) {
    fs.writeFileSync(STATIC_EXPORT_CONFIG_PATH, `${serialized}\n`, "utf8");
    fs.writeFileSync(STATIC_NOTIFICATION_PATH, formatNotificationJsLocal(clean.notification), "utf8");
  }
  return clean;
}

function resetSiteConfig() {
  return writeSiteConfig(DEFAULT_SITE_CONFIG);
}

function readTelemetry() {
  ensureDataDir();
  if (!fs.existsSync(TELEMETRY_PATH)) {
    const initial = createDefaultTelemetry();
    fs.writeFileSync(TELEMETRY_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(TELEMETRY_PATH, "utf8"));
    const base = createDefaultTelemetry();
    return {
      ...base,
      ...parsed,
      pageCounts: { ...base.pageCounts, ...(parsed.pageCounts || {}) },
      commandCounts: { ...(parsed.commandCounts || {}) },
      containerCounts: { ...base.containerCounts, ...(parsed.containerCounts || {}) },
      powerCounts: { ...base.powerCounts, ...(parsed.powerCounts || {}) },
      securityStats: { ...base.securityStats, ...(parsed.securityStats || {}) },
      uniqueVisitorIds: Array.isArray(parsed.uniqueVisitorIds)
        ? parsed.uniqueVisitorIds.slice(-500)
        : [],
      recentEvents: Array.isArray(parsed.recentEvents)
        ? parsed.recentEvents.slice(0, 150)
        : [],
    };
  } catch (_err) {
    return createDefaultTelemetry();
  }
}

function writeTelemetry(telemetry) {
  ensureDataDir();
  fs.writeFileSync(TELEMETRY_PATH, JSON.stringify(telemetry, null, 2), "utf8");
}

module.exports = {
  DATA_DIR,
  DEFAULT_SITE_CONFIG,
  createDefaultTelemetry,
  sanitizeSiteConfig,
  readSiteConfig,
  writeSiteConfig,
  resetSiteConfig,
  readTelemetry,
  writeTelemetry,
};
