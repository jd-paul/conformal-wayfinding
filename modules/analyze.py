"""
Analyze module for processing retrieved documents and generating inquiries.

Input: Documents from DB-A and DB-B, PatientProfile
Output: Scored candidate diseases ranked by evidence-based scoring and list of inquiries
"""

import json
import re
import numpy as np
from typing import List, Dict, Any, Tuple, Optional
from pydantic import BaseModel, Field
from src.llm_factory import get_llm
from langchain_core.prompts import PromptTemplate
from langchain_core.documents import Document
from langchain_core.output_parsers import PydanticOutputParser
from langchain_community.embeddings import HuggingFaceEmbeddings
from .schemas import PatientProfile
from .retrieve import Retriever
from src.embeddings_utils import create_embeddings


class ScoredDisease(BaseModel):
    """Schema for a disease with evidence-based score."""

    name: str = Field(description="Disease name (focus_area)")
    score: float = Field(description="Evidence-based score (0.0 to higher)")
    matching_symptoms: List[str] = Field(
        default_factory=list,
        description="Patient propositions that semantically match this disease's documents",
    )
    total_symptoms: int = Field(
        description="Total number of symptoms associated with this disease in database"
    )
    idf_coverage: float = Field(
        default=0.0,
        description="Retrieval coverage ratio",
    )
    symptom_coverage: float = Field(
        default=0.0,
        description="Ratio of matching patient propositions to total patient propositions",
    )
    db_b_present: bool = Field(
        default=False,
        description="Whether this disease appears in DB-B (conformal-filtered)",
    )
    denied_symptoms: List[str] = Field(
        default_factory=list,
        description="Patient propositions that are semantically close to this disease but were denied",
    )
    differentiating_symptoms: List[str] = Field(
        default_factory=list,
        description="Symptoms that differentiate this disease from other top candidates",
    )
    evidence_summary: str = Field(
        default="", description="Summary of evidence supporting this diagnosis"
    )


class AnalysisResult(BaseModel):
    """Schema for analysis results."""

    scored_diseases: List[ScoredDisease] = Field(
        description="List of candidate diseases with evidence-based scores"
    )
    inquiries: List[str] = Field(
        description="List of questions to ask to differentiate between candidate diseases"
    )
    reasoning: str = Field(
        description="Explanation of how diseases were identified and ranked"
    )
    uncertainty: float = Field(
        default=1.0,
        description="Uncertainty level from 0.0 (certain) to 1.0 (completely uncertain)",
    )


#: Domain-to-specialty mapping for targeted clinical reranking.
DOMAIN_CONFIG: Dict[str, Dict[str, str]] = {
    "ophthalmology": {
        "display_name": "Ophthalmology (Eye)",
        "specialty_prompt": (
            "You are an ophthalmologist evaluating eye and vision-related conditions. "
            "Be especially critical of anatomical mismatches in vision. For example:\n"
            "- If a patient has PERIPHERAL vision loss, diseases that primarily cause CENTRAL vision loss "
            "(like Stargardt Disease or Age-Related Macular Degeneration) should score LOW.\n"
            "- If a patient has gradual painless tunnel vision + high eye pressure, Glaucoma should score HIGH.\n"
            "- If a patient denies flashes/floaters, Retinal Detachment should score LOW.\n"
        ),
    },
    "cardiology": {
        "display_name": "Cardiology (Heart)",
        "specialty_prompt": (
            "You are a cardiologist evaluating heart and cardiovascular conditions. "
            "Be critical of mismatches in cardiac localization, rhythm quality, and exertional patterns. "
            "For example:\n"
            "- Crushing chest pain radiating to the arm suggests myocardial infarction; burning chest pain after meals suggests GERD, not a cardiac event.\n"
            "- Pain that resolves completely with rest points toward stable angina; pain at rest suggests unstable angina or MI.\n"
            "- Palpitations with dizziness suggest arrhythmia; palpitations only with anxiety suggest a non-cardiac cause.\n"
        ),
    },
    "oncology": {
        "display_name": "Oncology (Cancer)",
        "specialty_prompt": (
            "You are an oncologist evaluating potential malignancies. "
            "Be critical of mismatches in anatomical origin and systemic cancer hallmarks. "
            "For example:\n"
            "- A new breast lump in a post-menopausal woman is high concern for breast cancer.\n"
            "- A changing mole with irregular borders suggests melanoma; a stable, uniform mole does not.\n"
            "- Unexplained weight loss + night sweats + persistent cough points to lung malignancy or lymphoma.\n"
        ),
    },
    "endocrinology": {
        "display_name": "Endocrinology & Metabolism",
        "specialty_prompt": (
            "You are an endocrinologist evaluating hormone and metabolic conditions. "
            "Be critical of mismatches in endocrine axes and metabolic syndromes. "
            "For example:\n"
            "- Polyuria + polydipsia + weight loss strongly suggests diabetes.\n"
            "- Fatigue + cold intolerance + weight gain points to hypothyroidism, not hyperthyroidism.\n"
            "- Central obesity + purple striae + proximal muscle weakness is classic for Cushing's syndrome.\n"
        ),
    },
    "nephrology": {
        "display_name": "Nephrology & Urology",
        "specialty_prompt": (
            "You are a nephrologist/urologist evaluating kidney and urinary conditions. "
            "Be critical of mismatches in glomerular vs tubular vs obstructive vs infectious patterns. "
            "For example:\n"
            "- Dysuria + frequency + urgency without fever suggests simple UTI; with fever and flank pain suggests pyelonephritis.\n"
            "- Hematuria + colicky flank pain radiating to the groin is classic for kidney stones.\n"
            "- Progressive fatigue + edema + nocturia points to chronic kidney disease, not acute infection.\n"
        ),
    },
}


