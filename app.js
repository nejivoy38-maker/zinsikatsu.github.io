/* zinsikatsu v2 — app.js  (весь интерактив, ноль внешних зависимостей) */
(() => {
"use strict";
document.documentElement.classList.add("js");
/* failsafe: if anything below ever throws, the page must never stay hidden.
   Re-armed on every runIntro(), cancelled by closeIntro() so legit replays never trip it. */
let introFsT = null;
function introFailsafe() {
  clearTimeout(introFsT);
  introFsT = setTimeout(() => {
    if (!document.body.classList.contains("ready")) {
      const i = document.getElementById("intro");
      if (i) { i.classList.add("out"); i.setAttribute("aria-hidden", "true"); }
      document.body.classList.add("ready");
    }
  }, 20000);
}
introFailsafe();
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- toast ---------- */
let toastT;
function toast(msg) {
  const t = $("#toast"); if (!t) return;
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---------- tone (WebAudio blips for decoder/counters) ---------- */
let AC = null, soundOn = true;
function ac() {
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null; // no sound before first gesture
  if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
  if (AC.state === "suspended") AC.resume();
  return AC;
}
function tone(freq, dur = .07, type = "square", vol = .05, when = 0) {
  if (!soundOn || RM) return;
  try {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, c.currentTime + when);
    g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + when + dur);
    o.connect(g).connect(c.destination);
    o.start(c.currentTime + when); o.stop(c.currentTime + when + dur + .02);
  } catch (e) {}
}
/* sound toggle removed: tone() kept for decoder & counters */

/* ---------- burger / mobile menu ---------- */
(() => {
  const burger = $("#burger"), mob = $("#mobNav");
  if (!burger || !mob) return;
  const set = open => {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    mob.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
  };
  burger.addEventListener("click", () => set(burger.getAttribute("aria-expanded") !== "true"));
  mob.querySelectorAll("a").forEach(a => a.addEventListener("click", () => set(false)));
  addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
  addEventListener("resize", () => { if (innerWidth > 960) set(false); });
})();

/* ---------- intro ---------- */
const intro = $("#intro"), scenes = $$(".intro-scene", intro);
let introTimers = [];
function clearIntro() { introTimers.forEach(clearTimeout); introTimers = []; }
function closeIntro() {
  clearTimeout(introFsT);
  clearIntro();
  intro.classList.add("out");
  document.body.classList.add("ready");
  intro.setAttribute("aria-hidden", "true");
}
function runIntro(mode) {
  introFailsafe();
  try { sessionStorage.setItem("zxIntroSeen", "1"); } catch (e) {}
  clearIntro();
  intro.classList.remove("out", "run");
  intro.setAttribute("aria-hidden", "false");
  document.body.classList.remove("ready");
  scenes.forEach(s => s.classList.remove("on"));
  const bar = $("#introBar"), flash = $("#introFlash");
  bar.classList.remove("go"); flash.classList.remove("go");
  void bar.offsetWidth;
  if (RM) { closeIntro(); return; }
  void intro.offsetWidth;
  intro.classList.add("run");
  bar.classList.add("go");
  const T = (ms, fn) => introTimers.push(setTimeout(fn, ms));
  const sc = i => { scenes.forEach(x => x.classList.remove("on")); if (scenes[i]) scenes[i].classList.add("on"); };
  if (mode === "fast") { /* repeat visit in session: short brand flash, no long wait */
    T(60, () => sc(0));
    T(950, closeIntro);
    window.dispatchEvent(new Event("intro-start"));
    return;
  }
  /* full intro: each scene dwells long enough to read */
  T(60, () => sc(0));
  T(3400, () => flash.classList.add("go"));
  T(3500, () => sc(1));
  T(4000, () => flash.classList.remove("go"));
  T(8300, () => flash.classList.add("go"));
  T(8400, () => sc(2));
  T(8900, () => flash.classList.remove("go"));
  T(13500, closeIntro);
  window.dispatchEvent(new Event("intro-start"));
}
const introSkipBtn = $("#introSkip");
introSkipBtn && introSkipBtn.addEventListener("click", closeIntro);
const introReplayBtn = $("#introReplay");
introReplayBtn && introReplayBtn.addEventListener("click", () => { window.scrollTo({ top: 0, behavior: "smooth" }); runIntro("full"); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && intro && !intro.classList.contains("out")) closeIntro(); });

/* kinetic letters inside intro titles */
$$(".intro-t").forEach(t => {
  const ils = $$(".il", t);
  const targets = ils.length ? ils : [t];
  targets.forEach((il, li) => {
    let n = 0;
    const walk = node => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
          const wd = document.createElement("span");
          wd.className = "wd";
          [...part].forEach(ch => {
            const b = document.createElement("b");
            b.textContent = ch;
            b.style.transitionDelay = (li * 130 + n * 26) + "ms";
            n++;
            wd.appendChild(b);
          });
          frag.appendChild(wd);
        });
        node.replaceWith(frag);
      } else if (node.nodeType === 1 && node.tagName !== "BR") {
        [...node.childNodes].forEach(walk);
      }
    };
    [...il.childNodes].forEach(walk);
  });
});

/* intro spotlight follows cursor */
(() => {
  if (RM) return;
  const el = $("#intro"), spot = $(".intro-spot");
  if (!el || !spot) return;
  el.addEventListener("pointermove", e => {
    spot.style.setProperty("--sx", ((e.clientX / innerWidth) * 100).toFixed(1) + "%");
    spot.style.setProperty("--sy", ((e.clientY / innerHeight) * 100).toFixed(1) + "%");
  }, { passive: true });
})();

/* ---------- INTRO v3: warp canvas (VOLTAGE LAUNCH) ---------- */
(() => {
  if (RM) return;
  const cv = document.getElementById("introFx");
  const introEl = document.getElementById("intro");
  if (!cv || !cv.getContext || !introEl) return;
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, raf = null, t0 = 0, dust = [], orbs = [], rings = [];
  function resize() {
    const dpr = Math.min(innerWidth < 900 ? 1.5 : 2, window.devicePixelRatio || 1);
    const r = cv.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }
  function seed() {
    orbs = Array.from({ length: 5 }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: 70 + Math.random() * 110,
      vx: (Math.random() - .5) * .16, vy: (Math.random() - .5) * .16,
      ph: Math.random() * 6.28
    }));
    rings = Array.from({ length: 3 }, (_, i) => ({ r: 60 + i * 120, v: 16 + i * 6, ph: i * 2.1 }));
    dust = Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, r: Math.random() * 1.4 + .4, ph: Math.random() * 6.28 }));
  }
  function kick() { if (!raf) { resize(); t0 = performance.now(); raf = requestAnimationFrame(step); } }
  window.addEventListener("intro-start", kick);
  function step(now) {
    raf = null;
    if (introEl.classList.contains("out") || document.hidden) return;
    const t = (now - t0) / 1000;
    const cx = W / 2, cy = H / 2;
    ctx.clearRect(0, 0, W, H);
    const phase = t < 3.28 ? 0 : t < 7.4 ? 1 : 2;
    const diag = Math.hypot(W, H);

    /* мягкие световые сферы — вместо искр */
    const orbA = phase === 0 ? Math.min(1, t / .6) : phase === 1 ? Math.max(0, 1 - (t - 3.28) / 1.2) : 0;
    if (orbA > 0) {
      for (const o of orbs) {
        o.x += o.vx; o.y += o.vy;
        if (o.x < -o.r) o.x = W + o.r; if (o.x > W + o.r) o.x = -o.r;
        if (o.y < -o.r) o.y = H + o.r; if (o.y > H + o.r) o.y = -o.r;
        const pulse = .55 + .45 * Math.sin(t * .8 + o.ph);
        const a = orbA * pulse * .42;
        const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
        g.addColorStop(0, "rgba(255,150,70," + a.toFixed(3) + ")");
        g.addColorStop(.5, "rgba(255,113,30," + (a * .3).toFixed(3) + ")");
        g.addColorStop(1, "rgba(255,113,30,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 6.2832); ctx.fill();
      }
    }

    /* расходящиеся кольца-волны — вместо рваных штрихов */
    const ringA = phase === 0 ? Math.min(1, t / .9) * .55 : phase === 1 ? Math.max(0, 1 - (t - 3.28) / .9) * .55 : 0;
    if (ringA > 0) {
      for (const rg of rings) {
        rg.r += rg.v * .016;
        if (rg.r > diag * .58) rg.r = 34 + Math.random() * 46;
        const fade = Math.max(0, 1 - rg.r / (diag * .6));
        ctx.strokeStyle = "rgba(255,170,110," + (ringA * fade).toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx, cy, rg.r, 0, 6.2832); ctx.stroke();
      }
    }

    /* спокойная пыль */
    for (const d of dust) {
      d.x += d.vx; d.y += d.vy;
      if (d.x < 0) d.x = W; if (d.x > W) d.x = 0;
      if (d.y < 0) d.y = H; if (d.y > H) d.y = 0;
      const a = .1 + .16 * (0.5 + 0.5 * Math.sin(t * 1.4 + d.ph));
      ctx.fillStyle = "rgba(255,235,220," + a.toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.2832); ctx.fill();
    }
    raf = requestAnimationFrame(step);
  }
  addEventListener("resize", () => { if (!raf && !introEl.classList.contains("out")) kick(); }, { passive: true });
  requestAnimationFrame(() => { if (!introEl.classList.contains("out")) kick(); });
})();

let introMode = "full";
try { if (sessionStorage.getItem("zxIntroSeen") === "1") introMode = "fast"; } catch (e) {}
runIntro(introMode);

/* ---------- header + progress ---------- */
const hdr = $("#hdr");
function onScroll() {
  const y = scrollY;
  hdr.classList.toggle("stuck", y > 30);
}
addEventListener("scroll", onScroll, { passive: true }); onScroll();

/* ---------- reveal ---------- */
const io = new IntersectionObserver(es => es.forEach(en => {
  if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
}), { threshold: .12, rootMargin: "0px 0px -40px" });
$$("[data-reveal]").forEach(el => io.observe(el));

/* режимов стилей больше нет — один фирменный ink+voltage */


