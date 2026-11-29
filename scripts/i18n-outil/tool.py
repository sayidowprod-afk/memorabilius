"""
Outil de traduction par fichier.
  python tool.py list  <fichier relatif à src/>             -> liste numérotée des textes français trouvés (+ écrit items.json)
  python tool.py apply <fichier relatif à src/> <spec.json>  -> applique les traductions
spec.json = { "entries": { "texte français normalisé": ["en","de","es","it"] }, "manual": [["ancien","nouveau"]], "skip": [numéros], "hook": "useT"|null }
Les textes avec variables s'écrivent avec {v0}, {v1}… (l'ordre des expressions dans le fichier).
"""
import sys, io, re, json, html
sys.path.insert(0, 'C:/Users/killi/AppData/Local/Temp/i18n')
from extract import isfr, ACC, SINGLE

ROOT = 'E:/memorabilius/src/'
ENT = {'&apos;': "'", '&amp;': '&', '&quot;': '"', '&nbsp;': '\u00a0', '&lt;': '<', '&gt;': '>', '&hellip;': '…', '&rsquo;': '’', '&laquo;': '«', '&raquo;': '»', '&middot;': '·', '&times;': '×', '&rarr;': '→', '&larr;': '←'}


def decode(t):
    for k, v in ENT.items():
        t = t.replace(k, v)
    return t


def split_template(body):
    """Découpe le contenu d'un gabarit en (texte, [expressions]) avec {v0}… ; renvoie None si trop complexe."""
    out, exprs, i = '', [], 0
    while i < len(body):
        if body.startswith('${', i):
            depth, j = 1, i + 2
            while j < len(body) and depth:
                c = body[j]
                if c == '{': depth += 1
                elif c == '}': depth -= 1
                elif c == '`': return None
                j += 1
            if depth: return None
            exprs.append(body[i + 2:j - 1])
            out += '{v%d}' % (len(exprs) - 1)
            i = j
        else:
            if body[i] == '\\' and i + 1 < len(body):
                out += body[i + 1] if body[i + 1] in "`$\\'\"" else body[i:i + 2]
                i += 2
                continue
            out += body[i]
            i += 1
    return out, exprs


