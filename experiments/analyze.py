"""
Post-experiment analysis script.

Loads saved SessionResult JSONs and computes aggregate statistics for all
dissertation tables and figures.

Usage:
    python -m experiments.analyze --input-dir experiments/results --output-dir experiments/tables
"""

import json
import os
import sys
import argparse
from pathlib import Path
from typing import List, Dict, Any, Optional
import numpy as np
import pandas as pd

# Force UTF-8 output on Windows to avoid codec errors with markdown tables
if sys.platform == "win32":
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8")

from experiments.schemas import SessionResult, ExperimentBatch
from experiments.logger import load_sessions
from experiments.metrics import compute_coverage, compute_ece, compute_reliability_bins
from experiments.config import ALPHA_CONFIG, TOKEN_COSTS

# Plotting (optional — guarded by try/except so analyze still works without matplotlib)
try:
    import matplotlib.pyplot as plt
    _HAS_MATPLOTLIB = True
except Exception:
    _HAS_MATPLOTLIB = False


def _load_all_sessions(input_dir: str) -> List[SessionResult]:
    """Load all session JSONs from a directory."""
    import glob
    pattern = os.path.join(input_dir, "*.json")
    files = glob.glob(pattern)
    sessions = []
    for f in sorted(files):
        try:
            with open(f, "r", encoding="utf-8") as fh:
                data = json.load(fh)
            # Skip batch files
            if "batch_id" in data:
                continue
            sessions.append(SessionResult.model_validate(data))
        except Exception as e:
            print(f"[Analyze] Skip {f}: {e}")
    return sessions


def _baseline_sessions(sessions: List[SessionResult]) -> List[SessionResult]:
    """Return only baseline sessions (no analyzer ablation variant)."""
    return [s for s in sessions if not s.analyzer_variant]


def _filter_sessions(
    sessions: List[SessionResult],
    system_variant: Optional[str] = None,
    domain: Optional[str] = None,
    persona: Optional[str] = None,
    alpha: Optional[float] = None,
    analyzer_variant: Optional[str] = None,
) -> List[SessionResult]:
    """Filter sessions by experimental condition."""
    out = sessions
    if system_variant:
        out = [s for s in out if s.system_variant == system_variant]
    if domain:
        out = [s for s in out if s.domain == domain]
    if persona:
        out = [s for s in out if s.persona == persona]
    if alpha is not None:
        out = [s for s in out if s.alpha == alpha]
    if analyzer_variant:
        out = [s for s in out if s.analyzer_variant == analyzer_variant]
    return out


def _fmt_mean_sd(values: List[float]) -> str:
    """Format as 'mean +/- sd' with 1 decimal place (ASCII-safe for cross-platform)."""
    if not values:
        return "N/A"
    mean = float(np.mean(values))
    sd = float(np.std(values, ddof=1)) if len(values) > 1 else 0.0
    return f"{mean:.1f} +/- {sd:.1f}"


def table_1_system_accuracy(sessions: List[SessionResult]) -> pd.DataFrame:
    """
    Generate Table 1: System Accuracy.

    Rows: System variant × Domain
    Columns: Top-1 Acc, Top-5 Acc, Convergence Rate, Mean Turns, Referral Rate, Diagnosis Rate
    """
    rows = []
    system_variants = ["mrd_rag_cp", "mrd_rag_no_cp", "llm_only"]
    domains = sorted({s.domain for s in sessions if s.domain})

    for variant in system_variants:
        for domain in domains:
            subset = _filter_sessions(sessions, system_variant=variant, domain=domain)
            if not subset:
                continue
            n = len(subset)
            rows.append({
                "System": variant,
                "Domain": domain,
                "Top-1 Acc (%)": round(sum(1 for s in subset if s.top1_correct) / n * 100, 1),
                "Top-5 Acc (%)": round(sum(1 for s in subset if s.top5_correct) / n * 100, 1),
                "Convergence Rate (%)": round(sum(1 for s in subset if s.converged) / n * 100, 1),
                "Mean Turns": _fmt_mean_sd([s.total_turns for s in subset]),
                "Referral Rate (%)": round(sum(1 for s in subset if s.final_mode == "referral") / n * 100, 1),
                "Diagnosis Rate (%)": round(sum(1 for s in subset if s.final_mode == "diagnosis") / n * 100, 1),
            })

        # Overall per system
        subset = _filter_sessions(sessions, system_variant=variant)
        if subset:
            n = len(subset)
            rows.append({
                "System": variant,
                "Domain": "**Overall**",
                "Top-1 Acc (%)": round(sum(1 for s in subset if s.top1_correct) / n * 100, 1),
                "Top-5 Acc (%)": round(sum(1 for s in subset if s.top5_correct) / n * 100, 1),
                "Convergence Rate (%)": round(sum(1 for s in subset if s.converged) / n * 100, 1),
                "Mean Turns": _fmt_mean_sd([s.total_turns for s in subset]),
                "Referral Rate (%)": round(sum(1 for s in subset if s.final_mode == "referral") / n * 100, 1),
                "Diagnosis Rate (%)": round(sum(1 for s in subset if s.final_mode == "diagnosis") / n * 100, 1),
            })

    return pd.DataFrame(rows)


