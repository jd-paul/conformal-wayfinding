"""
Pydantic schemas for structured experiment logging.

These schemas capture every datapoint needed for the 6 dissertation tables
and 5 figures.
"""

from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
from datetime import datetime


class TurnSnapshot(BaseModel):
    """Per-turn data capture for Table 4 (Wayfinding Convergence)."""

    turn: int
    top_diseases: List[Dict[str, Any]]  # [{"name": str, "score": float}, ...]
    uncertainty: float
    candidate_disease_count: int
    mode: str  # "inquiry", "diagnosis", "referral", "error"
    db_b_count: int
    db_b_diseases: List[str]
    db_a_count: int
    confirmed_symptoms: List[str]
    denied_symptoms: List[str]
    doctor_tokens_input: int
    doctor_tokens_output: int
    doctor_tokens_total: int

    # Priority 1: qualitative + timing
    inquiries: List[str] = Field(default_factory=list)
    analysis_reasoning: str = Field(default="")
    doctor_thinking: str = Field(default="")
    turn_duration_seconds: float = Field(default=0.0)

    # Priority 2: processor + retrieval quality
    contradictions_resolved: int = Field(default=0)
    db_a_ground_truth_count: int = Field(default=0)
    db_b_ground_truth_count: int = Field(default=0)


class ConformalSnapshot(BaseModel):
    """Per-turn conformal prediction data for Table 2."""

    turn: int
    alpha: float  # 0.05, 0.10, 0.15
    nominal_coverage: float
    q_hat: float
    db_b_raw_count: int  # docs before filtering
    db_b_filtered_count: int  # docs after filtering
    db_b_diseases: List[str]  # unique diseases in filtered set
    ground_truth_in_set: bool  # whether true disease is in the CP set
    empty_set: bool


class SessionResult(BaseModel):
    """Complete result for a single test session (one disease, one persona)."""

    # Identifiers
    session_id: str
    timestamp: str = Field(default_factory=lambda: datetime.now().isoformat())
    disease: str  # ground truth disease
    domain: Optional[str]
    persona: str

    # System variant
    system_variant: str  # "mrd_rag_cp", "mrd_rag_no_cp", "llm_only"
    alpha: Optional[float] = None  # CP alpha level
    analyzer_variant: Optional[str] = None  # for Table 3 ablations

    # Outcome
    final_mode: str  # "diagnosis", "referral", "inquiry" (did not converge), "error"
    total_turns: int
    converged: bool  # True if final_mode in ("diagnosis", "referral")

    # Accuracy (Table 1, Table 3, Table 5)
    top1_correct: bool
    top5_correct: bool
    mrr: float  # Mean Reciprocal Rank
    final_rank_of_truth: Optional[int] = None  # 1-indexed, None if not in list

    # Per-turn snapshots (Table 4)
    turn_snapshots: List[TurnSnapshot] = Field(default_factory=list)

    # Conformal snapshots (Table 2)
    conformal_snapshots: List[ConformalSnapshot] = Field(default_factory=list)

    # Token economics (Table 6)
    cumulative_doctor_input_tokens: int = 0
    cumulative_doctor_output_tokens: int = 0
    cumulative_doctor_total_tokens: int = 0

    # Full dialogue
    dialogue_history: List[Dict[str, str]] = Field(default_factory=list)

    # Metadata
    metadata: Dict[str, Any] = Field(default_factory=dict)


class ExperimentBatch(BaseModel):
    """A batch of sessions for a single experimental condition."""

    batch_id: str
    description: str
    system_variant: str
    domain: Optional[str]
    persona: str
    alpha: Optional[float]
    analyzer_variant: Optional[str]
    sessions: List[SessionResult] = Field(default_factory=list)

    # Aggregates (computed post-hoc)
    n_sessions: int = 0
    top1_accuracy: Optional[float] = None
    top5_accuracy: Optional[float] = None
    convergence_rate: Optional[float] = None
    mean_turns: Optional[float] = None
    std_turns: Optional[float] = None
    diagnosis_rate: Optional[float] = None
    referral_rate: Optional[float] = None
    mean_mrr: Optional[float] = None
    std_mrr: Optional[float] = None

    def compute_aggregates(self):
        """Compute aggregate statistics from sessions."""
        import numpy as np
        n = len(self.sessions)
        if n == 0:
            return
        self.n_sessions = n
        self.top1_accuracy = sum(1 for s in self.sessions if s.top1_correct) / n * 100
        self.top5_accuracy = sum(1 for s in self.sessions if s.top5_correct) / n * 100
        self.convergence_rate = sum(1 for s in self.sessions if s.converged) / n * 100
        turns = [s.total_turns for s in self.sessions]
        self.mean_turns = float(np.mean(turns))
        self.std_turns = float(np.std(turns, ddof=1)) if n > 1 else 0.0
        self.diagnosis_rate = sum(1 for s in self.sessions if s.final_mode == "diagnosis") / n * 100
        self.referral_rate = sum(1 for s in self.sessions if s.final_mode == "referral") / n * 100
        mrrs = [s.mrr for s in self.sessions]
        self.mean_mrr = float(np.mean(mrrs))
        self.std_mrr = float(np.std(mrrs, ddof=1)) if n > 1 else 0.0
