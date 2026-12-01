"""Замер правил скилла service-site-director на живой странице.

    python -X utf8 scripts/check-landing.py http://localhost:8765/demo/c/?n=barber&a=gazeta [ещё url…] [--shots DIR]

Открывает страницу в Chromium на 375x812 (первый экран), 360 (перенос кнопок) и 1440, считает
то, что метод требует замерять, а не прикидывать. FAIL ломает правило, WARN просит взгляда.
Код выхода 1, если есть хоть один FAIL. Telegram не грузим: в headless он вешает страницу.
"""
import re
import sys
from playwright.sync_api import sync_playwright

RUBRICS = {"послуги", "наші послуги", "про нас", "переваги", "наші переваги", "майстри", "команда", "наша команда",
           "відгуки", "контакти", "прайс", "ціни", "галерея", "портфоліо", "часті питання", "faq", "як ми працюємо",
           "етапи роботи", "хто працює", "програма"}
CTA_SEL = "[data-book], [data-cta], a.btn, button.btn, .cta, a[class*='btn'], button[class*='btn']"

# Один проход в браузере собирает все замеры; логика правил ниже, в Python.
PROBE = r"""(CTA_SEL) => {
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  // Строки считаем по текстовым узлам: иконка в flex-кнопке стоит на другой высоте, но это не перенос.
  // Строки считаем по текстовым узлам: иконка в flex-кнопке стоит на другой высоте, но это не перенос.
  // Текст абсолютных потомков (пігулка над кнопкою) не считаем.
  const abs = n => { for (let x = n.parentElement; x; x = x.parentElement) { if (/^(absolute|fixed)$/.test(getComputedStyle(x).position)) return !x.matches('[data-book],[data-cta],.btn,.cta,button'); if (x.matches('[data-book],[data-cta],.btn,.cta,button,a')) return false; } return false; };
  const lines = e => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); const tops = new Set(); let n; while ((n = w.nextNode())) { if (!n.nodeValue.trim() || abs(n)) continue; const r = document.createRange(); r.selectNodeContents(n); for (const b of r.getClientRects()) if (b.width > 1) tops.add(Math.round(b.bottom / 4)); } return tops.size; };
  const txt = e => (e.innerText || e.textContent || '').replace(/[ \t\n\r]+/g, ' ').trim(); // \s съел бы nbsp
  const h1 = document.querySelector('h1');
  const ctas = [...document.querySelectorAll(CTA_SEL)].filter(vis).filter(e => !e.closest('header, nav, footer, dialog'));
  const first = ctas[0];
  const fr = first && first.getBoundingClientRect();
  // Карточка-ссылка (внутри блочные элементы) не кнопка: ей можно в несколько строк.
  // Карточка-ссылка: grid или дочерние блоки в несколько рядов. Ей можно в несколько строк; кнопке нет.
  const card = e => { if (getComputedStyle(e).display.includes('grid')) return true; const kids = [...e.children].filter(c => !/^(absolute|fixed)$/.test(getComputedStyle(c).position) && c.tagName !== 'svg'); return new Set(kids.map(c => Math.round(c.getBoundingClientRect().top / 8))).size > 1 && kids.some(c => c.textContent.trim().length > 2); };
  const wrapped = [...document.querySelectorAll(CTA_SEL)].filter(vis).filter(e => !card(e) && txt(e).length > 2 && lines(e) > 1).map(txt);
  // Надзаголовок: короткий мелкий текст прямо перед h2 внутри того же блока.
  const eyebrows = [...document.querySelectorAll('h2')].filter(vis).map(h => { const p = h.previousElementSibling; if (!p || !vis(p) || /^H[1-6]$/.test(p.tagName)) return null; const fs = parseFloat(getComputedStyle(p).fontSize); const t = txt(p); return fs <= 15 && t.length > 0 && t.length < 40 ? t + ' → ' + txt(h).slice(0, 40) : null; }).filter(Boolean);
  // Блоки: секции верхнего уровня внутри main (или body), без вложенных.
  const root = document.querySelector('main') || document.body;
  const secs = [...root.querySelectorAll('section')].filter(s => !s.parentElement.closest('section')).filter(vis);
  const blocks = secs.map(s => ({ h: txt(s.querySelector('h1,h2') || s).slice(0, 50), cta: [...s.querySelectorAll(CTA_SEL)].filter(vis).map(txt).filter(Boolean) }));
  const heads = [...document.querySelectorAll('h1,h2,h3')].filter(vis).map(txt);
  const btnTexts = [...document.querySelectorAll(CTA_SEL)].filter(vis).map(txt);
  const body = document.body.innerText;
  return {
    h1: h1 ? { text: txt(h1), lines: lines(h1) } : null,
    firstCta: first ? { text: txt(first), bottom: Math.round(fr.bottom + scrollY) } : null,
    wrapped, eyebrows, blocks, heads, btnTexts,
    // Длинное тире всегда, среднее с пробелами (тире в предложении). Диапазон 10:00–20:00 допустим.
    dashes: (body.match(/[^\n]{0,30}(—|\s–\s)[^\n]{0,30}/g) || []).slice(0, 5),
    overflow: document.documentElement.scrollWidth - innerWidth,
    // Цвета для проверки «палитра Claude»: фон страницы и секций, заливка кнопок (цвет или первый цвет градиента).
    colors: { bg: [document.body, ...secs].map(e => getComputedStyle(e).backgroundColor),
      cta: ctas.slice(0, 8).map(e => { const s = getComputedStyle(e); const g = (s.backgroundImage.match(/rgba?\([^)]+\)/) || [])[0]; return g || s.backgroundColor; }) },
    subLines: [...document.querySelectorAll('h1 + p, h2 + p')].filter(vis).map(p => [txt(p).slice(0, 40), lines(p)]).filter(x => x[1] > 3)
  };
}"""

