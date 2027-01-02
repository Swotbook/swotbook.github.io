"""The grade boundaries in js/bounds.js, read from the exam boards' own tables. Once a year, after results day:

     1. Download each board's tables (they're PDFs) into a folder of their own, named like the ones below:
        aqa-2027.pdf, ocr-2027.pdf, edexcel-2027.pdf (subjects) and edexcel-papers-2027.pdf (called "notional component").
     2. python3 -I tools/bounds.py <that folder>        It needs pdftotext, which comes with poppler.
        It checks them against each other, says if anything doesn't add up, and puts the new years in js/bounds.js.
        Years with no file in the folder are left as they are.
     3. node tools/check.mjs bounds

   Where the ones already there came from:
     AQA      https://filestore.aqa.org.uk/over/stat_pdf/ then AQA-A-LEVEL-RL-GDE-BDY-JUN-2017, -2018, -2019 and -NOV-2020, then
              AQA-A-LEVEL-GDE-BDY-NOV-2021, -JUN-2022, -2023 and -2024, each ending .PDF
     OCR      https://www.ocr.org.uk/Images/ then 411689 (2017), 500693 (2018), 552365 (2019), 604340 (autumn 2020), 643002 (autumn 2021),
              658475 (2022), 690902 (2023), 714687 (2024), 739509 (2025), 760861 (2026)
     Edexcel  https://qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/A-level/ then
              subjects: 1706-a-level-grade-boundaries-v3, 1806-a-level-grade-boundaries1, gce-subject-grade-boundaries (2019),
              grade-boundaries-october-2020-gce, 2111_GCE_Subject_Grade_Boundaries, 2206-gce-subject-grade-boundaries,
              2306-gce-subject-grade-boundaries, grade-boundaries-june-2024-gce (and -2025-, -2026-)
              papers: 1706-a-level-notional-component-grade-boundaries-v2, 1806-a-level-notional-component-grade-boundaries1,
              1906-gce-notional-grade-boundaries-v1, notional-component-grade-boundaries-october-2020-gce,
              2111_GCE_Notional_Grade_Boundaries_v3, 2206-gce-notional-component-grade-boundaries, 2306-gce-notional-component-grade-boundaries,
              gce-notional-component-grade-boundaries (2024), grade-boundaries-june-2025-notional-component-gce (and -2026-)
"""
import os, re, subprocess, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SHEET = os.path.join(HERE, 'js', 'bounds.js')
# what each written paper is out of, as in js/boards.js
PAPERS = {'9MA0': [100, 100, 100], '7357': [100, 100, 100], 'H240': [100, 100, 100], '7408': [85, 85, 80], '9PH0': [90, 90, 120], 'H556': [100, 100, 70],
          '7405': [105, 105, 90], '9CH0': [90, 90, 120], 'H432': [100, 100, 70], '7402': [91, 91, 78], '9BN0': [100, 100, 100], '9BI0': [90, 90, 120], 'H420': [100, 100, 70],
          '9GE0': [105, 105, 70], '7037': [120, 120], 'H481': [66, 66, 108], '7182': [96, 96, 96], '9PS0': [90, 90, 80], 'H567': [90, 105, 105]}
EDEXCEL = '|'.join(c for c in PAPERS if c.startswith('9'))
found, nea = {}, {}      # found[code][year][0] is the whole A level's row, [1] is paper 1's: [out of, A*, A, B, C, D, E]
numbers = lambda s: [int(x) for x in re.findall(r'(?<![\w/])\d+(?![\w/])', s)]


def put(code, year, row, paper=0):
    row = row[:7]
    if len(row) == 7 and row[-1] == 0: row = [row[0], 0] + row[1:6]      # no A* was given for it
    assert len(row) == 7, f'{code} {year} paper {paper}: {row} should be seven numbers'
    seen = [x for x in row if x]; assert all(a > b for a, b in zip(seen, seen[1:])), f'{code} {year} paper {paper}: {row} should get smaller'
    got = found.setdefault(code, {}).setdefault(year, {}); assert got.get(paper, row) == row, f'{code} {year} paper {paper}: {got[paper]} or {row}?'
    got[paper] = row


def mean(rows): return [round(sum(r[i] for r in rows) / len(rows)) for i in range(7)]


def aqa(year, lines):
    whole, option = [], {}      # Physics has five options, each with marks of its own
    for ln in lines:
        m = re.match(r'\s*(7402|7405|7037|7357|7182|7408[A-E])\s+[A-Z]', ln)
        if m and '/' not in ln:
            n = numbers(ln[m.end():])[-7:]
            if len(n) == 7: whole.append(n) if m[1].startswith('7408') else put(m[1], year, n)
        m = re.search(r'(7402|7405|7037|7357|7182|7408)/(\d|C)(B?[A-E])?\s+(.*)$', ln); n = numbers(m[4])[-7:] if m else []
        if len(n) != 7: continue
        if m[1] == '7408' and m[2] == '3': option[m[3]] = n
        elif m[2] == 'C' or int(m[2]) > len(PAPERS[m[1]]): nea[m[1], year] = n
        else: put(m[1], year, n, int(m[2]))
    if whole:
        put('7408', year, mean(whole)); B = [v for k, v in option.items() if k.startswith('B')]; assert len(B) == 5 and 'A' in option, f'AQA Physics Paper 3 {year}'
        put('7408', year, [a + b for a, b in zip(option['A'], mean(B))], 3)


