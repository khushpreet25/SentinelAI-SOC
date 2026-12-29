"""Train + EVALUATE both models. Run:  python train.py
Data is SYNTHETIC (generated here with a fixed seed, with overlap + 2% label noise) because no real
labelled SOC data is available. Metrics below are measured on a held-out test split of this synthetic
data - they say how well the models learned these patterns, NOT how they'd perform on real networks."""
import json, os
import numpy as np, pandas as pd, joblib
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score, f1_score
from app.preprocessing.features import FEATURES, CLASSES

SEED = 42
rng = np.random.default_rng(SEED)
HERE = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(HERE, "app", "models")
DATA_DIR = os.path.join(HERE, "datasets")


def base(n):
    return {f: np.zeros(n) for f in FEATURES}


def gen(label, n):
    d = base(n); r = rng
    b = lambda p: (r.random(n) < p).astype(float)
    if label == "normal":
        kind = r.random(n)
        d["is_success_login"] = (kind < 0.5).astype(float)
        d["is_failed_login"] = ((kind >= 0.5) & (kind < 0.6)).astype(float)
        d["failed_count_10m"] = d["is_failed_login"] * r.integers(1, 4, n)
        d["distinct_ports_5m"] = r.integers(1, 5, n); d["distinct_dests_10m"] = r.integers(1, 4, n)
        d["off_hours"] = b(0.10); d["is_lateral_port"] = b(0.05); d["is_external_src"] = b(0.05)
        d["severity_num"] = r.choice([1, 2], n, p=[0.8, 0.2])
    elif label == "brute_force":
        d["is_failed_login"] = np.ones(n); d["failed_count_10m"] = np.clip(r.lognormal(2.6, 0.7, n), 3, 400).round()
        d["distinct_ports_5m"] = r.integers(1, 3, n); d["distinct_dests_10m"] = r.integers(1, 3, n)
        d["off_hours"] = b(0.45); d["is_external_src"] = b(0.6); d["severity_num"] = r.choice([2, 3, 4], n, p=[0.3, 0.5, 0.2])
    elif label == "port_scan":
        d["distinct_ports_5m"] = np.clip(r.lognormal(3.6, 0.8, n), 6, 900).round(); d["distinct_dests_10m"] = r.integers(1, 8, n)
        d["failed_count_10m"] = r.integers(0, 3, n); d["off_hours"] = b(0.4); d["is_external_src"] = b(0.5)
        d["severity_num"] = r.choice([2, 3], n, p=[0.5, 0.5])
    elif label == "suspicious_login":
        d["is_success_login"] = np.ones(n); saf = b(0.8)
        d["success_after_fail"] = saf; d["failed_count_10m"] = saf * r.integers(5, 40, n) + (1 - saf) * r.integers(0, 3, n)
        d["off_hours"] = b(0.65); d["is_external_src"] = b(0.75)
        d["distinct_ports_5m"] = r.integers(1, 4, n); d["distinct_dests_10m"] = r.integers(1, 3, n)
        d["severity_num"] = r.choice([2, 3, 4], n, p=[0.2, 0.5, 0.3])
    elif label == "privilege_escalation":
        d["is_priv_event"] = np.ones(n); d["failed_count_10m"] = r.integers(0, 4, n); d["off_hours"] = b(0.45)
        d["distinct_ports_5m"] = r.integers(1, 4, n); d["distinct_dests_10m"] = r.integers(1, 3, n)
        d["is_success_login"] = b(0.3); d["severity_num"] = r.choice([3, 4], n, p=[0.5, 0.5])
    elif label == "lateral_movement":
        d["is_lateral_port"] = b(0.93); d["distinct_dests_10m"] = r.integers(3, 20, n); d["distinct_ports_5m"] = r.integers(1, 6, n)
        d["is_success_login"] = b(0.5); d["failed_count_10m"] = r.integers(0, 4, n); d["off_hours"] = b(0.4)
        d["severity_num"] = r.choice([2, 3, 4], n, p=[0.2, 0.5, 0.3])
    elif label == "suspicious_process":
        d["is_susp_process"] = np.ones(n); d["off_hours"] = b(0.4); d["distinct_dests_10m"] = r.integers(1, 4, n)
        d["distinct_ports_5m"] = r.integers(1, 4, n); d["failed_count_10m"] = r.integers(0, 3, n)
        d["severity_num"] = r.choice([2, 3, 4], n, p=[0.2, 0.5, 0.3])
    elif label == "unusual_network":
        d["is_unusual_conn"] = np.ones(n); d["distinct_dests_10m"] = r.integers(1, 5, n); d["distinct_ports_5m"] = r.integers(1, 8, n)
        d["off_hours"] = b(0.5); d["is_external_src"] = b(0.3); d["severity_num"] = r.choice([2, 3], n, p=[0.5, 0.5])
    df = pd.DataFrame(d); df["label"] = label
    return df


