"""
JAUNDICE CARE AI — Reproducible Model Training Pipeline (Adult & Neonatal)
Compares Random Forest, XGBoost, Logistic Regression, and Decision Tree.

NOTE: This script generates clearly labeled synthetic demonstration datasets
when no CSV path is supplied. Replace with validated, IRB-approved clinical
datasets before any real-world deployment.

Usage:
  python train_models.py
  python train_models.py --adult-csv path/to/adult.csv --neonatal-csv path/to/neonatal.csv
"""
import argparse
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, precision_score, recall_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

try:
    from xgboost import XGBClassifier
    HAS_XGB = True
except ImportError:
    HAS_XGB = False

MODEL_DIR = Path(__file__).parent / "models"
MODEL_DIR.mkdir(exist_ok=True)

ADULT_FEATURES = [
    "age",
    "total_bilirubin",
    "direct_bilirubin",
    "alt",
    "ast",
    "alp",
    "ggt",
    "albumin",
    "inr",
    "creatinine",
    "symptom_count",
    "has_liver_history",
    "alcohol_history",
]

NEONATAL_FEATURES = [
    "age_hours",
    "gestational_age_weeks",
    "birth_weight_g",
    "current_weight_g",
    "tsb_mg_dl",
    "direct_bilirubin",
    "feeding_frequency_per_day",
    "blood_incompatibility",
    "dehydration_signs",
    "infection_signs",
]