/* ---------- magnetic buttons ---------- */
if (!RM && matchMedia("(hover:hover)").matches) {
  $$(".magnet").forEach(btn => {
    let mRaf = 0;
    btn.addEventListener("pointerenter", () => btn.classList.add("tilt-live"));
    btn.addEventListener("pointermove", e => {
      if (mRaf) return;
      const cx = e.clientX, cy = e.clientY;
      mRaf = requestAnimationFrame(() => {
        mRaf = 0;
        const r = btn.getBoundingClientRect();
        const dx = cx - r.left - r.width / 2, dy = cy - r.top - r.height / 2;
        btn.style.transform = `translate(${dx * .12}px, ${dy * .22}px)`;
      });
    }, { passive: true });
    btn.addEventListener("pointerleave", () => { btn.classList.remove("tilt-live"); btn.style.transform = ""; });
  });
}

/* ---------- lab console: tabs + animated stage + keyboard ---------- */
(() => {
  const tabs = $$(".lab-tab"), stage = $("#labStage");
  if (!tabs.length || !stage) return;
  const fit = () => {
    if (!$(".pane.active")) return;
    stage.style.height = "auto";
    const h = stage.offsetHeight;
    stage.style.height = h + "px";
  };
  function activate(tab) {
    tabs.forEach(t => { t.classList.remove("active"); t.setAttribute("aria-selected", "false"); });
    $$(".pane").forEach(p => p.classList.remove("active"));
    tab.classList.add("active");
    tab.setAttribute("aria-selected", "true");
    const pane = $("#" + tab.dataset.pane);
    pane.classList.add("active");
    if (tab.dataset.pane === "p3" && window.clickSim) clickSim.refresh();
    if (tab.dataset.pane === "p5" && !botStarted) startBot(true);
    fit();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => activate(tab));
    tab.addEventListener("keydown", e => {
      let n = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % tabs.length;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + tabs.length) % tabs.length;
      if (n !== null) { e.preventDefault(); tabs[n].focus(); activate(tabs[n]); }
    });
  });
  addEventListener("resize", fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  fit();
})();

/* ============================================================
   FORMATS v2 — переписано с нуля: лупа, чек, маршрут, пульт, бот
   ============================================================ */

/* ---------- 01: до/после с лупой-увеличителем ---------- */
const ba = $("#baBox");
if (ba) {
  let dragging = false, curP = 50;
  const lens = $("#baLens"), after = $("#baAfter");
  const setPV = p => {
    curP = Math.max(2, Math.min(98, p));
    ba.style.setProperty("--p", curP + "%");
    ba.setAttribute("aria-valuenow", Math.round(curP));
  };
  const setP = x => {
    const r = ba.getBoundingClientRect();
    setPV(((x - r.left) / r.width) * 100);
  };
  const moveLens = (x, y) => {
    if (!lens || !after) return;
    const r = ba.getBoundingClientRect();
    const lx = Math.max(0, Math.min(r.width, x - r.left));
    const ly = Math.max(0, Math.min(r.height, y - r.top));
    const zoom = 2.1, L = 150;
    lens.style.left = lx + "px"; lens.style.top = ly + "px";
    lens.style.backgroundImage = `url(${after.currentSrc || after.src})`;
    lens.style.backgroundSize = (r.width * zoom) + "px " + (r.height * zoom) + "px";
    lens.style.backgroundPosition = `${-(lx * zoom - L / 2)}px ${-(ly * zoom - L / 2)}px`;
    lens.classList.add("on");
  };
  ba.addEventListener("pointerdown", e => { dragging = true; ba.classList.add("dragging"); ba.setPointerCapture(e.pointerId); setP(e.clientX); if (e.pointerType === "mouse") moveLens(e.clientX, e.clientY); });
  ba.addEventListener("dragstart", e => e.preventDefault());
  let lRaf = 0;
  ba.addEventListener("pointermove", e => {
    const cx = e.clientX, cy = e.clientY, pt = e.pointerType;
    if (dragging) setP(cx);
    if (pt === "mouse" && !lRaf) lRaf = requestAnimationFrame(() => { lRaf = 0; moveLens(cx, cy); });
  }, { passive: true });
  ba.addEventListener("pointerup", () => { dragging = false; ba.classList.remove("dragging"); });
  ba.addEventListener("pointercancel", () => { dragging = false; ba.classList.remove("dragging"); });
  ba.addEventListener("pointerleave", () => { if (lens) lens.classList.remove("on"); });
  ba.addEventListener("pointerenter", e => { if (lens && e.pointerType === "mouse") moveLens(e.clientX, e.clientY); });
  ba.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") setPV(curP - 6);
    else if (e.key === "ArrowRight") setPV(curP + 6);
    else if (e.key === "Home") setPV(2);
    else if (e.key === "End") setPV(98);
    else return;
    e.preventDefault();
  });
}
const BA_SETS = {
  auto: { b: "img/auto-before.jpg", a: "img/auto-after.jpg", cap: "Пример формата · Авто: полировка и керамика, чёрный лак без царапин" },
  furniture: { b: "img/ba-furn-before.jpg", a: "img/ba-furn-after.jpg", cap: "Пример формата · Мебель: химчистка дивана, ткань без пятен и запаха" },
  repair: { b: "img/ba-rep-before.jpg", a: "img/ba-rep-after.jpg", cap: "Пример формата · Ремонт: стиральная машина, утечка устранена, пол сухой" }
};
$$("#baNiches .mc-niche-btn").forEach(btn => btn.addEventListener("click", () => {
  $$("#baNiches .mc-niche-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  const set = BA_SETS[btn.dataset.ba]; if (!set) return;
  $("#baBefore").src = set.b;
  $("#baAfter").src = set.a;
  $("#baCap").textContent = set.cap;
  if (ba) { ba.style.setProperty("--p", "50%"); ba.setAttribute("aria-valuenow", "50"); }
}));
addEventListener("load", () => {
  Object.values(BA_SETS).forEach(s => { const i = new Image(); i.src = s.b; const j = new Image(); j.src = s.a; });
});

/* ---------- money animation (используется loss + config) ---------- */
function animateMoney(el, val) {
  if (!el) return;
  const from = Number(String(el.dataset.v || "0"));
  el.dataset.v = val;
  if (RM) { el.textContent = val.toLocaleString("ru-RU").replace(" "," ") + " ₽"; return; }
  const t0 = performance.now(), dur = 420;
  const tick = now => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(from + (val - from) * e).toLocaleString("ru-RU").replace(" "," ") + " ₽";
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- 02: чек-конструктор заказа ---------- */
const CALC_PRESETS = {
  auto: [
    { name: "Диагностика ходовой", price: 1200, on: true },
    { name: "Замена масла с фильтром", price: 1500, on: true },
    { name: "Химчистка салона", price: 4500, on: false },
    { name: "Полировка фар", price: 1600, on: false }
  ],
  furniture: [
    { name: "Диван 3 места", price: 2900, on: true },
    { name: "Кресло / пуф", price: 900, on: true },
    { name: "Ковёр до 10 м²", price: 1800, on: false },
    { name: "Удаление запахов", price: 1100, on: false }
  ],
  repair: [
    { name: "Замена ТЭНа", price: 2600, on: true },
    { name: "Чистка слива / помпа", price: 2200, on: true },
    { name: "Замена подшипника", price: 3900, on: false },
    { name: "Ремонт модуля", price: 3200, on: false }
  ]
};
function updateMiniCalc() {
  const active = $$("#mcGrid .mc-opt.active");
  const raw = active.reduce((s, el) => s + Number(el.dataset.p), 0);
  const disc = active.length >= 3;
  const total = disc ? raw - Math.round(raw * .15) : raw;
  $("#mcCount").textContent = `${Math.min(active.length, 3)} / 3`;
  $("#mcFill").style.width = Math.min(100, (active.length / 3) * 100) + "%";
  $("#mcDiscLabel").textContent = disc ? "Скидка за комплект −15% применена ✓" : `Добавьте ещё ${3 - active.length} до скидки −15%`;
  const saveEl = $("#mcSave");
  if (saveEl) {
    if (disc) { saveEl.hidden = false; $("#mcSaveVal").textContent = Math.round(raw * .15).toLocaleString("ru-RU").replace(" "," ") + " ₽"; }
    else saveEl.hidden = true;
  }
  const mv = $("#mcTotal"); if (mv) mv.classList.toggle("hot", disc);
  animateMoney($("#mcTotal"), total);
}
function renderCalcNiche(key) {
  const list = CALC_PRESETS[key] || CALC_PRESETS.auto;
  $("#mcGrid").innerHTML = list.map((it, i) =>
    `<button class="mc-opt${it.on ? " active" : ""}" type="button" data-p="${it.price}"><span class="mc-i">${String(i + 1).padStart(2, "0")}</span><strong>${it.name}</strong><small>${it.price.toLocaleString("ru-RU").replace(" "," ")} ₽</small></button>`).join("");
  $$("#mcGrid .mc-opt").forEach(b => b.addEventListener("click", () => {
    b.classList.toggle("active");
    updateMiniCalc();
  }));
  updateMiniCalc();
}
$$("#mcNicheRow .mc-niche-btn").forEach(b => b.addEventListener("click", () => {
  $$("#mcNicheRow .mc-niche-btn").forEach(x => x.classList.remove("active"));
  b.classList.add("active");
  renderCalcNiche(b.dataset.calcNiche);
}));
renderCalcNiche("auto");

/* ---------- 03: маршрут клиента (ветвящаяся история) ---------- */
const routeStory = (() => {
  const root = $("#storyDemo");
  if (!root) return { refresh() {} };
  const quest = $("#storyQuest"), art = $("#storyArt"), choices = $("#storyChoices"),
        result = $("#storyResult"), stepEl = $("#storyStep"), fill = $("#storyFill");
  const STEPS = [
    { q: "Клиент ищет мастера в поиске или на Авито. Что он видит в вашей карточке?",
      art: "search",
      a: [{ t: "«Напишите — скажу цену»", go: 1 }, { t: "«От 3 000 ₽ · черновик за 24 часа»", go: 2 }] },
    { q: "Цена молчит. Клиент делает то, что делают все —",
      art: "ghost",
      a: [{ t: "Ждёт ответа… и уходит «подумать»", end: "lost" }, { t: "Уходит к тому, кто написал цену", end: "lost" }] },
    { q: "Цена и срок на месте. Клиент берёт то, что вы подготовили, —",
      art: "calc",
      a: [{ t: "Считает калькулятор моментально", end: "won" }, { t: "Сразу пишет: «когда приедете?»", end: "won" }] }
  ];
  const ART = {
    search: `<div class="st-mock st-search"><i></i><span class="st-line w70"></span><span class="st-line w50"></span><span class="st-line w60 hot"></span></div>`,
    ghost: `<div class="st-mock st-ghost"><span class="st-line w60"></span><span class="st-line w40 dim"></span><span class="st-ghost-tag">цена не указана</span></div>`,
    calc: `<div class="st-mock st-calc"><span class="st-line w50"></span><span class="st-chiprow"><i></i><i></i><i class="on"></i></span><span class="st-sum">2 535 ₽</span></div>`,
    won: `<div class="st-push"><b>Заявка владельцу</b><span>Кухня 6 м² · «приедете в четверг?»</span></div>`,
    lost: `<div class="st-lost"><span>ушёл</span></div>`
  };
  let idx = 0, ended = false;
  function paint() {
    const s = STEPS[idx];
    stepEl.textContent = `Шаг ${idx + 1} / 3`;
    fill.style.width = ((idx + (ended ? 1 : 0)) / 3 * 100) + "%";
    quest.textContent = s.q;
    art.innerHTML = ART[s.art];
    result.hidden = true;
    choices.hidden = false;
    choices.innerHTML = s.a.map((o, i) => `<button type="button" data-i="${i}">${o.t}</button>`).join("");
    $$("#storyChoices button").forEach(b => b.addEventListener("click", () => choose(Number(b.dataset.i))));
  }
  function choose(i) {
    const o = STEPS[idx].a[i];
    if (o.end) { finish(o.end); return; }
    idx = o.go; paint();
    tone(880, .06, "sine", .05);
  }
  function finish(kind) {
    ended = true;
    choices.hidden = true;
    fill.style.width = "100%";
    stepEl.textContent = kind === "won" ? "Итог" : "Итог";
    quest.textContent = kind === "won"
      ? "Заявка с суммой уже у вас в Telegram — пока вы были на объекте."
      : "Клиент ушёл: он уже пишет тому, кто написал цену.";
    art.innerHTML = ART[kind];
    result.hidden = false;
    result.className = "story-result " + kind;
    result.innerHTML = kind === "won"
      ? `<b>Выиграно:</b> клиент сам довёл себя до заявки — без единого звонка.<button type="button" class="story-again">Пройти маршрут заново</button>`
      : `<b>Потеряно:</b> вы даже не узнали, что он был здесь.<button type="button" class="story-again">Исправить — другой маршрут</button>`;
    result.querySelector(".story-again").addEventListener("click", reset);
    tone(kind === "won" ? 1318 : 392, .12, kind === "won" ? "sine" : "sawtooth", .05);
  }
  function reset() { idx = 0; ended = false; paint(); }
  paint();
  return { refresh() { if (ended) reset(); } };
})();
window.clickSim = routeStory;

/* ---------- 04: пульт диагностики (декодер) ---------- */
function ledShow(code, t, p, chip) {
  $$("#ledChips .led-chip").forEach(c => c.classList.toggle("active", c === chip));
  const dg = $("#ledDigits");
  if (RM) dg.textContent = code;
  else {
    const chars = "E0123456789HUIrFdpbA", t0 = performance.now(), dur = 360;
    (function f(now) {
      const q = (now - t0) / dur;
      if (q >= 1) { dg.textContent = code; return; }
      let out = "";
      for (let i = 0; i < code.length; i++) out += q >= (i + 1) / code.length ? code[i] : chars[(Math.random() * chars.length) | 0];
      dg.textContent = out;
      requestAnimationFrame(f);
    })(performance.now());
  }
  $("#ledDesc").textContent = t;
  $("#ledPrice").textContent = p;
  const st = $("#ledStatus");
  if (st) st.textContent = chip ? "РАСШИФРОВАНО" : "НЕ НАЙДЕН";
  const panel = $(".dec2");
  if (panel) { panel.classList.remove("scanning"); void panel.offsetWidth; panel.classList.add("scanning"); }
  tone(1046, .06, "sine", .05);
}
$$("#ledChips .led-chip").forEach(chip => chip.addEventListener("click", () => {
  ledShow(chip.dataset.c, chip.dataset.t, chip.dataset.p, chip);
  const inp = $("#ledInput"); if (inp) inp.value = "";
}));
const ledDB = {};
$$("#ledChips .led-chip").forEach(c => { ledDB[c.dataset.c.toUpperCase()] = { t: c.dataset.t, p: c.dataset.p, chip: c }; });
function ledLookup() {
  const inp = $("#ledInput"); if (!inp) return;
  const code = inp.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!code) { inp.focus(); return; }
  const hit = ledDB[code];
  if (hit) ledShow(code, hit.t, hit.p, hit.chip);
  else ledShow(code, "Такого кода нет в базе демо. Напишите его мне в Telegram — расшифрую бесплатно.", "—", null);
}
$("#ledGo") && $("#ledGo").addEventListener("click", ledLookup);
$("#ledInput") && $("#ledInput").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); ledLookup(); } });

