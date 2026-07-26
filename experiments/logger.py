"""
Experiment logging utilities.

Saves and loads SessionResult and ExperimentBatch as JSON.
Crash-resilient: each session is saved individually.
"""

import json
import os
from pathlib import Path
from typing import List, Optional
from datetime import datetime

from .schemas import SessionResult, ExperimentBatch


def _ensure_dir(path: str) -> Path:
    p = Path(path)
    p.mkdir(parents=True, exist_ok=True)
    return p


def save_session(
    session: SessionResult,
    output_dir: str = "experiments/results",
) -> str:
    """
    Save a single session to JSON atomically (write-to-temp + rename).

    Args:
        session: The session result to save.
        output_dir: Directory for JSON files.

    Returns:
        Path to the saved file.
    """
    out = _ensure_dir(output_dir)
    filename = f"{session.session_id}.json"
    filepath = out / filename
    temp_name = f".tmp.{session.session_id}.{os.getpid()}.json"
    temp_path = out / temp_name
    try:
        with open(temp_path, "w", encoding="utf-8") as f:
            f.write(session.model_dump_json(indent=2))
        temp_path.replace(filepath)  # atomic on same filesystem
    except Exception:
        if temp_path.exists():
            temp_path.unlink()
        raise
    return str(filepath)


def load_session(filepath: str) -> SessionResult:
    """Load a single session from JSON."""
    with open(filepath, "r", encoding="utf-8") as f:
        data = json.load(f)
    return SessionResult.model_validate(data)


def load_sessions(
    pattern: str = "experiments/results/*.json",
) -> List[SessionResult]:
    """
    Load all sessions matching a glob pattern.

    Args:
        pattern: Glob pattern for JSON files.

    Returns:
        List of SessionResult objects.
    """
    import glob

    files = glob.glob(pattern)
    sessions = []
    for f in sorted(files):
        try:
            sessions.append(load_session(f))
        except Exception as e:
            print(f"[Logger] Failed to load {f}: {e}")
    return sessions


def find_existing_session(
    disease: str,
    domain: Optional[str],
    persona: str,
    system_variant: str,
    alpha: Optional[float],
    analyzer_variant: Optional[str],
    output_dir: str = "experiments/results",
) -> Optional[SessionResult]:
    """
    Scan saved sessions to find one matching the given parameters.

    Returns the matching SessionResult if found, None otherwise.
    """
    import glob

    pattern = os.path.join(output_dir, "*.json")
    files = glob.glob(pattern)
    for f in files:
        # Skip batch files
        if os.path.basename(f).startswith("batch_"):
            continue
        try:
            session = load_session(f)
            if (
                session.disease == disease
                and session.domain == domain
                and session.persona == persona
                and session.system_variant == system_variant
                and session.alpha == alpha
                and session.analyzer_variant == analyzer_variant
            ):
                return session
        except Exception:
            continue
    return None


def save_batch(
    batch: ExperimentBatch,
    output_dir: str = "experiments/results",
) -> str:
    """
    Save an experiment batch to JSON.

    Args:
        batch: The experiment batch to save.
        output_dir: Directory for JSON files.

    Returns:
        Path to the saved file.
    """
    out = _ensure_dir(output_dir)
    filename = f"batch_{batch.batch_id}.json"
    filepath = out / filename
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(batch.model_dump_json(indent=2))
    return str(filepath)


def load_batch(filepath: str) -> ExperimentBatch:
    """Load an experiment batch from JSON."""
    with open(filepath, "r", encoding="utf-8") as f:
        data = json.load(f)
    return ExperimentBatch.model_validate(data)


def make_session_id(
    disease: str,
    persona: str,
    system_variant: str,
    domain: Optional[str] = None,
    alpha: Optional[float] = None,
    analyzer_variant: Optional[str] = None,
) -> str:
    """
    Generate a unique session ID from experimental parameters.

    Args:
        disease: Ground truth disease.
        persona: Patient persona.
        system_variant: System variant string.
        domain: Medical domain.
        alpha: CP alpha level.
        analyzer_variant: Analyzer ablation variant.

    Returns:
        A filesystem-safe session ID string.
    """
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    safe_disease = disease.replace(" ", "_").replace("/", "-")
    parts = [ts, safe_disease, persona, system_variant]
    if domain:
        parts.append(domain)
    if alpha is not None:
        parts.append(f"alpha{alpha}")
    if analyzer_variant:
        parts.append(analyzer_variant)
    return "_".join(parts)
