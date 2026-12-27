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
      metaTheme.setAttribute("content", valid === "dark" ? "#121212" : "#F8F9FA");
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
  const phoneHeaderClockEl = document.getElementById("phone-header-clock");

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function updateClock() {
    const now = new Date();
    const text = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    if (liveClockEl) liveClockEl.textContent = text;
    if (phoneClockEl) phoneClockEl.textContent = text;
    if (phoneHeaderClockEl) phoneHeaderClockEl.textContent = `• ${text}`;
  }
  updateClock();
  setInterval(updateClock, 15000);

  /* ---------------- Exact SmartTymLogoMark Animation (Local Time -> Resting Mark) ---------------- */
  const handLeft = document.getElementById("v-hand-left");
  const handRight = document.getElementById("v-hand-right");
  const vPivot = document.getElementById("v-pivot");
  const replayBtn = document.getElementById("replay-v-logo");
  const vStatus = document.getElementById("v-logo-status");

  let vAnimFrame = null;
  let vPauseTimer = null;

  // Exact constants from lib/widgets/smarttym_logo_mark.dart
  const LOGO_VIEW_SIZE = 88;
  const LOGO_CENTER = LOGO_VIEW_SIZE / 2;
  const LOGO_SCALE = 1.15;
  const DEFAULT_HOUR_ANGLE = (-147.8 * Math.PI) / 180.0;
  const DEFAULT_MINUTE_ANGLE = (-30.0 * Math.PI) / 180.0;

  function shortestAngleDelta(from, to) {
    let delta = (to - from) % (2 * Math.PI);
    if (delta > Math.PI) delta -= 2 * Math.PI;
    if (delta < -Math.PI) delta += 2 * Math.PI;
    return delta;
  }

  function taperedHandPoints(angleRad, headLength, tailLength, halfWidthHead, halfWidthTail) {
    const ux = Math.cos(angleRad);
    const uy = Math.sin(angleRad);
    const px = -uy;
    const py = ux;

    const hx = LOGO_CENTER + headLength * ux;
    const hy = LOGO_CENTER + headLength * uy;
    const tx = LOGO_CENTER - tailLength * ux;
    const ty = LOGO_CENTER - tailLength * uy;

    return [
      `${(hx + halfWidthHead * px).toFixed(2)},${(hy + halfWidthHead * py).toFixed(2)}`,
      `${(hx - halfWidthHead * px).toFixed(2)},${(hy - halfWidthHead * py).toFixed(2)}`,
      `${(tx - halfWidthTail * px).toFixed(2)},${(ty - halfWidthTail * py).toFixed(2)}`,
      `${(tx + halfWidthTail * px).toFixed(2)},${(ty + halfWidthTail * py).toFixed(2)}`
    ].join(" ");
  }

  function renderLogoAngles(hourAngle, minuteAngle) {
    const s = LOGO_VIEW_SIZE;
    const hourPts = taperedHandPoints(
      hourAngle,
      0.265 * LOGO_SCALE * s,
      0.129 * LOGO_SCALE * s,
      Math.max(0.0048 * LOGO_SCALE * s, 0.40),
      Math.max(0.0124 * LOGO_SCALE * s, 1.05)
    );
    const minPts = taperedHandPoints(
      minuteAngle,
      0.399 * LOGO_SCALE * s,
      0.130 * LOGO_SCALE * s,
      Math.max(0.0046 * LOGO_SCALE * s, 0.38),
      Math.max(0.0124 * LOGO_SCALE * s, 1.05)
    );
    if (handLeft) handLeft.setAttribute("points", hourPts);
    if (handRight) handRight.setAttribute("points", minPts);
    if (vPivot) {
      vPivot.setAttribute("cx", String(LOGO_CENTER));
      vPivot.setAttribute("cy", String(LOGO_CENTER));
      vPivot.setAttribute("r", Math.max(0.036 * LOGO_SCALE * s, 1.75).toFixed(2));
    }
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function renderRestingV() {
    renderLogoAngles(DEFAULT_HOUR_ANGLE, DEFAULT_MINUTE_ANGLE);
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
    const minuteValue = now.getMinutes() + now.getSeconds() / 60.0 + now.getMilliseconds() / 60000.0;
    const hourValue = (now.getHours() % 12) + minuteValue / 60.0;
    const startHourAngle = -Math.PI / 2 + (hourValue / 12.0) * 2 * Math.PI;
    const startMinuteAngle = -Math.PI / 2 + (minuteValue / 60.0) * 2 * Math.PI;
    const hourDelta = shortestAngleDelta(startHourAngle, DEFAULT_HOUR_ANGLE);
    const minuteDelta = shortestAngleDelta(startMinuteAngle, DEFAULT_MINUTE_ANGLE);

    renderLogoAngles(startHourAngle, startMinuteAngle);
    if (vStatus) vStatus.textContent = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;

    vPauseTimer = setTimeout(() => {
      const startTime = performance.now();
      const duration = 750;

      function tick(ts) {
        const raw = Math.min(1, (ts - startTime) / duration);
        const t = easeInOutCubic(raw);
        renderLogoAngles(startHourAngle + hourDelta * t, startMinuteAngle + minuteDelta * t);

        if (raw < 1) {
          vAnimFrame = requestAnimationFrame(tick);
        } else {
          renderRestingV();
        }
      }
      vAnimFrame = requestAnimationFrame(tick);
    }, 550);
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
    const tau = (t / 6) * 2 * Math.PI;
    const p = (t / 6) % 1;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#16243b");
    sky.addColorStop(0.5, "#284366");
    sky.addColorStop(1, "#4f6f94");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Alpine twilight moon
    const moonX = w * 0.8;
    const moonY = h * 0.26;
    const moonR = Math.min(h * 0.13, 10);
    ctx.fillStyle = "rgba(226, 238, 255, 0.10)";
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(241, 245, 249, 0.78)";
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();

    // Far ridge
    ctx.fillStyle = "rgba(30, 50, 77, 0.72)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.74);
    ctx.lineTo(w * 0.26, h * 0.56);
    ctx.lineTo(w * 0.44, h * 0.72);
    ctx.lineTo(w * 0.64, h * 0.44);
    ctx.lineTo(w * 0.82, h * 0.64);
    ctx.lineTo(w * 0.94, h * 0.48);
    ctx.lineTo(w, h * 0.6);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Foreground sharp alpine peak
    ctx.fillStyle = "#132236";
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h);
    ctx.lineTo(w * 0.68, h * 0.30);
    ctx.lineTo(w * 0.84, h * 0.62);
    ctx.lineTo(w * 0.95, h * 0.42);
    ctx.lineTo(w + 8, h);
    ctx.closePath();
    ctx.fill();

    // Crisp snow cap
    ctx.fillStyle = "rgba(241, 245, 249, 0.90)";
    ctx.beginPath();
    ctx.moveTo(w * 0.68, h * 0.30);
    ctx.lineTo(w * 0.75, h * 0.44);
    ctx.lineTo(w * 0.70, h * 0.41);
    ctx.lineTo(w * 0.67, h * 0.46);
    ctx.lineTo(w * 0.63, h * 0.42);
    ctx.lineTo(w * 0.59, h * 0.48);
    ctx.closePath();
    ctx.fill();

    // Left slope
    ctx.fillStyle = "rgba(15, 28, 46, 0.85)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.78);
    ctx.lineTo(w * 0.20, h * 0.66);
    ctx.lineTo(w * 0.48, h * 0.88);
    ctx.lineTo(w * 0.60, h);
    ctx.closePath();
    ctx.fill();

    // Brisk falling snow (6s loop)
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    for (let i = 0; i < 14; i++) {
      const speed = i % 2 === 0 ? 1 : 2;
      const fx = (((i * 0.19) + Math.sin(tau + i * 1.1) * 0.03) % 1 + 1) % 1 * w;
      const fy = (((i * 0.27) + p * speed) % 1) * (h + 8) - 4;
      ctx.beginPath();
      ctx.arc(fx, fy, 1.1 + (i % 3) * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGoldenSunrise(ctx, w, h, t) {
    const tau = (t / 6) * 2 * Math.PI;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#281f3d");
    sky.addColorStop(0.52, "#7b4350");
    sky.addColorStop(1, "#ce8449");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const sunDrift = Math.sin(tau) * 3.5;
    const sunX = w * 0.78;
    const sunY = h * 0.62 - sunDrift;
    const sunR = Math.min(h * 0.22, 18);

    ctx.fillStyle = "rgba(253, 230, 138, 0.14)";
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(252, 211, 77, 0.22)";
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(254, 243, 199, 0.92)";
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // Layered horizon ridges
    ctx.fillStyle = "rgba(93, 50, 68, 0.78)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.68);
    ctx.quadraticCurveTo(w * 0.28, h * 0.56, w * 0.56, h * 0.70);
    ctx.quadraticCurveTo(w * 0.78, h * 0.62, w, h * 0.72);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(45, 27, 45, 0.92)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.80);
    ctx.quadraticCurveTo(w * 0.34, h * 0.70, w * 0.66, h * 0.82);
    ctx.quadraticCurveTo(w * 0.86, h * 0.74, w, h * 0.80);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  function drawWisteria(ctx, w, h, t) {
    const tau = (t / 6) * 2 * Math.PI;
    const p = (t / 6) % 1;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#1f1633");
    bg.addColorStop(0.56, "#3b2458");
    bg.addColorStop(1, "#6b468e");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Dark-wood trellis beam
    const beamH = 5.5;
    ctx.fillStyle = "#23161f";
    ctx.fillRect(0, 0, w, beamH);

    // Cascading lavender & deep-violet racemes
    const violetPalette = ["#5b21b6", "#7c3aed", "#a78bfa", "#ddd6fe", "#f3e8ff"];
    const racemeCount = 7;
    for (let i = 0; i < racemeCount; i++) {
      const anchorX = w * (0.48 + (i / (racemeCount - 1)) * 0.50);
      const sway = Math.sin(tau + i * 0.85) * 5.5;
      const length = h * (0.42 + ((i * 3) % 4) * 0.12);
      const steps = 8;
      ctx.strokeStyle = "rgba(76, 29, 149, 0.55)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(anchorX, beamH);
      ctx.lineTo(anchorX + sway, beamH + length);
      ctx.stroke();

      for (let j = 0; j < steps; j++) {
        const ratio = j / (steps - 1);
        const cx = anchorX + sway * ratio * ratio;
        const cy = beamH + 3 + ratio * length;
        const spread = (1.0 - ratio * 0.68) * 5.6;
        const r = (1.0 - ratio * 0.42) * 4.1;
        const colorIdx = Math.round(ratio * (violetPalette.length - 1));
        ctx.fillStyle = violetPalette[colorIdx];
        ctx.beginPath();
        ctx.arc(cx - spread * 0.45, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + spread * 0.45, cy, r * 0.92, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Drifting violet petals
    ctx.fillStyle = "rgba(233, 213, 255, 0.76)";
    for (let i = 0; i < 8; i++) {
      const px = (((i * 0.21) + Math.sin(tau + i) * 0.06 + (1 - p)) % 1 + 1) % 1 * w;
      const py = (((i * 0.29) + p) % 1) * (h + 6) - 3;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(tau + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.6, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawSolarSystem(ctx, w, h, t) {
    const tau = (t / 18) * 2 * Math.PI;
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#0e131f");
    bg.addColorStop(0.5, "#182032");
    bg.addColorStop(1, "#222a40");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.8;
    const cy = h * 0.5;
    const baseR = Math.min(h * 0.38, 32);
    const radii = [baseR * 0.65, baseR * 1.15, baseR * 1.72];
    const speeds = [3, 2, 1];
    const dotColors = ["#93c5fd", "#fdba74", "#fcd34d"];
    const dotRadii = [2.6, 3.2, 3.0];

    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 0.9;
    radii.forEach((r, i) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      const angle = tau * speeds[i] + i * 2.1;
      const dx = cx + Math.cos(angle) * r;
      const dy = cy + Math.sin(angle) * r;
      ctx.fillStyle = dotColors[i];
      ctx.beginPath();
      ctx.arc(dx, dy, dotRadii[i], 0, Math.PI * 2);
      ctx.fill();
    });

    // Central sun dot
    ctx.fillStyle = "rgba(251, 191, 36, 0.24)";
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(cx, cy, 4.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPointNemo(ctx, w, h, t) {
    const tau = (t / 6) * 2 * Math.PI;
    const sea = ctx.createLinearGradient(0, 0, 0, h);
    sea.addColorStop(0, "#060b18");
    sea.addColorStop(0.56, "#0b1830");
    sea.addColorStop(1, "#102a43");
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, w, h);

    const horizonY = h * 0.62;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w, horizonY);
    ctx.stroke();

    // Deep Pacific swell
    ctx.fillStyle = "#071324";
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let s = 0; s <= 16; s++) {
      const ratio = s / 16;
      const x = ratio * w;
      const y = horizonY + Math.sin(ratio * Math.PI * 2 + tau) * 2.6;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Solitary distant buoy light
    const bx = w * 0.78;
    const by = horizonY + 6;
    const pulse = 0.5 + 0.5 * Math.sin(tau * 3);
    ctx.fillStyle = `rgba(125, 211, 252, ${(0.12 * pulse).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(224, 242, 254, 0.78)";
    ctx.beginPath();
    ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMoonlitNight(ctx, w, h, t) {
    const tau = (t / 6) * 2 * Math.PI;
    const sky = ctx.createLinearGradient(0, 0, w, h);
    sky.addColorStop(0, "#0a1024");
    sky.addColorStop(0.5, "#141e3e");
    sky.addColorStop(1, "#22305a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Twinkling stars
    for (let i = 0; i < 10; i++) {
      const sx = w * (0.08 + ((i * 29) % 72) / 100);
      const sy = h * (0.14 + ((i * 31) % 68) / 100);
      const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(tau * 2 + i * 1.5));
      ctx.fillStyle = `rgba(226, 232, 240, ${(0.8 * twinkle).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Full moon with craters
    const mx = w * 0.8;
    const my = h * 0.4;
    const mr = Math.min(h * 0.24, 19);
    ctx.fillStyle = "rgba(203, 213, 225, 0.10)";
    ctx.beginPath();
    ctx.arc(mx, my, mr * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(226, 232, 240, 0.16)";
    ctx.beginPath();
    ctx.arc(mx, my, mr * 1.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f1f5f9";
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(203, 213, 225, 0.65)";
    ctx.beginPath();
    ctx.arc(mx - mr * 0.3, my - mr * 0.18, mr * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx + mr * 0.26, my + mr * 0.22, mr * 0.15, 0, Math.PI * 2);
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
