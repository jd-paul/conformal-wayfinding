"""
Evaluation metrics for MRD-RAG dissertation experiments.

Supports all tables:
- Table 1/3/5: Hit@k, MRR
- Table 2: Coverage, Wilson CI, set size statistics
- Table 4/6: Per-turn aggregation
- Figure 4: ECE (Expected Calibration Error)
"""

from typing import List, Optional, Tuple, Dict, Any
import numpy as np
from scipy import stats


def hit_at_k(ranked_diseases: List[str], ground_truth: str, k: int = 5) -> bool:
    """
    Check if ground truth disease is in the top-k ranked diseases.

    Args:
        ranked_diseases: List of disease names ordered by rank (best first).
        ground_truth: The true disease name.
        k: Number of top ranks to consider.

    Returns:
        True if ground_truth is in ranked_diseases[:k].
    """
    if not ranked_diseases or not ground_truth:
        return False
    # Normalize for case-insensitive matching
    gt_lower = ground_truth.lower().strip()
    top_k_lower = [d.lower().strip() for d in ranked_diseases[:k]]
    return gt_lower in top_k_lower


def rank_of_truth(ranked_diseases: List[str], ground_truth: str) -> Optional[int]:
    """
    Return the 1-indexed rank of the ground truth disease, or None if not found.

    Args:
        ranked_diseases: List of disease names ordered by rank (best first).
        ground_truth: The true disease name.

    Returns:
        1-indexed rank, or None.
    """
    if not ranked_diseases or not ground_truth:
        return None
    gt_lower = ground_truth.lower().strip()
    for i, d in enumerate(ranked_diseases):
        if d.lower().strip() == gt_lower:
            return i + 1
    return None


def mean_reciprocal_rank(ranked_diseases: List[str], ground_truth: str) -> float:
    """
    Compute Mean Reciprocal Rank (MRR) for a single query.

    Args:
        ranked_diseases: List of disease names ordered by rank (best first).
        ground_truth: The true disease name.

    Returns:
        1/rank if found, 0.0 otherwise.
    """
    r = rank_of_truth(ranked_diseases, ground_truth)
    if r is None:
        return 0.0
    return 1.0 / r


def wilson_score_interval(
    successes: int, trials: int, confidence: float = 0.95
) -> Tuple[float, float]:
    """
    Compute Wilson score confidence interval for a binomial proportion.

    Args:
        successes: Number of successes.
        trials: Total number of trials.
        confidence: Confidence level (e.g., 0.95 for 95%).

    Returns:
        (lower_bound, upper_bound) as percentages (0-100).
    """
    if trials == 0:
        return (0.0, 0.0)

    z = stats.norm.ppf(1 - (1 - confidence) / 2)
    p = successes / trials
    denom = 1 + z**2 / trials
    centre = (p + z**2 / (2 * trials)) / denom
    margin = z * np.sqrt((p * (1 - p) + z**2 / (4 * trials)) / trials) / denom

    lower = max(0.0, (centre - margin) * 100)
    upper = min(100.0, (centre + margin) * 100)
    return (lower, upper)


