// Навігація з телефона «Док + Шторка». Стилі: assets/nav.css. План: docs/plans/2026-12-01-sto-and-mobile-nav.md, частина 1.
// Один компонент на головну і демо: AVNav.init({ items, cta, menu, sheet: { title, links, extra }, buzz }).
//   items: [{ href: "#price", label: "Ціни", icon: "<path d=…/>" }] до 4 штук, останнім можна дати { menu: true }
//   cta:   { href, label, pill } кнопка по центру; sheet.extra: DOM-вузол сторінки, який переїжджає в шторку (форма, перемикачі)
// Демо барбершопу потім викликає те саме з AV.init (задача 1.29). Без JS сторінка повна, панелі просто немає.
(function () {
  var RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var svg = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  function init(o) {
    var buzz = o.buzz || function () {}, body = document.body;
    var wrap = document.createElement("div"); wrap.className = "avn";
    var half = Math.ceil(o.items.length / 2);
    var item = function (x, i) {
      return x.menu ? '<button class="avn-it" type="button" data-menu aria-haspopup="dialog" aria-expanded="false">' + svg(x.icon) + esc(x.label) + "</button>"
        : '<a class="avn-it" href="' + esc(x.href) + '" data-i="' + i + '">' + svg(x.icon) + esc(x.label) + "</a>";
    };
    var left = o.items.slice(0, half).map(item).join(""), right = o.items.slice(half).map(function (x, i) { return item(x, i + half); }).join("");
    var cta = o.cta ? '<a class="avn-cta" data-cta href="' + esc(o.cta.href) + '">' + esc(o.cta.label) + (o.cta.pill ? "<em>" + esc(o.cta.pill) + "</em>" : "") + "</a>" : "";
    wrap.innerHTML = '<nav class="avn-dock" aria-label="Швидка навігація"><span class="avn-drop" aria-hidden="true"></span>' + left + cta + right + "</nav>" +
      '<div class="avn-scrim" hidden></div>' +
      '<section class="avn-sheet" role="dialog" aria-modal="true" aria-label="' + esc(o.sheet.title || "Меню") + '" hidden><div class="avn-grab"><b>' + esc(o.sheet.title || "Меню") + '</b><button class="avn-x" type="button" aria-label="Закрити меню">' + X + "</button></div>" +
      '<div class="avn-body"><ol class="avn-links">' + o.sheet.links.map(function (l) { return '<li><a href="' + esc(l.href) + '">' + esc(l.label) + (l.note ? "<small>" + esc(l.note) + "</small>" : "") + "</a></li>"; }).join("") + "</ol></div></section>";
    body.appendChild(wrap); body.classList.add("avn-on");
    var dock = wrap.querySelector(".avn-dock"), drop = wrap.querySelector(".avn-drop"), sheet = wrap.querySelector(".avn-sheet"), scrim = wrap.querySelector(".avn-scrim"), menuBtn = wrap.querySelector("[data-menu]");
    if (o.sheet.extra) wrap.querySelector(".avn-body").appendChild(o.sheet.extra);

    // Перехід за якорем: Lenis, якщо сторінка його має, інакше нативна прокрутка.
    function go(href) {
      var t = href.charAt(0) === "#" && document.querySelector(href); if (!t) return false;
      if (window.FX && FX.lenis) FX.lenis.scrollTo(t, { offset: -8, duration: 1.2 }); else t.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
      return true;
    }
    dock.addEventListener("click", function (e) {
      var a = e.target.closest("a"); buzz();
      if (a && go(a.getAttribute("href"))) e.preventDefault();
    });

    // «Крапля» під активним пунктом. Активний визначає scrollspy нижче.
    var its = [].slice.call(dock.querySelectorAll("a.avn-it")), active = -1;
    function place() {
      var a = its[active];
      if (!a) { drop.style.opacity = 0; return; }
      var d = dock.getBoundingClientRect(), r = a.getBoundingClientRect();
      drop.style.opacity = 1; drop.style.width = r.width + "px"; drop.style.transform = "translateX(" + (r.left - d.left) + "px)";
    }
    function setActive(i) { if (i === active) return; active = i; its.forEach(function (a, k) { a.setAttribute("aria-current", k === i ? "true" : "false"); }); place(); }
    if ("IntersectionObserver" in window) {
      var seen = {};
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
        var k = -1; its.forEach(function (a, i) { if (seen[a.getAttribute("href").slice(1)]) k = i; }); setActive(k);
      }, { rootMargin: "-40% 0px -55% 0px" });
      its.forEach(function (a) { var t = document.querySelector(a.getAttribute("href")); if (t && t.id) io.observe(t); });
    }
    addEventListener("resize", place);

    // Ховається при прокрутці вниз, повертається вгору і в кінці сторінки, ховається під клавіатурою.
    var lastY = scrollY, typing = false;
    addEventListener("scroll", function () {
      var y = scrollY, end = y + innerHeight > document.documentElement.scrollHeight - 80;
      if (Math.abs(y - lastY) < 6) return;
      dock.classList.toggle("hide", typing || (!end && y > lastY && y > 240));
      lastY = y;
    }, { passive: true });
    document.addEventListener("focusin", function (e) { if (e.target.matches("input,textarea,select") && !sheet.contains(e.target)) { typing = true; dock.classList.add("hide"); } });
    document.addEventListener("focusout", function () { typing = false; });

    // Шторка: inert на решті сторінки, фокус усередині, Esc, «назад» телефона і свайп униз закривають.
    var opened = false, back = null, others = [];
    function open() {
      if (opened) return; opened = true; buzz(); back = document.activeElement;
      others = [].filter.call(body.children, function (n) { return n !== wrap && !n.inert && n.tagName !== "SCRIPT"; });
      others.forEach(function (n) { n.inert = true; }); dock.inert = true;
      sheet.hidden = scrim.hidden = false; sheet.style.transform = "";
      requestAnimationFrame(function () { requestAnimationFrame(function () { sheet.classList.add("on"); scrim.classList.add("on"); }); });
      menuBtn.setAttribute("aria-expanded", "true");
      document.documentElement.style.overflow = "hidden"; if (window.FX && FX.lenis) FX.lenis.stop();
      try { history.pushState({ avn: 1 }, ""); } catch (e) {}
      setTimeout(function () { sheet.querySelector(".avn-links a").focus({ preventScroll: true }); }, RM ? 0 : 120);
    }
    function close(fromHistory, then) {
      if (!opened) return; opened = false;
      sheet.classList.remove("on"); scrim.classList.remove("on"); sheet.style.transform = "";
      others.forEach(function (n) { n.inert = false; }); dock.inert = false;
      menuBtn.setAttribute("aria-expanded", "false");
      document.documentElement.style.overflow = ""; if (window.FX && FX.lenis) FX.lenis.start();
      setTimeout(function () { if (!opened) sheet.hidden = scrim.hidden = true; }, RM ? 0 : 450);
      if (!fromHistory && history.state && history.state.avn) { try { history.back(); } catch (e) {} }
      if (then) setTimeout(then, fromHistory ? 0 : 60); else if (back) back.focus({ preventScroll: true });
    }
    menuBtn.addEventListener("click", open);
    scrim.addEventListener("click", function () { close(); });
    sheet.querySelector(".avn-x").addEventListener("click", function () { close(); });
    addEventListener("popstate", function () { close(true); });
    document.addEventListener("keydown", function (e) {
      if (!opened) return;
      if (e.key === "Escape") return close();
      if (e.key !== "Tab") return;
      var f = [].filter.call(sheet.querySelectorAll("a[href],button:not([disabled]),input,textarea,select"), function (n) { return n.offsetParent; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    sheet.querySelector(".avn-links").addEventListener("click", function (e) {
      var a = e.target.closest("a"); if (!a) return; var h = a.getAttribute("href"); if (h.charAt(0) !== "#") return;
      e.preventDefault(); buzz(); close(false, function () { go(h); });
    });
    // Свайп униз за ручку.
    var grab = sheet.querySelector(".avn-grab"), y0 = null, dy = 0;
    grab.addEventListener("pointerdown", function (e) { if (e.target.closest(".avn-x")) return; y0 = e.clientY; dy = 0; sheet.style.transition = "none"; grab.setPointerCapture(e.pointerId); });
    grab.addEventListener("pointermove", function (e) { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); sheet.style.transform = "translateY(" + dy + "px)"; });
    var up = function () { if (y0 === null) return; y0 = null; sheet.style.transition = ""; if (dy > 90) close(); else sheet.style.transform = ""; };
    grab.addEventListener("pointerup", up); grab.addEventListener("pointercancel", up);

    return { open: open, close: close };
  }
  window.AVNav = { init: init };
})();
