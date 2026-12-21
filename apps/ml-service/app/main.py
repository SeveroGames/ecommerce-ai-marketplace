from fastapi import FastAPI
from pydantic import BaseModel
import redis
import json
import os
import numpy as np

app = FastAPI(title="Ecommerce AI ML Service", version="1.0.0")

REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379/0")
r = redis.from_url(REDIS_URL, decode_responses=True)

# Modelo ligero opcional: en t3.micro usamos vectorización determinística de fallback si no hay RAM suficiente
USE_TRANSFORMERS = os.getenv("USE_TRANSFORMERS", "false").lower() == "true"
model = None
if USE_TRANSFORMERS:
    from sentence_transformers import SentenceTransformer
    model = SentenceTransformer("all-MiniLM-L6-v2")


class EmbedRequest(BaseModel):
    text: str


class RecommendRequest(BaseModel):
    product_id: str
    candidates: list[dict]  # [{"id": "...", "title": "...", "tags": [...]}]
    top_k: int = 4


def compute_embedding(text: str) -> list[float]:
    if model is not None:
        return model.encode(text).tolist()
    # Fallback ligero (384 dims) para mantener bajo consumo de RAM en t3.micro
    rng = np.random.default_rng(abs(hash(text)) % (2**32))
    vec = rng.normal(0, 1, 384)
    vec = vec / np.linalg.norm(vec)
    return vec.tolist()


@app.get("/health")
def health():
    redis_ok = False
    try:
        redis_ok = bool(r.ping())
    except Exception:
        pass
    return {"status": "ok", "redis": redis_ok, "transformers_loaded": model is not None}


@app.post("/embed")
def embed(req: EmbedRequest):
    cache_key = f"embed:{hash(req.text)}"
    cached = r.get(cache_key)
    if cached:
        return {"embedding": json.loads(cached), "cached": True}

    vec = compute_embedding(req.text)
    r.setex(cache_key, 3600, json.dumps(vec))
    return {"embedding": vec, "cached": False}


@app.post("/recommend")
def recommend(req: RecommendRequest):
    target_vec = np.array(compute_embedding(req.product_id))
    scored = []
    for item in req.candidates:
        if item.get("id") == req.product_id:
            continue
        text = f"{item.get('title', '')} {' '.join(item.get('tags', []))}"
        cand_vec = np.array(compute_embedding(text))
        score = float(np.dot(target_vec, cand_vec))
        scored.append({"id": item["id"], "score": round(score, 4)})

    scored.sort(key=lambda x: x["score"], reverse=True)
    return {"product_id": req.product_id, "recommendations": scored[: req.top_k]}
