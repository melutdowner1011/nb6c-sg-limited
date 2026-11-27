/* ==========================================================================
   MAZDA ROADSTER NB6C SG Limited — Interactive & Real Gear-Ratio Meter JS
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const soundSystem = createSoundSystem();
  initSoundIntro(soundSystem);
  initMobileDrawer();
  initScrollEngine();
  initScrollRevealAndCounters();
  initGearRatioMeter(soundSystem);
  initModeSwitcher();
  initAnatomyHotspots();
  initCompareSlider();
  initStickyStory();
  initArchiveAndLightbox();
});

/* --------------------------------------------------------------------------
   0. サウンド体験エントランス（1タップで BGM P2-B ＆ メーター音響を解禁）
   -------------------------------------------------------------------------- */
function initSoundIntro(soundSystem) {
  const intro = document.getElementById("soundIntro");
  const btnSound = document.getElementById("enterWithSound");
  const btnSilent = document.getElementById("enterSilent");
  if (!intro) return;

  document.body.style.overflow = "hidden";

  const closeIntro = (withSound) => {
    intro.classList.add("is-hidden");
    document.body.style.overflow = "";
    if (withSound) {
      soundSystem.unlockAll();
      soundSystem.startBgm();
    } else {
      soundSystem.setEngineMuted(false);
    }
    window.setTimeout(() => {
      intro.setAttribute("aria-hidden", "true");
    }, 700);
  };

  btnSound?.addEventListener("click", () => closeIntro(true));
  btnSilent?.addEventListener("click", () => closeIntro(false));
}

/* --------------------------------------------------------------------------
   1. スマホ専用ドロワー
   -------------------------------------------------------------------------- */
function initMobileDrawer() {
  const toggle = document.getElementById("menuToggle");
  const drawer = document.getElementById("mobileDrawer");
  const links = document.querySelectorAll(".mobile-nav-link");
  if (!toggle || !drawer) return;

  const setOpen = (open) => {
    toggle.classList.toggle("is-open", open);
    drawer.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    drawer.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
  };

  toggle.addEventListener("click", () => setOpen(!drawer.classList.contains("is-open")));
  links.forEach((l) => l.addEventListener("click", () => setOpen(false)));
}

/* --------------------------------------------------------------------------
   2. スクロールエンジン（視差・スケール展開・進捗ライン）
   -------------------------------------------------------------------------- */
function initScrollEngine() {
  const header = document.getElementById("siteHeader");
  const progress = document.getElementById("scrollProgress");
  const heroMedia = document.getElementById("heroMedia");
  const heroContent = document.getElementById("heroContent");
  const zoomTargets = Array.from(document.querySelectorAll("[data-scroll-zoom]"));
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  let ticking = false;

  const update = () => {
    ticking = false;
    const scrollY = window.scrollY;
    const vh = window.innerHeight;
    const maxScroll = document.documentElement.scrollHeight - vh;
    const ratio = maxScroll > 0 ? Math.min(scrollY / maxScroll, 1) : 0;

    progress.style.width = `${ratio * 100}%`;
    header.classList.toggle("is-scrolled", scrollY > 32);

    if (heroMedia && scrollY < vh * 1.25) {
      const p = Math.min(scrollY / vh, 1);
      heroMedia.style.transform = `translate3d(0, ${(scrollY * 0.24).toFixed(1)}px, 0) scale(${(1 + p * 0.1).toFixed(4)})`;
      heroMedia.style.opacity = Math.max(0.22, 1 - p * 0.72).toFixed(3);
      if (heroContent) {
        heroContent.style.transform = `translate3d(0, ${(-scrollY * 0.14).toFixed(1)}px, 0)`;
        heroContent.style.opacity = Math.max(0, 1 - p * 1.25).toFixed(3);
      }
    }

    const minScale = window.innerWidth < 680 ? 0.96 : 0.93;
    for (const el of zoomTargets) {
      const rect = el.getBoundingClientRect();
      const enterProgress = Math.max(0, Math.min(1, (vh - rect.top) / (vh * 0.78)));
      const eased = 1 - Math.pow(1 - enterProgress, 2.4);
      el.style.transform = `scale(${(minScale + (1 - minScale) * eased).toFixed(4)})`;
    }

    const marker = scrollY + vh * 0.35;
    let currentId = "";
    for (const sec of sections) {
      if (sec.offsetTop <= marker) currentId = `#${sec.id}`;
    }
    navLinks.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === currentId);
    });
  };

  const requestUpdate = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate, { passive: true });
  update();
}

/* --------------------------------------------------------------------------
   3. スクロールリビール & カウントアップ
   -------------------------------------------------------------------------- */
function initScrollRevealAndCounters() {
  const revealEls = document.querySelectorAll(".reveal");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        entry.target.querySelectorAll(".count-up").forEach((numEl) => {
          if (numEl.dataset.counted) return;
          numEl.dataset.counted = "1";
          animateCounter(numEl, Number(numEl.dataset.target));
        });
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.1 }
  );
  revealEls.forEach((el) => observer.observe(el));
}