/* ---------- 05: telegram-бот v2 ---------- */
const BOT_DATA = {
  auto: {
    title: "Авто-Бот 24/7",
    hello: "Здравствуйте! Я бот автосервиса. Скажите, что нужно: расчёт, запись или примеры работ?",
    price: "Прайс на сегодня:\n• Диагностика ходовой — 1 200 ₽\n• Замена масла — 1 500 ₽\n• Химчистка салона — 4 500 ₽\n• Полировка фар — 1 600 ₽\n\nСоберу расчёт под ваш авто?",
    book: "Свободные окна сегодня: 10:00, 12:30, 16:00, 18:00. Какое удобно?",
    photo: "Свежий результат: полировка + керамика 9H — глубокий зеркальный блеск.\nХотите так же? Посчитаю сразу.",
    push: "Диагностика + химчистка · 5 700 ₽ · окно 12:30"
  },
  furniture: {
    title: "ЧистоДом-Бот 24/7",
    hello: "Привет! Бот химчистки на дому. Расчёт, запись или примеры — выбирайте.",
    price: "Прайс:\n• Диван 3 места — 2 900 ₽\n• Кресло / пуф — 900 ₽\n• Ковёр до 10 м² — 1 800 ₽\n• Удаление запахов — 1 100 ₽\n\nВыезд бесплатный. Посчитаем ваш заказ?",
    book: "Мастер приедет сегодня: 12:00, 14:30, 16:00. Назовите удобное время.",
    photo: "Свежий заказ: диван без пятен и запахов — ткань как новая.\nПосчитать ваш диван?",
    push: "Диван 3 места + удаление запахов · 4 000 ₽ · сегодня в 14:30"
  },
  repair: {
    title: "Мастер-Бот 24/7",
    hello: "Добрый день! Бот мастера по бытовой технике. Что случилось — расчёт, запись или цены?",
    price: "Прайс:\n• Не греет (ТЭН) — от 2 400 ₽\n• Не сливает — от 1 900 ₽\n• Шумит при отжиме — от 3 500 ₽\n• Не морозит — от 2 800 ₽\n\nДиагностика 0 ₽ при ремонте.",
    book: "Выезд сегодня: 10:30, 14:00, 16:30. Когда вам удобно?",
    photo: "Выезд с запчастями за 45 минут: ремонт — полка как новая.\nПосчитать ваш случай?",
    push: "Замена ТЭНа + выезд ·2 400 ₽ · сегодня 14:00"
  }
};
const chat = $("#tgChat"), statusEl = $("#botStatus"), titleEl = $("#botTitle");
const pushEl = $("#ownerPush"), pushBody = $("#pushBody");
let curNiche = "auto", botStarted = false, replyT = null, pushT = null, gen = 0;
const nowTime = () => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
const esc = s => String(s).replace(/[&<>\"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function showPush(text) {
  pushBody.textContent = text; pushEl.classList.add("show");
  clearTimeout(pushT); pushT = setTimeout(() => pushEl.classList.remove("show"), 4600);
}
function menuBtns() {
  return [
    { label: "💰 Рассчитать цену", act: "price" },
    { label: "📅 Записаться", act: "book" },
    { label: "📸 Примеры работ", act: "photo" },
    { label: "🧾 Собрать заявку", act: "lead" }
  ];
}
function botSay(opts) {
  const g = ++gen;
  clearTimeout(replyT);
  statusEl.textContent = "печатает...";
  const typing = document.createElement("div");
  typing.className = "tg-msg-wrap bot";
  typing.innerHTML = '<div class="tg-typing"><i></i><i></i><i></i></div>';
  chat.appendChild(typing); chat.scrollTop = chat.scrollHeight;
  replyT = setTimeout(() => {
    if (g !== gen) return;
    typing.remove();
    statusEl.textContent = "бот · отвечает мгновенно";
    const w = document.createElement("div"); w.className = "tg-msg-wrap bot";
    const photo = opts.photo ? `<img class="tg-photo" src="${opts.photo}" alt="Пример работы">` : "";
    w.innerHTML = `<div class="tg-msg">${photo}${esc(opts.text).replace(/\n/g, "<br>")}<span class="tg-meta">${nowTime()}</span></div>`;
    if (opts.buttons?.length) {
      const kb = document.createElement("div");
      kb.className = "tg-inline-kb" + (opts.single ? " single" : "");
      opts.buttons.forEach(b => {
        const btn = document.createElement("button"); btn.type = "button"; btn.className = "tg-ibtn";
        btn.textContent = b.label;
        btn.addEventListener("click", () => botAction(b.act, b.label));
        kb.appendChild(btn);
      });
      w.appendChild(kb);
    }
    chat.appendChild(w); chat.scrollTop = chat.scrollHeight;
    if (opts.push) showPush(opts.push);
  }, opts.instant ? 60 : 520);
}
function botAction(act, label) {
  if (label) { const w = document.createElement("div"); w.className = "tg-msg-wrap user"; w.innerHTML = `<div class="tg-msg">${esc(label)}<span class="tg-meta">${nowTime()} ✓✓</span></div>`; chat.appendChild(w); chat.scrollTop = chat.scrollHeight; }
  const d = BOT_DATA[curNiche];
  if (act === "price") botSay({ text: d.price, buttons: [{ label: "📅 Записаться", act: "book" }, { label: "🧾 Собрать заявку", act: "lead" }] });
  else if (act === "book") botSay({ text: d.book, buttons: [{ label: "13:00", act: "lead" }, { label: "15:00", act: "lead" }, { label: "17:00", act: "lead" }] });
  else if (act === "photo") botSay({ text: d.photo, photo: null, buttons: [{ label: "💰 Да, посчитать", act: "price" }] });
  else if (act === "lead") botSay({ text: "Готово: карточка заявки собрана — параметры, сумма и удобное время. Отправляю владельцу в Telegram.", buttons: [{ label: "↩ В меню", act: "menu" }], push: d.push });
  else if (act === "menu") botSay({ text: "Чем помочь?", buttons: menuBtns() });
}
function startBot(instant) {
  botStarted = true; gen++;
  const d = BOT_DATA[curNiche];
  chat.innerHTML = "";
  botSay({ text: d.hello, buttons: menuBtns(), instant });
}
$("#tgForm").addEventListener("submit", e => {
  e.preventDefault();
  const inp = $("#tgInput");
  const v = inp.value.trim(); if (!v) return;
  inp.value = "";
  const w = document.createElement("div"); w.className = "tg-msg-wrap user";
  w.innerHTML = `<div class="tg-msg">${esc(v)}<span class="tg-meta">${nowTime()} ✓✓</span></div>`;
  chat.appendChild(w); chat.scrollTop = chat.scrollHeight;
  const l = v.toLowerCase();
  if (/цена|прайс|сколько|стоим|стоит/.test(l)) botAction("price");
  else if (/запис|время|окно|приед/.test(l)) botAction("book");
  else if (/фото|пример|работ/.test(l)) botAction("photo");
  else if (/заявк|смет|расчёт|расчет/.test(l)) botAction("lead");
  else if (/привет|здрав|хай|hello/.test(l)) botAction("menu", "↩ В меню");
  else botSay({ text: "Понял! Быстрее всего — через кнопки ниже 👇", buttons: menuBtns() });
});
$$("#tgNiches [data-bot-niche]").forEach(b => b.addEventListener("click", () => {
  $$("#tgNiches [data-bot-niche]").forEach(x => x.classList.remove("active"));
  b.classList.add("active"); curNiche = b.dataset.botNiche;
  startBot(true);
}));

/* ---------- loss calc ---------- */
const lv = $("#lossVisits"), lc = $("#lossCheck");
function computeLoss() {
  const visits = Math.max(0, Math.min(100000, Number(lv.value) || 0));
  const check = Math.max(0, Math.min(1000000, Number(lc.value) || 0));
  const missed = visits > 0 ? Math.max(1, Math.round((visits / 12) * 4.3)) : 0;
  animateMoney($("#lossMonth"), missed * check);
  const pay = $("#lossPayback");
  if (check > 0) {
    const n = Math.max(1, Math.ceil(3000 / check));
    const word = (n % 10 === 1 && n % 100 !== 11) ? "заказа" : "заказов";
    pay.textContent = n <= 1 ? "уже с 1-го заказа" : `с ${n}-го ${word}`;
  } else pay.textContent = "введите чек";
}
lv.addEventListener("input", computeLoss);
lc.addEventListener("input", computeLoss);
computeLoss();

/* ---------- configurator ---------- */
const CFG_PRESETS = { start: ["site"], hit: ["site", "calc", "wow", "booking", "pack"], max: ["site", "calc", "wow", "service", "booking", "visual", "bot", "pack"] };
const tgLink = msg => "https://t.me/fonys123?text=" + encodeURIComponent(msg);
function updateConfig() {
  const all = $$("#scopeList .scope-item");
  const chosen = $$("#scopeList .scope-item.active");
  let raw = 0, days = 0; const titles = [], keys = [];
  chosen.forEach(el => {
    raw += Number(el.dataset.price); days += Number(el.dataset.days);
    titles.push(el.dataset.title); keys.push(el.dataset.key);
  });
  const has = chosen.length >= 3;
  const disc = has ? Math.round(raw * .15) : 0;
  const sum = raw - disc;
  animateMoney($("#cfgTotal"), sum);
  // preset highlight
  const sorted = [...keys].sort().join(",");
  $$("#presetBar .preset-btn").forEach(btn => {
    const pk = [...(CFG_PRESETS[btn.dataset.preset] || [])].sort().join(",");
    btn.classList.toggle("active", pk === sorted);
  });
  const badge = $("#cfgCountBadge");
  badge.textContent = `Выбрано: ${chosen.length} из ${all.length}`;
  badge.classList.remove("pop"); void badge.offsetWidth; badge.classList.add("pop");
  // bundle meter
  $("#cfgBundleFill").style.width = Math.min(100, (chosen.length / 3) * 100) + "%";
  $("#cfgBundleLabel").textContent = has
    ? `Комплект собран: −${disc.toLocaleString("ru-RU").replace(" "," ")} ₽ ✓`
    : `Ещё ${3 - chosen.length} ${3 - chosen.length === 1 ? "модуль" : "модуля"} — скидка за комплект −15% (одна на заказ)`;
  $("#cfgDiscNote").textContent = has ? "−15% одна на заказ ✓" : "от 3 позиций";
  const daysText = sum === 0 ? "—" : days <= 1.2 ? "1 день" : days <= 2.5 ? "1–2 дня" : days <= 3.5 ? "2–3 дня" : "3–5 дней";
  $("#cfgDays").textContent = daysText;
  const note = has ? ` (со скидкой комплекта −15%, одна на заказ)` : "";
  const msg = titles.length
    ? `Привет! Собрал проект в конструкторе на zinsikatsu.ru:\n• Модули: ${titles.join(", ")}\n• Ориентир: ${sum.toLocaleString("ru-RU").replace(" "," ")} ₽${note}\n• Срок запуска: ${daysText}\nОбсудим бесплатный черновик за 24ч!`
    : "Привет! Пришёл с zinsikatsu.ru — хочу сайт, калькулятор или бот под мой бизнес.";
  $("#cfgMsg").textContent = msg;
  const link = tgLink(msg);
  $("#sendCfgBtn").href = link;
  $("#ftrTg").href = link;
  $("#finalTgBtn").href = link;
}
$$("#presetBar .preset-btn").forEach(btn => btn.addEventListener("click", () => {
  const keys = new Set(CFG_PRESETS[btn.dataset.preset] || []);
  $$("#scopeList .scope-item").forEach(it => it.classList.toggle("active", keys.has(it.dataset.key)));
  updateConfig();
  toast("Применена связка: " + btn.querySelector("strong").textContent);
}));
$$("#scopeList .scope-item").forEach(it => it.addEventListener("click", () => {
  it.classList.toggle("active");
  updateConfig();
}));
function fallbackCopy(txt) {
  try {
    const ta = document.createElement("textarea");
    ta.value = txt; ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:-9999px;opacity:0";
    document.body.appendChild(ta); ta.select();
    document.execCommand("copy"); document.body.removeChild(ta);
    toast("Скопировано ✓");
  } catch (e) { toast("Скопируйте вручную: @fonys123"); }
}
$("#copyCfgBtn").addEventListener("click", () => {
  const txt = $("#cfgMsg").textContent;
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(() => toast("Скопировано ✓")).catch(() => fallbackCopy(txt));
  else fallbackCopy(txt);
});
updateConfig();

/* ---------- aura cursor (desktop): double ring + click burst ---------- */
(() => {
  if (RM || !matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  const ring = document.createElement("div");
  ring.id = "curRing"; document.body.appendChild(ring);
  const ring2 = document.createElement("div");
  ring2.id = "curRing2"; document.body.appendChild(ring2);
  let mx = -100, my = -100, rx = -100, ry = -100, rx2 = -100, ry2 = -100, shown = false;
  let cRaf = 0;
  document.addEventListener("pointermove", e => {
    mx = e.clientX; my = e.clientY;
    if (!shown) { shown = true; rx = rx2 = mx; ry = ry2 = my; ring.classList.add("on"); ring2.classList.add("on"); }
    if (cRaf) return;
    const tg = e.target;
    cRaf = requestAnimationFrame(() => {
      cRaf = 0;
      ring.classList.toggle("big", !!(tg.closest && tg.closest("a,button,summary,input,.cube-stage,.lab-tab,.preset-btn,.scope-item")));
    });
  }, { passive: true });
  document.addEventListener("pointerdown", e => {
    for (let i = 0; i < 6; i++) {
      const c = document.createElement("i");
      c.className = "cburst";
      const a = (i / 6) * Math.PI * 2 + Math.random() * .6, d = 26 + Math.random() * 26;
      c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px";
      c.style.setProperty("--dx", (Math.cos(a) * d).toFixed(0) + "px");
      c.style.setProperty("--dy", (Math.sin(a) * d).toFixed(0) + "px");
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 560);
    }
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => { ring.classList.remove("on"); ring2.classList.remove("on"); shown = false; });
  const loop = () => {
    rx += (mx - rx) * .22; ry += (my - ry) * .22;
    rx2 += (mx - rx2) * .1; ry2 += (my - ry2) * .1;
    ring.style.transform = `translate3d(${rx.toFixed(1)}px,${ry.toFixed(1)}px,0) translate(-50%,-50%)`;
    ring2.style.transform = `translate3d(${rx2.toFixed(1)}px,${ry2.toFixed(1)}px,0) translate(-50%,-50%)`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();

/* ---------- hero spotlight + wordmark 3D tilt parallax ---------- */
(() => {
  if (RM) return;
  const hero = $(".hero"), spot = $(".hero-spot"), word = $(".hero-word");
  let spotRaf = 0, spotX = 0, spotY = 0;
  if (hero && spot) hero.addEventListener("pointermove", e => {
    spotX = e.clientX; spotY = e.clientY;
    if (spotRaf) return;
    spotRaf = requestAnimationFrame(() => {
      spotRaf = 0;
      const r = hero.getBoundingClientRect();
      spot.style.setProperty("--sx", (((spotX - r.left) / r.width) * 100).toFixed(1) + "%");
      spot.style.setProperty("--sy", (((spotY - r.top) / r.height) * 100).toFixed(1) + "%");
    });
  }, { passive: true });
  if (!word) return;
  let tgtRY = 0, tgtRX = 0, curRY = 0, curRX = 0, rafW = null, lastY = scrollY, velS = 0;
  if (hero && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    hero.addEventListener("pointermove", e => {
      const r = hero.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5;
      const py = (e.clientY - r.top) / r.height - .5;
      tgtRY = px * 5.5; tgtRX = -py * 3.5;
      kickW();
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { tgtRY = 0; tgtRX = 0; kickW(); });
  }
  const render = () => {
    rafW = null;
    const y = window.scrollY;
    const dv = Math.max(-24, Math.min(24, y - lastY)); lastY = y;
    velS += (dv - velS) * .12;
    const ty = Math.max(-22, -y * .03);
    curRY += (tgtRY - curRY) * .09;
    curRX += (tgtRX - curRX) * .09;
    const tilt = RM ? 0 : Math.max(-7, Math.min(7, velS * .32));
    word.style.transform = `translateY(${ty.toFixed(1)}px) perspective(1100px) rotateY(${curRY.toFixed(2)}deg) rotateX(${(curRX + tilt).toFixed(2)}deg) skewX(${(-tilt * .22).toFixed(2)}deg)`;
    if (Math.abs(tgtRY - curRY) > .01 || Math.abs(tgtRX - curRX) > .01 || (!RM && Math.abs(velS) > .05)) kickW();
  };
  const kickW = () => { if (!rafW) rafW = requestAnimationFrame(render); };
  addEventListener("scroll", kickW, { passive: true });
  kickW();
})();

/* ---------- h2 word-mask stagger ---------- */
(() => {
  if (RM) return;
  $$("h2").forEach(h2 => {
    let n = 0;
    const splitNode = node => {
      if (node.nodeType === 3) {
        const parts = node.textContent.split(/(\s+)/);
        if (!parts.some(p => p.trim())) return;
        const frag = document.createDocumentFragment();
        parts.forEach(part => {
          if (!part) return;
          if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement("span"); w.className = "w";
          const inner = document.createElement("i");
          inner.textContent = part;
          w.style.transitionDelay = (n * 45) + "ms";
          w.appendChild(inner); frag.appendChild(w); n++;
        });
        node.replaceWith(frag);
      } else if (node.nodeType === 1 && node.tagName !== "BR") {
        [...node.childNodes].forEach(splitNode);
      }
    };
    [...h2.childNodes].forEach(splitNode);
    h2.classList.add("split");
  });
})();

/* ---------- 3D tilt on step/svc cards ---------- */
(() => {
  if (RM || !matchMedia("(hover:hover)").matches) return;
  $$(".step, .svc, .cmp, .gain, .stat").forEach(c => {
    c.addEventListener("pointerenter", () => c.classList.add("tilt-live"));
    c.addEventListener("pointermove", e => {
      const r = c.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5;
      const py = (e.clientY - r.top) / r.height - .5;
      c.style.transform = `perspective(950px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-3px)`;
    });
    c.addEventListener("pointerleave", () => { c.classList.remove("tilt-live"); c.style.transform = ""; });
  });
})();

/* ---------- sticky CTA (desktop): hero → configurator, hides over final ---------- */
(() => {
  const sc = $("#stickyCta"), cfg = $("#configurator"), fin = $(".final");
  if (!sc || !cfg || !fin) return;
  const upd = () => {
    const y = scrollY, vh = innerHeight;
    const cfgTop = cfg.offsetTop, cfgBot = cfgTop + cfg.offsetHeight;
    const inCfg = y + vh > cfgTop + 120 && y < cfgBot - 120;
    const nearFinal = y > fin.offsetTop - vh * .6;
    sc.classList.toggle("show", y > vh * .85 && !inCfg && !nearFinal);
  };
  addEventListener("scroll", upd, { passive: true });
  addEventListener("resize", upd);
  upd();
})();

/* ---------- scrollspy: active nav link ---------- */
(() => {
  const links = {};
  $$("header nav a[href^='#']").forEach(a => links[a.getAttribute("href").slice(1)] = a);
  const clear = () => $$("header nav a").forEach(a => a.classList.remove("active"));
  const spy = new IntersectionObserver(es => es.forEach(en => {
    const link = links[en.target.id];
    if (en.isIntersecting) {
      clear();
      if (link) link.classList.add("active");
    }
  }), { rootMargin: "-45% 0px -50% 0px" });
  ["lab", "capabilities", "compare", "configurator", "faq"].forEach(id => {
    const el = document.getElementById(id);
    if (el) spy.observe(el);
  });
  const hero = $(".hero");
  if (hero) spy.observe(hero);
})();

/* ---------- before/after: knob breathes until first touch ---------- */
(() => {
  const ba = $("#baBox");
  if (ba) ["pointerdown", "touchstart", "keydown"].forEach(ev =>
    ba.addEventListener(ev, () => ba.classList.add("touched"), { once: true, passive: true }));
})();

/* ---------- faq: close others ---------- */
$$("details.faq").forEach(d => d.addEventListener("toggle", () => {
  if (d.open) $$("details.faq").forEach(o => { if (o !== d) o.open = false; });
}));

/* ----------3D cube: auto + scroll + drag ---------- */
(() => {
  const stage = $("#cubeStage"), cube = $("#cube");
  if (!stage || !cube) return;
  const mobileCube = () => matchMedia("(max-width: 680px)").matches;
  let autoY = 24, scrollY = 0, dragY = 0, dragX = -16;
  let curY = autoY, curX = dragX;
  let dragging = false, lx = 0, ly = 0, visible = false, raf = null;
  cube.style.transform = `rotateX(${curX}deg) rotateY(${curY}deg)`;
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }, { rootMargin: "80px" });
  io.observe(stage);
  stage.addEventListener("pointerdown", e => { dragging = true; lx = e.clientX; ly = e.clientY; try { stage.setPointerCapture(e.pointerId); } catch (_) {} });
  stage.addEventListener("pointermove", e => {
    if (!dragging) return;
    dragY += (e.clientX - lx) * .5;
    dragX = Math.max(-70, Math.min(70, dragX - (e.clientY - ly) * .35));
    lx = e.clientX; ly = e.clientY;
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(ev => stage.addEventListener(ev, () => dragging = false));
  stage.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") { autoY -= 18; }
    else if (e.key === "ArrowRight") { autoY += 18; }
    else if (e.key === "ArrowUp") { dragX = Math.min(70, dragX + 10); }
    else if (e.key === "ArrowDown") { dragX = Math.max(-70, dragX - 10); }
    else return;
    e.preventDefault();
    kick();
  });
  let scRaf = 0;
  function onScroll() {
    if (mobileCube()) { scrollY = 0; return; }
    if (scRaf) return;
    scRaf = requestAnimationFrame(() => {
      scRaf = 0;
      const r = stage.getBoundingClientRect();
      const p = 1 - (r.top + r.height / 2) / innerHeight;
      scrollY = Math.max(-1.2, Math.min(1.2, p)) * 220;
    });
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  function kick() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop); }
  function loop() {
    raf = null;
    if (!visible || document.hidden) return;
    if (!dragging && !RM && !mobileCube()) autoY += .22;
    curY += (autoY + scrollY + dragY - curY) * .09;
    curX += (dragX - curX) * .1;
    cube.style.transform = `rotateX(${curX.toFixed(2)}deg) rotateY(${curY.toFixed(2)}deg)`;
    raf = requestAnimationFrame(loop);
  }
  document.addEventListener("visibilitychange", kick);
})();

/* ---------- stat count-up ---------- */
$$("[data-count]").forEach(el => {
  const target = Number(el.dataset.count), suf = el.dataset.suffix || "";
  const ob = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    ob.disconnect();
    if (RM) { el.textContent = target + suf; return; }
    const t0 = performance.now(), dur = 950;
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur), e2 = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(target * e2) + suf;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: .4 });
  ob.observe(el);
});
/* ---------- WAVE 3: hero heavy voltage field (canvas v2) ---------- */
(() => {
  if (RM) return;
  const cv = document.getElementById("heroFx");
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, pts = [], orbs = [], stars = [], raf = null, vis = false,
      mx = -9999, my = -9999, t = 0,
      arcs = [], rings = [], streaks = [], glyphs = [], lastArc = 0, lastRing = 0, lastStreak = 0;
  function resize() {
    const dpr = Math.min(innerWidth < 900 ? 1.5 : 2, window.devicePixelRatio || 1);
    const r = cv.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.max(30, Math.min(110, Math.round(W * H / 12000)));
    pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .42, vy: (Math.random() - .5) * .42, r: Math.random() * 1.8 + .6 }));
    orbs = Array.from({ length: Math.max(6, Math.min(12, Math.round(W / 130))) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 16 + Math.random() * 34, vx: (Math.random() - .5) * .16, vy: (Math.random() - .5) * .16, ph: Math.random() * 6.28 }));
    stars = Array.from({ length: 34 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.1 + .3, ph: Math.random() * 6.28, sp: .6 + Math.random() * 1.6 }));
    arcs = []; rings = []; streaks = [];
    glyphs = Array.from({ length: Math.min(26, Math.round(W / 64)) }, () => ({ x: Math.random() * W, y: Math.random() * H, v: .08 + Math.random() * .2, ch: "01{}<>/#;:".charAt(Math.floor(Math.random() * 10)), a: .07 + Math.random() * .13, s: 9 + Math.random() * 5 }));
  }
  /* wow: rotating 3D wireframe icosahedron (same rAF loop, ~30 edges) */
  const ICO = (() => {
    const q = (1 + Math.sqrt(5)) / 2;
    const V = [[-1,q,0],[1,q,0],[-1,-q,0],[1,-q,0],[0,-1,q],[0,1,q],[0,-1,-q],[0,1,-q],[q,0,-1],[q,0,1],[-q,0,-1],[-q,0,1]];
    const E = [];
    for (let i = 0; i < 12; i++) for (let k = i + 1; k < 12; k++) {
      const d = Math.hypot(V[i][0]-V[k][0], V[i][1]-V[k][1], V[i][2]-V[k][2]);
      if (d < 2.1) E.push([i, k]);
    }
    return { V, E };
  })();
  let wx = 0, wy = 0;
  function drawIcosa(tt) {
    const R = Math.min(W, H) * (W < 760 ? .21 : .22);
    const cx = W * (W < 760 ? .52 : .76), cy = H * (W < 760 ? .3 : .4);
    wx += ((mx < -999 ? 0 : (mx / W - .5)) - wx) * .04;
    wy += ((my < -999 ? 0 : (my / H - .5)) - wy) * .04;
    const a1 = tt * .22 + wx * 1.15, a2 = tt * .31 + wy * .95;
    const P = ICO.V.map(v => {
      const y1 = v[1] * Math.cos(a1) - v[2] * Math.sin(a1), z1 = v[1] * Math.sin(a1) + v[2] * Math.cos(a1);
      const x2 = v[0] * Math.cos(a2) + z1 * Math.sin(a2), z2 = -v[0] * Math.sin(a2) + z1 * Math.cos(a2);
      const f = 2.7 / (2.7 + z2 * .28);
      return [cx + x2 * R * .5 * f, cy + y1 * R * .5 * f, z2];
    });
    ctx.lineWidth = 1;
    for (const [i, k] of ICO.E) {
      const za = (P[i][2] + P[k][2]) / 2;
      const al = Math.max(.05, Math.min(.42, .2 - za * .09));
      ctx.strokeStyle = "rgba(255,140,60," + al.toFixed(3) + ")";
      ctx.beginPath(); ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[k][0], P[k][1]); ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const al = Math.max(.08, Math.min(.5, .26 - P[i][2] * .1));
      ctx.fillStyle = "rgba(255,190,120," + al.toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(P[i][0], P[i][1], 1.7, 0, 6.2832); ctx.fill();
    }
    ctx.setLineDash([3, 8]);
    ctx.lineDashOffset = -tt * 10;
    ctx.strokeStyle = "rgba(255,140,60,.15)";
    ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.06, R * .34, -.18, 0, 6.2832); ctx.stroke();
    ctx.setLineDash([]);
  }
  function step(now) {
    raf = null;
    if (!vis || document.hidden) return;
    t = now * .001;
    ctx.clearRect(0, 0, W, H);
    for (const g of glyphs) {
      g.y -= g.v;
      if (g.y < -16) { g.y = H + 16; g.x = Math.random() * W; }
      ctx.font = g.s.toFixed(1) + "px JBMono,monospace";
      ctx.fillStyle = "rgba(255,170,90," + g.a.toFixed(3) + ")";
      ctx.fillText(g.ch, g.x, g.y);
    }
    for (const s of stars) {
      const a = .14 + .24 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      ctx.fillStyle = "rgba(255,235,220," + a.toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
    }
    for (const o of orbs) {
      o.x += o.vx; o.y += o.vy;
      if (o.x < -60) o.x = W + 60; if (o.x > W + 60) o.x = -60;
      if (o.y < -60) o.y = H + 60; if (o.y > H + 60) o.y = -60;
      const pr = o.r * (1 + .12 * Math.sin(t * .9 + o.ph));
      const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, pr);
      g.addColorStop(0, "rgba(255,113,30,.16)");
      g.addColorStop(1, "rgba(255,113,30,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(o.x, o.y, pr, 0, 6.2832); ctx.fill();
    }
    drawIcosa(t);
    const LINK = 12100;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      a.x += a.vx; a.y += a.vy;
      if (a.x < 0 || a.x > W) { a.vx *= -1; a.x = Math.max(0, Math.min(W, a.x)); }
      if (a.y < 0 || a.y > H) { a.vy *= -1; a.y = Math.max(0, Math.min(H, a.y)); }
      const dx = a.x - mx, dy = a.y - my, d2 = dx * dx + dy * dy;
      if (d2 < 16900 && d2 > 1) { const d = Math.sqrt(d2), f = (130 - d) / 130 * .9; a.x += dx / d * f; a.y += dy / d * f; }
      for (let k = i + 1; k < pts.length; k++) {
        const b = pts[k], ax = a.x - b.x, ay = a.y - b.y, dd = ax * ax + ay * ay;
        if (dd < LINK) {
          ctx.strokeStyle = "rgba(255,113,30," + ((1 - dd / LINK) * .2).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      ctx.fillStyle = "rgba(255,138,56,.65)";
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.2832); ctx.fill();
    }
    if (now - lastArc > 2400 + Math.random() * 1800) {
      lastArc = now;
      arcs.push({ x: Math.random() * W, y: Math.random() * H, life: 1 });
    }
    for (let i = arcs.length - 1; i >= 0; i--) {
      const a = arcs[i]; a.life -= .022;
      if (a.life <= 0) { arcs.splice(i, 1); continue; }
      ctx.strokeStyle = "rgba(255,170,90," + (a.life * .8).toFixed(3) + ")";
      ctx.lineWidth = 1.6;
      ctx.shadowColor = "rgba(255,113,30,.9)"; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.moveTo(a.x, a.y);
      let px = a.x, py = a.y; const L = 150 + Math.random() * 120;
      for (let g2 = 0; g2 < 6; g2++) { px += (Math.random() - .3) * (L / 6) * 1.6; py += (Math.random() - .5) * (L / 6); ctx.lineTo(px, py); }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    if (now - lastRing > 2900) { lastRing = now; rings.push({ x: Math.random() * W, y: Math.random() * H, r: 0, life: 1 }); }
    for (let i = rings.length - 1; i >= 0; i--) {
      const rr = rings[i]; rr.r += 1.6; rr.life -= .014;
      if (rr.life <= 0) { rings.splice(i, 1); continue; }
      ctx.strokeStyle = "rgba(255,113,30," + (rr.life * .3).toFixed(3) + ")";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(rr.x, rr.y, rr.r, 0, 6.2832); ctx.stroke();
    }
    if (now - lastStreak > 5200) { lastStreak = now; streaks.push({ x: -140, y: Math.random() * H, v: 9 + Math.random() * 7, len: 170 + Math.random() * 160, life: 1 }); }
    for (let i = streaks.length - 1; i >= 0; i--) {
      const st = streaks[i]; st.x += st.v; st.life -= .008;
      if (st.x > W + 200 || st.life <= 0) { streaks.splice(i, 1); continue; }
      const g = ctx.createLinearGradient(st.x - st.len, st.y, st.x, st.y);
      g.addColorStop(0, "rgba(255,140,60,0)");
      g.addColorStop(1, "rgba(255,200,150," + (st.life * .5).toFixed(3) + ")");
      ctx.strokeStyle = g; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(st.x - st.len, st.y); ctx.lineTo(st.x, st.y); ctx.stroke();
    }
    raf = requestAnimationFrame(step);
  }
  function kick() { if (!raf && vis && !document.hidden) raf = requestAnimationFrame(step); }
  new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) kick(); }, { rootMargin: "80px" }).observe(cv);
  document.addEventListener("visibilitychange", kick);
  let rt = null;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(resize, 160); }, { passive: true });
  const hero = cv.closest(".hero");
  if (hero) hero.addEventListener("pointermove", e => {
    const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
  }, { passive: true });
  if (hero) hero.addEventListener("pointerleave", () => { mx = my = -9999; });
  resize(); kick();
})();