def table_2_conformal_accuracy(sessions: List[SessionResult]) -> pd.DataFrame:
    """
    Generate Table 2: Conformal Filter Accuracy.

    Rows: Metrics
    Columns: alpha levels
    """
    # Filter to CP-only sessions; no-CP baselines log raw snapshots that skew metrics
    sessions = [s for s in sessions if s.system_variant == "mrd_rag_cp"]
    alphas = sorted({s.alpha for s in sessions if s.alpha is not None})
    if not alphas:
        return pd.DataFrame()

    # Gather all conformal snapshots
    all_snaps = []
    for s in sessions:
        for cs in s.conformal_snapshots:
            all_snaps.append(cs.model_dump())

    coverage_results = compute_coverage(all_snaps, "")

    rows = []
    for metric_name in [
        "Nominal Coverage",
        "Empirical Coverage (%)",
        "Mean Set Size",
        "Median Set Size",
        "Empty Set Rate (%)",
        "Reduction Ratio (%)",
    ]:
        row = {"Metric": metric_name}
        for alpha in alphas:
            cr = next((c for c in coverage_results if c["alpha"] == alpha), None)
            if not cr:
                row[f"α={alpha:.2f}"] = "N/A"
                continue
            if metric_name == "Nominal Coverage":
                row[f"α={alpha:.2f}"] = f"{cr['nominal_coverage']:.1f}%"
            elif metric_name == "Empirical Coverage (%)":
                row[f"α={alpha:.2f}"] = f"{cr['empirical_coverage']:.1f}% (CI: {cr['ci_lower']:.1f}-{cr['ci_upper']:.1f})"
            elif metric_name == "Mean Set Size":
                row[f"α={alpha:.2f}"] = f"{cr['mean_set_size']:.1f}"
            elif metric_name == "Median Set Size":
                row[f"α={alpha:.2f}"] = f"{cr['median_set_size']:.1f}"
            elif metric_name == "Empty Set Rate (%)":
                row[f"α={alpha:.2f}"] = f"{cr['empty_set_rate']:.1f}%"
            elif metric_name == "Reduction Ratio (%)":
                row[f"α={alpha:.2f}"] = f"{cr['reduction_ratio']:.1f}%"
        rows.append(row)

    return pd.DataFrame(rows)


def table_3_analyzer_ablation(sessions: List[SessionResult]) -> pd.DataFrame:
    """
    Generate Table 3: Analyzer Ablation.

    Rows: Variant
    Columns: Hit@1, Hit@5, MRR, Mean Turns, Convergence Rate
    """
    variants = sorted({s.analyzer_variant for s in sessions if s.analyzer_variant})
    if not variants:
        return pd.DataFrame()

    rows = []
    for variant in variants:
        subset = _filter_sessions(sessions, analyzer_variant=variant, system_variant="mrd_rag_cp")
        if not subset:
            continue
        n = len(subset)
        rows.append({
            "Variant": variant,
            "Hit@1 (%)": round(sum(1 for s in subset if s.top1_correct) / n * 100, 1),
            "Hit@5 (%)": round(sum(1 for s in subset if s.top5_correct) / n * 100, 1),
            "MRR": _fmt_mean_sd([s.mrr for s in subset]),
            "Mean Turns": _fmt_mean_sd([s.total_turns for s in subset]),
            "Convergence Rate (%)": round(sum(1 for s in subset if s.converged) / n * 100, 1),
        })

    return pd.DataFrame(rows)


