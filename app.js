/* SmartTym Download Site — Pure Zero-Build Interactive Logic */
(() => {
  "use strict";

  const REPO = "AlexanderXI0904/Smarttym-releases";
  const FALLBACK_APK_URL = `https://github.com/${REPO}/releases/latest/download/SmartTym.apk`;
  const FALLBACK_RELEASE_URL = `https://github.com/${REPO}/releases/latest`;
  const GITHUB_LATEST_API = `https://api.github.com/repos/${REPO}/releases/latest`;

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- Theme Toggle (Monochrome Dark / True OLED Black / Light) ---------------- */
  const root = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");
  const oledToggle = document.getElementById("oled-toggle");
  const metaTheme = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    const valid = theme === "light" || theme === "oled" ? theme : "dark";
    root.setAttribute("data-theme", valid);
    try {
      localStorage.setItem("smarttym-theme", valid);
    } catch (_) {}
    if (themeToggle) {
      const nextLabel = valid === "light" ? "Switch to dark mode" : "Switch to light mode";
      themeToggle.setAttribute("aria-label", nextLabel);
      themeToggle.setAttribute("title", nextLabel);
    }
    if (oledToggle) {
      const isOled = valid === "oled";
      oledToggle.classList.toggle("is-active", isOled);
      oledToggle.setAttribute("aria-pressed", String(isOled));
    }
    if (metaTheme) {
      metaTheme.setAttribute("content", valid === "light" ? "#F8F9FA" : valid === "oled" ? "#000000" : "#121212");
    }
  }

  let initialTheme = "dark";
  try {
    const saved = localStorage.getItem("smarttym-theme");
    if (saved === "light" || saved === "dark" || saved === "oled") initialTheme = saved;
  } catch (_) {}
  applyTheme(initialTheme);

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const current = root.getAttribute("data-theme");
      applyTheme(current === "light" ? "dark" : "light");
    });
  }

  if (oledToggle) {
    oledToggle.addEventListener("click", () => {
      const current = root.getAttribute("data-theme");
      applyTheme(current === "oled" ? "dark" : "oled");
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
    if (phoneHeaderClockEl) phoneHeaderClockEl.textContent = text;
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
      { d: 28, lunar: "二十" }, { d: 29, lunar: "廿一", today: true }, { d: 30, lunar: "廿二" },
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

  /* ==========================================================================
     INTERACTIVE ANDROID HOME SCREEN WIDGET SHOWCASE (4x1, 2x2, 4x2)
     ========================================================================== */
  const widgetStage = document.getElementById("widget-stage");
  const widgetThemeGroup = document.getElementById("widget-theme-group");
  const aw4x1Content = document.getElementById("aw-4x1-content");
  const aw2x2Content = document.getElementById("aw-2x2-content");
  const aw4x2Content = document.getElementById("aw-4x2-content");

  const WIDGET_SVG_THEMES = {
    "living-sky": {
      primary: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sky-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#192544"/>
            <stop offset="52%" stop-color="#6b4464"/>
            <stop offset="100%" stop-color="#d8864e"/>
          </linearGradient>
          <radialGradient id="sky-sun" cx="78%" cy="62%" r="42%">
            <stop offset="0%" stop-color="#fef3c7" stop-opacity="0.72"/>
            <stop offset="45%" stop-color="#fdba74" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#fdba74" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="url(#sky-bg)"/>
        <rect width="400" height="220" fill="url(#sky-sun)"/>
        <circle cx="312" cy="136" r="20" fill="#fef3c7" fill-opacity="0.88"/>
        <g fill="#f8fafc" fill-opacity="0.65">
          <circle cx="56" cy="34" r="1.2"/><circle cx="132" cy="24" r="1"/><circle cx="218" cy="30" r="1.1"/>
        </g>
        <path d="M0 220 L0 168 Q96 146 196 168 T400 156 L400 220 Z" fill="#1b1b32" fill-opacity="0.74"/>
        <path d="M0 220 L0 186 Q128 168 256 188 T400 178 L400 220 Z" fill="#0f1324" fill-opacity="0.9"/>
      </svg>`,
      alt: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="sky-alt" cx="28%" cy="32%" r="55%">
            <stop offset="0%" stop-color="#93c5fd" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="#192544" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="url(#sky-alt)"/>
      </svg>`
    },
    wisteria: {
      primary: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="wis-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1e1338"/>
            <stop offset="52%" stop-color="#3f2568"/>
            <stop offset="100%" stop-color="#6c4598"/>
          </linearGradient>
          <radialGradient id="wis-glow" cx="76%" cy="28%" r="48%">
            <stop offset="0%" stop-color="#e9d5ff" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="#e9d5ff" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="url(#wis-bg)"/>
        <rect width="400" height="220" fill="url(#wis-glow)"/>
        <rect width="400" height="10" fill="#231426"/>
        <g fill="#a78bfa" fill-opacity="0.65">
          <ellipse cx="268" cy="36" rx="14" ry="26"/><ellipse cx="298" cy="54" rx="16" ry="38"/>
          <ellipse cx="332" cy="42" rx="15" ry="30"/><ellipse cx="366" cy="60" rx="18" ry="44"/>
          <ellipse cx="234" cy="26" rx="11" ry="18"/>
        </g>
        <g fill="#ddd6fe" fill-opacity="0.55">
          <circle cx="272" cy="58" r="7"/><circle cx="296" cy="84" r="8"/><circle cx="334" cy="72" r="7"/>
          <circle cx="364" cy="96" r="9"/><circle cx="312" cy="116" r="4"/><circle cx="252" cy="96" r="3.5"/>
          <circle cx="196" cy="144" r="3"/><circle cx="132" cy="168" r="2.8"/>
        </g>
      </svg>`,
      alt: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="wis-alt" cx="30%" cy="72%" r="55%">
            <stop offset="0%" stop-color="#c084fc" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#3b1d60" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="url(#wis-alt)"/>
        <g fill="#f3e8ff" fill-opacity="0.45">
          <ellipse cx="286" cy="74" rx="6" ry="3.2" transform="rotate(-24 286 74)"/>
          <ellipse cx="344" cy="114" rx="5.5" ry="2.8" transform="rotate(18 344 114)"/>
          <ellipse cx="218" cy="130" rx="5" ry="2.6" transform="rotate(-12 218 130)"/>
        </g>
      </svg>`
    },
    sakura: {
      primary: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sak-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#34192a"/>
            <stop offset="54%" stop-color="#763554"/>
            <stop offset="100%" stop-color="#c06c84"/>
          </linearGradient>
          <radialGradient id="sak-sun" cx="80%" cy="32%" r="44%">
            <stop offset="0%" stop-color="#ffe4e6" stop-opacity="0.36"/>
            <stop offset="100%" stop-color="#ffe4e6" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="url(#sak-bg)"/>
        <rect width="400" height="220" fill="url(#sak-sun)"/>
        <path d="M400 32 Q325 46 258 84" stroke="#3b1925" stroke-width="6" fill="none" stroke-linecap="round"/>
        <g fill="#fbcfe8" fill-opacity="0.72">
          <circle cx="352" cy="40" r="14"/><circle cx="322" cy="54" r="12"/><circle cx="290" cy="68" r="11"/>
          <circle cx="264" cy="84" r="9"/><circle cx="378" cy="54" r="13"/>
        </g>
        <g fill="#fdf2f8" fill-opacity="0.68">
          <ellipse cx="220" cy="112" rx="5.5" ry="2.8" transform="rotate(-22 220 112)"/>
          <ellipse cx="164" cy="150" rx="5" ry="2.6" transform="rotate(20 164 150)"/>
          <ellipse cx="302" cy="136" rx="4.5" ry="2.4" transform="rotate(-32 302 136)"/>
          <ellipse cx="104" cy="76" rx="4" ry="2.2" transform="rotate(14 104 76)"/>
        </g>
      </svg>`,
      alt: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="sak-alt" cx="24%" cy="68%" r="54%">
            <stop offset="0%" stop-color="#f9a8d4" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#4c1d32" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="url(#sak-alt)"/>
      </svg>`
    },
    aurora: {
      primary: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="aur-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#06121e"/>
            <stop offset="56%" stop-color="#0b2436"/>
            <stop offset="100%" stop-color="#103647"/>
          </linearGradient>
          <linearGradient id="aur-ribbon" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#34d399" stop-opacity="0"/>
            <stop offset="32%" stop-color="#34d399" stop-opacity="0.58"/>
            <stop offset="66%" stop-color="#38bdf8" stop-opacity="0.52"/>
            <stop offset="100%" stop-color="#a78bfa" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <rect width="400" height="220" fill="url(#aur-bg)"/>
        <path d="M-20 92 Q90 36 205 78 T420 56 L420 122 Q295 148 195 106 T-20 132 Z" fill="url(#aur-ribbon)"/>
        <path d="M0 220 L0 170 L84 138 L156 164 L248 122 L336 154 L400 134 L400 220 Z" fill="#07131e" fill-opacity="0.88"/>
        <g fill="#e2e8f0" fill-opacity="0.72">
          <circle cx="52" cy="34" r="1.4"/><circle cx="128" cy="24" r="1.1"/><circle cx="242" cy="30" r="1.3"/>
          <circle cx="330" cy="22" r="1.5"/><circle cx="372" cy="48" r="1.1"/>
        </g>
      </svg>`,
      alt: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="aur-alt" cx="64%" cy="34%" r="52%">
            <stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#06121e" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="url(#aur-alt)"/>
      </svg>`
    },
    "snow-mountain": {
      primary: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="snw-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#14233b"/>
            <stop offset="56%" stop-color="#29466b"/>
            <stop offset="100%" stop-color="#537499"/>
          </linearGradient>
        </defs>
        <rect width="400" height="220" fill="url(#snw-bg)"/>
        <circle cx="326" cy="52" r="16" fill="#f1f5f9" fill-opacity="0.78"/>
        <circle cx="326" cy="52" r="30" fill="#e2e8f0" fill-opacity="0.14"/>
        <path d="M0 220 L0 162 L106 116 L184 152 L272 82 L352 140 L400 112 L400 220 Z" fill="#1b314d" fill-opacity="0.82"/>
        <path d="M138 220 L272 72 L346 150 L400 120 L400 220 Z" fill="#101f33"/>
        <path d="M272 72 L302 106 L282 99 L270 112 L254 101 L236 114 Z" fill="#f8fafc" fill-opacity="0.92"/>
        <g fill="#ffffff" fill-opacity="0.75">
          <circle cx="72" cy="56" r="1.8"/><circle cx="146" cy="36" r="1.4"/><circle cx="212" cy="64" r="1.6"/>
          <circle cx="364" cy="84" r="1.5"/><circle cx="118" cy="98" r="1.3"/><circle cx="312" cy="120" r="1.7"/>
        </g>
      </svg>`,
      alt: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="snw-alt" cx="78%" cy="24%" r="54%">
            <stop offset="0%" stop-color="#bae6fd" stop-opacity="0.26"/>
            <stop offset="100%" stop-color="#14233b" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="url(#snw-alt)"/>
      </svg>`
    }
  };

  const WIDGET_MODES = {
    ongoing: {
      barBadge: "NOW · CPT113",
      barRight: "42m left",
      barTitle: "Programming Methodology",
      barSub: "10:00 – 12:00 · DK U · Lecture · Auto-Vibrate",
      barProgress: 65,
      glanceBadge: "NOW",
      scheduleBadge: "Ongoing · 4 today",
      rows: [
        { time: "08:00", code: "MAT181", title: "Calculus I", meta: "DK A · Tutorial", badge: "Done", color: "#94a3b8", past: true },
        { time: "10:00", code: "CPT113", title: "Programming Methodology", meta: "DK U · Lecture · Auto-Vibrate", badge: "NOW", badgeType: "now", color: "#60a5fa", now: true },
        { time: "14:00", code: "CST131", title: "Computer Organisation", meta: "Webex · Studio", badge: "ONLINE", badgeType: "online", color: "#38bdf8" },
        { time: "16:00", code: "LSP300", title: "Academic English", meta: "H24 · Seminar", badge: "1h", color: "#34d399" }
      ]
    },
    tomorrow: {
      barBadge: "Tomorrow · Wed",
      barRight: "First class",
      barTitle: "MAT181 · Calculus I",
      barSub: "08:00 – 10:00 · DK A · Lecture",
      barProgress: 0,
      glanceBadge: "Tomorrow",
      scheduleBadge: "Tomorrow · 4 classes",
      rows: [
        { time: "08:00", code: "MAT181", title: "Calculus I", meta: "DK A · Lecture", badge: "First", color: "#a78bfa" },
        { time: "11:00", code: "CPT113", title: "Programming Lab", meta: "Lab 3 · Practical", badge: "Lab", color: "#60a5fa" },
        { time: "15:00", code: "CMT221", title: "Database Systems", meta: "Webex · Online", badge: "ONLINE", badgeType: "online", color: "#38bdf8" },
        { time: "17:00", code: "LSP300", title: "Writing Clinic", meta: "H24 · Workshop", badge: "1h", color: "#34d399" }
      ]
    },
    exam: {
      barBadge: "EXAM · In 2 days",
      barRight: "Seat 42",
      barTitle: "CPT113 · DTSP Hall A",
      barSub: "Thu, 11 Feb · 09:00 – 11:30 · AG 70412",
      barProgress: 0,
      glanceBadge: "Exam Week",
      scheduleBadge: "Exam Hub · 3 papers",
      rows: [
        { time: "11 Feb", code: "CPT113", title: "Programming Methodology", meta: "DTSP Hall A · Main Sem · AG 70412", badge: "Seat 42", color: "#60a5fa", now: true },
        { time: "15 Feb", code: "MAT181", title: "Calculus I", meta: "DPU Zone B · Main Sem · AG 70412", badge: "Seat 118", color: "#a78bfa" },
        { time: "18 Feb", code: "PSY101", title: "Introductory Psychology", meta: "DKSK 1 · Minor · Auto-DND", badge: "Seat 19", color: "#34d399" }
      ]
    },
    festive: {
      barBadge: "农历新年 · Festive",
      barRight: "Holiday",
      barTitle: "新春快乐 · Happy Lunar New Year",
      barSub: "Public Holiday · No classes today · Auto-DND skipped",
      barProgress: 0,
      glanceBadge: "农历新年",
      scheduleBadge: "Festive Scene · Holiday",
      festiveBanner: {
        title: "新春快乐 · 丙午年",
        sub: "Public holiday active — Auto-DND pauses automatically."
      },
      rows: [
        { time: "Mon", code: "MAT181", title: "Classes resume · Calculus I", meta: "08:00 · DK A · Week 11", badge: "Next", color: "#fbbf24" },
        { time: "Mon", code: "CPT113", title: "Programming Methodology", meta: "10:00 · DK U · Lecture", badge: "2h", color: "#60a5fa" }
      ]
    }
  };

  const widgetState = {
    backdrop: "scenic",
    theme: "living-sky",
    surface: "solid",
    mode: "ongoing"
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function namespaceSvgIds(svgMarkup, suffix) {
    return svgMarkup
      .replace(/id="([^"]+)"/g, `id="$1-${suffix}"`)
      .replace(/url\(#([^)]+)\)/g, `url(#$1-${suffix})`);
  }

  function renderWidgetArt() {
    const art = WIDGET_SVG_THEMES[widgetState.theme] || WIDGET_SVG_THEMES["living-sky"];
    document.querySelectorAll("[data-aw-art]").forEach((node, idx) => {
      node.innerHTML = namespaceSvgIds(art.primary, `p${idx}`);
    });
    document.querySelectorAll("[data-aw-art-alt]").forEach((node, idx) => {
      node.innerHTML = namespaceSvgIds(art.alt, `a${idx}`);
    });
  }

  function renderWidgetContents() {
    const data = WIDGET_MODES[widgetState.mode] || WIDGET_MODES.ongoing;

    // 4x1 Scenic Bar
    if (aw4x1Content) {
      aw4x1Content.textContent = "";
      const head = el("div", "aw-head");
      const badge = el("span", data.barProgress > 0 ? "aw-pill aw-pill-now" : "aw-pill", data.barBadge);
      const right = el("span", "aw-pill", data.barRight);
      head.append(badge, right);

      const main = el("div", "aw-bar-main");
      const copy = el("div", "aw-bar-copy");
      copy.append(
        el("div", "aw-bar-title", data.barTitle),
        el("div", "aw-bar-sub", data.barSub)
      );
      main.appendChild(copy);
      aw4x1Content.append(head, main);

      if (data.barProgress > 0) {
        const prog = el("div", "aw-progress");
        const fill = document.createElement("span");
        fill.style.width = `${data.barProgress}%`;
        prog.appendChild(fill);
        aw4x1Content.appendChild(prog);
      }
    }

    // 2x2 Scrollable Glance
    if (aw2x2Content) {
      aw2x2Content.textContent = "";
      const head = el("div", "aw-head");
      head.append(
        el("span", "aw-tt-label", "My Timetable"),
        el("span", data.barProgress > 0 ? "aw-pill aw-pill-now" : "aw-pill", data.glanceBadge)
      );

      const scroll = el("div", "aw-scroll");
      if (data.festiveBanner) {
        const box = el("div", "aw-festive-box");
        box.append(
          el("div", "aw-festive-title", data.festiveBanner.title),
          el("div", "aw-festive-sub", data.festiveBanner.sub)
        );
        scroll.appendChild(box);
      }
      data.rows.forEach((r) => {
        const row = el("div", `aw-row${r.past ? " is-past" : ""}${r.now ? " is-now" : ""}`);
        const bar = el("span", "aw-accent-bar");
        bar.style.setProperty("--row-color", r.color);
        const body = el("div", "aw-row-body");
        body.append(
          el("div", "aw-row-title", `${r.code} · ${r.time}`),
          el("div", "aw-row-meta", r.meta)
        );
        const badgeCls = r.badgeType === "now"
          ? "aw-row-badge aw-row-badge-now"
          : r.badgeType === "online"
            ? "aw-row-badge aw-row-badge-online"
            : "aw-row-badge";
        row.append(bar, body, el("span", badgeCls, r.badge));
        scroll.appendChild(row);
      });
      aw2x2Content.append(head, scroll);
    }

    // 4x2 Scrollable Day Schedule
    if (aw4x2Content) {
      aw4x2Content.textContent = "";
      const head = el("div", "aw-head");
      head.append(
        el("span", "aw-tt-label", "My Timetable · Sem 1 Week 10"),
        el("span", data.barProgress > 0 ? "aw-pill aw-pill-now" : "aw-pill", data.scheduleBadge)
      );

      const scroll = el("div", "aw-scroll");
      if (data.festiveBanner) {
        const box = el("div", "aw-festive-box");
        box.append(
          el("div", "aw-festive-title", data.festiveBanner.title),
          el("div", "aw-festive-sub", data.festiveBanner.sub)
        );
        scroll.appendChild(box);
      }
      data.rows.forEach((r) => {
        const row = el("div", `aw-row${r.past ? " is-past" : ""}${r.now ? " is-now" : ""}`);
        const bar = el("span", "aw-accent-bar");
        bar.style.setProperty("--row-color", r.color);
        const time = el("span", "aw-row-time", r.time);
        const body = el("div", "aw-row-body");
        body.append(
          el("div", "aw-row-title", `${r.code} · ${r.title}`),
          el("div", "aw-row-meta", r.meta)
        );
        const badgeCls = r.badgeType === "now"
          ? "aw-row-badge aw-row-badge-now"
          : r.badgeType === "online"
            ? "aw-row-badge aw-row-badge-online"
            : "aw-row-badge";
        row.append(bar, time, body, el("span", badgeCls, r.badge));
        scroll.appendChild(row);
      });
      aw4x2Content.append(head, scroll);
    }
  }

  function syncWidgetStage() {
    if (!widgetStage) return;
    widgetStage.setAttribute("data-backdrop", widgetState.backdrop);
    widgetStage.setAttribute("data-theme-scene", widgetState.theme);
    widgetStage.setAttribute("data-surface", widgetState.surface);
    widgetStage.setAttribute("data-mode", widgetState.mode);
    if (widgetThemeGroup) {
      widgetThemeGroup.classList.toggle("is-disabled", widgetState.backdrop === "mono");
    }
    renderWidgetArt();
    renderWidgetContents();
  }

  function bindSegmented(selector, attr, onSelect) {
    const btns = document.querySelectorAll(selector);
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute(attr);
        if (!val) return;
        btns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        onSelect(val);
      });
    });
  }

  bindSegmented("[data-widget-backdrop]", "data-widget-backdrop", (val) => {
    widgetState.backdrop = val;
    syncWidgetStage();
  });
  bindSegmented("[data-widget-theme]", "data-widget-theme", (val) => {
    widgetState.theme = val;
    syncWidgetStage();
  });
  bindSegmented("[data-widget-surface]", "data-widget-surface", (val) => {
    widgetState.surface = val;
    syncWidgetStage();
  });
  bindSegmented("[data-widget-mode]", "data-widget-mode", (val) => {
    widgetState.mode = val;
    syncWidgetStage();
  });

  syncWidgetStage();

  /* ==========================================================================
     LOCK-SCREEN WALLPAPER STUDIO V2 & COMPARE SCHEDULES ("FREE TOGETHER")
     ========================================================================== */
  const lockscreenPhone = document.getElementById("lockscreen-phone");
  const lockscreenPoster = document.getElementById("lockscreen-poster");
  const wpExamToggle = document.getElementById("wp-exam-toggle");

  const wpState = {
    template: "scenic-glass",
    examMode: false
  };

  const WP_WEEKLY_ITEMS = [
    { code: "CPT113", time: "10:00 – 12:00", name: "Programming Methodology · DK U", color: "#60a5fa" },
    { code: "CST131", time: "14:00 – 16:00", name: "Computer Organisation · DK F", color: "#a78bfa" },
    { code: "LSP300", time: "16:00 – 17:00", name: "Academic English · H24", color: "#34d399" }
  ];

  const WP_EXAM_ITEMS = [
    { code: "CPT113", time: "11 Feb · 09:00", name: "DTSP Hall A · Seat 42 · AG 70412", color: "#60a5fa" },
    { code: "MAT181", time: "15 Feb · 14:30", name: "DPU Zone B · Seat 118 · AG 70412", color: "#a78bfa" },
    { code: "PSY101", time: "18 Feb · 09:00", name: "DKSK 1 · Seat 19 · Minor", color: "#34d399" }
  ];

  function renderWallpaperStudio() {
    if (!lockscreenPhone || !lockscreenPoster) return;
    lockscreenPhone.setAttribute("data-wp-template", wpState.template);
    lockscreenPhone.setAttribute("data-wp-exam", String(wpState.examMode));

    const items = wpState.examMode ? WP_EXAM_ITEMS : WP_WEEKLY_ITEMS;
    const headingTitle = wpState.examMode ? "Exam Week Poster" : "My Timetable · Sem 1";
    const headingSub = wpState.template === "editorial"
      ? "Editorial"
      : wpState.template === "compact"
        ? "Compact"
        : "Scenic Glass";

    lockscreenPoster.textContent = "";
    const head = el("div", "wp-poster-head");
    head.append(
      el("span", "wp-poster-title", headingTitle),
      el("span", "wp-poster-sub", headingSub)
    );
    lockscreenPoster.appendChild(head);

    items.forEach((item) => {
      const card = el("div", "wp-card");
      card.style.setProperty("--wp-color", item.color);
      const top = el("div", "wp-card-top");
      top.append(
        el("span", "wp-code", item.code),
        el("span", "wp-time", item.time)
      );
      card.append(top, el("div", "wp-name", item.name));
      lockscreenPoster.appendChild(card);
    });
  }

  bindSegmented("[data-wp-template]", "data-wp-template", (val) => {
    wpState.template = val;
    renderWallpaperStudio();
  });

  if (wpExamToggle) {
    wpExamToggle.addEventListener("click", () => {
      wpState.examMode = !wpState.examMode;
      wpExamToggle.classList.toggle("is-active", wpState.examMode);
      wpExamToggle.setAttribute("aria-pressed", String(wpState.examMode));
      renderWallpaperStudio();
    });
  }

  renderWallpaperStudio();

  // Compare Schedules ("Free Together") Interactive Day Switcher
  const compareVisual = document.getElementById("compare-visual");
  const COMPARE_DAYS = {
    tue: {
      you: [
        { left: 0, width: 20, label: "MAT181" },
        { left: 20, width: 20, label: "CPT113" },
        { left: 60, width: 20, label: "CST131" }
      ],
      friend: [
        { left: 10, width: 30, label: "CMT221" },
        { left: 60, width: 20, label: "LSP300" }
      ],
      free: [
        { left: 40, width: 20, label: "2h free" },
        { left: 80, width: 20, label: "2h free" }
      ],
      pills: ["12:00 – 14:00 · 2h free", "16:00 – 18:00 · 2h free"]
    },
    thu: {
      you: [
        { left: 0, width: 20, label: "CPT113" },
        { left: 50, width: 30, label: "Lab 3" }
      ],
      friend: [
        { left: 0, width: 20, label: "PSY101" },
        { left: 60, width: 20, label: "CST131" }
      ],
      free: [
        { left: 20, width: 30, label: "3h free" },
        { left: 80, width: 20, label: "2h free" }
      ],
      pills: ["10:00 – 13:00 · 3h free", "16:00 – 18:00 · 2h free"]
    }
  };

  function renderCompareDay(dayKey) {
    if (!compareVisual) return;
    const d = COMPARE_DAYS[dayKey] || COMPARE_DAYS.tue;
    compareVisual.textContent = "";

    const axis = el("div", "compare-axis");
    axis.appendChild(el("span", "", ""));
    const ticks = el("div", "compare-axis-ticks");
    ["08:00", "10:00", "12:00", "14:00", "16:00"].forEach((t) => {
      ticks.appendChild(el("span", "", t));
    });
    axis.appendChild(ticks);
    compareVisual.appendChild(axis);

    function makeTrackRow(label, blocks, isFreeRow) {
      const row = el("div", "compare-row");
      row.appendChild(el("span", "compare-who", label));
      const track = el("div", "compare-track");
      blocks.forEach((b) => {
        const block = el("div", isFreeRow ? "compare-free-slot" : "compare-busy", b.label);
        block.style.left = `${b.left}%`;
        block.style.width = `${b.width}%`;
        track.appendChild(block);
      });
      row.appendChild(track);
      return row;
    }

    compareVisual.append(
      makeTrackRow("You", d.you, false),
      makeTrackRow("Aiman", d.friend, false),
      makeTrackRow("Match", d.free, true)
    );

    const summary = el("div", "compare-summary");
    d.pills.forEach((text) => summary.appendChild(el("span", "free-pill", text)));
    compareVisual.appendChild(summary);
  }

  bindSegmented("[data-compare-day]", "data-compare-day", renderCompareDay);
  renderCompareDay("tue");

  /* ---------------- 2D Scenic Canvas Engine (Living Sky + 5 Elevated Classics + Live Phone Pill) ---------------- */
  let activeScenic = "living-sky";

  function lerpChannel(a, b, t) {
    return Math.round(a + (b - a) * t);
  }

  function lerpRgb(c1, c2, t) {
    return `rgb(${lerpChannel(c1[0], c2[0], t)}, ${lerpChannel(c1[1], c2[1], t)}, ${lerpChannel(c1[2], c2[2], t)})`;
  }

  function drawLivingSky(ctx, w, h, t) {
    // 24-hour equatorial sky cycle compressed smoothly into an 18s ambient loop
    const phase = ((t / 18) + 0.62) % 1;
    const stops = [
      { p: 0.00, top: [10, 16, 36], mid: [20, 32, 66], low: [34, 48, 86], star: 0.85 },
      { p: 0.22, top: [46, 36, 78], mid: [138, 76, 92], low: [222, 138, 88], star: 0.2 },
      { p: 0.45, top: [30, 92, 168], mid: [72, 142, 206], low: [152, 200, 232], star: 0.0 },
      { p: 0.68, top: [34, 42, 82], mid: [136, 68, 92], low: [224, 132, 74], star: 0.18 },
      { p: 0.86, top: [12, 20, 44], mid: [24, 38, 74], low: [44, 58, 98], star: 0.72 },
      { p: 1.00, top: [10, 16, 36], mid: [20, 32, 66], low: [34, 48, 86], star: 0.85 }
    ];

    let segA = stops[0];
    let segB = stops[1];
    for (let i = 0; i < stops.length - 1; i++) {
      if (phase >= stops[i].p && phase <= stops[i + 1].p) {
        segA = stops[i];
        segB = stops[i + 1];
        break;
      }
    }
    const localT = segB.p === segA.p ? 0 : (phase - segA.p) / (segB.p - segA.p);

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, lerpRgb(segA.top, segB.top, localT));
    sky.addColorStop(0.55, lerpRgb(segA.mid, segB.mid, localT));
    sky.addColorStop(1, lerpRgb(segA.low, segB.low, localT));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Stars during dusk / night / dawn
    const starAlpha = segA.star + (segB.star - segA.star) * localT;
    if (starAlpha > 0.04) {
      for (let i = 0; i < 12; i++) {
        const sx = w * (0.07 + ((i * 29) % 86) / 100);
        const sy = h * (0.10 + ((i * 23) % 44) / 100);
        const twinkle = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.7);
        ctx.fillStyle = `rgba(241, 245, 249, ${(starAlpha * (0.45 + 0.55 * twinkle)).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.05, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Equatorial sun / moon arc
    const isDay = phase >= 0.18 && phase <= 0.76;
    const arcT = isDay ? (phase - 0.18) / 0.58 : ((phase + 0.24) % 1) / 0.42;
    const orbX = w * (0.14 + arcT * 0.72);
    const orbY = h * (0.72 - Math.sin(Math.min(1, Math.max(0, arcT)) * Math.PI) * 0.46);
    const orbR = Math.min(h * 0.16, 13);

    ctx.fillStyle = isDay ? "rgba(254, 240, 199, 0.18)" : "rgba(226, 238, 255, 0.12)";
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isDay ? "rgba(254, 243, 199, 0.92)" : "rgba(241, 245, 249, 0.86)";
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
    ctx.fill();

    // Equatorial hill silhouettes
    ctx.fillStyle = "rgba(18, 24, 42, 0.58)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.74);
    ctx.quadraticCurveTo(w * 0.28, h * 0.62, w * 0.58, h * 0.74);
    ctx.quadraticCurveTo(w * 0.82, h * 0.66, w, h * 0.76);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(11, 15, 28, 0.86)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.84);
    ctx.quadraticCurveTo(w * 0.36, h * 0.74, w * 0.70, h * 0.86);
    ctx.quadraticCurveTo(w * 0.88, h * 0.80, w, h * 0.85);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  function drawSnowPeak(ctx, w, h, t) {
    const tau = (t / 6) * 2 * Math.PI;
    const p = (t / 6) % 1;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#16243b");
    sky.addColorStop(0.5, "#284366");
    sky.addColorStop(1, "#4f6f94");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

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

    ctx.fillStyle = "#132236";
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h);
    ctx.lineTo(w * 0.68, h * 0.30);
    ctx.lineTo(w * 0.84, h * 0.62);
    ctx.lineTo(w * 0.95, h * 0.42);
    ctx.lineTo(w + 8, h);
    ctx.closePath();
    ctx.fill();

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

    ctx.fillStyle = "rgba(15, 28, 46, 0.85)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.78);
    ctx.lineTo(w * 0.20, h * 0.66);
    ctx.lineTo(w * 0.48, h * 0.88);
    ctx.lineTo(w * 0.60, h);
    ctx.closePath();
    ctx.fill();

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

    const beamH = 5.5;
    ctx.fillStyle = "#23161f";
    ctx.fillRect(0, 0, w, beamH);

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

  function drawSakura(ctx, w, h, t) {
    const tau = (t / 6) * 2 * Math.PI;
    const p = (t / 6) % 1;
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#351a2c");
    bg.addColorStop(0.54, "#743655");
    bg.addColorStop(1, "#be6f86");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Branch
    ctx.strokeStyle = "rgba(56, 22, 34, 0.85)";
    ctx.lineWidth = Math.max(2, h * 0.032);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(w * 1.02, h * 0.14);
    ctx.quadraticCurveTo(w * 0.78, h * 0.24, w * 0.56, h * 0.44);
    ctx.stroke();

    // Blossom clusters
    const clusters = [
      [0.88, 0.18, 0.08], [0.76, 0.26, 0.07], [0.64, 0.36, 0.065], [0.94, 0.30, 0.07]
    ];
    clusters.forEach(([rx, ry, rr], idx) => {
      const sway = Math.sin(tau + idx) * 2.2;
      ctx.fillStyle = idx % 2 === 0 ? "rgba(251, 207, 232, 0.82)" : "rgba(249, 168, 212, 0.75)";
      ctx.beginPath();
      ctx.arc(w * rx + sway, h * ry, Math.min(w, h) * rr, 0, Math.PI * 2);
      ctx.fill();
    });

    // Drifting sakura petals
    ctx.fillStyle = "rgba(253, 242, 248, 0.82)";
    for (let i = 0; i < 12; i++) {
      const px = (((i * 0.17) + (1 - p) * (0.6 + (i % 3) * 0.2)) % 1 + 1) % 1 * w;
      const py = (((i * 0.23) + p + Math.sin(tau + i) * 0.05) % 1 + 1) % 1 * (h + 8) - 4;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(tau * 1.2 + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.8, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawAurora(ctx, w, h, t) {
    const tau = (t / 8) * 2 * Math.PI;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#05111d");
    sky.addColorStop(0.55, "#0b2435");
    sky.addColorStop(1, "#103748");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Twinkling polar stars
    for (let i = 0; i < 10; i++) {
      const sx = w * (0.07 + ((i * 23) % 86) / 100);
      const sy = h * (0.10 + ((i * 19) % 42) / 100);
      const a = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(tau * 2 + i));
      ctx.fillStyle = `rgba(226, 232, 240, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flowing aurora curtain
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, "rgba(52, 211, 153, 0.05)");
    grad.addColorStop(0.35, "rgba(52, 211, 153, 0.52)");
    grad.addColorStop(0.68, "rgba(56, 189, 248, 0.45)");
    grad.addColorStop(1, "rgba(167, 139, 250, 0.12)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.42);
    for (let s = 0; s <= 16; s++) {
      const rx = s / 16;
      const y = h * 0.34 + Math.sin(rx * Math.PI * 2.4 + tau) * h * 0.11;
      ctx.lineTo(rx * w, y);
    }
    for (let s = 16; s >= 0; s--) {
      const rx = s / 16;
      const y = h * 0.58 + Math.sin(rx * Math.PI * 2.2 + tau + 0.8) * h * 0.09;
      ctx.lineTo(rx * w, y);
    }
    ctx.closePath();
    ctx.fill();

    // Horizon silhouette
    ctx.fillStyle = "rgba(6, 17, 29, 0.9)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.78);
    ctx.lineTo(w * 0.24, h * 0.65);
    ctx.lineTo(w * 0.46, h * 0.76);
    ctx.lineTo(w * 0.72, h * 0.60);
    ctx.lineTo(w, h * 0.74);
    ctx.lineTo(w, h);
    ctx.closePath();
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

    for (let i = 0; i < 10; i++) {
      const sx = w * (0.08 + ((i * 29) % 72) / 100);
      const sy = h * (0.14 + ((i * 31) % 68) / 100);
      const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(tau * 2 + i * 1.5));
      ctx.fillStyle = `rgba(226, 232, 240, ${(0.8 * twinkle).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1, 0, Math.PI * 2);
      ctx.fill();
    }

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
    "living-sky": drawLivingSky,
    "snow-peak": drawSnowPeak,
    wisteria: drawWisteria,
    sakura: drawSakura,
    aurora: drawAurora,
    "golden-sunrise": drawGoldenSunrise,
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
      const renderer = RENDERERS[activeScenic] || drawLivingSky;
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
  const phoneFestiveBanner = document.getElementById("phone-festive-banner");
  const phoneFestiveText = document.getElementById("phone-festive-text");
  let activeFestive = "classic";

  const FESTIVE_LABELS = {
    cny: "农历新年 · 新春快乐",
    newyear: "Happy New Year"
  };

  function syncPhoneFestiveBanner(mode) {
    if (!phoneFestiveBanner || !phoneFestiveText) return;
    const label = FESTIVE_LABELS[mode];
    if (label) {
      phoneFestiveText.textContent = label;
      phoneFestiveBanner.hidden = false;
    } else {
      phoneFestiveText.textContent = "";
      phoneFestiveBanner.hidden = true;
    }
  }

  const festiveParticles = Array.from({ length: 30 }, (_, i) => ({
    x: (i * 0.137 + 0.05) % 1,
    y: (i * 0.213 + 0.09) % 1,
    size: 2.4 + (i % 4) * 1.3,
    speed: 0.011 + (i % 5) * 0.005,
    drift: ((i % 7) - 3) * 0.006,
    phase: i * 0.9
  }));

  const lanterns = [
    { x: 0.08, len: 68, r: 16, phase: 0.0 },
    { x: 0.16, len: 102, r: 14, phase: 1.4 },
    { x: 0.84, len: 96, r: 14, phase: 2.1 },
    { x: 0.92, len: 64, r: 16, phase: 0.7 }
  ];

  const fireworks = [
    { x: 0.18, y: 0.22, period: 4.8, offset: 0.0, color: [244, 206, 118] },
    { x: 0.52, y: 0.16, period: 5.4, offset: 1.8, color: [176, 208, 248] },
    { x: 0.82, y: 0.25, period: 4.4, offset: 3.1, color: [240, 192, 128] }
  ];

  function drawLantern(ctx, anchorX, cordLen, r, sway, isLight) {
    const lx = anchorX + Math.sin(sway) * 12;
    const ly = cordLen + r;
    ctx.save();
    ctx.strokeStyle = isLight ? "rgba(180, 110, 32, 0.36)" : "rgba(244, 198, 102, 0.42)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(anchorX, 0);
    ctx.lineTo(lx, ly - r);
    ctx.stroke();

    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, r * 2.2);
    glow.addColorStop(0, isLight ? "rgba(214, 62, 48, 0.16)" : "rgba(226, 76, 56, 0.26)");
    glow.addColorStop(1, "rgba(226, 76, 56, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, r * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isLight ? "rgba(198, 48, 42, 0.34)" : "rgba(212, 58, 48, 0.42)";
    ctx.beginPath();
    ctx.ellipse(lx, ly, r * 0.92, r * 1.12, sway * 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isLight ? "rgba(184, 134, 42, 0.46)" : "rgba(244, 198, 102, 0.56)";
    ctx.fillRect(lx - r * 0.45, ly - r * 1.15, r * 0.9, 3.2);
    ctx.fillRect(lx - r * 0.45, ly + r * 1.0, r * 0.9, 3.2);
    ctx.fillRect(lx - 1.2, ly + r * 1.15, 2.4, 14);
    ctx.restore();
  }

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

    const isLight = root.getAttribute("data-theme") === "light";
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (activeFestive === "cny") {
      lanterns.forEach((l) => {
        const sway = reducedMotion ? 0 : Math.sin(t * 0.9 + l.phase) * 0.14;
        drawLantern(ctx, l.x * w, l.len, l.r, sway, isLight);
      });

      festiveParticles.forEach((p, idx) => {
        const px = (((p.x + (reducedMotion ? 0 : Math.sin(t * 0.55 + p.phase) * 0.02)) % 1) + 1) % 1 * w;
        const py = (((p.y - (reducedMotion ? 0 : t * p.speed)) % 1) + 1) % 1 * h;
        if (idx % 6 === 0) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(reducedMotion ? 0.12 : Math.sin(t * 0.8 + p.phase) * 0.25);
          const pw = p.size * 2.2;
          const ph = p.size * 3.1;
          ctx.fillStyle = isLight ? "rgba(196, 46, 42, 0.26)" : "rgba(218, 66, 52, 0.34)";
          ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
          ctx.fillStyle = isLight ? "rgba(196, 146, 48, 0.45)" : "rgba(244, 198, 102, 0.52)";
          ctx.fillRect(-pw / 2, -ph / 2 + ph * 0.28, pw, 2);
          ctx.restore();
        } else {
          ctx.fillStyle = isLight ? "rgba(196, 142, 40, 0.30)" : "rgba(244, 202, 110, 0.36)";
          ctx.beginPath();
          ctx.arc(px, py, p.size * 0.58, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    } else if (activeFestive === "newyear") {
      fireworks.forEach((fw) => {
        const progress = reducedMotion ? 0.42 : ((t + fw.offset) % fw.period) / fw.period;
        if (progress > 0.78) return;
        const local = progress / 0.78;
        const cx = fw.x * w;
        const cy = fw.y * h;
        const maxR = Math.min(w, h) * 0.11;
        const alpha = (1 - local) * (isLight ? 0.32 : 0.44);
        const [r, g, b] = fw.color;
        const rays = 14;
        for (let i = 0; i < rays; i++) {
          const ang = (i / rays) * Math.PI * 2;
          const dist = maxR * (0.2 + 0.8 * Math.pow(local, 0.7));
          const sx = cx + Math.cos(ang) * dist;
          const sy = cy + Math.sin(ang) * dist + local * local * 10;
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.8 * (1 - local * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
      });

      festiveParticles.forEach((p, idx) => {
        const px = (((p.x + (reducedMotion ? 0 : p.drift * t * 0.4)) % 1) + 1) % 1 * w;
        const py = (((p.y - (reducedMotion ? 0 : t * p.speed)) % 1) + 1) % 1 * h;
        const pulse = reducedMotion ? 0.28 : 0.18 + 0.22 * Math.sin(t * 2.2 + p.phase);
        const a = isLight ? pulse * 0.75 : pulse;
        ctx.fillStyle = idx % 3 === 0
          ? `rgba(232, 194, 112, ${a.toFixed(2)})`
          : `rgba(156, 188, 232, ${(a * 0.85).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  }

  festiveBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-festive-btn") || "classic";
      activeFestive = mode;
      root.setAttribute("data-festive", mode);
      syncPhoneFestiveBanner(mode);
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
  const topbarVersion = document.getElementById("topbar-version");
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

  // Safely builds inline DOM nodes for **bold**, *italic*, and `code` with zero raw HTML injection
  function appendInlineMarkdown(parent, text) {
    const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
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
      } else if (token.startsWith("*") && token.endsWith("*")) {
        const em = document.createElement("em");
        em.textContent = token.slice(1, -1);
        parent.appendChild(em);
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
    if (topbarVersion) topbarVersion.textContent = tag;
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
