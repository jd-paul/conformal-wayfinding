"""
Comprehensive test for analyze.py with semantic proposition-based scoring.
"""

import unittest
from unittest.mock import Mock, patch, MagicMock
import numpy as np

# Patch llm_factory before importing analyze
import sys
mock_llm_module = Mock()
mock_llm_module.get_llm = Mock(return_value=Mock())
sys.modules["src.llm_factory"] = mock_llm_module

from .analyze import Analyzer, ScoredDisease, AnalysisResult
from .schemas import PatientProfile


class TestAnalyzer(unittest.TestCase):
    def setUp(self):
        self.analyzer = Analyzer(model_name="llama3", temperature=0.0)
        self.analyzer.retriever = None

    def _mock_embeddings(self, texts):
        """Return deterministic mock embeddings."""
        import string
        embeddings = []
        for text in texts:
            # Strip punctuation for consistent word matching
            words = text.lower().translate(str.maketrans('', '', string.punctuation)).split()
            vec = np.zeros(64, dtype=np.float32)
            for w in words:
                vec[hash(w) % 64] += 1.0
            norm = np.linalg.norm(vec)
            if norm > 0:
                vec = vec / norm
            embeddings.append(vec.tolist())
        return embeddings

    def test_calculate_disease_score_with_matches(self):
        """Disease score increases when propositions match disease docs semantically."""
        patient = PatientProfile(
            confirmed_propositional_symptoms=["blurry vision", "eye pain"],
            summary="Test patient",
        )

        docs = [
            Mock(page_content="Patients report blurry vision.", metadata={"focus_area": "Glaucoma"}),
            Mock(page_content="Eye pain is common.", metadata={"focus_area": "Glaucoma"}),
            Mock(page_content="Unrelated symptom.", metadata={"focus_area": "Glaucoma"}),
        ]

        self.analyzer._get_all_symptoms_for_disease = Mock(return_value=docs)
        self.analyzer.embeddings = Mock()
        self.analyzer.embeddings.embed_documents = Mock(side_effect=self._mock_embeddings)

        db_a = [
            Mock(metadata={"focus_area": "Glaucoma"}),
            Mock(metadata={"focus_area": "Glaucoma"}),
        ]
        db_b = []

        scored = self.analyzer._calculate_disease_score("Glaucoma", patient, db_b, db_a)

        self.assertIsNotNone(scored)
        self.assertGreater(scored.score, 0)
        self.assertIn("blurry vision", scored.matching_symptoms)
        self.assertIn("eye pain", scored.matching_symptoms)

    def test_calculate_disease_score_no_match(self):
        """Disease with no matching docs should score zero or near-zero."""
        patient = PatientProfile(
            confirmed_propositional_symptoms=["chest pain"],
            summary="Test patient",
        )

        docs = [
            Mock(page_content="Patients report blurry vision.", metadata={"focus_area": "Glaucoma"}),
        ]

        self.analyzer._get_all_symptoms_for_disease = Mock(return_value=docs)
        self.analyzer.embeddings = Mock()
        self.analyzer.embeddings.embed_documents = Mock(side_effect=self._mock_embeddings)

        scored = self.analyzer._calculate_disease_score("Glaucoma", patient, [], [])

        self.assertIsNotNone(scored)
        self.assertEqual(scored.score, 0.0)

    def test_calculate_disease_score_denial_penalty(self):
        """Denied propositions that match disease docs should reduce score."""
        patient = PatientProfile(
            confirmed_propositional_symptoms=["blurry vision"],
            denied_propositional_symptoms=["eye pain"],
            summary="Test patient",
        )

        docs = [
            Mock(page_content="Patients report blurry vision.", metadata={"focus_area": "Glaucoma"}),
            Mock(page_content="Eye pain is common.", metadata={"focus_area": "Glaucoma"}),
        ]

        self.analyzer._get_all_symptoms_for_disease = Mock(return_value=docs)
        self.analyzer.embeddings = Mock()
        self.analyzer.embeddings.embed_documents = Mock(side_effect=self._mock_embeddings)

        scored = self.analyzer._calculate_disease_score("Glaucoma", patient, [], [])

        self.assertIsNotNone(scored)
        self.assertIn("eye pain", scored.denied_symptoms)

    def test_db_b_boost(self):
        """DB-B presence should multiplicatively boost the score."""
        patient = PatientProfile(
            confirmed_propositional_symptoms=["blurry vision"],
            summary="Test patient",
        )

        docs = [
            Mock(page_content="Patients report blurry vision.", metadata={"focus_area": "Glaucoma"}),
            Mock(page_content="Another symptom.", metadata={"focus_area": "Glaucoma"}),
        ]

        self.analyzer._get_all_symptoms_for_disease = Mock(return_value=docs)
        self.analyzer.embeddings = Mock()
        self.analyzer.embeddings.embed_documents = Mock(side_effect=self._mock_embeddings)
        self.analyzer.db_b_boost = 2.0

        scored_without = self.analyzer._calculate_disease_score("Glaucoma", patient, [], [])
        scored_with = self.analyzer._calculate_disease_score(
            "Glaucoma", patient, [Mock(metadata={"focus_area": "Glaucoma"})], []
        )

        self.assertIsNotNone(scored_without)
        self.assertIsNotNone(scored_with)
        self.assertGreater(scored_with.score, scored_without.score)
        # Should be exactly 3x
        self.assertAlmostEqual(scored_with.score, scored_without.score * 3.0, places=5)

    def test_extract_unique_diseases(self):
        """Should extract unique focus_areas from DB-A and DB-B documents."""
        db_a = [
            Mock(metadata={"focus_area": "Diabetes"}),
            Mock(metadata={"focus_area": "Flu"}),
            Mock(metadata={"focus_area": "Diabetes"}),
        ]
        db_b = [
            Mock(metadata={"focus_area": "Hypertension"}),
        ]

        diseases = self.analyzer._extract_unique_diseases(db_a, db_b)
        self.assertEqual(sorted(diseases), ["Diabetes", "Flu", "Hypertension"])

    def test_compute_uncertainty(self):
        """Composite uncertainty from gap, top score, and viable candidates."""
        # Tie with perfect scores -> moderate uncertainty (both fit well)
        tie = [
            ScoredDisease(name="A", score=1.0, total_symptoms=1, evidence_summary="Test"),
            ScoredDisease(name="B", score=1.0, total_symptoms=1, evidence_summary="Test"),
        ]
        u, _ = self.analyzer._compute_uncertainty(tie, [])
        self.assertAlmostEqual(u, 0.55)  # gap=1.0*0.5 + top=0.0*0.3 + viable=0.25*0.2

        # Clear winner with perfect top score -> very low uncertainty
        clear = [
            ScoredDisease(name="A", score=1.0, total_symptoms=1, evidence_summary="Test"),
            ScoredDisease(name="B", score=0.0, total_symptoms=1, evidence_summary="Test"),
        ]
        u, _ = self.analyzer._compute_uncertainty(clear, [])
        self.assertAlmostEqual(u, 0.0)

        # Single candidate with mediocre score -> low-moderate uncertainty (not 0!)
        single = [
            ScoredDisease(name="A", score=0.5, total_symptoms=1, evidence_summary="Test"),
        ]
        u, _ = self.analyzer._compute_uncertainty(single, [])
        self.assertAlmostEqual(u, 0.15)  # top=0.5*0.3

        # Empty -> 1.0
        u, _ = self.analyzer._compute_uncertainty([], [])
        self.assertAlmostEqual(u, 1.0)

        # Partial gap with perfect top score
        partial = [
            ScoredDisease(name="A", score=1.0, total_symptoms=1, evidence_summary="Test"),
            ScoredDisease(name="B", score=0.5, total_symptoms=1, evidence_summary="Test"),
        ]
        u, _ = self.analyzer._compute_uncertainty(partial, [])
        self.assertAlmostEqual(u, 0.30)  # gap=0.5*0.5 + viable=0.25*0.2

        # DB-B bonus reduces uncertainty by 30%
        u_db_b, _ = self.analyzer._compute_uncertainty(partial, [Mock()])
        self.assertAlmostEqual(u_db_b, 0.30 * 0.7)

    def test_analyze_fallback_when_no_documents(self):
        """Should return fallback inquiry when no documents are provided."""
        patient = PatientProfile(summary="Test")
        result = self.analyzer.analyze([], [], patient)
        self.assertEqual(len(result.inquiries), 1)
        self.assertIn("describe your symptoms", result.inquiries[0].lower())
        self.assertEqual(result.uncertainty, 1.0)

    def test_get_top_inquiries(self):
        """Should return top N inquiries."""
        result = AnalysisResult(
            scored_diseases=[],
            inquiries=["Q1", "Q2", "Q3", "Q4"],
            reasoning="Test",
        )
        top = self.analyzer.get_top_inquiries(result, max_inquiries=2)
        self.assertEqual(top, ["Q1", "Q2"])

    def test_get_top_diseases(self):
        """Should return top N scored diseases."""
        result = AnalysisResult(
            scored_diseases=[
                ScoredDisease(name="A", score=0.9, total_symptoms=1, evidence_summary="Test"),
                ScoredDisease(name="B", score=0.7, total_symptoms=1, evidence_summary="Test"),
                ScoredDisease(name="C", score=0.5, total_symptoms=1, evidence_summary="Test"),
            ],
            inquiries=[],
            reasoning="Test",
        )
        top = self.analyzer.get_top_diseases(result, max_diseases=2)
        self.assertEqual(len(top), 2)
        self.assertEqual(top[0].name, "A")
        self.assertEqual(top[1].name, "B")


if __name__ == "__main__":
    unittest.main()
