"""
Experiment configuration: domain-disease mapping, alpha levels, personas.
"""

from typing import Dict, List

#: Number of test cases per domain for the primary (accurate) persona.
CASES_PER_DOMAIN = 20

#: Conformal prediction alpha levels and their pre-computed q_hat thresholds.
#: These match the values in modules/retrieve.py.
ALPHA_CONFIG = {
    0.05: {"nominal_coverage": 0.95, "q_hat": 0.9795, "label": "95%"},
    0.10: {"nominal_coverage": 0.90, "q_hat": 0.9818, "label": "90%"},
    0.15: {"nominal_coverage": 0.85, "q_hat": 0.9832, "label": "85%"},
}

#: Domain to disease mapping for experiments.
#: We select diseases that are unambiguously in each domain and present in the vector DB.
DOMAIN_DISEASES: Dict[str, List[str]] = {
    "ophthalmology": [
        "Glaucoma",
        "Cataract",
        "Diabetic Retinopathy",
        "Age-Related Macular Degeneration",
        "Dry Eye",
    ],
    "cardiology": [
        "Heart Attack",
        "Heart Failure",
        "High Blood Pressure",
        "High Blood Cholesterol",
        "Peripheral Arterial Disease (P.A.D.)",
    ],
    "oncology": [
        "Breast Cancer",
        "Lung Cancer",
        "Colon Cancer",
        "Prostate Cancer",
        "Pancreatic Cancer",
    ],
    "nephrology": [
        "Kidney Disease",
        "Renal Cell Cancer",
        "Urinary Tract Infections",
        "Urinary Incontinence",
        "Wilms Tumor And Other Childhood Kidney Tumors",
    ],
}

#: Personas available in test_main.py.
PERSONAS = ["accurate", "confused", "minimal", "verbose"]

#: Analyzer ablation variants for Table 3.
#: Each variant is a set of flags passed to Analyzer.__init__().
ANALYZER_ABLATIONS = {
    "full": {
        "use_embedding_scores": True,
        "use_clinical_rerank": True,
        "use_denial_penalty": True,
        "use_db_b_boost": True,
    },
    "embedding_only": {
        "use_embedding_scores": True,
        "use_clinical_rerank": False,
        "use_denial_penalty": True,
        "use_db_b_boost": True,
    },
    "no_denial": {
        "use_embedding_scores": True,
        "use_clinical_rerank": True,
        "use_denial_penalty": False,
        "use_db_b_boost": True,
    },
    "no_db_b_boost": {
        "use_embedding_scores": True,
        "use_clinical_rerank": True,
        "use_denial_penalty": True,
        "use_db_b_boost": False,
    },
    "clinical_rerank_only": {
        "use_embedding_scores": False,
        "use_clinical_rerank": True,
        "use_denial_penalty": True,
        "use_db_b_boost": True,
    },
}

#: Token cost assumptions for Table 6 (standardized per-token pricing for comparability, per 1K tokens).
TOKEN_COSTS = {
    "input": 0.00015,
    "output": 0.00060,
}

#: Default output directory for experiment JSONs.
DEFAULT_OUTPUT_DIR = "experiments/results"
