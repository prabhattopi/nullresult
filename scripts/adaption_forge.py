"""
NullResult x Adaption Labs — Adaptive Data Forge Pipeline
=========================================================
Turns exported NullResult Anti-Papers CSV into a curated training dataset
inside Adaption Labs (using your SLAY HACKS Adaption credits!).

Usage:
    1. Export "Adaption CSV" from http://localhost:3000/library
       and save it as scripts/nullresult_adaption_dataset.csv
    2. Install SDK:
       pip install adaption
    3. Export your key (from .env.local):
       PowerShell: $env:ADAPTION_API_KEY="your_key_here"
    4. Run:
       python scripts/adaption_forge.py
"""

import os
import sys
import time
from pathlib import Path

from adaption import Adaption

CSV_PATH = Path(__file__).parent / "nullresult_adaption_dataset.csv"


def main() -> None:
    api_key = os.environ.get("ADAPTION_API_KEY", "").strip()
    if not api_key:
        print("ERROR: ADAPTION_API_KEY environment variable is not set.")
        sys.exit(1)

    if not CSV_PATH.exists():
        print(f"ERROR: Export CSV from /library and save to: {CSV_PATH}")
        sys.exit(1)

    client = Adaption(api_key=api_key)

    print(f"[1/3] Uploading {CSV_PATH.name} to Adaption Labs Adaptive Data...")
    dataset = client.datasets.upload_file(
        str(CSV_PATH),
        processing_mode="raw",
        column_mapping={
            "prompt": "instruction",
            "completion": "response",
        },
    )
    dataset_id = dataset.dataset_id
    print(f"      -> Uploaded! Dataset ID: {dataset_id}")

    print("[2/3] Checking dataset processing status...")
    for attempt in range(1, 5):
        status = client.datasets.status(dataset_id)
        print(f"      Attempt {attempt}: {status}")
        time.sleep(3)

    print("[3/3] Testing Adaption Responses API on a sample dead-end query...")
    response = client.responses.create(
        model="qwen3.5-397b",
        instructions=(
            "You are NullResult, an adversarial research assistant that flags "
            "dead-end ML hypotheses in 1 crisp sentence."
        ),
        input=(
            "Should I fine-tune a 3B LLM with LoRA r=8 and lr=2e-4 on 1,000 "
            "Romanized Hinglish tweets without checking tokenizer fertility?"
        ),
    )
    print("\n--- Adaption Live Output ---")
    print(response.output_text)
    print("\nDone! Screenshot this output + Dataset ID for Devpost judges.")


if __name__ == "__main__":
    main()
