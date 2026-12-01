// Аналітика Avenue: Microsoft Clarity (теплові карти кліків і скролу, записи сесій, безкоштовно).
// Підключається на всіх сторінках: <script src="/assets/analytics.js" defer></script> (шлях відносний).
// Поки CLARITY_ID порожній, файл нічого не робить. Поля вводу Clarity маскує сам (режим Balanced).
// У налаштуваннях проєкту Clarity вимкнути cookies (Settings → Setup → Cookies: Off): без них згода не потрібна,
// карти і записи працюють, лише сесії однієї людини не склеюються між днями.
(function () {
  var CLARITY_ID = ""; // ID проєкту з clarity.microsoft.com → Settings → Overview, напр. "abcd1234ef"
  if (!CLARITY_ID || /[?&]noan=1/.test(location.search)) return;
  try { if (localStorage.getItem("av_owner")) return; } catch (e) {} // власний пристрій Олега не рахуємо (як у demo.js)

  window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
  var s = document.createElement("script"); s.async = true; s.src = "https://www.clarity.ms/tag/" + CLARITY_ID;
  document.head.appendChild(s);

  // Мітки сесії: потім у Clarity фільтр «покажи, як ліди дивились демо СТО» або «головна від партнера».
  var q = new URLSearchParams(location.search), path = location.pathname.replace(/index\.html$/, "");
  // Дизайн демо: зі шляху концепції (/demo/barbershop/stal/) або з ?ds= (запис і головна після «Хочу такий»).
  var dm = path.match(/\/demo\/barbershop\/([a-z]+)\/?$/), design = dm ? dm[1] : /\/demo\/barber\/?$/.test(path) ? "ritual" : q.get("ds");
  var page = /\/demo\/c\/?$/.test(path) ? "concept" : /\/demo\/[a-z]+\/?$/.test(path) || dm ? "demo" : /\/demo\/?$/.test(path) ? "demo-list"
    : /\/book\/?$/.test(path) ? "book" : /\/gift\/?$/.test(path) ? "gift" : /\/partners\/?$/.test(path) ? "partners"
    : /\/(oferta|privacy)\/?$/.test(path) ? "legal" : "home";
  function tag(k, v) { if (v) window.clarity("set", k, String(v).slice(0, 40)); }
  tag("page", page);
  tag("niche", q.get("n") || q.get("v") || (dm ? "barber" : (path.match(/\/demo\/([a-z]+)\/?$/) || [])[1]));
  tag("design", design && /^[a-z]{2,12}$/.test(design) ? design : "");
  tag("concept", q.get("a"));
  tag("business", q.get("b"));
  tag("lead", q.get("l"));
  tag("partner", q.get("p"));
  if (q.get("name")) tag("personal", "1");
  if (q.get("embed")) tag("embed", "1");

  // Події: ключові кроки воронки, щоб рахувати конверсію, а не лише дивитись записи.
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-book],[data-href='bot'],a[href*='t.me/'],[data-interest],.chip-more,.fab-b");
    if (!el) return;
    var ev = el.hasAttribute("data-book") ? "book_open" : el.getAttribute("data-href") === "bot" ? "demo_bot"
      : el.hasAttribute("data-interest") ? "pick_" + el.getAttribute("data-interest") : el.classList.contains("chip-more") ? "other_niche"
      : el.classList.contains("fab-b") ? "quick_contact" : "telegram";
    window.clarity("event", ev.slice(0, 40));
  }, true);
  document.addEventListener("submit", function (e) { if (e.target && e.target.id) window.clarity("event", "submit_" + e.target.id); }, true);
  // Сторінки можуть позначити успіх самі: window.avTrack("lead_sent").
  window.avTrack = function (ev) { window.clarity("event", String(ev).slice(0, 40)); };
})();