/* ---------- WAVE 2: hero mouse-depth parallax ---------- */
(() => {
  if (RM || !matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const layers = [
    [hero.querySelector(".trust-tape"), 6, 4],
    [hero.querySelector("h1"), 10, 6],
    [hero.querySelector(".hero-cta"), 13, 8]
  ].filter(l => l[0]);
  hero.addEventListener("pointermove", e => {
    const r = hero.getBoundingClientRect();
    const mx = (e.clientX - r.left) / r.width - .5;
    const my = (e.clientY - r.top) / r.height - .5;
    layers.forEach(([el, ax, ay]) => {
      el.style.transform = `translate3d(${(mx * ax * 2).toFixed(1)}px,${(my * ay * 2).toFixed(1)}px,0)`;
    });
  }, { passive: true });
  hero.addEventListener("pointerleave", () => layers.forEach(([el]) => { el.style.transform = ""; }));
})();

/* ---------- WAVE 2: section index parallax ---------- */
(() => {
  if (RM) return;
  const nums = $$(".sec-num");
  if (!nums.length) return;
  let ticking = false;
  const upd = () => {
    ticking = false;
    const vh = innerHeight;
    nums.forEach(n => {
      const r = n.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const p = (r.top + r.height / 2 - vh / 2) / vh;
      n.style.transform = `translate3d(0,${(-p * 46).toFixed(1)}px,0)`;
    });
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
  addEventListener("resize", upd, { passive: true });
  upd();
})();

/* ---------- WAVE 2: side dots scrollspy ---------- */
(() => {
  const dots = document.getElementById("dots");
  if (!dots) return;
  const links = {};
  $$("a", dots).forEach(a => links[a.getAttribute("href").slice(1)] = a);
  const clear = () => $$("a", dots).forEach(a => { a.classList.remove("active"); a.removeAttribute("aria-current"); });
  const spy = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { clear(); const a = links[en.target.id]; if (a) { a.classList.add("active"); a.setAttribute("aria-current", "true"); } }
  }), { rootMargin: "-42% 0px -52% 0px" });
  Object.keys(links).forEach(id => { const s = document.getElementById(id); if (s) spy.observe(s); });
})();

})();



