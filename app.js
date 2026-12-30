/* SmartTym Download Site — Pure Zero-Build Interactive Logic (v1.10.0) */
(() => {
  "use strict";

  const REPO = "AlexanderXI0904/Smarttym-releases";
  const FALLBACK_APK_URL = `https://github.com/${REPO}/releases/latest/download/SmartTym.apk`;
  const FALLBACK_RELEASE_URL = `https://github.com/${REPO}/releases/latest`;
  const GITHUB_LATEST_API = `https://api.github.com/repos/${REPO}/releases/latest`;

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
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
        onSelect(val, btn);
      });
    });
  }

  /* ---------------- Theme Toggle (Monochrome Dark / True OLED Black / Light) ---------------- */
  const root = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");
  const oledToggle = document.getElementById("oled-toggle");
  const metaTheme = document.querySelector('meta[name="theme-color"]');

  let activeCoursePaletteId = "usm_classic";
  let refreshCoursePaletteFn = null;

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
    if (typeof refreshCoursePaletteFn === "function") {
      refreshCoursePaletteFn(activeCoursePaletteId);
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

  /* ---------------- Exact SmartTymLogoMark Animation (Local Time -> Resting Mark) ---------------- */
  const handLeft = document.getElementById("v-hand-left");
  const handRight = document.getElementById("v-hand-right");
  const vPivot = document.getElementById("v-pivot");
  const replayBtn = document.getElementById("replay-v-logo");
  const vStatus = document.getElementById("v-logo-status");

  let vAnimFrame = null;
  let vPauseTimer = null;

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

  /* ---------------- Interactive Phone Living Sky Weather & Bilingual EN/中文 Preview ---------------- */
  const phoneScreen = document.getElementById("phone-screen");
  const phoneEyebrowDate = document.getElementById("phone-eyebrow-date");
  const phoneWeatherText = document.getElementById("phone-weather-text");
  const phoneWeatherIcon = document.getElementById("phone-weather-icon");
  const phoneGreetingHeadline = document.getElementById("phone-greeting-headline");
  const phonePillLabel = document.getElementById("phone-pill-label");
  const phoneWeekPill = document.getElementById("phone-week-pill");
  const phoneLiveLabel = document.getElementById("phone-live-label");
  const phoneRemainingLabel = document.getElementById("phone-remaining-label");
  const phoneUpnextTag = document.getElementById("phone-upnext-tag");
  const phoneStatToday = document.getElementById("phone-stat-today");
  const phoneStatWeekly = document.getElementById("phone-stat-weekly");
  const phoneStatHours = document.getElementById("phone-stat-hours");
  const phoneTaskTitle = document.getElementById("phone-task-title");
  const phoneTaskSub = document.getElementById("phone-task-sub");
  const phoneTaskBadge = document.getElementById("phone-task-badge");
  const phoneToolsLabel = document.getElementById("phone-tools-label");
  const phoneToolTimerTitle = document.getElementById("phone-tool-timer-title");
  const phoneToolTimerSub = document.getElementById("phone-tool-timer-sub");
  const phoneToolSearchTitle = document.getElementById("phone-tool-search-title");
  const phoneToolSearchSub = document.getElementById("phone-tool-search-sub");
  const phoneTtTitle = document.getElementById("phone-tt-title");
  const navLabelHome = document.getElementById("nav-label-home");
  const navLabelClasses = document.getElementById("nav-label-classes");
  const navLabelExams = document.getElementById("nav-label-exams");
  const navLabelCalendar = document.getElementById("nav-label-calendar");

  const phoneDemoState = {
    sky: "clear",
    lang: "en"
  };

  const WEATHER_ICON_PATHS = {
    clear: '<circle cx="8" cy="8" r="2.8"></circle><path d="M8 1.8v1.4M8 12.8v1.4M3.6 3.6l1 1M11.4 11.4l1 1M1.8 8h1.4M12.8 8h1.4M3.6 12.4l1-1M11.4 4.6l1-1"></path>',
    rain: '<path d="M4.2 10.2h7.6a2.4 2.4 0 0 0 .3-4.8A3.6 3.6 0 0 0 5.1 4.6a2.7 2.7 0 0 0-.9 5.6z"></path><path d="M5.6 12.2l-.7 1.8M8.4 12.2l-.7 1.8M11.2 12.2l-.7 1.8"></path>',
    dusk: '<path d="M3 11.5h10"></path><path d="M4.8 11.5a3.2 3.2 0 0 1 6.4 0"></path><path d="M8 4.2v1.6M4.4 6.6l1.1 1.1M11.6 6.6l-1.1 1.1"></path>',
    night: '<path d="M12.6 9.4A4.8 4.8 0 1 1 6.6 3.4a3.8 3.8 0 0 0 6 6z"></path>'
  };

  const WEATHER_COPY = {
    en: {
      clear: { chip: "29° · Clear", greeting: "Good morning, Alex" },
      rain: { chip: "25° · Light Rain", greeting: "Good afternoon, Alex" },
      dusk: { chip: "27° · Partly Cloudy", greeting: "Good evening, Alex" },
      night: { chip: "24° · Clear", greeting: "Good evening, Alex" }
    },
    zh: {
      clear: { chip: "29° · 晴朗", greeting: "早上好，Alex" },
      rain: { chip: "25° · 小雨", greeting: "下午好，Alex" },
      dusk: { chip: "27° · 多云", greeting: "晚上好，Alex" },
      night: { chip: "24° · 晴朗", greeting: "晚上好，Alex" }
    }
  };

  const PHONE_I18N = {
    en: {
      eyebrow: "Wed, 30 Dec · Week 10",
      pill: "My Timetable",
      week: "Sem 1 · Week 10",
      live: "LIVE NOW",
      remaining: "42m left",
      upnext: "UP NEXT",
      today: "Today",
      weekly: "Weekly",
      hours: "Contact",
      taskTitle: "Lab 4 Submission · CPT113",
      taskSub: "Due Tomorrow · 23:59",
      taskBadge: "High",
      tools: "Tools",
      timerTitle: "Study Timer",
      timerSub: "25m Pomodoro",
      searchTitle: "Quick Search",
      searchSub: "Classes, exams & tasks",
      ttTitle: "Classes",
      navHome: "Home",
      navClasses: "Classes",
      navExams: "Exams",
      navCalendar: "Calendar"
    },
    zh: {
      eyebrow: "12月30日 周三 · 第10周",
      pill: "我的课表",
      week: "第1学期 · 第10周",
      live: "正在上课",
      remaining: "剩 42 分钟",
      upnext: "下一节",
      today: "今日",
      weekly: "每周课程",
      hours: "每周学时",
      taskTitle: "实验报告 4 · CPT113",
      taskSub: "明天 23:59 截止",
      taskBadge: "高优先",
      tools: "实用工具",
      timerTitle: "专注计时",
      timerSub: "25 分钟番茄钟",
      searchTitle: "快速搜索",
      searchSub: "课程、考试与日程",
      ttTitle: "课程表",
      navHome: "主页",
      navClasses: "课程",
      navExams: "考试",
      navCalendar: "校历"
    }
  };

  function syncPhoneHomeDemo() {
    const lang = phoneDemoState.lang;
    const sky = phoneDemoState.sky;
    const copy = PHONE_I18N[lang] || PHONE_I18N.en;
    const weather = (WEATHER_COPY[lang] || WEATHER_COPY.en)[sky] || WEATHER_COPY.en.clear;

    if (phoneScreen) {
      phoneScreen.setAttribute("data-sky", sky);
      phoneScreen.setAttribute("data-lang", lang);
    }
    if (phoneEyebrowDate) phoneEyebrowDate.textContent = copy.eyebrow;
    if (phoneWeatherText) phoneWeatherText.textContent = weather.chip;
    if (phoneWeatherIcon) phoneWeatherIcon.innerHTML = WEATHER_ICON_PATHS[sky] || WEATHER_ICON_PATHS.clear;
    if (phoneGreetingHeadline) phoneGreetingHeadline.textContent = weather.greeting;
    if (phonePillLabel) phonePillLabel.textContent = copy.pill;
    if (phoneWeekPill) phoneWeekPill.textContent = copy.week;
    if (phoneLiveLabel) phoneLiveLabel.textContent = copy.live;
    if (phoneRemainingLabel) phoneRemainingLabel.textContent = copy.remaining;
    if (phoneUpnextTag) phoneUpnextTag.textContent = copy.upnext;
    if (phoneStatToday) phoneStatToday.textContent = copy.today;
    if (phoneStatWeekly) phoneStatWeekly.textContent = copy.weekly;
    if (phoneStatHours) phoneStatHours.textContent = copy.hours;
    if (phoneTaskTitle) phoneTaskTitle.textContent = copy.taskTitle;
    if (phoneTaskSub) phoneTaskSub.textContent = copy.taskSub;
    if (phoneTaskBadge) phoneTaskBadge.textContent = copy.taskBadge;
    if (phoneToolsLabel) phoneToolsLabel.textContent = copy.tools;
    if (phoneToolTimerTitle) phoneToolTimerTitle.textContent = copy.timerTitle;
    if (phoneToolTimerSub) phoneToolTimerSub.textContent = copy.timerSub;
    if (phoneToolSearchTitle) phoneToolSearchTitle.textContent = copy.searchTitle;
    if (phoneToolSearchSub) phoneToolSearchSub.textContent = copy.searchSub;
    if (phoneTtTitle) phoneTtTitle.textContent = copy.ttTitle;
    if (navLabelHome) navLabelHome.textContent = copy.navHome;
    if (navLabelClasses) navLabelClasses.textContent = copy.navClasses;
    if (navLabelExams) navLabelExams.textContent = copy.navExams;
    if (navLabelCalendar) navLabelCalendar.textContent = copy.navCalendar;
  }

  bindSegmented("[data-phone-sky]", "data-phone-sky", (val) => {
    phoneDemoState.sky = val;
    syncPhoneHomeDemo();
  });

  bindSegmented("[data-phone-lang]", "data-phone-lang", (val) => {
    phoneDemoState.lang = val;
    syncPhoneHomeDemo();
  });

  syncPhoneHomeDemo();

  /* ---------------- Authentic v1.10.0 Course Colour Palettes & Soft Tinted Blocks ---------------- */
  // Exact hex values from lib/utils/course_colour_palettes.dart
  const COURSE_PALETTES = {
    usm_classic: {
      name: "USM Classic",
      colors: ["#1A73E8", "#188038", "#E37400", "#D93025", "#5E35B1"]
    },
    morandi_clay: {
      name: "Morandi Clay",
      colors: ["#BA7A68", "#7E9484", "#C79E74", "#7D8FA1", "#AE7E89"]
    },
    kyoto_ink: {
      name: "Kyoto Ink",
      colors: ["#1F3447", "#9E2B25", "#254D3C", "#8C6828", "#4C2A49"]
    },
    oat_milk_tea: {
      name: "Oat & Milk Tea",
      colors: ["#A8764F", "#87634C", "#C79F70", "#6B4735", "#9C8468"]
    },
    vivid_academic: {
      name: "Vivid Academic",
      colors: ["#0057FF", "#FF3B30", "#00A859", "#FF7A00", "#7A1EFF"]
    }
  };

  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        default: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }
    return [h * 360, s * 100, l * 100];
  }

  function mixRgb(a, b, w) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * w),
      Math.round(a[1] + (b[1] - a[1]) * w),
      Math.round(a[2] + (b[2] - a[2]) * w)
    ];
  }

  function rgbCss(rgb) {
    return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
  }

  // Mirrors AppDesignTokens.resolveCourseStyle(CourseCardStyle.softTinted)
  function computeSoftTintedVars(hex, themeMode) {
    const isDark = themeMode !== "light";
    const isOled = themeMode === "oled";
    const surfaceRgb = isDark ? (isOled ? [10, 10, 10] : [30, 30, 30]) : [255, 255, 255];
    const courseRgb = hexToRgb(hex);
    const [h, s, l] = rgbToHsl(courseRgb[0], courseRgb[1], courseRgb[2]);

    const fillWeight = isDark ? (isOled ? 0.30 : 0.26) : 0.21;
    const bgRgb = mixRgb(surfaceRgb, courseRgb, fillWeight);

    const barL = isDark ? Math.max(48, Math.min(72, l + 10)) : Math.max(30, Math.min(54, l));
    const barS = s < 8 ? s : Math.min(94, Math.max(28, s * 1.08));
    const barCss = `hsl(${h.toFixed(1)}, ${barS.toFixed(1)}%, ${barL.toFixed(1)}%)`;

    const borderAlpha = isDark ? 0.56 : 0.48;
    const borderCss = `hsla(${h.toFixed(1)}, ${barS.toFixed(1)}%, ${barL.toFixed(1)}%, ${borderAlpha})`;

    const titleL = isDark ? Math.max(78, Math.min(90, l + 34)) : Math.max(22, Math.min(34, l - 16));
    const titleS = s < 8 ? s : Math.min(86, Math.max(30, s));
    const titleCss = `hsl(${h.toFixed(1)}, ${titleS.toFixed(1)}%, ${titleL.toFixed(1)}%)`;
    const subCss = isDark ? `hsla(${h.toFixed(1)}, ${(titleS * 0.55).toFixed(1)}%, 84%, 0.78)` : `hsla(${h.toFixed(1)}, ${(titleS * 0.45).toFixed(1)}%, 26%, 0.76)`;

    return {
      bg: rgbCss(bgRgb),
      border: borderCss,
      bar: barCss,
      title: titleCss,
      sub: subCss
    };
  }

  const paletteActiveLabel = document.getElementById("phone-palette-active-name");
  const phoneLiveDot = document.getElementById("phone-live-dot");
  const phoneHeroProgressFill = document.getElementById("phone-hero-progress-fill");

  function applyCoursePalette(paletteId) {
    const palette = COURSE_PALETTES[paletteId] || COURSE_PALETTES.usm_classic;
    activeCoursePaletteId = paletteId;
    const themeMode = root.getAttribute("data-theme") || "dark";

    if (paletteActiveLabel) paletteActiveLabel.textContent = palette.name;

    // Update all Timetable grid blocks with real Soft Tinted styling
    document.querySelectorAll(".tt-block[data-slot-idx]").forEach((block) => {
      const idx = parseInt(block.getAttribute("data-slot-idx") || "0", 10);
      const hex = palette.colors[idx % palette.colors.length];
      const vars = computeSoftTintedVars(hex, themeMode);
      block.style.setProperty("--tt-bg", vars.bg);
      block.style.setProperty("--tt-border", vars.border);
      block.style.setProperty("--tt-bar", vars.bar);
      block.style.setProperty("--tt-title", vars.title);
      block.style.setProperty("--tt-sub", vars.sub);
    });

    // Sync Home ongoing course accent dot + progress bar
    if (phoneLiveDot) phoneLiveDot.style.background = palette.colors[0];
    if (phoneHeroProgressFill) phoneHeroProgressFill.style.background = palette.colors[0];

    // Sync Exams tab cards
    document.querySelectorAll(".exam-coloured[data-exam-idx]").forEach((card) => {
      const idx = parseInt(card.getAttribute("data-exam-idx") || "0", 10);
      card.style.setProperty("--exam-accent", palette.colors[idx % palette.colors.length]);
    });
  }

  refreshCoursePaletteFn = applyCoursePalette;

  bindSegmented("[data-course-palette]", "data-course-palette", (val) => {
    applyCoursePalette(val);
  });

  applyCoursePalette("usm_classic");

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
      { d: 28, lunar: "二十" }, { d: 29, lunar: "廿一" }, { d: 30, lunar: "廿二", today: true },
      { d: 31, lunar: "跨年", academic: true },
      { d: 1, lunar: "元旦", muted: true }, { d: 2, lunar: "廿五", muted: true }, { d: 3, lunar: "廿六", muted: true }
    ];

    const frag = document.createDocumentFragment();
    entries.forEach((cell) => {
      const node = document.createElement("div");
      node.className = "cal-cell";
      if (cell.muted) node.classList.add("is-muted");
      if (cell.today) node.classList.add("is-today");
      if (cell.academic) node.classList.add("is-academic");
      if (cell.festival) node.classList.add("is-festival");

      node.append(
        el("span", "cal-day", String(cell.d)),
        el("span", "cal-lunar", cell.lunar)
      );
      frag.appendChild(node);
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
    "bamboo-ink": {
      primary: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bam-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#11201c"/>
            <stop offset="38%" stop-color="#1f3831"/>
            <stop offset="74%" stop-color="#34564b"/>
            <stop offset="100%" stop-color="#537568"/>
          </linearGradient>
          <radialGradient id="bam-mist" cx="76%" cy="24%" r="54%">
            <stop offset="0%" stop-color="#f3efe4" stop-opacity="0.28"/>
            <stop offset="52%" stop-color="#d8e5dc" stop-opacity="0.10"/>
            <stop offset="100%" stop-color="#d8e5dc" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="url(#bam-bg)"/>
        <rect width="400" height="220" fill="url(#bam-mist)"/>
        <path d="M0 220 L0 164 C110 132 224 176 400 142 L400 220 Z" fill="#172c26" fill-opacity="0.56"/>
        <g stroke="#244038" stroke-opacity="0.52" stroke-width="3.5" fill="none">
          <path d="M236 220 L226 0"/><path d="M294 220 L304 0"/>
        </g>
        <g stroke="#0a1714" stroke-opacity="0.88" stroke-width="5.5" fill="none">
          <path d="M352 220 L364 0"/><path d="M324 220 L314 0" stroke-width="4" stroke-opacity="0.72"/>
        </g>
        <g fill="#081411" fill-opacity="0.82">
          <ellipse cx="342" cy="72" rx="18" ry="3.2" transform="rotate(-24 342 72)"/>
          <ellipse cx="372" cy="108" rx="16" ry="3" transform="rotate(28 372 108)"/>
          <ellipse cx="304" cy="128" rx="14" ry="2.6" transform="rotate(-32 304 128)"/>
          <ellipse cx="346" cy="148" rx="15" ry="2.8" transform="rotate(-18 346 148)"/>
        </g>
      </svg>`,
      alt: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="240" cy="160" rx="220" ry="32" fill="#ebe8dc" fill-opacity="0.14"/>
      </svg>`
    },
    "rainy-window": {
      primary: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="rn-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0a1120"/>
            <stop offset="38%" stop-color="#142038"/>
            <stop offset="72%" stop-color="#213250"/>
            <stop offset="100%" stop-color="#2f4466"/>
          </linearGradient>
          <radialGradient id="rn-b1" cx="76%" cy="62%" r="22%">
            <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.42"/>
            <stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="rn-b2" cx="88%" cy="44%" r="18%">
            <stop offset="0%" stop-color="#fb923c" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#fb923c" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="rn-b3" cx="62%" cy="74%" r="18%">
            <stop offset="0%" stop-color="#7dd3fc" stop-opacity="0.30"/>
            <stop offset="100%" stop-color="#7dd3fc" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="url(#rn-bg)"/>
        <rect width="400" height="220" fill="url(#rn-b1)"/>
        <rect width="400" height="220" fill="url(#rn-b2)"/>
        <rect width="400" height="220" fill="url(#rn-b3)"/>
        <path d="M0 220 L0 184 L62 184 L62 170 L122 170 L122 188 L234 188 L234 166 L300 166 L300 178 L342 178 L342 158 L400 158 L400 220 Z" fill="#070c18" fill-opacity="0.6"/>
        <g stroke="#cbd5e1" stroke-opacity="0.3" stroke-width="1.3" stroke-linecap="round">
          <line x1="76" y1="24" x2="72" y2="54"/><line x1="158" y1="68" x2="154" y2="96"/>
          <line x1="254" y1="30" x2="250" y2="62"/><line x1="336" y1="84" x2="332" y2="118"/>
          <line x1="366" y1="22" x2="362" y2="48"/>
        </g>
      </svg>`,
      alt: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <path d="M74 -10 Q140 100 28 230" stroke="#e0f2fe" stroke-opacity="0.08" stroke-width="24" fill="none"/>
        <path d="M276 -10 Q340 94 220 230" stroke="#bae6fd" stroke-opacity="0.07" stroke-width="16" fill="none"/>
      </svg>`
    },
    "autumn-maple": {
      primary: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="mp-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e1028"/>
            <stop offset="36%" stop-color="#471e34"/>
            <stop offset="70%" stop-color="#82362e"/>
            <stop offset="100%" stop-color="#b56035"/>
          </linearGradient>
          <radialGradient id="mp-glow" cx="68%" cy="78%" r="54%">
            <stop offset="0%" stop-color="#fde68a" stop-opacity="0.28"/>
            <stop offset="50%" stop-color="#fb923c" stop-opacity="0.14"/>
            <stop offset="100%" stop-color="#fb923c" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="url(#mp-bg)"/>
        <rect width="400" height="220" fill="url(#mp-glow)"/>
        <path d="M0 220 L0 180 Q144 158 288 176 T400 176 L400 220 Z" fill="#220e19" fill-opacity="0.72"/>
        <path d="M404 22 C344 34 296 58 248 80" stroke="#260f16" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <g fill-opacity="0.86">
          <circle cx="368" cy="30" r="18" fill="#7f1d1d"/><circle cx="336" cy="46" r="15" fill="#9a3412"/>
          <circle cx="300" cy="36" r="13" fill="#b91c1c"/><circle cx="272" cy="68" r="12" fill="#d97706"/>
          <circle cx="356" cy="84" r="14" fill="#c2410c"/>
        </g>
        <g fill="#f59e0b" fill-opacity="0.65">
          <ellipse cx="212" cy="112" rx="6" ry="3" transform="rotate(-24 212 112)"/>
          <ellipse cx="152" cy="144" rx="5.5" ry="2.8" transform="rotate(20 152 144)"/>
          <ellipse cx="294" cy="134" rx="5" ry="2.5" transform="rotate(-14 294 134)"/>
        </g>
      </svg>`,
      alt: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <circle cx="280" cy="170" r="110" fill="#fb923c" fill-opacity="0.16"/>
      </svg>`
    },
    "coastal-twilight": {
      primary: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="ct-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0b1228"/>
            <stop offset="34%" stop-color="#1a264c"/>
            <stop offset="62%" stop-color="#473a63"/>
            <stop offset="100%" stop-color="#a65e63"/>
          </linearGradient>
          <linearGradient id="ct-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2e3254"/>
            <stop offset="46%" stop-color="#15213d"/>
            <stop offset="100%" stop-color="#0a1224"/>
          </linearGradient>
        </defs>
        <rect width="400" height="128" fill="url(#ct-bg)"/>
        <circle cx="284" cy="124" r="96" fill="#fda4af" fill-opacity="0.24"/>
        <rect y="124" width="400" height="96" fill="url(#ct-sea)"/>
        <path d="M0 125 Q72 112 152 122 L288 124 Q344 114 400 122 L400 126 L0 126 Z" fill="#151c36"/>
        <g fill="#fffbeb" fill-opacity="0.88">
          <circle cx="72" cy="123" r="1.4"/><circle cx="96" cy="123" r="1.2"/>
          <circle cx="272" cy="123" r="1.4"/><circle cx="304" cy="123" r="1.3"/><circle cx="352" cy="123" r="1.2"/>
        </g>
        <g stroke="#fde68a" stroke-opacity="0.42" stroke-width="1.5" stroke-linecap="round">
          <line x1="274" y1="142" x2="314" y2="142"/><line x1="262" y1="160" x2="322" y2="160"/>
          <line x1="68" y1="150" x2="98" y2="150"/>
        </g>
        <path d="M0 220 L0 178 Q112 168 224 180 T400 174 L400 220 Z" fill="#070e1e" fill-opacity="0.88"/>
      </svg>`,
      alt: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <g fill="#e0e7ff" fill-opacity="0.72">
          <circle cx="64" cy="30" r="1.2"/><circle cx="176" cy="22" r="1.1"/><circle cx="318" cy="34" r="1.3"/>
        </g>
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
          <circle cx="330" cy="22" r="1.5"/>
        </g>
      </svg>`,
      alt: `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <circle cx="260" cy="76" r="120" fill="#2dd4bf" fill-opacity="0.24"/>
      </svg>`
    }
  };

  const WIDGET_MODES = {
    ongoing: {
      barBadge: "NOW · CPT113",
      barRight: "42m left",
      barTitle: "Programming Methodology",
      barSub: "10:00 – 12:00 · DK U · Lecture · Auto-Silence",
      barProgress: 65,
      glanceBadge: "NOW",
      scheduleBadge: "Ongoing · 4 today",
      rows: [
        { time: "08:00", code: "MAT181", title: "Calculus I", meta: "DK A · Tutorial", badge: "Done", color: "#94a3b8", past: true },
        { time: "10:00", code: "CPT113", title: "Programming Methodology", meta: "DK U · Lecture · Auto-Silence", badge: "NOW", badgeType: "now", color: "#1A73E8", now: true },
        { time: "14:00", code: "CST131", title: "Computer Organisation", meta: "Webex · Studio", badge: "ONLINE", badgeType: "online", color: "#E37400" },
        { time: "16:00", code: "LSP300", title: "Academic English", meta: "H24 · Seminar", badge: "1h", color: "#188038" }
      ]
    },
    tomorrow: {
      barBadge: "Tomorrow · Thu",
      barRight: "First class",
      barTitle: "CPT113 · Programming Lab",
      barSub: "08:00 – 10:00 · Lab 2 · Practical",
      barProgress: 0,
      glanceBadge: "Tomorrow",
      scheduleBadge: "Tomorrow · 4 classes",
      rows: [
        { time: "08:00", code: "CPT113", title: "Programming Lab", meta: "Lab 2 · Practical", badge: "First", color: "#1A73E8" },
        { time: "11:00", code: "MAT181", title: "Calculus I", meta: "DK A · Lecture", badge: "2h", color: "#188038" },
        { time: "14:00", code: "CMT221", title: "Database Systems", meta: "DK B · Lecture", badge: "2h", color: "#D93025" },
        { time: "16:00", code: "LSP300", title: "Writing Clinic", meta: "Webex · Online", badge: "ONLINE", badgeType: "online", color: "#5E35B1" }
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
        { time: "11 Feb", code: "CPT113", title: "Programming Methodology", meta: "DTSP Hall A · Main Sem · AG 70412", badge: "Seat 42", color: "#1A73E8", now: true },
        { time: "15 Feb", code: "MAT181", title: "Calculus I", meta: "DPU Zone B · Main Sem · AG 70412", badge: "Seat 118", color: "#188038" },
        { time: "18 Feb", code: "PSY101", title: "Introductory Psychology", meta: "DKSK 1 · Minor · Auto-Silence", badge: "Seat 19", color: "#E37400" }
      ]
    },
    festive: {
      barBadge: "农历新年 · Festive",
      barRight: "Holiday",
      barTitle: "新春快乐 · Happy Lunar New Year",
      barSub: "Public Holiday · No classes today · Auto-Silence paused",
      barProgress: 0,
      glanceBadge: "农历新年",
      scheduleBadge: "Festive Scene · Holiday",
      festiveBanner: {
        title: "新春快乐 · 丙午年",
        sub: "Public holiday active — reminders & Auto-Silence pause automatically."
      },
      rows: [
        { time: "Mon", code: "CPT113", title: "Classes resume · Programming", meta: "08:00 · DK U · Week 11", badge: "Next", color: "#fbbf24" },
        { time: "Mon", code: "MAT181", title: "Calculus I", meta: "10:00 · DK A · Lecture", badge: "2h", color: "#188038" }
      ]
    }
  };

  const widgetState = {
    backdrop: "scenic",
    theme: "bamboo-ink",
    surface: "solid",
    mode: "ongoing"
  };

  function namespaceSvgIds(svgMarkup, suffix) {
    return svgMarkup
      .replace(/id="([^"]+)"/g, `id="$1-${suffix}"`)
      .replace(/url\(#([^)]+)\)/g, `url(#$1-${suffix})`);
  }

  function renderWidgetArt() {
    const art = WIDGET_SVG_THEMES[widgetState.theme] || WIDGET_SVG_THEMES["bamboo-ink"];
    document.querySelectorAll("[data-aw-art]").forEach((node, idx) => {
      node.innerHTML = namespaceSvgIds(art.primary, `p${idx}`);
    });
    document.querySelectorAll("[data-aw-art-alt]").forEach((node, idx) => {
      node.innerHTML = namespaceSvgIds(art.alt, `a${idx}`);
    });
  }

  function renderWidgetContents() {
    const data = WIDGET_MODES[widgetState.mode] || WIDGET_MODES.ongoing;

    if (aw4x1Content) {
      aw4x1Content.textContent = "";
      const head = el("div", "aw-head");
      head.append(
        el("span", data.barProgress > 0 ? "aw-pill aw-pill-now" : "aw-pill", data.barBadge),
        el("span", "aw-pill", data.barRight)
      );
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
     LOCK-SCREEN WALLPAPER STUDIO & COMPARE SCHEDULES ("FREE TOGETHER")
     ========================================================================== */
  const lockscreenPhone = document.getElementById("lockscreen-phone");
  const lockscreenPoster = document.getElementById("lockscreen-poster");
  const wpExamToggle = document.getElementById("wp-exam-toggle");

  const wpState = {
    template: "scenic-glass",
    examMode: false
  };

  const WP_WEEKLY_ITEMS = [
    { code: "CPT113", time: "10:00 – 12:00", name: "Programming Methodology · DK U", color: "#1A73E8" },
    { code: "CST131", time: "14:00 – 16:00", name: "Computer Organisation · DK F", color: "#E37400" },
    { code: "LSP300", time: "16:00 – 17:00", name: "Academic English · H24", color: "#188038" }
  ];

  const WP_EXAM_ITEMS = [
    { code: "CPT113", time: "11 Feb · 09:00", name: "DTSP Hall A · Seat 42 · AG 70412", color: "#1A73E8" },
    { code: "MAT181", time: "15 Feb · 14:30", name: "DPU Zone B · Seat 118 · AG 70412", color: "#188038" },
    { code: "PSY101", time: "18 Feb · 09:00", name: "DKSK 1 · Seat 19 · Minor", color: "#E37400" }
  ];

  function renderWallpaperStudio() {
    if (!lockscreenPhone || !lockscreenPoster) return;
    lockscreenPhone.setAttribute("data-wp-template", wpState.template);
    lockscreenPhone.setAttribute("data-wp-exam", String(wpState.examMode));

    const items = wpState.examMode ? WP_EXAM_ITEMS : WP_WEEKLY_ITEMS;
    const headingTitle = wpState.examMode ? "Exam Week Poster" : "My Timetable · Sem 1";
    const headingSub = wpState.template === "editorial"
      ? "Editorial Poster"
      : wpState.template === "compact"
        ? "Compact Agenda"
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

  /* ==========================================================================
     2D SCENIC CANVAS ENGINE (4 New v1.10.0 Editorial Scenics + 2 Classics)
     ========================================================================== */
  let activeScenic = "bamboo-ink";

  function drawBambooInk(ctx, w, h, t) {
    const tau = (t / 6) * 2 * Math.PI;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#11201c");
    bg.addColorStop(0.36, "#1f3831");
    bg.addColorStop(0.72, "#34564b");
    bg.addColorStop(1, "#537568");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Warm rice-paper mist bloom
    const mistBloom = ctx.createRadialGradient(w * 0.76, h * 0.24, 2, w * 0.76, h * 0.24, Math.max(w * 0.6, h * 0.75));
    mistBloom.addColorStop(0, "rgba(243, 239, 228, 0.24)");
    mistBloom.addColorStop(0.5, "rgba(216, 229, 220, 0.09)");
    mistBloom.addColorStop(1, "rgba(216, 229, 220, 0)");
    ctx.fillStyle = mistBloom;
    ctx.fillRect(0, 0, w, h);

    // Soft distant ink-wash mountain ridge
    ctx.fillStyle = "rgba(23, 44, 38, 0.54)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.74);
    ctx.bezierCurveTo(w * 0.26, h * 0.60, w * 0.56, h * 0.78, w, h * 0.64);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    function drawStalk(baseX, leanPx, widthPx, color, nodeColor, sway, segs) {
      const pt = (r) => [baseX + leanPx * r + sway * r * r, h - (h * 1.04) * r];
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
      ctx.beginPath();
      ctx.moveTo(baseX, h + 2);
      for (let i = 1; i <= segs; i++) {
        const [x, y] = pt(i / segs);
        ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = nodeColor;
      ctx.lineWidth = Math.max(0.8, widthPx * 0.34);
      for (let i = 1; i < segs; i++) {
        const [x, y] = pt(i / segs);
        ctx.beginPath();
        ctx.moveTo(x - widthPx * 0.68, y);
        ctx.lineTo(x + widthPx * 0.68, y);
        ctx.stroke();

        if (i >= 2) {
          const dir = i % 2 === 0 ? -1 : 1;
          const leafLen = Math.min(22, widthPx * 6);
          ctx.fillStyle = color;
          [0.36, 0.82].forEach((a, li) => {
            const len = leafLen * (li === 0 ? 1 : 0.76);
            ctx.save();
            ctx.translate(x + dir * widthPx * 0.4, y);
            ctx.rotate(dir * a + sway * 0.015);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(len * 0.45 * dir, -len * 0.16, len * dir, -len * 0.04);
            ctx.quadraticCurveTo(len * 0.45 * dir, len * 0.16, 0, 0);
            ctx.fill();
            ctx.restore();
          });
        }
      }
    }

    const baseUnit = Math.max(1.8, Math.min(3.2, h * 0.025));
    const farSway = Math.sin(tau) * 2.5;
    const midSway = Math.sin(tau + 0.8) * 3.8;
    const nearSway = Math.sin(tau + 1.5) * 4.8;

    drawStalk(w * 0.60, -w * 0.03, baseUnit * 0.8, "rgba(40, 70, 62, 0.46)", "rgba(221, 231, 223, 0.20)", farSway, 4);
    drawStalk(w * 0.74, w * 0.02, baseUnit * 0.9, "rgba(23, 48, 42, 0.72)", "rgba(226, 235, 228, 0.28)", midSway, 5);

    // Valley mist ribbon
    ctx.fillStyle = "rgba(235, 232, 220, 0.12)";
    ctx.beginPath();
    ctx.ellipse(w * 0.58 + Math.sin(tau) * 10, h * 0.72, w * 0.58, h * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    drawStalk(w * 0.88, w * 0.03, baseUnit * 1.45, "rgba(10, 23, 20, 0.88)", "rgba(213, 228, 218, 0.34)", nearSway, 5);
  }

  function drawRainyWindow(ctx, w, h, t) {
    const tau = (t / 6) * 2 * Math.PI;
    const phase = (t / 5) % 1;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#0a1120");
    bg.addColorStop(0.34, "#142038");
    bg.addColorStop(0.70, "#213250");
    bg.addColorStop(1, "#2f4466");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Warm city bokeh orbs
    const bokeh = [
      [0.76, 0.62, 0.16, "251, 191, 36", 0.30],
      [0.86, 0.44, 0.13, "251, 146, 60", 0.25],
      [0.62, 0.72, 0.14, "254, 243, 199", 0.20],
      [0.90, 0.74, 0.14, "125, 211, 252", 0.24],
      [0.50, 0.56, 0.10, "245, 158, 11", 0.16]
    ];
    const shortSide = Math.min(w, h);
    bokeh.forEach(([fx, fy, rf, rgb, alpha], i) => {
      const cx = w * fx + Math.sin(tau + i * 1.1) * 2;
      const cy = h * fy + Math.cos(tau + i * 0.9) * 1.4;
      const r = Math.max(8, shortSide * rf * 1.45);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
      grad.addColorStop(0.58, `rgba(${rgb}, ${(alpha * 0.45).toFixed(2)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Distant skyline
    ctx.fillStyle = "rgba(7, 12, 24, 0.56)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.84);
    ctx.lineTo(w * 0.16, h * 0.84);
    ctx.lineTo(w * 0.16, h * 0.78);
    ctx.lineTo(w * 0.30, h * 0.78);
    ctx.lineTo(w * 0.30, h * 0.86);
    ctx.lineTo(w * 0.56, h * 0.86);
    ctx.lineTo(w * 0.56, h * 0.75);
    ctx.lineTo(w * 0.74, h * 0.75);
    ctx.lineTo(w * 0.74, h * 0.82);
    ctx.lineTo(w * 0.85, h * 0.82);
    ctx.lineTo(w * 0.85, h * 0.72);
    ctx.lineTo(w, h * 0.72);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Window glass sheen
    ctx.strokeStyle = "rgba(224, 242, 254, 0.075)";
    ctx.lineWidth = Math.max(8, h * 0.12);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(w * 0.22 + Math.sin(tau) * 4, -8);
    ctx.quadraticCurveTo(w * 0.36, h * 0.48, w * 0.10, h + 8);
    ctx.stroke();

    // Falling angled raindrop streaks + condensation beads
    const count = w < 140 ? 7 : 13;
    for (let i = 0; i < count; i++) {
      const bx = ((i * 37 + 11) % 92 + 4) / 100;
      const by = ((i * 29 + 7) % 100) / 100;
      const prog = (by + phase) % 1;
      const x = w * bx - prog * w * 0.04;
      const y = prog * (h + 22) - 11;
      const len = (w < 140 ? 8 : 13) + (i % 3) * 3;
      const dx = -len * 0.14;
      ctx.strokeStyle = i % 3 === 0 ? "rgba(203, 213, 225, 0.30)" : "rgba(203, 213, 225, 0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx, y + len);
      ctx.stroke();

      if (i % 2 === 0) {
        ctx.fillStyle = "rgba(224, 242, 254, 0.38)";
        ctx.beginPath();
        ctx.arc(x + dx, y + len, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawMapleLeaf(ctx, cx, cy, r, angle, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.58);
    ctx.lineTo(-r * 0.16, r * 0.26);
    ctx.lineTo(-r * 0.72, r * 0.40);
    ctx.lineTo(-r * 0.38, r * 0.06);
    ctx.lineTo(-r * 0.94, -r * 0.18);
    ctx.lineTo(-r * 0.34, -r * 0.22);
    ctx.lineTo(-r * 0.46, -r * 0.76);
    ctx.lineTo(-r * 0.14, -r * 0.42);
    ctx.lineTo(0, -r);
    ctx.lineTo(r * 0.14, -r * 0.42);
    ctx.lineTo(r * 0.46, -r * 0.76);
    ctx.lineTo(r * 0.34, -r * 0.22);
    ctx.lineTo(r * 0.94, -r * 0.18);
    ctx.lineTo(r * 0.38, r * 0.06);
    ctx.lineTo(r * 0.72, r * 0.40);
    ctx.lineTo(r * 0.16, r * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawAutumnMaple(ctx, w, h, t) {
    const tau = (t / 6) * 2 * Math.PI;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#1e1028");
    bg.addColorStop(0.35, "#471e34");
    bg.addColorStop(0.70, "#82362e");
    bg.addColorStop(1, "#b56035");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.68, h * 0.78, 2, w * 0.68, h * 0.78, Math.max(w * 0.62, h * 0.76));
    glow.addColorStop(0, "rgba(253, 230, 138, 0.25)");
    glow.addColorStop(0.48, "rgba(251, 146, 60, 0.12)");
    glow.addColorStop(1, "rgba(251, 146, 60, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Dusk hill
    ctx.fillStyle = "rgba(34, 14, 25, 0.72)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.82);
    ctx.quadraticCurveTo(w * 0.36, h * 0.72, w * 0.72, h * 0.80);
    ctx.quadraticCurveTo(w * 0.88, h * 0.76, w, h * 0.80);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Bough
    ctx.strokeStyle = "#260f16";
    ctx.lineWidth = Math.max(1.8, h * 0.024);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(w + 4, h * 0.10);
    ctx.bezierCurveTo(w * 0.86, h * 0.15, w * 0.74, h * 0.26, w * 0.62, h * 0.36);
    ctx.stroke();

    const unit = Math.min(w, h) * 0.12;
    const sway = Math.sin(tau) * 0.06;
    const clusters = [
      [0.92, 0.15, 1.2, 0.25, "rgba(127, 29, 29, 0.86)"],
      [0.83, 0.22, 1.05, -0.35, "rgba(154, 52, 18, 0.88)"],
      [0.74, 0.17, 0.92, 0.45, "rgba(185, 28, 28, 0.84)"],
      [0.67, 0.32, 0.86, -0.22, "rgba(217, 119, 6, 0.80)"],
      [0.89, 0.39, 0.95, 0.52, "rgba(194, 65, 12, 0.82)"]
    ];
    clusters.forEach(([fx, fy, sc, rot, col], i) => {
      drawMapleLeaf(ctx, w * fx, h * fy, unit * sc, rot + sway * (i % 2 === 0 ? 1 : -1), col);
    });

    const driftColors = ["rgba(220, 38, 38, 0.65)", "rgba(234, 88, 12, 0.55)", "rgba(245, 158, 11, 0.62)"];
    for (let i = 0; i < 6; i++) {
      const bx = 0.22 + ((i * 31 + 13) % 68) / 100;
      const by = 0.20 + ((i * 29 + 9) % 64) / 100;
      const px = w * (bx + Math.sin(tau + i * 1.3) * 0.04);
      const py = h * (by + Math.cos(tau + i * 1.1) * 0.035);
      drawMapleLeaf(ctx, px, py, Math.max(3.2, unit * 0.38), i * 0.8 + Math.sin(tau + i) * 0.35, driftColors[i % driftColors.length]);
    }
  }

  function drawCoastalTwilight(ctx, w, h, t) {
    const tau = (t / 6) * 2 * Math.PI;
    const horizonY = h * 0.56;

    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, "#0b1228");
    sky.addColorStop(0.36, "#1a264c");
    sky.addColorStop(0.66, "#473a63");
    sky.addColorStop(1, "#a65e63");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizonY + 1);

    // Muted-coral horizon glow
    const glow = ctx.createRadialGradient(w * 0.70, horizonY, 2, w * 0.70, horizonY, Math.max(w * 0.58, h * 0.62));
    glow.addColorStop(0, "rgba(253, 164, 175, 0.32)");
    glow.addColorStop(0.45, "rgba(253, 186, 116, 0.14)");
    glow.addColorStop(1, "rgba(253, 186, 116, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Stars
    for (let i = 0; i < 8; i++) {
      const sx = w * (0.08 + ((i * 41 + 13) % 84) / 100);
      const sy = h * (0.08 + ((i * 23 + 9) % 30) / 100);
      const tw = 0.55 + 0.45 * Math.sin(tau * 2 + i * 1.6);
      ctx.fillStyle = `rgba(224, 231, 255, ${(0.76 * tw).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sea base
    const sea = ctx.createLinearGradient(0, horizonY, 0, h);
    sea.addColorStop(0, "#2e3254");
    sea.addColorStop(0.45, "#15213d");
    sea.addColorStop(1, "#0a1224");
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Headland silhouette
    ctx.fillStyle = "rgba(21, 28, 54, 0.84)";
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 1);
    ctx.lineTo(0, horizonY - h * 0.03);
    ctx.quadraticCurveTo(w * 0.18, horizonY - h * 0.06, w * 0.38, horizonY - h * 0.015);
    ctx.lineTo(w * 0.72, horizonY - h * 0.012);
    ctx.quadraticCurveTo(w * 0.86, horizonY - h * 0.045, w, horizonY - h * 0.02);
    ctx.lineTo(w, horizonY + 1);
    ctx.closePath();
    ctx.fill();

    // Horizon warm shoreline lights + gentle water reflections
    [0.18, 0.24, 0.68, 0.74, 0.82, 0.88].forEach((fx) => {
      ctx.fillStyle = "rgba(255, 251, 235, 0.88)";
      ctx.beginPath();
      ctx.arc(w * fx, horizonY - 1, 1.1, 0, Math.PI * 2);
      ctx.fill();
    });

    for (let i = 0; i < 6; i++) {
      const depth = (i + 1) / 7;
      const sy = horizonY + (h - horizonY) * (0.10 + depth * 0.66);
      const ax = i % 3 === 0 ? 0.21 : 0.74;
      const sway = Math.sin(tau + i * 1.15) * 3.5;
      const half = w * (0.03 + depth * 0.05);
      ctx.strokeStyle = i % 2 === 0
        ? `rgba(253, 230, 138, ${(0.40 - depth * 0.20).toFixed(2)})`
        : `rgba(253, 164, 175, ${(0.38 - depth * 0.18).toFixed(2)})`;
      ctx.lineWidth = 1.25;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(w * ax - half + sway, sy);
      ctx.lineTo(w * ax + half + sway, sy);
      ctx.stroke();
    }

    // Near dark sea swell
    ctx.fillStyle = "rgba(7, 14, 30, 0.88)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, horizonY + (h - horizonY) * 0.68);
    ctx.quadraticCurveTo(w * 0.34, horizonY + (h - horizonY) * 0.60 + Math.sin(tau) * 3, w * 0.68, horizonY + (h - horizonY) * 0.72);
    ctx.quadraticCurveTo(w * 0.86, horizonY + (h - horizonY) * 0.76 - Math.sin(tau) * 3, w, horizonY + (h - horizonY) * 0.66);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  function drawAurora(ctx, w, h, t) {
    const tau = (t / 8) * 2 * Math.PI;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#05111d");
    sky.addColorStop(0.55, "#0b2435");
    sky.addColorStop(1, "#103748");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 10; i++) {
      const sx = w * (0.07 + ((i * 23) % 86) / 100);
      const sy = h * (0.10 + ((i * 19) % 42) / 100);
      const a = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(tau * 2 + i));
      ctx.fillStyle = `rgba(226, 232, 240, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1, 0, Math.PI * 2);
      ctx.fill();
    }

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

    ctx.fillStyle = "rgba(255, 255, 255, 0.76)";
    for (let i = 0; i < 12; i++) {
      const speed = i % 2 === 0 ? 1 : 2;
      const fx = (((i * 0.19) + Math.sin(tau + i * 1.1) * 0.03) % 1 + 1) % 1 * w;
      const fy = (((i * 0.27) + p * speed) % 1) * (h + 8) - 4;
      ctx.beginPath();
      ctx.arc(fx, fy, 1.1 + (i % 3) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const RENDERERS = {
    "bamboo-ink": drawBambooInk,
    "rainy-window": drawRainyWindow,
    "autumn-maple": drawAutumnMaple,
    "coastal-twilight": drawCoastalTwilight,
    aurora: drawAurora,
    "snow-peak": drawSnowPeak
  };

  const SCENIC_DISPLAY_NAMES = {
    "bamboo-ink": "Bamboo Ink",
    "rainy-window": "Rainy Window",
    "autumn-maple": "Autumn Maple",
    "coastal-twilight": "Coastal Twilight",
    aurora: "Aurora Borealis",
    "snow-peak": "Snow Mountain"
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
  const harmonySwatch = document.getElementById("harmony-swatch");
  const harmonyValue = document.getElementById("harmony-value");

  function selectScenicTheme(name, cardEl) {
    if (!RENDERERS[name]) return;
    activeScenic = name;
    scenicCards.forEach((card) => {
      const isMatch = card.getAttribute("data-scenic") === name;
      card.classList.toggle("is-active", isMatch);
      card.setAttribute("aria-pressed", String(isMatch));
      const pill = card.querySelector(".scenic-pill-mini");
      if (pill) pill.textContent = isMatch ? "Active" : "Preview";
    });

    if (cardEl && harmonySwatch && harmonyValue) {
      const hex = cardEl.getAttribute("data-harmony") || "#4A7C6E";
      const tone = cardEl.getAttribute("data-harmony-name") || "Harmonised";
      const label = SCENIC_DISPLAY_NAMES[name] || name;
      harmonySwatch.style.background = hex;
      harmonyValue.textContent = `${label} → ${hex} (${tone})`;
    }

    if (reducedMotion) renderScenicFrame(0);
  }

  scenicCards.forEach((card) => {
    card.addEventListener("click", () => {
      selectScenicTheme(card.getAttribute("data-scenic"), card);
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
      const renderer = RENDERERS[activeScenic] || drawBambooInk;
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
    const tag = data.tagName || "v1.10.0";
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

    // 3. Final safety net so the download CTA always points to SmartTym.apk
    if (!current && downloadCta) {
      downloadCta.setAttribute("href", FALLBACK_APK_URL);
    }
  }

  loadLatestRelease();
})();
