// CRM-0: синтетична вигрузка демо-бізнесу gen-barber-mrew для прототипу Пульта (panel/).
// Каталог (майстри, послуги, ціни, години) як у zapys-functions/sales/spheres.mjs → barber.
// Живих даних тут немає: імена згенеровані, телефони +38000… (у людей таких немає).
//
//   node scripts/gen-pult-demo.mjs          → panel/demo-data.json (+ самоперевірка)
//
// Формат дня: зсув від anchor (день 0). Прототип зсуває вигрузку на цілі тижні до сьогодні,
// тому день тижня в даних і в календарі збігається.
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const ANCHOR = '2026-12-02'; // середа
const FROM = -91, TO = 14;
let s = 20261202;
const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const pick = (a) => a[Math.floor(r() * a.length)];
const wpick = (a, w) => { let x = r() * w.reduce((p, q) => p + q, 0); for (let i = 0; i < a.length; i++) if ((x -= w[i]) < 0) return a[i]; return a[a.length - 1]; };
const dow = (d) => (3 + ((d % 7) + 7)) % 7; // anchor — середа (3)

const OPEN = 600, CLOSE = 1200, DAYS = [1, 2, 3, 4, 5, 6];
const masters = [
  { id: 'm1', name: 'Андрій', since: '2021', pay: { type: 'percent', pct: 40 }, w: 0.42, noshow: 0.025, rebook: 0.42 },
  { id: 'm2', name: 'Максим', since: '2022', pay: { type: 'mixed', base: 9000, pct: 25 }, w: 0.34, noshow: 0.035, rebook: 0.3 },
  { id: 'm3', name: 'Тарас', since: '2025', pay: { type: 'shift', perShift: 400, pct: 30 }, w: 0.24, noshow: 0.07, rebook: 0.18 },
];
// [id, назва, ціна, хв, повтор через днів]
const services = [
  ['cut', 'Чоловіча стрижка', 450, 45, 28], ['combo', 'Стрижка і борода', 700, 75, 28],
  ['beard', 'Моделювання бороди', 300, 30, 21], ['kids', 'Дитяча стрижка', 350, 30, 35],
  ['dad', 'Батько і син', 800, 90, 35], ['camo', 'Камуфляж сивини і стрижка ножицями', 900, 90, 35],
];
const NAMES = ['Олександр', 'Дмитро', 'Максим', 'Іван', 'Андрій', 'Артем', 'Владислав', 'Богдан', 'Назар', 'Денис', 'Ярослав',
  'Михайло', 'Тимур', 'Роман', 'Віталій', 'Сергій', 'Олег', 'Ігор', 'Юрій', 'Євген', 'Кирило', 'Матвій', 'Данило', 'Остап',
  'Тарас', 'Василь', 'Петро', 'Степан', 'Ростислав', 'Захар', 'Павло', 'Микола', 'Антон', 'Валентин', 'Гліб', 'Марко'];
const INI = 'АБВГДЄКЛМНОПРСТФШ'.split('');
const TAGS = ['каву без цукру', 'чутлива шкіра', 'тільки до свого майстра', 'приходить із сином', 'не любить розмов',
  'алергія на віск', 'просить коротко на скронях', 'платить карткою', 'запізнюється на 5–10 хв'];
const NOTES = ['Минулого разу просив залишити довжину зверху, не чіпати потилицю.',
  'Готується до весілля 20 грудня: записати на пробну бороду за тиждень.',
  'Корпоратив IT-компанії, приводить колег. Можна запропонувати сертифікати.',
  'Чутлива шкіра після гоління: тільки гарячий рушник, без лосьйону зі спиртом.'];
const SRC = ['сайт', 'бот', 'вручну', 'Instagram'];

// ---------- клієнти ----------
const clients = [];
function addClient(firstDay, existing) {
  const i = clients.length;
  const c = {
    n: `${pick(NAMES)} ${pick(INI)}.`, first: firstDay, src: existing ? wpick([1, 2, 0, 3], [4, 3, 2, 1]) : wpick([0, 3, 1, 2], [4, 2, 2, 1]),
    fav: wpick([0, 1, 2], masters.map((m) => m.w)), svc: wpick([0, 1, 2, 3, 4, 5], [46, 28, 9, 6, 6, 5]),
    cad: 21 + Math.floor(r() * 24), loyal: 0.72 + r() * 0.26, due: 0, alive: true,
  };
  c.due = existing ? FROM + Math.floor(r() * c.cad) : firstDay;
  clients.push(c);
  return i;
}
for (let i = 0; i < 540; i++) addClient(-400 + Math.floor(r() * 300), true);
// Довгі імена теж реальність: картка й рядки мусять їх витримати.
clients[7].n = 'Олександр-Святослав Квітка-Основ’яненко';
clients[31].n = 'Максиміліан Вишневецький-Гончаренко';