/* ---------- scroll progress bar ---------- */
(() => {
  const bar = document.getElementById("scrollProg");
  if (!bar) return;
  const upd = () => {
    const d = document.documentElement;
    const p = d.scrollTop / Math.max(1, d.scrollHeight - d.clientHeight);
    bar.style.transform = "scaleX(" + Math.min(1, Math.max(0, p)).toFixed(4) + ")";
  };
  addEventListener("scroll", upd, { passive: true });
  addEventListener("resize", upd, { passive: true });
  upd();
})();


/* ---------- PROFIT: exit-intent дожим уходящих ---------- */
(() => {
  const pop = document.getElementById("exitPop");
  if (!pop) return;
  let seen = false;
  try { seen = sessionStorage.getItem("zxExit") === "1"; } catch (e) {}
  if (seen) return;
  const open = () => {
    if (pop.classList.contains("show")) return;
    try { if (sessionStorage.getItem("zxExit") === "1") return; } catch (e) {}
    pop.classList.add("show");
    pop.setAttribute("aria-hidden", "false");
    try { sessionStorage.setItem("zxExit", "1"); } catch (e) {}
    const f = document.getElementById("exitCfg");
    if (f) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) {} }, 80);
  };
  const close = () => { pop.classList.remove("show"); pop.setAttribute("aria-hidden", "true"); };
  document.addEventListener("mouseout", e => {
    if (e.clientY <= 4 && !e.relatedTarget) open();
  });
  /* mobile: 25s+ on page, visited deep section, then fast scroll back to the top = leaving signal */
  let dw0 = Date.now(), lastY = scrollY, upFrom = -1, upT0 = 0, deep = 0;
  addEventListener("scroll", () => {
    const y = scrollY, now = Date.now();
    if (y > deep) deep = y;
    if (y < lastY && now - dw0 > 25000 && y < innerHeight * 1.6 && deep > innerHeight * 2.2) {
      if (upFrom < 0 || now - upT0 > 700) { upFrom = y; upT0 = now; }
      else if (upFrom - y >= 260) { open(); upFrom = -1; }
    } else upFrom = -1;
    lastY = y;
  }, { passive: true });
  const x = document.getElementById("exitClose"), x2 = document.getElementById("exitClose2");
  x && x.addEventListener("click", close);
  x2 && x2.addEventListener("click", close);
  const cfgLink = document.getElementById("exitCfg");
  cfgLink && cfgLink.addEventListener("click", close);
  pop.addEventListener("click", e => { if (e.target === pop) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
})();