function animateCounter(el, target) {
  const duration = 1100;
  const start = performance.now();
  const tick = (now) => {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * eased).toLocaleString("ja-JP");
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* --------------------------------------------------------------------------
   4A. 統合オーディオエンジン
       - BGM：Suno 採用曲 P2-B (audio/bgm-p2b.mp3)
       - エンジン音：実車 NB ロードスター加速マスター音源 (audio/nb6c-run.mp3)
         （キー始動 → 実車 NB 5速 6,500rpm シフト加速 + MTシフト音 → 減速フェードアウト）
       - オーディオ実再生時刻 (currentTime) をメーター針へ直接同期し、音ズレゼロを実現
   -------------------------------------------------------------------------- */
function createSoundSystem() {
  const BGM_SRC = "audio/bgm-p2b.mp3";
  const ENGINE_SRC = "audio/nb6c-run.mp3?v=6";
  const BGM_TARGET_VOL = 0.40;
  const ENGINE_TARGET_VOL = 0.88;

  const bgmToggle = document.getElementById("bgmToggle");
  const bgmLabel = bgmToggle?.querySelector(".bgm-label");
  const engineMuteBtn = document.getElementById("engineMuteBtn");

  // BGM プレイヤー（file:// でも http:// でも 100% 確実に再生・滑らかフェード）
  const bgmEl = new Audio(BGM_SRC);
  bgmEl.loop = true;
  bgmEl.preload = "auto";
  bgmEl.volume = 0;

  // 実車 NB マスターエンジン音プレイヤー
  const engineEl = new Audio(ENGINE_SRC);
  engineEl.loop = false;
  engineEl.preload = "auto";
  engineEl.volume = 0;

  let bgmUserOn = false;
  let bgmDucked = false;
  let bgmFadeRaf = null;
  let bgmCurrentVol = 0;

  let engineMuted = false;
  let engineUnlocked = false;
  let engineFadeRaf = null;
  let engineCurrentVol = 0;

  function rampBgmVolume(targetVol, durationMs, onDone) {
    if (bgmFadeRaf) cancelAnimationFrame(bgmFadeRaf);
    const startVol = bgmCurrentVol;
    const startTs = performance.now();
    const dur = Math.max(60, durationMs);

    const step = (now) => {
      const p = Math.min(1, (now - startTs) / dur);
      const eased = 1 - Math.pow(1 - p, 2.2);
      bgmCurrentVol = startVol + (targetVol - startVol) * eased;
      bgmEl.volume = Math.max(0, Math.min(1, bgmCurrentVol));
      if (p < 1) {
        bgmFadeRaf = requestAnimationFrame(step);
      } else {
        bgmFadeRaf = null;
        if (onDone) onDone();
      }
    };
    bgmFadeRaf = requestAnimationFrame(step);
  }

  function rampEngineVolume(targetVol, durationMs, onDone) {
    if (engineFadeRaf) cancelAnimationFrame(engineFadeRaf);
    const startVol = engineCurrentVol;
    const startTs = performance.now();
    const dur = Math.max(50, durationMs);

    const step = (now) => {
      const p = Math.min(1, (now - startTs) / dur);
      const eased = 1 - Math.pow(1 - p, 2.0);
      engineCurrentVol = startVol + (targetVol - startVol) * eased;
      engineEl.volume = Math.max(0, Math.min(1, engineCurrentVol));
      if (p < 1) {
        engineFadeRaf = requestAnimationFrame(step);
      } else {
        engineFadeRaf = null;
        if (onDone) onDone();
      }
    };
    engineFadeRaf = requestAnimationFrame(step);
  }

  function updateBgmUi() {
    if (!bgmToggle) return;
    bgmToggle.classList.toggle("is-playing", bgmUserOn && !bgmDucked);
    bgmToggle.classList.toggle("is-ducked", bgmUserOn && bgmDucked);
    bgmToggle.setAttribute("aria-pressed", String(bgmUserOn));
    if (bgmLabel) {
      if (!bgmUserOn) bgmLabel.textContent = "SOUND OFF";
      else if (bgmDucked) bgmLabel.textContent = "BGM FADE";
      else bgmLabel.textContent = "SOUND ON";
    }
  }

  function updateEngineMuteUi() {
    if (!engineMuteBtn) return;
    engineMuteBtn.classList.toggle("is-muted", engineMuted);
    engineMuteBtn.setAttribute("aria-pressed", String(engineMuted));
    engineMuteBtn.textContent = engineMuted ? "Sound Off" : "Sound On";
  }

  // 初回ユーザー操作でモバイルブラウザの自動再生ロックを事前解除
  function unlockAll() {
    if (engineUnlocked) return;
    engineUnlocked = true;
    const prevVol = engineEl.volume;
    engineEl.volume = 0;
    engineEl.play().then(() => {
      engineEl.pause();
      engineEl.currentTime = 0;
      engineEl.volume = prevVol;
    }).catch(() => {
      engineUnlocked = false;
      engineEl.volume = prevVol;
    });
  }

  function startBgm() {
    bgmUserOn = true;
    bgmEl.play().then(() => {
      if (!bgmDucked) rampBgmVolume(BGM_TARGET_VOL, 1200);
      updateBgmUi();
    }).catch(() => {
      updateBgmUi();
    });
    updateBgmUi();
  }

  function stopBgm() {
    bgmUserOn = false;
    updateBgmUi();
    rampBgmVolume(0, 500, () => {
      if (!bgmUserOn) bgmEl.pause();
    });
  }

  function restoreBgm(durationMs = 2000) {
    if (bgmUserOn && bgmDucked) {
      bgmDucked = false;
      rampBgmVolume(BGM_TARGET_VOL, durationMs);
      updateBgmUi();
    }
  }

  function startEngineRun() {
    if (engineMuted) return;

    // BGM を約 1.0 秒かけて完全にフェードアウト
    if (bgmUserOn) {
      bgmDucked = true;
      rampBgmVolume(0, 1000);
      updateBgmUi();
    }

    if (engineFadeRaf) {
      cancelAnimationFrame(engineFadeRaf);
      engineFadeRaf = null;
    }
    engineEl.pause();
    try { engineEl.currentTime = 0; } catch (_) {}
    engineCurrentVol = 0;
    engineEl.volume = 0;

    engineEl.play().then(() => {
      rampEngineVolume(ENGINE_TARGET_VOL, 380);
    }).catch(() => {
      // 未許可環境でブロックされた場合は無音で針のみ進行
    });
  }

  function stopEngineRun({ fadeMs = 420 } = {}) {
    restoreBgm(1500);
    if (engineEl.paused) {
      engineCurrentVol = 0;
      engineEl.volume = 0;
      return;
    }
    rampEngineVolume(0, fadeMs, () => {
      engineEl.pause();
      try { engineEl.currentTime = 0; } catch (_) {}
    });
  }

  function setEngineMuted(muted) {
    engineMuted = Boolean(muted);
    updateEngineMuteUi();
    if (engineMuted) {
      stopEngineRun({ fadeMs: 220 });
    }
  }

  function getEngineTime() {
    if (engineMuted || engineEl.paused || engineEl.ended) return null;
    if (engineEl.currentTime > 0.02) return engineEl.currentTime;
    return null;
  }

  if (bgmToggle) {
    bgmToggle.addEventListener("click", () => {
      unlockAll();
      if (bgmUserOn) stopBgm();
      else startBgm();
    });
  }

  if (engineMuteBtn) {
    engineMuteBtn.addEventListener("click", () => {
      unlockAll();
      setEngineMuted(!engineMuted);
    });
  }

  return {
    unlockAll,
    startBgm,
    stopBgm,
    restoreBgm,
    startEngineRun,
    stopEngineRun,
    setEngineMuted,
    getEngineTime,
  };
}

/* --------------------------------------------------------------------------
   4B. NB6C 実車 5MT ギア比（6,500rpmシフト）× 実車NB音源完全同期メーター
       - audio/nb6c-run.mp3 のタイムラインと 0.01 秒単位で一致
       - 100km/h を境に昼の白文字盤から夜の黒×アンバー透過照明へ自動切替
       - 180km/h → 110km/h 減速＆音フェード → 無音で 0km/h へ帰還（ダウンシフトなし）
   -------------------------------------------------------------------------- */
function initGearRatioMeter(soundSystem) {
  const section = document.getElementById("cluster");
  const svg = document.getElementById("nbNeedlesSvg");
  const stage = document.getElementById("clusterStage");
  const viewport = document.getElementById("meterViewport");
  const glare = document.getElementById("meterGlare");
  const lightLinks = document.querySelectorAll(".light-link");
  const autoAccelBtn = document.getElementById("autoAccelBtn");
  const readoutGear = document.getElementById("readoutGear");
  const shiftLamp = document.getElementById("shiftLamp");

  if (!svg || !stage || !section) return;

  // NB6C 5MT 実車ギア比テーブル
  const FINAL_RATIO = 4.300;
  const TIRE_CIRC_M = Math.PI * 0.576; // 1.809557 m (195/50R15)
  const SHIFT_RPM = 6500;
  const NIGHT_THRESHOLD_KMH = 100;
  const GEARS = [
    { gear: 1, label: "1ST", ratio: 3.136 },
    { gear: 2, label: "2ND", ratio: 1.888 },
    { gear: 3, label: "3RD", ratio: 1.330 },
    { gear: 4, label: "4TH", ratio: 1.000 },
    { gear: 5, label: "5TH", ratio: 0.814 },
  ];

  const rpmFromSpeed = (kmh, ratio) => (kmh * ratio * FINAL_RATIO) / (TIRE_CIRC_M * 0.06);

  function setIllumination(mode) {
    if (stage.dataset.illumination === mode) return;
    stage.dataset.illumination = mode;
    lightLinks.forEach((b) => {
      const active = b.dataset.illumination === mode;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
  }

  // --- SVG 立体針の構築 ---
  const SVG_NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, parent = null) => {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
    if (parent) parent.appendChild(node);
    return node;
  };

  const defs = el("defs", {}, svg);

  const dayGrad = el("linearGradient", { id: "dayNeedleGrad", x1: "0%", y1: "0%", x2: "100%", y2: "0%" }, defs);
  el("stop", { offset: "0%", "stop-color": "#9b1130" }, dayGrad);
  el("stop", { offset: "45%", "stop-color": "#e3264c" }, dayGrad);
  el("stop", { offset: "100%", "stop-color": "#b01536" }, dayGrad);

  const nightGrad = el("linearGradient", { id: "nightNeedleGrad", x1: "0%", y1: "0%", x2: "100%", y2: "0%" }, defs);
  el("stop", { offset: "0%", "stop-color": "#ff3b00" }, nightGrad);
  el("stop", { offset: "50%", "stop-color": "#ff9138" }, nightGrad);
  el("stop", { offset: "100%", "stop-color": "#ff4500" }, nightGrad);

  const capGrad = el("radialGradient", { id: "capGrad", cx: "38%", cy: "32%", r: "65%" }, defs);
  el("stop", { offset: "0%", "stop-color": "#383c40" }, capGrad);
  el("stop", { offset: "55%", "stop-color": "#181a1c" }, capGrad);
  el("stop", { offset: "100%", "stop-color": "#0b0c0d" }, capGrad);

  const shadowFilter = el("filter", { id: "needleShadow", x: "-30%", y: "-30%", width: "160%", height: "160%" }, defs);
  el("feGaussianBlur", { in: "SourceAlpha", stdDeviation: "4.5" }, shadowFilter);
  el("feOffset", { dx: "3", dy: "6" }, shadowFilter);

  const nightGlow = el("filter", { id: "nightNeedleGlow", x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs);
  el("feGaussianBlur", { stdDeviation: "5.5", result: "glow" }, nightGlow);
  const mg = el("feMerge", {}, nightGlow);
  el("feMergeNode", { in: "glow" }, mg);
  el("feMergeNode", { in: "SourceGraphic" }, mg);

  const createNeedle = ({ cx, cy, len, tail, baseW, tipW, capR }) => {
    const group = el("g", {}, svg);
    const pivot = el("g", { transform: `rotate(0 ${cx} ${cy})` }, group);
    const pts = `${cx - baseW / 2},${cy + tail} ${cx + baseW / 2},${cy + tail} ${cx + tipW / 2},${cy - len} ${cx - tipW / 2},${cy - len}`;
    const hiPts = `${cx - 0.8},${cy + tail * 0.7} ${cx + 1.2},${cy + tail * 0.7} ${cx + 0.6},${cy - len + 4} ${cx - 0.5},${cy - len + 4}`;
    el("polygon", { points: pts, fill: "#000000", filter: "url(#needleShadow)", class: "needle-shadow" }, pivot);
    el("polygon", { points: pts, class: "needle-main" }, pivot);
    el("polygon", { points: hiPts, class: "needle-highlight" }, pivot);
    el("circle", { cx, cy, r: capR, fill: "url(#capGrad)", stroke: "rgba(255,255,255,0.12)", "stroke-width": "1.2" }, group);
    return pivot;
  };

  const tachNeedle  = createNeedle({ cx: 417,  cy: 398, len: 164, tail: 34, baseW: 11,  tipW: 2.8, capR: 31 });
  const spdNeedle   = createNeedle({ cx: 971,  cy: 398, len: 164, tail: 34, baseW: 11,  tipW: 2.8, capR: 31 });
  const oilNeedle   = createNeedle({ cx: 696,  cy: 278, len: 68,  tail: 14, baseW: 6.4, tipW: 2.0, capR: 22 });
  const fuelNeedle  = createNeedle({ cx: 124,  cy: 526, len: 62,  tail: 12, baseW: 6.0, tipW: 1.9, capR: 22 });
  const waterNeedle = createNeedle({ cx: 1265, cy: 526, len: 62,  tail: 12, baseW: 6.0, tipW: 1.9, capR: 22 });

  fuelNeedle.setAttribute("transform", "rotate(26 124 526)");
  waterNeedle.setAttribute("transform", "rotate(-4 1265 526)");

  const TACH_START = -127, TACH_END = 127; // 0 〜 8,000 r/min
  const SPD_START  = -130, SPD_END  = 130; // 0 〜 180 km/h

  function renderTelemetry(state) {
    const rpm = Math.max(0, Math.min(8000, state.rpm));
    const spd = Math.max(0, Math.min(180, state.speed));

    const tachDeg = TACH_START + (rpm / 8000) * (TACH_END - TACH_START);
    const spdDeg  = SPD_START  + (spd / 180)  * (SPD_END  - SPD_START);
    const oilDeg  = -22 + (rpm / 8000) * 58;

    tachNeedle.setAttribute("transform", `rotate(${tachDeg.toFixed(2)} 417 398)`);
    spdNeedle.setAttribute("transform", `rotate(${spdDeg.toFixed(2)} 971 398)`);
    oilNeedle.setAttribute("transform", `rotate(${oilDeg.toFixed(2)} 696 278)`);

    if (readoutGear) readoutGear.textContent = state.gearLabel || "N";
    if (shiftLamp) shiftLamp.classList.toggle("is-lit", Boolean(state.nearShift));
  }

  // audio/nb6c-run.mp3 (v2: 全ギア完全無加工・実車NB生波形) と 0.01 秒単位で同期するタイムライン
  const IGNITION_SEC = 1.55;
  const ACCEL_TIMELINE = [
    { t0: 0.00, t1: 2.90, gear: 1, v0: 0,     v1: 52.3,  shift: false },
    { t0: 2.90, t1: 3.30, gear: 1, v0: 52.3,  v1: 52.3,  shift: true, nextGear: 2 },
    { t0: 3.30, t1: 6.50, gear: 2, v0: 52.3,  v1: 86.9,  shift: false },
    { t0: 6.50, t1: 6.90, gear: 2, v0: 86.9,  v1: 86.9,  shift: true, nextGear: 3 },
    { t0: 6.90, t1: 10.00, gear: 3, v0: 86.9, v1: 123.4, shift: false },
    { t0: 10.00, t1: 10.40, gear: 3, v0: 123.4, v1: 123.4, shift: true, nextGear: 4 },
    { t0: 10.40, t1: 13.15, gear: 4, v0: 123.4, v1: 164.1, shift: false },
    { t0: 13.15, t1: 13.55, gear: 4, v0: 164.1, v1: 164.1, shift: true, nextGear: 5 },
    { t0: 13.55, t1: 15.55, gear: 5, v0: 164.1, v1: 180.0, shift: false },
  ];
  const TOTAL_DRIVE_SEC = 15.55; // 1.55 + 15.55 = 17.10s で 180km/h 到達
  const DECEL_TO_ZERO_SEC = 5.20; // 180 → 0km/h を一定の自然な減速度で1本のカーブのまま減速（前半3秒で音フェード＆BGM復帰）

  let autoAnimId = null;
  let hasPlayedInView = false;
  let manualIllumOverride = false;

  function stopAutoAccel({ resetDial = false } = {}) {
    if (autoAnimId) {
      cancelAnimationFrame(autoAnimId);
      autoAnimId = null;
    }
    autoAccelBtn.classList.remove("is-running");
    autoAccelBtn.textContent = "↻ Replay";
    soundSystem.stopEngineRun({ fadeMs: 420 });

    if (resetDial) {
      manualIllumOverride = false;
      setIllumination("day");
      renderTelemetry({ gearLabel: "N", rpm: 0, speed: 0, nearShift: false });
    }
  }

  function startAutoAccel() {
    if (autoAnimId) {
      cancelAnimationFrame(autoAnimId);
      autoAnimId = null;
    }

    manualIllumOverride = false;
    setIllumination("day");

    autoAccelBtn.classList.add("is-running");
    autoAccelBtn.textContent = "■ Stop";
    soundSystem.startEngineRun();

    const startTs = performance.now();
    let lastElapsed = 0;
    let decelBaseTs = null;
    let triggeredNight = false;
    let triggeredBgmRestore = false;
    let engineStopped = false;

    const frame = (now) => {
      // 180km/h までは実音声時刻 (currentTime) に完全同期し、減速開始後は時計で途切れなく 0km/h まで1本のカーブで進行
      let elapsed;
      if (decelBaseTs !== null) {
        elapsed = IGNITION_SEC + TOTAL_DRIVE_SEC + (now - decelBaseTs) / 1000;
      } else {
        const audioT = soundSystem.getEngineTime();
        const wallT = (now - startTs) / 1000;
        elapsed = audioT !== null ? audioT : wallT;
        if (elapsed < lastElapsed && lastElapsed - elapsed < 0.15) {
          elapsed = lastElapsed;
        }
        lastElapsed = elapsed;
      }

      // 1. キー始動フェーズ（0.00 〜 1.55s：セル → 初爆 2,150rpm → アイドル落ち着き → 1速へ）
      if (elapsed < IGNITION_SEC) {
        let rpm = 0;
        if (elapsed < 0.72) {
          rpm = 200 + Math.sin(elapsed * 44) * 90;
        } else if (elapsed < 1.08) {
          const u = (elapsed - 0.72) / 0.36;
          rpm = 300 + (1 - Math.pow(1 - u, 2)) * 1850;
        } else {
          const u = (elapsed - 1.08) / (IGNITION_SEC - 1.08);
          rpm = 2150 - u * 1050;
        }
        renderTelemetry({ gearLabel: elapsed >= 1.24 ? "1ST" : "N", rpm, speed: 0, nearShift: false });
        autoAnimId = requestAnimationFrame(frame);
        return;
      }

      const sec = elapsed - IGNITION_SEC;

      // 3. 180 km/h 到達後：アクセルオフのまま同じ減速度で 0km/h・0rpm まで1本の連続カーブで減速（ダウンシフトなし）
      if (sec >= TOTAL_DRIVE_SEC) {
        if (decelBaseTs === null) {
          decelBaseTs = now - (sec - TOTAL_DRIVE_SEC) * 1000;
        }
        const decelSec = Math.max(0, (now - decelBaseTs) / 1000);
        const finalG = GEARS[4];

        if (decelSec >= DECEL_TO_ZERO_SEC) {
          if (!engineStopped) {
            engineStopped = true;
            soundSystem.stopEngineRun({ fadeMs: 180 });
          }
          renderTelemetry({ gearLabel: "N", rpm: 0, speed: 0, nearShift: false });
          autoAnimId = null;
          autoAccelBtn.classList.remove("is-running");
          autoAccelBtn.textContent = "↻ Replay";
          return;
        }

        const u = decelSec / DECEL_TO_ZERO_SEC;
        // 180 → 0 km/h まで段差ゼロの連続減速カーブ（前半3秒で音フェードアウト＋BGM復帰、後半はそのまま無音で0へ）
        const remain = Math.pow(1 - u, 1.22);
        const v = 180 * remain;
        const rpm = rpmFromSpeed(v, finalG.ratio);

        if (!triggeredBgmRestore && decelSec >= 1.25) {
          triggeredBgmRestore = true;
          soundSystem.restoreBgm(2200);
        }
        if (!engineStopped && decelSec >= 3.05) {
          engineStopped = true;
          soundSystem.stopEngineRun({ fadeMs: 200 });
        }

        renderTelemetry({
          gearLabel: v > 15 ? finalG.label : "N",
          rpm,
          speed: v,
          nearShift: false,
        });
        autoAnimId = requestAnimationFrame(frame);
        return;
      }

      // 2. 5速 6,500rpm シフト加速フェーズ（0 → 180 km/h）
      const seg = ACCEL_TIMELINE.find((s) => sec >= s.t0 && sec < s.t1) || ACCEL_TIMELINE[ACCEL_TIMELINE.length - 1];
      const u = (sec - seg.t0) / (seg.t1 - seg.t0);

      if (seg.shift) {
        const nextObj = GEARS[seg.nextGear - 1];
        const toRpm = rpmFromSpeed(seg.v0, nextObj.ratio);
        const rpm = SHIFT_RPM + (toRpm - SHIFT_RPM) * u;
        renderTelemetry({
          gearLabel: nextObj.label,
          rpm,
          speed: seg.v0,
          nearShift: u < 0.35,
        });
      } else {
        const gObj = GEARS[seg.gear - 1];
        const v = seg.v0 + (seg.v1 - seg.v0) * u;
        let rpm = rpmFromSpeed(v, gObj.ratio);
        if (seg.gear === 1 && rpm < 2300) rpm = 1400 + (rpm / 2300) * 900;

        // 100 km/h を境に昼の白文字盤から夜の黒×アンバーへ自動切替
        if (!triggeredNight && !manualIllumOverride && v >= NIGHT_THRESHOLD_KMH) {
          triggeredNight = true;
          setIllumination("night");
        }

        renderTelemetry({
          gearLabel: gObj.label,
          rpm,
          speed: v,
          nearShift: seg.gear < 5 && rpm >= 6250,
        });
      }

      autoAnimId = requestAnimationFrame(frame);
    };

    autoAnimId = requestAnimationFrame(frame);
  }

  // スクロール監視：画面に入ったら自動再生、そのままスクロールで抜ければ自動停止＆リセット
  const viewObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.intersectionRatio >= 0.42) {
          if (!hasPlayedInView && !autoAnimId) {
            hasPlayedInView = true;
            startAutoAccel();
          }
        } else if (entry.intersectionRatio < 0.12) {
          if (autoAnimId || hasPlayedInView) {
            hasPlayedInView = false;
            stopAutoAccel({ resetDial: true });
          }
        }
      });
    },
    { threshold: [0, 0.12, 0.42, 0.7] }
  );
  viewObserver.observe(section);

  renderTelemetry({ gearLabel: "N", rpm: 0, speed: 0, nearShift: false });

  autoAccelBtn.addEventListener("click", () => {
    soundSystem.unlockAll();
    if (autoAnimId) {
      stopAutoAccel({ resetDial: false });
      return;
    }
    hasPlayedInView = true;
    startAutoAccel();
  });

  lightLinks.forEach((btn) => {
    btn.addEventListener("click", () => {
      manualIllumOverride = true;
      setIllumination(btn.dataset.illumination);
    });
  });

  if (viewport && window.matchMedia("(pointer: fine)").matches) {
    viewport.addEventListener("pointermove", (e) => {
      const rect = viewport.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      viewport.style.transform = `rotateY(${(nx * 5).toFixed(2)}deg) rotateX(${(-ny * 4).toFixed(2)}deg)`;
      if (glare) {
        glare.style.setProperty("--glare-x", `${(50 + nx * 80).toFixed(1)}%`);
        glare.style.setProperty("--glare-y", `${(50 + ny * 80).toFixed(1)}%`);
      }
    });
    viewport.addEventListener("pointerleave", () => {
      viewport.style.transform = "rotateY(0deg) rotateX(0deg)";
    });
  }
}

