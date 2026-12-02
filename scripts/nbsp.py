"""Неразрывные пробелы в статичных HTML: после коротких слов («до&nbsp;запису») и между числом
и единицей («450&nbsp;грн»). Правило из скилла service-site-director, последний шаг перед PR.

    python -X utf8 scripts/nbsp.py index.html demo/*/index.html   # правит файлы на месте
    python -X utf8 scripts/nbsp.py --check index.html             # только считает

Трогает только текст между тегами; <script>, <style>, атрибуты и комментарии не меняет.
"""
import re
import sys

SHORT = re.compile(r"(?<![\w'’-])(в|у|з|із|зі|до|за|на|по|від|о|об|і|й|та|а|не|що|як|для|без|під|над|при|це) (?=\S)", re.I)
THOUS = re.compile(r"(?<![\d.,])(\d{1,3}) (?=\d{3}(?!\d))")  # «2 150» не рветься між розрядами
UNIT = re.compile(r"(\d) (грн|хв|год|хвилин|хвилини|години|годин|днів|день|дні|тижні|тижнів|м²|км|%)(?![\w])")
SKIP = re.compile(r"(<script\b.*?</script>|<style\b.*?</style>|<!--.*?-->|<[^>]+>)", re.S | re.I)


def fix_text(t):
    t2 = SHORT.sub(lambda m: m.group(1) + "&nbsp;", t)
    return UNIT.sub(r"\1&nbsp;\2", THOUS.sub(r"\1&nbsp;", t2))


def fix(html):
    parts = SKIP.split(html)
    # split с группой: чётные индексы — текст, нечётные — теги/скрипты/стили
    return "".join(p if i % 2 else fix_text(p) for i, p in enumerate(parts))


def main():
    args = sys.argv[1:]
    check = "--check" in args
    args = [a for a in args if a != "--check"]
    total = 0
    for f in args:
        s = open(f, encoding="utf-8").read()
        out = fix(s)
        n = out.count("&nbsp;") - s.count("&nbsp;")
        total += n
        print(f"{f}: {n}")
        if not check and n:
            open(f, "w", encoding="utf-8").write(out)
    return 0


assert fix("<p>до запису <b>в салоні</b> 450 грн</p><script>a = 'до б'</script>") == \
    "<p>до&nbsp;запису <b>в&nbsp;салоні</b> 450&nbsp;грн</p><script>a = 'до б'</script>"
assert fix("<p>по 2 150 грн, 12 900</p>") == "<p>по&nbsp;2&nbsp;150&nbsp;грн, 12&nbsp;900</p>"
assert fix('<a title="до б">і не в клітці</a>') == '<a title="до б">і&nbsp;не&nbsp;в&nbsp;клітці</a>'

if __name__ == "__main__":
    sys.exit(main())