/* ---------- INTRO v5: count-up 24 ---------- */
(() => {
  const el = document.getElementById("introNum");
  if (!el) return;
  let raf = 0;
  const run24 = () => {
    cancelAnimationFrame(raf);
    const t0 = performance.now(), dur = 1500;
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = String(Math.round((1 - Math.pow(1 - k, 3)) * 24));
      if (k < 1) raf = requestAnimationFrame(tick);
      else el.textContent = "24";
    };
    raf = requestAnimationFrame(tick);
  };
  window.addEventListener("intro-start", run24);
  // первый показ: событие intro-start уже прошло (runIntro выше по файлу) — стартуем сами
  const root = document.getElementById("intro");
  if (root && !root.classList.contains("out") && !root.classList.contains("run") === false) run24();
})();

/* ---------- perf: пауза infinite-анимаций вне вьюпорта ---------- */
(() => {
  if (!("IntersectionObserver" in window)) return;
  const els = document.querySelectorAll(".fc,.fo1,.fo2,.fb1,.fb2,.fb3,.sec-num,.deco-orbit,.final-btns .btn--main,.ba-knob");
  if (!els.length) return;
  const io = new IntersectionObserver(es => {
    for (const x of es) x.target.classList.toggle("anim-off", !x.isIntersecting);
  }, { rootMargin: "60px" });
  els.forEach(el => io.observe(el));
  /* ---------- kinetic tickers (IO-gated marquee) ---------- */
  {
    const RMK = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelectorAll(".ticker").forEach(tk => {
      if (RMK) { tk.dataset.live = "0"; return; }
      new IntersectionObserver(es => es.forEach(en => { tk.dataset.live = en.isIntersecting ? "1" : "0"; }), { rootMargin: "120px" }).observe(tk);
    });
  }
})();
/* ---------- WOW DECOR LAYER v1 (2026-12-31): finWire globe / asciiWave / wow-io / card tilt — self-contained ---------- */
(() => {
  const RMK = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const qs = s => document.querySelectorAll(s);

  /* IO gate: .wow-io gets .in + .wow-in once visible */
  const els = qs(".wow-io");
  if (RMK || !("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in", "wow-in")); }
  else {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add("in", "wow-in"); io.unobserve(en.target); }
    }), { rootMargin: "60px" });
    els.forEach(e => io.observe(e));
  }

  /* 3D wire globe behind final CTA (IO-gated, 30fps cap) */
  const fw = document.getElementById("finWire");
  if (fw && fw.getContext) {
    const c2 = fw.getContext("2d");
    let W2 = 0, H2 = 0, raf2 = 0, vis2 = false, t02 = 0, last2 = 0;
    const rs = () => {
      const dpr = Math.min(innerWidth < 900 ? 1.5 : 2, window.devicePixelRatio || 1);
      const r = fw.getBoundingClientRect();
      W2 = Math.max(1, r.width); H2 = Math.max(1, r.height);
      fw.width = Math.round(W2 * dpr); fw.height = Math.round(H2 * dpr);
      c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const globe = now => {
      raf2 = 0;
      if (!vis2 || document.hidden) return;
      if (now - last2 < 33) { raf2 = requestAnimationFrame(globe); return; }
      last2 = now;
      const t = (now - t02) / 1000;
      c2.clearRect(0, 0, W2, H2);
      const R = Math.min(W2, H2) * .58, cx = W2 * .84, cy = H2 * .5, sq = .34;
      c2.lineWidth = 1;
      c2.strokeStyle = "rgba(205,88,25,.36)";
      c2.beginPath(); c2.arc(cx, cy, R, 0, 6.2832); c2.stroke();
      for (let k = 1; k <= 4; k++) {
        const lat = k * Math.PI / 7;
        c2.strokeStyle = "rgba(205,88,25," + (.21 + .07 * Math.sin(t * .8 + k)).toFixed(3) + ")";
        const lr = Math.abs(R * Math.cos(lat));
        c2.beginPath();
        c2.ellipse(cx, cy + R * Math.sin(lat) * sq, lr, lr * sq, 0, 0, 6.2832);
        c2.stroke();
        c2.beginPath();
        c2.ellipse(cx, cy - R * Math.sin(lat) * sq, lr, lr * sq, 0, 0, 6.2832);
        c2.stroke();
      }
      for (let k = 0; k < 6; k++) {
        const rx = Math.abs(Math.cos(t * .16 + k * Math.PI / 6));
        c2.strokeStyle = "rgba(205,88,25," + (.17 + rx * .24).toFixed(3) + ")";
        c2.beginPath();
        c2.ellipse(cx, cy, Math.max(.01, R * rx), R, 0, 0, 6.2832);
        c2.stroke();
      }
      raf2 = requestAnimationFrame(globe);
    };
    if (RMK) { rs(); t02 = 1700; vis2 = true; globe(1700); vis2 = false; }
    else {
      new IntersectionObserver(es => {
        vis2 = es[0].isIntersecting;
        if (vis2) { rs(); if (!t02) t02 = performance.now(); if (!raf2) raf2 = requestAnimationFrame(globe); }
        else if (raf2) { cancelAnimationFrame(raf2); raf2 = 0; }
      }, { rootMargin: "80px" }).observe(fw);
      addEventListener("resize", () => { if (vis2) rs(); }, { passive: true });
    }
  }

  /* terminal ASCII wave above footer (IO-gated, 24fps cap) */
  const aw = document.getElementById("asciiWave");
  if (aw && aw.getContext && !RMK) {
    const c3 = aw.getContext("2d");
    const CH = "·:+*#";
    let W3 = 0, H3 = 0, raf3 = 0, vis3 = false, t03 = 0, last3 = 0;
    const rs3 = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = aw.getBoundingClientRect();
      W3 = Math.max(1, r.width); H3 = Math.max(1, r.height);
      aw.width = Math.round(W3 * dpr); aw.height = Math.round(H3 * dpr);
      c3.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const wave = now => {
      raf3 = 0;
      if (!vis3 || document.hidden) return;
      if (now - last3 < 42) { raf3 = requestAnimationFrame(wave); return; }
      last3 = now;
      const t = (now - t03) / 1000;
      c3.clearRect(0, 0, W3, H3);
      c3.font = "10px JBMono,monospace";
      const step = 9, mid = H3 * .58;
      for (let x = 4; x < W3; x += step) {
        const s1 = Math.sin(x * .028 + t * 1.5), s2 = Math.sin(x * .011 - t * .6);
        const y = mid + s1 * 9 + s2 * 6;
        const mag = Math.abs(s1 + s2) / 2;
        const ch = CH[Math.min(4, Math.floor(mag * 5.4))];
        c3.fillStyle = "rgba(255,140,60," + (.1 + mag * .3).toFixed(3) + ")";
        c3.fillText(ch, x, y);
      }
      raf3 = requestAnimationFrame(wave);
    };
    new IntersectionObserver(es => {
      vis3 = es[0].isIntersecting;
      if (vis3) { rs3(); if (!t03) t03 = performance.now(); if (!raf3) raf3 = requestAnimationFrame(wave); }
      else if (raf3) { cancelAnimationFrame(raf3); raf3 = 0; }
    }, { rootMargin: "40px" }).observe(aw);
    addEventListener("resize", () => { if (vis3) rs3(); }, { passive: true });
  }

  /* 3D tilt + glare on cards (desktop fine pointer only, rAF-throttled) */
  if (!RMK && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    qs(".step,.svc,.gain,.cmp").forEach(card => {
      card.classList.add("tiltcard");
      const gl = document.createElement("i");
      gl.className = "card-glare"; gl.setAttribute("aria-hidden", "true");
      card.appendChild(gl);
      let raf4 = 0, tx = 0, ty = 0;
      const apply = () => {
        raf4 = 0;
        card.style.setProperty("--rx", (ty * -3.4).toFixed(2) + "deg");
        card.style.setProperty("--ry", (tx * 4.4).toFixed(2) + "deg");
        card.style.setProperty("--gx", (tx * 100 + 50).toFixed(1) + "%");
        card.style.setProperty("--gy", (ty * 100 + 50).toFixed(1) + "%");
        card.style.transform = "perspective(900px) rotateX(" + (ty * -3.4).toFixed(2) + "deg) rotateY(" + (tx * 4.4).toFixed(2) + "deg) translateY(-5px)";
      };
      card.addEventListener("pointerenter", () => { card.style.transition = "none"; }, { passive: true });
      card.addEventListener("pointermove", e => {
        const r = card.getBoundingClientRect();
        tx = Math.max(-.5, Math.min(.5, (e.clientX - r.left) / r.width - .5));
        ty = Math.max(-.5, Math.min(.5, (e.clientY - r.top) / r.height - .5));
        if (!raf4) raf4 = requestAnimationFrame(apply);
      }, { passive: true });
      card.addEventListener("pointerleave", () => {
        if (raf4) { cancelAnimationFrame(raf4); raf4 = 0; }
        card.style.transition = ""; card.style.transform = "";
        card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg");
        gl.style.opacity = "";
      }, { passive: true });
    });
  }
})();

