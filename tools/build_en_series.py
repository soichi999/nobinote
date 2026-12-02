"""英文法・英文解釈・英語長文のデータ（tools/en_series_src/*.json）を moshi/en_series.js にまとめる。
使い方: python3 tools/build_en_series.py"""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = root / "tools" / "en_series_src"
out = ["// 毎日の英文法・英文解釈・英語長文（このアプリ用の自作問題）。c の先頭が正解で、並べかえはアプリ側で行う。",
       "// 作り直すときは tools/en_series_src/*.json を直して python3 tools/build_en_series.py"]
for name, var in [("grammar", "EN_GRAMMAR"), ("interp", "EN_INTERP"), ("reading", "EN_READING"),
                  ("idiom", "EN_IDIOM"), ("hard", "EN_HARD"), ("ultra", "EN_ULTRA")]:
    f = src / f"{name}.json"
    data = json.loads(f.read_text()) if f.exists() else []
    out.append(f"export const {var} = {json.dumps(data, ensure_ascii=False)};")
(root / "moshi" / "en_series.js").write_text("\n".join(out) + "\n")
print("ok")
