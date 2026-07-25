import unittest
from unittest.mock import MagicMock
from langchain_core.messages import AIMessage
from .doctor import DoctorAgent
from .schemas import PatientProfile
from .analyze import ScoredDisease


class TestDoctorAgent(unittest.TestCase):
    def setUp(self):
        self.doctor = DoctorAgent()
        self.doctor.chain = MagicMock()
        self.doctor.chain.invoke.return_value = AIMessage(
            content=(
                "<thinking>\nLet me consider the symptoms and candidates.\n</thinking>\n\n"
                "Mocked response"
            ),
            usage_metadata={
                "input_tokens": 120,
                "output_tokens": 30,
                "total_tokens": 150,
            },
        )

    def test_format_patient_profile_full(self):
        profile = PatientProfile(
            confirmed_propositional_symptoms=["blurred vision", "eye pain"],
            denied_propositional_symptoms=["nausea"],
            ruled_out_diseases=["cataracts"],
            summary="45-year-old with gradual vision decline",
        )
        text = self.doctor._format_patient_profile(profile)
        self.assertIn("Confirmed symptoms: blurred vision, eye pain", text)
        self.assertIn("Denied symptoms: nausea", text)
        self.assertIn("Ruled-out conditions: cataracts", text)
        self.assertIn("Clinical summary: 45-year-old with gradual vision decline", text)

    def test_format_patient_profile_empty(self):
        profile = PatientProfile()
        text = self.doctor._format_patient_profile(profile)
        self.assertIn("Confirmed symptoms: None recorded", text)
        self.assertIn("Denied symptoms: None recorded", text)
        self.assertIn("Ruled-out conditions: None recorded", text)
        self.assertIn("Clinical summary: Not yet recorded", text)

    def test_format_diseases(self):
        diseases = [
            ScoredDisease(
                name="Glaucoma",
                score=0.85,
                matching_symptoms=["vision loss", "eye pain"],
                total_symptoms=5,
                idf_coverage=0.5,
                symptom_coverage=0.4,
                differentiating_symptoms=["peripheral vision loss", "halos"],
                evidence_summary="2/5 symptoms match",
            )
        ]
        text = self.doctor._format_diseases(diseases)
        self.assertIn("Glaucoma (score: 0.850)", text)
        self.assertIn("Differentiating symptoms: peripheral vision loss, halos", text)
        self.assertIn("Matching symptoms: vision loss, eye pain", text)

    def test_format_diseases_empty(self):
        text = self.doctor._format_diseases([])
        self.assertEqual(text, "None identified yet")

    def test_build_tone_instructions_inquiry(self):
        self.assertIn("exploratory", self.doctor._build_tone_instructions(0.8, "inquiry"))
        self.assertIn("purposeful", self.doctor._build_tone_instructions(0.3, "inquiry"))
        self.assertIn("confident", self.doctor._build_tone_instructions(0.1, "inquiry"))

    def test_build_tone_instructions_convergence(self):
        self.assertIn("reassuring", self.doctor._build_tone_instructions(0.0, "diagnosis"))
        # DB-B validated referral -> action-oriented
        self.assertIn(
            "action-oriented", self.doctor._build_tone_instructions(0.0, "referral", db_b_count=1)
        )
        # DB-A-only referral -> cautious, must hedge
        self.assertIn(
            "cautious", self.doctor._build_tone_instructions(0.0, "referral", db_b_count=0)
        )

    def test_build_convergence_instructions_diagnosis(self):
        diseases = [
            ScoredDisease(
                name="Diabetes",
                score=0.9,
                matching_symptoms=["polyuria", "polydipsia"],
                total_symptoms=4,
                idf_coverage=0.6,
                symptom_coverage=0.5,
                evidence_summary="2/4 symptoms match",
            )
        ]
        text = self.doctor._build_convergence_instructions(
            "diagnosis", [], 0.1, diseases
        )
        self.assertIn("Confident diagnosis: Diabetes", text)
        self.assertIn("begin with 'Diagnosis:'", text)

    def test_build_convergence_instructions_referral(self):
        diseases = [
            ScoredDisease(
                name="Hypertension",
                score=0.7,
                matching_symptoms=["headache", "dizziness"],
                total_symptoms=4,
                idf_coverage=0.5,
                symptom_coverage=0.5,
                evidence_summary="2/4 symptoms match",
            )
        ]
        text = self.doctor._build_convergence_instructions(
            "referral", [], 0.3, diseases
        )
        self.assertIn("Recommendation:", text)
        self.assertIn("clinical tests or lab work", text)
        self.assertIn("Hypertension (score: 0.700", text)

    def test_build_convergence_instructions_inquiry(self):
        inquiries = ["Do you have chest pain?", "Does the pain radiate?"]
        text = self.doctor._build_convergence_instructions(
            "inquiry", inquiries, 0.6, []
        )
        self.assertIn("GATHERING INFORMATION", text)
        self.assertIn("1. Do you have chest pain?", text)
        self.assertIn("2. Does the pain radiate?", text)
        self.assertIn("targeted clarifying questions", text)

    def test_parse_thinking_response_with_tags(self):
        raw = "<thinking>\nReasoning here.\n</thinking>\n\nActual response"
        parsed = DoctorAgent._parse_thinking_response(raw)
        self.assertEqual(parsed["thinking"], "Reasoning here.")
        self.assertEqual(parsed["response"], "Actual response")

    def test_parse_thinking_response_without_tags(self):
        raw = "Just a plain response"
        parsed = DoctorAgent._parse_thinking_response(raw)
        self.assertEqual(parsed["thinking"], "")
        self.assertEqual(parsed["response"], "Just a plain response")

    def test_generate_response_invokes_chain(self):
        self.doctor.chain.invoke.reset_mock()
        profile = PatientProfile(confirmed_propositional_symptoms=["fever"])
        diseases = [
            ScoredDisease(
                name="Flu",
                score=0.6,
                matching_symptoms=["fever"],
                total_symptoms=3,
                idf_coverage=0.33,
                symptom_coverage=0.33,
                evidence_summary="1/3 symptoms match",
            )
        ]
        result = self.doctor.generate_response(
            inquiries=["Do you have a cough?"],
            user_input="I feel hot",
            dialogue_history=[{"role": "Patient", "content": "I feel hot"}],
            scored_diseases=diseases,
            patient_profile=profile,
            mode="inquiry",
            uncertainty=0.4,
        )
        self.assertEqual(result["response"], "Mocked response")
        self.assertIn("symptoms and candidates", result["thinking"])
        self.assertEqual(result["tokens"]["input_tokens"], 120)
        self.assertEqual(result["tokens"]["output_tokens"], 30)
        self.assertEqual(result["tokens"]["total_tokens"], 150)
        self.doctor.chain.invoke.assert_called_once()
        call_args = self.doctor.chain.invoke.call_args.args[0]
        self.assertEqual(call_args["mode"], "inquiry")
        self.assertEqual(call_args["uncertainty"], 0.4)
        self.assertIn("Flu (score: 0.600)", call_args["candidates"])
        self.assertIn("Do you have a cough?", call_args["convergence_instructions"])
        self.assertIn("purposeful", call_args["tone_instructions"].lower())

    def test_generate_response_diagnosis_mode(self):
        self.doctor.chain.invoke.reset_mock()
        diseases = [
            ScoredDisease(
                name="Migraine",
                score=0.95,
                matching_symptoms=["headache", "photophobia"],
                total_symptoms=4,
                idf_coverage=0.8,
                symptom_coverage=0.5,
                evidence_summary="2/4 symptoms match",
            )
        ]
        result = self.doctor.generate_response(
            inquiries=[],
            user_input="My head is killing me",
            dialogue_history=[
                {"role": "Patient", "content": "My head is killing me"}
            ],
            scored_diseases=diseases,
            patient_profile=PatientProfile(),
            mode="diagnosis",
            uncertainty=0.05,
        )
        call_args = self.doctor.chain.invoke.call_args.args[0]
        self.assertEqual(call_args["mode"], "diagnosis")
        self.assertIn("Migraine", call_args["convergence_instructions"])
        self.assertIn("reassuring", call_args["tone_instructions"].lower())
        self.assertEqual(result["response"], "Mocked response")

    def test_compute_token_usage_with_metadata(self):
        msg = AIMessage(content="Hi", usage_metadata={"input_tokens": 10, "output_tokens": 5, "total_tokens": 15})
        usage = self.doctor._compute_token_usage(msg, {}, "Hi")
        self.assertEqual(usage, {"input_tokens": 10, "output_tokens": 5, "total_tokens": 15})

    def test_compute_token_usage_fallback_estimation(self):
        msg = AIMessage(content="Hello world")
        full_inputs = {
            "patient_profile": "test profile",
            "dialogue_history": "No prior history.",
            "mode": "inquiry",
            "uncertainty": 0.5,
            "candidates": "None",
            "domain": "General (not specified)",
            "conformal_status": "No conformal data",
            "tone_instructions": "Be kind",
            "convergence_instructions": "Ask a question",
            "latest_input": "Hello",
        }
        usage = self.doctor._compute_token_usage(msg, full_inputs, "Hello world")
        self.assertGreater(usage["input_tokens"], 0)
        self.assertGreater(usage["output_tokens"], 0)
        self.assertEqual(usage["total_tokens"], usage["input_tokens"] + usage["output_tokens"])


if __name__ == "__main__":
    unittest.main()