def ocr(year, lines):
    now = None
    for ln in lines:
        m = re.match(r'\s*([HY]\d{3})\s+(\d\d)\s(.*)$', ln)
        if m: now = m[1]
        if m and now in PAPERS:
            if 'does not count' in ln or ' Raw ' not in m[3]: continue
            n = numbers(m[3].split(' Raw ')[-1])
            if int(m[2]) <= len(PAPERS[now]): put(now, year, n, int(m[2]))
            else: nea[now, year] = n[:7]
        elif 'Overall' in ln and now in PAPERS: put(now, year, numbers(ln.split('Overall')[1])); now = None


def edexcel(year, lines):
    for ln in lines:
        m = re.match(rf'\s*({EDEXCEL})\b(.*)$', ln)
        if m and m[2].strip(): put(m[1], year, numbers(re.split(r'Subject|Raw', m[2])[-1]))


def edexcel_papers(year, lines):
    for i, ln in enumerate(lines):
        m = re.match(rf'\s*({EDEXCEL})\b(.*)$', ln); n = numbers(re.split(r'\bRaw\b', m[2])[-1]) if m else []
        if len(n) < 7: continue
        paper = None      # its number can be on the line, or on one of the two under it
        for s in [ln] + lines[i + 1:i + 3]:
            q = re.search(r'(?:Paper|Unit|Component)\s*0?(\d)T?\b', s) or (s is not ln and re.search(r'\b0(\d)\b', s))
            if q: paper = int(q[1]); break
        assert paper, f'which paper is this? {year}: {ln.strip()}'
        if paper <= len(PAPERS[m[1]]): put(m[1], year, n, paper)
        else: nea[m[1], year] = n[:7]


def check():
    wrong = []
    for code, years in found.items():
        for year, got in sorted(years.items()):
            P = [got.get(i + 1) for i in range(len(PAPERS[code]))]; where = f'{code} {year}'
            if 0 not in got or not all(P): wrong.append(f'{where}: not all of it is there'); continue
            for i, p in enumerate(P):
                if p[0] != PAPERS[code][i]: wrong.append(f'{where}: paper {i + 1} is out of {p[0]}, not {PAPERS[code][i]}')
            total = [sum(p[i] for p in P) + nea.get((code, year), [0] * 7)[i] for i in range(7)]
            if total[0] == got[0][0]:      # Edexcel Psychology's papers are scaled, so they can't be added up
                off = max(abs(a - b) for i, (a, b) in enumerate(zip(total, got[0])) if all(p[i] for p in P))
                if off > 3: wrong.append(f'{where}: the papers add up to {total}, and the whole A level is {got[0]}')
    return wrong


def line(got):
    """one series, as it's kept in js/bounds.js"""
    whole, P = got[0], [got[i] for i in sorted(got) if i]; marks = sum(p[0] for p in P)
    P = [[p[0], p[1] or p[2] + round((whole[1] - whole[2]) * p[0] / marks)] + p[2:] for p in P]
    return f"'{whole[0]}:" + '/'.join(' '.join(map(str, r[1:])) for r in [whole] + P) + "'"


if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    READ = {'aqa': aqa, 'ocr': ocr, 'edexcel': edexcel, 'edexcel-papers': edexcel_papers}
    for f in sorted(os.listdir(sys.argv[1])):
        m = re.fullmatch(r'(aqa|ocr|edexcel|edexcel-papers)-(\d{4})\.pdf', f)
        if m: READ[m[1]](int(m[2]), subprocess.run(['pdftotext', '-layout', os.path.join(sys.argv[1], f), '-'], check=True, capture_output=True, text=True).stdout.split('\n'))
        else: print(f'{f}: not one of these, so it was left out')
    wrong = check()
    if wrong: sys.exit('\n'.join(wrong))
    js = open(SHEET, encoding='utf-8').read(); a, b = js.index('const TABLE = {\n') + 16, js.index('\n};\n\nexport const GOT')
    table, code = {c: {} for c in PAPERS}, None
    for ln in js[a:b].split('\n'):
        m = re.match(r"  '(\w+)':\{$", ln); n = re.match(r"    (\d{4}):('[^']+'),$", ln)
        if m: code = m[1]
        elif n: table[code][int(n[1])] = n[2]
    for c, years in found.items(): table[c].update({y: line(got) for y, got in years.items()})
    new = '\n'.join(f"  '{c}':{{\n" + ''.join(f'    {y}:{s},\n' for y, s in sorted(years.items())) + '  },' for c, years in table.items())
    if new == js[a:b]: print('Nothing new: js/bounds.js says the same already')
    else: open(SHEET, 'w', encoding='utf-8').write(js[:a] + new + js[b:]); print('js/bounds.js is up to date')