def scan(src):
    items = []
    # 1) texte JSX avec {expr} simples
    for m in re.finditer(r"(?<=[\w\"'}\)/\]])>([^<>{}]*(?:\{[^{}<>]*(?:\{[^{}]*\}[^{}<>]*)*\}[^<>{}]*)*)<", src):
        raw = m.group(1)
        exprs = []
        def sub(mm):
            exprs.append(mm.group(1)); return '{v%d}' % (len(exprs) - 1)
        norm = re.sub(r"\{((?:[^{}]|\{[^{}]*\})*)\}", sub, raw)
        core = decode(re.sub(r"\s+", " ", norm).strip())
        if not core or core.startswith('//') or core.startswith('{/*'): continue
        probe = re.sub(r"\{v\d+\}", "X", core)
        if re.search(r"^X?[\s·/|\-–:()+×•]*X?$", probe) or not isfr(probe): continue
        if any(('=>' in e or '&&' in e and '`' in e) and re.search('[' + ACC + ']', e) for e in exprs): continue
        items.append(dict(kind='jsx', a=m.start(1), b=m.end(1), text=core, exprs=exprs, raw=raw))
    # 2) attributs
    for m in re.finditer(r"\b(placeholder|title|aria-label|alt|label|aria-description|description|text|aria-placeholder)=\"([^\"]+)\"", src):
        if isfr(m.group(2)):
            items.append(dict(kind='attr', a=m.start(2) - 1, b=m.end(2) + 1, text=decode(m.group(2)), exprs=[], raw=m.group(2), attr=m.group(1)))
    # 3) chaînes ' ou "
    for m in re.finditer(r"(?<![\w\$\.])(['\"])((?:(?!\1)[^\\\n]|\\.){3,}?)\1", src):
        s = m.group(2)
        ls = src.rfind('\n', 0, m.start()) + 1
        line = src[ls:src.find('\n', m.start())]
        if line.lstrip().startswith(('//', '*', 'import ', '/*')): continue
        before = src[max(0, m.start() - 18):m.start()]
        if re.search(r"(className|from|import|href|src|key|type|rel|target|id|htmlFor|role|name|value|method|style|case|in|===|!==|==|includes\(|test\(|startsWith\(|endsWith\(|indexOf\()\s*=?\s*$", before): continue
        after = src[m.end():m.end() + 2]
        if after.startswith(':') and not after.startswith('::') and (not re.search('[' + ACC + ']', s) or ' ' not in s): continue
        txt = s.replace("\\'", "'").replace('\\"', '"')
        if re.search(r"=>|[{}]|\bstyle=|\bonClick=|\bonChange=|\bclassName=", txt): continue
        if isfr(txt) and (' ' in txt or re.search('[' + ACC + ']', txt) or re.sub(r'[…\.!?:]+$', '', txt).lower() in SINGLE):
            # chaîne située dans un attribut déjà pris ? on laisse le chevauchement filtrer plus bas
            items.append(dict(kind='str', a=m.start(), b=m.end(), text=txt, exprs=[], raw=s, q=m.group(1)))
    # 4) gabarits
    for m in re.finditer(r"`((?:[^`\\]|\\.)*)`", src):
        body = m.group(1)
        ls = src.rfind('\n', 0, m.start()) + 1
        line = src[ls:src.find('\n', m.start())]
        if line.lstrip().startswith(('//', '*')): continue
        r = split_template(body)
        if not r: continue
        text, exprs = r
        probe = re.sub(r"\{v\d+\}", "X", text)
        if not isfr(probe) or ' ' not in text.strip(): continue
        if '\n' in text and len(text) > 200: continue
        items.append(dict(kind='tpl', a=m.start(), b=m.end(), text=text, exprs=exprs, raw=body))
    items.sort(key=lambda x: (x['a'], -x['b']))
    # enlève les éléments contenus dans un autre élément déjà retenu (gabarit englobant, attribut…)
    # tous les éléments sont gardés ; un élément contenu dans un autre porte « parent » (indice dans la liste)
    stack = []   # indices des éléments englobants encore ouverts
    for idx, it in enumerate(items):
        while stack and items[stack[-1]]['b'] <= it['a']:
            stack.pop()
        it['parent'] = stack[-1] if stack else None
        if it['parent'] is not None:
            items[it['parent']].setdefault('inner', []).append(idx)
        stack.append(idx)
    return items


def line_of(src, pos):
    return src.count('\n', 0, pos) + 1


def cmd_list(rel):
    src = open(ROOT + rel, encoding='utf8').read()
    items = scan(src)
    for i, it in enumerate(items):
        inner = (' [dans %d]' % it['parent']) if it.get('parent') is not None else ''
        print('%d\t%d\t%s\t%s%s' % (i, line_of(src, it['a']), it['kind'], json.dumps(it['text'], ensure_ascii=False)[:230], inner))
    print('TOTAL', len(items))
    json.dump([{k: v for k, v in it.items() if k != 'inner'} for it in items], open('C:/Users/killi/AppData/Local/Temp/i18n/items.json', 'w', encoding='utf8'), ensure_ascii=False)


def slug(t, used):
    s = re.sub(r"\{v\d+\}", '', t)
    s = ''.join(c for c in __import__('unicodedata').normalize('NFD', s) if __import__('unicodedata').category(c) != 'Mn')
    words = re.findall(r"[A-Za-z0-9]+", s)[:4] or ['t']
    k = words[0].lower() + ''.join(w.capitalize() for w in words[1:])
    base, n = k, 2
    while k in used:
        k = '%s%d' % (base, n); n += 1
    used.add(k)
    return k


