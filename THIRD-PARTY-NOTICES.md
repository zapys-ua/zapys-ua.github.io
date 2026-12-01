# Источники скиллов

Профиль в `.claude/skills/` собран из открытых наборов. Здесь перечислено только то, что
фактически включено в этот репозиторий.

## pstack

Автор: Lauren Tan. Источник: https://github.com/cursor/plugins/tree/main/pstack
Лицензия: MIT, `licenses/pstack-MIT.txt`
Снимок, из которого взят набор: `eb4db2b55b2b7dec3d9282754cddf0a56bf4ff10`

Включены: `architect`, `blast-radius`, `bro`, `correct`, `create-verification-skill`,
`figure-it-out`, `how`, `in-your-own-words`, `ketchup`, `maintain-verification-skill`, `sharpen`,
`show-me-your-work`, `tdd`, `technical-writing`, `typescript-best-practices`, `unslop`,
`writing-for-agents` и 19 скиллов `principle-*`.

`deslop` происходит из cursor-team-kit, лицензия `licenses/cursor-team-kit-LICENSE.txt`.

Не включены: `poteto-mode`, `poteto-help`, `setup-pstack`, `arena`, `swarm`, `interrogate`,
`reflect`, `no-comments`, `why`, `teach`, `recall`, `automate-me`, `statechart`, `control-cli`,
`benchmark-checklist`, формальная верификация и 5 скиллов `principle-*`. Причина — в
`.claude/skills/zapys-mode/references/runtime.md`: их ценность в параллельных исполнителях и
нескольких моделях одновременно, чего в этой среде нет.

## Matt Pocock

Источник: https://github.com/mattpocock/skills
Лицензия: MIT, `licenses/Matt-Pocock-MIT.txt`

Включены: `grilling`, `grill-with-docs`, `domain-modeling`.

## Что изменено при переносе

- Ссылки `.agents/skills/` переписаны на `.claude/skills/`: на Windows ссылки каталогов
  ненадёжны, поэтому копия одна.
- Упоминания `poteto-mode` заменены на `zapys-mode`.
- Текст скиллов в остальном не менялся. Инструкции, относящиеся к Cursor, приложению bb и выбору
  моделей, остались в них как есть и переопределяются файлом рантайма.

## Своё

`zapys-mode`, `verify-zapys`, `AGENTS.md`, `CONTEXT.md` и `docs/` написаны для этого проекта.

Идея процесса, устройство проверочного скилла и набор принципов взяты из pstack и из материалов
Merlin Builds (https://t.me/merlin_builds). Программы bb, Codex, MacWhisper, Cua и плагин
Generative UI в этот репозиторий не входят и здесь не используются.

## claude-code-templates

Автор: Daniel Ávila. Источник: https://github.com/davila7/claude-code-templates
Лицензия: MIT. Снимок: `12b74cb6c9d0854dbbe9e3b501fea1f29cedecab`

Включены: `supabase-postgres-best-practices` (исходно supabase/agent-skills, MIT), `telegram-bot-builder`,
`page-cro`, `form-cro`, хук `.claude/hooks/secret-scanner.py`, `webapp-testing` (исходно anthropics/skills, Apache 2.0, текст лицензии в
`.claude/skills/webapp-testing/LICENSE.txt`). В каждый добавлен блок «Поправки Zapys».

Снимок `c7f288da88abab61042c9f583fb232f039dca877` (2026-12-01): `premium-web-design`,
`scroll-experience`, только `SKILL.md`, без изменений.

## Vercel Web Interface Guidelines

Источник: https://github.com/vercel-labs/web-interface-guidelines
Лицензия: MIT, Copyright (c) 2025 Vercel Labs. Снимок: `434b7f91364665f2f733b310ec54809bf8f37937`

Правила вошли в `.claude/skills/web-interface-check/SKILL.md` с поправками под украинский язык и
сайт без React.

# Фотографии

Демо-сайты (`demo/`) и блок «Так виглядає ваш бізнес з Avenue» на главной подгружают фото с
Unsplash (images.unsplash.com). Лицензия Unsplash (https://unsplash.com/license) разрешает
бесплатное коммерческое использование без указания автора; подпись «Фото: Unsplash» стоит в
подвале демо-сайтов. Файлы фото в репозитории не хранятся. Для сайта настоящего клиента берём его
собственные фото.

Демо СТО (`demo/sto/`) берёт прогноз температуры в Днепре из Open-Meteo (https://open-meteo.com)
без ключа. Данные по лицензии CC BY 4.0, подпись «Погода: Open-Meteo» стоит в подвале страницы.

Страница записи (`book/`) в демо загружает Google Pay API (https://pay.google.com/gp/p/js/pay.js) в тестовом
окружении (`environment: TEST`, шлюз `example`): кнопка и лист оплаты Google, деньги не списываются.
Кнопку рисует сам Google Pay API по его правилам бренда. Товары в демо-магазине записи нарисованы
векторными формами, без фото и чужих брендов.

## research-sources

Автор: Samuel Zhang. Источник: https://github.com/SamuelZ12/research-sources
Лицензия: MIT, `.claude/skills/research-sources/LICENSE`
Снимок: `9fcdedd269461ed6f1405ac27f81bf76a0d72487`. Включены `SKILL.md` и `references/` без изменений.

## Библиотеки на демо-страницах

Подключаются с jsdelivr по закреплённой версии, в репозиторий не копируются.
- GSAP 3.13.0 с ScrollTrigger и SplitText: https://gsap.com, стандартная лицензия GreenSock без оплаты, разрешает коммерческое использование.
- Lenis 1.3.4: https://github.com/darkroomengineering/lenis, MIT.