/* --------------------------------------------------------------------------
   5. STAGE A: 3シーン切替
   -------------------------------------------------------------------------- */
function initModeSwitcher() {
  const buttons = Array.from(document.querySelectorAll(".tab-btn"));
  const underline = document.getElementById("tabUnderline");
  const stage = document.getElementById("modeStage");
  const images = document.querySelectorAll("[data-mode-img]");
  const caption = document.getElementById("modeCaption");
  const wheelTag = document.getElementById("modeWheelTag");

  const meta = {
    "open-spring": {
      caption: "夕暮れのオープンシルエット。ロールバーと純正ホイール。",
      wheel: "MAZDA OEM by ENKEI",
    },
    "closed-autumn": {
      caption: "紅葉の下でのクローズド横姿。",
      wheel: "RS WATANABE Eight Spoke",
    },
    "open-night": {
      caption: "神戸ポートタワーを背景にした夜のオープン姿。",
      wheel: "ENKEI RPF1 RS (8J)",
    },
  };

  buttons.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mode;
      underline.style.transform = `translateX(${idx * 100}%)`;
      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      stage.dataset.activeMode = mode;
      images.forEach((img) => img.classList.toggle("is-active", img.dataset.modeImg === mode));
      const info = meta[mode];
      if (info) {
        caption.textContent = info.caption;
        wheelTag.textContent = info.wheel;
      }
    });
  });
}

