# JAUNDICE CARE AI

**AI-Based Jaundice Risk Prediction & Mortality Analysis with Intelligent Patient Monitoring**

A clinical decision-support and research prototype built for **Adult Jaundice (75% primary focus)** and **Neonatal Jaundice (25% secondary focus)** with strictly separate clinical records, dashboards, and machine learning endpoints.

> **Medical Disclaimer:** This software is an academic and clinical research prototype. It is **not** an autonomous diagnostic tool. Demo predictions must never be used to guide real patient care. Mortality statistics reflect recorded historical outcomes only and do not establish causation.

---

## Modules Included

| Area | Modules |
|---|---|
| **Overview** | Live Main Dashboard (All / Real / Demo cohort toggle, Recharts visualizations, recent assessments) |
| **Adult Jaundice (Primary)** | Patient Registry CRUD, Full LFT/Renal/CBC Panel with reference flags, Separate Adult AI Prediction, Progress Tracker, Adult Mortality Analysis |
| **Neonatal Jaundice (Secondary)** | Newborn Registration (auto age-in-hours), TSB/TcB Monitoring + Phototherapy Log, Separate Neonatal AI Prediction, Neonatal Mortality Analysis |
| **Intelligence Center** | Explainable AI (SHAP / labeled Demo Rule Weights), **Smart Report Scanner (Browser OCR via Tesseract.js + human verification)**, Missing Test Identifier, Smart Clinical Comparison, AI Health Timeline, Emergency Priority Board |
| **Patient Care** | Printable A4 Patient Health Passport, Treatment Management, Follow-up Assistant |
| **Research & System** | Anonymized Research Analytics (zero PII + Pearson correlation matrix + CSV export), PDF Report Generator (jsPDF), Notifications Center, Admin User/Hospital/Audit Logs, Settings (FastAPI health check) |
| **Accessibility** | English, Tamil (`தமிழ்`), and Hindi (`हिन्दी`) switcher |

---

## 1. Run in VS Code (Frontend — works immediately)

Open this folder in VS Code (`File → Open Folder… → jaundice-care-ai`), then open the integrated terminal (`Ctrl + ~`):

```bash
npm install
npm run dev
```

Open the URL printed in terminal (usually `http://localhost:5173`).

**Demo Sign-In Accounts** (password for all: `demo`):
- **Doctor:** `doctor@jaundicecare.org`
- **Nurse:** `nurse@jaundicecare.org`
- **Administrator:** `admin@jaundicecare.org`
- **Research Analyst (Anonymized access only):** `analyst@jaundicecare.org`

---

## 2. Optional: Run the Python FastAPI ML Backend (Live ML + SHAP)

In a **second** VS Code terminal:

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\activate
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python train_models.py
uvicorn main:app --reload --port 8000
```

Then inside the app go to **Settings → Python FastAPI ML Backend Connection → Save & Test Connection**. Once connected, Adult & Neonatal predictions automatically switch from **Demo Rule Preview** to **Live FastAPI ML + SHAP**.

To train on your own validated clinical CSV datasets:
```bash
python train_models.py --adult-csv path/to/adult.csv --neonatal-csv path/to/neonatal.csv
```

---

## 3. Optional: Connect Supabase Cloud Database

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `supabase/schema.sql`.
3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Restart `npm run dev`.

---

## 4. Upload to GitHub from VS Code

In the VS Code terminal (inside `jaundice-care-ai/`):

```bash
git init
git add .
git commit -m "Initial commit: Jaundice Care AI full-stack platform"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/jaundice-care-ai.git
git push -u origin main
```

`.gitignore` already excludes `node_modules/`, `dist/`, `.env`, Python `.venv/`, and generated `.joblib` binaries so your repository stays clean and safe.
