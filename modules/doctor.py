import re
from typing import List, Dict, Any, Optional
from langchain_core.messages import AIMessage
from src.llm_factory import get_llm
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import StrOutputParser
from .schemas import PatientProfile


def _get_tiktoken_encoder():
    try:
        import tiktoken

        return tiktoken.get_encoding("cl100k_base")
    except Exception:
        return None


class DoctorAgent:
    def __init__(self, model_name: str = "llama3", temperature: float = 0.5, confidence_input: str = "95%", domain: Optional[str] = None):
        self.llm = get_llm(model_name=model_name, temperature=temperature)
        self.parser = StrOutputParser()
        self._tokenizer = _get_tiktoken_encoder()
        self.confidence_input = confidence_input
        self.domain = domain

        template = """You are an empathetic medical assistant talking directly to a patient.

# Current Patient Profile
{patient_profile}

# Patient Dialogue History
{dialogue_history}

# Diagnostic Context
Response mode: {mode}
Diagnostic uncertainty: {uncertainty:.2f} (0.0 = certain, 1.0 = completely uncertain)
Medical domain: {domain}
Candidate diseases considered:
{candidates}

# Conformal Prediction Status
{conformal_status}

# Tone Guidance
{tone_instructions}

# Response Instructions
{convergence_instructions}

# General Instructions
1. Briefly acknowledge or validate the patient's latest message before delivering your main point.
2. Turn the analytical strategy into a conversational, natural, and empathetic response directed at the patient.
3. If asking a question, use precise medical terminology. Do not use vague terms like "sudden" or "gradual" without defining them.
4. Speak naturally as if you are the doctor.
5. Use the Patient Profile to maintain continuity — do not re-ask about confirmed or denied symptoms.

Patient's latest message: {latest_input}

# Response Format — YOU MUST FOLLOW THIS EXACTLY
Start your response with a <thinking> block, then provide your patient-facing response after the closing </thinking> tag. Do not skip the thinking block.

<thinking>
Step through your clinical reasoning here. Consider:
- What the patient's latest message reveals about their condition
- How the confirmed and denied symptoms affect the differential diagnosis
- Which candidate diseases are most/least likely and why
- What tone is appropriate given the uncertainty level and response mode
- What the most important point or question is for the patient

Be thorough — talking is thinking. Use this space to work through your reasoning.
</thinking>

Your empathetic, natural-language response to the patient here."""

        self.prompt = PromptTemplate(
            template=template,
            input_variables=[
                "patient_profile",
                "dialogue_history",
                "mode",
                "uncertainty",
                "candidates",
                "domain",
                "conformal_status",
                "tone_instructions",
                "convergence_instructions",
                "latest_input",
            ],
        )
        self.chain = self.prompt | self.llm

    def _estimate_tokens(self, text: str) -> int:
        """Estimate token count using tiktoken; fallback to word-based heuristic."""
        if self._tokenizer is not None:
            return len(self._tokenizer.encode(text))
        # Fallback: ~4 characters per token on average for English text
        return max(1, len(text) // 4)

    def _format_patient_profile(self, patient_profile: PatientProfile) -> str:
        """Render PatientProfile as a concise clinical narrative."""
        lines = []
        if patient_profile.confirmed_propositional_symptoms:
            lines.append(
                f"Confirmed symptoms: {', '.join(patient_profile.confirmed_propositional_symptoms)}"
            )
        else:
            lines.append("Confirmed symptoms: None recorded")

        if patient_profile.denied_propositional_symptoms:
            lines.append(
                f"Denied symptoms: {', '.join(patient_profile.denied_propositional_symptoms)}"
            )
        else:
            lines.append("Denied symptoms: None recorded")

        if patient_profile.ruled_out_diseases:
            lines.append(
                f"Ruled-out conditions: {', '.join(patient_profile.ruled_out_diseases)}"
            )
        else:
            lines.append("Ruled-out conditions: None recorded")

        if patient_profile.summary:
            lines.append(f"Clinical summary: {patient_profile.summary}")
        else:
            lines.append("Clinical summary: Not yet recorded")

        return "\n".join(lines)

    def _format_diseases(self, scored_diseases: List[Any]) -> str:
        """Format scored diseases with evidence and differentiating symptoms."""
        if not scored_diseases:
            return "None identified yet"

        lines = []
        for i, d in enumerate(scored_diseases[:5]):
            diff = (
                f" | Differentiating symptoms: {', '.join(d.differentiating_symptoms[:3])}"
                if d.differentiating_symptoms
                else ""
            )
            lines.append(
                f"{i + 1}. {d.name} (score: {d.score:.3f})\n"
                f"   Evidence: {d.evidence_summary}\n"
                f"   Matching symptoms: {', '.join(d.matching_symptoms[:5])}{diff}"
            )
        return "\n\n".join(lines)

    def _build_tone_instructions(self, uncertainty: float, mode: str, db_b_count: int = 0) -> str:
        """Generate tone guidance based on diagnostic uncertainty, mode, and conformal status."""
        if mode == "diagnosis":
            return (
                "Your tone should be confident, clear, and reassuring. "
                "The patient should feel they have a definite answer."
            )
        elif mode == "referral":
            if db_b_count > 0:
                return (
                    "Your tone should be clear, supportive, and action-oriented. "
                    "You have high-confidence retrieval backing your assessment, so you can express moderate confidence. "
                    "Still, emphasize that seeing a clinician is the right next step for confirmation."
                )
            else:
                return (
                    "Your tone should be cautious, clear, and supportive. "
                    "The strict conformal filter did not match this turn, so you must NOT sound overconfident. "
                    "Use measured language like 'could be,' 'may suggest,' or 'is one possibility.' "
                    "Emphasize that a clinical evaluation is needed to confirm or rule out these possibilities."
                )
        else:  # inquiry
            if uncertainty > 0.5:
                return (
                    "Your tone should be exploratory and humble. "
                    "We are still early in the diagnostic process. "
                    "Use open-ended, gentle language."
                )
            elif uncertainty > 0.2:
                return (
                    "Your tone should be purposeful and measured. "
                    "We are narrowing down possibilities. "
                    "It is okay to say 'one possibility is...' or 'this could suggest...'."
                )
            else:
                return (
                    "Your tone should be confident and purposeful. "
                    "We are close to a conclusion, but still verifying one or two details."
                )

    def _build_conformal_status(
        self, db_b_count: int, scored_diseases: List[Any]
    ) -> str:
        """Build conformal-prediction-aware context for the doctor."""
        if db_b_count > 0:
            db_b_diseases = [
                d for d in (scored_diseases or []) if getattr(d, "db_b_present", False)
            ]
            disease_names = [d.name for d in db_b_diseases]
            if len(disease_names) > 1:
                difficulty = (
                    "These conditions share overlapping features with your symptoms, "
                    "and additional clinical tests are needed to distinguish between them reliably."
                )
            elif len(disease_names) == 1:
                difficulty = (
                    "The patient's symptoms align most closely with this single condition "
                    "according to the high-confidence retrieval."
                )
            else:
                difficulty = (
                    "The conformal filter was active, but no scored diseases were explicitly flagged as DB-B matches."
                )
            return (
                f"The strict conformal filter (DB-B) has identified {db_b_count} disease candidate(s). "
                f"With {self.confidence_input} confidence, the true condition is represented in the retrieved documents used to produce this assessment. "
                f"Top DB-B candidate(s): {', '.join(disease_names) if disease_names else 'See candidate list below'}.\n"
                f"{difficulty}"
            )
        else:
            top_names = [d.name for d in (scored_diseases or [])[:3]]
            return (
                "The strict conformal filter (DB-B) did not return any documents this turn. "
                "We are working from a broader set of medical patterns (DB-A), so the following assessment is our best surmise based on symptom overlap alone. "
                f"Top candidates from broader retrieval: {', '.join(top_names) if top_names else 'None identified'}.\n"
                "If multiple candidates remain, they may share similar symptom profiles, and clinical evaluation is important to narrow them down."
            )

    def _build_convergence_instructions(
        self,
        mode: str,
        inquiries: List[str],
        uncertainty: float,
        scored_diseases: List[Any],
        db_b_count: int = 0,
    ) -> str:
        """Build mode-specific response instructions."""
        if mode == "diagnosis":
            top = scored_diseases[0] if scored_diseases else None
            if top:
                strategy = (
                    f"Confident diagnosis: {top.name}. "
                    f"Evidence: {top.evidence_summary} "
                    f"Matching symptoms: {', '.join(top.matching_symptoms)}."
                )
            else:
                strategy = (
                    "Diagnosis mode activated but no top disease is available."
                )
            return (
                f"{strategy}\n\n"
                "You are CONFIDENT in a diagnosis. In your patient-facing response, begin with 'Diagnosis:' "
                "and state the condition clearly. Explain what it means in simple terms and outline the recommended next steps "
                "(e.g. see a specialist, start treatment, lifestyle changes). Be compassionate but direct."
            )

        elif mode == "referral":
            top_candidates = scored_diseases[:3] if scored_diseases else []
            if top_candidates:
                candidate_text = "\n".join(
                    [
                        f"- {d.name} (score: {d.score:.3f}, evidence: {d.evidence_summary})"
                        for d in top_candidates
                    ]
                )
                if len(top_candidates) > 1:
                    difficulty_note = (
                        "\n\nDiagnostic difficulty: Multiple conditions remain plausible. "
                        "Explain to the patient WHY they are hard to distinguish based on symptoms alone "
                        "(e.g., overlapping features, need for specialized tests). "
                        "Emphasize that a clinician can perform the necessary confirmatory work."
                    )
                else:
                    difficulty_note = ""
                if db_b_count > 0:
                    suspicion_level = "STRONG SUSPICION"
                else:
                    suspicion_level = "PRELIMINARY ASSESSMENT"
                    difficulty_note += (
                        "\n\nIMPORTANT: Because the strict conformal filter did not return documents this turn, "
                        "you must use cautious phrasing. Do not say 'classic hallmark' or 'this is exactly what we expect.' "
                        "Instead say 'this could be consistent with' or 'one possibility is.'"
                    )
                strategy = (
                    f"{suspicion_level} but requires clinical confirmation. Top candidates:\n{candidate_text}{difficulty_note}"
                )
            else:
                strategy = (
                    "Referral mode activated but no candidate diseases are available."
                )
                suspicion_level = "PRELIMINARY ASSESSMENT"
            return (
                f"{strategy}\n\n"
                f"You have gathered enough information from the patient to form a {suspicion_level}, "
                "but the remaining questions require clinical tests or lab work that the patient cannot "
                "perform at home. In your patient-facing response, begin with 'Recommendation:' and tell the patient:\n"
                "1. What condition(s) you suspect based on their symptoms.\n"
                "2. WHY these conditions are hard to rule out completely without tests (if there is more than one).\n"
                "3. That they should visit a healthcare provider or hospital for confirmatory testing.\n"
                "Be compassionate but clear — frame this as a necessary next step, not an emergency "
                "(unless symptoms suggest urgency)."
            )

        else:  # inquiry
            inquiry_text = (
                "\n".join([f"{i + 1}. {q}" for i, q in enumerate(inquiries)])
                if inquiries
                else "No specific inquiries available."
            )
            return (
                "You are still GATHERING INFORMATION. The medical analyzer has prepared the following targeted clarifying questions. "
                "These questions focus on diseases that passed the strict conformal filter (DB-B). "
                "Ask ALL of the provided questions that apply to different diseases — each DB-B disease deserves at least one clarifying question. "
                "It is acceptable to ask several questions in one turn when diagnostic accuracy is critical. "
                "If multiple questions target the same disease, you may combine them or select the most important one for that disease.\n\n"
                f"Prioritized questions:\n{inquiry_text}\n\n"
                "Do NOT prefix your patient-facing response with 'Diagnosis:' or 'Suggestion:'."
            )

    @staticmethod
    def _parse_thinking_response(raw: str) -> Dict[str, str]:
        """Extract <thinking> block and patient-facing response from raw LLM output."""
        thinking = ""
        response = raw.strip()

        # Match <thinking> ... </thinking> with any content including newlines
        match = re.search(r"<thinking>(.*?)</thinking>", raw, re.DOTALL)
        if match:
            thinking = match.group(1).strip()
            # Remove the thinking block from the response
            response = re.sub(r"<thinking>.*?</thinking>", "", raw, flags=re.DOTALL).strip()
            # Clean up any leading/trailing newlines or dividers
            response = response.lstrip("-\n").strip()

        return {"thinking": thinking, "response": response}

    def _compute_token_usage(
        self, msg: AIMessage, prompt_inputs: Dict[str, Any], raw_output: str
    ) -> Dict[str, int]:
        """Extract or estimate token usage from the LLM response."""
        usage: Optional[Dict[str, int]] = getattr(msg, "usage_metadata", None)
        if usage and any(
            k in usage for k in ("input_tokens", "output_tokens", "total_tokens")
        ):
            return {
                "input_tokens": usage.get("input_tokens", 0),
                "output_tokens": usage.get("output_tokens", 0),
                "total_tokens": usage.get("total_tokens", 0),
            }

        # Fallback estimation
        prompt_text = self.prompt.format(**prompt_inputs)
        input_tokens = self._estimate_tokens(prompt_text)
        output_tokens = self._estimate_tokens(raw_output)
        return {
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            "total_tokens": input_tokens + output_tokens,
        }

    def generate_response(
        self,
        inquiries: List[str],
        user_input: str,
        dialogue_history: List[Dict[str, str]],
        scored_diseases: List[Any] = None,  # List[ScoredDisease] from analyze.py
        patient_profile: PatientProfile = None,
        mode: str = "inquiry",
        uncertainty: float = 1.0,
        db_b_count: int = 0,
    ) -> Dict[str, Any]:
        """
        Generate a doctor's response based on analysis inquiries.

        Args:
            inquiries: List of questions from analyze.py to ask the patient
            scored_diseases: List of scored diseases with evidence (optional)
            user_input: Latest patient input
            dialogue_history: Conversation history
            patient_profile: Current patient profile
            mode: Response mode - "inquiry", "diagnosis", or "referral"
            uncertainty: Diagnostic uncertainty from analyze.py (0.0 to 1.0)

        Returns:
            Dict with keys 'thinking', 'response', and 'tokens' (input_tokens, output_tokens, total_tokens)
        """
        if patient_profile is None:
            patient_profile = PatientProfile()

        # Format dialogue history
        dialogue_text = "\n".join(
            [
                f"{msg.get('role', 'Unknown')}: {msg.get('content', '')}"
                for msg in dialogue_history[:-1]  # Exclude latest message
            ]
        )
        if not dialogue_text.strip():
            dialogue_text = "No prior history."

        profile_text = self._format_patient_profile(patient_profile)
        diseases_text = self._format_diseases(scored_diseases)
        tone_instructions = self._build_tone_instructions(uncertainty, mode, db_b_count)
        conformal_status = self._build_conformal_status(db_b_count, scored_diseases)
        convergence_instructions = self._build_convergence_instructions(
            mode, inquiries, uncertainty, scored_diseases, db_b_count
        )

        inputs = {
            "patient_profile": profile_text,
            "dialogue_history": dialogue_text,
            "mode": mode,
            "uncertainty": uncertainty,
            "candidates": diseases_text,
            "domain": self.domain or "General (not specified)",
            "conformal_status": conformal_status,
            "tone_instructions": tone_instructions,
            "convergence_instructions": convergence_instructions,
            "latest_input": user_input,
        }

        msg = self.chain.invoke(inputs)
        raw_result = self.parser.invoke(msg)
        parsed = self._parse_thinking_response(raw_result)
        tokens = self._compute_token_usage(msg, inputs, raw_result)

        return {
            "thinking": parsed["thinking"],
            "response": parsed["response"],
            "tokens": tokens,
        }
