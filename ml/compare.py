"""Model + window comparison with GroupKFold (whole engines held out).

Only training engines are used here. The official test set is not touched.
"""
import json
import time
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.model_selection import GroupKFold, KFold, cross_val_predict
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import mean_absolute_error
from common import *


def models():
    return {
        "mean_baseline": DummyRegressor(),
        "ridge": make_pipeline(StandardScaler(), Ridge(1.0)),
        "random_forest": RandomForestRegressor(150, min_samples_leaf=20, max_features=0.4,
                                               n_jobs=1, random_state=SEED),
        "gradient_boosting": GradientBoostingRegressor(n_estimators=150, max_depth=4, learning_rate=0.06,
                                                       subsample=0.5, min_samples_leaf=50, random_state=SEED),
    }


if __name__ == "__main__":
    res = []
    for w in (1, 5, 10):
        df = load_train(w)
        X, y, g = df[FEATURES].to_numpy(), df["y"].to_numpy(), df["unit"].to_numpy()
        for name, m in models().items():
            t = time.time()
            p = cross_val_predict(m, X, y, groups=g, cv=GroupKFold(5), n_jobs=5)
            res.append({"window": w, "model": name, "cv_rmse": rmse(y, p),
                        "cv_mae": float(mean_absolute_error(y, p))})
            print(w, name, round(res[-1]["cv_rmse"], 2), round(res[-1]["cv_mae"], 2), f"{time.time()-t:.0f}s", flush=True)
    # What leakage would have looked like: rows of one engine in both folds.
    df = load_train(WINDOW)
    p = cross_val_predict(models()["random_forest"], df[FEATURES].to_numpy(), df["y"].to_numpy(),
                          cv=KFold(5, shuffle=True, random_state=SEED), n_jobs=5)
    leak = rmse(df["y"], p)
    print("leaky random row split RF rmse", round(leak, 2))
    REP.mkdir(exist_ok=True)
    (REP / "comparison.json").write_text(json.dumps({"cv": res, "leaky_row_split_rf_rmse": leak}, indent=1))
    (HERE.parent / "data" / "comparison.js").write_text(
        "// Generated from ml/reports/comparison.json\nwindow.AEROMIND_COMPARISON="
        + json.dumps({"cv": res, "leaky_row_split_rf_rmse": leak}, separators=(",", ":")) + ";\n")
