import json, os, sys, joblib
from fastapi import FastAPI
from app.routes.predict import router, STATE

HERE = os.path.dirname(os.path.abspath(__file__))
MP, MJ = os.path.join(HERE, "models", "models.joblib"), os.path.join(HERE, "models", "metrics.json")

if not (os.path.exists(MP) and os.path.exists(MJ)):      # first start: train automatically
    sys.path.insert(0, os.path.dirname(HERE))
    import train; train.main()

STATE["bundle"] = joblib.load(MP)
STATE["metrics"] = json.load(open(MJ))

app = FastAPI(title="SentinelAI ML Service", version="1.0")
app.include_router(router)
