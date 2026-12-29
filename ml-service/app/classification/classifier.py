"""Random Forest classification (MEMBER 2)."""


def classify(bundle, X):
    rf = bundle["rf"]
    proba = rf.predict_proba(X)
    return rf.classes_, proba.argmax(axis=1), proba
