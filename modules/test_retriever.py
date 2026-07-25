from .retrieve import Retriever
from .schemas import PatientProfile


def test_db_a_variations():
    """Test DB-A with various PatientProfile configurations to understand filtering behavior."""
    retriever = Retriever()

    print("=" * 80)
    print("TESTING DB-A WITH VARIOUS PATIENTPROFILE CONFIGURATIONS")
    print("=" * 80)

    # Test 1: Empty profile (baseline)
    print("\n--- Test 1: Empty Profile (Baseline) ---")
    profile1 = PatientProfile(
        summary="Patient with general symptoms",
        confirmed_propositional_symptoms=[],
        ruled_out_diseases=[],
    )
    test_profile(profile1, retriever, "Empty profile")

    # Test 2: Profile with confirmed propositional symptoms
    print("\n--- Test 2: Profile with Confirmed Symptoms ---")
    profile2 = PatientProfile(
        summary="Patient with vision problems",
        confirmed_propositional_symptoms=["blurred vision", "eye pain"],
        ruled_out_diseases=[],
    )
    test_profile(profile2, retriever, "Confirmed symptoms only")

    # Test 3: Profile with ruled out diseases (exclusion filtering)
    print("\n--- Test 3: Profile with Ruled Out Diseases (Exclusion) ---")
    profile3 = PatientProfile(
        summary="Patient with respiratory symptoms but not flu",
        confirmed_propositional_symptoms=["cough", "shortness of breath"],
        ruled_out_diseases=["Influenza", "Common Cold"],
    )
    test_profile(profile3, retriever, "With ruled out diseases")

    # Test 4: Complex profile
    print("\n--- Test 4: Complex Profile ---")
    profile4 = PatientProfile(
        summary="Patient with diabetic symptoms, not flu",
        confirmed_propositional_symptoms=["frequent urination", "excessive thirst"],
        candidate_diseases=["Diabetes", "Diabetes mellitus"],
        ruled_out_diseases=["Influenza", "Common Cold", "Strep Throat"],
    )
    test_profile(profile4, retriever, "Complex profile")

    # Test 5: Profile with summary-only query
    print("\n--- Test 5: Profile with Detailed Summary Only ---")
    profile5 = PatientProfile(
        summary="Patient presents with numbness and insensitivity to pain in both feet, reporting inability to sense pressure from monofilament testing. Examination reveals muscle wasting in the feet with loss of ankle reflexes. The patient also describes occasional dizziness upon standing. These findings are consistent with peripheral nerve involvement requiring comprehensive foot care education.",
        confirmed_propositional_symptoms=[],
        ruled_out_diseases=[],
    )
    test_profile(profile5, retriever, "Detailed summary only")


def test_profile(profile: PatientProfile, retriever: Retriever, test_name: str):
    """Helper function to test a single PatientProfile configuration."""
    print(f"\n{test_name}:")
    print(f"  Summary: {profile.summary[:80]}...")
    print(f"  Confirmed propositions: {profile.confirmed_propositional_symptoms}")
    print(f"  Ruled out diseases: {profile.ruled_out_diseases}")

    try:
        db_a_docs = retriever.retrieve_from_db_a(
            profile=profile, k=5, use_metadata_filter=True
        )
        print(f"  Retrieved {len(db_a_docs)} documents from DB-A")

        if db_a_docs:
            print(f"  First document metadata: {db_a_docs[0].metadata}")
            print(f"  First document content: {db_a_docs[0].page_content[:100]}...")
    except Exception as e:
        print(f"  Error: {e}")


def test_db_b_conformal():
    """Test DB-B with conformal filtering (keeping original test)."""
    retriever = Retriever()

    print("\n" + "=" * 80)
    print("TESTING DB-B WITH CONFORMAL FILTERING")
    print("=" * 80)

    print(f"\nDB-A has {retriever.db_a._collection.count()} documents")
    print(f"DB-B has {retriever.db_b._collection.count()} documents")

    profile = PatientProfile(
        summary="Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
        confirmed_propositional_symptoms=[],
        ruled_out_diseases=[],
    )

    print(f"\nPatient Profile Summary: {profile.summary[:100]}...")
    print(f"Confirmed propositions: {profile.confirmed_propositional_symptoms}")
    print(f"Ruled out diseases: {profile.ruled_out_diseases}")

    print("\n--- Testing retrieve_from_db_b with conformal filtering ---")
    db_b_docs = retriever.retrieve_from_db_b(
        profile=profile,
        k=10,
        q=0.9710,
        apply_conformal_filter=True,
    )

    print(f"\nRetrieved {len(db_b_docs)} documents from DB-B after conformal filtering:")
    for i, doc in enumerate(db_b_docs[:3]):
        print(f"\nDocument {i + 1}:")
        print(f"  Content: {doc.page_content[:200]}...")
        print(f"  Metadata: {doc.metadata}")


if __name__ == "__main__":
    test_db_a_variations()
    # test_db_b_conformal()