// ---------- симуляція ----------
const visits = []; // [d, start, svcIdx, masterIdx, clientIdx, st, src, sum, rating, bookedDay]
const busy = {}; // `${d}:${m}` → [[a,b]]
const free = (d, m, a, b) => !(busy[`${d}:${m}`] || []).some(([x, y]) => a < y && b > x);
const take = (d, m, a, b) => (busy[`${d}:${m}`] ||= []).push([a, b]);
const lastBook = {}; // client → day the next visit was booked (rebooking)
const seen = new Set();

for (let d = FROM; d <= TO + 35; d++) { // після TO лише ті, хто вже записався наперед (rebooking)
  if (!DAYS.includes(dow(d))) continue;
  const fri = [5, 6].includes(dow(d)) ? 1.15 : dow(d) === 1 ? 0.82 : 1;
  if (d <= TO) for (let k = 0; k < 2.4 * fri; k++) if (r() < 0.55) addClient(d, false); // нові клієнти
  const due = clients.map((c, i) => [c, i]).filter(([c]) => c.alive && c.due <= d).sort(() => r() - 0.5);
  for (const [c, ci] of due) {
    if (d > 0 && !(ci in lastBook) && (d > TO || r() < Math.min(0.85, d / 16))) continue; // далі в майбутнє записалися ще не всі
    const sv = services[r() < 0.12 ? Math.floor(r() * services.length) : c.svc];
    const pref = wpick([0, 1, 2], [3, 3, 4]); // ранок, день, вечір
    const lo = [OPEN, 780, 1020][pref], hi = [780, 1020, CLOSE][pref];
    const order = [c.fav, ...[0, 1, 2].filter((x) => x !== c.fav)];
    let placed = false;
    for (const m of order) {
      if (m !== c.fav && r() < 0.5) continue;
      for (let t = lo; t + sv[3] <= CLOSE && !placed; t += 30) {
        if (t >= hi && r() < 0.6) break;
        if (!free(d, m, t, t + sv[3])) continue;
        const M = masters[m];
        const cancelled = r() < 0.05, noshow = !cancelled && r() < M.noshow;
        const st = cancelled ? 2 : noshow ? 1 : 0;
        if (!cancelled) take(d, m, t, t + sv[3]);
        const extra = st === 0 && r() < 0.08 ? 150 : 0; // «інша сума»: додали бороду чи воск
        const rating = st === 0 && r() < 0.36 ? (r() < (m === 2 ? 0.7 : 0.88) ? 5 : r() < 0.8 ? 4 : 3) : 0;
        const b = lastBook[ci] ?? d - Math.floor(r() * 6);
        const src = seen.has(ci) ? wpick([1, 0, 2, 3], [6, 2, 2, 1]) : c.src; // перший візит — звідки прийшов
        seen.add(ci);
        visits.push([d, t, services.indexOf(sv), m, ci, st, src, sv[2] + extra, rating, Math.min(b, d)]);
        delete lastBook[ci];
        if (st === 0 && r() < M.rebook) lastBook[ci] = d;
        placed = true;
      }
      if (placed) break;
    }
    if (!placed) { c.due = d + 1; continue; }
    c.due = d + c.cad + Math.floor(r() * 9) - 3;
    if (r() > c.loyal) c.alive = false; // перестав ходити: стане сплячим, потім втраченим
  }
}
visits.sort((a, b) => a[0] - b[0] || a[3] - b[3] || a[1] - b[1]);

// Клієнти, яких не було у вікні даних, не потрібні.
const used = new Map();
for (const v of visits) if (!used.has(v[4])) used.set(v[4], used.size);
const outClients = [...used.keys()].map((ci) => {
  const c = clients[ci], o = { n: c.n, first: Math.max(c.first, -400), src: c.src };
  if (r() < 0.12) o.tags = [pick(TAGS), ...(r() < 0.3 ? [pick(TAGS)] : [])].filter((x, i, a) => a.indexOf(x) === i);
  return o;
});
for (const v of visits) v[4] = used.get(v[4]);
NOTES.forEach((n, i) => { outClients[[3, 11, 25, 40][i]].note = n; });
outClients[used.get(7)].tags = ['тільки до свого майстра', 'каву без цукру', 'приходить із сином'];

