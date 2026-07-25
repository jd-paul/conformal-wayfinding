"""
Process module for updating PatientProfile based on conversation history with contradiction resolution.

Input: User conversation response (whole conversation history)
Output: Updated PatientProfile with contradictions resolved
"""

from typing import List, Dict, Any
from pydantic import BaseModel, Field
from src.llm_factory import get_llm
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import PydanticOutputParser
from .schemas import PatientProfile


class ProfileUpdate(BaseModel):
    """Schema for LLM output when updating patient profile with contradiction resolution."""

    confirmed_propositional_symptoms: List[str] = Field(
        default_factory=list,
        description="Updated list of propositional descriptions confirmed by the user.",
    )
    denied_propositional_symptoms: List[str] = Field(
        default_factory=list,
        description="Updated list of propositional descriptions denied by the user.",
    )
    summary: str = Field(
        default="",
        description=(
            "Updated clinical summary based on all information. "
            "Write as a professional clinical note: past tense, objective tone, 4-10 sentences, "
            "paragraph form. State subjective complaints, objective exam/lab/imaging findings. "
            "NEVER mention specific disease names or speculate on diagnoses."
        ),
    )
    reasoning: str = Field(
        description="Explanation of what changed, including contradictions resolved."
    )
    contradictions_resolved: List[str] = Field(
        default_factory=list,
        description="List of contradictions that were identified and resolved.",
    )


