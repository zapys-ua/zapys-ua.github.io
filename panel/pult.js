/* Пульт: прототип Mini App власника (CRM-0). Без бекенду: цифри рахуються з panel/demo-data.json
   (синтетика gen-barber-mrew, scripts/gen-pult-demo.mjs). Дії не надсилають нічого нікому.
   Параметри для замірів: ?theme=light|dark ?state=empty|loading|error|long ?now=15:30 ?date=2026-12-06 (будь-який день, напр. неділя) */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search), STATE = Q.get('state') || '';
  var $ = function (id) { return document.getElementById(id); };
  var html = document.documentElement, view = $('view');
  var DAY = 864e5, tg = null, D = null, C = [], VIP = 0, T0 = 0, NOW = 0, TODAY = 0, closed = [], genBanner = false, offline = !navigator.onLine;
  var ui = { ana: 'week', anaFrom: null, anaTo: null, team: 'month', seg: 'all', q: '', sch: 'day', schD: 0, limit: 60 };

  /* ---------- дрібниці ---------- */
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  var money = function (v) { return fmt(v) + ' грн'; };
  var pct = function (v) { return isFinite(v) ? Math.round(v * 100) + '%' : '—'; };
  var hm = function (m) { return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  var plural = function (n, a, b, c) { var m = n % 10, h = n % 100; return fmt(n) + ' ' + (m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c); };
  var ini = function (n) { return esc(n.replace(/[^А-ЯЄІЇҐA-Z]/g, '').slice(0, 2) || n.slice(0, 1)); };
  var dateOf = function (d) { return new Date(TODAY + (d - T0) * DAY); };
  var dowOf = function (d) { return dateOf(d).getUTCDay(); };
  var fD = function (d, o) { return dateOf(d).toLocaleDateString('uk-UA', Object.assign({ timeZone: 'UTC' }, o || { weekday: 'short', day: 'numeric', month: 'short' })); };
  var rel = function (d) { var k = T0 - d; return k === 0 ? 'сьогодні' : k === 1 ? 'вчора' : k === -1 ? 'завтра' : k > 0 ? plural(k, 'день', 'дні', 'днів') + ' тому' : fD(d); };
  var phone = function (ci) { var n = String(1000000 + (ci * 7919 + 4321) % 9000000).slice(-7); return ('+380 00 ' + n.slice(0, 3) + ' ' + n.slice(3, 5) + ' ' + n.slice(5)).replace(/ /g, ' '); };
  var hash = function (i) { return ((i * 2654435761) >>> 0) % 1000 / 1000; };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var I = {
    chev: '<svg class="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.01"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
  };

  /* ---------- Telegram ---------- */
  function hap(k) {
    var h = tg && tg.HapticFeedback;
    try {
      if (h) return k === 'sel' ? h.selectionChanged() : k === 'ok' ? h.notificationOccurred('success') : h.impactOccurred('light');
      if (!reduce && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(k === 'ok' ? [10, 40, 10] : 8);
    } catch (e) {}
  }
  function tgTheme() {
    if (!tg) return;
    html.dataset.theme = tg.colorScheme === 'dark' ? 'dark' : 'light';
    var bg = getComputedStyle(html).getPropertyValue('--bg').trim();
    try { tg.setHeaderColor(bg); tg.setBackgroundColor(bg); if (tg.setBottomBarColor) tg.setBottomBarColor(getComputedStyle(html).getPropertyValue('--card').trim()); } catch (e) {}
  }
  function startTg(done) {
    if (!window.PULT_TG) return done();
    var s = document.createElement('script'), fired = false, go = function () { if (!fired) { fired = true; done(); } };
    s.src = 'https://telegram.org/js/telegram-web-app.js?59';
    s.onload = function () {
      tg = window.Telegram && Telegram.WebApp;
      if (tg) {
        tg.ready(); tg.expand(); tgTheme(); tg.onEvent('themeChanged', tgTheme);
        tg.BackButton.onClick(goBack);
        if (!/^#\//.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#/today');
      }
      go();
    };
    s.onerror = go; setTimeout(go, 4000);
    document.head.appendChild(s);
  }

  /* ---------- дані ---------- */
  function prep(data) {
    D = data;
    var qd = /^\d{4}-\d{2}-\d{2}$/.test(Q.get('date') || '') ? new Date(Q.get('date') + 'T12:00:00') : null, now = qd && !isNaN(qd) ? qd : new Date(); TODAY = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    var diff = Math.round((TODAY - Date.parse(D.meta.anchor + 'T00:00:00Z')) / DAY);
    T0 = ((diff % 7) + 7) % 7;
    var qn = /^(\d{1,2}):(\d{2})$/.exec(Q.get('now') || '');
    NOW = qn ? +qn[1] * 60 + +qn[2] : qd ? 12 * 60 : now.getHours() * 60 + now.getMinutes();
    ui.schD = T0;
    if (STATE === 'empty') { D.visits = []; D.clients = []; D.campaigns = []; D.waitlist = []; D.certificates = []; D.meta.title = 'Ваш барбершоп'; }
    if (STATE === 'long') {
      D.meta.title = 'Барбершоп «Борода і Ко» на Набережній Перемоги, 42';
      D.masters[0].name = 'Андрій-Олександр Коваленко'; D.masters[1].name = 'Максиміліан Вишневецький'; D.masters[2].name = 'Тарас Квітка-Основ’яненко';
      D.clients.forEach(function (c, i) { if (i % 5 === 0) c.n = c.n.replace(/ .\.$/, '') + ' Костянтинопольський-Гончаренко'; });
    }
    C = D.clients.map(function () { return []; });
    D.visits.forEach(function (v, i) { C[v[4]].push(i); });
    var tot = D.clients.map(function (_, i) { return cinfo(i).total; }).filter(Boolean).sort(function (a, b) { return a - b; });
    VIP = tot.length ? Math.max(3000, Math.round(tot[Math.floor(tot.length * 0.9)] / 100) * 100) : Infinity;
    $('bizName').textContent = D.meta.title; $('bizAv').textContent = D.meta.title.replace(/[^А-ЯЄІЇҐ]/g, '').slice(0, 1) || 'П';
    stamp();
  }
  function stamp(t) { var n = new Date(); $('bizSub').textContent = 'Пульт · ' + (t || 'оновлено о ' + hm(n.getHours() * 60 + n.getMinutes())); }
  var V = function (i) { return D.visits[i]; };
  var dur = function (v) { return D.services[v[2]][3]; };
  function st(v) {
    if (v[5] === 2) return 'cancel';
    if (v[0] < T0 || (v[0] === T0 && v[1] + dur(v) <= NOW)) return v[5] === 1 ? 'noshow' : 'done';
    if (v[0] === T0 && v[1] <= NOW) return 'now';
    return 'next';
  }
  var ST = { done: ['пройшов', ''], noshow: ['не прийшов', 'err'], cancel: ['скасовано', 'warn'], now: ['у кріслі', 'now'], next: ['чекаємо', 'acc'] };
  function cinfo(i) {
    var vs = C[i].map(V), done = vs.filter(function (v) { return st(v) === 'done'; }), c = D.clients[i];
    var total = done.reduce(function (a, v) { return a + v[7]; }, 0), last = done.length ? done[done.length - 1][0] : null;
    var cnt = function (k) { var o = {}; done.forEach(function (v) { o[v[k]] = (o[v[k]] || 0) + 1; }); var b = null; for (var x in o) if (b === null || o[x] > o[b]) b = x; return b === null ? null : +b; };
    var fm = cnt(3), fs = cnt(2), cyc = fs === null ? 28 : D.services[fs][4] || 28;
    var up = vs.filter(function (v) { var s = st(v); return s === 'next' || s === 'now'; });
    var fv = c.first < D.meta.from ? c.first : vs.length ? vs[0][0] : c.first;
    var since = last === null ? null : T0 - last, lost = D.settings.lostDays;
    var seg = {
      lost: since !== null && since >= lost && !up.length,
      sleep: since !== null && since > cyc * 1.3 && since < lost && !up.length,
      'new': fv >= T0 - 30, vip: total >= VIP, reg: done.length >= 3
    };
    seg.reg = seg.reg && !seg.lost && !seg.sleep;
    var main = seg.lost ? 'lost' : seg.sleep ? 'sleep' : seg.vip ? 'vip' : seg['new'] ? 'new' : seg.reg ? 'reg' : '';
    return { c: c, vs: vs, done: done, total: total, last: last, since: since, fm: fm, fs: fs, cyc: cyc, up: up, fv: fv, seg: seg, main: main };
  }
  var SEG = { all: 'Усі', 'new': 'Нові', reg: 'Постійні', vip: 'VIP', sleep: 'Сплячі', lost: 'Втрачені' };
  var SEGCHIP = { 'new': ['новий', 'acc'], reg: ['постійний', ''], vip: ['VIP', 'acc'], sleep: ['сплячий', 'warn'], lost: ['втрачений', 'err'] };

  function inRange(a, b, m, cut) {
    var out = [];
    D.visits.forEach(function (v, i) { if (v[0] >= a && v[0] <= b && (m == null || v[3] === m) && !(cut && v[0] === cut[0] && v[1] >= cut[1])) out.push(i); });
    return out;
  }
  function workDays(a, b) { var n = 0; for (var d = a; d <= b; d++) if (D.hours.days.indexOf(dowOf(d)) >= 0 && !(d > D.meta.to)) n++; return n; }
  function metrics(a, b, m, cut) {
    var ids = inRange(a, b, m, cut), r = { ids: ids, done: [], noshow: [], cancel: [], up: [], rev: 0, booked: 0, rated: [] };
    ids.forEach(function (i) {
      var v = V(i), s = cut ? (v[5] === 2 ? 'cancel' : v[5] === 1 ? 'noshow' : 'done') : st(v);
      if (s === 'done') { r.done.push(i); r.rev += v[7]; if (v[8]) r.rated.push(v[8]); }
      else if (s === 'noshow') r.noshow.push(i); else if (s === 'cancel') r.cancel.push(i); else r.up.push(i);
      if (s !== 'cancel') r.booked += dur(v);
    });
    var cols = m == null ? D.masters.length : 1;
    r.work = workDays(a, b) * cols * (D.hours.close - D.hours.open);
    r.fill = r.work ? r.booked / r.work : NaN;
    r.avg = r.done.length ? r.rev / r.done.length : NaN;
    r.noshowP = r.done.length + r.noshow.length ? r.noshow.length / (r.done.length + r.noshow.length) : NaN;
    r.cancelP = ids.length ? r.cancel.length / ids.length : NaN;
    var seen = {}; r.clients = [];
    r.done.forEach(function (i) { var c = V(i)[4]; if (!seen[c]) { seen[c] = 1; r.clients.push(c); } });
    r.newC = r.clients.filter(function (c) { var f = cinfo(c).fv; return f >= a && f <= b; });
    r.repC = r.clients.filter(function (c) { return r.newC.indexOf(c) < 0; });
    r.rebook = r.done.filter(function (i) { var v = V(i); return C[v[4]].some(function (j) { var w = V(j); return w[0] > v[0] && w[9] === v[0] && w[5] !== 2; }); });
    r.rebookP = r.done.length ? r.rebook.length / r.done.length : NaN;
    r.rating = r.rated.length ? r.rated.reduce(function (x, y) { return x + y; }, 0) / r.rated.length : NaN;
    return r;
  }
  function prevOf(a, b) {
    var len = b - a + 1, pa = a - (len === 1 ? 7 : len), pb = b - (len === 1 ? 7 : len);
    if (pa < D.meta.from) return null;
    return metrics(pa, pb, null, b >= T0 ? [pb, NOW] : null);
  }
  function gaps(d, m, fromMin) {
    var busy = D.visits.filter(function (v) { return v[0] === d && v[3] === m && v[5] !== 2; }).map(function (v) { return [v[1], v[1] + dur(v)]; })
      .concat(closed.filter(function (x) { return x.d === d && x.m === m; }).map(function (x) { return [x.t, x.t + x.dur]; })).sort(function (x, y) { return x[0] - y[0]; });
    var out = [], t = Math.max(D.hours.open, fromMin || 0);
    t = Math.ceil(t / 30) * 30;
    busy.forEach(function (x) { if (x[0] - t >= 30) out.push([t, x[0]]); t = Math.ceil(Math.max(t, x[1]) / 30) * 30; });
    if (D.hours.close - t >= 30) out.push([t, D.hours.close]);
    return out;
  }
  var isWork = function (d) { return D.hours.days.indexOf(dowOf(d)) >= 0; };
  var lostCount = function () { return D.clients.filter(function (_, i) { return cinfo(i).seg.lost; }).length; };

  /* ---------- шматки розмітки ---------- */
  function delta(cur, prev, kind) {
    if (prev == null || !isFinite(cur) || !isFinite(prev)) return '<span class="delta">без порівняння</span>';
    var pp = kind === 'pp' || kind === 'pp-good-down', d = pp ? (cur - prev) * 100 : prev ? (cur - prev) / prev * 100 : 0;
    var cls = Math.abs(d) < 0.5 ? '' : d > 0 ? 'up' : 'down', s = (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d).toFixed(Math.abs(d) < 10 && pp ? 1 : 0).replace('.', ',') + (pp ? ' п.п.' : '%');
    return '<span class="delta ' + cls + (/good-down/.test(kind || '') ? ' good-down' : '') + '">' + (cls === 'up' ? '↑' : cls === 'down' ? '↓' : '') + ' ' + s + '</span>';
  }
  function tile(label, value, unit, act, extra, cls) {
    return '<button class="tile ' + (cls || '') + '" type="button" data-act="' + act + '"><small>' + label + '</small><strong class="num">' + value + (unit ? '<span>' + unit + '</span>' : '') + '</strong>' + (extra || '') + I.chev + '</button>';
  }
  function empty(icon, title, text, btn) {
    return '<div class="empty"><span class="ic">' + I[icon] + '</span><b>' + title + '</b><p>' + text + '</p>' + (btn || '') + '</div>';
  }
  function visitRow(i, endKind) {
    var v = V(i), c = D.clients[v[4]], s = st(v), chip = ST[s];
    var end = endKind === 'sum' ? '<span class="end">' + money(v[7]) + '<small>' + chip[0] + '</small></span>' : '<span class="end"><span class="chip-s ' + chip[1] + '">' + chip[0] + '</span></span>';
    return '<li><button class="rowbtn" type="button" data-act="visit:' + i + '"><span class="t">' + hm(v[1]) + '</span><span class="main"><b>' + esc(c.n) + '</b><span>' + (v[0] !== T0 ? fD(v[0]) + ' · ' : '') + esc(D.services[v[2]][1]) + ' · ' + esc(D.masters[v[3]].name) + '</span></span>' + end + '</button></li>';
  }
  function clientRow(ci, endTxt) {
    var x = cinfo(ci), chip = SEGCHIP[x.main];
    return '<li><button class="rowbtn" type="button" data-act="client:' + ci + '"><span class="ava">' + ini(x.c.n) + '</span><span class="main"><b>' + esc(x.c.n) + '</b><span>' + (x.up.length ? 'записаний на ' + (x.up[0][0] === T0 ? 'сьогодні' : fD(x.up[0][0])) + ', ' + hm(x.up[0][1]) : x.last === null ? 'ще не був' : 'був ' + rel(x.last)) + (x.fm !== null ? ' · ' + esc(D.masters[x.fm].name) : '') + '</span></span><span class="end">' + (endTxt != null ? endTxt : money(x.total)) + '<small>' + (chip ? chip[0] : plural(x.done.length, 'візит', 'візити', 'візитів')) + '</small></span></button></li>';
  }
  function backLink(href, label) { return '<a class="back" href="' + href + '">' + I.back + label + '</a>'; }

  /* ---------- графіки (свої SVG за скілом dataviz: одна серія, тонкі колонки, тултип, таблиця) ---------- */
  function columns(points, opt) {
    opt = opt || {};
    var W = 340, H = opt.h || 150, L = 34, B = 20, T = 8, max = Math.max.apply(null, points.map(function (p) { return p.v; }).concat([1]));
    var step = [1, 2, 2.5, 5, 10], mag = Math.pow(10, Math.floor(Math.log10(max / 3))), tick = mag;
    for (var k = 0; k < step.length; k++) if (step[k] * mag * 3 >= max) { tick = step[k] * mag; break; }
    var top = tick * Math.ceil(max / tick), n = points.length, slot = (W - L) / n, bw = Math.min(24, Math.max(3, slot - 2));
    var y = function (v) { return T + (H - T - B) * (1 - v / top); };
    var g = '', bars = '', lab = '', every = Math.ceil(n / 7);
    for (var t = 0; t <= top + 1e-9; t += tick) g += '<line x1="' + L + '" x2="' + W + '" y1="' + y(t).toFixed(1) + '" y2="' + y(t).toFixed(1) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (y(t) + 3.5).toFixed(1) + '" text-anchor="end">' + (t >= 1000 ? fmt(t / 1000) + 'к' : fmt(t)) + '</text>';
    points.forEach(function (p, i) {
      var x = L + i * slot + (slot - bw) / 2, h = Math.max(p.v ? 2 : 0, H - B - y(p.v)), r = Math.min(4, bw / 2, h);
      var d = h ? 'M' + x + ',' + (H - B) + 'v' + (-(h - r)) + 'q0,' + (-r) + ' ' + r + ',' + (-r) + 'h' + (bw - 2 * r) + 'q' + r + ',0 ' + r + ',' + r + 'v' + (h - r) + 'z' : '';
      bars += '<rect class="hit" x="' + (L + i * slot) + '" y="' + T + '" width="' + slot + '" height="' + (H - T - B + 4) + '" data-tip="' + esc(p.tip) + '" data-x="' + (x + bw / 2) + '" data-y="' + (H - B - h) + '"' + (p.act ? ' data-act="' + p.act + '"' : '') + '/><path class="bar' + (p.dim ? ' dim' : '') + '" d="' + d + '"/>';
      if (i % every === 0 || i === n - 1 && n < 12) lab += '<text class="ax" x="' + (x + bw / 2) + '" y="' + (H - 5) + '" text-anchor="middle">' + esc(p.l) + '</text>';
    });
    var rows = points.map(function (p) { return '<tr><td>' + esc(p.full || p.l) + '</td><td>' + esc(p.vt || fmt(p.v)) + '</td></tr>'; }).join('');
    return '<div class="chart"><div class="ttl"><b>' + opt.title + '</b><span>' + (opt.note || '') + '</span></div><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opt.title + '. ' + (opt.summary || '')) + '"><g class="grid">' + g + '</g>' + bars + lab + '</svg><div class="tip" aria-hidden="true"></div><details><summary>Показати таблицею</summary><table><tbody>' + rows + '</tbody></table></details></div>';
  }
  function hbars(items, title, note) {
    var max = Math.max.apply(null, items.map(function (x) { return x.v; }).concat([1]));
    return '<div class="chart"><div class="ttl"><b>' + title + '</b><span>' + (note || '') + '</span></div><ul class="hbars">' + items.map(function (x) {
      return '<li><button type="button" data-act="' + x.act + '"><span class="l">' + esc(x.l) + '</span><span class="v num">' + x.vt + (x.sub ? '<small>' + x.sub + '</small>' : '') + '</span><span class="track"><i style="--v:' + (x.v / max * 100).toFixed(1) + '%"></i></span></button></li>';
    }).join('') + '</ul></div>';
  }
  function heat(a, b) {
    var cells = {}, days = [1, 2, 3, 4, 5, 6], hours = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19], cnt = {};
    for (var d = a; d <= b; d++) if (isWork(d)) cnt[dowOf(d)] = (cnt[dowOf(d)] || 0) + 1;
    D.visits.forEach(function (v) {
      if (v[0] < a || v[0] > b || v[5] === 2) return;
      for (var t = v[1]; t < v[1] + dur(v); t += 30) { var k = dowOf(v[0]) + ':' + Math.floor(t / 60); cells[k] = (cells[k] || 0) + 30; }
    });
    var NAMES = ['', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'], out = '<span></span>' + hours.map(function (h) { return '<span>' + (h % 2 ? '' : h) + '</span>'; }).join('');
    var P = function (w, h) { var cap = (cnt[w] || 0) * D.masters.length * 60; return cap ? Math.min(1, (cells[w + ':' + h] || 0) / cap) : 0; };
    var all = []; days.forEach(function (w) { hours.forEach(function (h) { all.push(P(w, h)); }); });
    var lo = Math.min.apply(null, all), span = Math.max(0.01, Math.max.apply(null, all) - lo); // шкала від найтихішої до найщільнішої години
    days.forEach(function (w) {
      out += '<span>' + NAMES[w] + '</span>';
      hours.forEach(function (h) {
        var p = P(w, h);
        out += '<button type="button" style="--p:' + Math.round(6 + (p - lo) / span * 88) + '%" data-heat="' + NAMES[w] + ', ' + h + ':00 · зайнято ' + Math.round(p * 100) + '%" aria-label="' + NAMES[w] + ', ' + h + ':00, зайнято ' + Math.round(p * 100) + '%"></button>';
      });
    });
    return '<div class="chart"><div class="ttl"><b>Коли зайнято</b><span id="heatCap">торкніться клітинки</span></div><div class="heat">' + out + '</div><div class="legend">' + Math.round(lo * 100) + '%<i></i>' + Math.round((lo + span) * 100) + '% зайнято</div></div>';
  }

  /* ---------- екрани ---------- */
  var R = {};
  R.today = function () {
    var vs = inRange(T0, T0).filter(function (i) { return V(i)[5] !== 2; }), m = metrics(T0, T0);
    var title = '<h1>' + fD(T0, { weekday: 'long' }).replace(/^./, function (c) { return c.toUpperCase(); }) + ', <em>' + fD(T0, { day: 'numeric', month: 'long' }) + '</em></h1>';
    if (STATE === 'empty') return title + empty('cal', 'Записів ще немає', 'Поділіться посиланням на запис в Instagram і Google Maps. Перший запис з’явиться тут, а бот одразу напише вам.', '<button class="btn btn-acc" type="button" data-act="copylink">Скопіювати посилання на запис</button>');
    if (!isWork(T0)) {
      var nx = T0 + 1; while (!isWork(nx)) nx++;
      return title + '<p class="sub">Сьогодні вихідний за графіком.</p>' + empty('cal', 'Відпочивайте', 'Наступний робочий день ' + fD(nx, { weekday: 'long', day: 'numeric', month: 'long' }) + ': ' + plural(inRange(nx, nx).length, 'запис', 'записи', 'записів') + '.', '<a class="btn btn-line" href="#/schedule" data-sch="' + nx + '">Відкрити розклад</a>') + feed();
    }
    var dim = new Date(dateOf(T0)); var y = dim.getUTCFullYear(), mo = dim.getUTCMonth(), wd = 0;
    for (var k = 1; k <= new Date(Date.UTC(y, mo + 1, 0)).getUTCDate(); k++) if (D.hours.days.indexOf(new Date(Date.UTC(y, mo, k)).getUTCDay()) >= 0) wd++;
    var plan = Math.round(D.settings.planMonth / wd / 10) * 10, inBook = vs.reduce(function (a, i) { var s = st(V(i)); return a + (s === 'noshow' ? 0 : V(i)[7]); }, 0);
    var sp = [], d = T0; while (sp.length < 12 && d >= D.meta.from) { if (isWork(d)) sp.unshift(d); d--; }
    var spm = Math.max.apply(null, sp.map(function (x) { return metrics(x, x).rev; }).concat([1]));
    var spark = '<div class="spark" aria-hidden="true">' + sp.map(function (x) { return '<i class="' + (x === T0 ? 'cur' : '') + '" style="height:' + Math.max(6, metrics(x, x).rev / spm * 100).toFixed(0) + '%"></i>'; }).join('') + '</div>';
    var hero = tile('Виручка сьогодні · ' + (NOW >= D.hours.close ? 'день закрито' : 'зараз ' + hm(NOW)), fmt(m.rev), 'грн', 'drill:todayRev',
      '<div class="meter" aria-hidden="true"><i style="--v:' + Math.min(100, m.rev / plan * 100).toFixed(1) + '%"></i></div><div class="meter-cap"><span>План дня ' + money(plan) + '</span><span>У записах ' + money(inBook) + '</span></div>' + spark, 'hero');
    var past = vs.filter(function (i) { var s = st(V(i)); return s === 'done' || s === 'noshow'; }).length;
    var fr = []; D.masters.forEach(function (mm, mi) { gaps(T0, mi, NOW).forEach(function (g) { fr.push([mi, g]); }); });
    fr.sort(function (x, y) { return x[1][0] - y[1][0] || x[0] - y[0]; });
    var tiles = '<div class="grid2" style="margin-top:8px">' +
      tile('Записи', past + '<span>з ' + vs.length + '</span>', '', 'drill:todayAll', '<span class="delta">пройшли / всього</span>') +
      tile('Заповненість', Math.round(m.fill * 100), '%', 'drill:todayAll', '<div class="meter" aria-hidden="true" style="margin-top:9px;height:5px"><i style="--v:' + Math.min(100, m.fill * 100).toFixed(0) + '%"></i></div>') +
      tile('Неявки', m.noshow.length, '', 'drill:todayNo', '<span class="delta' + (m.noshow.length ? ' down' : '') + '">' + (m.noshow.length ? 'напишіть їм' : 'все чисто') + '</span>') +
      tile('Вільні вікна', fr.length, '', 'scroll:free', '<span class="delta">' + (fr.length ? plural(fr.reduce(function (a, x) { return a + x[1][1] - x[1][0]; }, 0) / 60 | 0, 'година', 'години', 'годин') + ' до закриття' : 'день повний') + '</span>') +
      '</div>';
    var free = '<h2 id="free">Вільні вікна сьогодні <span>' + (fr.length ? plural(fr.length, 'вікно', 'вікна', 'вікон') : '') + '</span></h2>' + (fr.length ? '<div class="card"><ul class="list">' + fr.slice(0, 6).map(function (x) {
      return '<li><button class="rowbtn" type="button" data-act="gap:' + T0 + ':' + x[0] + ':' + x[1][0] + ':' + x[1][1] + '"><span class="t">' + hm(x[1][0]) + '</span><span class="main"><b>' + esc(D.masters[x[0]].name) + '</b><span>до ' + hm(x[1][1]) + ' · ' + plural(x[1][1] - x[1][0], 'хвилина', 'хвилини', 'хвилин') + '</span></span><span class="end"><span class="chip-s acc">вільно</span></span></button></li>';
    }).join('') + '</ul></div><button class="btn btn-acc btn-block" type="button" data-act="fill" style="margin-top:10px">' + I.send + 'Заповнити вікна</button>' : '<div class="empty"><b>Сьогодні все зайнято</b><p>Нових вікон немає. Лист очікування: ' + plural(D.waitlist.length, 'людина', 'людини', 'людей') + '.</p></div>');
    var next = vs.filter(function (i) { var s = st(V(i)); return s === 'next' || s === 'now'; }).sort(function (x, y) { return V(x)[1] - V(y)[1]; });
    var nextHtml = '<h2>Далі сьогодні <span>' + (next.length ? plural(next.length, 'запис', 'записи', 'записів') : '') + '</span></h2>' + (next.length ? '<div class="card"><ul class="list">' + next.slice(0, 5).map(function (i) { return visitRow(i); }).join('') + '</ul>' + (next.length > 5 ? '<button class="more" type="button" data-act="drill:todayNext">Усі ' + next.length + '</button>' : '') + '</div>' : '<div class="empty"><b>На сьогодні все</b><p>Записи закінчились. Завтра: ' + plural(inRange(T0 + 1, T0 + 1).length, 'запис', 'записи', 'записів') + '.</p></div>');
    return title + (genBanner ? '<div class="banner gen">Банер «Працюємо з генератором» показується на сторінці запису.</div>' : '') + '<div style="margin-top:14px">' + hero + '</div>' + tiles + free + nextHtml + feed();
  };
  function feed() {
    var ev = [];
    D.visits.forEach(function (v, i) {
      var s = st(v), at;
      if (v[9] === T0 && v[0] >= T0) { at = 420 + Math.round(hash(i) * Math.max(30, Math.min(NOW, 1260) - 420)); if (at <= NOW) ev.push([at, 'new', i]); }
      if (v[0] !== T0) return;
      if (s === 'noshow') ev.push([v[1] + 15, 'no', i]);
      if (s === 'done' && v[8] && v[1] + dur(v) + 40 <= NOW) ev.push([v[1] + dur(v) + 40, 'rate', i]);
      if (s === 'cancel') ev.push([Math.max(480, v[1] - 150), 'cancel', i]);
    });
    ev = ev.filter(function (e) { return e[0] <= NOW; }).sort(function (a, b) { return b[0] - a[0]; });
    if (!ev.length) return '<h2>Стрічка дня</h2><div class="empty"><b>Поки тихо</b><p>Нові записи, відгуки й неявки з’являться тут, щойно станеться.</p></div>';
    var TX = {
      'new': function (v) { return ['Новий запис · ' + D.sources[v[6]], esc(D.clients[v[4]].n) + ' на ' + (v[0] === T0 ? 'сьогодні' : fD(v[0])) + ', ' + hm(v[1]) + ' · ' + esc(D.masters[v[3]].name), 'acc', 'новий'] ; },
      no: function (v) { return ['Не прийшов', esc(D.clients[v[4]].n) + ' · ' + hm(v[1]) + ' · ' + esc(D.masters[v[3]].name), 'err', 'неявка']; },
      rate: function (v) { return ['Відгук ' + '★'.repeat(v[8]), esc(D.clients[v[4]].n) + ' про ' + esc(D.masters[v[3]].name), '', v[8] + ' з 5']; },
      cancel: function (v) { return ['Скасував запис', esc(D.clients[v[4]].n) + ' · ' + hm(v[1]) + ', вікно звільнилось', 'warn', 'скасовано']; }
    };
    return '<h2>Стрічка дня <span>' + plural(ev.length, 'подія', 'події', 'подій') + '</span></h2><div class="card"><ul class="list">' + ev.slice(0, 6).map(function (e) {
      var t = TX[e[1]](V(e[2]));
      return '<li><button class="rowbtn" type="button" data-act="visit:' + e[2] + '"><span class="t">' + hm(e[0]) + '</span><span class="main"><b>' + t[0] + '</b><span>' + t[1] + '</span></span><span class="end"><span class="chip-s ' + t[2] + '">' + t[3] + '</span></span></button></li>';
    }).join('') + '</ul></div>';
  }

  function anaRange() {
    var p = ui.ana;
    if (p === 'custom') return [ui.anaFrom, ui.anaTo];
    var L = { day: 1, week: 7, month: 30, q: 90 }[p];
    return [Math.max(D.meta.from, T0 - L + 1), T0];
  }
  R.analytics = function () {
    var rg = anaRange(), a = rg[0], b = rg[1], m = metrics(a, b), p = prevOf(a, b), len = b - a + 1;
    var chips = [['day', 'День'], ['week', '7 днів'], ['month', '30 днів'], ['q', '90 днів'], ['custom', ui.ana === 'custom' ? fD(a, { day: 'numeric', month: 'short' }) + '–' + fD(b, { day: 'numeric', month: 'short' }) : 'Свій…']];
    var head = '<h1>Аналітика</h1><div class="seg" role="group" aria-label="Період" style="margin-top:12px">' + chips.map(function (c) { return '<button type="button" data-act="ana:' + c[0] + '" aria-pressed="' + (ui.ana === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      '<p class="sub" style="margin-top:8px">' + (len === 1 ? fD(a, { weekday: 'long', day: 'numeric', month: 'long' }) : fD(a, { day: 'numeric', month: 'long' }) + ' – ' + fD(b, { day: 'numeric', month: 'long' })) + (p ? ' · порівняно з ' + (len === 1 ? 'тим самим днем тижня раніше' : 'попередніми ' + plural(len, 'днем', 'днями', 'днями')) : '') + '</p>';
    if (STATE === 'empty' || !m.ids.length) return head + empty('chart', 'Цифри з’являться після перших візитів', 'Виручка, середній чек, нові й повторні клієнти рахуються самі з записів. Нічого заповнювати не треба.', STATE === 'empty' ? '<button class="btn btn-acc" type="button" data-act="copylink">Скопіювати посилання на запис</button>' : '<button class="btn btn-line" type="button" data-act="ana:month">Показати 30 днів</button>');
    var lost = lostCount();
    var t = '<div class="grid2" style="margin-top:12px">' +
      tile('Виручка', fmt(m.rev), 'грн', 'drill:aRev', delta(m.rev, p && p.rev)) +
      tile('Середній чек', fmt(m.avg || 0), 'грн', 'drill:aRev', delta(m.avg, p && p.avg)) +
      tile('Візити', m.done.length, '', 'drill:aRev', delta(m.done.length, p && p.done.length)) +
      tile('Заповненість', Math.round(m.fill * 100), '%', 'drill:aAll', delta(m.fill, p && p.fill, 'pp')) +
      tile('Неявки', pct(m.noshowP).replace('%', ''), '%', 'drill:aNo', delta(m.noshowP, p && p.noshowP, 'pp-good-down')) +
      tile('Скасування', pct(m.cancelP).replace('%', ''), '%', 'drill:aCancel', delta(m.cancelP, p && p.cancelP, 'pp-good-down')) +
      tile('Нові клієнти', m.newC.length, '', 'drill:aNew', delta(m.newC.length, p && p.newC.length)) +
      tile('Повторні клієнти', m.repC.length, '', 'drill:aRep', delta(m.repC.length, p && p.repC.length)) +
      tile('Записались знову', pct(m.rebookP).replace('%', ''), '%', 'drill:aRebook', '<span class="delta">ще до виходу з крісла</span>') +
      tile('Втрачені', lost, '', 'drill:lost', '<span class="delta">не були ' + D.settings.lostDays + '+ днів</span>') + '</div>';
    var pts = [];
    if (len <= 31) { for (var d = a; d <= b; d++) if (isWork(d)) { var r = metrics(d, d); pts.push({ v: r.rev, l: fD(d, { day: 'numeric' }), full: fD(d), tip: fD(d) + ' · ' + money(r.rev), vt: money(r.rev), act: 'drill:day:' + d, dim: d === T0 && NOW < D.hours.close }); } }
    else { for (var w = b; w >= a; w -= 7) { var wa = Math.max(a, w - 6), rw = metrics(wa, w); pts.unshift({ v: rw.rev, l: fD(wa, { day: 'numeric', month: 'numeric' }), full: fD(wa, { day: 'numeric', month: 'short' }) + '–' + fD(w, { day: 'numeric', month: 'short' }), tip: fD(wa, { day: 'numeric', month: 'short' }) + '–' + fD(w, { day: 'numeric', month: 'short' }) + ' · ' + money(rw.rev), vt: money(rw.rev) }); } }
    var chart = len > 1 ? '<h2>Виручка</h2>' + columns(pts, { title: len <= 31 ? 'По днях' : 'По тижнях', note: 'грн, візити, що відбулися', summary: 'Разом ' + money(m.rev) }) : '';
    var src = D.sources.map(function (s, i) { var ids = m.ids.filter(function (j) { return V(j)[6] === i && V(j)[5] !== 2; }); return { l: s, v: ids.length, vt: fmt(ids.length), sub: pct(ids.length / Math.max(1, m.ids.length - m.cancel.length)), act: 'drill:src:' + i }; }).sort(function (x, y) { return y.v - x.v; });
    var svc = D.services.map(function (s, i) { var ids = m.done.filter(function (j) { return V(j)[2] === i; }); return { l: s[1], v: ids.reduce(function (x, j) { return x + V(j)[7]; }, 0), n: ids.length, act: 'drill:svc:' + i }; }).filter(function (x) { return x.n; }).sort(function (x, y) { return y.v - x.v; }).map(function (x) { x.vt = money(x.v); x.sub = '· ' + x.n; return x; });
    return head + t + chart + (len >= 7 ? '<h2>Завантаження</h2>' + heat(a, b) : '') + '<h2>Звідки записи</h2>' + hbars(src, 'Канали', 'записів за період') + '<h2>Топ послуг</h2>' + hbars(svc, 'За виручкою', 'грн · візитів') +
      '<a class="tile" href="#/team" style="margin-top:16px;text-decoration:none"><small>Команда</small><strong style="font-size:19px">Хто скільки заробив</strong>' + I.chev + '</a><p class="foot">Виручка й середній чек лише за візитами, що відбулися. Демо-дані, ' + D.meta.slug + '.</p>';
  };

  function teamRange() { var L = { week: 7, month: 30, q: 90 }[ui.team]; return [Math.max(D.meta.from, T0 - L + 1), T0]; }
  function salary(mi, r, a, b) {
    var p = D.masters[mi].pay, days = {}, k = (b - a + 1) / 30.4;
    r.done.forEach(function (i) { days[V(i)[0]] = 1; });
    var shifts = Object.keys(days).length, cut = Math.round(r.rev * p.pct / 100);
    if (p.type === 'percent') return [cut, p.pct + '% від ' + money(r.rev)];
    if (p.type === 'mixed') { var base = Math.round(p.base * k / 10) * 10; return [base + cut, 'ставка ' + money(base) + ' + ' + p.pct + '% від ' + money(r.rev)]; }
    return [shifts * p.perShift + cut, plural(shifts, 'зміна', 'зміни', 'змін') + ' × ' + p.perShift + ' + ' + p.pct + '% від ' + money(r.rev)];
  }
  R.team = function () {
    var rg = teamRange(), a = rg[0], b = rg[1], len = b - a + 1;
    var head = backLink('#/more', 'Ще') + '<h1>Команда</h1><div class="seg" role="group" aria-label="Період" style="margin-top:12px">' + [['week', '7 днів'], ['month', '30 днів'], ['q', '90 днів']].map(function (c) { return '<button type="button" data-act="team:' + c[0] + '" aria-pressed="' + (ui.team === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div>';
    var rows = D.masters.map(function (mm, mi) { var r = metrics(a, b, mi); return { mi: mi, r: r, pay: salary(mi, r, a, b) }; }).sort(function (x, y) { return y.r.rev - x.r.rev; });
    var tot = rows.reduce(function (s, x) { return s + x.r.rev; }, 0), pay = rows.reduce(function (s, x) { return s + x.pay[0]; }, 0);
    var months = [2, 1, 0].map(function (k) { var dt = dateOf(T0); var y = dt.getUTCFullYear(), mo = dt.getUTCMonth() - k; var s = Date.UTC(y, mo, 1), e = Date.UTC(y, mo + 1, 0); return { a: T0 + Math.round((s - TODAY) / DAY), b: Math.min(T0, T0 + Math.round((e - TODAY) / DAY)), l: new Date(s).toLocaleDateString('uk-UA', { month: 'short', timeZone: 'UTC' }) }; });
    var top = '<div class="grid2" style="margin-top:12px">' + tile('Виручка команди', fmt(tot), 'грн', 'drill:aRevT') + tile('Фонд зарплат', fmt(pay), 'грн', 'noop', '<span class="delta">' + pct(pay / Math.max(1, tot)) + ' виручки</span>') + '</div>';
    if (!tot && STATE === 'empty') return head + top + empty('people', 'Майстри є, візитів ще немає', 'Цифри кожного майстра з’являться після перших записів: виручка, середній чек, повторні клієнти й зарплата.', '');
    return head + top + rows.map(function (x, k) {
      var mm = D.masters[x.mi], r = x.r;
      var mini = columns(months.map(function (mo) { var rr = metrics(Math.max(D.meta.from, mo.a), mo.b, x.mi); var part = mo.b === T0, l = part ? mo.l + ', ' + (mo.b - mo.a + 1) + ' дн.' : mo.l; return { v: rr.rev, l: l, tip: l + (part ? ', місяць триває' : '') + ' · ' + money(rr.rev), vt: money(rr.rev), dim: part }; }), { title: 'По місяцях', note: 'грн', h: 110, summary: mm.name });
      return '<article class="mcard"><div class="mhead"><span class="ava">' + esc(mm.name.slice(0, 1)) + '</span><span class="nm"><b>' + esc(mm.name) + '</b><small>з ' + mm.since + (isFinite(r.rating) ? ' · ★ ' + r.rating.toFixed(1).replace('.', ',') + ' (' + r.rated.length + ')' : '') + '</small></span><span class="rank">#' + (k + 1) + '</span></div>' +
        '<div class="mstats">' +
        '<button type="button" data-act="drill:mRev:' + x.mi + '"><small>Виручка</small><strong>' + fmt(r.rev) + '</strong></button>' +
        '<button type="button" data-act="drill:mRev:' + x.mi + '"><small>Сер. чек</small><strong>' + fmt(r.avg || 0) + '</strong></button>' +
        '<button type="button" data-act="drill:mAll:' + x.mi + '"><small>Заповненість</small><strong>' + pct(r.fill) + '</strong></button>' +
        '<button type="button" data-act="drill:mRep:' + x.mi + '"><small>Повторні</small><strong>' + pct(r.repC.length / Math.max(1, r.clients.length)) + '</strong></button>' +
        '<button type="button" data-act="drill:mNo:' + x.mi + '"><small>Неявки</small><strong>' + r.noshow.length + '</strong></button>' +
        '<button type="button" data-act="drill:mRebook:' + x.mi + '"><small>Запис знову</small><strong>' + pct(r.rebookP) + '</strong></button>' +
        '</div><div class="pay">Зарплата за ' + plural(len, 'день', 'дні', 'днів') + ': <b>' + money(x.pay[0]) + '</b><br><span class="sub" style="font-size:12.5px">' + x.pay[1] + '</span></div><div style="margin-top:10px">' + mini + '</div></article>';
    }).join('') + '<p class="foot">Схеми оплати задаються в налаштуваннях. Демо-дані.</p>';
  };

  R.clients = function () {
    if (STATE === 'empty') return '<h1>Клієнти</h1>' + empty('people', 'Клієнти з’являться після першого запису', 'Кожен, хто запишеться через сайт або бот, потрапить сюди з історією візитів, сумою і майстром.', '<button class="btn btn-acc" type="button" data-act="copylink">Скопіювати посилання на запис</button>');
    var all = D.clients.map(function (_, i) { return i; }), info = all.map(cinfo), counts = {};
    Object.keys(SEG).forEach(function (k) { counts[k] = k === 'all' ? all.length : info.filter(function (x) { return x.seg[k]; }).length; });
    var q = ui.q.trim().toLowerCase(), qd = q.replace(/\D/g, ''), list = all.filter(function (i) { return (ui.seg === 'all' || info[i].seg[ui.seg]) && (!q || info[i].c.n.toLowerCase().indexOf(q) >= 0 || qd.length > 2 && phone(i).replace(/\D/g, '').indexOf(qd) >= 0); });
    list.sort(ui.seg === 'sleep' || ui.seg === 'lost' ? function (x, y) { return info[y].since - info[x].since; } : ui.seg === 'vip' ? function (x, y) { return info[y].total - info[x].total; } : function (x, y) { var k = function (i) { return info[i].up.length ? 1e5 - info[i].up[0][0] * 1e3 - info[i].up[0][1] : info[i].last === null ? -1e5 : info[i].last; }; return k(y) - k(x); });
    var head = '<h1>Клієнти</h1><div class="search">' + I.search + '<input class="field" id="q" type="search" placeholder="Ім’я або телефон…" autocomplete="off" aria-label="Пошук клієнта" value="' + esc(ui.q) + '"></div>' +
      '<div class="chips" role="group" aria-label="Сегменти">' + Object.keys(SEG).map(function (k) { return '<button class="chip" type="button" data-act="seg:' + k + '" aria-pressed="' + (ui.seg === k) + '">' + SEG[k] + ' <span class="n">' + fmt(counts[k]) + '</span></button>'; }).join('') + '</div>';
    var hint = { 'new': 'Перший візит за останні 30 днів.', reg: 'Три й більше візитів, ходять у своєму ритмі.', vip: 'Сума за весь час від ' + money(VIP) + '.', sleep: 'Пропустили свій звичний цикл, але ще не втрачені.', lost: 'Не були ' + D.settings.lostDays + '+ днів. Строк змінюється в налаштуваннях.' }[ui.seg];
    var cta = ui.seg === 'sleep' && counts.sleep ? '<button class="btn btn-acc btn-block" type="button" data-act="sleepers" style="margin-top:10px">' + I.send + 'Запросити ' + plural(counts.sleep, 'сплячого', 'сплячих', 'сплячих') + '</button>' : '';
    if (!list.length) return head + empty('search', q ? 'Нікого з «' + esc(ui.q) + '»' : 'У сегменті поки нікого', q ? 'Перевірте написання або шукайте за частиною імені.' : 'Сегмент наповниться сам, коли з’являться такі клієнти.', q ? '<button class="btn btn-line" type="button" data-act="clearq">Очистити пошук</button>' : '');
    return head + (hint ? '<p class="sub" style="margin-top:10px">' + hint + '</p>' : '') + cta + '<p class="sub" style="margin:12px 0 8px">' + plural(list.length, 'клієнт', 'клієнти', 'клієнтів') + '</p><div class="card"><ul class="list">' + list.slice(0, ui.limit).map(function (i) {
      var x = info[i]; return clientRow(i, ui.seg === 'sleep' || ui.seg === 'lost' ? plural(x.since, 'день', 'дні', 'днів') : null);
    }).join('') + '</ul>' + (list.length > ui.limit ? '<button class="more" type="button" data-act="limit">Показати ще ' + Math.min(60, list.length - ui.limit) + ' з ' + fmt(list.length - ui.limit) + '</button>' : '') + '</div>';
  };
  R.client = function (ci) {
    if (!D.clients[ci]) return backLink('#/clients', 'Клієнти') + empty('people', 'Клієнта не знайдено', 'Можливо, картку видалили або посилання застаріло.', '<a class="btn btn-line" href="#/clients">До списку клієнтів</a>');
    var x = cinfo(ci), c = x.c, chip = SEGCHIP[x.main];
    var nextDue = x.last !== null ? x.last + x.cyc : null;
    var tags = (c.tags || []).map(function (t) { return '<span class="chip-s">' + esc(t) + '</span>'; }).join('') + '<button class="chip-s add" type="button" data-act="addtag:' + ci + '">+ тег</button>';
    var certs = D.certificates.filter(function (k) { return k[2] === ci; });
    return backLink('#/clients', 'Клієнти') + '<p class="cname">' + esc(c.n) + '</p><p class="sub" style="margin-top:4px">' + phone(ci) + (chip ? ' · <span class="chip-s ' + chip[1] + '">' + chip[0] + '</span>' : '') + '</p><div class="tags">' + tags + '</div>' +
      '<div class="grid2" style="margin-top:14px">' + tile('Візитів', x.done.length, '', 'drill:cVis:' + ci) + tile('За весь час', fmt(x.total), 'грн', 'drill:cVis:' + ci) + '</div>' +
      '<div class="card" style="margin-top:8px"><dl class="kv">' +
      '<dt>Майстер</dt><dd>' + (x.fm !== null ? esc(D.masters[x.fm].name) : '—') + '</dd>' +
      '<dt>Послуга</dt><dd>' + (x.fs !== null ? esc(D.services[x.fs][1]) : '—') + '</dd>' +
      '<dt>Середній чек</dt><dd>' + (x.done.length ? money(x.total / x.done.length) : '—') + '</dd>' +
      '<dt>Перший візит</dt><dd>' + (x.fv < D.meta.from ? 'давно, до вигрузки' : fD(x.fv)) + '</dd>' +
      '<dt>Пора знову</dt><dd>' + (x.up.length ? 'уже записаний на ' + fD(V(C[ci][C[ci].length - 1])[0]) : nextDue === null ? '—' : nextDue < T0 ? 'з ' + fD(nextDue) + ', ' + plural(T0 - nextDue, 'день', 'дні', 'днів') + ' тому' : '≈ ' + fD(nextDue)) + '</dd>' +
      '<dt>Звідки</dt><dd>' + D.sources[c.src] + '</dd>' +
      (certs.length ? '<dt>Сертифікати</dt><dd>' + certs.map(function (k) { return k[0] + ', ' + money(k[1]) + (k[4] === 'used' ? ' (погашено)' : ''); }).join('<br>') + '</dd>' : '') +
      '</dl></div>' +
      '<h2>Нотатка</h2><textarea class="field" id="note" data-ci="' + ci + '" placeholder="Що важливо пам’ятати: як стриже, що п’є, про що не питати…" aria-label="Нотатка про клієнта">' + esc(c.note || '') + '</textarea>' +
      '<div class="btn-row"><button class="btn btn-acc" type="button" data-act="book:' + ci + '">Записати</button><button class="btn btn-line" type="button" data-act="msg:' + ci + '">Написати</button></div>' +
      '<h2>Візити <span>' + plural(x.vs.length, 'запис', 'записи', 'записів') + '</span></h2><div class="card"><ul class="list">' + x.vs.slice().reverse().slice(0, 30).map(function (v) { return visitRow(D.visits.indexOf(v), 'sum'); }).join('') + '</ul></div>';
  };

  R.schedule = function () {
    var d = ui.schD, strip = '';
    for (var k = Math.max(D.meta.from, T0 - 3); k <= Math.min(D.meta.to, T0 + 10); k++) strip += '<button type="button" class="' + (isWork(k) ? '' : 'off') + (k === T0 ? ' today' : '') + '" data-act="schd:' + k + '" aria-pressed="' + (k === d) + '" aria-label="' + fD(k, { weekday: 'long', day: 'numeric', month: 'long' }) + '">' + fD(k, { weekday: 'short' }) + '<b>' + fD(k, { day: 'numeric' }) + '</b></button>';
    var head = '<h1>Розклад</h1><div class="seg" role="group" aria-label="Вигляд" style="margin-top:12px"><button type="button" data-act="sch:day" aria-pressed="' + (ui.sch === 'day') + '">День</button><button type="button" data-act="sch:week" aria-pressed="' + (ui.sch === 'week') + '">Тиждень</button></div>';
    var tools = '<div class="tools"><button class="btn btn-line" type="button" data-act="mass">Масовий перенос</button><button class="btn btn-line" type="button" data-act="gen" aria-pressed="' + genBanner + '">' + (genBanner ? 'Генератор: увімкнено' : 'Банер «Генератор»') + '</button><button class="btn btn-line" type="button" data-act="closehint">Закрити час</button></div>';
    var gb = genBanner ? '<div class="banner gen">На сторінці запису: «Працюємо з генератором, світло не завадить вашому візиту». <button class="x" type="button" data-act="gen">Вимкнути</button></div>' : '';
    if (ui.sch === 'week') {
      var days = []; for (var w = T0; days.length < 6 && w <= D.meta.to; w++) if (isWork(w)) days.push(w);
      return head + gb + '<ul class="week">' + days.map(function (wd) {
        var ids = inRange(wd, wd).filter(function (i) { return V(i)[5] !== 2; }), sum = ids.reduce(function (a, i) { return a + V(i)[7]; }, 0);
        return '<li><button type="button" data-act="schweek:' + wd + '"><div class="wh">' + fD(wd, { weekday: 'long', day: 'numeric', month: 'short' }) + '<span>' + plural(ids.length, 'запис', 'записи', 'записів') + ' · ' + money(sum) + '</span></div>' + D.masters.map(function (mm, mi) {
          var f = metrics(wd, wd, mi).fill; return '<div class="wm"><em>' + esc(mm.name) + '</em><div class="meter"><i style="--v:' + Math.min(100, f * 100).toFixed(0) + '%"></i></div><b>' + pct(f) + '</b></div>';
        }).join('') + '</button></li>';
      }).join('') + '</ul>';
    }
    var body;
    if (!isWork(d)) body = empty('cal', 'Вихідний', 'За графіком ' + fD(d, { weekday: 'long' }) + ' не працюємо. Графік змінюється в налаштуваннях.', '');
    else {
      var HH = 52, H = (D.hours.close - D.hours.open) / 60 * HH, top = function (t) { return (t - D.hours.open) / 60 * HH; };
      var hours = ''; for (var h = D.hours.open; h <= D.hours.close; h += 60) hours += '<span style="top:' + top(h) + 'px">' + hm(h) + '</span>';
      var cols = D.masters.map(function (mm, mi) {
        var vs = inRange(d, d, mi).filter(function (i) { return V(i)[5] !== 2; });
        var free = gaps(d, mi, d === T0 ? NOW : d < T0 ? 1e4 : 0).map(function (g) { return '<button class="slot-free" type="button" style="top:' + top(g[0]) + 'px;height:' + (top(g[1]) - top(g[0]) - 2) + 'px" data-act="gap:' + d + ':' + mi + ':' + g[0] + ':' + g[1] + '" aria-label="Вільно ' + hm(g[0]) + '–' + hm(g[1]) + ', ' + esc(mm.name) + '"></button>'; }).join('');
        var cl = closed.filter(function (x) { return x.d === d && x.m === mi; }).map(function (x) { return '<button class="vis closed" type="button" data-act="unclose:' + closed.indexOf(x) + '" style="top:' + top(x.t) + 'px;height:' + (top(x.t + x.dur) - top(x.t) - 2) + 'px"><b>Закрито</b><span>' + hm(x.t) + '–' + hm(x.t + x.dur) + '</span></button>'; }).join('');
        return '<div class="col" style="height:' + H + 'px">' + free + cl + vs.map(function (i) {
          var v = V(i), s = st(v), hgt = top(v[1] + dur(v)) - top(v[1]) - 2;
          return '<button class="vis ' + s + '" type="button" data-act="visit:' + i + '" style="top:' + top(v[1]) + 'px;height:' + hgt + 'px" aria-label="' + hm(v[1]) + ', ' + esc(D.clients[v[4]].n) + ', ' + esc(D.services[v[2]][1]) + ', ' + ST[s][0] + '"><b>' + esc(D.clients[v[4]].n) + '</b>' + (hgt > 34 ? '<span>' + hm(v[1]) + ' · ' + esc(D.services[v[2]][1]) + '</span>' : '') + '</button>';
        }).join('') + '</div>';
      }).join('');
      var nl = d === T0 && NOW > D.hours.open && NOW < D.hours.close ? '<div class="nowline" style="top:' + top(NOW) + 'px" aria-hidden="true"></div>' : '';
      body = '<div class="sched" style="--cols:' + D.masters.length + ';--hh:' + HH + 'px"><div class="sched-h"><span></span>' + D.masters.map(function (mm, mi) { var r = metrics(d, d, mi); return '<span>' + esc(mm.name) + '<small>' + pct(r.fill) + ' · ' + plural(r.ids.length - r.cancel.length, 'запис', 'записи', 'записів') + '</small></span>'; }).join('') + '</div><div class="sched-b"><div class="hours" style="height:' + H + 'px">' + hours + '</div>' + cols + nl + '</div></div><p class="foot">Торкніться вільного місця, щоб записати або закрити час. Запис можна перенести з його картки.</p>';
    }
    return head + '<div class="days" role="group" aria-label="День">' + strip + '</div>' + tools + gb + body;
  };

  R.marketing = function () {
    var sleepers = D.clients.map(function (_, i) { return i; }).filter(function (i) { return cinfo(i).seg.sleep; });
    var avg = metrics(T0 - 29, T0).avg || 500, back = Math.round(sleepers.length * 0.25);
    var head = backLink('#/more', 'Ще') + '<h1>Маркетинг</h1><p class="sub">Кого повернути і що це дало в гривнях.</p>';
    if (STATE === 'empty') return head + empty('send', 'Кампанії запускаються, коли є кому писати', 'Після перших клієнтів тут з’явиться повернення сплячих, розсилки й сертифікати з результатом у гривнях.', '');
    var hero = sleepers.length ? '<button class="tile hero" type="button" data-act="sleepers" style="margin-top:14px"><small>Сплячі клієнти: пропустили свій цикл</small><strong class="num">' + sleepers.length + '<span>людей</span></strong><span class="delta up">≈ ' + back + ' повернуться, ≈ ' + money(back * avg) + '</span><span class="btn btn-acc btn-block" style="margin-top:12px">' + I.send + 'Підготувати запрошення</span></button>' : '';
    var camps = D.campaigns.slice().sort(function (x, y) { return y.d - x.d; }).map(function (c) {
      return '<article class="mcard"><div class="mhead"><span class="nm"><b style="font-size:17px">' + esc(c.name) + '</b><small>' + fD(c.d, { day: 'numeric', month: 'long' }) + ' · ' + esc(c.text) + '</small></span></div><div class="mstats">' +
        '<button type="button" data-act="noop"><small>Надіслали</small><strong>' + fmt(c.sent) + '</strong></button>' +
        '<button type="button" data-act="' + (c.back.length ? 'drill:camp:' + c.id : 'noop') + '"><small>Повернулись</small><strong>' + (c.fresh ? '…' : fmt(c.back.length)) + '</strong></button>' +
        '<button type="button" data-act="' + (c.back.length ? 'drill:campRev:' + c.id : 'noop') + '"><small>Принесли</small><strong>' + (c.fresh ? '…' : fmt(c.revenue)) + '</strong></button></div>' +
        (c.fresh ? '<p class="sub" style="margin-top:8px">Рахуємо повернення 21 день після розсилки.</p>' : '<p class="sub" style="margin-top:8px">Повернулись ' + pct(c.back.length / Math.max(1, c.sent)) + ' тих, кому написали.</p>') + '</article>';
    }).join('');
    var certs = D.certificates, active = certs.filter(function (k) { return k[4] === 'active'; });
    var cert = '<h2>Сертифікати <span>' + plural(certs.length, 'продано', 'продано', 'продано') + '</span></h2><div class="grid2">' + tile('Продано на', fmt(certs.reduce(function (a, k) { return a + k[1]; }, 0)), 'грн', 'certs') + tile('Ще не погашено', fmt(active.reduce(function (a, k) { return a + k[1]; }, 0)), 'грн', 'certs') + '</div>';
    var wl = '<h2>Лист очікування <span>' + plural(D.waitlist.length, 'людина', 'людини', 'людей') + '</span></h2>' + (D.waitlist.length ? '<div class="card"><ul class="list">' + D.waitlist.map(function (w) { return clientRow(w[0], '<span class="chip-s">' + esc(w[1]) + '</span>'); }).join('') + '</ul></div>' : '<div class="empty"><b>Нікого не чекає</b><p>Коли вільних вікон немає, бот пропонує клієнту стати в чергу.</p></div>');
    return head + hero + '<h2>Кампанії <span>' + plural(D.campaigns.length, 'кампанія', 'кампанії', 'кампаній') + '</span></h2>' + (camps || '<div class="empty"><b>Ще не було розсилок</b><p>Почніть із запрошення сплячих: це найдешевші повернення.</p></div>') + cert + wl;
  };

  R.more = function () {
    var rg = [T0 - 29, T0], best = D.masters.map(function (m, mi) { return [mi, metrics(rg[0], rg[1], mi).rev]; }).sort(function (x, y) { return y[1] - x[1]; })[0];
    var lc = D.campaigns.slice().sort(function (x, y) { return y.d - x.d; })[0];
    var row = function (href, icon, t, s) { return '<li><a class="rowbtn" href="' + href + '" style="text-decoration:none"><span class="ava" style="background:var(--acc-wash);color:var(--acc-ink)">' + I[icon].replace('<svg', '<svg width="20" height="20"') + '</span><span class="main"><b>' + t + '</b><span>' + s + '</span></span><span class="end" style="position:relative;width:16px">' + I.chev + '</span></a></li>'; };
    return '<h1>Ще</h1><div class="card" style="margin-top:14px"><ul class="list">' +
      row('#/team', 'people', 'Команда', best && best[1] ? 'Лідер 30 днів: ' + esc(D.masters[best[0]].name) + ', ' + money(best[1]) : 'Майстри, виручка, зарплати') +
      row('#/marketing', 'send', 'Маркетинг', lc ? 'Остання кампанія: повернулось ' + lc.back.length : 'Повернення сплячих, розсилки, сертифікати') +
      row('#/settings', 'gear', 'Налаштування', 'Послуги, графік, доступи, план') + '</ul></div>' +
      '<p class="foot">Пульт Avenue Digital · прототип на демо-даних ' + D.meta.slug + '. Повідомлення нікому не надсилаються.</p>';
  };

  R.settings = function () {
    var themeSeg = tg ? '<p class="sub">Тема така сама, як у вашому Telegram.</p>' : '<div class="seg" role="group" aria-label="Тема">' + [['auto', 'Авто'], ['light', 'Світла'], ['dark', 'Темна']].map(function (t) { var cur = (function () { try { return localStorage.getItem('pult-theme') || 'auto'; } catch (e) { return 'auto'; } })(); return '<button type="button" data-act="theme:' + t[0] + '" aria-pressed="' + (cur === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
    var PAY = function (p) { return p.type === 'percent' ? p.pct + '% від виручки' : p.type === 'mixed' ? 'ставка ' + money(p.base) + ' + ' + p.pct + '%' : p.perShift + ' грн за зміну + ' + p.pct + '%'; };
    var DN = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    var kv = function (rows) { return '<div class="card"><dl class="kv">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl></div>'; };
    return backLink('#/more', 'Ще') + '<h1>Налаштування</h1>' +
      '<h2>Бізнес</h2>' + kv([['Назва', esc(D.meta.title)], ['Місто', D.meta.city], ['Графік', D.hours.days.map(function (x) { return DN[x]; }).join(', ') + ', ' + hm(D.hours.open) + '–' + hm(D.hours.close)], ['Крок запису', D.hours.slot + ' хв']]) +
      '<h2>Послуги і ціни <span>' + D.services.length + '</span></h2><div class="card"><ul class="list">' + D.services.map(function (s) { return '<li><button class="rowbtn" type="button" data-act="demo:ціну"><span class="main" style="grid-column:1/3"><b>' + esc(s[1]) + '</b><span>' + s[3] + ' хв' + (s[4] ? ' · повтор через ' + s[4] + ' днів' : '') + '</span></span><span class="end">' + money(s[2]) + '</span></button></li>'; }).join('') + '</ul></div>' +
      '<h2>Команда і доступи</h2><div class="card"><ul class="list"><li><div class="rowbtn"><span class="ava">Ви</span><span class="main"><b>Власник</b><span>бачить усе, зокрема гроші команди</span></span><span class="end"><span class="chip-s acc">усе</span></span></div></li>' + D.masters.map(function (m) { return '<li><button class="rowbtn" type="button" data-act="demo:доступ"><span class="ava">' + esc(m.name.slice(0, 1)) + '</span><span class="main"><b>' + esc(m.name) + '</b><span>майстер · ' + PAY(m.pay) + '</span></span><span class="end"><span class="chip-s">своє</span></span></button></li>'; }).join('') + '<li><button class="rowbtn" type="button" data-act="demo:запрошення"><span class="ava">+</span><span class="main"><b>Додати адміністратора</b><span>розклад і клієнти, без грошей команди</span></span></button></li></ul></div>' +
      '<h2>Аналітика</h2><div class="card" style="padding:14px"><p style="font-weight:500">Клієнт втрачений, якщо не був</p><div class="seg" role="group" aria-label="Строк втраченого" style="margin-top:8px;background:var(--card2)">' + [30, 45, 60, 90].map(function (n) { return '<button type="button" data-act="lost:' + n + '" aria-pressed="' + (D.settings.lostDays === n) + '">' + n + ' днів</button>'; }).join('') + '</div>' +
      '<label for="plan" style="display:block;font-weight:500;margin-top:16px">План виручки на місяць, грн</label><input class="field num" id="plan" type="text" inputmode="numeric" autocomplete="off" value="' + fmt(D.settings.planMonth) + '" style="margin-top:8px"><p class="sub" style="margin-top:6px">З нього рахується план дня на екрані «Сьогодні».</p></div>' +
      '<h2>Прототип</h2><div class="card" style="padding:14px"><p style="font-weight:500;margin-bottom:8px">Тема</p>' + themeSeg + '<p style="font-weight:500;margin:16px 0 8px">Показати стан</p><div class="chips" style="margin:0;padding:0;flex-wrap:wrap">' + [['', 'Звичайний'], ['empty', 'Новий бізнес'], ['loading', 'Завантаження'], ['error', 'Помилка'], ['long', 'Довгі імена']].map(function (s) { return '<button class="chip" type="button" data-act="state:' + s[0] + '" aria-pressed="' + (STATE === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div></div>' +
      '<p class="foot">' + esc(D.meta.note) + '</p>';
  };

  /* ---------- «цифра → люди» ---------- */
  var drillState = null;
  function drill(key) {
    var p = key.split(':'), k = p[0], arg = +p[1], rg = anaRange(), m, title, sub, ids = [], cls = [], kind = 'v';
    var tr = teamRange();
    switch (k) {
      case 'todayRev': m = metrics(T0, T0); ids = m.done; title = 'Виручка сьогодні'; sub = money(m.rev) + ' · ' + plural(ids.length, 'візит', 'візити', 'візитів'); break;
      case 'todayAll': ids = inRange(T0, T0).filter(function (i) { return V(i)[5] !== 2; }); title = 'Записи сьогодні'; sub = plural(ids.length, 'запис', 'записи', 'записів'); break;
      case 'todayNext': ids = inRange(T0, T0).filter(function (i) { var s = st(V(i)); return s === 'next' || s === 'now'; }); title = 'Далі сьогодні'; break;
      case 'todayNo': ids = metrics(T0, T0).noshow; title = 'Не прийшли сьогодні'; sub = ids.length ? 'Напишіть, щоб перенести візит' : ''; break;
      case 'aRev': m = metrics(rg[0], rg[1]); ids = m.done; title = 'Візити, що відбулися'; sub = money(m.rev); break;
      case 'aRevT': m = metrics(tr[0], tr[1]); ids = m.done; title = 'Візити команди'; sub = money(m.rev); break;
      case 'aAll': m = metrics(rg[0], rg[1]); ids = m.ids.filter(function (i) { return V(i)[5] !== 2; }); title = 'Усі записи за період'; break;
      case 'aNo': ids = metrics(rg[0], rg[1]).noshow; title = 'Не прийшли'; break;
      case 'aCancel': ids = metrics(rg[0], rg[1]).cancel; title = 'Скасовані записи'; break;
      case 'aNew': cls = metrics(rg[0], rg[1]).newC; kind = 'c'; title = 'Нові клієнти'; sub = 'Перший візит у цей період'; break;
      case 'aRep': cls = metrics(rg[0], rg[1]).repC; kind = 'c'; title = 'Повторні клієнти'; break;
      case 'aRebook': ids = metrics(rg[0], rg[1]).rebook; title = 'Записались знову до виходу'; sub = 'Наступний візит створено в день візиту'; break;
      case 'lost': cls = D.clients.map(function (_, i) { return i; }).filter(function (i) { return cinfo(i).seg.lost; }); kind = 'c'; title = 'Втрачені клієнти'; sub = 'Не були ' + D.settings.lostDays + '+ днів'; break;
      case 'day': ids = metrics(arg, arg).done; title = fD(arg, { weekday: 'long', day: 'numeric', month: 'long' }); sub = money(metrics(arg, arg).rev); break;
      case 'src': m = metrics(rg[0], rg[1]); ids = m.ids.filter(function (i) { return V(i)[6] === arg && V(i)[5] !== 2; }); title = 'Записи: ' + D.sources[arg]; break;
      case 'svc': ids = metrics(rg[0], rg[1]).done.filter(function (i) { return V(i)[2] === arg; }); title = D.services[arg][1]; break;
      case 'mRev': m = metrics(tr[0], tr[1], arg); ids = m.done; title = D.masters[arg].name + ': візити'; sub = money(m.rev); break;
      case 'mAll': ids = metrics(tr[0], tr[1], arg).ids.filter(function (i) { return V(i)[5] !== 2; }); title = D.masters[arg].name + ': усі записи'; break;
      case 'mRep': cls = metrics(tr[0], tr[1], arg).repC; kind = 'c'; title = D.masters[arg].name + ': повторні клієнти'; break;
      case 'mNo': ids = metrics(tr[0], tr[1], arg).noshow; title = D.masters[arg].name + ': неявки'; break;
      case 'mRebook': ids = metrics(tr[0], tr[1], arg).rebook; title = D.masters[arg].name + ': записались знову'; break;
      case 'cVis': ids = C[arg].slice(); title = D.clients[arg].n; sub = 'Усі візити'; break;
      case 'camp': case 'campRev':
        var c = D.campaigns.filter(function (x) { return x.id === p[1]; })[0];
        if (k === 'camp') { cls = c.back; kind = 'c'; title = 'Повернулись після «' + c.name + '»'; sub = plural(c.back.length, 'клієнт', 'клієнти', 'клієнтів') + ' з ' + c.sent; }
        else { ids = D.visits.map(function (v, i) { return i; }).filter(function (i) { var v = V(i); return c.back.indexOf(v[4]) >= 0 && v[0] >= c.d && v[0] <= c.d + 21 && v[5] === 0; }); title = 'Що принесла «' + c.name + '»'; sub = money(c.revenue); }
        break;
    }
    if (!sub) sub = kind === 'c' ? plural(cls.length, 'клієнт', 'клієнти', 'клієнтів') : plural(ids.length, 'запис', 'записи', 'записів');
    if (kind === 'v') ids.sort(function (x, y) { return V(y)[0] - V(x)[0] || V(x)[1] - V(y)[1]; });
    drillState = { title: title, sub: sub, ids: ids, cls: cls, kind: kind, n: 50 };
    renderDrill();
  }
  function renderDrill() {
    var s = drillState, arr = s.kind === 'c' ? s.cls : s.ids;
    var body = !arr.length ? '<div class="empty" style="margin:0"><b>Нікого</b><p>За цей період за цим числом людей немає.</p></div>' :
      '<div class="card"><ul class="list">' + arr.slice(0, s.n).map(function (i) { return s.kind === 'c' ? clientRow(i) : visitRow(i, 'sum'); }).join('') + '</ul>' + (arr.length > s.n ? '<button class="more" type="button" data-act="drillmore">Показати ще ' + Math.min(50, arr.length - s.n) + ' з ' + (arr.length - s.n) + '</button>' : '') + '</div>';
    openSheet(s.title, s.sub, body);
  }

  /* ---------- шторка, тост ---------- */
  var lastFocus = null, sheetOpen = false;
  function openSheet(title, sub, body) {
    $('sheetTitle').textContent = title; $('sheetSub').textContent = sub || ''; $('sheetBody').innerHTML = body;
    if (!sheetOpen) { lastFocus = document.activeElement; $('scrim').hidden = false; $('sheet').hidden = false; requestAnimationFrame(function () { $('scrim').classList.add('on'); $('sheet').classList.add('on'); }); }
    sheetOpen = true; $('sheetBody').scrollTop = 0; $('sheet').querySelector('.close').focus({ preventScroll: true }); syncBack();
  }
  function closeSheet() {
    if (!sheetOpen) return; sheetOpen = false;
    $('scrim').classList.remove('on'); $('sheet').classList.remove('on');
    setTimeout(function () { if (!sheetOpen) { $('scrim').hidden = true; $('sheet').hidden = true; } }, reduce ? 0 : 340);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true }); syncBack();
  }
  var toastT;
  function toast(text, actLabel, act) {
    $('toastText').textContent = text; var b = $('toastAct');
    b.hidden = !actLabel; b.textContent = actLabel || ''; b.onclick = function () { if (act) act(); $('toast').classList.remove('on'); };
    $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { $('toast').classList.remove('on'); }, actLabel ? 6000 : 3200);
  }
  var DEMO = 'Демо: нікому не надсилається.';

  /* ---------- дії ---------- */
  function visitSheet(i) {
    var v = V(i), s = st(v), c = D.clients[v[4]];
    var acts = s === 'next' ? '<div class="btn-row"><button class="btn btn-acc" type="button" data-act="move:' + i + '">Перенести</button><button class="btn btn-line" type="button" data-act="cancel:' + i + '">Скасувати</button></div>'
      : s === 'now' || s === 'done' ? '<div class="btn-row"><button class="btn btn-line" type="button" data-act="sum:' + i + '">Інша сума</button>' + (v[0] === T0 ? '<button class="btn btn-line" type="button" data-act="noshow:' + i + '">Не прийшов</button>' : '') + '</div>'
      : s === 'noshow' ? '<div class="btn-row"><button class="btn btn-acc" type="button" data-act="msg:' + v[4] + '">Запропонувати перенос</button></div>' : '';
    openSheet(c.n, D.services[v[2]][1] + ' · ' + ST[s][0],
      '<div class="card"><dl class="kv"><dt>Коли</dt><dd>' + fD(v[0], { weekday: 'short', day: 'numeric', month: 'long' }) + ', ' + hm(v[1]) + '–' + hm(v[1] + dur(v)) + '</dd><dt>Майстер</dt><dd>' + esc(D.masters[v[3]].name) + '</dd><dt>Сума</dt><dd>' + money(v[7]) + (v[7] !== D.services[v[2]][2] ? ' <span class="chip-s">за прайсом ' + money(D.services[v[2]][2]) + '</span>' : '') + '</dd><dt>Джерело</dt><dd>' + D.sources[v[6]] + '</dd><dt>Записався</dt><dd>' + (v[9] === v[0] ? 'у день візиту' : rel(v[9])) + '</dd>' + (v[8] && s === 'done' ? '<dt>Відгук</dt><dd>' + '★'.repeat(v[8]) + '</dd>' : '') + '</dl></div>' + acts +
      '<button class="btn btn-ghost btn-block" type="button" data-act="client:' + v[4] + '" style="margin-top:8px">Картка клієнта</button>');
  }
  function gapSheet(d, mi, a, b) {
    var t2 = Math.min(b, a + 60);
    openSheet('Вільно ' + hm(a) + '–' + hm(b), D.masters[mi].name + ' · ' + fD(d, { weekday: 'long', day: 'numeric', month: 'long' }),
      '<p class="sub">Запишіть клієнта, що подзвонив, або закрийте час, щоб бот його не пропонував.</p><div class="btn-row"><button class="btn btn-acc" type="button" data-act="demo:запис вручну">Записати клієнта</button><button class="btn btn-line" type="button" data-act="close:' + d + ':' + mi + ':' + a + ':' + (t2 - a) + '">Закрити ' + hm(a) + '–' + hm(t2) + '</button></div>' +
      (D.waitlist.length ? '<h2>Лист очікування</h2><div class="card"><ul class="list">' + D.waitlist.map(function (w) { return clientRow(w[0], '<span class="chip-s">' + esc(w[1]) + '</span>'); }).join('') + '</ul></div>' : ''));
  }
  function moveSheet(i) {
    var v = V(i), opts = [];
    for (var d = Math.max(T0, v[0]); d <= Math.min(D.meta.to, v[0] + 4) && opts.length < 9; d++) if (isWork(d)) gaps(d, v[3], d === T0 ? NOW : 0).forEach(function (g) { for (var t = g[0]; t + dur(v) <= g[1] && opts.length < 9; t += 60) opts.push([d, t]); });
    openSheet('Перенести запис', D.clients[v[4]].n + ' · ' + D.masters[v[3]].name, opts.length ? '<p class="sub" style="margin-bottom:10px">Найближчі вільні вікна майстра. Бот надішле клієнту новий час.</p><div class="chips" style="flex-wrap:wrap;margin:0;padding:0">' + opts.map(function (o) { return '<button class="chip" type="button" data-act="moveto:' + i + ':' + o[0] + ':' + o[1] + '">' + (o[0] === T0 ? 'сьогодні' : fD(o[0], { weekday: 'short', day: 'numeric' })) + ', ' + hm(o[1]) + '</button>'; }).join('') + '</div>' : '<div class="empty" style="margin:0"><b>Вільних вікон немає</b><p>У майстра все зайнято на 4 дні вперед. Спробуйте іншого майстра в розкладі.</p></div>');
  }
  function massSheet(range, mi) {
    var d = ui.schD, from = range === 'now' ? Math.max(NOW, D.hours.open) : range === 'eve' ? 960 : D.hours.open, to = range === 'now' ? from + 120 : D.hours.close;
    if (d !== T0 && range === 'now') { from = 840; to = 960; }
    var ids = inRange(d, d).filter(function (i) { var v = V(i); return st(v) === 'next' && v[1] >= from && v[1] < to && (mi < 0 || v[3] === mi); });
    var chips = [['now', d === T0 ? 'Найближчі 2 год' : '14:00–16:00'], ['eve', 'Після 16:00'], ['day', 'Весь день']].map(function (c) { return '<button class="chip" type="button" data-act="mass:' + c[0] + ':' + mi + '" aria-pressed="' + (range === c[0]) + '">' + c[1] + '</button>'; }).join('');
    var mch = [[-1, 'Усі майстри']].concat(D.masters.map(function (m, k) { return [k, m.name]; })).map(function (c) { return '<button class="chip" type="button" data-act="mass:' + range + ':' + c[0] + '" aria-pressed="' + (mi === c[0]) + '">' + esc(c[1]) + '</button>'; }).join('');
    openSheet('Масовий перенос', fD(d, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · відключення світла чи майстер захворів',
      '<div class="chips" style="flex-wrap:wrap;margin:0;padding:0">' + chips + '</div><div class="chips" style="flex-wrap:wrap;margin:8px 0 0;padding:0">' + mch + '</div>' +
      (ids.length ? '<p class="sub" style="margin:14px 0 8px">Бот напише кожному й запропонує найближчі вікна. Клієнт обирає сам.</p><div class="card"><ul class="list">' + ids.map(function (i) { return visitRow(i); }).join('') + '</ul></div><button class="btn btn-acc btn-block" type="button" data-act="massgo:' + ids.length + '" style="margin-top:12px">' + I.send + 'Запропонувати нові вікна (' + ids.length + ')</button>' : '<div class="empty"><b>У цей час записів немає</b><p>Переносити нікого. Можна закрити час, щоб бот не приймав нові записи.</p></div>'));
  }
  function sleepersSheet() {
    var ids = D.clients.map(function (_, i) { return i; }).filter(function (i) { return cinfo(i).seg.sleep; });
    openSheet('Запросити сплячих', plural(ids.length, 'клієнт', 'клієнти', 'клієнтів') + ' пропустили свій цикл',
      '<label class="sub" for="msgText">Повідомлення від бота</label><textarea class="field" id="msgText" style="margin-top:6px">Давно не бачились! Цього тижня є вільні вікна у вашого майстра. Записатися можна тут в один дотик.</textarea>' +
      '<button class="btn btn-acc btn-block" type="button" data-act="sendsleep:' + ids.length + '" style="margin-top:12px">' + I.send + 'Надіслати ' + plural(ids.length, 'клієнту', 'клієнтам', 'клієнтам') + '</button><h2>Кому</h2><div class="card"><ul class="list">' + ids.slice(0, 40).map(function (i) { return clientRow(i, plural(cinfo(i).since, 'день', 'дні', 'днів')); }).join('') + '</ul></div>');
  }

  function act(a, el) {
    var p = a.split(':'), k = p[0];
    if (k === 'close') { if (p.length > 1) { closed.push({ d: +p[1], m: +p[2], t: +p[3], dur: +p[4] }); closeSheet(); render(); hap('light'); toast('Час закрито, бот його не пропонує', 'Скасувати', function () { closed.pop(); render(); }); } else closeSheet(); return; }
    if (k !== 'noop') hap(k === 'ana' || k === 'seg' || k === 'team' || k === 'sch' || k === 'schd' ? 'sel' : 'light');
    switch (k) {
      case 'drill': drill(p.slice(1).join(':')); break;
      case 'drillmore': drillState.n += 50; renderDrill(); break;
      case 'visit': visitSheet(+p[1]); break;
      case 'client': closeSheet(); location.hash = '#/client/' + p[1]; break;
      case 'ana':
        if (p[1] === 'custom') {
          var lo = dateOf(D.meta.from).toISOString().slice(0, 10), hi = dateOf(T0).toISOString().slice(0, 10), mon = dateOf(T0); mon.setUTCDate(0); var ms = new Date(Date.UTC(mon.getUTCFullYear(), mon.getUTCMonth(), 1));
          openSheet('Свій період', 'Дані є з ' + fD(D.meta.from, { day: 'numeric', month: 'long' }),
            '<div class="chips" style="flex-wrap:wrap;margin:0;padding:0"><button class="chip" type="button" data-act="anaset:' + (T0 + Math.round((ms - TODAY) / DAY)) + ':' + (T0 + Math.round((mon - TODAY) / DAY)) + '">' + ms.toLocaleDateString('uk-UA', { month: 'long', timeZone: 'UTC' }) + '</button></div>' +
            '<div class="grid2" style="margin-top:14px"><label class="sub">Від<input class="field" id="cFrom" type="date" min="' + lo + '" max="' + hi + '" value="' + dateOf(T0 - 13).toISOString().slice(0, 10) + '" style="margin-top:4px"></label><label class="sub">До<input class="field" id="cTo" type="date" min="' + lo + '" max="' + hi + '" value="' + hi + '" style="margin-top:4px"></label></div><button class="btn btn-acc btn-block" type="button" data-act="anaapply" style="margin-top:12px">Показати</button>');
        } else { ui.ana = p[1]; render(); }
        break;
      case 'anaset': ui.ana = 'custom'; ui.anaFrom = Math.max(D.meta.from, +p[1]); ui.anaTo = Math.min(T0, +p[2]); closeSheet(); render(); break;
      case 'anaapply':
        var f = Date.parse($('cFrom').value), t = Date.parse($('cTo').value);
        if (!isFinite(f) || !isFinite(t) || f > t) { toast('Початок періоду має бути раніше за кінець'); break; }
        ui.ana = 'custom'; ui.anaFrom = Math.max(D.meta.from, T0 + Math.round((f - TODAY) / DAY)); ui.anaTo = Math.min(T0, T0 + Math.round((t - TODAY) / DAY)); closeSheet(); render(); break;
      case 'team': ui.team = p[1]; render(); break;
      case 'seg': ui.seg = p[1]; ui.limit = 60; render(); break;
      case 'clearq': ui.q = ''; render(); break;
      case 'limit': ui.limit += 60; render(); break;
      case 'sch': ui.sch = p[1]; render(); break;
      case 'schd': ui.schD = +p[1]; render(); break;
      case 'schweek': ui.schD = +p[1]; ui.sch = 'day'; render(); break;
      case 'gap': gapSheet(+p[1], +p[2], +p[3], +p[4]); break;
      case 'unclose': var x = closed.splice(+p[1], 1)[0]; render(); toast('Час знову відкрито', 'Скасувати', function () { closed.push(x); render(); }); break;
      case 'closehint': toast('Торкніться вільного місця в розкладі й оберіть «Закрити»'); break;
      case 'gen': genBanner = !genBanner; render(); toast(genBanner ? 'Банер увімкнено на сторінці запису' : 'Банер вимкнено'); break;
      case 'mass': massSheet(p[1] || 'now', p[2] != null ? +p[2] : -1); break;
      case 'massgo': closeSheet(); hap('ok'); toast(DEMO + ' Бот запропонував би нові вікна ' + plural(+p[1], 'клієнту', 'клієнтам', 'клієнтам') + '.'); break;
      case 'move': moveSheet(+p[1]); break;
      case 'moveto':
        var v = V(+p[1]), old = [v[0], v[1]]; v[0] = +p[2]; v[1] = +p[3]; closeSheet(); render(); hap('ok');
        toast('Перенесено на ' + (v[0] === T0 ? 'сьогодні' : fD(v[0])) + ', ' + hm(v[1]) + '. ' + DEMO, 'Скасувати', function () { v[0] = old[0]; v[1] = old[1]; render(); }); break;
      case 'cancel': var vc = V(+p[1]); vc[5] = 2; closeSheet(); render(); toast('Запис скасовано, вікно звільнилось', 'Повернути', function () { vc[5] = 0; render(); }); break;
      case 'noshow': var vn = V(+p[1]), was = vn[5]; vn[5] = 1; closeSheet(); render(); toast('Відмічено: не прийшов', 'Скасувати', function () { vn[5] = was; render(); }); break;
      case 'sum':
        var vs = V(+p[1]);
        openSheet('Інша сума', D.clients[vs[4]].n + ' · за прайсом ' + money(D.services[vs[2]][2]), '<label class="sub" for="sumIn">Скільки заплатив клієнт, грн</label><input class="field num" id="sumIn" type="text" inputmode="numeric" autocomplete="off" value="' + vs[7] + '" style="margin-top:6px"><button class="btn btn-acc btn-block" type="button" data-act="sumset:' + p[1] + '" style="margin-top:12px">Зберегти</button>');
        setTimeout(function () { var e = $('sumIn'); if (e) e.select(); }, 350); break;
      case 'sumset':
        var nv = parseInt(($('sumIn').value || '').replace(/\D/g, ''), 10);
        if (!(nv > 0 && nv < 100000)) { toast('Вкажіть суму від 1 до 99 999 грн'); break; }
        V(+p[1])[7] = nv; closeSheet(); render(); toast('Суму збережено: ' + money(nv)); break;
      case 'fill':
        var reg = D.clients.filter(function (_, i) { var x = cinfo(i); return x.seg.reg && !x.up.length && x.since > 14; }).length;
        openSheet('Заповнити вікна', 'Бот напише тим, хто найімовірніше прийде',
          '<div class="card"><ul class="list"><li><div class="rowbtn"><span class="ava">' + D.waitlist.length + '</span><span class="main"><b>Лист очікування</b><span>чекають саме на таке вікно</span></span></div></li><li><div class="rowbtn"><span class="ava">' + Math.min(30, reg) + '</span><span class="main"><b>Постійні, яким пора</b><span>були понад 2 тижні тому, ще не записані</span></span></div></li></ul></div><button class="btn btn-acc btn-block" type="button" data-act="fillgo:' + (D.waitlist.length + Math.min(30, reg)) + '" style="margin-top:12px">' + I.send + 'Надіслати пропозицію</button>'); break;
      case 'fillgo': closeSheet(); hap('ok'); toast(DEMO + ' Пропозицію отримали б ' + plural(+p[1], 'людина', 'людини', 'людей') + '.'); break;
      case 'sleepers': sleepersSheet(); break;
      case 'sendsleep':
        D.campaigns.push({ id: 'n' + Date.now(), name: 'Запрошення сплячих', kind: 'sleepers', d: T0, text: ($('msgText').value || '').slice(0, 80), sent: +p[1], back: [], revenue: 0, fresh: true });
        closeSheet(); hap('ok'); toast(DEMO + ' Кампанія з’явилась у Маркетингу.'); if (location.hash !== '#/marketing') location.hash = '#/marketing'; else render(); break;
      case 'addtag':
        openSheet('Новий тег', D.clients[+p[1]].n, '<input class="field" id="tagIn" type="text" maxlength="40" placeholder="Наприклад: каву без цукру…" autocomplete="off" aria-label="Тег"><button class="btn btn-acc btn-block" type="button" data-act="tagset:' + p[1] + '" style="margin-top:12px">Додати</button>');
        setTimeout(function () { var e = $('tagIn'); if (e) e.focus(); }, 350); break;
      case 'tagset': var tv = ($('tagIn').value || '').trim(); if (!tv) { toast('Тег порожній'); break; } var cc = D.clients[+p[1]]; (cc.tags = cc.tags || []).push(tv); closeSheet(); render(); break;
      case 'book': toast('Тут відкриється запис з вибором часу. ' + DEMO); break;
      case 'msg': toast('Тут відкриється чат з клієнтом у Telegram. ' + DEMO); break;
      case 'certs': openSheet('Сертифікати', plural(D.certificates.length, 'сертифікат', 'сертифікати', 'сертифікатів'), '<div class="card"><ul class="list">' + D.certificates.map(function (k) { return clientRow(k[2], '<span class="chip-s ' + (k[4] === 'used' ? '' : 'acc') + '">' + k[0] + ' · ' + money(k[1]) + '</span>'); }).join('') + '</ul></div>'); break;
      case 'copylink': var url = 'https://zapys-ua.github.io/book/?b=' + D.meta.slug; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('Посилання скопійовано'); }, function () { toast(url); }); break;
      case 'scroll': var s = $(p[1]); if (s) s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); break;
      case 'lost': D.settings.lostDays = +p[1]; render(); toast('Втраченим вважаємо клієнта через ' + p[1] + ' днів без візиту. Сегменти перераховано'); break;
      case 'theme': try { if (p[1] === 'auto') localStorage.removeItem('pult-theme'); else localStorage.setItem('pult-theme', p[1]); } catch (e) {} html.dataset.theme = p[1] === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : p[1]; render(); break;
      case 'state': var u = new URL(location.href); if (p[1]) u.searchParams.set('state', p[1]); else u.searchParams.delete('state'); location.href = u.toString(); break;
      case 'demo': toast('Зміна «' + p[1] + '» з’явиться в робочій версії. Це прототип.'); break;
    }
  }

  /* ---------- маршрути ---------- */
  var PARENT = { team: 'more', marketing: 'more', settings: 'more', client: 'clients' };
  function route() { var h = (location.hash.match(/^#\/([a-z]+)(?:\/(\d+))?/) || []); return { r: R[h[1]] ? h[1] : 'today', id: h[2] }; }
  function goBack() { if (sheetOpen) return closeSheet(); var r = route().r; location.hash = '#/' + (PARENT[r] || 'today'); }
  function syncBack() { if (!tg) return; var r = route().r; if (sheetOpen || PARENT[r]) tg.BackButton.show(); else tg.BackButton.hide(); }
  var lastRoute = '';
  function render() {
    if (!D) return;
    var rt = route(), key = rt.r + (rt.id || ''), y = key === lastRoute ? scrollY : 0;
    var tab = PARENT[rt.r] === 'more' ? 'more' : PARENT[rt.r] || rt.r;
    document.querySelectorAll('.tabbar a').forEach(function (a) { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var focusQ = document.activeElement && document.activeElement.id === 'q', caret = focusQ ? document.activeElement.selectionStart : 0;
    view.innerHTML = '<div class="' + (key === lastRoute ? '' : 'view') + '">' + R[rt.r](rt.id != null ? +rt.id : undefined) + '</div>';
    if (focusQ && $('q')) { $('q').focus(); $('q').setSelectionRange(caret, caret); }
    if (key !== lastRoute) { scrollTo(0, 0); document.title = (view.querySelector('h1, .cname') || {}).textContent + ' · Пульт · демо'; } else scrollTo(0, y);
    lastRoute = key; syncBack(); banners();
  }
  function banners() { $('banners').innerHTML = offline ? '<div class="banner off">Немає зв’язку. Показуємо цифри станом на ' + $('bizSub').textContent.replace(/^.*о /, '') + ', дії збережуться, коли мережа повернеться.</div>' : ''; }

  /* ---------- події ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]');
    if (a) { e.preventDefault(); act(a.dataset.act, a); return; }
    var sl = e.target.closest('[data-sch]'); if (sl) ui.schD = +sl.dataset.sch, ui.sch = 'day';
    var h = e.target.closest('[data-heat]'); if (h) { document.querySelectorAll('.heat .on').forEach(function (x) { x.classList.remove('on'); }); h.classList.add('on'); $('heatCap').textContent = h.dataset.heat; }
    var t = e.target.closest('.tabbar a'); if (t) hap('sel');
  });
  $('scrim').addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheetOpen) closeSheet(); });
  view.addEventListener('input', function (e) {
    if (e.target.id === 'q') { ui.q = e.target.value; ui.limit = 60; clearTimeout(view._q); view._q = setTimeout(render, 120); }
    if (e.target.id === 'note') D.clients[+e.target.dataset.ci].note = e.target.value;
  });
  view.addEventListener('change', function (e) {
    if (e.target.id === 'plan') { var n = parseInt(e.target.value.replace(/\D/g, ''), 10); if (n > 0) { D.settings.planMonth = n; e.target.value = fmt(n); toast('План збережено: ' + money(n) + ' на місяць'); } else { e.target.value = fmt(D.settings.planMonth); toast('План має бути числом більше нуля'); } }
    if (e.target.id === 'note') toast('Нотатку збережено');
  });
  /* Тултип колонок: наведення й дотик. */
  function tip(hit) {
    var ch = hit.closest('.chart'), tp = ch.querySelector('.tip'), svg = ch.querySelector('svg'), k = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
    ch.querySelectorAll('.hit.on').forEach(function (x) { x.classList.remove('on'); }); hit.classList.add('on');
    tp.innerHTML = esc(hit.dataset.tip).replace(' · ', ' · <b>') + '</b>';
    var cr = ch.getBoundingClientRect(), sr = svg.getBoundingClientRect(), half = tp.offsetWidth / 2 + 4;
    tp.style.left = Math.max(half, Math.min(cr.width - half, sr.left - cr.left + hit.dataset.x * k)) + 'px';
    tp.style.top = (sr.top - cr.top + hit.dataset.y * k) + 'px'; tp.classList.add('on');
  }
  view.addEventListener('pointerover', function (e) { var h = e.target.closest('.hit'); if (h) tip(h); });
  view.addEventListener('pointerout', function (e) { var h = e.target.closest('.hit'); if (h && e.pointerType === 'mouse') { h.classList.remove('on'); h.closest('.chart').querySelector('.tip').classList.remove('on'); } });
  addEventListener('hashchange', function () { closeSheet(); render(); });
  addEventListener('offline', function () { offline = true; banners(); });
  addEventListener('online', function () { offline = false; banners(); toast('Зв’язок повернувся, цифри оновлено'); stamp(); });
  $('refresh').onclick = function () {
    var b = this; if (b.classList.contains('spin')) return; b.classList.add('spin'); stamp('оновлюємо…'); hap('light');
    setTimeout(function () { b.classList.remove('spin'); stamp(); render(); }, 700);
  };

  /* ---------- завантаження: скелет → дані | помилка ---------- */
  function skeleton() {
    view.innerHTML = '<div aria-busy="true" aria-label="Завантажуємо цифри"><div class="sk" style="height:34px;width:62%;margin:12px 0 16px;border-radius:10px"></div><div class="sk" style="height:150px"></div><div class="grid2" style="margin-top:8px"><div class="sk" style="height:92px"></div><div class="sk" style="height:92px"></div><div class="sk" style="height:92px"></div><div class="sk" style="height:92px"></div></div><div class="sk" style="height:14px;width:40%;margin:28px 0 12px;border-radius:6px"></div><div class="sk" style="height:200px"></div><p class="slow" id="slow"></p></div>';
    setTimeout(function () { var s = $('slow'); if (s) s.textContent = 'Ще завантажуємо… Схоже, зв’язок повільний.'; }, 2500);
  }
  var tries = 0;
  function load() {
    skeleton(); stamp('завантажуємо…'); tries++;
    if (STATE === 'loading') return;
    fetch('demo-data.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok || (STATE === 'error' && tries === 1)) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) { prep(data); render(); }).catch(function () {
      stamp('не оновлено');
      view.innerHTML = '<h1>Сьогодні</h1>' + '<div class="empty err"><span class="ic">' + I.warn + '</span><b>Не вдалося завантажити цифри</b><p>Записи й бот працюють як завжди, не вантажиться лише Пульт. Перевірте інтернет і спробуйте ще раз. Не минає 10 хвилин: напишіть @avenue_studio_ua.</p><button class="btn btn-acc" type="button" id="retry">Спробувати ще раз</button></div>';
      $('retry').onclick = function () { hap('light'); load(); };
    });
  }
  startTg(load);
})();