def table_4_wayfinding_convergence(sessions: List[SessionResult]) -> pd.DataFrame:
    """
    Generate Table 4: Wayfinding Convergence.

    Rows: Metrics
    Columns: Turn 1-6 + Final
    """
    max_turn = 6
    metrics = ["Hit@1 (%)", "Hit@5 (%)", "Mean Uncertainty", "Mean Candidate Diseases", "Diagnosis Mode Rate (%)", "Referral Mode Rate (%)"]

    rows = []
    for metric in metrics:
        row = {"Metric": metric}
        for turn in range(1, max_turn + 1):
            # Only include sessions that reached this turn
            reached = []
            for s in sessions:
                snap = next((ts for ts in s.turn_snapshots if ts.turn == turn), None)
                if snap is not None:
                    reached.append((s, snap))

            if not reached:
                row[f"Turn {turn}"] = "N/A"
                continue

            if metric == "Hit@1 (%)":
                diseases = [snap.top_diseases for _, snap in reached]
                correct = sum(
                    1 for (s, snap) in reached
                    if snap.top_diseases and snap.top_diseases[0].get("name", "").lower() == s.disease.lower()
                )
                row[f"Turn {turn}"] = round(correct / len(reached) * 100, 1)
            elif metric == "Hit@5 (%)":
                correct = sum(
                    1 for (s, snap) in reached
                    if any(d.get("name", "").lower() == s.disease.lower() for d in snap.top_diseases[:5])
                )
                row[f"Turn {turn}"] = round(correct / len(reached) * 100, 1)
            elif metric == "Mean Uncertainty":
                row[f"Turn {turn}"] = round(np.mean([snap.uncertainty for _, snap in reached]), 3)
            elif metric == "Mean Candidate Diseases":
                row[f"Turn {turn}"] = round(np.mean([snap.candidate_disease_count for _, snap in reached]), 1)
            elif metric == "Diagnosis Mode Rate (%)":
                row[f"Turn {turn}"] = round(sum(1 for _, snap in reached if snap.mode == "diagnosis") / len(reached) * 100, 1)
            elif metric == "Referral Mode Rate (%)":
                row[f"Turn {turn}"] = round(sum(1 for _, snap in reached if snap.mode == "referral") / len(reached) * 100, 1)

        # Final column: use final session state
        row["Final"] = "N/A"
        rows.append(row)

    return pd.DataFrame(rows)


def table_5_persona_types(sessions: List[SessionResult]) -> pd.DataFrame:
    """
    Generate Table 5: Persona Types.

    Rows: Persona
    Columns: n, Top-1, Top-5, Convergence, Mean Turns, Diagnosis Rate, Referral Rate
    """
    personas = sorted({s.persona for s in sessions if s.persona})
    rows = []
    for persona in personas:
        subset = _filter_sessions(sessions, persona=persona, system_variant="mrd_rag_cp")
        if not subset:
            continue
        n = len(subset)
        rows.append({
            "Persona": persona,
            "n (dialogues)": n,
            "Top-1 Acc (%)": round(sum(1 for s in subset if s.top1_correct) / n * 100, 1),
            "Top-5 Acc (%)": round(sum(1 for s in subset if s.top5_correct) / n * 100, 1),
            "Convergence Rate (%)": round(sum(1 for s in subset if s.converged) / n * 100, 1),
            "Mean Turns": _fmt_mean_sd([s.total_turns for s in subset]),
            "Diagnosis Rate (%)": round(sum(1 for s in subset if s.final_mode == "diagnosis") / n * 100, 1),
            "Referral Rate (%)": round(sum(1 for s in subset if s.final_mode == "referral") / n * 100, 1),
        })
    return pd.DataFrame(rows)