class ProfileProcessor:
    """Processes conversation history to update PatientProfile with contradiction resolution."""

    def __init__(
        self,
        model_name: str = "llama3",
        temperature: float = 0.0,
    ):
        self.llm = get_llm(model_name=model_name, temperature=temperature)
        self.parser = PydanticOutputParser(pydantic_object=ProfileUpdate)

        template = """
        You are a medical information integrator. Your task is to update the patient's profile
        by intelligently sifting through ALL conversation history and resolving contradictions.
        
        # Current Patient Profile State
        {current_profile}
        
        # Full Conversation History (including latest response)
        {conversation_history}
        
        # CRITICAL INSTRUCTIONS:
        1. Analyze the ENTIRE conversation history, not just the latest response
        2. Identify and resolve contradictions between old and new information
        3. Update BOTH propositional symptom lists (confirmed and denied) based on complete information
        4. The latest response in the history is the most current truth. If it conflicts with the 'Current Patient Profile State', the latest response wins.
        5. Remove items from lists if they are contradicted by newer information
        6. Update the clinical summary to reflect the current understanding
        7. Return COMPLETE UPDATED LISTS, not just changes
        
        # CLINICAL SUMMARY STYLE GUIDE — CRITICAL:
        The summary MUST be written as a professional healthcare provider documenting a patient encounter for retrieval against a clinical database.
        - Role: Clinical documentation specialist writing a chart note or case report.
        - Tone: Professional, objective, and medical. No casual language.
        - Tense: Prefer past tense (e.g., "presented with", "revealed", "showed", "demonstrated").
        - Structure: 4-10 full sentences in paragraph form. Each sentence should convey a distinct clinical observation.
        - Content: Include subjective complaints, objective examination findings, laboratory results, and imaging findings as appropriate based on the conversation. State facts only.
        - Anonymity: NEVER mention specific disease or condition names. Do NOT speculate on diagnoses (e.g., avoid "suggestive of glaucoma", "consistent with migraine with aura", "possible ocular issues"). Only describe findings.
        
        # NEGATION HANDLING — CRITICAL:
        - If the patient says "I do not have X", "No X", "Never had X", or "I don't have X":
          * Put the statement in denied_propositional_symptoms (e.g., "I have diabetes" or just "diabetes")
          * DO NOT put it in confirmed_propositional_symptoms
        - If the patient confirms they LACK a condition or symptom, that belongs in DENIED, not confirmed.
        - confirmed_propositional_symptoms should ONLY contain things the patient AFFIRMS having.
        - denied_propositional_symptoms should contain things the patient EXPLICITLY denies.
        
        # Example of contradiction resolution:
        - If patient previously said "no fever" but now says "I have a fever":
          * Remove "fever" from denied_propositional_symptoms
          * Add "I have a fever" to confirmed_propositional_symptoms
          * Update summary to reflect this change
        
        - If patient says "No, I don't have diabetes":
          * Add "I have diabetes" to denied_propositional_symptoms
          * DO NOT add it to confirmed_propositional_symptoms
        
        # Output requirements:
        - Return the FULL updated lists, not just new items
        - Ensure lists are deduplicated
        - Mark any contradictions you resolved
        
        {format_instructions}
        """

        self.prompt = PromptTemplate(
            template=template,
            input_variables=["current_profile", "conversation_history"],
            partial_variables={
                "format_instructions": self.parser.get_format_instructions()
            },
        )
        self.chain = self.prompt | self.llm | self.parser

    def process_conversation(
        self,
        conversation_history: List[Dict[str, str]],
        current_profile: PatientProfile,
    ) -> tuple[PatientProfile, int]:
        """
        Process conversation history and update PatientProfile with contradiction resolution.

        Args:
            conversation_history: List of message dicts with 'role' and 'content'
            current_profile: Current PatientProfile state

        Returns:
            Tuple of (Updated PatientProfile, number of contradictions resolved)
        """
        # Format conversation history
        conversation_text = "\n".join(
            [f"{msg['role']}: {msg['content']}" for msg in conversation_history]
        )

        # Get comprehensive profile update from LLM
        try:
            update = self.chain.invoke(
                {
                    "current_profile": current_profile.model_dump_json(),
                    "conversation_history": conversation_text,
                }
            )

            # Log any contradictions resolved
            if update.contradictions_resolved:
                print(
                    f"ProfileProcessor: Resolved {len(update.contradictions_resolved)} contradictions:"
                )
                for contradiction in update.contradictions_resolved:
                    print(f"  • {contradiction}")

            # Sanitize: deduplicate and strip
            def sanitize_list(items: List[str]) -> List[str]:
                return sorted(list(set(item.strip() for item in items if item.strip())))

            conf_prop = sanitize_list(update.confirmed_propositional_symptoms)
            deny_prop = sanitize_list(update.denied_propositional_symptoms)

            # Post-process: move negated statements from confirmed to denied
            NEGATION_PREFIXES = (
                "no ", "not ", "never ", "none ", "without ", "absence of ",
                "i do not have ", "i don't have ", "i do not ", "i don't ",
                "i am not ", "i'm not ", "denies ", "denied ",
                "no, i do not have ", "no, i don't have ",
            )
            final_conf_prop = []
            for item in conf_prop:
                lower_item = item.lower()
                if lower_item.startswith(NEGATION_PREFIXES):
                    # Add original to denied; also try to extract a positive form
                    deny_prop.append(item)
                    # Simple heuristic: strip negation prefix for cleaner denied item
                    for prefix in NEGATION_PREFIXES:
                        if lower_item.startswith(prefix):
                            positive_form = item[len(prefix):].strip()
                            if positive_form:
                                deny_prop.append(positive_form)
                            break
                else:
                    final_conf_prop.append(item)

            deny_prop = sanitize_list(deny_prop)
            final_conf_prop = sanitize_list(final_conf_prop)

            # Mutually Exclusive Enforcement (Latest Denial Wins)
            final_conf_prop = [i for i in final_conf_prop if i not in deny_prop]

            updated_profile = PatientProfile(
                confirmed_propositional_symptoms=final_conf_prop,
                denied_propositional_symptoms=deny_prop,
                candidate_diseases=current_profile.candidate_diseases,
                ruled_out_diseases=current_profile.ruled_out_diseases,
                summary=update.summary if update.summary else current_profile.summary,
            )

            return updated_profile, len(update.contradictions_resolved)

        except Exception as e:
            print(f"ProfileProcessor Error: {e}")
            # Return unchanged profile on error
            return current_profile, 0
