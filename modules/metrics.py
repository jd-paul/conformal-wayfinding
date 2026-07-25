"""
Docstring for modules.metrics
Calculates and logs metrics for the MRD-RAG system.
"""

from typing import List
from pydantic import BaseModel, Field
import numpy as np
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_core.documents import Document

class MetricsLog(BaseModel):
    turn: int = Field(description="The dialogue turn number.")
    initial_set_size: int = Field(description="Size of the document set retrieved initially in turn 1.")
    current_set_size: int = Field(description="Size of the active document set after filtering and reasoning.")
    information_gain: float = Field(description="Calculated as (Initial Set Size - Current Set Size) / Initial Set Size.")
    doc_to_query_alignment: float = Field(description="Average cosine similarity between active docs and the initial query.")
    disease_concentration: float = Field(description="1/n over candidate diseases. 1.0 = single candidate, 0.5 = two, 0.2 = five. Measures convergence of the DDx set.")

class MetricsEvaluator:
    def __init__(self, embeddings_model: HuggingFaceEmbeddings):
        self.embeddings = embeddings_model

    @staticmethod
    def compute_disease_concentration(candidate_diseases: List[str]) -> float:
        """
        Returns 1.0 for a single candidate (full convergence),
        0.5 for two, 0.2 for five, etc. Returns 0.0 if list is empty.
        Uses 1/n — meaningfully varies with candidate count.
        Future upgrade: weight by doc-support per disease, then use proper entropy.
        """
        n = len(candidate_diseases)
        return 1.0 / n if n > 0 else 0.0

    def evaluate(self, turn: int, initial_query: str, active_docs: List[Document], initial_set_size: int, candidate_diseases: List[str] = None) -> MetricsLog:
        current_set_size = len(active_docs)
        
        info_gain = 0.0
        if initial_set_size > 0:
            info_gain = (initial_set_size - current_set_size) / initial_set_size
            
        alignment = 0.0
        if current_set_size > 0 and initial_query:
            query_emb = self.embeddings.embed_query(initial_query)
            # Embed all active docs
            doc_texts = [doc.page_content for doc in active_docs]
            docs_embs = self.embeddings.embed_documents(doc_texts)
            
            q_norm = np.linalg.norm(query_emb)
            if q_norm > 0:
                query_emb_normalized = np.array(query_emb) / q_norm
                
                similarities = []
                for emb in docs_embs:
                    d_norm = np.linalg.norm(emb)
                    if d_norm > 0:
                        d_emb_normalized = np.array(emb) / d_norm
                        sim = np.dot(query_emb_normalized, d_emb_normalized)
                        similarities.append(float(sim))
                    else:
                        similarities.append(0.0)
                        
                alignment = sum(similarities) / len(similarities)
                
        disease_concentration = self.compute_disease_concentration(candidate_diseases or [])

        log = MetricsLog(
            turn=turn,
            initial_set_size=initial_set_size,
            current_set_size=current_set_size,
            information_gain=info_gain,
            doc_to_query_alignment=alignment,
            disease_concentration=disease_concentration
        )
        return log