def main():
    os.makedirs(MODEL_DIR, exist_ok=True); os.makedirs(DATA_DIR, exist_ok=True)
    df = pd.concat([gen(c, 3000 if c == "normal" else 900) for c in CLASSES], ignore_index=True)
    flip = rng.random(len(df)) < 0.02                       # 2% label noise
    df.loc[flip, "label"] = rng.choice(CLASSES, flip.sum())
    df.to_csv(os.path.join(DATA_DIR, "synthetic_security_events.csv"), index=False)

    X, y = df[FEATURES].values, df["label"].values
    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, random_state=SEED, stratify=y)

    rf = RandomForestClassifier(n_estimators=200, max_depth=14, class_weight="balanced", random_state=SEED, n_jobs=-1).fit(Xtr, ytr)
    pred = rf.predict(Xte)
    rep = classification_report(yte, pred, labels=CLASSES, output_dict=True, zero_division=0)
    cm = confusion_matrix(yte, pred, labels=CLASSES).tolist()
    cv = cross_val_score(RandomForestClassifier(n_estimators=100, max_depth=14, class_weight="balanced", random_state=SEED, n_jobs=-1), X, y, cv=5)

    Xn = Xtr[ytr == "normal"]                               # Isolation Forest sees NORMAL events only
    iso = IsolationForest(n_estimators=200, contamination="auto", random_state=SEED).fit(Xn)
    raw_n = -iso.score_samples(Xn)
    lo, hi, thr_raw = float(np.median(raw_n)), float(np.percentile(raw_n, 99)), float(np.percentile(raw_n, 97))
    cal = {"lo": lo, "hi": hi, "thr": (thr_raw - lo) / (hi - lo)}
    s_te = np.clip((-iso.score_samples(Xte) - lo) / (hi - lo), 0, 1); flagged = s_te > cal["thr"]
    is_norm = yte == "normal"
    iso_metrics = {
        "trained_on": "normal events only", "threshold": round(cal["thr"], 3),
        "false_positive_rate_on_normal_test": round(float(flagged[is_norm].mean()), 4),
        "detection_rate_on_attack_test": round(float(flagged[~is_norm].mean()), 4),
        "detection_rate_by_class": {c: round(float(flagged[yte == c].mean()), 4) for c in CLASSES if c != "normal"},
    }
    metrics = {
        "dataset": {"type": "synthetic", "seed": SEED, "rows": int(len(df)), "label_noise": 0.02, "test_rows": int(len(yte)),
                    "note": "Synthetic data. Scores reflect learning of generated patterns, not real-world performance."},
        "random_forest": {"accuracy": round(accuracy_score(yte, pred), 4), "macro_f1": round(f1_score(yte, pred, average="macro"), 4),
                          "cv5_accuracy_mean": round(float(cv.mean()), 4), "cv5_accuracy_std": round(float(cv.std()), 4),
                          "per_class": {c: {k: (round(rep[c][k], 4) if k != "support" else int(rep[c][k])) for k in ("precision", "recall", "f1-score", "support")} for c in CLASSES},
                          "labels": CLASSES, "confusion_matrix": cm,
                          "feature_importance": sorted([{"feature": f, "importance": round(float(i), 4)} for f, i in zip(FEATURES, rf.feature_importances_)], key=lambda d: -d["importance"])},
        "isolation_forest": iso_metrics,
    }
    json.dump(metrics, open(os.path.join(MODEL_DIR, "metrics.json"), "w"), indent=2)
    joblib.dump({"rf": rf, "iso": iso, "cal": cal}, os.path.join(MODEL_DIR, "models.joblib"))
    print(f"RF accuracy={metrics['random_forest']['accuracy']} macroF1={metrics['random_forest']['macro_f1']} | IF FPR={iso_metrics['false_positive_rate_on_normal_test']} recall={iso_metrics['detection_rate_on_attack_test']}")


if __name__ == "__main__":
    main()
