"""
LLM-Only baseline for dissertation experiments.

This system conducts multi-turn patient dialogue WITHOUT any RAG retrieval,
conformal prediction, or structured analysis. It relies purely on the LLM's
parametric knowledge to ask questions, build a differential diagnosis, and
converge to a diagnosis or referral.

This is the "LLM-Only (No RAG)" baseline for Table 1 and Table 6.
"""

import re
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
from src.llm_factory import get_llm
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import PydanticOutputParser


class LLMBaselineDdx(BaseModel):
    """LLM output schema for differential diagnosis ranking."""

    ranked_diseases: List[str] = Field(
        description="Ranked list of most likely diseases, best first"
    )
    confidence_scores: List[float] = Field(
        description="Confidence score (0.0-1.0) for each ranked disease"
    )
    should_converge: bool = Field(
        description="Whether enough information has been gathered to conclude"
    )
    conclusion_mode: str = Field(
        description="'diagnosis' if certain, 'referral' if needs clinician, 'inquiry' if more questions needed"
    )
    next_response: str = Field(
        description="The doctor's next message to the patient"
    )
    reasoning: str = Field(description="Brief reasoning for the ranking")


class LLMBaselineAgent:
    """
    LLM-Only diagnostic agent.

    Maintains its own dialogue history and produces ranked differential
diagnoses at every turn using only the LLM's parametric knowledge.
    """

    def __init__(
        self,
        model_name: str = "llama3",
        temperature: float = 0.3,
        domain: Optional[str] = None,
        max_turns: int = 6,
    ):
        self.llm = get_llm(model_name=model_name, temperature=temperature)
        self.parser = PydanticOutputParser(pydantic_object=LLMBaselineDdx)
        self.domain = domain
        self.max_turns = max_turns

        self.prompt = PromptTemplate(
            template="""You are an experienced medical doctor conducting a differential diagnosis with a patient.

# Domain
{domain}

# Conversation History
{dialogue_history}

# Task
Based on the conversation so far, produce:
1. A ranked differential diagnosis (top 5 most likely diseases)
2. Confidence scores for each
3. Whether you have enough information to conclude
4. Your next response to the patient

If you are still gathering information, your next_response should ask 1-3 targeted clarifying questions.
If you are ready to conclude, your next_response should either:
- State a confident diagnosis (begin with "Diagnosis:")
- Recommend seeing a specialist (begin with "Recommendation:")

CRITICAL: Rank the diseases carefully. The true condition is one of the diseases in the ranked list.
Use precise medical terminology for disease names.

{format_instructions}
""",
            input_variables=["domain", "dialogue_history"],
            partial_variables={"format_instructions": self.parser.get_format_instructions()},
        )
        self.chain = self.prompt | self.llm | self.parser

        self.tokens_input = 0
        self.tokens_output = 0

    def _estimate_tokens(self, text: str) -> int:
        try:
            import tiktoken
            enc = tiktoken.get_encoding("cl100k_base")
            return len(enc.encode(text))
        except Exception:
            return max(1, len(text) // 4)

    def _format_history(self, dialogue_history: List[Dict[str, str]]) -> str:
        lines = []
        for msg in dialogue_history:
            lines.append(f"{msg['role']}: {msg['content']}")
        return "\n".join(lines)

    def turn(
        self,
        dialogue_history: List[Dict[str, str]],
        turn_number: int,
    ) -> Dict[str, Any]:
        """
        Process one turn of the LLM-Only baseline.

        Args:
            dialogue_history: Full conversation history.
            turn_number: Current turn number (1-indexed).

        Returns:
            Dict with keys:
                - response: str — doctor's message
                - mode: str — "inquiry", "diagnosis", or "referral"
                - ranked_diseases: List[str]
                - confidence_scores: List[float]
                - uncertainty: float
                - tokens: Dict[str, int]
        """
        domain_text = f"Medical specialty: {self.domain}" if self.domain else "General medicine"
        history_text = self._format_history(dialogue_history)

        prompt_text = self.prompt.format(domain=domain_text, dialogue_history=history_text)
        self.tokens_input += self._estimate_tokens(prompt_text)

        result = self.chain.invoke({"domain": domain_text, "dialogue_history": history_text})

        raw_output = result.model_dump_json()
        self.tokens_output += self._estimate_tokens(raw_output)

        # Map conclusion_mode to our mode strings
        mode = result.conclusion_mode.lower().strip()
        if mode not in ("diagnosis", "referral", "inquiry"):
            mode = "inquiry"

        # Force convergence at max_turns
        if turn_number >= self.max_turns and mode == "inquiry":
            mode = "referral"
            result.next_response = (
                "Recommendation: Based on our discussion, I recommend you see a healthcare provider "
                "for a thorough clinical evaluation to confirm the diagnosis."
            )

        # Uncertainty: inverse of top confidence, or 1.0 if no scores
        uncertainty = 1.0
        if result.confidence_scores:
            uncertainty = 1.0 - max(result.confidence_scores)

        return {
            "response": result.next_response,
            "mode": mode,
            "ranked_diseases": result.ranked_diseases,
            "confidence_scores": result.confidence_scores,
            "uncertainty": uncertainty,
            "reasoning": result.reasoning,
            "tokens": {
                "input_tokens": self.tokens_input,
                "output_tokens": self.tokens_output,
                "total_tokens": self.tokens_input + self.tokens_output,
            },
        }
