/* resume-commands.js — portfolio terminal commands, built from the CV. */
((global) => {
  "use strict";

  const CV_PDF = "Sudarshna Chand M S - CV.pdf";
  const CV_HREF = "Sudarshna%20Chand%20M%20S%20-%20CV.pdf";
  const PORTRAIT_SRC = "assets/matrix-portrait.jpg";

  const FACE_ASCII = [
    "                ...````----..",
    "             ...`````-:/++/-.",
    "          ..``---`-:/oyhhhy+:````..",
    "         .`-::-``:oyhyyh##hhsoooy+/:`",
    "       ..`-:-`:oosyyhhh###hhyo++ssoo++-",
    "      ...`-://+osyyhyyyh##hshhhysyyyys+/`",
    "      ..-/+ssyyssssy##hhhhhhh####h#hyyys/`..",
    "      .-:+syyyyyyyyhh#h#############h##hss:",
    "     .-+osyshhhhhhhhhhhh###############hhh+",
    "     -oyhyysyhhh#hhhhhhhhhh##############h:",
    "     `sh####hhhhhhhhhhhhhh###############s.",
    "     .ohh########hhh##hhhhysooooos######h/.````..",
    "     .-sh##h####hhyys++/::+ooo+o+/o#####h:+oo+/:-.",
    "    .``-y#hh#sssssyhs+-`:oyyyssoo+/s####+-+soo+:-`",
    "   ..```+h##s:ossyysys-`/oo+osoo+::+h#hy--+ooo+/:`",
    "    .``--ohh+-+++++/+/``-:------`--/s#oo--+osso+:-",
    "    .``--+oy:`---``--`..`---`..``-::sy::`-+ssys+:-",
    "    .``--/+s/``````:::-`://:--``-://yo::.-+ssys+:-",
    "    .``---:+/-::---:oysoo++:`---:+++s+/`.-+ssso+:`",
    "    .``-::--+:/+//+//++/:::/+++//++oh/ .`-+ssso/:`",
    "    ..`-:::-://+/++++/:::://////+ooss. .`-+sso+/-.",
    "    ..`-::::--/o+//:///////::-:+oosy/ ..`-+so+/:`.",
    "     .`-::-----:+///:::::-----+oosys-  .`-+o+/:-.",
    "     ..`---------//+///::://+ossyso+`.. `-++/:-`",
    "      .`-------:-/++syyyyyyyyysso+++..+:.-//:-`",
    "      .``--:::::/:+o/syhhhhhsoo+///. .yho:::-`",
    "       .``--:::/:`/++/ossssoo++//`   ohso/-`.",
    "        ..``---/-`s/+++oooo+++/-    /yo+/:`.",
    "          ..``-o: /so+++++oo+-     :s+/:-`.",
    "           ..`:+-  `+ooooo+`      `+/:-`.",
    "             .`-.    `://`        :-``.",
  ];

  const H = (t) => [`── ${t} ${"─".repeat(Math.max(2, 30 - t.length))}`];

  const CARD = [
    ["Name", "Sudarshna Chand M S"],
    ["Role", "DevOps & Cloud Engineer (Fresher)"],
    ["Location", "Karaikudi, Tamil Nadu"],
    ["Email", "sudarshanachand007@gmail.com"],
    ["GitHub", "github.com/SUDARSHNACHAND"],
    ["LinkedIn", "linkedin.com/in/sudarshna-chand-m-s-8a8917291"],
    ["Portfolio", "sudarshnachand.github.io/static-portfolio"],
    ["Education", "B.E. CSE 2023–2027 · CGPA 7.40/10"],
    ["College", "Mount Zion College of Engg & Tech"],
    ["CI/CD", "Jenkins · GitHub Actions · Git"],
    ["Containers", "Docker · Compose · Kubernetes · Minikube"],
    ["Cloud/IaC", "AWS (EC2) · Terraform"],
    ["Monitoring", "Prometheus · Grafana"],
    ["OS/Network", "Linux · TCP/IP · DNS · HTTP(S)"],
    ["Languages", "Python · Java · C++ · JavaScript"],
    ["Projects", "AutoPulse · Jenkins+K8s · EC2 CI/CD"],
    ["Intern", "DevOps @ Elevate Labs (Oct–Dec 2026)"],
    ["Also", "UI/UX @ Approtech · AI @ SD Pro · IoT @ Imbed"],
    ["Course", "Decoding DevOps, Udemy (in progress)"],
    ["Status", "open to entry-level DevOps / Cloud roles"],
  ];

  const CLONE_LOG = [
    "Cloning into 'static-portfolio'...",
    "remote: Enumerating objects, done.",
    "remote: Counting objects: 100%, done.",
    "Receiving objects: 100%, done.",
    "Resolving deltas: 100%, done.",
  ];

  const commands = {
    whoami: {
      desc: "one-line intro",
      lines: [
        "Sudarshna Chand M S (Sudhan)",
        "DevOps & Cloud Engineer (Fresher)",
        "Karaikudi, Tamil Nadu",
      ],
    },

    summary: {
      aliases: ["about", "cat summary.txt"],
      desc: "professional summary",
      lines: [
        ...H("SUMMARY"),
        "Final-year B.E. CSE student looking for an",
        "entry-level DevOps or Cloud Engineer role.",
        "Built CI/CD pipelines with Jenkins, GitHub",
        "Actions and Docker, deployed a Flask app on",
        "Kubernetes, defined infrastructure with",
        "Terraform, and set up monitoring with",
        "Prometheus and Grafana. Comfortable with",
        "Linux, networking basics and Python scripting.",
        "Internships: DevOps, IoT, AI and UI/UX.",
      ],
    },

    education: {
      aliases: ["edu", "cat education.txt"],
      desc: "degree, college, CGPA",
      lines: [
        ...H("EDUCATION"),
        "B.E. Computer Science and Engineering",
        "Mount Zion College of Engineering and",
        "Technology, Pudukkottai · 2023 – 2027",
        "CGPA 7.40 / 10 · Expected graduation 2027",
        "",
        "Higher Secondary (Class XII) · 63.67%",
      ],
    },

    skills: {
      aliases: ["skills --list", "cat skills.txt"],
      desc: "pacman skill proficiency bar chart",
      skillsCard: true,
      lines: [
        ...H("SKILLS"),
        "CI/CD & VCS : Jenkins, GitHub Actions, Git,",
        "              GitHub",
        "Containers  : Docker, Docker Compose,",
        "              Kubernetes, Minikube",
        "Cloud / IaC : AWS (EC2), Terraform",
        "Monitoring  : Prometheus, Grafana",
        "OS          : Linux",
        "Networking  : TCP/IP, DNS, HTTP/HTTPS, OSI",
        "Security    : basic TLS/SSL and encryption",
        "Scripting   : Python (foundational)",
        "Languages   : Python, Java, C++, JavaScript",
        "Web         : HTML, CSS, Flask",
        "Database    : SQL (MySQL)",
        "Libs/Tools  : Pandas, NumPy, Scikit-learn,",
        "              OpenCV, Tesseract OCR, Pytest,",
        "              Figma",
      ],
    },

    projects: {
      aliases: ["docker ps", "ls projects"],
      desc: "DevOps projects",
      lines: [
        ...H("PROJECTS"),
        "[1] AutoPulse — Vehicle Health Monitoring",
        "    Python, Flask, Socket.IO, Pytest, Docker,",
        "    Compose, GitHub Actions, Docker Hub,",
        "    Kubernetes, Minikube, Kubeconform",
        "    · live Socket.IO telemetry, 4 vehicles",
        "    · 23 passing Pytest tests",
        "    · multi-stage, non-root Docker image",
        "    · 3-job GitHub Actions pipeline",
        "    · Kubernetes: Deployment, Service,",
        "      ConfigMap, Secret, Ingress",
        "    github.com/SUDARSHNACHAND/auto_pulse",
        "",
        "[2] CI/CD Pipeline + Cloud-Native Flask App",
        "    GitHub, Jenkins, Docker, Docker Hub,",
        "    Kubernetes, Terraform, Prometheus,",
        "    Grafana, Webhooks, Cloudflare Tunnel",
        "    · 3-step Jenkins pipeline on webhook",
        "    · infrastructure as code with Terraform",
        "",
        "[3] Automated CI/CD on AWS EC2",
        "    GitHub, Jenkins, Docker, Linux, EC2",
        "    · GitHub push to live EC2 deployment",
      ],
    },

    experience: {
      aliases: ["exp", "internships", "cat experience.txt"],
      desc: "internships",
      lines: [
        ...H("EXPERIENCE"),
        "DevOps Intern · Elevate Labs (remote)",
        "Oct 2026 – Dec 2026",
        "  · built AutoPulse: Docker, GitHub Actions,",
        "    Kubernetes (Minikube)",
        "  · fixed 2 real pipeline failures and",
        "    documented them in the project report",
        "",
        "UI/UX Design Intern · Approtech R&D, Chennai",
        "Jun 2026 – Jul 2026",
        "  · SkyLink – Smart Air Experience in Figma,",
        "    5 flows, plus the internship report",
        "",
        "AI Intern · SD Pro Solutions, Trichy",
        "Jun 2025 – Jul 2025",
        "  · Python, Scikit-learn, NumPy, Pandas, OCR",
        "",
        "IoT Intern · Imbed Software, Karaikudi",
        "Mar 2024",
      ],
    },

    certs: {
      aliases: ["courses", "certifications"],
      desc: "courses and certs",
      lines: [
        ...H("COURSES / CERTS"),
        "Decoding DevOps – From Basics to Advanced",
        "Projects with AI (Udemy) · in progress",
      ],
    },

    contact: {
      aliases: ["email", "links"],
      desc: "email, LinkedIn, GitHub",
      lines: [
        ...H("CONTACT"),
        "Email     : sudarshanachand007@gmail.com",
        "LinkedIn  : linkedin.com/in/sudarshna-chand-m-s-8a8917291",
        "GitHub    : github.com/SUDARSHNACHAND",
        "Portfolio : sudarshnachand.github.io/static-portfolio",
      ],
    },

    timeline: {
      aliases: ["git log", "git log --oneline"],
      desc: "career as a git log",
      lines: [
        ...H("GIT LOG"),
        "e41c9a2 feat: DevOps Intern @ Elevate Labs",
        "b7d03f1 feat: UI/UX Intern @ Approtech",
        "9a1e5c8 feat: AI Intern @ SD Pro Solutions",
        "3f6b2d4 feat: IoT Intern @ Imbed Software",
        "01a8e77 init: B.E. CSE @ Mount Zion (2023)",
      ],
    },

    sudhanfetch: {
      aliases: ["neofetch", "fetch", "sudhanfetch --pixel"],
      desc: "face + full resume card",
      card: true,
    },

    "sudhanfetch --ascii": {
      aliases: ["neofetch --ascii"],
      hidden: true,
      card: true,
      ascii: true,
    },

    resume: {
      aliases: ["resume --download", "download resume", "cat resume"],
      desc: "download the CV (PDF)",
      lines: [`Downloading ${CV_PDF} ...`],
      download: { href: CV_HREF, filename: CV_PDF },
      action() {
        if (typeof document === "undefined") return;
        const a = document.createElement("a");
        a.href = CV_HREF;
        a.download = CV_PDF;
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        a.remove();
      },
    },

    all: {
      aliases: ["resume --all", "cat resume.txt"],
      desc: "print the whole resume",
      get lines() {
        return [
          "summary",
          "skills",
          "projects",
          "experience",
          "education",
          "certs",
          "contact",
        ].flatMap((k) => [...commands[k].lines, ""]);
      },
    },

    "sudo hire sudhan": {
      hidden: true,
      lines: [
        "[sudo] password for recruiter: ********",
        "Permission granted. Offer letter queued.",
        "Email: sudarshanachand007@gmail.com",
      ],
    },
  };

  const lookup = (n) =>
    Object.entries(commands).find(
      ([k, c]) => k === n || (c.aliases || []).includes(n)
    );

  const names = () =>
    Object.keys(commands)
      .filter((k) => !commands[k].hidden)
      .concat(["git clone portfolio", "execute", "help", "clear"]);

  const helpLines = () => [
    ...H("COMMANDS"),
    "git clone portfolio  open the full card",
    ...Object.entries(commands)
      .filter(([, c]) => !c.hidden)
      .map(([k, c]) => `${k.padEnd(20)} ${c.desc || ""}`),
    "execute              launch portfolio website",
    "clear                clear the screen",
  ];

  const SKILL_PROFICIENCY = [
    { pkg: "html5-css3", name: "HTML5 & CSS3", cat: "Web UI", tier: "Advanced", pct: 90, icon: "html", color: "#e34f26" },
    { pkg: "linux-shell", name: "Linux (Ubuntu / CLI)", cat: "OS", tier: "Advanced", pct: 88, icon: "linux", color: "#f5c451" },
    { pkg: "git-github", name: "Git & GitHub", cat: "VCS", tier: "Advanced", pct: 88, icon: "git", color: "#f05032" },
    { pkg: "docker-compose", name: "Docker & Compose", cat: "Containers", tier: "Advanced", pct: 86, icon: "docker", color: "#2496ed" },
    { pkg: "github-actions", name: "GitHub Actions", cat: "CI/CD", tier: "Advanced", pct: 85, icon: "actions", color: "#6aa6ff" },
    { pkg: "python3", name: "Python", cat: "Language", tier: "Strong", pct: 84, icon: "python", color: "#3776ab" },
    { pkg: "jenkins-ci", name: "Jenkins", cat: "CI/CD", tier: "Strong", pct: 82, icon: "jenkins", color: "#d24939" },
    { pkg: "flask-web", name: "Flask", cat: "Backend", tier: "Strong", pct: 82, icon: "flask", color: "#8fd47c" },
    { pkg: "figma-ui", name: "Figma", cat: "UI/UX", tier: "Strong", pct: 82, icon: "figma", color: "#a259ff" },
    { pkg: "pytest-qa", name: "Pytest", cat: "Testing", tier: "Proficient", pct: 80, icon: "pytest", color: "#0a9edc" },
    { pkg: "net-protocols", name: "TCP/IP, DNS, HTTP/TLS", cat: "Networking", tier: "Proficient", pct: 80, icon: "network", color: "#38bdf8" },
    { pkg: "k8s-minikube", name: "Kubernetes & Minikube", cat: "Orchestration", tier: "Intermediate+", pct: 78, icon: "k8s", color: "#326ce5" },
    { pkg: "mysql-sql", name: "SQL (MySQL)", cat: "Database", tier: "Intermediate+", pct: 78, icon: "mysql", color: "#00758f" },
    { pkg: "terraform-iac", name: "Terraform", cat: "Cloud / IaC", tier: "Intermediate", pct: 76, icon: "terraform", color: "#7b42bc" },
    { pkg: "javascript-es", name: "JavaScript", cat: "Language", tier: "Intermediate", pct: 76, icon: "js", color: "#f7df1e" },
    { pkg: "aws-ec2", name: "AWS (EC2)", cat: "Cloud", tier: "Intermediate", pct: 75, icon: "aws", color: "#ff9900" },
    { pkg: "prom-grafana", name: "Prometheus & Grafana", cat: "Monitoring", tier: "Intermediate", pct: 75, icon: "monitoring", color: "#e6522c" },
    { pkg: "java-jdk", name: "Java", cat: "Language", tier: "Intermediate", pct: 74, icon: "java", color: "#f89820" },
    { pkg: "cpp-lang", name: "C++", cat: "Language", tier: "Foundational+", pct: 72, icon: "cpp", color: "#00599c" },
    { pkg: "data-cv-stack", name: "Pandas, NumPy, Sklearn & OpenCV", cat: "ML / CV / OCR", tier: "Foundational+", pct: 72, icon: "ml", color: "#10b981" },
  ];

  let activeSkills = SKILL_PROFICIENCY.map((s) => ({ ...s }));

  function configure(terminalData, appData) {
    const td = terminalData && typeof terminalData === "object" ? terminalData : {};
    const ad = appData && typeof appData === "object" ? appData : {};

    const cardMap = {
      Name: td.fullName,
      Role: td.role,
      Location: td.location,
      Education: td.education,
      College: td.college,
      Intern: td.internSummary,
      Also: td.otherInterns,
      Course: td.course,
      Status: td.status,
      Email: ad.email,
      GitHub: ad.githubUrl ? ad.githubUrl.replace(/^https?:\/\//i, "") : undefined,
      LinkedIn: ad.linkedinUrl ? ad.linkedinUrl.replace(/^https?:\/\//i, "") : undefined,
    };

    CARD.forEach((pair) => {
      if (typeof cardMap[pair[0]] === "string" && cardMap[pair[0]].trim()) {
        pair[1] = cardMap[pair[0]].trim();
      }
    });

    if (typeof ad.email === "string" && ad.email.trim()) {
      commands.contact.lines = [
        ...H("CONTACT"),
        `Email     : ${ad.email.trim()}`,
        `LinkedIn  : ${(ad.linkedinUrl || "linkedin.com/in/sudarshna-chand-m-s-8a8917291").replace(/^https?:\/\/(www\.)?/i, "")}`,
        `GitHub    : ${(ad.githubUrl || "github.com/SUDARSHNACHAND").replace(/^https?:\/\/(www\.)?/i, "")}`,
        `Portfolio : ${(ad.portfolioUrl || "sudarshnachand.github.io/profile-").replace(/^https?:\/\//i, "")}`,
      ];
    }

    if (Array.isArray(td.skills) && td.skills.length > 0) {
      activeSkills = td.skills.map((s, idx) => ({
        pkg: s.pkg || `skill-${idx + 1}`,
        name: s.name || `Skill ${idx + 1}`,
        cat: s.cat || "Tech",
        tier: s.tier || "Proficient",
        pct: Math.max(1, Math.min(100, Number(s.pct) || 75)),
        icon: s.icon || "network",
        color: s.color || "#8fd47c",
      }));
    }
  }

  const card = () => ({ art: FACE_ASCII, portrait: PORTRAIT_SRC, rows: CARD });

  const cardLines = () => {
    const w = Math.max(...FACE_ASCII.map((l) => l.length)) + 3;
    const right = [
      "sudhan@linux-workstation",
      "-".repeat(24),
      ...CARD.map(([k, v]) => `${k}: ${v}`),
    ];
    return Array.from({ length: Math.max(FACE_ASCII.length, right.length) }, (_, i) =>
      (FACE_ASCII[i] || "").padEnd(w) + (right[i] || "")
    );
  };

  function run(input) {
    const raw = String(input || "").trim().replace(/\s+/g, " ").toLowerCase();
    if (!raw) return { lines: [] };
    if (raw === "clear" || raw === "cls") return { lines: [], clear: true };
    if (raw === "help" || raw === "ls" || raw === "?") return { lines: helpLines() };
    if (raw.startsWith("git clone")) {
      const target = raw.slice(9).trim();
      if (/portfolio|sudhan|profile|sudarshnachand/.test(target)) {
        return { lines: CLONE_LOG, clone: true, cwd: "~/static-portfolio" };
      }
      return {
        lines: [`fatal: repository '${target || "?"}' not found`, "try: git clone portfolio"],
      };
    }

    const hit = lookup(raw);
    if (!hit) {
      const s = names().find((k) => k.startsWith(raw.slice(0, 3)));
      return {
        notFound: true,
        lines: [
          `command not found: ${raw}`,
          s ? `did you mean '${s}'?` : "type 'help' to see commands",
        ],
      };
    }

    const c = hit[1];
    if (typeof c.action === "function") c.action();
    return c.card
      ? { card: true, ascii: Boolean(c.ascii), lines: [] }
      : c.skillsCard
      ? { skillsCard: true, lines: [] }
      : { lines: c.lines, download: c.download || null };
  }

  const api = {
    run,
    names,
    card,
    cardLines,
    configure,
    skillsList: () => activeSkills.map((s) => ({ ...s })),
    portrait: () => PORTRAIT_SRC,
    cvPdf: () => ({ href: CV_HREF, filename: CV_PDF }),
  };

  global.ResumeCommands = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