/* --------------------------------------------------------------------------
   6. STAGE B: 神戸夜景・装備とカスタム箇所
   -------------------------------------------------------------------------- */
function initAnatomyHotspots() {
  const spots = [
    {
      id: "wheel",
      title: "ENKEI RPF1 RS (8J) と NR\u2011A 大径ブレーキ",
      desc: "軽量な2×6スポークの ENKEI RPF1 RS（8J）を装着しています。内側にはNR\u2011A標準の大径4輪ディスクブレーキと、ビルシュタイン製車高調整式ダンパーが入っています。",
      specs: [
        { k: "WHEEL", v: "ENKEI RPF1 RS (8J)" },
        { k: "NR\u2011A", v: "大径ディスクブレーキ / Cリング車高調ビルシュタイン" },
      ],
    },
    {
      id: "sidestep",
      title: "サイドステップとNR\u2011A床下トラスメンバー",
      desc: "車体の下側を引き締めるサイドステップを装着しています。フロア下にはNR\u2011A専用のトラスメンバーと前後パフォーマンスバーが入っており、オープンボディの剛性を高めています。",
      specs: [
        { k: "AERO", v: "サイドステップ" },
        { k: "NR\u2011A", v: "床下トラスメンバー / 前後パフォーマンスバー" },
      ],
    },
    {
      id: "cooling",
      title: "B6\u2011ZE 1.6Lと大容量ラジエーター",
      desc: "フロントミッドシップに収まる1,597ccのDOHCエンジンです。NR\u2011Aベースのため標準車より冷却余力の高い大容量ラジエーターとフロントサスタワーバーを備え、高回転域を安定して使えます。",
      specs: [
        { k: "ENGINE", v: "B6\u2011ZE[RS] 125 ps / 6,500 rpm · 5MT" },
        { k: "NR\u2011A", v: "大容量ラジエーター / フロントサスタワーバー" },
      ],
    },
    {
      id: "headlight",
      title: "ブラックアウト3眼プロジェクター風ライト",
      desc: "ヘッドライトはインナーを黒くした3眼プロジェクター風ユニットに変更しています。淡いセリオンシルバーの車体に対してフロントまわりの印象が引き締まります。",
      specs: [
        { k: "LIGHT", v: "ブラックインナー 3眼プロジェクター風ユニット" },
        { k: "COLOR", v: "セリオンシルバーメタリック" },
      ],
    },
    {
      id: "cockpit",
      title: "ロールバーとSGリミテッド専用内装",
      desc: "オープン時に見えるロールバーと運転席のBRIDEバケットシートを組み合わせています。SGリミテッド純正のNARDI本革ステアリングとBOSEサウンドも備えています。",
      specs: [
        { k: "CUSTOM", v: "ロールバー / BRIDEバケットシート" },
        { k: "SG TRIM", v: "NARDIコンビステアリング / BOSEサウンド" },
      ],
    },
    {
      id: "rear",
      title: "後輪駆動とトルセンLSD",
      desc: "前後50対50の重量配分に、NR\u2011A標準のトルセンLSDを組み合わせた駆動系です。コーナー立ち上がりで後輪のトラクションが安定し、アクセル操作に素直に反応します。",
      specs: [
        { k: "DIFF", v: "トルセンLSD（NR\u2011A / SGリミテッド標準）" },
        { k: "WEIGHT", v: "1,050 kg / 前後 50:50" },
      ],
    },
  ];

  const pins = Array.from(document.querySelectorAll(".spot-pin"));
  const listItems = Array.from(document.querySelectorAll("[data-spot-link]"));
  const indexEl = document.getElementById("spotIndex");
  const titleEl = document.getElementById("spotTitle");
  const descEl = document.getElementById("spotDesc");
  const specsEl = document.getElementById("spotSpecs");
  const prevBtn = document.getElementById("spotPrev");
  const nextBtn = document.getElementById("spotNext");

  let activeIdx = 0;

  const render = (idx) => {
    activeIdx = (idx + spots.length) % spots.length;
    const item = spots[activeIdx];
    pins.forEach((p) => p.classList.toggle("is-active", p.dataset.spot === item.id));
    listItems.forEach((li) => li.classList.toggle("is-active", li.dataset.spotLink === item.id));
    indexEl.textContent = `${String(activeIdx + 1).padStart(2, "0")} / ${String(spots.length).padStart(2, "0")}`;
    titleEl.textContent = item.title;
    descEl.textContent = item.desc;
    specsEl.innerHTML = item.specs
      .map((s) => {
        const parts = s.v
          .split(" / ")
          .map((p) => (p.length <= 15 ? `<span class="nowrap">${p}</span>` : p.split(" ").map((w) => `<span class="nowrap">${w}</span>`).join(" ")))
          .join(" / ");
        return `<div><dt>${s.k}</dt><dd>${parts}</dd></div>`;
      })
      .join("");
  };

  pins.forEach((p) => p.addEventListener("click", () => {
    const idx = spots.findIndex((s) => s.id === p.dataset.spot);
    if (idx >= 0) render(idx);
  }));
  listItems.forEach((li) => li.addEventListener("click", () => {
    const idx = spots.findIndex((s) => s.id === li.dataset.spotLink);
    if (idx >= 0) render(idx);
  }));
  prevBtn.addEventListener("click", () => render(activeIdx - 1));
  nextBtn.addEventListener("click", () => render(activeIdx + 1));
}

