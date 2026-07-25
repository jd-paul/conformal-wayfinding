"""
SymptomResolver: Cluster snapping for natural language symptoms to database tags.

This module resolves natural language symptom descriptions to clusters of
semantically similar key_symptom tags from the symptoms_index database.

The goal is to 'snap' user-reported symptoms to the exact vocabulary present
in our 11,259-tag database, handling semantic redundancy through clustering.
"""

from typing import List, Dict, Set, Tuple, Optional
from langchain_chroma import Chroma
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_core.documents import Document
import numpy as np
from src.embeddings_utils import create_embeddings
from pathlib import Path

# Compute project-root-relative DB path so the resolver works regardless of CWD
_RESOLVER_MODULE_DIR = Path(__file__).resolve().parent
_PROJECT_ROOT = _RESOLVER_MODULE_DIR.parent
_DEFAULT_SYMPTOMS_INDEX_PATH = str(_PROJECT_ROOT / "data" / "vector_db" / "symptoms_index")


class SymptomResolver:
    """Resolves natural language symptoms to clusters of database tags."""

    def __init__(
        self,
        symptoms_index_path: Optional[str] = None,
        embedding_model: str = "thomas-sounack/BioClinical-ModernBERT-base",
        similarity_threshold: float = 0.15,  # ϵ threshold for cluster snapping
        max_cluster_size: int = 10,  # Maximum tags per cluster
        embeddings: Optional[HuggingFaceEmbeddings] = None,
    ):
        """
        Initialize the symptom resolver.

        Args:
            symptoms_index_path: Path to the symptoms_index Chroma database. Defaults to project data dir.
            embedding_model: Name of HuggingFace embedding model
            similarity_threshold: Distance threshold for cluster inclusion (lower = stricter)
            max_cluster_size: Maximum number of tags to include in a cluster
            embeddings: Optional pre-configured embeddings instance
        """
        self.similarity_threshold = similarity_threshold
        self.max_cluster_size = max_cluster_size

        # Initialize embeddings
        self.embeddings = embeddings or create_embeddings(model_name=embedding_model)

        # Connect to symptoms index
        symptoms_index_path = symptoms_index_path or _DEFAULT_SYMPTOMS_INDEX_PATH
        self.symptoms_index = Chroma(
            persist_directory=symptoms_index_path,
            embedding_function=self.embeddings,
            collection_name="symptom_vocabulary",
        )

        print(f"[OK] SymptomResolver connected to {symptoms_index_path}")
        print(
            f"     Similarity threshold: {similarity_threshold}, Max cluster size: {max_cluster_size}"
        )

    def resolve_symptom(self, symptom_text: str) -> List[str]:
        """
        Resolve a single natural language symptom to a cluster of database tags.

        Args:
            symptom_text: Natural language symptom description (e.g., "blurry eyes")

        Returns:
            List of database tags that belong to the semantic cluster
        """
        if not symptom_text or not symptom_text.strip():
            return []

        # Normalize the input symptom
        normalized_input = symptom_text.lower().strip()

        # Perform radial search with similarity threshold
        try:
            # similarity_search_with_score returns (Document, score) tuples
            # Lower score = more similar (cosine distance)
            results = self.symptoms_index.similarity_search_with_score(
                normalized_input, k=self.max_cluster_size
            )

            # Filter by similarity threshold and deduplicate
            cluster_tags = set()  # Use set to avoid duplicates
            for doc, score in results:
                if score <= self.similarity_threshold:
                    # Also normalize the retrieved symptom
                    normalized_symptom = doc.page_content.lower().strip()
                    cluster_tags.add(normalized_symptom)

            return sorted(list(cluster_tags))

        except Exception as e:
            print(f"Error resolving symptom '{symptom_text}': {e}")
            return []

    def validate_tags(
        self,
        raw_tags: List[str],
        top_k: int = 1,
        threshold: Optional[float] = None,
    ) -> List[str]:
        """Validate raw tags against the actual symptoms_index vocabulary.

        For each tag:
        1. Check for an exact match in the symptoms index.
        2. If no exact match, perform a nearest-neighbor search and accept
           the closest match only if it falls within the distance threshold.

        Args:
            raw_tags: List of raw snake_case tags (e.g. from an LLM)
            top_k: Number of nearest neighbors to check on fallback
            threshold: Distance threshold for accepting a nearest-neighbor match.
                       Defaults to a stricter value than cluster snapping.

        Returns:
            Sorted list of validated, existing database tags.
        """
        threshold = threshold if threshold is not None else self.similarity_threshold
        validated: Set[str] = set()

        for tag in raw_tags:
            if not tag or not tag.strip():
                continue
            normalized = tag.lower().strip()

            try:
                # 1. Exact match check
                exact_results = self.symptoms_index.similarity_search_with_score(
                    normalized, k=1
                )
                if exact_results:
                    exact_doc, exact_score = exact_results[0]
                    exact_text = exact_doc.page_content.lower().strip()
                    if exact_text == normalized and exact_score <= threshold:
                        validated.add(exact_text)
                        continue

                # 2. Nearest-neighbor fallback
                results = self.symptoms_index.similarity_search_with_score(
                    normalized, k=top_k
                )
                if results:
                    doc, score = results[0]
                    if score <= threshold:
                        validated.add(doc.page_content.lower().strip())

            except Exception as e:
                print(f"Error validating tag '{tag}': {e}")
                continue

        return sorted(list(validated))

    def resolve_symptoms(self, symptom_list: List[str]) -> Dict[str, List[str]]:
        """
        Resolve multiple symptoms to their respective clusters.

        Args:
            symptom_list: List of natural language symptom descriptions

        Returns:
            Dictionary mapping each input symptom to its cluster of database tags
        """
        resolved = {}

        for symptom in symptom_list:
            if symptom and symptom.strip():
                cluster = self.resolve_symptom(symptom)
                if cluster:
                    resolved[symptom] = cluster

        return resolved

    def resolve_to_flat_list(self, symptom_list: List[str]) -> List[str]:
        """
        Resolve symptoms and return a flat list of all database tags.

        Args:
            symptom_list: List of natural language symptom descriptions

        Returns:
            Flat list of all database tags from all clusters (deduplicated)
        """
        # Normalize input symptoms first to avoid resolving the same symptom multiple times
        normalized_inputs = set()
        for symptom in symptom_list:
            if symptom and symptom.strip():
                normalized = symptom.lower().strip()
                normalized_inputs.add(normalized)

        # Resolve each unique input
        resolved = self.resolve_symptoms(list(normalized_inputs))

        # Flatten and deduplicate
        all_tags = set()
        for cluster in resolved.values():
            all_tags.update(cluster)

        return sorted(list(all_tags))

    def batch_resolve(self, symptom_list: List[str]) -> Dict[str, List[str]]:
        """
        Batch resolve symptoms (more efficient for large lists).

        Args:
            symptom_list: List of natural language symptom descriptions

        Returns:
            Dictionary mapping each input symptom to its cluster of database tags
        """
        # For now, use the same implementation
        # In the future, could batch embed all symptoms at once
        return self.resolve_symptoms(symptom_list)

    def get_cluster_stats(self, symptom_list: List[str]) -> Dict[str, any]:
        """
        Get statistics about the resolution process.

        Args:
            symptom_list: List of natural language symptom descriptions

        Returns:
            Dictionary with resolution statistics
        """
        resolved = self.resolve_symptoms(symptom_list)

        total_input = len(symptom_list)
        resolved_count = len(resolved)
        total_tags = sum(len(cluster) for cluster in resolved.values())
        avg_cluster_size = total_tags / resolved_count if resolved_count > 0 else 0

        return {
            "total_input_symptoms": total_input,
            "resolved_symptoms": resolved_count,
            "total_database_tags": total_tags,
            "average_cluster_size": avg_cluster_size,
            "resolution_rate": resolved_count / total_input if total_input > 0 else 0,
        }


# Example usage
if __name__ == "__main__":
    # Test the resolver
    resolver = SymptomResolver()

    test_symptoms = [
        "blurry vision",
        "eye pain",
        "fever",
        "shortness of breath",
        "headache",
    ]

    print("\n=== Testing SymptomResolver ===")

    # Resolve individual symptom
    print(f"\n1. Resolving 'blurry vision':")
    cluster = resolver.resolve_symptom("blurry vision")
    print(f"   Cluster: {cluster}")

    # Resolve multiple symptoms
    print(f"\n2. Resolving all test symptoms:")
    resolved = resolver.resolve_symptoms(test_symptoms)
    for symptom, cluster in resolved.items():
        print(f"   '{symptom}' → {cluster}")

    # Get flat list
    print(f"\n3. Flat list of all database tags:")
    flat_list = resolver.resolve_to_flat_list(test_symptoms)
    print(f"   {flat_list}")

    # Get statistics
    print(f"\n4. Resolution statistics:")
    stats = resolver.get_cluster_stats(test_symptoms)
    for key, value in stats.items():
        print(f"   {key}: {value}")
