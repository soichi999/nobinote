"""tools/en_series_src/*.json の形を確かめる。使い方: python3 tools/check_en_series.py [フォルダ]"""
import json, re, sys, pathlib, collections
src = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent / "en_series_src"
bad = []
def chk_c(where, c):
    if not (isinstance(c, list) and len(c) == 4 and all(isinstance(x, str) and x.strip() for x in c)): bad.append(f"{where}: 選択肢が4つでない")
    elif len({x.strip().lower() for x in c}) < 4: bad.append(f"{where}: 選択肢が重複")
for name in ["grammar", "interp", "reading"]:
    f = src / f"{name}.json"
    if not f.exists(): print(name, "なし"); continue
    data = json.loads(f.read_text()); ids = collections.Counter(d.get("id") for d in data)
    bad += [f"{name}: id重複 {i}" for i, n in ids.items() if n > 1]
    for d in data:
        w = f"{name}/{d.get('id')}"
        if d.get("lv") not in (1, 2, 3): bad.append(f"{w}: lv")
        if name == "grammar":
            if len(re.findall(r"\(\s*\)", d.get("q", ""))) != 1: bad.append(f"{w}: 空所が1つでない")
            chk_c(w, d.get("c")); [bad.append(f"{w}: {k}なし") for k in ("exp", "ja", "tag") if not d.get(k)]
        elif name == "interp":
            if d.get("en", "").count("<u>") != 1 or d.get("en", "").count("</u>") != 1: bad.append(f"{w}: 下線が1組でない")
            chk_c(w, d.get("c")); [bad.append(f"{w}: {k}なし") for k in ("exp", "ja", "tag") if not d.get(k)]
        else:
            if len(d.get("qs", [])) != 3: bad.append(f"{w}: 設問が3つでない")
            for i, q in enumerate(d.get("qs", [])):
                chk_c(f"{w}#{i}", q.get("c"))
                if not q.get("q") or not q.get("exp"): bad.append(f"{w}#{i}: q/expなし")
            [bad.append(f"{w}: {k}なし") for k in ("title", "p", "ja", "genre") if not d.get(k)]
    lv = collections.Counter(d.get("lv") for d in data)
    extra = ""
    if name == "reading": extra = " 平均語数 " + str({l: round(sum(len(d["p"].split()) for d in data if d["lv"] == l) / max(1, lv[l])) for l in (1, 2, 3)})
    print(f"{name}: {len(data)}件 レベル別 {dict(sorted(lv.items()))}{extra}")
print("問題なし" if not bad else "\n".join(["要確認:"] + bad[:40]))