HANG = re.compile(r"(?:^|\s)(в|у|з|із|зі|до|за|на|по|від|о|об|і|й|та|а|не|що|як|для|без|під|над) (?=\S)", re.I)


def hsl(css):
    """'rgb(245, 240, 230)' → (оттенок 0–360, насыщенность 0–1, светлота 0–1) или None для прозрачного."""
    v = [float(x) for x in re.findall(r"[\d.]+", css or "")]
    if len(v) < 3 or (len(v) > 3 and v[3] < .5):
        return None
    r, g, b = (x / 255 for x in v[:3])
    mx, mn = max(r, g, b), min(r, g, b)
    l = (mx + mn) / 2
    if mx == mn:
        return 0.0, 0.0, l
    d = mx - mn
    s = d / (1 - abs(2 * l - 1))
    h = (60 * ((g - b) / d % 6) if mx == r else 60 * ((b - r) / d + 2) if mx == g else 60 * ((r - g) / d + 4))
    return h, s, l


# Палитра Claude/Anthropic: тёплая кремовая бумага + терракота или коралл. У Олега 01.12 это и было
# «похоже на нейрослоп»: так выглядит дефолтный вкус модели, а не решение бренда.
def cream(c):
    return c and 25 <= c[0] <= 55 and .12 <= c[1] <= .75 and .86 <= c[2] <= .975


def orange(c):
    return c and 6 <= c[0] <= 34 and c[1] >= .4 and .28 <= c[2] <= .72  # чистий червоний (жердина барбера) не помаранчевий


def palette(colors, add):
    bg = [hsl(x) for x in colors["bg"]]
    cta = [hsl(x) for x in colors["cta"]]
    creams = sum(1 for c in bg if cream(c))
    oranges = [c for c in cta if orange(c)]
    if creams and oranges:
        add("FAIL", "не палитра Claude (крем + терракота/коралл)", f"кремовых фонов {creams}, оранжевых кнопок {len(oranges)}")
    elif oranges:
        add("WARN", "оранжевый акцент", "оранжевый без крема допустим, если это решение бренда клиента, а не дефолт")
    else:
        add("OK", "не палитра Claude")


