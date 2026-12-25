<p align="center">
  <img src="./public/thumbnail.jpg" alt="NullResult — The Anti-Paper Engine" width="100%" />
</p>

# NullResult — The Anti-Paper Engine

> **Turn failed experiments into verified, citable, searchable science.**  
> Built for **SLAY HACKS 2026** | Global AI Hackathon (Open-Ended AI)

Scientific journals suffer from severe **publication bias**: positive results get published while thousands of dead-end hypotheses, broken ablations, and hidden confounders vanish into abandoned notebooks. **NullResult** transforms messy `.ipynb` Jupyter notebooks, training logs, and lab notes into **peer-reviewed, citation-verified Dead-End Knowledge Graphs** and citable **Null-Result Cards ("Anti-Papers")**.

---

## Core Modules

| Route | Module | What It Does |
|---|---|---|
| `/` | Overview | Product vision, sample Anti-Paper preview, semantic signal legend, and 4-step architecture |
| `/autopsy` | **Autopsy Studio** | Drag-drop `.ipynb` / `.log` / `.md` → SHA-256 fingerprint → **Gemini** failure anatomy → **Groq Reviewer #2** adversarial audit → **Live OpenAlex / arXiv / Semantic Scholar** verification |
| `/graph` | **Dead-End Knowledge Graph** | Interactive React Flow DAG connecting `Hypothesis → Dead-End → Confounder → Verified Papers → Safe Pivot` (Single Experiment & Global Dead-End Map + Inspector Drawer + `?record=` deep-links) |
| `/preflight` | **Pre-Flight Collision Checker** | Paste a *planned* experiment idea before burning GPU hours → computes collision risk (0–100), matches known dead-ends (with Rigor score & verdict), and suggests `<1 hr` sanity checks & Safe Pivots |
| `/library` | **Anti-Paper Library** | Searchable archive with Citable Anti-Paper modal (**BibTeX**, **Markdown**, **Print-to-PDF**), **Supabase Postgres** cloud sync, and **Adaption Labs CSV / JSONL** export |

---

## Tech Stack

- **Frontend:** Next.js 16.5 (App Router, Turbopack), React 19.3, TypeScript 5, Tailwind CSS v4, Lucide Icons
- **Knowledge Graph:** React Flow (`@xyflow/react` v13)
- **Validation & Integrity:** Zod v4 + Web Crypto SHA-256 reproducibility fingerprints
- **Dual-Model AI Engine:** Google Gemini (`@google/genai`) + Groq adversarial critic (`groq-sdk`, `qwen/qwen3.8-27b`)
- **Live Citation Verification:** OpenAlex API (Polite Pool), arXiv Atom API, Semantic Scholar Graph API — **0 LLM-invented DOIs**
- **Sponsor Integration:** **Adaption Labs** (`scripts/adaption_forge.py` via `pip install adaption`)
- **Cloud Database:** Supabase PostgreSQL (`supabase/schema.sql`) supporting latest Publishable Keys (`sb_publishable_...`)
- **Deployment:** Vercel

---

## Quick Start (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. Copy env template & fill your API keys
cp .env.example .env.local

# 3. (Optional) Run supabase/schema.sql inside Supabase SQL Editor

# 4. Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Adaption Labs Live Dataset

A live structured dataset exported from NullResult is uploaded on **Adaption Labs**:
- **Dataset:** `nullresult_adaption_dataset.csv`
- **Dataset ID:** `82e1ddc9-064e-4335-b874-01fb35cdd56d`

<p align="center">
  <img src="./public/adaption-dataset.png" alt="NullResult live dataset on Adaption Labs" width="100%" />
</p>

### Adaption Labs Auto-Generated Audit Analytics

| Rigor vs. Severity by Audit | Methodological Concerns Matrix |
| :---: | :---: |
| ![Experimental rigor and problem severity by audit](./public/adaption-charts/rigor-severity.png) | ![Methodological concerns identified across five audits](./public/adaption-charts/concerns-heatmap.jpg) |

| Diagnoses by Application Area | Recommended Safe Pivots by Verdict |
| :---: | :---: |
| ![Audit diagnoses across application areas](./public/adaption-charts/diagnoses-by-domain.png) | ![Recommended actions by audit diagnosis](./public/adaption-charts/actions-by-diagnosis.png) |

To reproduce or append new records:

1. Open `/library` and click **Adaption CSV**.
2. Save the file as `scripts/nullresult_adaption_dataset.csv`.
3. Install the official SDK and run:

```bash
pip install adaption
export ADAPTION_API_KEY="your_key_here"
python scripts/adaption_forge.py
```

---

## Environment Variables

See [`.env.example`](./.env.example). **Never commit `.env.local`.**

- `GEMINI_API_KEY`, `GEMINI_MODEL`
- `GROQ_API_KEY`, `GROQ_MODEL`
- `OPENALEX_CONTACT_EMAIL`
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `ADAPTION_API_KEY`
- `NEXT_PUBLIC_APP_URL`

---

## License

MIT — see [LICENSE](./LICENSE).