/* ---------- SLIDER FALLBACK v1 (2027-01-01): programmatic before/after sketch if photos 404 — self-contained ---------- */
(() => {
  const draw = (cv, mode) => {
    if (!cv || !cv.getContext) return;
    const c = cv.getContext("2d");
    const r = cv.getBoundingClientRect();
    const W = Math.max(2, r.width), H = Math.max(2, r.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    if (mode === "before") {
      c.fillStyle = "#232329"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "rgba(242,239,232,.09)"; c.lineWidth = 1;
      for (let x = 0; x < W; x += 34) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
      for (let y = 0; y < H; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      c.strokeStyle = "rgba(242,239,232,.30)"; c.lineWidth = 2;
      c.strokeRect(W * .22, H * .30, W * .56, H * .40);
      c.beginPath(); c.moveTo(W * .22, H * .30); c.lineTo(W * .78, H * .70); c.stroke();
      c.beginPath(); c.moveTo(W * .78, H * .30); c.lineTo(W * .22, H * .70); c.stroke();
      c.fillStyle = "rgba(242,239,232,.42)";
      c.font = "700 11px JBMono,monospace"; c.letterSpacing = "2px";
      c.fillText("Ф О Т О   П О Д Г Р У Ж А Е Т С Я", W * .27 - 92, H * .5 - 34);
    } else {
      const g = c.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#17171b"); g.addColorStop(1, "#241407");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let k = 0; k < 5; k++) {
        c.strokeStyle = "rgba(255,122,26," + (.38 - k * .06).toFixed(2) + ")"; c.lineWidth = 1.5;
        c.beginPath();
        c.ellipse(W * .5, H * .52, W * (.10 + k * .075), H * (.10 + k * .075), 0, 0, 6.2832);
        c.stroke();
      }
      const gg = c.createRadialGradient(W * .5, H * .52, 0, W * .5, H * .52, W * .22);
      gg.addColorStop(0, "rgba(255,122,26,.30)"); gg.addColorStop(1, "rgba(255,122,26,0)");
      c.fillStyle = gg; c.beginPath(); c.arc(W * .5, H * .52, W * .22, 0, 6.2832); c.fill();
      c.fillStyle = "rgba(255,122,26,.85)";
      c.font = "800 11px JBMono,monospace";
      c.fillText("П О С Л Е   Р А Б О Т Ы", W * .73 - 62, H * .5 - 34);
    }
  };
  const ba = document.querySelector(".ba");
  if (!ba) return;
  const imgs = ba.querySelectorAll("img");
  if (!imgs.length) return;
  let broken = 0, done = 0;
  const paint = () => {
    const cvs = ba.querySelectorAll(".ba-fallback");
    draw(cvs[0], "before"); draw(cvs[1], "after");
  };
  const check = () => {
    done++;
    if (done === imgs.length && broken === imgs.length) {
      ba.classList.add("has-fallback");
      paint();
      addEventListener("resize", paint, { passive: true });
    }
  };
  imgs.forEach(im => {
    if (im.complete) { if (im.naturalWidth === 0) broken++; done++; }
    else im.addEventListener("error", () => { broken++; check(); }, { once: true });
  });
  if (done >= imgs.length && broken === imgs.length) { ba.classList.add("has-fallback"); paint(); }
})();

/* ---------- FUNNEL v1 (2027-01-01): event bus + draft persistence — self-contained ---------- */
(() => {
  const q = s => document.querySelector(s), qa = s => document.querySelectorAll(s);
  const track = (name, data) => {
    try {
      const e = { n: name, d: data || {}, t: Date.now() };
      (window.zxEvents = window.zxEvents || []).push(e);
      if (window.zxEvents.length > 80) window.zxEvents.shift();
      window.dispatchEvent(new CustomEvent("zx:track", { detail: e }));
    } catch (err) {}
  };
  window.zxTrack = track;
  const on = (sel, ev, fn, opt) => { const el = typeof sel === "string" ? q(sel) : sel; el && el.addEventListener(ev, fn, opt || { passive: true }); };

  /* CTA wiring */
  on(".hero .btn--main", "click", () => track("cta_hero_main"));
  on(".hero .btn--ghost", "click", () => track("cta_hero_second"));
  on("#hdr .btn--main", "click", () => track("cta_header"));
  on("#stickyCta .btn", "click", () => track("cta_sticky_click"));
  on(".mob-nav .btn--main", "click", () => track("cta_mobnav"));
  on("#sendCfgBtn", "click", () => track("cfg_send", { total: (q("#cfgTotal") || {}).textContent, days: (q("#cfgDays") || {}).textContent }));
  on("#copyCfgBtn", "click", () => track("cfg_copy"));
  on("#finalTgBtn", "click", () => track("final_tg"));
  on("#finalVkBtn", "click", () => track("final_vk"));
  on("#ftrTg", "click", () => track("ftr_tg"));
  on("#introSkip", "click", () => track("intro_skip"));
  qa(".lab-tab").forEach(t => on(t, "click", () => track("lab_tab", { pane: t.dataset.pane })));
  qa("#presetBar .preset-btn").forEach(b => on(b, "click", () => track("cfg_preset", { preset: b.dataset.preset })));
  qa("#scopeList .scope-item").forEach(it => on(it, "click", () => setTimeout(() => track("cfg_toggle", { key: it.dataset.key, total: (q("#cfgTotal") || {}).textContent }), 80)));
  qa(".mc-opt").forEach(b => on(b, "click", () => track("calc_option")));
  let baT = 0;
  on("#baBox", "pointerdown", () => { const n = Date.now(); if (n - baT > 4000) { baT = n; track("ba_drag"); } });

  /* state observers */
  let stickyShown = false;
  new MutationObserver(() => {
    const s = q("#stickyCta");
    if (s && s.classList.contains("show") && !stickyShown) { stickyShown = true; track("cta_sticky_show"); }
    if (s && !s.classList.contains("show")) stickyShown = false;
  }).observe(q("#stickyCta") || document.body, { attributes: true, attributeFilter: ["class"] });
  let introOut = false;
  new MutationObserver(() => {
    const i = q("#intro");
    if (i && i.classList.contains("out") && !introOut) { introOut = true; track("intro_done"); }
  }).observe(q("#intro") || document.body, { attributes: true, attributeFilter: ["class"] });
  let popShown = false;
  new MutationObserver(() => {
    const p = q("#exitPop");
    if (p && p.classList.contains("show") && !popShown) { popShown = true; track("exit_show"); }
  }).observe(q("#exitPop") || document.body, { attributes: true, attributeFilter: ["class"] });
  ["#exitCfg", "#exitClose", "#exitClose2"].forEach((id, i) => on(id, "click", () => track(i ? "exit_close" : "exit_click_cfg")));

  /* configurator draft persistence (Zeigarnik): returning visitor sees own build */
  const KEY = "zxCfgDraft";
  const items = () => Array.from(qa("#scopeList .scope-item"));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items().filter(i => i.classList.contains("active")).map(i => i.dataset.key))); } catch (e) {} };
  document.addEventListener("click", e => { if (e.target.closest && e.target.closest("#scopeList .scope-item")) setTimeout(save, 80); }, { passive: true });
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) {}
  if (Array.isArray(saved) && saved.length) {
    const want = new Set(saved.filter(k => items().some(i => i.dataset.key === k)));
    const diff = items().filter(i => want.has(i.dataset.key) !== i.classList.contains("active"));
    if (diff.length) {
      diff.forEach(i => i.click());
      setTimeout(() => {
        try {
          const t = q("#toast");
          if (t) { t.textContent = "Ваш черновик восстановлен ✓"; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2600); }
          track("cfg_restore", { n: want.size });
        } catch (e) {}
      }, 350);
    }
  }
})();

