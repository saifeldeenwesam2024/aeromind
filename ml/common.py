"""Shared loading, cleaning and feature code for the AeroMind RUL model.

Dataset: NASA C-MAPSS FD001 (Saxena, Goebel, Simon & Eklund, PHM08).
It is SIMULATED turbofan data produced by NASA's C-MAPSS engine simulator,
not records from real airline flights.
"""
from pathlib import Path
import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
DATA, ART, REP = HERE / "data", HERE / "artifacts", HERE / "reports"
SEED = 42
RUL_CAP = 125      # healthy engines show no visible wear, so the target is capped
WINDOW = 5         # causal rolling mean (best grouped-CV RMSE of 1, 5, 10)
ALERT_RUL = 30     # "alert"  when predicted RUL <= 30 cycles
WATCH_RUL = 80     # "watch"  when predicted RUL <= 80 cycles

COLS = ["unit", "cycle", "op1", "op2", "op3"] + [f"s{i}" for i in range(1, 22)]
# The other seven sensors are (almost) constant in FD001: see eda.py output.
FEATURES = ["s2", "s3", "s4", "s7", "s8", "s9", "s11", "s12",
            "s13", "s14", "s15", "s17", "s20", "s21"]


def read(name):
    return pd.read_csv(DATA / name, sep=r"\s+", header=None, names=COLS)


def add_smooth(df, window=WINDOW):
    """Per-engine trailing mean. Never looks at future cycles."""
    df = df.sort_values(["unit", "cycle"]).copy()
    if window > 1:
        df[FEATURES] = (df.groupby("unit")[FEATURES]
                        .rolling(window, min_periods=1).mean()
                        .reset_index(level=0, drop=True))
    return df


def load_train(window=WINDOW):
    df = add_smooth(read("train_FD001.txt"), window)
    df["rul"] = df.groupby("unit")["cycle"].transform("max") - df["cycle"]
    df["y"] = df["rul"].clip(upper=RUL_CAP)
    return df


def load_test(window=WINDOW):
    df = add_smooth(read("test_FD001.txt"), window)
    final = pd.read_csv(DATA / "RUL_FD001.txt", header=None)[0].to_numpy()
    last = df.groupby("unit")["cycle"].transform("max")
    df["rul"] = final[df["unit"].to_numpy() - 1] + last - df["cycle"]
    return df


def rmse(a, b):
    return float(np.sqrt(np.mean((np.asarray(a) - np.asarray(b)) ** 2)))


def nasa_score(true, pred):
    """PHM08 score: late predictions are punished more than early ones."""
    d = np.asarray(pred) - np.asarray(true)
    return float(np.sum(np.where(d < 0, np.exp(-d / 13) - 1, np.exp(d / 10) - 1)))