def js(s):
    return "'" + s.replace('\\', '\\\\').replace("'", "\\'").replace('\n', '\\n') + "'"


def func_bounds(src):
    """Positions (début du corps, fin) des fonctions de premier niveau (composants)."""
    res = []
    for m in re.finditer(r"^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+\w+\s*(?:<[^>]*>)?\(|^(?:export\s+)?const\s+\w+\s*(?::[^=\n]+)?=\s*(?:React\.)?(?:memo\()?(?:async\s*)?\(", src, re.M):
        i = m.end() - 1  # sur la parenthèse ouvrante
        depth, j = 0, i
        while j < len(src):
            c = src[j]
            if c in '"\'`':
                q = c; j += 1
                while j < len(src) and src[j] != q:
                    if src[j] == '\\': j += 1
                    j += 1
            elif c == '(':
                depth += 1
            elif c == ')':
                depth -= 1
                if depth == 0: break
            j += 1
        # après les paramètres : saute le type de retour éventuel (« : { a: string } » ou « : Type »), puis « => », jusqu'à « { » du corps
        k = j + 1
        while k < len(src) and src[k].isspace(): k += 1
        if k < len(src) and src[k] == ':':
            k += 1
            while k < len(src) and src[k].isspace(): k += 1
            if src[k] == '{':
                k = match_brace(src, k) + 1
            else:
                dd = 0
                while k < len(src):
                    c = src[k]
                    if dd == 0 and (c == '{' or src.startswith('=>', k)): break
                    if c in '<([': dd += 1
                    if c in ')]' or (c == '>' and src[k - 1] != '='): dd = max(0, dd - 1)
                    k += 1
        while k < len(src) and src[k].isspace(): k += 1
        if src.startswith('=>', k):
            k += 2
            while k < len(src) and src[k].isspace(): k += 1
        if k >= len(src) or src[k] != '{': continue   # fonction fléchée à corps-expression : pas de bloc, ignorée
        body_start = k + 1
        # fin : accolade correspondante
        d, e = 1, body_start
        while e < len(src) and d:
            c = src[e]
            if c in '"\'`':
                q = c; e += 1
                while e < len(src) and src[e] != q:
                    if src[e] == '\\': e += 1
                    e += 1
            elif c == '{': d += 1
            elif c == '}': d -= 1
            e += 1
        res.append((m.start(), body_start, e))
    return res


def match_brace(src, i):
    depth, j = 0, i
    while j < len(src):
        c = src[j]
        if c in ('"', "'", chr(96)):
            q = c; j += 1
            while j < len(src) and src[j] != q:
                if src[j] == chr(92): j += 1
                j += 1
        elif c == '{': depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0: return j
        j += 1
    return j


def match_paren(src, i):
    """Index de la parenthèse fermante qui correspond à celle ouverte en i (chaînes et gabarits ignorés)."""
    depth, j = 0, i
    while j < len(src):
        c = src[j]
        if c in '"\'`':
            q = c; j += 1
            while j < len(src) and src[j] != q:
                if src[j] == '\\': j += 1
                j += 1
        elif c == '(': depth += 1
        elif c == ')':
            depth -= 1
            if depth == 0: return j
        j += 1
    return j


FNAME = re.compile(r"^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\s+(\w+)|const\s+(\w+))")