/* ---------- WOW v2 (2027-01-01): h1 decode / cursor coords / ticker skew / hero text orbit — self-contained ---------- */
(() => {
  const RMK = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const q = s => document.querySelector(s), qa = s => document.querySelectorAll(s);

  if (!RMK) {
    const GL = "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ01<>/{}#$&";
    qa(".hero h1 .line > span").forEach((el, li) => {
      const tgt = el.children.length ? el.firstElementChild : el;
      const orig = tgt.textContent;
      const t0 = performance.now() + 340 + li * 150, dur = 620;
      const step = now => {
        const k = (now - t0) / dur;
        if (k >= 1) { tgt.textContent = orig; return; }
        if (k > 0) {
          const n = orig.length, s = Math.floor(k * n * 1.12);
          let out = orig.slice(0, s);
          for (let i = s; i < n; i++) out += orig[i] === " " ? " " : GL[(Math.random() * GL.length) | 0];
          tgt.textContent = out;
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  if (!RMK) {
    const tks = Array.from(qa(".ticker-track"));
    if (tks.length) {
      let lastY = scrollY, v = 0, raf = 0;
      const loop = () => {
        raf = 0;
        const y = scrollY, dv = y - lastY;
        lastY = y;
        v += (dv - v) * .14;
        const sk = Math.max(-6, Math.min(6, v * .5));
        tks.forEach(el => el.style.setProperty("--sk", sk.toFixed(2) + "deg"));
        if (Math.abs(v) > .06) raf = requestAnimationFrame(loop);
        else tks.forEach(el => el.style.setProperty("--sk", "0deg"));
      };
      addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(loop); }, { passive: true });
    }
  }

  const oc = document.getElementById("heroOrbit");
  if (oc && oc.getContext && !RMK) {
    const fx = oc.getContext("2d");
    const CAP = "ЧЕРНОВИК ЗА 24Ч \u2022 0 \u20bd ПРЕДОПЛАТА \u2022 ОПЛАТА ПОСЛЕ ПРЕВЬЮ \u2022 ХОСТИНГ 0 \u20bd/МЕС \u2022 ";
    let W = 0, H = 0, vis = false, raf = 0, t0 = 0, last = 0;
    const rs = () => {
      const dpr = Math.min(innerWidth < 900 ? 1.5 : 2, window.devicePixelRatio || 1);
      const r = oc.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      oc.width = Math.round(W * dpr); oc.height = Math.round(H * dpr);
      fx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const orbit = now => {
      raf = 0;
      if (!vis || document.hidden) return;
      if (now - last < 33) { raf = requestAnimationFrame(orbit); return; }
      last = now;
      const tt = (now - t0) / 1000;
      fx.clearRect(0, 0, W, H);
      const mob = W < 760;
      const R = Math.min(W, H) * (mob ? .21 : .22) * 1.32, cx = W * (mob ? .52 : .76), cy = H * (mob ? .3 : .4);
      fx.font = "600 " + (mob ? 9 : 10) + "px ui-monospace, SFMono-Regular, Menlo, monospace";
      fx.textAlign = "center"; fx.textBaseline = "middle";
      const n = CAP.length, rot = tt * .12;
      for (let i = 0; i < n; i++) {
        const a = rot + (i / n) * 6.2832;
        const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * .84;
        fx.save();
        fx.translate(x, y); fx.rotate(a + 1.5708);
        fx.fillStyle = "rgba(255,140,60," + (.3 + .26 * Math.sin(a * 2 + tt * 1.7)).toFixed(3) + ")";
        fx.fillText(CAP[i], 0, 0);
        fx.restore();
      }
      raf = requestAnimationFrame(orbit);
    };
    rs();
    addEventListener("resize", rs, { passive: true });
    new IntersectionObserver(es => {
      vis = es[0].isIntersecting;
      if (vis) { if (!t0) t0 = performance.now(); if (!raf) raf = requestAnimationFrame(orbit); }
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { rootMargin: "60px" }).observe(oc);
  }
})();