def table_6_token_costs(sessions: List[SessionResult]) -> pd.DataFrame:
    """
    Generate Table 6: Token Costs.

    Rows: System
    Columns: Mean Turns, Input Tokens, Output Tokens, Total Tokens, Est. Cost
    """
    variants = ["mrd_rag_cp", "mrd_rag_no_cp", "llm_only"]
    rows = []
    for variant in variants:
        subset = _filter_sessions(sessions, system_variant=variant)
        if not subset:
            continue
        n = len(subset)
        mean_input = sum(s.cumulative_doctor_input_tokens for s in subset) / n
        mean_output = sum(s.cumulative_doctor_output_tokens for s in subset) / n
        mean_total = sum(s.cumulative_doctor_total_tokens for s in subset) / n
        cost = (mean_input / 1000 * TOKEN_COSTS["input"]) + (mean_output / 1000 * TOKEN_COSTS["output"])
        rows.append({
            "System": variant,
            "Mean Turns": round(sum(s.total_turns for s in subset) / n, 1),
            "Cumulative Input Tokens": round(mean_input, 0),
            "Cumulative Output Tokens": round(mean_output, 0),
            "Total Tokens": round(mean_total, 0),
            "Est. Cost ($)": f"${cost:.4f}",
        })
    return pd.DataFrame(rows)


def _measure_text_widths(df: pd.DataFrame, font_size: int = 9, dpi: int = 200) -> List[float]:
    """Measure rendered text width (in inches) for every column.

    Uses matplotlib's Agg renderer to get the exact pixel bounding box of
    each cell's text, then converts to inches.  The measurement figure uses
    the *same* DPI as the final render so the inch values are exact.
    """
    import matplotlib
    import matplotlib.pyplot as plt

    # Force a headless backend so we can measure without interfering with the
    # user's interactive environment.
    backend_orig = matplotlib.get_backend()
    matplotlib.use("Agg", force=True)

    fig, ax = plt.subplots(dpi=dpi)
    ax.axis("off")

    col_widths_in: List[float] = []
    for j, col in enumerate(df.columns):
        texts = [str(col)] + df.iloc[:, j].astype(str).tolist()
        max_w_px = 0.0
        for idx, text in enumerate(texts):
            # Header text (index 0) is bold in the final table — measure it bold
            weight = "bold" if idx == 0 else "normal"
            t = ax.text(0, 0, text, fontsize=font_size, fontweight=weight)
            renderer = fig.canvas.get_renderer()
            bbox = t.get_window_extent(renderer=renderer)
            max_w_px = max(max_w_px, bbox.width)
            t.remove()
        # pixels → inches (dpi matches the figure, so division is exact)
        width_in = max_w_px / dpi + 0.40  # 0.40 in horizontal padding per cell
        col_widths_in.append(width_in)

    plt.close(fig)
    matplotlib.use(backend_orig, force=True)
    return col_widths_in


