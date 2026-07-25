from typing import List
from pydantic import BaseModel, Field


class PatientProfile(BaseModel):
    """
    Patient profile driven by plain-English propositional symptoms.
    """

    # --- User's Propositional Symptoms ---
    confirmed_propositional_symptoms: List[str] = Field(
        default_factory=list,
        description="Propositional descriptions confirmed by the user.",
    )
    denied_propositional_symptoms: List[str] = Field(
        default_factory=list,
        description="Propositional descriptions denied by the user.",
    )

    # --- Disease Tracking ---
    candidate_diseases: List[str] = Field(
        default_factory=list,
        description="Disease names extracted from the propositions that match user symptoms.",
    )
    ruled_out_diseases: List[str] = Field(
        default_factory=list,
        description="Disease names that have been ruled out based on user symptoms.",
    )

    # --- Clinical Summary ---
    summary: str = Field(
        default="",
        description="A clinical summary used for DB-B retrieval.",
    )


