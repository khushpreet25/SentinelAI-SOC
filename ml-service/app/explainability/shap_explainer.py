"""SHAP TreeExplainer on the trained Random Forest (MEMBER 4).
Returns REAL SHAP values for the predicted class of each event."""
import numpy as np, shap
from app.preprocessing.features import FEATURES

_explainer = None


def get_explainer(rf):
    global _explainer
    if _explainer is None:
        _explainer = shap.TreeExplainer(rf)
    return _explainer


def explain(rf, X, class_idx):
    ex = get_explainer(rf)
    sv = ex.shap_values(X)
    ev = np.atleast_1d(ex.expected_value)
    out = []
    for i in range(len(X)):
        k = int(class_idx[i])
        vec = np.array(sv[k][i]) if isinstance(sv, list) else (np.array(sv)[i, :, k] if np.ndim(sv) == 3 else np.array(sv)[i])
        items = [{"feature": f, "value": float(X[i][j]), "shap": round(float(vec[j]), 5),
                  "direction": "increases" if vec[j] > 0 else ("decreases" if vec[j] < 0 else "neutral")} for j, f in enumerate(FEATURES)]
        items.sort(key=lambda d: -abs(d["shap"]))
        out.append({"base_value": round(float(ev[k] if len(ev) > k else ev[0]), 5), "contributions": items})
    return out