def check(page, url, shots):
    out = []
    def add(level, rule, detail=""):
        out.append((level, rule, detail))

    page.set_viewport_size({"width": 375, "height": 812})
    page.goto(url, wait_until="networkidle", timeout=45000)
    page.wait_for_timeout(600)
    m = page.evaluate(PROBE, CTA_SEL)
    h1 = m["h1"]
    if not h1:
        add("FAIL", "H1 есть")
    else:
        add("FAIL" if h1["lines"] > 3 else "OK", "H1 до 3 строк на 375", f'{h1["lines"]} стр., {len(h1["text"])} зн.: {h1["text"][:70]}')
        if not re.search(r"\d", h1["text"]):
            add("WARN", "цифра в H1", "нет цифры; если её можно честно дать, она нужна")
    fc = m["firstCta"]
    if not fc:
        add("FAIL", "первая кнопка на первом экране", "кнопок вне шапки не найдено")
    else:
        add("FAIL" if fc["bottom"] > 812 else "OK", "первая кнопка на первом экране 375x812", f'низ {fc["bottom"]} px: «{fc["text"]}»')
    add("FAIL" if m["overflow"] > 1 else "OK", "без горизонтального скролла на 375", f'{m["overflow"]} px')
    for t, n in m["subLines"]:
        add("WARN", "подзаголовок до 3 строк на 375", f"{n} стр.: {t}")
    palette(m["colors"], add)

    page.set_viewport_size({"width": 360, "height": 780})
    page.wait_for_timeout(300)
    w = page.evaluate(PROBE, CTA_SEL)["wrapped"]
    add("FAIL" if w else "OK", "кнопки в одну строку на 360", "; ".join(w[:6]))

    for e in m["eyebrows"]:
        add("WARN", "надзаголовок над H2", e)
    rub = [h for h in m["heads"] if h.lower().strip(" .:") in RUBRICS]
    add("WARN" if rub else "OK", "заголовки-рубрики", ", ".join(rub))
    dots = [h for h in m["heads"] + m["btnTexts"] if h.endswith(".") and not h.endswith("..")]
    add("WARN" if dots else "OK", "без точки в конце заголовка и кнопки", "; ".join(d[:40] for d in dots[:5]))
    add("FAIL" if m["dashes"] else "OK", "без тире в предложениях", " | ".join(m["dashes"][:3]))
    hang = [h for h in m["heads"] + m["btnTexts"] if HANG.search(h)]
    add("WARN" if hang else "OK", "nbsp после коротких предлогов в заголовках и кнопках", "; ".join(h[:40] for h in hang[:4]))

    b = m["blocks"]
    n = len(b)
    add("WARN" if n > 13 or n < 5 else "OK", "около 12 блоков", f"{n} секций")
    run, worst = 0, 0
    for x in b:
        run = run + 1 if x["cta"] else 0
        worst = max(worst, run)
    add("WARN" if worst >= 3 else "OK", "кнопки через блок", f"подряд с кнопкой: {worst}")
    # Повтор внутри блока (карточки услуг) допустим; плохо, когда один текст в трёх и больше блоках.
    where = {}
    for i, x in enumerate(b):
        for t in x["cta"]:
            where.setdefault(re.sub(r"\s+", " ", t), set()).add(i)
    dup = sorted(t for t, s in where.items() if len(s) > 2)
    add("WARN" if dup else "OK", "свой текст кнопки в каждом блоке", ", ".join(dup))
    plan = " / ".join(("●" if x["cta"] else "○") + x["h"][:24] for x in b)

    if shots:
        slug = re.sub(r"[^a-z0-9]+", "-", url.split("//", 1)[-1].lower()).strip("-")[-60:]
        for wdt in (390, 1440):
            page.set_viewport_size({"width": wdt, "height": 844 if wdt == 390 else 900})
            page.wait_for_timeout(400)
            page.screenshot(path=f"{shots}/{slug}-{wdt}.jpg", full_page=True, quality=70, type="jpeg")
    return out, plan


def main():
    args = sys.argv[1:]
    shots = None
    if "--shots" in args:
        i = args.index("--shots"); shots = args[i + 1]; del args[i:i + 2]
    if not args:
        print(__doc__); return 2
    bad = 0
    with sync_playwright() as p:
        br = p.chromium.launch()
        ctx = br.new_context(reduced_motion="reduce")
        ctx.route(re.compile(r"telegram\.org"), lambda r: r.abort())
        page = ctx.new_page()
        for url in args:
            print(f"\n== {url}")
            try:
                res, plan = check(page, url, shots)
            except Exception as e:  # страница не открылась: это FAIL, а не тихий пропуск
                print(f"  FAIL  страница открылась  {e}"); bad += 1; continue
            print(f"  блоки: {plan}")
            for level, rule, detail in res:
                if level != "OK" or "--all" in sys.argv:
                    print(f"  {level:4}  {rule}  {detail}")
            fails = sum(1 for r in res if r[0] == "FAIL")
            print(f"  итог: {fails} FAIL, {sum(1 for r in res if r[0] == 'WARN')} WARN")
            bad += fails
        br.close()
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
