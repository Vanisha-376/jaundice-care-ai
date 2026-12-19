"""
JAUNDICE CARE AI — FastAPI Machine Learning Server
Serves separate Adult and Neonatal jaundice risk endpoints + SHAP attributions.

Run locally:
  cd backend
  python -m venv .venv
  .venv\\Scripts\\activate
  pip install -r requirements.txt
  python train_models.py
  uvicorn main:app --reload --port 8000
"""
import json
from pathlib import Path
from typing import Dict, List, Optional

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

try:
    import shap
    HAS_SHAP = True
except ImportError:
    HAS_SHAP = False

MODEL_DIR = Path(__file__).parent / "models"
LABELS = ["low", "moderate", "high", "critical"]

app = FastAPI(
    title="Jaundice Care AI — ML Prediction API",
    version="1.0.0",
    description="Separate Adult (75%) and Neonatal (25%) jaundice risk models with SHAP explainability.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def load_bundle(name: str):
    model_path = MODEL_DIR / f"{name}_model.joblib"
    meta_path = MODEL_DIR / f"{name}_metadata.json"
    if not model_path.exists() or not meta_path.exists():
        return None, None
    return joblib.load(model_path), json.loads(meta_path.read_text())


adult_model, adult_meta = load_bundle("adult")
neo_model, neo_meta = load_bundle("neonatal")


class AdultPayload(BaseModel):
    age: float
    total_bilirubin: float
    direct_bilirubin: float
    alt: float
    ast: float
    alp: float
    ggt: float
    albumin: float
    inr: float
    creatinine: float
    symptom_count: float = 0
    has_liver_history: float = 0
    alcohol_history: float = 0


class NeonatalPayload(BaseModel):
    age_hours: float
    gestational_age_weeks: float
    birth_weight_g: float
    current_weight_g: float
    tsb_mg_dl: float
    direct_bilirubin: float
    feeding_frequency_per_day: float
    blood_incompatibility: float = 0
    dehydration_signs: float = 0
    infection_signs: float = 0


def compute_attributions(model, df: pd.DataFrame, pred_idx: int) -> List[Dict]:
    features = list(df.columns)
    values = df.iloc[0].to_dict()
    if HAS_SHAP and hasattr(model, "feature_importances_"):
        try:
            explainer = shap.TreeExplainer(model)
            sv = explainer.shap_values(df)
            if isinstance(sv, list):
                row_vals = sv[pred_idx][0]
            elif len(np.array(sv).shape) == 3:
                row_vals = sv[0, :, pred_idx]
            else:
                row_vals = sv[0]
            items = []
            for f, s in zip(features, row_vals):
                items.append({
                    "feature": f,
                    "value": round(float(values[f]), 2),
                    "impact": round(float(s), 4),
                    "direction": "increases_risk" if s >= 0 else "reduces_risk",
                    "method": "SHAP TreeExplainer",
                })
            return sorted(items, key=lambda x: abs(x["impact"]), reverse=True)[:8]
        except Exception:
            pass

    importances = getattr(model, "feature_importances_", None)
    if importances is None:
        return []
    return sorted(
        [
            {
                "feature": f,
                "value": round(float(values[f]), 2),
                "impact": round(float(imp), 4),
                "direction": "increases_risk",
                "method": "Global Feature Importance",
            }
            for f, imp in zip(features, importances)
        ],
        key=lambda x: abs(x["impact"]),
        reverse=True,
    )[:8]


def clinical_steps(pop: str, risk: str) -> str:
    if pop == "adult":
        return {
            "low": "Routine hepatology follow-up and repeat LFT if symptoms persist.",
            "moderate": "Physician review recommended within 24–48 hours; evaluate underlying etiology (viral, biliary, medication).",
            "high": "Urgent specialist consultation; consider imaging (abdominal ultrasound) and serial LFT/INR monitoring.",
            "critical": "Immediate emergency clinical evaluation required. Assess for acute liver failure, sepsis, or biliary obstruction.",
        }[risk]
    return {
        "low": "Continue routine feeding support and scheduled bilirubin monitoring per age-in-hours protocol.",
        "moderate": "Close neonatal repeat TSB/TcB monitoring; review feeding adequacy and hydration status.",
        "high": "Prompt neonatologist review; evaluate need for phototherapy per gestational-age and hour-specific nomogram.",
        "critical": "Urgent NICU escalation required. Evaluate immediate intensive phototherapy or specialist intervention.",
    }[risk]


@app.get("/health")
def health():
    return {
        "status": "ok",
        "adult_model_loaded": adult_model is not None,
        "neonatal_model_loaded": neo_model is not None,
        "shap_available": HAS_SHAP,
    }


@app.get("/api/v1/models/metadata")
def models_metadata():
    return {"adult": adult_meta, "neonatal": neo_meta}


@app.post("/api/v1/predict/adult")
def predict_adult(payload: AdultPayload):
    if adult_model is None or adult_meta is None:
        raise HTTPException(
            status_code=503,
            detail="Adult ML model not found. Run `python train_models.py` first.",
        )
    df = pd.DataFrame([payload.model_dump()])[adult_meta["features"]]
    probs = adult_model.predict_proba(df)[0]
    pred_idx = int(np.argmax(probs))
    risk = LABELS[pred_idx]
    score = round(float(np.dot(probs, [12, 38, 70, 95])), 1)
    confidence = round(float(probs[pred_idx]) * 100, 1)

    flags = []
    if payload.total_bilirubin > 1.2:
        flags.append(f"Total Bilirubin elevated ({payload.total_bilirubin} mg/dL)")
    if payload.inr > 1.2:
        flags.append(f"INR elevated ({payload.inr})")
    if payload.albumin < 3.5:
        flags.append(f"Albumin low ({payload.albumin} g/dL)")
    if payload.alt > 40:
        flags.append(f"ALT elevated ({payload.alt} U/L)")

    return {
        "model_mode": "fastapi_ml",
        "model_version": f"{adult_meta['selected_algorithm']} {adult_meta['version']}",
        "is_synthetic_training_data": adult_meta.get("is_synthetic_training_data", True),
        "risk_category": risk,
        "risk_score": score,
        "confidence": confidence,
        "contributing_factors": compute_attributions(adult_model, df, pred_idx),
        "abnormal_flags": flags,
        "clinical_next_steps": clinical_steps("adult", risk),
        "metrics": adult_meta["metrics"],
    }


@app.post("/api/v1/predict/neonatal")
def predict_neonatal(payload: NeonatalPayload):
    if neo_model is None or neo_meta is None:
        raise HTTPException(
            status_code=503,
            detail="Neonatal ML model not found. Run `python train_models.py` first.",
        )
    df = pd.DataFrame([payload.model_dump()])[neo_meta["features"]]
    probs = neo_model.predict_proba(df)[0]
    pred_idx = int(np.argmax(probs))
    risk = LABELS[pred_idx]
    score = round(float(np.dot(probs, [12, 38, 70, 95])), 1)
    confidence = round(float(probs[pred_idx]) * 100, 1)

    flags = []
    if payload.tsb_mg_dl >= 15:
        flags.append(f"High TSB ({payload.tsb_mg_dl} mg/dL at {payload.age_hours}h)")
    if payload.blood_incompatibility:
        flags.append("Blood group incompatibility noted")
    if payload.dehydration_signs:
        flags.append("Dehydration signs reported")
    if payload.infection_signs:
        flags.append("Infection signs reported")

    return {
        "model_mode": "fastapi_ml",
        "model_version": f"{neo_meta['selected_algorithm']} {neo_meta['version']}",
        "is_synthetic_training_data": neo_meta.get("is_synthetic_training_data", True),
        "risk_category": risk,
        "risk_score": score,
        "confidence": confidence,
        "contributing_factors": compute_attributions(neo_model, df, pred_idx),
        "abnormal_flags": flags,
        "clinical_next_steps": clinical_steps("neonatal", risk),
        "metrics": neo_meta["metrics"],
    }
