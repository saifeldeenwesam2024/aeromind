"""Exploratory analysis -> reports/eda.json"""
import json
from common import *

tr, te = read("train_FD001.txt"), read("test_FD001.txt")
life = tr.groupby("unit")["cycle"].max()
full = load_train(1)
rows = {}
for s in [f"s{i}" for i in range(1, 22)]:
    sd = float(tr[s].std())
    rows[s] = {"min": float(tr[s].min()), "max": float(tr[s].max()), "std": sd,
               "unique": int(tr[s].nunique()),
               "spearman_with_rul": None if tr[s].nunique() < 3 else
               round(float(full[s].corr(full["y"], method="spearman")), 3),
               "used": s in FEATURES}
out = {"train_rows": len(tr), "test_rows": len(te), "train_engines": int(tr.unit.nunique()),
       "test_engines": int(te.unit.nunique()), "missing": int(tr.isna().sum().sum() + te.isna().sum().sum()),
       "duplicates": int(tr.duplicated().sum()),
       "life_cycles": {"min": int(life.min()), "median": float(life.median()), "max": int(life.max())},
       "sensors": rows}
REP.mkdir(exist_ok=True)
(REP / "eda.json").write_text(json.dumps(out, indent=1))
print(json.dumps({k: v for k, v in out.items() if k != "sensors"}, indent=1))
for s, r in rows.items():
    print(s, r["used"], r["unique"], r["spearman_with_rul"])