/* --------------------------------------------------------------------------
   7. STAGE C: 比較スライダー
   -------------------------------------------------------------------------- */
function initCompareSlider() {
  const box = document.getElementById("compareBox");
  const beforeWrap = document.getElementById("compareBeforeWrap");
  const divider = document.getElementById("compareDivider");
  const beforeImg = document.getElementById("compareBeforeImg");
  const afterImg = document.getElementById("compareAfterImg");
  const leftLabel = document.getElementById("compareLeftLabel");
  const rightLabel = document.getElementById("compareRightLabel");
  const presetBtns = document.querySelectorAll(".preset-btn");

  const presets = {
    winding: {
      beforeSrc: "images/winding-front-color.jpg",
      afterSrc: "images/winding-front-mono.jpg",
      ratio: "standard",
      leftText: "COLOR",
      rightText: "MONOCHROME",
    },
    season: {
      beforeSrc: "images/aligned-spring-open.jpg",
      afterSrc: "images/aligned-autumn-closed.jpg",
      ratio: "aligned",
      leftText: "OPEN",
      rightText: "CLOSED",
    },
  };

  let percent = 50;
  let dragging = false;

  const setPosition = (p) => {
    percent = Math.max(4, Math.min(96, p));
    beforeWrap.style.clipPath = `inset(0 ${100 - percent}% 0 0)`;
    divider.style.left = `${percent}%`;
    box.setAttribute("aria-valuenow", String(Math.round(percent)));
  };

  const updateFromX = (clientX) => {
    const rect = box.getBoundingClientRect();
    setPosition(((clientX - rect.left) / rect.width) * 100);
  };

  box.addEventListener("dragstart", (e) => e.preventDefault());

  box.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    dragging = true;
    box.setPointerCapture(e.pointerId);
    updateFromX(e.clientX);
  });
  box.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    e.preventDefault();
    updateFromX(e.clientX);
  });
  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    try { box.releasePointerCapture(e.pointerId); } catch (_) {}
  };
  box.addEventListener("pointerup", endDrag);
  box.addEventListener("pointercancel", endDrag);
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") setPosition(percent - 5);
    if (e.key === "ArrowRight") setPosition(percent + 5);
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = presets[btn.dataset.compare];
      if (!p) return;
      presetBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      beforeImg.src = p.beforeSrc;
      afterImg.src = p.afterSrc;
      box.dataset.ratio = p.ratio;
      leftLabel.textContent = p.leftText;
      rightLabel.textContent = p.rightText;
      setPosition(50);
    });
  });

  setPosition(50);
}

