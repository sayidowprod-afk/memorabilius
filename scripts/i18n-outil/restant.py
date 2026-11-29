import os, sys, subprocess, re
sys.path.insert(0, 'C:/Users/killi/AppData/Local/Temp/i18n')
import tool
root = 'E:/memorabilius/src/'
rows = []
for dp, dn, fn in os.walk(root):
    r = dp.replace(chr(92), '/')
    if '/admin' in r or 'dev-idees' in r or '/api' in r or 'node_modules' in r: continue
    for f in fn:
        if not f.endswith('.tsx'): continue
        p = os.path.join(dp, f).replace(chr(92), '/')
        src = open(p, encoding='utf8', errors='ignore').read()
        items = tool.scan(src)
        # ignore: classes, SQL, texte déjà dans un dictionnaire (lignes de makeUseT)
        n = 0
        for it in items:
            t = it['text']
            if it.get('parent') is not None: continue
            if re.match(r"^(ma|st|mv|pk|ph|jm|da|sl|cdj|spc)-", t): continue
            if re.search(r"^[a-z_]+(, [a-z_]+)+$", t): continue
            line_start = src.rfind(chr(10), 0, it['a']) + 1
            line = src[line_start:src.find(chr(10), it['a'])]
            if re.match(r"^\s+\w+: \['", line): continue   # entrée de dictionnaire
            n += 1
        if n >= 3: rows.append((n, p.replace(root, '')))
rows.sort(reverse=True)
sys.stdout.buffer.write((str(len(rows)) + ' fichiers (>=3 textes restants)\n').encode('utf8'))
tot = sum(n for n, _ in rows)
sys.stdout.buffer.write(('total approx: %d\n' % tot).encode('utf8'))
for n, p in rows[:45]:
    sys.stdout.buffer.write(('%4d %s\n' % (n, p)).encode('utf8'))
