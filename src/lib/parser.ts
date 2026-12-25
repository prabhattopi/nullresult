import type { ParsedArtifact, SourceType } from "@/types/nullresult";
import { computeSha256 } from "@/lib/fingerprint";

interface NotebookOutput {
  output_type?: string;
  name?: string;
  text?: string | string[];
  ename?: string;
  evalue?: string;
  traceback?: string[];
  data?: Record<string, string | string[]>;
}

interface NotebookCell {
  cell_type?: string;
  source?: string | string[];
  outputs?: NotebookOutput[];
}

interface NotebookJson {
  cells?: NotebookCell[];
  metadata?: {
    kernelspec?: { display_name?: string; language?: string };
  };
}

const ANSI_ESCAPE_REGEX = /\x1b\[[0-9;]*m/g;
const MAX_TRANSCRIPT_CHARS = 12_000;

const ERROR_PATTERNS = [
  /traceback \(most recent call last\)/i,
  /\b(runtimeerror|valueerror|typeerror|keyerror|indexerror|attributeerror|assertionerror|importerror|modulenotfounderror|zerodivisionerror|overflowerror|memoryerror)\b/i,
  /cuda out of memory/i,
  /\bnan\b|\binf\b|diverg(ed|ence|ing)/i,
  /collaps(e|ed|ing)|overfit(ting|ted)?|failed|exception|abort(ed)?/i,
];

const METRIC_REGEX =
  /\b(?:val_loss|train_loss|loss|macro[-_\s]?f1|f1|accuracy|acc|auroc|auc|rmse|mae|mape|bleu|rouge|p[-_\s]?value|epoch|lr|learning_rate|r2)\s*[:=→\->]+\s*[-+]?\d*\.?\d+(?:e[-+]?\d+)?(?:\s*(?:→|->|to)\s*[-+]?\d*\.?\d+)?%?/gi;

const KNOWN_LIBRARIES = [
  "torch",
  "pytorch",
  "tensorflow",
  "keras",
  "transformers",
  "peft",
  "lora",
  "dora",
  "accelerate",
  "datasets",
  "langchain",
  "llamaindex",
  "faiss",
  "chromadb",
  "pgvector",
  "sklearn",
  "scikit-learn",
  "xgboost",
  "lightgbm",
  "statsmodels",
  "arima",
  "pandas",
  "numpy",
  "scipy",
  "cv2",
  "timm",
  "diffusers",
  "bitsandbytes",
];

function joinLines(value: string | string[] | undefined): string {
  if (!value) return "";
  return Array.isArray(value) ? value.join("") : value;
}

function stripAnsi(value: string): string {
  return value.replace(ANSI_ESCAPE_REGEX, "");
}

function detectLibraries(text: string): string[] {
  const lower = text.toLowerCase();
  return KNOWN_LIBRARIES.filter((lib) => {
    const escaped = lib.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(lower);
  });
}

function extractErrors(text: string): string[] {
  const hits: string[] = [];
  const seen = new Set<string>();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = stripAnsi(rawLine).trim();
    if (!line || line.length > 220) continue;
    if (ERROR_PATTERNS.some((pattern) => pattern.test(line))) {
      const normalized = line.toLowerCase();
      if (!seen.has(normalized)) {
        seen.add(normalized);
        hits.push(line);
      }
    }
    if (hits.length >= 10) break;
  }

  return hits;
}

function extractMetrics(text: string): string[] {
  const matches = stripAnsi(text).match(METRIC_REGEX) ?? [];
  const unique: string[] = [];
  const seen = new Set<string>();

  for (const match of matches) {
    const cleaned = match.replace(/\s+/g, " ").trim();
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(cleaned);
    }
    if (unique.length >= 12) break;
  }

  return unique;
}

