// Спільна механіка руху для п'яти концепцій барбершопу: плавний скрол Lenis у парі з ScrollTrigger,
// розбивка тексту, магнітні кнопки. Без бібліотек або з reduced motion сторінка просто статична і повна.
(function () {
  var RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FX = window.FX = {
    RM: RM,
    fine: matchMedia("(hover: hover) and (pointer: fine)").matches,
    // ?static=1 вимикає рух: повносторінкові скриншоти і перевірка без анімацій.
    ok: !!(window.gsap && window.ScrollTrigger) && !RM && !/[?&]static=1/.test(location.search),
    lenis: null
  };
  if (!FX.ok) return;
  document.documentElement.classList.add("fx");
  gsap.registerPlugin(ScrollTrigger);

  // Спільний рівень: прохід світла по кнопці при наведенні і тонка смуга прогресу читання.
  var st = document.createElement("style");
  st.textContent = ".fx .btn{position:relative;overflow:hidden;isolation:isolate}" +
    ".fx .btn:after{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.32) 50%,transparent 65%);transform:translateX(-120%)}" +
    ".fx .btn:hover:after{transform:translateX(120%);transition:transform .8s cubic-bezier(.2,.8,.2,1)}" +
    ".fx-prog{position:fixed;left:0;top:0;height:2px;width:100%;z-index:70;background:#fff;mix-blend-mode:difference;transform-origin:left;transform:scaleX(0);pointer-events:none}";
  document.head.appendChild(st);
  addEventListener("DOMContentLoaded", function () {
    var p = document.createElement("div"); p.className = "fx-prog"; p.setAttribute("aria-hidden", "true"); document.body.appendChild(p);
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: function (s) { p.style.transform = "scaleX(" + s.progress.toFixed(4) + ")"; } });
  });
  if (window.SplitText) gsap.registerPlugin(SplitText);

  if (window.Lenis) {
    var l = FX.lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 });
    l.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (t) { l.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    // Якорі прокручуємо тим самим Lenis, інакше стрибок ламає закріплені сцени.
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]'); if (!a || a.getAttribute("href") === "#") return;
      var t = document.querySelector(a.getAttribute("href")); if (!t) return;
      e.preventDefault(); l.scrollTo(t, { offset: -8, duration: 1.4 });
    });
    // Поки відкрите вікно запису, сторінка під ним стоїть.
    document.addEventListener("click", function (e) { if (e.target.closest("[data-book]")) l.stop(); });
    document.addEventListener("close", function () { l.start(); }, true);
  }

  // Рядки з'являються з-під маски. Повертає SplitText або null.
  FX.lines = function (el, o) {
    if (!el || !window.SplitText) return null;
    var s = new SplitText(el, { type: "lines", mask: "lines", linesClass: "ln" });
    gsap.from(s.lines, Object.assign({ yPercent: 110, duration: 1.1, ease: "expo.out", stagger: 0.08 }, o || {}));
    return s;
  };

  FX.magnetic = function (sel, k) {
    if (!FX.fine) return; k = k || 0.3;
    [].forEach.call(document.querySelectorAll(sel), function (b) {
      var x = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3" }), y = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3" });
      b.addEventListener("pointermove", function (e) { var r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * k); y((e.clientY - r.top - r.height / 2) * k); });
      b.addEventListener("pointerleave", function () { x(0); y(0); });
    });
  };

  FX.fonts = function (fn) { (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(fn); };
})();
