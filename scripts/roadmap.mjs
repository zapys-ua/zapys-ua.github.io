#!/usr/bin/env node
// Статус дорожной карты: текущий этап, прогресс по этапам, следующие задачи.
// Читает docs/ROADMAP.md, ничего не меняет. Запуск: node scripts/roadmap.mjs [--next N]

import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const text = readFileSync(join(root, "docs", "ROADMAP.md"), "utf8");

// Готовая работа часто днями лежит в неслитых PR. Без этого каждая сессия видит её открытой.
// Задача, отмеченная [x] в ROADMAP.md любой свежей ветки origin, считается «ждёт слияния».
const inBranch = new Map(); // id задачи -> ветка
const branchText = new Map(); // id открытой задачи -> её строка в самой свежей ветке (там пометки «осталось: ...»)
try {
  const git = (...args) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 20000 });
  try { git("fetch", "--quiet", "--prune", "origin"); } catch {} // офлайн: берём то, что уже скачано
  const since = Date.now() / 1000 - 21 * 86400;
  for (const line of git("for-each-ref", "--sort=-committerdate", "--format=%(refname:short) %(committerdate:unix)", "refs/remotes/origin").split("\n")) {
    const [ref, ts] = line.split(" ");
    if (!ref || ref === "origin/main" || ref.endsWith("/HEAD") || Number(ts) < since) continue;
    let md;
    try { md = git("show", `${ref}:docs/ROADMAP.md`); } catch { continue; }
    for (const m of md.matchAll(/^- \[x\] \*\*(\d+\.\d+)\*\*/gim)) if (!inBranch.has(m[1])) inBranch.set(m[1], ref.slice(7));
    for (const m of md.matchAll(/^- \[ \] \*\*(\d+\.\d+)\*\* (.+)$/gm)) if (!branchText.has(m[1])) branchText.set(m[1], m[2].split(". Готово, когда")[0]);
  }
} catch {} // нет git: показываем только main

const nextArg = process.argv.indexOf("--next");
const nextCount = nextArg > -1 ? Number(process.argv[nextArg + 1]) || 3 : 3;

const stages = [];
for (const line of text.split(/\r?\n/)) {
  const stage = line.match(/^## Этап (\d+)\. (.+)$/);
  if (stage) {
    stages.push({ n: Number(stage[1]), title: stage[2], tasks: [] });
    continue;
  }
  const task = line.match(/^- \[( |x)\] \*\*(\d+\.\d+)\*\* (.+)$/i);
  if (task && stages.length) {
    stages.at(-1).tasks.push({
      done: task[1].toLowerCase() === "x",
      id: task[2],
      text: task[3].split(". Готово, когда")[0],
    });
  }
}

if (!stages.length) {
  console.error("В docs/ROADMAP.md не найдено ни одного этапа «## Этап N. ...»");
  process.exit(1);
}

const bar = (done, total) => {
  const width = 10;
  const filled = total ? Math.round((done / total) * width) : 0;
  return "█".repeat(filled) + "░".repeat(width - filled);
};

const current = stages.find((s) => s.tasks.some((t) => !t.done)) ?? stages.at(-1);
const allTasks = stages.flatMap((s) => s.tasks);
const allDone = allTasks.filter((t) => t.done).length;

console.log(`Avenue: этап ${current.n} «${current.title}»`);
console.log(`Всего закрыто ${allDone} из ${allTasks.length} задач\n`);

for (const s of stages) {
  const done = s.tasks.filter((t) => t.done).length;
  const mark = s === current ? "→" : " ";
  console.log(`${mark} Этап ${s.n} ${bar(done, s.tasks.length)} ${done}/${s.tasks.length}  ${s.title}`);
}

const pending = allTasks.filter((t) => !t.done && inBranch.has(t.id));
if (pending.length) {
  console.log("\nСделано в ветке, ждёт слияния в main (не брать заново):");
  for (const t of pending) console.log(`  ${t.id}  ${inBranch.get(t.id)}`);
}

const next = current.tasks.filter((t) => !t.done && !inBranch.has(t.id)).slice(0, nextCount);
if (next.length) {
  console.log("\nДальше:");
  for (const t of next) console.log(`  ${t.id}  ${branchText.get(t.id) ?? t.text}`);
}

// Бэклог: строки «- [ ] **Б7** Текст. Источник: ... ICE 8/6/7», лучшие по произведению I×C×E.
const backlog = [];
for (const line of text.split(/\r?\n/)) {
  const item = line.match(/^- \[ \] \*\*(Б\d+)\*\* (.+?)\s*ICE (\d+)\/(\d+)\/(\d+)\s*$/);
  if (item) {
    backlog.push({
      id: item[1],
      text: item[2].split(" Источник:")[0],
      score: Number(item[3]) * Number(item[4]) * Number(item[5]),
    });
  }
}
if (backlog.length) {
  backlog.sort((a, b) => b.score - a.score);
  console.log(`\nБэклог: ${backlog.length} идей, лучшие по ICE:`);
  for (const b of backlog.slice(0, 3)) console.log(`  ${b.id}  ${b.score}  ${b.text}`);
}

// Очередь сессий (docs/sessions/README.md): какая тяжёлая задача следующая и что её держит.
try {
  const rows = readFileSync(join(root, "docs", "sessions", "README.md"), "utf8").split(/\r?\n/)
    .map((l) => l.match(/^\| (\d+) \| ([^|]+) \| [^|]* \| ([^|]+) \|/)).filter(Boolean);
  const open = rows.filter((r) => !/^готово/.test(r[3].trim()));
  if (open.length) {
    console.log("\nОчередь сессий (одна тяжёлая задача = одна сессия):");
    for (const r of open.slice(0, 4)) console.log(`  ${r[1]}  [${r[3].trim()}]  ${r[2].trim()}`);
  }
} catch {}
