from typing import Dict, List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.preprocessing.features import FEATURES, to_matrix
from app.detection.anomaly import anomaly_scores
from app.classification.classifier import classify
from app.explainability.shap_explainer import explain

router = APIRouter()
STATE = {}  # filled by main.py at startup (bundle, metrics)


class Item(BaseModel):
    id: str
    features: Dict[str, float]


class PredictReq(BaseModel):
    events: List[Item]
    include_shap: bool = True


@router.get("/health")
def health():
    return {"status": "ok", "models": ["IsolationForest", "RandomForest", "SHAP TreeExplainer"], "features": FEATURES}


@router.post("/predict")
def predict(req: PredictReq):
    if not req.events:
        return {"results": []}
    if len(req.events) > 1000:
        raise HTTPException(400, "Max 1000 events per request")
    b = STATE["bundle"]
    X = to_matrix([e.features for e in req.events])
    scores, flags = anomaly_scores(b, X)
    classes, idx, proba = classify(b, X)
    shap_out = explain(b["rf"], X, idx) if req.include_shap else [None] * len(X)
    results = []
    for i, e in enumerate(req.events):
        results.append({"id": e.id, "anomaly_score": round(float(scores[i]), 4), "is_anomaly": bool(flags[i]),
                        "predicted_class": str(classes[idx[i]]), "confidence": round(float(proba[i][idx[i]]), 4),
                        "probabilities": {str(c): round(float(p), 4) for c, p in zip(classes, proba[i])}, "shap": shap_out[i]})
    return {"results": results}


@router.get("/metrics")
def metrics():
    return STATE["metrics"]


@router.get("/feature-importance")
def importance():
    return STATE["metrics"]["random_forest"]["feature_importance"]
