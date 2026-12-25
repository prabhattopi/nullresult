export interface SampleArtifact {
  id: string;
  label: string;
  domain: string;
  fileName: string;
  description: string;
  content: string;
}

/**
 * Valid Jupyter Notebook (.ipynb JSON) demonstrating LoRA rank-8 collapse
 * on code-mixed Hinglish sarcasm detection.
 */
const HINGLISH_LORA_IPYNB = JSON.stringify(
  {
    metadata: {
      kernelspec: {
        display_name: "Python 3 (PyTorch CUDA)",
        language: "python",
      },
    },
    nbformat: 4,
    nbformat_minor: 5,
    cells: [
      {
        cell_type: "markdown",
        metadata: {},
        source: [
          "# Experiment 14: LoRA r=8 Fine-Tuning on Code-Mixed Hinglish Sarcasm\n",
          "**Hypothesis:** Adding rank-8 LoRA adapters on 1,240 Romanized Hinglish tweets will boost macro-F1 over zero-shot baseline (0.61) without modifying the base tokenizer."
        ],
      },
      {
        cell_type: "code",
        metadata: {},
        source: [
          "import torch\n",
          "from transformers import AutoTokenizer, AutoModelForSequenceClassification\n",
          "from peft import LoraConfig, get_peft_model\n",
          "\n",
          "model_id = 'meta-llama/Llama-3.2-3B-Instruct'\n",
          "lora_cfg = LoraConfig(r=8, lora_alpha=16, target_modules=['q_proj', 'v_proj'], lora_dropout=0.05)\n",
          "lr = 2e-4\n",
          "batch_size = 16\n",
          "epochs = 4\n",
          "# Token fertility check was skipped during preprocessing"
        ],
        outputs: [
          {
            output_type: "stream",
            name: "stdout",
            text: [
              "Train samples: 992 | Val samples: 248 (stratified by sarcasm label)\n",
              "Zero-shot baseline: macro_f1=0.61, val_loss=0.72\n",
              "Epoch 1: train_loss=0.64 val_loss=0.69 macro_f1=0.58\n",
              "Epoch 2: train_loss=0.39 val_loss=0.94 macro_f1=0.47\n",
              "Epoch 3: train_loss=0.18 val_loss=1.31 macro_f1=0.43\n",
              "Mean tokens per Hinglish tweet: 49.4 vs English equivalent: 12.1 (4.08x fragmentation)"
            ],
          },
          {
            output_type: "error",
            ename: "AssertionError",
            evalue: "Macro-F1 collapsed from 0.61 -> 0.43 after epoch 2 (literal English polarity bias).",
            traceback: [
              "Traceback (most recent call last):",
              "  Cell In[2], line 19, in <module>",
              "AssertionError: Model predicted 'positive' on 81% of sarcastic Hinglish phrases ('waah kya service hai')."
            ],
          },
        ],
      },
      {
        cell_type: "markdown",
        metadata: {},
        source: [
          "**Post-mortem note:** Romanized Hindi morphemes shattered into meaningless subwords (`wa`, `ah`, `ky`, `a`), so low-rank adapters memorized surface English cue words instead of pragmatic sarcasm."
        ],
      },
    ],
  },
  null,
  2
);

const XRAY_CNN_LOG = `[EXPERIMENT]: DenseNet-121 Chest X-Ray Pneumonia Screening (Multi-Hospital Audit)
[HYPOTHESIS]: Transfer learning DenseNet-121 on 480 public hospital X-rays achieves AUROC > 0.90 generalizing to unseen clinics.
[SETUP]: framework=torch, timm, sklearn | lr=1e-4 | batch_size=32 | image_size=224 | epochs=18 | optimizer=AdamW

[EPOCH 01] train_loss=0.581 val_loss=0.522 internal_auroc=0.79
[EPOCH 06] train_loss=0.204 val_loss=0.298 internal_auroc=0.94
[EPOCH 12] train_loss=0.061 val_loss=0.312 internal_auroc=0.96
[EXTERNAL CLINIC TEST - Hospital B (n=190)]: external_auroc=0.54, sensitivity=0.41, specificity=0.63

[WARNING]: Grad-CAM saliency maps show 68% activation weight on top-left portable-scanner text markers ('PORTABLE') and black border aspect ratio — NOT lung parenchyma!
[CONFOUNDER]: 79% of pneumonia-positive training images came from Hospital A ICU portable carts; 91% of healthy controls came from Hospital C outpatient PA stands.
[RESULT]: FAILED external generalization. Internal AUROC drop: 0.96 -> 0.54. High risk of silent shortcut overfitting.`;

