((global) => {
  "use strict";

  if (global.customElements && global.customElements.get("liquid-battery")) {
    return;
  }

  const LOW = 20;
  const CRITICAL = 15;
  const NS = "http://www.w3.org/2000/svg";
  const PAL = {
    green: { t: [112, 255, 72], b: [8, 148, 28] },
    yellow: { t: [255, 232, 72], b: [214, 138, 8] },
    red: { t: [255, 104, 88], b: [168, 16, 30] },
  };
  const MOTION =
    global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0.25
      : 1;
  const lerp = (a, b, k) => a + (b - a) * k;
  const mix = (c, d, k) => c.map((v, i) => lerp(v, d[i], k));
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

  const TEMPLATE = `
  <style>:host{display:inline-block;width:62px;line-height:0}svg{width:100%;height:auto;overflow:visible}</style>
  <svg viewBox="0 0 100 170" aria-hidden="true">
    <defs>
      <radialGradient id="glow"><stop id="gl" offset="0" stop-opacity=".24"/><stop offset="1" stop-opacity="0"/></radialGradient>
      <linearGradient id="liquid" gradientUnits="userSpaceOnUse" x1="0" y1="17" x2="0" y2="159"><stop id="s0" offset="0"/><stop id="s1" offset="1"/></linearGradient>
      <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".5" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient>
      <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <clipPath id="inner"><rect x="13" y="17" width="74" height="142" rx="10"/></clipPath>
      <clipPath id="inLiquid"><path id="clipP"/></clipPath>
    </defs>
    <ellipse cx="50" cy="92" rx="74" ry="100" fill="url(#glow)"/>
    <rect x="36" y="2" width="28" height="6" rx="2" fill="currentColor"/>
    <rect x="6" y="10" width="88" height="156" rx="16" fill="url(#glass)"/>
    <g clip-path="url(#inner)">
      <g id="liq">
        <path id="back" fill="url(#liquid)" opacity=".5"/>
        <path id="front" fill="url(#liquid)"/>
        <g clip-path="url(#inLiquid)">
          <rect id="shineR" x="13" y="0" width="74" height="60" fill="url(#shine)" opacity="0"/>
          <g id="bubbles"/>
        </g>
        <path id="edge" fill="none" stroke-width="1.2" stroke-linecap="round"/>
      </g>
    </g>
    <path d="M81 26V56" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".88"/>
    <path d="M19 118V146" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".32"/>
    <rect x="6" y="10" width="88" height="156" rx="16" fill="none" stroke="currentColor" stroke-width="4"/>
  </svg>`;

  class LiquidBattery extends HTMLElement {
    static get observedAttributes() {
      return ["level", "charging"];
    }

    constructor() {
      super();
      this._target = 0;
      this._shown = 0;
      this._charging = false;
      this._pal = PAL.green;
      this._t = Math.random() * 100;
      this._amp = 2;
      this._flow = 0;
      this._last = 0;
      this._vis = true;
      this._cur = { t: [...PAL.green.t], b: [...PAL.green.b] };
      this._b = [];
      const r = this.attachShadow({ mode: "open" });
      r.innerHTML = TEMPLATE;
      const $ = (id) => r.getElementById(id);
      this.$ = {
        liq: $("liq"),
        front: $("front"),
        back: $("back"),
        edge: $("edge"),
        clipP: $("clipP"),
        grad: $("liquid"),
        s0: $("s0"),
        s1: $("s1"),
        gl: $("gl"),
        shine: $("shineR"),
        bub: $("bubbles"),
      };
    }

    get level() {
      return this._target;
    }
    set level(v) {
      this.setAttribute("level", String(v));
    }
    get charging() {
      return this._charging;
    }
    set charging(v) {
      if (v) this.setAttribute("charging", "");
      else this.removeAttribute("charging");
    }

    attributeChangedCallback(name, _o, v) {
      if (name === "level") {
        this._target = Math.max(0, Math.min(100, parseFloat(v) || 0));
      }
      if (name === "charging") {
        this._charging = v !== null;
      }
      const l = this._target;
      const s = l <= CRITICAL ? "red" : l <= LOW ? "yellow" : "green";
      this._pal = PAL[s];
      this.dataset.state = s;
      this.setAttribute("role", "img");
      this.setAttribute(
        "aria-label",
        `Battery ${Math.round(l)}%${this._charging ? ", charging" : ""}`
      );
    }

    connectedCallback() {
      if (!this._init) {
        this._shown = this._target;
        this._cur = { t: [...this._pal.t], b: [...this._pal.b] };
        this._init = true;
      }
      if (typeof global.IntersectionObserver === "function") {
        this._io = new global.IntersectionObserver((e) => {
          this._vis = Boolean(e[0] && e[0].isIntersecting);
        });
        this._io.observe(this);
      }
      this._raf = requestAnimationFrame(this._tick);
    }

    disconnectedCallback() {
      cancelAnimationFrame(this._raf);
      if (this._io) this._io.disconnect();
    }

    _tick = (now) => {
      this._raf = requestAnimationFrame(this._tick);
      const dt = Math.min(3, (now - (this._last || now)) / 16.667);
      this._last = now;
      if (!this._vis) return;
      const ch = this._charging;
      const $ = this.$;

      this._t += dt * (ch ? 1.8 : 1) * MOTION;
      this._shown += (this._target - this._shown) * (1 - Math.pow(0.95, dt));
      const k = 1 - Math.pow(0.9, dt);
      this._cur.t = mix(this._cur.t, this._pal.t, k);
      this._cur.b = mix(this._cur.b, this._pal.b, k);
      this._flow += ((ch ? 1 : 0) - this._flow) * 0.06 * dt;
      this._amp += ((ch ? 3 : 2) - this._amp) * 0.04 * dt;

      const p = Math.max(0, Math.min(1, this._shown / 100));
      $.liq.style.display = this._shown < 0.5 ? "none" : "";
      const A =
        this._amp *
        Math.min(1, p * 14) *
        (0.35 + 0.65 * Math.min(1, (1 - p) * 7));
      const base = 159 + A - p * (142 + 2 * A);

      const wave = (off, ph, amp) => {
        const pts = [];
        const tilt = Math.sin(this._t * 0.02 + ph) * 0.03;
        for (let x = -2; x <= 102; x += 2.5) {
          const y =
            base +
            off +
            (amp *
              (Math.sin(x * 0.105 + this._t * 0.045 + ph) +
                0.45 * Math.sin(x * 0.23 - this._t * 0.03 + ph * 1.7))) /
              1.45 +
            (x - 50) * tilt;
          pts.push(`${x},${y.toFixed(2)}`);
        }
        return pts;
      };
      const f = wave(0, 0, A);
      const bk = wave(-1.5, 2.1, A * 0.9);
      const close = (pts) => `M${pts.join("L")}L102,170L-2,170Z`;
      $.front.setAttribute("d", close(f));
      $.back.setAttribute("d", close(bk));
      $.clipP.setAttribute("d", close(f));
      $.edge.setAttribute("d", `M${f.join("L")}`);

      const top = this._cur.t;
      const bot = this._cur.b;
      $.grad.setAttribute("y1", (base - A).toFixed(1));
      $.s0.setAttribute("stop-color", rgb(top));
      $.s1.setAttribute("stop-color", rgb(bot));
      $.gl.setAttribute("stop-color", rgb(top));
      $.edge.setAttribute("stroke", rgb(mix(top, [255, 255, 255], 0.55), 0.85));

      $.shine.setAttribute(
        "transform",
        `translate(0 ${(175 - ((this._t * 0.013) % 1) * 235).toFixed(1)})`
      );
      $.shine.setAttribute("opacity", this._flow.toFixed(2));

      if (
        this._shown > 4 &&
        this._b.length < 30 &&
        Math.random() < (ch ? 0.08 : 0.012) * dt * (MOTION > 0.5 ? 1 : 0.3)
      ) {
        const r = 0.8 + Math.random() * 1.9;
        const g = document.createElementNS(NS, "g");
        g.innerHTML = `<circle r="${r}" fill="rgba(255,255,255,.10)" stroke="rgba(255,255,255,.65)" stroke-width=".5"/><circle cx="${-r * 0.35}" cy="${-r * 0.35}" r="${r * 0.27}" fill="#fff" opacity=".8"/>`;
        $.bub.appendChild(g);
        this._b.push({
          g,
          x: 15 + Math.random() * 70,
          y: 148 + Math.random() * 8,
          v: (0.18 + Math.random() * 0.35) * (1 + r * 0.2),
          ph: Math.random() * 6.28,
          w: 1 + Math.random() * 1.2,
        });
      }
      this._b = this._b.filter((b) => {
        b.y -= b.v * dt * (ch ? 1.6 : 1) * MOTION;
        if (b.y < base - 3) {
          b.g.remove();
          return false;
        }
        b.g.setAttribute(
          "transform",
          `translate(${(b.x + Math.sin(this._t * 0.05 + b.ph) * b.w).toFixed(2)} ${b.y.toFixed(2)})`
        );
        return true;
      });
    };
  }

  if (global.customElements) {
    global.customElements.define("liquid-battery", LiquidBattery);
  }
})(window);
