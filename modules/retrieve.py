"""
Retrieval module for medical wayfinding agent with ChromaDB integration.

Implements exclusion-based filtering for DB-A (propositions) and conformal prediction
filtering for DB-B (summaries) to support differential diagnosis.

Input: PatientProfile with confirmed/denied symptoms and candidate/ruled-out diseases
Output: Retrieved documents from DB-A (propositions) and DB-B (summaries) with filtering applied
"""

from typing import List, Optional, Dict, Any, Union
from langchain_chroma import Chroma
from langchain_core.documents import Document
from langchain_community.embeddings import HuggingFaceEmbeddings
from .schemas import PatientProfile
from src.embeddings_utils import create_embeddings
from pathlib import Path

# Compute project-root-relative DB paths so the retriever works regardless of CWD
_RETRIEVE_MODULE_DIR = Path(__file__).resolve().parent
_PROJECT_ROOT = _RETRIEVE_MODULE_DIR.parent
_DEFAULT_DB_A_PATH = str(_PROJECT_ROOT / "data" / "vector_db" / "propositions_index")
_DEFAULT_DB_B_PATH = str(_PROJECT_ROOT / "data" / "vector_db" / "summaries_index")


class Retriever:
    """Retriever for medical wayfinding agent with ChromaDB integration.

    Implements exclusion-based filtering for DB-A (propositions) and conformal
    prediction filtering for DB-B (summaries) to support differential diagnosis.
    """

    # Pre-computed conformal prediction thresholds (similarity score scale)
    CONFORMAL_THRESHOLDS = {
        "95%": 0.9795,
        "90%": 0.9818,
        "85%": 0.9832,
        95: 0.9795,
        90: 0.9818,
        85: 0.9832,
    }

    def __init__(
        self,
        db_a_path: Optional[str] = None,
        db_b_path: Optional[str] = None,
        db_a_collection: str = "propositions",
        db_b_collection: str = "summaries",
        embedding_model: str = "thomas-sounack/BioClinical-ModernBERT-base",
        embeddings: Optional[HuggingFaceEmbeddings] = None,
    ):
        """
        Initialize retriever with vector databases.

        Args:
            db_a_path: Path to DB-A vector database (propositions). Defaults to project data dir.
            db_b_path: Path to DB-B vector database (summaries). Defaults to project data dir.
            db_a_collection: Name of DB-A collection (propositions)
            db_b_collection: Name of DB-B collection (summaries)
            embedding_model: Name of HuggingFace embedding model
            embeddings: Optional pre-configured embeddings instance
        """
        self.embeddings = embeddings or create_embeddings(model_name=embedding_model)

        db_a_path = db_a_path or _DEFAULT_DB_A_PATH
        db_b_path = db_b_path or _DEFAULT_DB_B_PATH

        self.db_a = Chroma(
            persist_directory=db_a_path,
            embedding_function=self.embeddings,
            collection_name=db_a_collection,
        )

        self.db_b = Chroma(
            persist_directory=db_b_path,
            embedding_function=self.embeddings,
            collection_name=db_b_collection,
        )

        print(
            f"Retriever: Connected to collections: {db_a_collection}, {db_b_collection}"
        )

    def retrieve_from_db_a(
        self, profile: PatientProfile, k: int = 20, use_metadata_filter: bool = True
    ) -> List[Document]:
        """
        Retrieve documents from DB-A (propositions) with metadata filtering.

        Uses metadata filtering:
        - focus_area: Disease name (e.g., "Glaucoma")
        - key_symptom: Symptom tag (e.g., "vision_loss")

        Args:
            profile: PatientProfile with confirmed symptoms
            k: Number of documents to retrieve
            use_metadata_filter: Whether to use metadata filtering

        Returns:
            List of relevant documents
        """
        documents = []

        metadata_filter = (
            self._build_db_a_filter(profile) if use_metadata_filter else None
        )

        # Query for each confirmed propositional symptom
        symptoms = [s for s in profile.confirmed_propositional_symptoms if s.strip()]
        has_candidates = bool(profile.candidate_diseases)
        for idx, symptom in enumerate(symptoms):
            try:
                # Progressive narrowing: if we have candidates, primarily search within them
                if has_candidates:
                    narrow_filter = {
                        "focus_area": {
                            "$in": [d.strip() for d in profile.candidate_diseases]
                        }
                    }
                    docs_narrow = self.db_a.similarity_search(
                        symptom,
                        k=k,
                        filter=narrow_filter,
                    )
                    documents.extend(docs_narrow)

                    # Only do a small broad search for the NEWEST symptom to discover new diseases
                    is_newest = (idx == len(symptoms) - 1)
                    if is_newest:
                        docs_broad = self.db_a.similarity_search(
                            symptom,
                            k=max(1, k // 3),
                            filter=metadata_filter,
                        )
                        documents.extend(docs_broad)
                else:
                    docs_broad = self.db_a.similarity_search(
                        symptom,
                        k=k,
                        filter=metadata_filter,
                    )
                    documents.extend(docs_broad)
            except Exception as e:
                print(f"Retriever Error retrieving for symptom '{symptom}': {e}")

        # Also query based on summary if available
        if profile.summary and profile.summary.strip():
            try:
                if has_candidates:
                    narrow_filter = {
                        "focus_area": {
                            "$in": [d.strip() for d in profile.candidate_diseases]
                        }
                    }
                    docs_narrow = self.db_a.similarity_search(
                        profile.summary,
                        k=k,
                        filter=narrow_filter,
                    )
                    documents.extend(docs_narrow)
                else:
                    docs_broad = self.db_a.similarity_search(
                        profile.summary,
                        k=k,
                        filter=metadata_filter,
                    )
                    documents.extend(docs_broad)
            except Exception as e:
                print(f"Retriever Error retrieving for summary: {e}")

        # Remove duplicates by content
        unique_docs = []
        seen_contents = set()

        for doc in documents:
            content_hash = hash(doc.page_content)
            if content_hash not in seen_contents:
                seen_contents.add(content_hash)
                unique_docs.append(doc)

        # Fallback: if strict metadata filtering yields nothing, retry without filter
        if not unique_docs and use_metadata_filter and metadata_filter is not None:
            print("Retriever: DB-A metadata filter returned 0 results; falling back to unfiltered search")
            fallback_docs = self.retrieve_from_db_a(
                profile, k=k, use_metadata_filter=False
            )
            return fallback_docs

        return unique_docs

    def _build_db_a_filter(self, profile: PatientProfile) -> Optional[Dict[str, Any]]:
        """
        Build ChromaDB filter for DB-A with exclusion logic ONLY.

        DB-A retrieval is purely semantic (propositional symptoms + summary).
        The only metadata filter we apply is explicit ruled-out diseases.

        Returns:
            ChromaDB filter dict or None
        """
        if profile.ruled_out_diseases:
            return {
                "focus_area": {
                    "$nin": [d.strip() for d in profile.ruled_out_diseases]
                }
            }

        return None

    def _resolve_conformal_q(self, q: Union[float, int, str]) -> float:
        """Resolve a conformal threshold from user-friendly input to a float.

        Args:
            q: A float threshold, an integer percentage (95), or a string
               percentage ("95%", "90%", "85%").

        Returns:
            Resolved float threshold.
        """
        if isinstance(q, float):
            return q
        if isinstance(q, int):
            return self.CONFORMAL_THRESHOLDS.get(q, float(q))
        if isinstance(q, str):
            q = q.strip()
            if q in self.CONFORMAL_THRESHOLDS:
                return self.CONFORMAL_THRESHOLDS[q]
            # Try parsing a plain number
            try:
                return float(q)
            except ValueError:
                raise ValueError(
                    f"Invalid conformal threshold '{q}'. "
                    f"Use a float or one of: {list(self.CONFORMAL_THRESHOLDS.keys())}"
                )
        return float(q)

    def _resolve_conformal_alpha(self, q: Union[float, int, str]) -> float:
        """Resolve the CP alpha level from user-friendly input.

        Args:
            q: A float threshold, an integer percentage (95), or a string
               percentage ("95%", "90%", "85%").

        Returns:
            CP alpha level (e.g., 0.05 for "95%", 0.10 for "90%").
        """
        if isinstance(q, str):
            q = q.strip()
            if q.endswith("%"):
                return round(1.0 - (float(q[:-1]) / 100.0), 4)
            if q in self.CONFORMAL_THRESHOLDS:
                return self._resolve_conformal_alpha(self.CONFORMAL_THRESHOLDS[q])
            try:
                return round(1.0 - (float(q) / 100.0), 4)
            except ValueError:
                pass
        if isinstance(q, int):
            return round(1.0 - (q / 100.0), 4)
        if isinstance(q, float):
            # Reverse-lookup: if this float matches a known threshold,
            # resolve via the corresponding key.
            for key, val in self.CONFORMAL_THRESHOLDS.items():
                if abs(val - q) < 1e-6 and isinstance(key, (int, str)):
                    return self._resolve_conformal_alpha(key)
            # Fallback: assume it's already an alpha value
            return q
        return 0.05

    def retrieve_from_db_b_with_stats(
        self,
        profile: PatientProfile,
        k: int = 10,
        q: Union[float, int, str] = "95%",  # 0.9795
        apply_conformal_filter: bool = True,
    ) -> Dict[str, Any]:
        """
        Retrieve documents from DB-B (summaries) with optional conformal filtering.
        Returns documents plus filtering statistics for experiment logging.

        Pre-computed coverage thresholds:
        95% coverage (alpha=0.05) : q_hat = 0.9795
        90% coverage (alpha=0.10) : q_hat = 0.9818
        85% coverage (alpha=0.15) : q_hat = 0.9832

        Args:
            profile: PatientProfile
            k: Number of documents to retrieve
            q: Conformal threshold. Can be a float, an int percentage (95),
               or a string percentage ("95%", "90%", "85%").
            apply_conformal_filter: Whether to apply conformal filter

        Returns:
            Dict with keys:
                - "documents": List[Document] — filtered (or all) documents
                - "raw_count": int — documents before filtering
                - "filtered_count": int — documents after filtering
                - "q_float": float — resolved threshold
                - "alpha": float — alpha level (1 - q_float)
        """
        query = profile.summary
        results = self.db_b.similarity_search_with_score(query, k=k)
        raw_count = len(results)
        filtered_documents = []
        q_float = self._resolve_conformal_q(q)

        if apply_conformal_filter:
            q_distance = 1 - q_float  # convert similarity threshold to distance
            filtered_documents = [doc for doc, score in results if score <= q_distance]

            print(f"Retriever: Applied conformal filter with q={q_float:.4f} ({q})")
            print(f"Retriever: Documents before filtering: {raw_count}")
            print(f"Retriever: Documents after filtering: {len(filtered_documents)}")
        else:
            filtered_documents = [doc for doc, score in results]

        alpha = self._resolve_conformal_alpha(q)

        return {
            "documents": filtered_documents,
            "raw_count": raw_count,
            "filtered_count": len(filtered_documents),
            "q_float": q_float,
            "alpha": alpha,
        }

    def retrieve_from_db_b(
        self,
        profile: PatientProfile,
        k: int = 10,
        q: Union[float, int, str] = "95%",  # 0.9795
        apply_conformal_filter: bool = True,
    ) -> List[Document]:
        """
        Retrieve documents from DB-B (summaries) with optional conformal filtering.

        Args:
            profile: PatientProfile
            k: Number of documents to retrieve
            q: Conformal threshold. Can be a float, an int percentage (95),
               or a string percentage ("95%", "90%", "85%").
            apply_conformal_filter: Whether to apply conformal filter

        Returns:
            List of summary documents
        """
        stats = self.retrieve_from_db_b_with_stats(
            profile, k=k, q=q, apply_conformal_filter=apply_conformal_filter
        )
        return stats["documents"]