def compute_coverage(
    conformal_snapshots: List[Dict[str, Any]], ground_truth_disease: str
) -> Dict[str, Any]:
    """
    Compute empirical coverage and set-size statistics from conformal snapshots.

    Args:
        conformal_snapshots: List of dicts with keys:
            'alpha', 'ground_truth_in_set', 'db_b_filtered_count', 'empty_set'
        ground_truth_disease: The true disease (for logging, not used in computation).

    Returns:
        Dict with keys per Table 2:
            'alpha', 'nominal_coverage', 'empirical_coverage', 'ci_lower', 'ci_upper',
            'mean_set_size', 'median_set_size', 'empty_set_rate', 'reduction_ratio'
    """
    if not conformal_snapshots:
        return {}

    # Group by alpha
    by_alpha: Dict[float, List[Dict[str, Any]]] = {}
    for snap in conformal_snapshots:
        alpha = snap.get("alpha", 0.05)
        by_alpha.setdefault(alpha, []).append(snap)

    results = []
    for alpha, snaps in sorted(by_alpha.items()):
        n = len(snaps)
        in_set = sum(1 for s in snaps if s.get("ground_truth_in_set", False))
        empirical = (in_set / n * 100) if n > 0 else 0.0
        ci_lower, ci_upper = wilson_score_interval(in_set, n)

        set_sizes = [s.get("db_b_filtered_count", 0) for s in snaps]
        raw_counts = [s.get("db_b_raw_count", 0) for s in snaps]
        empty_count = sum(1 for s in snaps if s.get("empty_set", False))

        mean_raw = np.mean(raw_counts) if raw_counts else 0.0
        mean_filtered = np.mean(set_sizes) if set_sizes else 0.0
        reduction = (
            ((mean_raw - mean_filtered) / mean_raw * 100) if mean_raw > 0 else 0.0
        )

        results.append(
            {
                "alpha": alpha,
                "nominal_coverage": (1 - alpha) * 100,
                "empirical_coverage": empirical,
                "ci_lower": ci_lower,
                "ci_upper": ci_upper,
                "mean_set_size": float(np.mean(set_sizes)) if set_sizes else 0.0,
                "median_set_size": float(np.median(set_sizes)) if set_sizes else 0.0,
                "empty_set_rate": (empty_count / n * 100) if n > 0 else 0.0,
                "reduction_ratio": reduction,
            }
        )

    return results


def compute_ece(
    confidences: List[float],
    accuracies: List[bool],
    n_bins: int = 10,
) -> float:
    """
    Compute Expected Calibration Error (ECE) for a reliability diagram.

    We treat (1 - uncertainty) as confidence and top-1 correctness as accuracy.

    Args:
        confidences: List of confidence values in [0, 1].
        accuracies: List of bools (True = correct).
        n_bins: Number of equal-width bins.

    Returns:
        ECE value in [0, 1].
    """
    if not confidences or not accuracies or len(confidences) != len(accuracies):
        return 0.0

    conf = np.array(confidences)
    acc = np.array(accuracies, dtype=float)
    n = len(conf)

    bin_edges = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0

    for i in range(n_bins):
        low, high = bin_edges[i], bin_edges[i + 1]
        # Include right edge for last bin
        if i == n_bins - 1:
            mask = (conf >= low) & (conf <= high)
        else:
            mask = (conf >= low) & (conf < high)

        bin_size = mask.sum()
        if bin_size == 0:
            continue

        bin_acc = acc[mask].mean()
        bin_conf = conf[mask].mean()
        ece += (bin_size / n) * abs(bin_acc - bin_conf)

    return float(ece)


def compute_reliability_bins(
    confidences: List[float],
    accuracies: List[bool],
    n_bins: int = 10,
) -> List[Dict[str, Any]]:
    """
    Compute binned data for a reliability diagram.

    Returns:
        List of dicts with keys: 'bin_center', 'mean_confidence', 'mean_accuracy', 'n'.
    """
    if not confidences or not accuracies:
        return []

    conf = np.array(confidences)
    acc = np.array(accuracies, dtype=float)
    bin_edges = np.linspace(0.0, 1.0, n_bins + 1)

    bins = []
    for i in range(n_bins):
        low, high = bin_edges[i], bin_edges[i + 1]
        if i == n_bins - 1:
            mask = (conf >= low) & (conf <= high)
        else:
            mask = (conf >= low) & (conf < high)

        bin_size = int(mask.sum())
        if bin_size == 0:
            bins.append(
                {
                    "bin_center": float((low + high) / 2),
                    "mean_confidence": None,
                    "mean_accuracy": None,
                    "n": 0,
                }
            )
        else:
            bins.append(
                {
                    "bin_center": float((low + high) / 2),
                    "mean_confidence": float(conf[mask].mean()),
                    "mean_accuracy": float(acc[mask].mean()),
                    "n": bin_size,
                }
            )

    return bins