def cmd_apply(rel, specfile):
    path = ROOT + rel
    src = open(path, encoding='utf8').read()
    spec = json.load(open(specfile, encoding='utf8'))
    entries = spec.get('entries', {})
    skip = set(spec.get('skip', []))
    by_index = spec.get('byIndex', {})
    hook = spec.get('hook', 'useT')
    tname = spec.get('tname', 'T')
    for old, new in spec.get('manual', []):
        if src.count(old) != 1:
            print('MANUAL PROBLEME (%d occ.):' % src.count(old), old[:80]); return
        src = src.replace(old, new)
    for old, new in spec.get('manualAll', []):
        src = src.replace(old, new)
    items = scan(src)
    used, dictlines, edits = set(), [], []
    replaced_idx = set()
    keys = {}
    miss = []
    for i, it in enumerate(items):
        if i in skip: continue
        tr = by_index.get(str(i)) or entries.get(it['text'])
        if tr is None:
            if it['text'] in entries: continue
            miss.append((i, it['text'][:80])); continue
        if it.get('parent') in replaced_idx:
            continue   # le parent a été remplacé en entier
        if it.get('inner') and any(str(j) in by_index or items[j]['text'] in entries for j in it['inner']):
            print('AVERTISSEMENT: élément %d et ses éléments intérieurs sont tous deux traduits : seul le premier est appliqué' % i)
        replaced_idx.add(i)
        key = keys.get(it['text'])
        if not key:
            key = slug(it['text'], used); keys[it['text']] = key
            dictlines.append("  %s: [%s],\n" % (key, ', '.join(js(x) for x in [it['text']] + list(tr))))
        args = ''
        if it['exprs']:
            args = ', { ' + ', '.join('v%d: %s' % (n, e.strip()) for n, e in enumerate(it['exprs'])) + ' }'
        call = "%s(%s%s)" % (tname, js(key), args)
        a, b = it['a'], it['b']
        if it['kind'] == 'jsx':
            raw = it['raw']
            lead = raw[:len(raw) - len(raw.lstrip())]
            trail = raw[len(raw.rstrip()):]
            edits.append((a, b, lead + '{' + call + '}' + trail))
        elif it['kind'] == 'attr':
            edits.append((a, b, '{' + call + '}'))
        else:
            # chaîne passée directement à un attribut JSX (caption="…") : il faut des accolades
            edits.append((a, b, ('{' + call + '}') if src[a - 1:a] == '=' else call))
    for ek, ev in spec.get('extraDict', {}).items():
        dictlines.append("  %s: [%s],%s" % (ek, ', '.join(js(x) for x in ev), chr(10)))
    if miss:
        print('NON TRADUITS (%d):' % len(miss))
        for i, t in miss: print('  ', i, t)
    # appliquer de la fin vers le début + marquer les fonctions concernées
    funcs = func_bounds(src)
    need = set()
    for a, b, new in edits:
        for fi, (fs, bs, fe) in enumerate(funcs):
            if bs <= a < fe: need.add(fi)
    for a, b, new in sorted(edits, key=lambda x: -x[0]):
        src = src[:a] + new + src[b:]
    # insère « const T = useT() » au début de chaque composant modifié (retrouvé par son nom)
    names = set()
    for fi in need:
        fs = funcs[fi][0]
        mm = FNAME.match(open(path, encoding='utf8').read()[fs:fs + 200])
        if mm: names.add(mm.group(1) or mm.group(2))
    names |= set(spec.get('forceHook', []))
    helpers = set(spec.get('helpers', []))
    comp_names = names - helpers
    if hook and (edits or names):
        done = 0
        for fs, bs, fe in sorted(func_bounds(src), key=lambda x: -x[1]):
            mm = FNAME.match(src[fs:fs + 200])
            if mm and (mm.group(1) or mm.group(2)) in comp_names:
                if ('const %s = %s()' % (tname, hook)) in src[bs:bs + 120]:
                    continue   # déjà présent (deuxième passe)
                src = src[:bs] + chr(10) + "  const %s = %s()" % (tname, hook) + src[bs:]
                done += 1
        print('hook inséré dans %d fonction(s):' % done, sorted(comp_names), '| fonctions utilitaires (T en paramètre):', sorted(names & helpers))
    # fonctions utilitaires : T devient un paramètre, ajouté aussi à chaque appel
    for hn in sorted(names & helpers):
        m = re.search(r"(?:function\s+%s\s*(?:<[^>]*>)?\(|const\s+%s\s*(?::[^=\n]+)?=\s*(?:async\s*)?\()" % (hn, hn), src)
        if not m:
            print('PROBLEME: définition introuvable pour', hn); continue
        op = m.end() - 1
        cl = match_paren(src, op)
        inner = src[op + 1:cl]
        if (tname + ': TFn') in inner:
            continue   # déjà fait (deuxième passe)
        src = src[:cl] + (', ' if inner.strip() else '') + tname + ': TFn' + src[cl:]
        pos = 0
        while True:
            mm = re.compile(r"(?<![\w.])%s\(" % hn).search(src, pos)
            if not mm: break
            op2 = mm.end() - 1
            if op2 == op:
                pos = mm.end(); continue
            # ignore la définition elle-même (précédée de « function »)
            before = src[max(0, mm.start() - 9):mm.start()]
            if before.endswith('function '):
                pos = mm.end(); continue
            cl2 = match_paren(src, op2)
            inner2 = src[op2 + 1:cl2]
            src = src[:cl2] + (', ' if inner2.strip() else '') + tname + src[cl2:]
            pos = cl2 + 3 + len(tname)
    # dictionnaire + import
    open_marker = 'const %s = makeUseT({' % hook
    if dictlines and hook and open_marker in src:
        # deuxième passe : on ajoute les nouvelles clés au dictionnaire existant
        i = src.index(open_marker) + len(open_marker)
        src = src[:i] + chr(10) + ''.join(dictlines).rstrip(chr(10)) + src[i:]
    elif dictlines and hook:
        block ="import { makeUseT } from '@/lib/i18nFeature'\n\nconst %s = makeUseT({\n%s})\ntype TFn = ReturnType<typeof %s>\n" % (hook, ''.join(dictlines), hook)
        imps = list(re.finditer(r"^import [^\n]*\n(?:[ \t]+[^\n]*\n)*?(?=^(?!import)|\Z)", src, re.M))
        last = [m for m in re.finditer(r"^(?:import\s[^\n]*|\}\s*from\s[^\n]*)\n", src, re.M)]
        pos = last[-1].end() if last else 0
        src = src[:pos] + block + src[pos:]
    open(path, 'w', encoding='utf8').write(src)
    print('ecrit', rel, '| remplacements:', len(edits), '| clés:', len(keys))


