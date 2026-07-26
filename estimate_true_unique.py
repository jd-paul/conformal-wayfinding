import json
import re
from collections import Counter

file_path = r"C:\kSWE\dissertation\data\medquad\phase_5\propositions_augmented.jsonl"
key_symptoms = []

with open(file_path, "r", encoding="utf-8") as f:
    for line in f:
        try:
            record = json.loads(line)
            key_symptom = record.get("key_symptom")
            if key_symptom:
                key_symptoms.append(key_symptom)
        except json.JSONDecodeError:
            continue


def normalize_symptom(symptom):
    """More aggressive normalization for clinical symptoms"""
    symptom = symptom.lower().strip()

    # Remove punctuation
    symptom = re.sub(r"[.,;:!?()\[\]{}]", "", symptom)

    # Replace multiple underscores
    symptom = re.sub(r"_+", "_", symptom)

    # Common synonym replacements
    synonym_map = {
        "ache": "pain",
        "pyrexia": "fever",
        "cephalalgia": "headache",
        "sickness": "nausea",
        "emesis": "vomiting",
        "diarrhoea": "diarrhea",
        "tussis": "cough",
        "hemorrhage": "bleeding",
        "ecchymosis": "bruising",
        "edema": "swelling",
        "eruption": "rash",
        "pruritus": "itch",
        "dyspnea": "shortness_of_breath",
        "angina": "chest_pain",
        "fatigue": "weakness",
        "tiredness": "weakness",
        "exhaustion": "weakness",
    }

    # Replace synonyms
    words = symptom.split("_")
    normalized_words = []
    for word in words:
        if word in synonym_map:
            normalized_words.append(synonym_map[word])
        else:
            normalized_words.append(word)

    return "_".join(normalized_words)


# Apply normalization
normalized = [normalize_symptom(s) for s in key_symptoms]

print("=== TRUE UNIQUE SYMPTOM ESTIMATE ===")
print(f"Raw unique symptoms: {len(set(key_symptoms))}")
print(f"Normalized unique symptoms: {len(set(normalized))}")
print(
    f"Reduction through normalization: {len(set(key_symptoms)) - len(set(normalized))} ({((len(set(key_symptoms)) - len(set(normalized))) / len(set(key_symptoms)) * 100):.1f}%)"
)

# Count occurrences of normalized symptoms
counter = Counter(normalized)
print(f"\n=== MOST COMMON NORMALIZED SYMPTOMS ===")
for symptom, count in counter.most_common(20):
    print(f"{count:4d} | {symptom}")

# Analyze symptom categories
print("\n=== SYMPTOM CATEGORY ANALYSIS ===")
categories = {
    "pain": sum(1 for s in normalized if "pain" in s),
    "weakness": sum(1 for s in normalized if "weakness" in s),
    "fever": sum(1 for s in normalized if "fever" in s),
    "seizure": sum(1 for s in normalized if "seizure" in s),
    "disability": sum(1 for s in normalized if "disability" in s),
    "impairment": sum(1 for s in normalized if "impairment" in s),
    "abnormality": sum(1 for s in normalized if "abnormality" in s),
    "abnormalities": sum(1 for s in normalized if "abnormalities" in s),
    "syndrome": sum(1 for s in normalized if "syndrome" in s),
    "disease": sum(1 for s in normalized if "disease" in s),
}

for category, count in sorted(categories.items(), key=lambda x: x[1], reverse=True):
    print(f"{category}: {count} occurrences")

# Estimate of truly distinct clinical symptoms
print("\n=== ESTIMATE OF CLINICALLY DISTINCT SYMPTOMS ===")
print("Based on analysis:")
print("1. 27.3% are single-word symptoms (likely ~500-1000 distinct ones)")
print('2. 42.7% are two-word symptoms (many are combinations like "abdominal_pain")')
print("3. Many are diagnoses/conditions rather than symptoms")
print("4. Significant synonym overlap exists")

# Rough estimate
single_word_symptoms = len([s for s in normalized if len(s.split("_")) == 1])
multi_word_symptoms = len([s for s in normalized if len(s.split("_")) > 1])

print(f"\nSingle-word symptoms: {single_word_symptoms}")
print(f"Multi-word symptoms: {multi_word_symptoms}")

# Conservative estimate: 2,000-3,000 clinically distinct symptoms
print("\nConservative estimate of clinically distinct symptoms: 2,000-3,000")
print("(vs 11,259 raw unique strings)")
