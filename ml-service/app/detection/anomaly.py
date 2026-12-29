"""Isolation Forest scoring (MEMBER 2). Trained on NORMAL events; outputs anomaly score 0..1."""
import numpy as np


def anomaly_scores(bundle, X):
    iso, cal = bundle["iso"], bundle["cal"]
    s = np.clip((-iso.score_samples(X) - cal["lo"]) / (cal["hi"] - cal["lo"]), 0, 1)
    return s, s > cal["thr"]