def cmd_rest(rel, strict=False):
    """Lignes de code qui contiennent encore du français (hors commentaires et hors appels T('…'))."""
    src = open(ROOT + rel, encoding='utf8').read()
    acc = re.compile('[' + ACC + ']')
    words = re.compile(r"\b(il y a|vendeur|acheteur|chargement|aucun|aucune|voir|ajouter|supprimer|annuler|fermer|enregistrer|erreur|impossible|réessaie|mon|mes|ton|tes|ta|pour|avec|dans|une|des|les|est|sont|pas|plus|tout|tous|toutes|sans|sur|cette|ces|nom|prix|carte|cartes)\b", re.I)
    in_block, n = False, 0
    for i, line in enumerate(src.split('\n'), 1):
        s = line.strip()
        if in_block:
            if '*/' in s: in_block = False
            continue
        if s.startswith('/*') and '*/' not in s: in_block = True; continue
        if s.startswith(('//', '*', '/*', 'import ')): continue
        c = re.sub(r"\bT\('[^']*'(?:, \{[^}]*\})?\)", '', line)   # appels déjà traduits
        c = re.sub(r"//.*$", '', c) if not re.search(r"https?://", c) else c
        c = re.sub(r"\{/\*.*?\*/\}", '', c)
        if acc.search(c) or (strict and words.search(c)):
            n += 1
            print('%d: %s' % (i, s[:200]))
    print('RESTE', n)


if __name__ == '__main__':
    if sys.argv[1] == 'list': cmd_list(sys.argv[2])
    elif sys.argv[1] == 'rest': cmd_rest(sys.argv[2], len(sys.argv) > 3)
    else: cmd_apply(sys.argv[2], sys.argv[3])