def _render_df_to_png(df: pd.DataFrame, output_path: str, title: str = "") -> None:
    """Render a DataFrame as a publication-quality table PNG.

    Style matches LaTeX booktabs: dark header, alternating rows,
    highlighted Overall rows, clean grid.  Width is computed from the
    actual rendered text so no column is ever cramped.
    """
    if not _HAS_MATPLOTLIB:
        return

    import matplotlib.pyplot as plt

    # Colour palette matching the user's reference image
    HEADER_BG = "#2c3e50"   # dark navy header
    HEADER_FG = "#ffffff"   # white header text
    ROW_EVEN = "#ffffff"    # white
    ROW_ODD = "#eef2f7"     # very light blue
    ROW_OVERALL = "#dbe4f0" # darker blue for Overall
    GRID_COLOR = "#bcccdc"  # subtle grid

    FONT_SIZE = 9
    DPI = 200
    ROW_HEIGHT_IN = 0.30
    TITLE_HEIGHT_IN = 0.45
    MARGIN_IN = 0.25

    n_rows, n_cols = df.shape

    # --- Principled sizing: measure text, then set figure size ---
    col_widths_in = _measure_text_widths(df, font_size=FONT_SIZE, dpi=DPI)
    table_width_in = sum(col_widths_in)
    fig_width = max(4, table_width_in + 2 * MARGIN_IN)

    table_height_in = (n_rows + 1) * ROW_HEIGHT_IN
    fig_height = max(1.5, table_height_in + TITLE_HEIGHT_IN + 2 * MARGIN_IN)

    # Column widths as fractions of the table bbox
    col_widths_frac = [w / table_width_in for w in col_widths_in]

    fig, ax = plt.subplots(figsize=(fig_width, fig_height))
    ax.set_position([0, 0, 1, 1])  # remove default axes margins
    ax.axis("off")
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)

    if title:
        ax.set_title(
            title,
            fontsize=13,
            fontweight="bold",
            pad=12,
            loc="left",
            color="#1a1a1a",
        )

    table = ax.table(
        cellText=df.values,
        colLabels=df.columns,
        loc="upper center",
        cellLoc="center",
        bbox=[0, 0, 1, 1],
        colWidths=col_widths_frac,
    )

    table.auto_set_font_size(False)
    table.set_fontsize(FONT_SIZE)
    table.scale(1, 1.55)

    # Header row
    for j in range(n_cols):
        cell = table[(0, j)]
        cell.set_facecolor(HEADER_BG)
        cell.set_text_props(color=HEADER_FG, fontweight="bold", fontsize=FONT_SIZE)
        cell.set_edgecolor(GRID_COLOR)
        cell.set_linewidth(0.8)

    # Data rows
    for i in range(n_rows):
        row_text = [str(v).lower() for v in df.iloc[i].tolist()]
        is_overall = any("overall" in v for v in row_text)

        bg = ROW_OVERALL if is_overall else (ROW_EVEN if i % 2 == 0 else ROW_ODD)
        weight = "bold" if is_overall else "normal"

        for j in range(n_cols):
            cell = table[(i + 1, j)]
            cell.set_facecolor(bg)
            cell.set_edgecolor(GRID_COLOR)
            cell.set_linewidth(0.6)
            cell.set_text_props(fontweight=weight, fontsize=FONT_SIZE)

    plt.savefig(
        output_path,
        dpi=DPI,
        bbox_inches="tight",
        pad_inches=0.12,
        facecolor="white",
    )
    plt.close()
    print(f"[Analyze] Table image saved: {output_path}")


def plot_table_1_system_accuracy(sessions: List[SessionResult], output_path: str):
    """Generate a publication-quality table image for Table 1."""
    df = table_1_system_accuracy(sessions)
    if df.empty:
        return
    _render_df_to_png(df, output_path, title="Table 1: System Accuracy")


def plot_table_2_conformal_accuracy(sessions: List[SessionResult], output_path: str):
    """Generate a publication-quality table image for Table 2."""
    df = table_2_conformal_accuracy(sessions)
    if df.empty:
        return
    _render_df_to_png(df, output_path, title="Table 2: Conformal Filter Accuracy")


def plot_table_4_wayfinding_convergence(sessions: List[SessionResult], output_path: str):
    """Generate a publication-quality table image for Table 4."""
    df = table_4_wayfinding_convergence(sessions)
    if df.empty:
        return
    _render_df_to_png(df, output_path, title="Table 4: Wayfinding Convergence")


def plot_table_6_token_costs(sessions: List[SessionResult], output_path: str):
    """Generate a publication-quality table image for Table 6."""
    df = table_6_token_costs(sessions)
    if df.empty:
        return
    _render_df_to_png(df, output_path, title="Table 6: Token Costs")