def make_synthetic_adult(n: int = 1200, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    age = rng.integers(18, 86, n)
    tb = np.clip(rng.lognormal(mean=1.4, sigma=0.85, size=n), 0.3, 28.0)
    db = np.clip(tb * rng.uniform(0.18, 0.72, n), 0.1, 20.0)
    alt = np.clip(rng.lognormal(mean=4.1, sigma=0.9, size=n), 10, 1400)
    ast = np.clip(rng.lognormal(mean=4.0, sigma=0.85, size=n), 10, 1200)
    alp = np.clip(rng.lognormal(mean=5.0, sigma=0.55, size=n), 40, 1200)
    ggt = np.clip(rng.lognormal(mean=4.4, sigma=0.8, size=n), 12, 950)
    albumin = np.clip(rng.normal(3.6, 0.65, n), 1.6, 5.2)
    inr = np.clip(rng.lognormal(mean=0.22, sigma=0.35, size=n), 0.85, 4.5)
    creat = np.clip(rng.lognormal(mean=0.05, sigma=0.45, size=n), 0.4, 5.5)
    symptoms = rng.integers(0, 10, n)
    liver_hx = rng.binomial(1, 0.28, n)
    alcohol = rng.binomial(1, 0.32, n)

    severity = (
        (tb - 2.0) * 0.22
        + (inr - 1.1) * 1.45
        + (3.6 - albumin) * 0.95
        + (creat - 1.1) * 0.7
        + (alt / 250.0) * 0.35
        + (age - 45) * 0.015
        + symptoms * 0.12
        + liver_hx * 0.55
        + alcohol * 0.35
        + rng.normal(0, 0.55, n)
    )
    risk = np.digitize(severity, bins=[0.8, 2.3, 4.1])  # 0=low,1=mod,2=high,3=critical

    return pd.DataFrame({
        "age": age,
        "total_bilirubin": tb,
        "direct_bilirubin": db,
        "alt": alt,
        "ast": ast,
        "alp": alp,
        "ggt": ggt,
        "albumin": albumin,
        "inr": inr,
        "creatinine": creat,
        "symptom_count": symptoms,
        "has_liver_history": liver_hx,
        "alcohol_history": alcohol,
        "risk_class": risk,
    })


def make_synthetic_neonatal(n: int = 800, seed: int = 7) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    age_h = np.clip(rng.uniform(8, 168, n), 6, 192)
    ga = np.clip(rng.normal(38.0, 2.1, n), 30, 42)
    bw = np.clip(rng.normal(2950, 560, n), 1200, 4600)
    cw = np.clip(bw * rng.uniform(0.86, 1.04, n), 1100, 4700)
    tsb = np.clip(rng.normal(11.5, 4.8, n), 1.5, 27.0)
    db = np.clip(tsb * rng.uniform(0.05, 0.25, n), 0.1, 6.0)
    feed = rng.integers(4, 13, n)
    incompat = rng.binomial(1, 0.24, n)
    dehyd = rng.binomial(1, 0.18, n)
    inf = rng.binomial(1, 0.12, n)

    # Approximate hour & gestational-age dependent risk signal
    ref_curve = np.minimum(18.0, 5.0 + age_h * 0.11) - np.maximum(0, (38 - ga) * 0.9)
    severity = (
        (tsb - ref_curve) * 0.45
        + incompat * 1.1
        + dehyd * 0.85
        + inf * 1.25
        + (bw < 2500).astype(float) * 0.65
        + (feed < 7).astype(float) * 0.5
        + rng.normal(0, 0.45, n)
    )
    risk = np.digitize(severity, bins=[-0.4, 1.1, 2.6])

    return pd.DataFrame({
        "age_hours": age_h,
        "gestational_age_weeks": ga,
        "birth_weight_g": bw,
        "current_weight_g": cw,
        "tsb_mg_dl": tsb,
        "direct_bilirubin": db,
        "feeding_frequency_per_day": feed,
        "blood_incompatibility": incompat,
        "dehydration_signs": dehyd,
        "infection_signs": inf,
        "risk_class": risk,
    })


def evaluate_and_save(df: pd.DataFrame, features: list[str], name: str, is_synthetic: bool):
    X = df[features]
    y = df["risk_class"]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    candidates = {
        "Random Forest": RandomForestClassifier(n_estimators=220, max_depth=9, random_state=42),
        "Logistic Regression": Pipeline([
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(max_iter=1500)),
        ]),
        "Decision Tree": DecisionTreeClassifier(max_depth=6, random_state=42),
    }
    if HAS_XGB:
        candidates["XGBoost"] = XGBClassifier(
            n_estimators=180,
            max_depth=4,
            learning_rate=0.07,
            eval_metric="mlogloss",
            random_state=42,
        )

    best_name, best_model, best_f1 = None, None, -1.0
    comparison = {}

    for algo, model in candidates.items():
        model.fit(X_train, y_train)
        preds = model.predict(X_test)
        probs = model.predict_proba(X_test)
        f1 = float(f1_score(y_test, preds, average="weighted"))
        prec = float(precision_score(y_test, preds, average="weighted", zero_division=0))
        rec = float(recall_score(y_test, preds, average="weighted", zero_division=0))
        auc = float(roc_auc_score(y_test, probs, multi_class="ovr", average="weighted"))
        comparison[algo] = {
            "f1_weighted": round(f1, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "roc_auc_ovr": round(auc, 4),
        }
        if f1 > best_f1:
            best_f1, best_name, best_model = f1, algo, model

    joblib.dump(best_model, MODEL_DIR / f"{name}_model.joblib")
    meta = {
        "population": name,
        "selected_algorithm": best_name,
        "version": "1.0.0-synthetic" if is_synthetic else "1.0.0-clinical",
        "is_synthetic_training_data": is_synthetic,
        "features": features,
        "metrics": comparison[best_name],
        "all_candidates": comparison,
        "limitations": (
            "Trained on synthetic demonstration data — NOT clinically validated. "
            "Do not use for real patient care."
            if is_synthetic
            else "Validate externally and recalibrate before clinical decision support."
        ),
    }
    (MODEL_DIR / f"{name}_metadata.json").write_text(json.dumps(meta, indent=2))
    print(f"[{name.upper()}] Selected: {best_name} | Metrics: {comparison[best_name]}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--adult-csv", type=str, default=None)
    parser.add_argument("--neonatal-csv", type=str, default=None)
    args = parser.parse_args()

    if args.adult_csv:
        adult_df = pd.read_csv(args.adult_csv)
        evaluate_and_save(adult_df, ADULT_FEATURES, "adult", is_synthetic=False)
    else:
        evaluate_and_save(make_synthetic_adult(), ADULT_FEATURES, "adult", is_synthetic=True)

    if args.neonatal_csv:
        neo_df = pd.read_csv(args.neonatal_csv)
        evaluate_and_save(neo_df, NEONATAL_FEATURES, "neonatal", is_synthetic=False)
    else:
        evaluate_and_save(make_synthetic_neonatal(), NEONATAL_FEATURES, "neonatal", is_synthetic=True)


if __name__ == "__main__":
    main()