/* --------------------------------------------------------------------------
   8. Sticky ストーリー（PC：左固定写真＋右ステップ / スマホ：上固定写真＋横スライドカード）
   -------------------------------------------------------------------------- */
function initStickyStory() {
  const steps = Array.from(document.querySelectorAll(".story-step"));
  const photos = Array.from(document.querySelectorAll(".story-photo"));
  if (!steps.length) return;

  let activeIdx = -1;
  let ticking = false;

  const activate = (idx) => {
    if (idx === activeIdx) return;
    activeIdx = idx;
    steps.forEach((s, i) => s.classList.toggle("is-active", i === idx));
    photos.forEach((img, i) => img.classList.toggle("is-active", i === idx));
  };

  // スマホ時の左右スライドイン登場判定
  const enterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-entered");
        }
      });
    },
    { threshold: 0.12 }
  );
  steps.forEach((s) => enterObserver.observe(s));

  // スクロール位置に応じてフォーカスラインに最も近い章を確実にアクティブ化
  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    const isMobile = window.innerWidth <= 980;
    const focusY = isMobile ? vh * 0.62 : vh * 0.48;

    let bestIdx = 0;
    let bestDist = Infinity;
    steps.forEach((step, idx) => {
      const rect = step.getBoundingClientRect();
      const center = rect.top + rect.height * 0.5;
      const dist = Math.abs(center - focusY);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    activate(bestIdx);
  };

  const requestUpdate = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate, { passive: true });
  activate(0);
  steps[0].classList.add("is-entered");
  update();
}

