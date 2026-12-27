/* SmartTym Download Site — Pure Zero-Build Interactive Logic */
(() => {
  "use strict";

  const REPO = "AlexanderXI0904/Smarttym-releases";
  const FALLBACK_APK_URL = `https://github.com/${REPO}/releases/latest/download/SmartTym.apk`;
  const FALLBACK_RELEASE_URL = `https://github.com/${REPO}/releases/latest`;
  const GITHUB_LATEST_API = `https://api.github.com/repos/${REPO}/releases/latest`;

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- Theme Toggle (Warm Obsidian / Crisp Paper) ---------------- */
  const root = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");
  const metaTheme = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    const valid = theme === "light" ? "light" : "dark";
    root.setAttribute("data-theme", valid);
    try {
      localStorage.setItem("smarttym-theme", valid);
    } catch (_) {}
    if (themeToggle) {
      const nextLabel = valid === "dark" ? "Switch to light mode" : "Switch to dark mode";
      themeToggle.setAttribute("aria-label", nextLabel);
      themeToggle.setAttribute("title", nextLabel);
    }
    if (metaTheme) {
      metaTheme.setAttribute("content", valid === "dark" ? "#0E0E10" : "#F7F6F2");
    }
  }

  let initialTheme = "dark";
  try {
    const saved = localStorage.getItem("smarttym-theme");
    if (saved === "light" || saved === "dark") initialTheme = saved;
  } catch (_) {}
  applyTheme(initialTheme);

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const current = root.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  /* ---------------- Live Local Clock (HH:mm) ---------------- */
  const liveClockEl = document.getElementById("live-clock");
  const phoneClockEl = document.getElementById("phone-clock");

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function updateClock() {
    const now = new Date();
    const text = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    if (liveClockEl) liveClockEl.textContent = text;
    if (phoneClockEl) phoneClockEl.textContent = text;
  }
  updateClock();
  setInterval(updateClock, 15000);

  /* ---------------- Signature Launch V-Logo Animation (Clock Hands -> V) ---------------- */
  const handLeft = document.getElementById("v-hand-left");
  const handRight = document.getElementById("v-hand-right");
  const vPivot = document.getElementById("v-pivot");
  const replayBtn = document.getElementById("replay-v-logo");
  const vStatus = document.getElementById("v-logo-status");

  let vAnimFrame = null;
  let vPauseTimer = null;

  function setLine(el, x1, y1, x2, y2) {
    if (!el) return;
    el.setAttribute("x1", x1.toFixed(2));
    el.setAttribute("y1", y1.toFixed(2));
    el.setAttribute("x2", x2.toFixed(2));
    el.setAttribute("y2", y2.toFixed(2));
  }

  function polar(cx, cy, radius, degFrom12) {
    const rad = ((degFrom12 - 90) * Math.PI) / 180;
    return { x: cx + Math.cos(rad) * radius, y: cy + Math.sin(rad) * radius };
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Resting SmartTym V-logo coordinates inside 88x88 viewBox
  const V_LEFT = { x1: 44, y1: 60, x2: 26, y2: 28 };
  const V_RIGHT = { x1: 44, y1: 60, x2: 62, y2: 28 };

  function renderRestingV() {
    setLine(handLeft, V_LEFT.x1, V_LEFT.y1, V_LEFT.x2, V_LEFT.y2);
    setLine(handRight, V_RIGHT.x1, V_RIGHT.y1, V_RIGHT.x2, V_RIGHT.y2);
    if (vPivot) {
      vPivot.setAttribute("cx", "44");
      vPivot.setAttribute("cy", "60");
    }
    if (vStatus) vStatus.textContent = "Replay";
  }

  function playVLogoAnimation() {
    if (vAnimFrame) cancelAnimationFrame(vAnimFrame);
    if (vPauseTimer) clearTimeout(vPauseTimer);

    if (reducedMotion || !handLeft || !handRight) {
      renderRestingV();
      return;
    }

    const now = new Date();
    const hours = now.getHours() % 12;
    const minutes = now.getMinutes();
    const hourDeg = hours * 30 + minutes * 0.5;
    const minDeg = minutes * 6;

    const hourTip = polar(44, 44, 17, hourDeg);
    const minTip = polar(44, 44, 24, minDeg);

    const startLeft = { x1: 44, y1: 44, x2: hourTip.x, y2: hourTip.y };
    const startRight = { x1: 44, y1: 44, x2: minTip.x, y2: minTip.y };

    setLine(handLeft, startLeft.x1, startLeft.y1, startLeft.x2, startLeft.y2);
    setLine(handRight, startRight.x1, startRight.y1, startRight.x2, startRight.y2);
    if (vPivot) {
      vPivot.setAttribute("cx", "44");
      vPivot.setAttribute("cy", "44");
    }
    if (vStatus) vStatus.textContent = `${pad2(now.getHours())}:${pad2(minutes)}`;

    vPauseTimer = setTimeout(() => {
      const startTime = performance.now();
      const duration = 760;

      function tick(ts) {
        const raw = Math.min(1, (ts - startTime) / duration);
        const t = easeInOutCubic(raw);

        setLine(
          handLeft,
          lerp(startLeft.x1, V_LEFT.x1, t),
          lerp(startLeft.y1, V_LEFT.y1, t),
          lerp(startLeft.x2, V_LEFT.x2, t),
          lerp(startLeft.y2, V_LEFT.y2, t)
        );
        setLine(
          handRight,
          lerp(startRight.x1, V_RIGHT.x1, t),
          lerp(startRight.y1, V_RIGHT.y1, t),
          lerp(startRight.x2, V_RIGHT.x2, t),
          lerp(startRight.y2, V_RIGHT.y2, t)
        );
        if (vPivot) {
          vPivot.setAttribute("cy", lerp(44, 60, t).toFixed(2));
        }

        if (raw < 1) {
          vAnimFrame = requestAnimationFrame(tick);
        } else {
          renderRestingV();
        }
      }
      vAnimFrame = requestAnimationFrame(tick);
    }, 520);
  }

  playVLogoAnimation();
  if (replayBtn) {
    replayBtn.addEventListener("click", playVLogoAnimation);
  }

  /* ---------------- Interactive Phone Tabs ---------------- */
  const phoneNavBtns = document.querySelectorAll("[data-phone-tab]");
  const phonePanels = document.querySelectorAll("[data-phone-panel]");

  phoneNavBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-phone-tab");
      phoneNavBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      phonePanels.forEach((p) => {
        const active = p.getAttribute("data-phone-panel") === target;
        p.hidden = !active;
        p.classList.toggle("is-active", active);
      });
    });
  });

  /* ---------------- December 2026 Calendar Grid with 农历 Labels ---------------- */
  const calGrid = document.getElementById("phone-cal-grid");
  if (calGrid) {
    // Dec 2026 starts on Tuesday (1 leading muted day: Mon 30 Nov)
    const entries = [
      { d: 30, lunar: "廿二", muted: true },
      { d: 1, lunar: "廿三" }, { d: 2, lunar: "廿四" }, { d: 3, lunar: "廿五" },
      { d: 4, lunar: "廿六" }, { d: 5, lunar: "廿七" }, { d: 6, lunar: "廿八" },
      { d: 7, lunar: "大雪", festival: true }, { d: 8, lunar: "三十" }, { d: 9, lunar: "冬月", festival: true },
      { d: 10, lunar: "初二" }, { d: 11, lunar: "初三" }, { d: 12, lunar: "初四" },
      { d: 13, lunar: "初五" }, { d: 14, lunar: "初六", academic: true }, { d: 15, lunar: "初七" },
      { d: 16, lunar: "初八" }, { d: 17, lunar: "初九" }, { d: 18, lunar: "初十" },
      { d: 19, lunar: "十一" }, { d: 20, lunar: "十二" }, { d: 21, lunar: "冬至", festival: true },
      { d: 22, lunar: "十四" }, { d: 23, lunar: "十五" }, { d: 24, lunar: "十六" },
      { d: 25, lunar: "圣诞", festival: true }, { d: 26, lunar: "十八" }, { d: 27, lunar: "十九" },
      { d: 28, lunar: "二十", today: true }, { d: 29, lunar: "廿一" }, { d: 30, lunar: "廿二" },
      { d: 31, lunar: "跨年", academic: true },
      { d: 1, lunar: "元旦", muted: true }, { d: 2, lunar: "廿五", muted: true }, { d: 3, lunar: "廿六", muted: true }
    ];

    const frag = document.createDocumentFragment();
    entries.forEach((cell) => {
      const el = document.createElement("div");
      el.className = "cal-cell";
      if (cell.muted) el.classList.add("is-muted");
      if (cell.today) el.classList.add("is-today");
      if (cell.academic) el.classList.add("is-academic");
      if (cell.festival) el.classList.add("is-festival");

      const daySpan = document.createElement("span");
      daySpan.className = "cal-day";
      daySpan.textContent = String(cell.d);

      const lunarSpan = document.createElement("span");
      lunarSpan.className = "cal-lunar";
      lunarSpan.textContent = cell.lunar;

      el.appendChild(daySpan);
      el.appendChild(lunarSpan);
      frag.appendChild(el);
    });
    calGrid.appendChild(frag);
  }

  /* ---------------- 2D Scenic Canvas Engine (6 Themes + Live Phone Pill) ---------------- */
  let activeScenic = "snow-peak";

  function drawSnowPeak(ctx, w, h, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#102138");
    sky.addColorStop(0.55, "#2b4d73");
    sky.addColorStop(1, "#a7c4db");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Subtle stars
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    for (let i = 0; i < 18; i++) {
      const sx = ((i * 73) % 100) / 100 * w;
      const sy = ((i * 37) % 42) / 100 * h;
      const r = (i % 3 === 0 ? 1.2 : 0.7) * (0.7 + 0.3 * Math.sin(t * 2 + i));
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant ridge
    ctx.fillStyle = "#52708f";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.68);
    ctx.lineTo(w * 0.24, h * 0.42);
    ctx.lineTo(w * 0.48, h * 0.62);
    ctx.lineTo(w * 0.74, h * 0.34);
    ctx.lineTo(w, h * 0.6);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Snow caps
    ctx.fillStyle = "rgba(244, 248, 252, 0.85)";
    ctx.beginPath();
    ctx.moveTo(w * 0.74, h * 0.34);
    ctx.lineTo(w * 0.65, h * 0.47);
    ctx.lineTo(w * 0.71, h * 0.44);
    ctx.lineTo(w * 0.76, h * 0.49);
    ctx.lineTo(w * 0.83, h * 0.43);
    ctx.closePath();
    ctx.fill();

    // Foreground peak
    ctx.fillStyle = "#1c2d42";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w * 0.16, h * 0.64);
    ctx.lineTo(w * 0.42, h * 0.84);
    ctx.lineTo(w * 0.64, h * 0.56);
    ctx.lineTo(w, h * 0.82);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Falling snow
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    for (let i = 0; i < 24; i++) {
      const fx = (((i * 47.3 + t * (10 + (i % 5) * 4) + Math.sin(t + i) * 6) % w) + w) % w;
      const fy = ((i * 29.1 + t * (18 + (i % 4) * 6)) % h);
      ctx.beginPath();
      ctx.arc(fx, fy, (i % 3) * 0.65 + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGoldenSunrise(ctx, w, h, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#2c1e3f");
    sky.addColorStop(0.45, "#a44b48");
    sky.addColorStop(0.8, "#e69f55");
    sky.addColorStop(1, "#f7d486");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Sun glow
    const sunX = w * 0.52;
    const sunY = h * (0.62 - Math.sin(t * 0.4) * 0.025);
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, h * 0.65);
    glow.addColorStop(0, "rgba(255, 244, 200, 0.95)");
    glow.addColorStop(0.28, "rgba(255, 202, 118, 0.52)");
    glow.addColorStop(1, "rgba(255, 160, 90, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#fff1c6";
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.min(w, h) * 0.16, 0, Math.PI * 2);
    ctx.fill();

    // Rolling warm ridges
    ctx.fillStyle = "rgba(86, 40, 48, 0.72)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 12) {
      ctx.lineTo(x, h * 0.68 + Math.sin(x * 0.02 + 0.5) * h * 0.06);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#2b1622";
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 12) {
      ctx.lineTo(x, h * 0.8 + Math.cos(x * 0.024) * h * 0.05);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  function drawWisteria(ctx, w, h, t) {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#1d1431");
    bg.addColorStop(0.5, "#3d2a5c");
    bg.addColorStop(1, "#7c5f9b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Soft lavender bokeh
    const glow = ctx.createRadialGradient(w * 0.3, h * 0.2, 4, w * 0.3, h * 0.2, w * 0.7);
    glow.addColorStop(0, "rgba(232, 198, 255, 0.28)");
    glow.addColorStop(1, "rgba(232, 198, 255, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Hanging wisteria clusters (紫藤花)
    const strands = Math.max(6, Math.floor(w / 26));
    for (let i = 0; i < strands; i++) {
      const bx = (i + 0.5) * (w / strands);
      const sway = Math.sin(t * 1.1 + i * 0.9) * 5;
      const len = h * (0.34 + ((i * 37) % 10) * 0.042);

      for (let y = 0; y < len; y += 8) {
        const ratio = y / len;
        const r = Math.max(1.8, (1 - ratio * 0.65) * 5.2);
        const px = bx + sway * ratio;
        ctx.fillStyle = ratio < 0.4
          ? "rgba(189, 148, 232, 0.85)"
          : ratio < 0.75
            ? "rgba(221, 186, 248, 0.8)"
            : "rgba(248, 230, 255, 0.72)";
        ctx.beginPath();
        ctx.arc(px + (y % 16 === 0 ? -2.2 : 2.2), y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Drifting petals
    ctx.fillStyle = "rgba(246, 224, 255, 0.78)";
    for (let i = 0; i < 14; i++) {
      const px = (((i * 61.7 + t * (16 + (i % 4) * 5)) % (w + 20)) - 10);
      const py = ((i * 23.3 + t * 14 + Math.sin(t * 2 + i) * 6) % h);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.8, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawSolarSystem(ctx, w, h, t) {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 6, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
    bg.addColorStop(0, "#1c1a30");
    bg.addColorStop(0.55, "#0d0f1c");
    bg.addColorStop(1, "#07080f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Stars
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (let i = 0; i < 24; i++) {
      ctx.fillRect(((i * 83) % 100) / 100 * w, ((i * 41) % 100) / 100 * h, 1.3, 1.3);
    }

    const cx = w * 0.5;
    const cy = h * 0.5;
    const unit = Math.min(w, h);

    // Orbit rings
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1;
    const orbits = [
      { rx: unit * 0.28, ry: unit * 0.14, speed: 0.9, size: 3.4, color: "#7cc4f5" },
      { rx: unit * 0.44, ry: unit * 0.22, speed: 0.55, size: 4.5, color: "#e5a967" },
      { rx: unit * 0.62, ry: unit * 0.3, speed: 0.34, size: 3.2, color: "#a59cf0" }
    ];

    orbits.forEach((o, idx) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, o.rx, o.ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      const angle = t * o.speed + idx * 2.1;
      const px = cx + Math.cos(angle) * o.rx;
      const py = cy + Math.sin(angle) * o.ry;
      ctx.fillStyle = o.color;
      ctx.beginPath();
      ctx.arc(px, py, o.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // Sun core
    const sunGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, unit * 0.22);
    sunGlow.addColorStop(0, "#fff2bd");
    sunGlow.addColorStop(0.4, "rgba(244, 179, 82, 0.7)");
    sunGlow.addColorStop(1, "rgba(244, 179, 82, 0)");
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, unit * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPointNemo(ctx, w, h, t) {
    const sea = ctx.createLinearGradient(0, 0, 0, h);
    sea.addColorStop(0, "#0b1a24");
    sea.addColorStop(0.48, "#113347");
    sea.addColorStop(1, "#081822");
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, w, h);

    // Horizon shimmer
    const horizon = h * 0.48;
    const moon = ctx.createRadialGradient(w * 0.68, h * 0.24, 2, w * 0.68, h * 0.24, h * 0.36);
    moon.addColorStop(0, "rgba(180, 232, 238, 0.9)");
    moon.addColorStop(0.35, "rgba(104, 192, 206, 0.22)");
    moon.addColorStop(1, "rgba(104, 192, 206, 0)");
    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, w, horizon + 10);

    // Layered ocean waves
    const layers = [
      { y: horizon, amp: 3.5, speed: 1.0, freq: 0.025, color: "rgba(38, 98, 122, 0.75)" },
      { y: h * 0.62, amp: 5.5, speed: -1.4, freq: 0.032, color: "rgba(22, 70, 92, 0.85)" },
      { y: h * 0.78, amp: 7, speed: 1.8, freq: 0.028, color: "rgba(11, 40, 56, 0.96)" }
    ];

    layers.forEach((L) => {
      ctx.fillStyle = L.color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) {
        const y = L.y + Math.sin(x * L.freq + t * L.speed) * L.amp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });
  }

  function drawMoonlitNight(ctx, w, h, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#0a0f1d");
    sky.addColorStop(0.65, "#192642");
    sky.addColorStop(1, "#27375a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Twinkling stars
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 67) % 100) / 100 * w;
      const sy = ((i * 29) % 58) / 100 * h;
      const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.3));
      ctx.fillStyle = `rgba(235, 240, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 4 === 0 ? 1.4 : 0.85), 0, Math.PI * 2);
      ctx.fill();
    }

    // Moon
    const mx = w * 0.72;
    const my = h * 0.28;
    const mr = Math.min(w, h) * 0.14;
    const halo = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 2.6);
    halo.addColorStop(0, "rgba(240, 234, 208, 0.45)");
    halo.addColorStop(1, "rgba(240, 234, 208, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f4efd8";
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();

    // Soft clouds drifting past
    ctx.fillStyle = "rgba(182, 198, 224, 0.16)";
    for (let i = 0; i < 3; i++) {
      const cx = (((i * w * 0.48 + t * (9 + i * 3)) % (w + 90)) - 45);
      const cy = h * (0.28 + i * 0.14);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 42, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Silhouette pines/hills
    ctx.fillStyle = "#0a101b";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.quadraticCurveTo(w * 0.28, h * 0.62, w * 0.58, h * 0.78);
    ctx.quadraticCurveTo(w * 0.82, h * 0.65, w, h * 0.75);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  const RENDERERS = {
    "snow-peak": drawSnowPeak,
    "golden-sunrise": drawGoldenSunrise,
    wisteria: drawWisteria,
    "solar-system": drawSolarSystem,
    "point-nemo": drawPointNemo,
    "moonlit-night": drawMoonlitNight
  };

  function sizeCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { width: rect.width, height: rect.height, dpr };
  }

  const scenicCanvases = Array.from(document.querySelectorAll(".scenic-canvas"));
  const phonePillCanvas = document.getElementById("phone-pill-canvas");
  const scenicCards = document.querySelectorAll("[data-scenic]");

  function selectScenicTheme(name) {
    if (!RENDERERS[name]) return;
    activeScenic = name;
    scenicCards.forEach((card) => {
      const isMatch = card.getAttribute("data-scenic") === name;
      card.classList.toggle("is-active", isMatch);
      card.setAttribute("aria-pressed", String(isMatch));
      const pill = card.querySelector(".scenic-pill-mini");
      if (pill) pill.textContent = isMatch ? "Active" : "Preview";
    });
    if (reducedMotion) renderScenicFrame(0);
  }

  scenicCards.forEach((card) => {
    card.addEventListener("click", () => {
      selectScenicTheme(card.getAttribute("data-scenic"));
    });
  });

  function renderScenicFrame(t) {
    scenicCanvases.forEach((canvas) => {
      const themeName = canvas.getAttribute("data-canvas-theme");
      const renderer = RENDERERS[themeName];
      if (!renderer) return;
      const { width, height, dpr } = sizeCanvas(canvas);
      if (width < 2 || height < 2) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderer(ctx, width, height, t);
      ctx.restore();
    });

    if (phonePillCanvas) {
      const renderer = RENDERERS[activeScenic] || drawSnowPeak;
      const { width, height, dpr } = sizeCanvas(phonePillCanvas);
      if (width >= 2 && height >= 2) {
        const ctx = phonePillCanvas.getContext("2d");
        if (ctx) {
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderer(ctx, width, height, t);
          ctx.restore();
        }
      }
    }
  }

  /* ---------------- Subtle Full-Screen Festive Backdrop ---------------- */
  const festiveCanvas = document.getElementById("festive-canvas");
  const festiveBtns = document.querySelectorAll("[data-festive-btn]");
  let activeFestive = "classic";

  const festiveParticles = Array.from({ length: 28 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    size: 2.5 + (i % 4) * 1.4,
    speed: 0.012 + (i % 5) * 0.006,
    drift: (Math.random() - 0.5) * 0.02,
    phase: Math.random() * Math.PI * 2
  }));

  function renderFestiveFrame(t) {
    if (!festiveCanvas || activeFestive === "classic") return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (festiveCanvas.width !== Math.round(w * dpr) || festiveCanvas.height !== Math.round(h * dpr)) {
      festiveCanvas.width = Math.round(w * dpr);
      festiveCanvas.height = Math.round(h * dpr);
    }
    const ctx = festiveCanvas.getContext("2d");
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (activeFestive === "cny") {
      // Subtle warm crimson/gold ambient wash + rising lantern sparks
      const wash = ctx.createRadialGradient(w * 0.85, h * 0.08, 20, w * 0.85, h * 0.08, w * 0.55);
      wash.addColorStop(0, "rgba(196, 52, 48, 0.14)");
      wash.addColorStop(1, "rgba(196, 52, 48, 0)");
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, w, h);

      festiveParticles.forEach((p, idx) => {
        const px = ((p.x + Math.sin(t * 0.6 + p.phase) * 0.02) % 1) * w;
        const py = (((p.y - t * p.speed) % 1) + 1) % 1 * h;
        if (idx % 5 === 0) {
          ctx.fillStyle = "rgba(218, 74, 58, 0.22)";
          ctx.beginPath();
          ctx.ellipse(px, py, p.size * 1.5, p.size * 1.9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(244, 198, 102, 0.35)";
          ctx.fillRect(px - 1, py + p.size * 1.9, 2, 4);
        } else {
          ctx.fillStyle = "rgba(244, 198, 102, 0.28)";
          ctx.beginPath();
          ctx.arc(px, py, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    } else if (activeFestive === "newyear") {
      // Subtle champagne starlight shimmer
      const wash = ctx.createRadialGradient(w * 0.15, h * 0.1, 20, w * 0.15, h * 0.1, w * 0.5);
      wash.addColorStop(0, "rgba(216, 180, 109, 0.14)");
      wash.addColorStop(1, "rgba(216, 180, 109, 0)");
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, w, h);

      festiveParticles.forEach((p, idx) => {
        const px = (((p.x + p.drift * t) % 1) + 1) % 1 * w;
        const py = ((p.y + t * p.speed) % 1) * h;
        const pulse = 0.2 + 0.25 * Math.sin(t * 2.5 + p.phase);
        ctx.fillStyle = idx % 3 === 0
          ? `rgba(244, 214, 148, ${pulse.toFixed(2)})`
          : `rgba(176, 204, 240, ${(pulse * 0.85).toFixed(2)})`;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * 0.8 + p.phase);
        ctx.fillRect(-p.size * 0.6, -1.2, p.size * 1.2, 2.4);
        ctx.restore();
      });
    }
    ctx.restore();
  }

  festiveBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-festive-btn") || "classic";
      activeFestive = mode;
      root.setAttribute("data-festive", mode);
      festiveBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      if (mode === "classic" && festiveCanvas) {
        const ctx = festiveCanvas.getContext("2d");
        if (ctx) ctx.clearRect(0, 0, festiveCanvas.width, festiveCanvas.height);
      } else if (reducedMotion) {
        renderFestiveFrame(0);
      }
    });
  });

  // Main unified animation loop
  if (reducedMotion) {
    renderScenicFrame(0);
  } else {
    const startLoop = performance.now();
    function animate(now) {
      const t = (now - startLoop) / 1000;
      renderScenicFrame(t);
      renderFestiveFrame(t);
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }

  window.addEventListener("resize", () => {
    if (reducedMotion) {
      renderScenicFrame(0);
      renderFestiveFrame(0);
    }
  });

  /* ---------------- Release Data Loader & Safe Markdown Renderer ---------------- */
  const downloadCta = document.getElementById("download-cta");
  const downloadMeta = document.getElementById("download-meta");
  const changelogTitle = document.getElementById("changelog-title");
  const changelogTag = document.getElementById("changelog-tag");
  const changelogDate = document.getElementById("changelog-date");
  const changelogReleaseLink = document.getElementById("changelog-release-link");
  const changelogNotes = document.getElementById("changelog-notes");
  const footerVersion = document.getElementById("footer-version");

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "";
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  }

  function formatUKDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function parseSemver(tag) {
    const clean = String(tag || "").replace(/^v/i, "").trim();
    const parts = clean.split(".").map((n) => parseInt(n, 10));
    return parts.map((n) => (Number.isFinite(n) ? n : 0));
  }

  function isNewerTag(candidate, current) {
    const a = parseSemver(candidate);
    const b = parseSemver(current);
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const av = a[i] || 0;
      const bv = b[i] || 0;
      if (av !== bv) return av > bv;
    }
    return false;
  }

  function sanitizeNotes(text) {
    return String(text || "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/\u000b/g, "v")
      .replace(/[\u0000-\u0008\u000c-\u001f]/g, "")
      .trim();
  }

  // Safely builds inline DOM nodes for **bold** and `code` with zero raw HTML injection
  function appendInlineMarkdown(parent, text) {
    const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    let lastIndex = 0;
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parent.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      const token = match[0];
      if (token.startsWith("**") && token.endsWith("**")) {
        const strong = document.createElement("strong");
        strong.textContent = token.slice(2, -2);
        parent.appendChild(strong);
      } else if (token.startsWith("`") && token.endsWith("`")) {
        const code = document.createElement("code");
        code.textContent = token.slice(1, -1);
        parent.appendChild(code);
      }
      lastIndex = pattern.lastIndex;
    }
    if (lastIndex < text.length) {
      parent.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }

  function renderMarkdownNotes(container, markdown) {
    if (!container) return;
    container.textContent = "";
    const cleaned = sanitizeNotes(markdown);
    if (!cleaned) {
      const p = document.createElement("p");
      p.textContent = "See the release page on GitHub for full release notes.";
      container.appendChild(p);
      return;
    }

    const lines = cleaned.split("\n");
    let listEl = null;

    lines.forEach((rawLine) => {
      const line = rawLine.trim();
      if (!line) {
        listEl = null;
        return;
      }
      const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
      if (bulletMatch) {
        if (!listEl) {
          listEl = document.createElement("ul");
          container.appendChild(listEl);
        }
        const li = document.createElement("li");
        appendInlineMarkdown(li, bulletMatch[1]);
        listEl.appendChild(li);
      } else {
        listEl = null;
        const p = document.createElement("p");
        appendInlineMarkdown(p, line);
        container.appendChild(p);
      }
    });
  }

  function applyReleaseData(data) {
    if (!data) return;
    const tag = data.tagName || "latest";
    const sizeLabel = formatBytes(data.apkSizeBytes);
    const metaText = sizeLabel ? `${tag} · ${sizeLabel}` : tag;

    if (downloadCta) {
      downloadCta.setAttribute("href", data.downloadUrl || FALLBACK_APK_URL);
    }
    if (downloadMeta) downloadMeta.textContent = metaText;
    if (changelogTitle) changelogTitle.textContent = data.title || `SmartTym ${tag}`;
    if (changelogTag) changelogTag.textContent = tag;
    if (footerVersion) footerVersion.textContent = tag;
    if (changelogDate) {
      const formatted = formatUKDate(data.publishedAt);
      changelogDate.textContent = formatted ? `Published ${formatted}` : "Latest release";
    }
    if (changelogReleaseLink) {
      changelogReleaseLink.setAttribute("href", data.releaseUrl || FALLBACK_RELEASE_URL);
    }
    renderMarkdownNotes(changelogNotes, data.notes);
  }

  function normalizeGitHubApiRelease(json) {
    const assets = Array.isArray(json.assets) ? json.assets : [];
    const apk =
      assets.find((a) => a && a.name === "SmartTym.apk") ||
      assets.find((a) => a && typeof a.name === "string" && a.name.toLowerCase().endsWith(".apk"));
    return {
      tagName: json.tag_name || "",
      title: json.name || `SmartTym ${json.tag_name || ""}`.trim(),
      publishedAt: json.published_at || "",
      apkName: (apk && apk.name) || "SmartTym.apk",
      apkSizeBytes: (apk && apk.size) || 0,
      downloadUrl: (apk && apk.browser_download_url) || FALLBACK_APK_URL,
      releaseUrl: json.html_url || FALLBACK_RELEASE_URL,
      notes: json.body || ""
    };
  }

  async function loadLatestRelease() {
    const minuteBucket = Math.floor(Date.now() / 60000);
    let current = null;

    // 1. Instant local static metadata (zero GitHub API rate limits)
    try {
      const res = await fetch(`./latest.json?t=${minuteBucket}`, { cache: "no-store" });
      if (res.ok) {
        current = await res.json();
        applyReleaseData(current);
      }
    } catch (_) {}

    // 2. Check GitHub API in case a newer release was just published before workflow sync finishes
    try {
      const res = await fetch(GITHUB_LATEST_API, {
        headers: { Accept: "application/vnd.github+json" }
      });
      if (res.ok) {
        const ghData = normalizeGitHubApiRelease(await res.json());
        const shouldUseGh =
          !current ||
          isNewerTag(ghData.tagName, current.tagName) ||
          (ghData.publishedAt && current.publishedAt && Date.parse(ghData.publishedAt) > Date.parse(current.publishedAt));
        if (shouldUseGh) {
          applyReleaseData(ghData);
        }
      }
    } catch (_) {}

    // 3. Final safety net so the download CTA always works
    if (!current && downloadCta) {
      downloadCta.setAttribute("href", FALLBACK_APK_URL);
      renderMarkdownNotes(changelogNotes, "");
    }
  }

  loadLatestRelease();
})();