class Analyzer:
    """Analyzes retrieved documents to identify candidate diseases and generate inquiries."""

    def __init__(
        self,
        model_name: str = "llama3",
        temperature: float = 0.0,
        db_a_path: Optional[str] = None,
        db_a_collection: str = "propositions",
        embedding_model: str = "thomas-sounack/BioClinical-ModernBERT-base",
        db_b_boost: float = 0.5,
        denial_penalty: float = 0.5,
        retriever: Optional[Retriever] = None,
        embeddings: Optional[HuggingFaceEmbeddings] = None,
        blocked_focus_areas: Optional[List[str]] = None,
        domain: Optional[str] = None,
        use_clinical_rerank: bool = True,
        use_embedding_scores: bool = True,
        use_denial_penalty: bool = True,
        use_db_b_boost: bool = True,
    ):
        self.blocked_focus_areas = set(blocked_focus_areas or [])
        self.blocked_focus_areas.add("Prevent Diabetes Problems: Keep Your Eyes Healthy")
        self.llm = get_llm(model_name=model_name, temperature=temperature)
        self.parser = PydanticOutputParser(pydantic_object=AnalysisResult)
        self.db_b_boost = db_b_boost
        self.denial_penalty = denial_penalty
        self.embeddings = embeddings or create_embeddings(model_name=embedding_model)
        self.use_clinical_rerank = use_clinical_rerank
        self.use_embedding_scores = use_embedding_scores
        self.use_denial_penalty = use_denial_penalty
        self.use_db_b_boost = use_db_b_boost
        self.domain = domain.lower().strip() if domain else None
        if self.domain and self.domain not in DOMAIN_CONFIG:
            print(f"[WARN] Unknown domain '{domain}'. Falling back to auto-detection.")
            self.domain = None

        if retriever is not None:
            self.retriever = retriever
            print("[OK] Analyzer using provided retriever")
        else:
            try:
                self.retriever = Retriever(
                    db_a_path=db_a_path,
                    db_a_collection=db_a_collection,
                    db_b_collection="summaries",
                    embedding_model=embedding_model,
                    embeddings=self.embeddings,
                )
                print(f"[OK] Analyzer connected to DB-A at {db_a_path}")
            except Exception as e:
                print(f"[WARN] Analyzer could not initialize retriever: {e}")
                self.retriever = None

        template = """
        You are a medical diagnostic expert. Your task is to generate targeted clarifying questions that will help rule specific diseases IN or OUT.
        
        # Patient Profile
        {patient_profile}
        
        # Scored Candidate Diseases (Evidence-Based)
        {scored_diseases}
        
        # Top Differentiating Symptoms (computed from medical database)
        {differentiating_symptoms}
        
        # DB-B Diseases (High-confidence candidates from conformal prediction)
        {db_b_diseases}
        
        # DB-A Diseases (Candidates from proposition retrieval — broader pool)
        {db_a_diseases}
        
        # Instructions
        1. If DB-B diseases exist above, generate 1 to 2 specific clarifying questions for EACH DB-B disease that would help RULE IT IN or RULE IT OUT. The first question should target the most distinctive hallmark symptom, risk factor, or clinical feature of that specific disease. The second question (only if there is a clear secondary differentiator) should target another key feature.
        2. If NO DB-B diseases exist, generate questions that distinguish between the TOP 3-5 DB-A diseases. Focus on the most diagnostically powerful differentiator.
        3. Do NOT ask about symptoms already confirmed or denied by the patient.
        4. Keep questions clear, medical, and focused.
        5. Each inquiry should explicitly name the disease it is targeting (e.g., "To help rule out Retinal Detachment, have you noticed any flashes of light or new floaters?").
        
        {format_instructions}
        """

        self.prompt = PromptTemplate(
            template=template,
            input_variables=[
                "patient_profile",
                "scored_diseases",
                "differentiating_symptoms",
                "db_b_diseases",
                "db_a_diseases",
            ],
            partial_variables={
                "format_instructions": self.parser.get_format_instructions()
            },
        )
        self.chain = self.prompt | self.llm | self.parser

    def _get_all_symptoms_for_disease(self, disease_name: str) -> List[Document]:
        """Get ALL symptoms for a disease from DB-A using focus_area filtering."""
        if not self.retriever:
            return []

        try:
            disease_filter = {"focus_area": {"$eq": disease_name}}
            docs = self.retriever.db_a.similarity_search(
                query=" ",
                k=1000,
                filter=disease_filter,
            )
            return docs
        except Exception as e:
            print(f"Error getting symptoms for {disease_name}: {e}")
            return []

    def _calculate_disease_score(
        self,
        disease_name: str,
        patient_profile: PatientProfile,
        db_b_documents: List[Document],
        db_a_documents: List[Document],
    ) -> Optional[ScoredDisease]:
        """
        Calculate evidence-based score for a disease using semantic proposition matching.
        """
        disease_docs = self._get_all_symptoms_for_disease(disease_name)
        if not disease_docs:
            return None

        total_docs = len(disease_docs)
        doc_contents = [doc.page_content for doc in disease_docs]
        doc_embeddings = np.array(self.embeddings.embed_documents(doc_contents))

        # --- Confirmed propositions: mean max similarity for matches only ---
        confirmed_mean_sim = 0.0
        matching_props = []
        if patient_profile.confirmed_propositional_symptoms:
            prop_embeddings = np.array(
                self.embeddings.embed_documents(patient_profile.confirmed_propositional_symptoms)
            )
            similarities = np.dot(prop_embeddings, doc_embeddings.T)
            max_sims = similarities.max(axis=1)
            matching_props = [
                prop
                for prop, sim in zip(patient_profile.confirmed_propositional_symptoms, max_sims)
                if sim > 0.55
            ]
            if matching_props:
                confirmed_mean_sim = float(np.mean([s for s in max_sims if s > 0.55]))

        # --- Denied propositions: prevalence-weighted penalty ---
        denied_mean_sim = 0.0
        denied_props = []
        denial_penalty = 0.0
        if patient_profile.denied_propositional_symptoms and self.use_denial_penalty:
            deny_embeddings = np.array(
                self.embeddings.embed_documents(patient_profile.denied_propositional_symptoms)
            )
            similarities = np.dot(deny_embeddings, doc_embeddings.T)
            max_sims = similarities.max(axis=1)
            denied_props = [
                prop
                for prop, sim in zip(patient_profile.denied_propositional_symptoms, max_sims)
                if sim > 0.55
            ]
            if denied_props:
                # Only consider denied propositions that actually match above threshold
                match_indices = [i for i, s in enumerate(max_sims) if s > 0.55]
                match_max_sims = max_sims[match_indices]
                # Prevalence = fraction of disease docs that match this denied proposition
                prevalence = (similarities[match_indices] > 0.55).mean(axis=1)
                denied_mean_sim = float(np.mean(match_max_sims))
                # Penalty is weighted by how central the symptom is to the disease profile
                weighted_penalties = match_max_sims * prevalence
                denial_penalty = float(np.mean(weighted_penalties)) * self.denial_penalty

        # Count how many retrieved DB-A docs belong to this disease
        retrieved_for_disease = [
            doc for doc in db_a_documents
            if doc.metadata.get("focus_area") == disease_name
        ]
        retrieved_count = len(retrieved_for_disease)
        retrieval_coverage = retrieved_count / total_docs if total_docs > 0 else 0.0

        prop_coverage = (
            len(matching_props) / len(patient_profile.confirmed_propositional_symptoms)
            if patient_profile.confirmed_propositional_symptoms else 0.0
        )

        # Base score: primarily how well the disease explains the patient's propositions
        base_score = confirmed_mean_sim * 0.8 + retrieval_coverage * 0.2

        db_b_present = any(
            doc.metadata.get("focus_area") == disease_name for doc in db_b_documents
        )

        # DB-B boost is conditional: strongly denied diseases should not benefit
        if db_b_present and self.use_db_b_boost and denied_mean_sim < 0.6:
            db_b_multiplier = 1.0 + self.db_b_boost
        elif db_b_present and self.use_db_b_boost:
            # Partial boost when moderately denied
            db_b_multiplier = 1.0 + (self.db_b_boost * max(0.0, 1.0 - (denied_mean_sim - 0.6) / 0.4))
        else:
            db_b_multiplier = 1.0

        final_score = max(0.0, base_score * db_b_multiplier - denial_penalty)

        evidence_summary = (
            f"{len(matching_props)}/{len(patient_profile.confirmed_propositional_symptoms)} propositions match. "
            f"Confirmed sim: {confirmed_mean_sim:.3f}. "
            f"{retrieved_count}/{total_docs} docs retrieved. "
            f"{'DB-B present' if db_b_present else 'No DB-B match'}. "
            f"Denied sim: {denied_mean_sim:.3f}."
        )

        return ScoredDisease(
            name=disease_name,
            score=final_score,
            matching_symptoms=matching_props,
            total_symptoms=total_docs,
            idf_coverage=retrieval_coverage,
            symptom_coverage=prop_coverage,
            db_b_present=db_b_present,
            denied_symptoms=denied_props,
            differentiating_symptoms=[],
            evidence_summary=evidence_summary,
        )

    def _extract_unique_diseases(
        self, db_a_documents: List[Document], db_b_documents: List[Document]
    ) -> List[str]:
        """Extract unique disease names from both document sets."""
        diseases = set()
        for doc in db_a_documents:
            disease = doc.metadata.get("focus_area")
            if disease and disease not in self.blocked_focus_areas:
                diseases.add(disease)
        for doc in db_b_documents:
            disease = doc.metadata.get("focus_area")
            if disease and disease not in self.blocked_focus_areas:
                diseases.add(disease)
        return sorted(list(diseases))

    def _compute_differential_symptoms(
        self,
        scored_diseases: List[ScoredDisease],
        db_b_focus_areas: Optional[List[str]] = None,
    ) -> Tuple[List[str], Dict[str, float]]:
        """
        Compute symptoms that differentiate the top candidate diseases.
        Uses key_symptom metadata when available, otherwise doc page_content.
        When db_b_focus_areas is provided, only differentiate among those diseases.
        """
        if db_b_focus_areas:
            db_b_set = set(db_b_focus_areas)
            top_diseases = [d for d in scored_diseases if d.name in db_b_set][:5]
        else:
            top_diseases = scored_diseases[:5]
        if len(top_diseases) < 2:
            return [], {}

        symptom_metadata: Dict[str, Dict[str, Any]] = {}

        for disease in top_diseases:
            disease_docs = self._get_all_symptoms_for_disease(disease.name)
            seen_symptoms = set()
            for doc in disease_docs:
                symptom = doc.metadata.get("key_symptom", doc.page_content[:60].strip())
                if not symptom or symptom in seen_symptoms:
                    continue
                seen_symptoms.add(symptom)
                idf_raw = doc.metadata.get("idf_score")
                idf_score = float(idf_raw) if idf_raw is not None else 0.0

                if symptom not in symptom_metadata:
                    symptom_metadata[symptom] = {
                        "count": 0,
                        "idf_score": idf_score,
                    }
                symptom_metadata[symptom]["count"] += 1
                symptom_metadata[symptom]["idf_score"] = max(
                    symptom_metadata[symptom]["idf_score"], idf_score
                )

        differentiating = []
        total_top = len(top_diseases)
        for symptom, meta in symptom_metadata.items():
            if 1 <= meta["count"] < total_top:
                differentiating.append((symptom, meta["idf_score"]))

        differentiating.sort(key=lambda x: x[1], reverse=True)

        ordered_names = [s[0] for s in differentiating]
        idf_map = {s[0]: s[1] for s in differentiating}
        return ordered_names, idf_map

    def _format_scored_diseases(self, scored_diseases: List[ScoredDisease]) -> str:
        """Format scored diseases for the prompt."""
        formatted = []
        for i, disease in enumerate(scored_diseases[:10]):
            formatted.append(
                f"{i + 1}. {disease.name} (Score: {disease.score:.3f})\n"
                f"   Evidence: {disease.evidence_summary}\n"
                f"   Matching propositions: {', '.join(disease.matching_symptoms[:3])}"
                f"{'...' if len(disease.matching_symptoms) > 3 else ''}\n"
                f"   Differentiating symptoms: {', '.join(disease.differentiating_symptoms[:3])}"
                f"{'...' if len(disease.differentiating_symptoms) > 3 else ''}"
            )
        return "\n\n".join(formatted)

    def _format_db_b_diseases(
        self, scored_diseases: List[ScoredDisease], db_b_documents: List[Document]
    ) -> str:
        """Format DB-B diseases specifically for targeted clarifying questions."""
        db_b_names = {
            doc.metadata.get("focus_area")
            for doc in db_b_documents
            if doc.metadata.get("focus_area")
        }
        db_b_scored = [d for d in scored_diseases if d.name in db_b_names]
        if not db_b_scored:
            return "No DB-B diseases identified."
        formatted = []
        for i, disease in enumerate(db_b_scored[:10]):
            formatted.append(
                f"{i + 1}. {disease.name} (Score: {disease.score:.3f})\n"
                f"   Evidence: {disease.evidence_summary}\n"
                f"   Matching propositions: {', '.join(disease.matching_symptoms[:5])}"
            )
        return "\n\n".join(formatted)

    def _format_db_a_diseases(
        self, scored_diseases: List[ScoredDisease], db_b_documents: List[Document]
    ) -> str:
        """Format DB-A-only diseases for fallback differentiation."""
        db_b_names = {
            doc.metadata.get("focus_area")
            for doc in db_b_documents
            if doc.metadata.get("focus_area")
        }
        db_a_scored = [d for d in scored_diseases if d.name not in db_b_names]
        if not db_a_scored:
            return "No additional DB-A-only diseases identified."
        formatted = []
        for i, disease in enumerate(db_a_scored[:10]):
            formatted.append(
                f"{i + 1}. {disease.name} (Score: {disease.score:.3f})\n"
                f"   Evidence: {disease.evidence_summary}\n"
                f"   Matching propositions: {', '.join(disease.matching_symptoms[:5])}"
            )
        return "\n\n".join(formatted)

    def _format_differentiating_symptoms(
        self,
        differentiating_names: List[str],
        idf_map: Dict[str, float],
        patient_profile: PatientProfile,
    ) -> str:
        """Format differentiating symptoms for the prompt, filtering known ones."""
        known = set(
            patient_profile.confirmed_propositional_symptoms
            + patient_profile.denied_propositional_symptoms
        )
        unknown = []
        for s in differentiating_names:
            s_words = set(s.lower().split())
            is_known = False
            for prop in known:
                prop_words = set(prop.lower().split())
                overlap = (
                    len(s_words & prop_words) / len(s_words)
                    if s_words else 0
                )
                if overlap > 0.5:
                    is_known = True
                    break
            if not is_known:
                unknown.append(s)

        if not unknown:
            return "No new differentiating symptoms available."

        lines = []
        for symptom in unknown[:10]:
            lines.append(f"- {symptom} (IDF: {idf_map.get(symptom, 0.0):.2f})")
        return "\n".join(lines)

    def _get_specialty_context(self, patient_profile: PatientProfile) -> str:
        """Return specialty context for clinical reranking.
        
        If a domain was configured at initialization, use it directly.
        Otherwise, fall back to keyword-based auto-detection.
        """
        if self.domain and self.domain in DOMAIN_CONFIG:
            return DOMAIN_CONFIG[self.domain]["specialty_prompt"]

        # Fallback: auto-detect from symptom keywords
        text = " ".join(
            patient_profile.confirmed_propositional_symptoms
            + patient_profile.denied_propositional_symptoms
            + [patient_profile.summary or ""]
        ).lower()

        if any(k in text for k in (
            "vision", "eye", "ocular", "retina", "glaucoma", "cataract",
            "blind", "blurry", "blurred", "floater", "flash", "tunnel",
            "peripheral", "central", "macular", "optic", "pupil", "cornea",
            "lens", "vitreous", "sclera", "uveitis", "keratitis"
        )):
            return DOMAIN_CONFIG["ophthalmology"]["specialty_prompt"]
        elif any(k in text for k in (
            "heart", "chest pain", "cardiac", "palpitation", "myocardial",
            "coronary", "angina", "arrhythmia", "tachycardia", "bradycardia"
        )):
            return DOMAIN_CONFIG["cardiology"]["specialty_prompt"]
        elif any(k in text for k in (
            "lung", "breath", "pulmonary", "respiratory", "cough", "wheeze",
            "asthma", "copd", "emphysema", "pneumonia", "bronchitis"
        )):
            return "You are a pulmonologist evaluating lung and respiratory conditions. Be critical of mismatches in airway vs parenchymal disease and response to bronchodilators.\n"
        elif any(k in text for k in (
            "brain", "seizure", "neuro", "migraine", "stroke", "tremor",
            "numbness", "tingling", "weakness", "paralysis", "ataxia"
        )):
            return "You are a neurologist evaluating nervous system conditions. Be critical of mismatches in anatomical distribution (e.g., central vs peripheral, right vs left).\n"
        elif any(k in text for k in (
            "kidney", "renal", "urine", "urinary", "bladder", "nephro",
            "dialysis", "hematuria", "proteinuria"
        )):
            return DOMAIN_CONFIG["nephrology"]["specialty_prompt"]
        elif any(k in text for k in (
            "diabetes", "thyroid", "hormone", "endocrine", "insulin",
            "metabolic", "glucose", "hyperthyroid", "hypothyroid"
        )):
            return DOMAIN_CONFIG["endocrinology"]["specialty_prompt"]
        elif any(k in text for k in (
            "stomach", "abdomen", "gastric", "liver", "bowel", "colon",
            "digestive", "gastro", "esophageal", "pancreatic", "diarrhea", "constipation"
        )):
            return "You are a gastroenterologist evaluating digestive conditions. Be critical of mismatches in upper vs lower GI localization and hepatobiliary vs intestinal origin.\n"
        return ""

    def _clinical_rerank(
        self,
        scored_diseases: List[ScoredDisease],
        patient_profile: PatientProfile,
    ) -> Dict[str, float]:
        """
        Use an LLM to re-rank candidate diseases based on clinical fit.
        Returns a dict mapping disease name to clinical_fit score (0.0-1.0).
        """
        if not scored_diseases:
            return {}

        top_candidates = scored_diseases[:10]
        disease_descriptions = []
        for disease in top_candidates:
            disease_docs = self._get_all_symptoms_for_disease(disease.name)
            key_symptoms = sorted(
                {
                    doc.metadata.get("key_symptom", doc.page_content[:80].strip())
                    for doc in disease_docs
                    if doc.metadata.get("key_symptom") or doc.page_content
                }
            )[:15]
            disease_descriptions.append(
                f"Disease: {disease.name}\n"
                f"Known symptoms from medical database: {', '.join(key_symptoms) if key_symptoms else 'No specific symptoms documented'}\n"
                f"Matching patient propositions: {', '.join(disease.matching_symptoms[:5]) if disease.matching_symptoms else 'None'}\n"
                f"Denied patient propositions: {', '.join(disease.denied_symptoms[:5]) if disease.denied_symptoms else 'None'}"
            )

        specialty_context = self._get_specialty_context(patient_profile)

        rerank_prompt = """
        You are a doctor conducting differential diagnosis.
        
        {specialty_context}
        
        # Patient Profile
        Confirmed symptoms: {confirmed}
        Denied symptoms: {denied}
        Clinical summary: {summary}
        
        # Candidate Diseases (from vector database retrieval)
        {diseases}
        
        # Task
        For EACH candidate disease above, assign a clinical_fit score from 0.0 to 1.0 based on how well the patient's actual symptoms match the disease's typical presentation.
        
        CRITICAL: Explicitly cross-check the DENIED symptoms against the known hallmark features of EACH disease. This is not optional — do it for every candidate.
        - If a hallmark or defining feature of a disease appears in the denied list, that disease MUST receive a LOW score (0.0–0.3).
        - Do not give a moderate or high score just because some generic symptoms overlap. A denied hallmark is a direct contradiction.
        
        Scoring guidance:
        - 1.0 = Perfect fit. All hallmark symptoms present, no contradictions.
        - 0.7-0.9 = Strong fit. Most typical symptoms match, minor omissions.
        - 0.4-0.6 = Moderate fit. Some overlap but key features missing or contradicted.
        - 0.1-0.3 = Poor fit. Major hallmark symptoms are DENIED, or the disease affects a different anatomical region or body system than what the patient reports.
        - 0.0 = Completely wrong. The patient's denied symptoms directly rule this out.
        
        Be especially critical of mismatches in:
        - Anatomical location (e.g., central vs peripheral, left vs right, upper vs lower).
        - Temporal pattern (e.g., sudden vs gradual onset, intermittent vs constant).
        - Quality or character of symptoms (e.g., sharp pain vs dull ache, vision loss type).
        - Associated risk factors or comorbidities that the patient has denied.
        
        If a disease typically affects a different body region, system, or symptom quality than what the patient reports, score it LOW.
        
        Return ONLY a JSON object in this exact format:
        {{
          "rankings": [
            {{"disease_name": "...", "clinical_fit": 0.85, "reasoning": "..."}},
            ...
          ]
        }}
        """

        prompt_text = rerank_prompt.format(
            specialty_context=specialty_context or "",
            confirmed=", ".join(patient_profile.confirmed_propositional_symptoms) or "None",
            denied=", ".join(patient_profile.denied_propositional_symptoms) or "None",
            summary=patient_profile.summary or "No summary",
            diseases="\n\n".join(disease_descriptions),
        )

        try:
            rerank_llm = get_llm(model_name="llama3", temperature=0.0)
            response = rerank_llm.invoke(prompt_text)
            raw = response.content if hasattr(response, "content") else str(response)

            json_match = re.search(r"\{.*\}", raw, re.DOTALL)
            if json_match:
                data = json.loads(json_match.group())
                rankings = data.get("rankings", [])
                return {
                    r["disease_name"]: max(0.0, min(1.0, float(r["clinical_fit"])))
                    for r in rankings
                    if "disease_name" in r and "clinical_fit" in r
                }
        except Exception as e:
            print(f"[Analyzer] Clinical re-ranking failed: {e}")

        return {}

    def _compute_uncertainty(
        self,
        scored_diseases: List[ScoredDisease],
        db_b_documents: List[Document],
    ) -> Tuple[float, Dict[str, float]]:
        """
        Compute composite uncertainty from three signals:
        1. Gap between 1st and 2nd score (50%)
        2. Absolute magnitude of top score (30%)
        3. Number of viable candidates still in play (20%)
        
        If DB-B documents exist, apply a -30% multiplier (boost confidence).
        
        Returns:
            (uncertainty_value, breakdown_dict)
        """
        n = len(scored_diseases)
        if n == 0:
            return 1.0, {"gap": 1.0, "top": 1.0, "viable": 1.0}

        first = scored_diseases[0].score

        if first <= 0:
            return 1.0, {"gap": 1.0, "top": 1.0, "viable": 1.0}

        second = scored_diseases[1].score if n > 1 else 0.0

        # 1. Gap signal: large gap = low uncertainty
        gap = (first - second) / first
        gap_uncertainty = max(0.0, min(1.0, 1.0 - gap))

        # 2. Top score signal: high top score = low uncertainty
        top_uncertainty = max(0.0, min(1.0, 1.0 - first))

        # 3. Viable candidate signal: more candidates above threshold = higher uncertainty
        VIABLE_THRESHOLD = 0.2
        viable_count = len([d for d in scored_diseases if d.score > VIABLE_THRESHOLD])
        viable_uncertainty = max(0.0, min(1.0, (viable_count - 1) * 0.25))

        composite = gap_uncertainty * 0.5 + top_uncertainty * 0.3 + viable_uncertainty * 0.2
        composite = max(0.0, min(1.0, composite))

        # DB-B bonus: if strict conformal filter matched, boost confidence
        if db_b_documents:
            composite *= 0.7

        return composite, {
            "gap": gap_uncertainty,
            "top": top_uncertainty,
            "viable": viable_uncertainty,
        }

    def analyze(
        self,
        db_a_documents: List[Document],
        db_b_documents: List[Document],
        patient_profile: PatientProfile,
    ) -> AnalysisResult:
        """
        Analyze documents and generate scored candidate diseases with inquiries.
        """
        if not db_a_documents and not db_b_documents:
            return AnalysisResult(
                scored_diseases=[],
                inquiries=["Could you describe your symptoms in more detail?"],
                reasoning="No documents available for analysis.",
                uncertainty=1.0,
            )

        try:
            print(
                f"[Analyzer] Processing {len(db_a_documents)} DB-A docs, {len(db_b_documents)} DB-B docs"
            )

            unique_diseases = self._extract_unique_diseases(
                db_a_documents, db_b_documents
            )
            print(f"[Analyzer] Found {len(unique_diseases)} unique diseases")

            # Pre-filter to top 30 candidates to avoid scoring explosion
            MAX_DISEASES_TO_SCORE = 30
            if len(unique_diseases) > MAX_DISEASES_TO_SCORE:
                db_b_set = {
                    d.metadata.get("focus_area")
                    for d in db_b_documents
                    if d.metadata.get("focus_area")
                }
                retrieved_counts = {}
                for doc in db_a_documents:
                    fa = doc.metadata.get("focus_area")
                    if fa:
                        retrieved_counts[fa] = retrieved_counts.get(fa, 0) + 1

                def _pre_rank(disease: str) -> float:
                    return retrieved_counts.get(disease, 0) + (100 if disease in db_b_set else 0)

                unique_diseases = sorted(unique_diseases, key=_pre_rank, reverse=True)[
                    :MAX_DISEASES_TO_SCORE
                ]
                print(f"[Analyzer] Pre-filtered to top {len(unique_diseases)} diseases for scoring")

            scored_diseases = []
            if self.use_embedding_scores:
                for disease in unique_diseases:
                    scored = self._calculate_disease_score(
                        disease, patient_profile, db_b_documents, db_a_documents
                    )
                    if scored and scored.score > 0:
                        scored_diseases.append(scored)
                scored_diseases.sort(key=lambda x: x.score, reverse=True)
            else:
                # Create placeholder ScoredDisease objects for clinical reranker only
                for disease in unique_diseases:
                    scored_diseases.append(
                        ScoredDisease(
                            name=disease,
                            score=0.5,
                            matching_symptoms=[],
                            total_symptoms=0,
                            db_b_present=any(
                                doc.metadata.get("focus_area") == disease
                                for doc in db_b_documents
                            ),
                            evidence_summary="Embedding scores disabled (clinical reranker only).",
                        )
                    )

            # --- Clinical LLM re-ranking ---
            if self.use_clinical_rerank and scored_diseases:
                print("[Analyzer] Running clinical re-ranking on top candidates...")
                clinical_scores = self._clinical_rerank(
                    scored_diseases, patient_profile
                )
                if clinical_scores:
                    for disease in scored_diseases:
                        clinical_fit = clinical_scores.get(disease.name, 0.5)
                        if self.use_embedding_scores:
                            # Blend: 30% embedding score, 70% clinical fit
                            disease.score = disease.score * 0.3 + clinical_fit * 0.7
                        else:
                            # Clinical reranker only: use clinical fit directly
                            disease.score = clinical_fit
                        disease.evidence_summary += f" Clinical fit: {clinical_fit:.3f}."
                    scored_diseases.sort(key=lambda x: x.score, reverse=True)
                    # Safety filter: reranking can push scores to 0 or below
                    scored_diseases = [d for d in scored_diseases if d.score > 0]

            db_b_names = list(
                {
                    d.metadata.get("focus_area")
                    for d in db_b_documents
                    if d.metadata.get("focus_area")
                }
            )

            if scored_diseases:
                diff_names, idf_map = self._compute_differential_symptoms(
                    scored_diseases, db_b_names
                )
                for disease in scored_diseases:
                    disease_docs = self._get_all_symptoms_for_disease(disease.name)
                    disease_symptoms = {
                        doc.metadata.get("key_symptom", doc.page_content[:60].strip())
                        for doc in disease_docs
                        if doc.metadata.get("key_symptom") or doc.page_content
                    }
                    disease.differentiating_symptoms = [
                        s
                        for s in diff_names[:10]
                        if s in disease_symptoms
                    ]

            print(f"[Analyzer] Scored {len(scored_diseases)} diseases")
            if scored_diseases:
                print(
                    f"[Analyzer] Top disease: {scored_diseases[0].name} (score: {scored_diseases[0].score:.3f})"
                )

            uncertainty, u_breakdown = self._compute_uncertainty(scored_diseases, db_b_documents)
            print(
                f"[Analyzer] Uncertainty: {uncertainty:.3f} "
                f"(gap={u_breakdown['gap']:.2f}, top={u_breakdown['top']:.2f}, "
                f"viable={u_breakdown['viable']:.2f}, db_b={'yes' if db_b_documents else 'no'})"
            )

            if scored_diseases:
                scored_diseases_text = self._format_scored_diseases(scored_diseases)
                differentiating_text = self._format_differentiating_symptoms(
                    diff_names, idf_map, patient_profile
                )
                db_b_text = self._format_db_b_diseases(scored_diseases, db_b_documents)
                db_a_text = self._format_db_a_diseases(scored_diseases, db_b_documents)

                result = self.chain.invoke(
                    {
                        "patient_profile": patient_profile.model_dump_json(),
                        "scored_diseases": scored_diseases_text,
                        "differentiating_symptoms": differentiating_text,
                        "db_b_diseases": db_b_text,
                        "db_a_diseases": db_a_text,
                    }
                )

                # Defensive: rebuild AnalysisResult to guarantee our computed
                # uncertainty and scored diseases are preserved, rather than
                # mutating the parsed LLM object.
                return AnalysisResult(
                    scored_diseases=scored_diseases,
                    inquiries=result.inquiries,
                    reasoning=result.reasoning,
                    uncertainty=uncertainty,
                )
            else:
                return AnalysisResult(
                    scored_diseases=[],
                    inquiries=["Could you describe your symptoms in more detail?"],
                    reasoning="No diseases matched the patient's symptoms with positive evidence.",
                    uncertainty=1.0,
                )

        except Exception as e:
            print(f"Analyzer Error: {e}")
            return AnalysisResult(
                scored_diseases=[],
                inquiries=["Could you describe your symptoms in more detail?"],
                reasoning=f"Error during analysis: {str(e)}",
                uncertainty=1.0,
            )

    def get_top_inquiries(
        self, analysis_result: AnalysisResult, max_inquiries: int = 10
    ) -> List[str]:
        """Get the top inquiries from analysis result."""
        if not analysis_result.inquiries:
            return ["Could you describe your symptoms in more detail?"]
        return analysis_result.inquiries[:max_inquiries]

    def get_top_diseases(
        self, analysis_result: AnalysisResult, max_diseases: int = 5
    ) -> List[ScoredDisease]:
        """Get the top scored diseases from analysis result."""
        if not analysis_result.scored_diseases:
            return []
        return analysis_result.scored_diseases[:max_diseases]