/* --------------------------------------------------------------------------
   9. 写真アーカイブ & ライトボックス（スワイプ対応）
   -------------------------------------------------------------------------- */
function initArchiveAndLightbox() {
  const items = Array.from(document.querySelectorAll(".archive-item"));
  const filterBtns = document.querySelectorAll(".filter-btn");

  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightboxImg");
  const lbCaption = document.getElementById("lightboxCaption");
  const lbClose = document.getElementById("lightboxClose");
  const lbPrev = document.getElementById("lightboxPrev");
  const lbNext = document.getElementById("lightboxNext");

  let visibleItems = items.slice();
  let currentIdx = 0;

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      items.forEach((item) => {
        const match = filter === "all" || item.dataset.category === filter;
        item.classList.toggle("is-hidden", !match);
      });
      visibleItems = items.filter((item) => !item.classList.contains("is-hidden"));
    });
  });

  const openLightbox = (idx) => {
    if (!visibleItems.length) return;
    currentIdx = (idx + visibleItems.length) % visibleItems.length;
    const item = visibleItems[currentIdx];
    const img = item.querySelector("img");
    const title = item.querySelector("strong")?.textContent || "";
    const sub = item.querySelector("small")?.textContent || "";
    lbImg.src = img.src;
    lbImg.alt = img.alt;
    lbCaption.textContent = `${title} — ${sub}`;
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  const closeLightbox = () => {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  items.forEach((item) => {
    item.addEventListener("click", () => {
      const idx = visibleItems.indexOf(item);
      if (idx >= 0) openLightbox(idx);
    });
  });

  lbClose.addEventListener("click", closeLightbox);
  lbPrev.addEventListener("click", () => openLightbox(currentIdx - 1));
  lbNext.addEventListener("click", () => openLightbox(currentIdx + 1));
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });

  let touchStartX = 0;
  lightbox.addEventListener("touchstart", (e) => { touchStartX = e.changedTouches[0].clientX; }, { passive: true });
  lightbox.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 48) openLightbox(dx > 0 ? currentIdx - 1 : currentIdx + 1);
  }, { passive: true });

  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") openLightbox(currentIdx - 1);
    if (e.key === "ArrowRight") openLightbox(currentIdx + 1);
  });
}