const LEGAL_RAG_NOTES = `Experiment #09 — Naive Fixed-Token RAG on Commercial Lease Agreements
Hypothesis: Splitting 45-page lease PDFs into fixed 512-token chunks with 64-token overlap and top-k=4 cosine retrieval using FAISS will answer early-termination penalty questions with >90% citation accuracy.

Setup: langchain + faiss + standard recursive character splitter (chunk_size=512, overlap=64).

Observed Failure:
- Exact answer accuracy: 38% (19/50 benchmark legal questions).
- Hallucination/omission rate: 62% of answers missed carve-out exceptions located in Appendix C or "Notwithstanding Section 4.2" cross-references 18 pages away.
- Top-k=4 retrieved definitions and boilerplate headers instead of the nested penalty schedule table.

Root Cause Clue: Fixed token windows severed conditional clauses mid-sentence ("Subject to sub-clause (iii)...") and broke cross-reference dependency chains across sections.
Metrics: retrieval_recall=0.41, citation_accuracy=0.38, p_value=0.002 vs oracle section-linked context.`;

const TIMESERIES_LOG = `[EXPERIMENT]: PatchTST Transformer vs Classical SARIMA on Weekly Campus Grid Load
[HYPOTHESIS]: Self-attention forecasting (PatchTST) will outperform classical statistical baselines on 104 weeks of noisy university electricity demand.
[LIBS]: torch, pandas, numpy, statsmodels, arima
[CONFIG]: context_len=52, pred_len=12, d_model=128, n_heads=8, dropout=0.1, epochs=40, lr=5e-4

[RUN 1 - PatchTST] train_loss=0.14 val_loss=0.89 rmse=184.2 mape=21.4%
[RUN 2 - DLinear]  val_loss=0.52 rmse=132.7 mape=14.1%
[BASELINE - Seasonal ARIMA(1,1,1)(1,1,0,52)] rmse=96.4 mape=9.8%

[ERROR]: PatchTST validation curve diverged sharply after epoch 11 — overfitting to 2024 heatwave outlier spike and academic holiday drops.
[NOTE]: Effective non-overlapping training windows = only 40 samples; Transformer parameter count (412K) vastly exceeded degrees of freedom. No exogenous calendar flags (exam weeks, Diwali/semester break) were supplied.
[VERDICT NOTE]: Dead-end for small-sample univariate campus metering (<300 observations).`;

export const SAMPLE_ARTIFACTS: SampleArtifact[] = [
  {
    id: "hinglish-lora-ipynb",
    label: "LoRA Hinglish Collapse",
    domain: "Low-Resource NLP",
    fileName: "hinglish_lora_r8_failed.ipynb",
    description: "Real .ipynb notebook with stdout metrics & AssertionError traceback.",
    content: HINGLISH_LORA_IPYNB,
  },
  {
    id: "xray-cnn-log",
    label: "X-Ray Shortcut Leakage",
    domain: "Medical Vision",
    fileName: "densenet_external_audit.log",
    description: "AUROC crashes 0.96 → 0.54 on external hospital due to marker leakage.",
    content: XRAY_CNN_LOG,
  },
  {
    id: "legal-rag-notes",
    label: "Naive Legal RAG Failure",
    domain: "Applied LLM / RAG",
    fileName: "legal_rag_notes.md",
    description: "512-token fixed chunking severs cross-referenced lease penalty clauses.",
    content: LEGAL_RAG_NOTES,
  },
  {
    id: "timeseries-log",
    label: "Transformer < ARIMA",
    domain: "Time-Series ML",
    fileName: "patchtst_vs_sarima.log",
    description: "412K-param Transformer loses badly to SARIMA on small campus load data.",
    content: TIMESERIES_LOG,
  },
];