def figure_4_reliability_diagram(sessions: List[SessionResult], output_path: str):
    """Generate Figure 4: Reliability Diagram (calibration plot).

    X-axis: mean predicted confidence (1 - uncertainty)
    Y-axis: empirical top-1 accuracy
    """
    if not _HAS_MATPLOTLIB:
        return

    import matplotlib.pyplot as plt

    confidences: List[float] = []
    accuracies: List[bool] = []

    for s in sessions:
        gt = (s.disease or "").lower().strip()
        for ts in s.turn_snapshots:
            conf = max(0.0, min(1.0, 1.0 - ts.uncertainty))
            confidences.append(conf)
            top1_correct = bool(
                ts.top_diseases
                and ts.top_diseases[0].get("name", "").lower().strip() == gt
            )
            accuracies.append(top1_correct)

    if not confidences:
        return

    ece = compute_ece(confidences, accuracies, n_bins=10)
    bins = compute_reliability_bins(confidences, accuracies, n_bins=10)

    fig, ax = plt.subplots(figsize=(6, 6))

    # Perfect calibration diagonal
    ax.plot([0, 1], [0, 1], "k--", linewidth=1.5, label="Perfect calibration")

    # Binned accuracy points
    x_vals = []
    y_vals = []
    sizes = []
    for b in bins:
        if b["mean_confidence"] is not None and b["mean_accuracy"] is not None:
            x_vals.append(b["mean_confidence"])
            y_vals.append(b["mean_accuracy"])
            sizes.append(max(20, b["n"] * 15))

    if x_vals:
        ax.scatter(x_vals, y_vals, s=sizes, alpha=0.7, color="#3498db", edgecolors="black", linewidth=0.5, label="Observed (size ∝ n)")
        ax.plot(x_vals, y_vals, "-", color="#3498db", alpha=0.4, linewidth=1)

    ax.set_xlabel("Mean Predicted Confidence", fontsize=11)
    ax.set_ylabel("Empirical Accuracy", fontsize=11)
    ax.set_title(f"Figure 4: Reliability Diagram (ECE = {ece:.3f})", fontsize=12, fontweight="bold")
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.set_aspect("equal")
    ax.grid(True, alpha=0.3)
    ax.legend(frameon=True, loc="upper left")

    plt.tight_layout()
    plt.savefig(output_path, dpi=200, bbox_inches="tight", facecolor="white")
    plt.close()
    print(f"[Analyze] Figure saved: {output_path}")


def figure_5_uncertainty_over_time(sessions: List[SessionResult], output_path: str):
    """Generate Figure 5: Uncertainty Over Time.

    X-axis: turn number
    Y-axis: mean uncertainty with standard error
    """
    if not _HAS_MATPLOTLIB:
        return

    import matplotlib.pyplot as plt

    from collections import defaultdict
    by_turn: Dict[int, List[float]] = defaultdict(list)

    for s in sessions:
        for ts in s.turn_snapshots:
            by_turn[ts.turn].append(ts.uncertainty)

    if not by_turn:
        return

    turns = sorted(by_turn.keys())
    means = [float(np.mean(by_turn[t])) for t in turns]
    stds = [float(np.std(by_turn[t], ddof=1)) if len(by_turn[t]) > 1 else 0.0 for t in turns]
    ns = [len(by_turn[t]) for t in turns]
    sems = [s / np.sqrt(n) for s, n in zip(stds, ns)]

    fig, ax = plt.subplots(figsize=(8, 5))
    ax.errorbar(turns, means, yerr=sems, fmt="-o", color="#e74c3c", ecolor="#c0392b", capsize=4, linewidth=2, markersize=7, markeredgecolor="black", markeredgewidth=0.5)
    ax.set_xlabel("Turn", fontsize=11)
    ax.set_ylabel("Mean Uncertainty", fontsize=11)
    ax.set_title("Figure 5: Uncertainty Over Time", fontsize=12, fontweight="bold")
    ax.set_xticks(turns)
    ax.grid(True, alpha=0.3)
    ax.set_ylim(bottom=0)

    plt.tight_layout()
    plt.savefig(output_path, dpi=200, bbox_inches="tight", facecolor="white")
    plt.close()
    print(f"[Analyze] Figure saved: {output_path}")


def export_all_tables(sessions: List[SessionResult], output_dir: str = "experiments/tables", plots: bool = True):
    """Generate and save all tables as CSV, markdown, and optional PNG plots."""
    Path(output_dir).mkdir(parents=True, exist_ok=True)

    baseline_sessions = _baseline_sessions(sessions)

    tables = {
        "table_1_system_accuracy": table_1_system_accuracy,
        "table_2_conformal_accuracy": table_2_conformal_accuracy,
        "table_3_analyzer_ablation": table_3_analyzer_ablation,
        "table_4_wayfinding_convergence": table_4_wayfinding_convergence,
        "table_5_persona_types": table_5_persona_types,
        "table_6_token_costs": table_6_token_costs,
    }

    plotters = {
        "table_1_system_accuracy": plot_table_1_system_accuracy,
        "table_2_conformal_accuracy": plot_table_2_conformal_accuracy,
        "table_4_wayfinding_convergence": plot_table_4_wayfinding_convergence,
        "table_6_token_costs": plot_table_6_token_costs,
    }

    figures = {
        "figure_4_reliability_diagram": figure_4_reliability_diagram,
        "figure_5_uncertainty_over_time": figure_5_uncertainty_over_time,
    }

    for name, func in tables.items():
        data = sessions if name == "table_3_analyzer_ablation" else baseline_sessions
        df = func(data)
        if df.empty:
            print(f"[Analyze] {name}: no data")
            continue
        csv_path = os.path.join(output_dir, f"{name}.csv")
        md_path = os.path.join(output_dir, f"{name}.md")
        df.to_csv(csv_path, index=False)
        with open(md_path, "w", encoding="utf-8") as f:
            f.write(f"# {name.replace('_', ' ').title()}\n\n")
            f.write(df.to_markdown(index=False))
        print(f"[Analyze] {name}: {len(df)} rows -> {csv_path}")

        if plots and name in plotters:
            png_path = os.path.join(output_dir, f"{name}.png")
            plot_data = sessions if name == "table_3_analyzer_ablation" else baseline_sessions
            plotters[name](plot_data, png_path)

    if plots:
        for name, fig_func in figures.items():
            png_path = os.path.join(output_dir, f"{name}.png")
            fig_func(baseline_sessions, png_path)


