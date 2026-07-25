"""Embedding utilities for cross-platform device selection."""

import torch
from langchain_community.embeddings import HuggingFaceEmbeddings

# Module-level cache to avoid reloading the embedding model across sessions
_EMBEDDINGS_CACHE = {}


def get_best_device() -> str:
    """Select the best available compute device for embeddings.

    Priority:
        1. CUDA (NVIDIA GPUs)
        2. MPS (Apple Silicon: M1/M2/M3)
        3. CPU (universal fallback)

    Returns:
        Device string: "cuda", "mps", or "cpu"
    """
    if torch.cuda.is_available():
        return "cuda"
    if torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def create_embeddings(
    model_name: str = "thomas-sounack/BioClinical-ModernBERT-base",
) -> HuggingFaceEmbeddings:
    """Create HuggingFace embeddings with the best available device.

    Args:
        model_name: HuggingFace model identifier.

    Returns:
        Configured HuggingFaceEmbeddings instance.
    """
    if model_name in _EMBEDDINGS_CACHE:
        return _EMBEDDINGS_CACHE[model_name]

    device = get_best_device()
    embeddings = HuggingFaceEmbeddings(
        model_name=model_name,
        model_kwargs={"device": device},
        encode_kwargs={"normalize_embeddings": True},
    )
    _EMBEDDINGS_CACHE[model_name] = embeddings
    return embeddings