function detectSourceType(raw: string, fileName: string | null): SourceType {
  const lowerName = fileName?.toLowerCase() ?? "";
  if (lowerName.endsWith(".ipynb")) return "ipynb";

  const trimmed = raw.trim();
  if (trimmed.startsWith("{") && trimmed.includes('"cells"')) {
    try {
      const parsed = JSON.parse(trimmed) as NotebookJson;
      if (Array.isArray(parsed.cells)) return "ipynb";
    } catch {
      // Fall through to log/notes detection
    }
  }

  if (
    lowerName.endsWith(".log") ||
    /traceback|\[epoch|\berror:|\bwarning:|loss\s*[:=]/i.test(raw)
  ) {
    return "log";
  }

  return "notes";
}

function parseNotebook(raw: string): {
  transcript: string;
  cellCount: number;
  errorCellCount: number;
  warnings: string[];
} {
  const warnings: string[] = [];
  let parsed: NotebookJson;

  try {
    parsed = JSON.parse(raw) as NotebookJson;
  } catch {
    warnings.push(
      "File looked like JSON/ipynb but failed to parse; treating as plain text."
    );
    return {
      transcript: stripAnsi(raw),
      cellCount: 0,
      errorCellCount: 0,
      warnings,
    };
  }

  const cells = Array.isArray(parsed.cells) ? parsed.cells : [];
  if (cells.length === 0) {
    warnings.push("Notebook contains zero cells.");
  }

  const blocks: string[] = [];
  if (parsed.metadata?.kernelspec?.display_name) {
    blocks.push(
      `[KERNEL]: ${parsed.metadata.kernelspec.display_name} (${parsed.metadata.kernelspec.language ?? "unknown"})`
    );
  }

  let errorCellCount = 0;

  cells.forEach((cell, index) => {
    const type = cell.cell_type ?? "unknown";
    const source = stripAnsi(joinLines(cell.source)).trim();

    if (source) {
      blocks.push(`\n--- CELL ${index + 1} (${type.toUpperCase()}) ---\n${source}`);
    }

    if (Array.isArray(cell.outputs) && cell.outputs.length > 0) {
      let cellHasError = false;
      for (const output of cell.outputs) {
        if (output.output_type === "error") {
          cellHasError = true;
          const header = `${output.ename ?? "Error"}: ${output.evalue ?? ""}`.trim();
          const trace = stripAnsi(joinLines(output.traceback)).trim();
          blocks.push(`[ERROR OUTPUT]\n${header}\n${trace}`);
        } else if (output.output_type === "stream") {
          const text = stripAnsi(joinLines(output.text)).trim();
          if (text) blocks.push(`[STREAM ${output.name ?? "stdout"}]\n${text}`);
        } else if (output.data?.["text/plain"]) {
          const text = stripAnsi(joinLines(output.data["text/plain"])).trim();
          if (text) blocks.push(`[RESULT]\n${text}`);
        }
      }
      if (cellHasError) errorCellCount += 1;
    }
  });

  return {
    transcript: blocks.join("\n").trim(),
    cellCount: cells.length,
    errorCellCount,
    warnings,
  };
}

/**
 * Normalizes any failed experiment artifact (.ipynb, .log, raw notes) into a
 * structured, token-budgeted forensic transcript plus a real SHA-256 fingerprint.
 */
export async function parseExperimentArtifact(
  rawInput: string,
  fileName: string | null = null
): Promise<ParsedArtifact> {
  const sourceType = detectSourceType(rawInput, fileName);
  const warnings: string[] = [];

  let cellCount = 0;
  let errorCellCount = 0;
  let fullTranscript = stripAnsi(rawInput).trim();

  if (sourceType === "ipynb") {
    const nb = parseNotebook(rawInput);
    fullTranscript = nb.transcript;
    cellCount = nb.cellCount;
    errorCellCount = nb.errorCellCount;
    warnings.push(...nb.warnings);
  }

  let cleanTranscript = fullTranscript;
  if (cleanTranscript.length > MAX_TRANSCRIPT_CHARS) {
    // Keep head (hypothesis/setup) + tail (final failure/traceback) for best AI context.
    const head = cleanTranscript.slice(0, 5_500);
    const tail = cleanTranscript.slice(-6_000);
    cleanTranscript = `${head}\n\n... [TRUNCATED ${fullTranscript.length - 11_500} MIDDLE CHARS TO FIT FREE LLM TOKEN BUDGET] ...\n\n${tail}`;
    warnings.push(
      `Artifact exceeded ${MAX_TRANSCRIPT_CHARS.toLocaleString()} chars; preserved setup header + failure tail.`
    );
  }

  const sha256 = await computeSha256(rawInput);

  return {
    sourceType,
    fileName,
    cellCount,
    errorCellCount,
    lineCount: rawInput ? rawInput.split(/\r?\n/).length : 0,
    rawChars: rawInput.length,
    cleanChars: cleanTranscript.length,
    detectedErrors: extractErrors(fullTranscript),
    detectedMetrics: extractMetrics(fullTranscript),
    detectedLibraries: detectLibraries(fullTranscript),
    cleanTranscript,
    sha256,
    warnings,
  };
}
