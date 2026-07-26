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

print("=== KEY SYMPTOM ANALYSIS ===")
print(f"Total records with key_symptom: {len(key_symptoms)}")
print(f"Unique key_symptoms (raw): {len(set(key_symptoms))}")


# Basic normalization
def basic_normalize(symptom):
    """Basic normalization: lowercase, strip, replace multiple underscores"""
    symptom = symptom.lower().strip()
    symptom = re.sub(r"_+", "_", symptom)  # Replace multiple underscores with single
    symptom = re.sub(r"[.,;:!?()\[\]{}]", "", symptom)  # Remove punctuation
    return symptom


normalized_symptoms = [basic_normalize(s) for s in key_symptoms]
print(f"Unique key_symptoms (basic normalized): {len(set(normalized_symptoms))}")

# Check for semantic groupings
print("\n=== SEMANTIC GROUPING ANALYSIS ===")

# Group by last word (main symptom)
last_word_groups = {}
for symptom in set(normalized_symptoms):
    words = symptom.split("_")
    if words:
        last_word = words[-1]
        if last_word not in last_word_groups:
            last_word_groups[last_word] = []
        last_word_groups[last_word].append(symptom)

# Show groups with most variations
print(f"Number of unique last words: {len(last_word_groups)}")

# Count variations per group
group_sizes = [(word, len(symptoms)) for word, symptoms in last_word_groups.items()]
group_sizes.sort(key=lambda x: x[1], reverse=True)

print("\nTop 20 symptom groups by number of variations:")
for word, count in group_sizes[:20]:
    print(f"{word}: {count} variations")
    # Show first 3 variations if there are many
    if count > 3:
        variations = last_word_groups[word][:3]
        for v in variations:
            print(f"  - {v}")
        if count > 3:
            print(f"  ... and {count - 3} more")
    print()

# Check for common medical synonyms
print("\n=== COMMON MEDICAL SYNONYM CHECK ===")
synonym_pairs = [
    ("pain", "ache"),
    ("weakness", "fatigue"),
    ("fever", "pyrexia"),
    ("headache", "cephalalgia"),
    ("nausea", "sickness"),
    ("vomiting", "emesis"),
    ("diarrhea", "diarrhoea"),
    ("cough", "tussis"),
    ("bleeding", "hemorrhage"),
    ("bruising", "ecchymosis"),
    ("swelling", "edema"),
    ("rash", "eruption"),
    ("itch", "pruritus"),
    ("shortness_of_breath", "dyspnea"),
    ("chest_pain", "angina"),
]

for term1, term2 in synonym_pairs:
    count1 = sum(1 for s in normalized_symptoms if term1 in s)
    count2 = sum(1 for s in normalized_symptoms if term2 in s)
    if count1 > 0 or count2 > 0:
        print(f"{term1}: {count1} occurrences, {term2}: {count2} occurrences")

# Analyze symptom complexity
print("\n=== SYMPTOM COMPLEXITY ANALYSIS ===")
word_counts = [len(s.split("_")) for s in normalized_symptoms]
print(f"Average words per symptom: {sum(word_counts) / len(word_counts):.1f}")
print(f"Min words: {min(word_counts)}")
print(f"Max words: {max(word_counts)}")

# Distribution of word counts
word_count_dist = Counter(word_counts)
print("\nWord count distribution:")
for count in sorted(word_count_dist.keys()):
    print(
        f"{count} words: {word_count_dist[count]} symptoms ({word_count_dist[count] / len(word_counts) * 100:.1f}%)"
    )

# Check for symptoms that are actually diagnoses or conditions
print("\n=== POTENTIAL DIAGNOSES VS SYMPTOMS ===")
diagnosis_indicators = [
    "syndrome",
    "disease",
    "disorder",
    "cancer",
    "tumor",
    "malignancy",
    "infection",
]
for indicator in diagnosis_indicators:
    count = sum(1 for s in normalized_symptoms if indicator in s)
    if count > 0:
        print(f'Symptoms containing "{indicator}": {count}')

# Sample of very long symptoms (likely complex descriptions)
print("\n=== LONGEST SYMPTOMS (likely complex descriptions) ===")
sorted_by_length = sorted(set(normalized_symptoms), key=lambda x: len(x), reverse=True)
for i, symptom in enumerate(sorted_by_length[:10]):
    print(f"{i + 1}. {symptom} ({len(symptom)} chars)")
