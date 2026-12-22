# NullResult — The Anti-Paper Engine

> **Turn failed experiments into verified, citable, searchable science.**  
> Built for **SLAY HACKS 2026** | Open-Ended AI Track

Science suffers from **publication bias**: only positive results get published, while thousands of dead-end hypotheses, broken ablations, and hidden confounders vanish into abandoned Jupyter notebooks. **NullResult** transforms messy failed experiments into structured, peer-checked, citation-verified **Dead-End Knowledge Graphs** and citable **Null-Result Cards ("Anti-Papers")**.

---

## Key Features (Roadmap)

- **Notebook & Log Autopsy** — Paste/upload `.ipynb`, stack traces, or lab notes.
- **Dual-Model AI Autopsy + Reviewer #2** — Structured extraction (`Gemini 3.8 Flash`) cross-examined by an adversarial critic (`Groq`) to separate *true scientific dead-ends* from simple bugs or data leakage.
- **Real Academic Verification** — Live queries against **OpenAlex**, **arXiv**, and **Semantic Scholar** (zero hallucinated DOIs!).
- **Interactive Dead-End Knowledge Graph** — Explore `Hypothesis → Method → Failure Condition → Hidden Confounder → Verified Papers → Safe Pivot` with React Flow.
- **Pre-Flight Collision Checker** — Test an experiment idea *before* burning GPU hours to check if someone already hit the same dead-end.
- **Citable Null-Result Card ("Anti-Paper")** — BibTeX, LaTeX, Markdown, SHA-256 Reproducibility Fingerprint, and Print-to-PDF export.
- **Adaption Labs Pipeline** — Export anonymized JSONL records ready for `pip install adaption` (Adaptive Data Forge & custom model tuning).

---

## Tech Stack (100% Free Tier, Latest)

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5 |
| Styling & UI | Tailwind CSS v4, Lucide Icons |
| Graph Visualization | React Flow (`@xyflow/react`) |
| Validation | Zod |
| AI Extraction | Google AI Studio (`@google/genai` — Gemini Flash) |
| Adversarial Critic | Groq (`groq-sdk` — Qwen / GPT-OSS) |
| Academic APIs | OpenAlex, arXiv, Semantic Scholar |
| Dataset Optimization | Adaption Labs (`adaption` Python SDK) |
| Optional Database | Supabase (Postgres + `pgvector`) |
| Hosting | Vercel |

---

## Getting Started (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (optional — Demo Mode works out of the box!)
cp .env.example .env.local

# 3. Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```text
nullresult/
├── .env.example              # Safe environment variable template
├── .gitignore                # Protects secrets, node_modules, build artifacts
├── LICENSE                   # MIT open-source license
├── next.config.ts            # Next.js 16 + Turbopack config
├── src/
│   ├── app/                  # App Router pages & API route handlers
│   │   ├── globals.css       # Tailwind v4 design tokens & scientific lab theme
│   │   ├── layout.tsx        # Root layout, fonts, metadata, navbar & footer
│   │   └── page.tsx          # Hero landing page & live preview
│   ├── components/
│   │   ├── layout/           # Navbar, Footer, shared chrome
│   │   └── ui/               # Reusable primitive UI components (added per phase)
│   ├── lib/
│   │   ├── constants.ts      # Brand metadata, nav links, semantic color legend
│   │   ├── env.ts            # Safe server/client environment reader
│   │   └── utils.ts          # Class-name helper & formatting utilities
│   ├── types/                # Domain TypeScript types & Zod schemas (Phase 2)
│   └── data/                 # Realistic pre-seeded failed experiments (Phase 2)
└── scripts/                  # Adaption Labs dataset pipeline scripts (Phase 6)
```

---

## License

MIT — see [LICENSE](./LICENSE).