def main():
    parser = argparse.ArgumentParser(description="Analyze experiment results.")
    parser.add_argument(
        "--input-dir",
        type=str,
        default="experiments/results",
        help="Directory containing session JSONs.",
    )
    parser.add_argument(
        "--output-dir",
        type=str,
        default="experiments/tables",
        help="Directory for output tables.",
    )
    parser.add_argument(
        "--table",
        type=int,
        choices=[1, 2, 3, 4, 5, 6],
        default=None,
        help="Generate only one table.",
    )
    parser.add_argument(
        "--figure",
        type=int,
        choices=[4, 5],
        default=None,
        help="Generate only one figure (4=Reliability Diagram, 5=Uncertainty Over Time).",
    )
    parser.add_argument(
        "--plots",
        action="store_true",
        default=True,
        help="Generate PNG plots alongside tables (default: True).",
    )
    parser.add_argument(
        "--no-plots",
        action="store_true",
        default=False,
        help="Disable PNG plot generation.",
    )
    args = parser.parse_args()
    generate_plots = args.plots and not args.no_plots

    print(f"Loading sessions from {args.input_dir}...")
    sessions = _load_all_sessions(args.input_dir)
    print(f"Loaded {len(sessions)} sessions")

    if not sessions:
        print("No sessions found. Run experiments first.")
        return 1

    Path(args.output_dir).mkdir(parents=True, exist_ok=True)

    baseline_sessions = _baseline_sessions(sessions)

    if args.figure:
        fig_map = {
            4: ("figure_4_reliability_diagram", figure_4_reliability_diagram),
            5: ("figure_5_uncertainty_over_time", figure_5_uncertainty_over_time),
        }
        name, fig_func = fig_map[args.figure]
        png_path = os.path.join(args.output_dir, f"{name}.png")
        fig_func(baseline_sessions, png_path)
        return 0

    if args.table:
        table_map = {
            1: ("table_1_system_accuracy", table_1_system_accuracy, plot_table_1_system_accuracy),
            2: ("table_2_conformal_accuracy", table_2_conformal_accuracy, plot_table_2_conformal_accuracy),
            3: ("table_3_analyzer_ablation", table_3_analyzer_ablation, None),
            4: ("table_4_wayfinding_convergence", table_4_wayfinding_convergence, plot_table_4_wayfinding_convergence),
            5: ("table_5_persona_types", table_5_persona_types, None),
            6: ("table_6_token_costs", table_6_token_costs, plot_table_6_token_costs),
        }
        name, func, plotter = table_map[args.table]
        data = sessions if args.table == 3 else baseline_sessions
        df = func(data)
        print(f"\n{name}:")
        print(df.to_markdown(index=False))
        csv_path = os.path.join(args.output_dir, f"{name}.csv")
        df.to_csv(csv_path, index=False)
        print(f"\nSaved to {csv_path}")
        if generate_plots and plotter:
            png_path = os.path.join(args.output_dir, f"{name}.png")
            plotter(data, png_path)
    else:
        export_all_tables(sessions, args.output_dir, plots=generate_plots)

    return 0


if __name__ == "__main__":
    import sys
    sys.exit(main())