// ---------- кампанії: кого кликали і хто повернувся ----------
const lastVisitBefore = (ci, d) => { let x = null; for (const v of visits) if (v[4] === ci && v[0] < d && v[5] === 0) x = v[0]; return x; };
function campaign(id, name, kind, d, filter, text) {
  const target = outClients.map((_, i) => i).filter((i) => filter(i, d));
  const back = target.filter((i) => visits.some((v) => v[4] === i && v[0] >= d && v[0] <= d + 21 && v[5] === 0 && v[9] >= d));
  const revenue = visits.filter((v) => back.includes(v[4]) && v[0] >= d && v[0] <= d + 21 && v[5] === 0).reduce((a, v) => a + v[7], 0);
  return { id, name, kind, d, text, sent: target.length, back, revenue };
}
const sleeping = (i, d) => { const l = lastVisitBefore(i, d); return l !== null && d - l >= 35 && d - l <= 75; };
const campaigns = [
  campaign('c1', 'Повернення сплячих: листопад', 'sleepers', -30, sleeping, 'Давно не бачились! Вільні вікна цього тижня, запишіться в один дотик.'),
  campaign('c2', 'Батько і син перед святами', 'season', -20, (i, d) => visits.some((v) => v[4] === i && (v[2] === 3 || v[2] === 4) && v[0] < d), 'Стрижка для двох за 800 грн до кінця листопада.'),
  campaign('c3', 'Борода −20% у п’ятницю', 'promo', -5, (i, d) => visits.some((v) => v[4] === i && v[2] === 1 && v[0] < d && v[0] > d - 60), 'Тільки 27 листопада: моделювання бороди 240 грн.'),
];

const pastRevenue = visits.filter((v) => v[0] < 0 && v[0] >= -84 && v[5] === 0).reduce((a, v) => a + v[7], 0);
const data = {
  meta: {
    slug: 'gen-barber-mrew', title: 'Борода і Ко', kind: 'барбершоп', city: 'Дніпро', demo: true, anchor: ANCHOR, from: FROM, to: TO,
    note: 'Синтетичні демо-дані Avenue. Імена й телефони вигадані, повідомлення нікому не надсилаються.',
  },
  hours: { open: OPEN, close: CLOSE, days: DAYS, slot: 30 },
  settings: { lostDays: 60, planMonth: Math.round(pastRevenue / 84 * 30.4 * 1.08 / 10000) * 10000 },
  masters: masters.map(({ id, name, since, pay }) => ({ id, name, since, pay })),
  services, sources: SRC,
  clients: outClients,
  visits,
  waitlist: [[used.get(12) ?? 1, 'сьогодні після 17:00', 0], [used.get(40) ?? 2, 'будь-коли до 15:00', -1], [used.get(77) ?? 3, 'тільки субота', 1]],
  campaigns,
  certificates: [['AV-7Q2K', 1000, 0, -30, 'used'], ['AV-M4TS', 700, 1, -12, 'active'], ['AV-91XP', 1500, 2, -8, 'active'], ['AV-K3RD', 500, 5, -40, 'used'], ['AV-ZZ8C', 1000, 9, -2, 'active']],
};

// ---------- самоперевірка ----------
for (const k of Object.keys(busy)) {
  const a = busy[k].slice().sort((x, y) => x[0] - y[0]);
  for (let i = 1; i < a.length; i++) assert.ok(a[i][0] >= a[i - 1][1], `накладка у майстра ${k}`);
}
assert.ok(visits.length > 1500 && visits.length < 2600, `візитів ${visits.length}`);
assert.ok(visits.every((v) => DAYS.includes(dow(v[0])) && v[1] >= OPEN && v[1] + services[v[2]][3] <= CLOSE), 'візит поза графіком');
assert.ok(visits.every((v) => v[9] <= v[0]), 'запис зроблено після візиту');
const noshowPct = visits.filter((v) => v[5] === 1).length / visits.length;
assert.ok(noshowPct > 0.02 && noshowPct < 0.08, `неявки ${noshowPct}`);
assert.ok(campaigns.every((c) => c.sent > 0 && c.back.length > 0), 'кампанія без результату');

writeFileSync(new URL('../panel/demo-data.json', import.meta.url), JSON.stringify(data));
console.log(`gen-barber-mrew: ${visits.length} візитів, ${outClients.length} клієнтів, неявки ${(noshowPct * 100).toFixed(1)}%, план ${data.settings.planMonth} грн/міс, кампанії ${campaigns.map((c) => `${c.sent}→${c.back.length}`).join(', ')}`);
