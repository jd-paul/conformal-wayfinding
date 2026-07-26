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

# Basic normalization analysis
print("=== Basic Analysis ===")
print(f"Total key_symptoms: {len(key_symptoms)}")
print(f"Unique key_symptoms: {len(set(key_symptoms))}")

# Check for empty strings
empty_count = sum(1 for s in key_symptoms if not s.strip())
print(f"Empty/whitespace-only symptoms: {empty_count}")

# Check length distribution
lengths = [len(s) for s in key_symptoms]
print(f"Average length: {sum(lengths) / len(lengths):.1f} chars")
print(f"Min length: {min(lengths)} chars")
print(f"Max length: {max(lengths)} chars")

# Look at most common values
counter = Counter(key_symptoms)
print(f"\n=== Top 20 Most Common Key Symptoms ===")
for symptom, count in counter.most_common(20):
    print(f"{count:4d} | {symptom}")

# Check for case variations
lowercase_set = set(s.lower() for s in key_symptoms)
print(f"\n=== Case Normalization ===")
print(f"Unique lowercase symptoms: {len(lowercase_set)}")
print(
    f"Reduction from case normalization: {len(set(key_symptoms)) - len(lowercase_set)}"
)


# Check for punctuation variations
def normalize_punctuation(text):
    # Remove common punctuation
    text = re.sub(r"[.,;:!?()\[\]{}]", "", text)
    # Normalize whitespace
    text = " ".join(text.split())
    return text.lower().strip()


normalized_set = set(normalize_punctuation(s) for s in key_symptoms)
print(f"\n=== Punctuation Normalization ===")
print(f"Unique normalized (lowercase, no punctuation): {len(normalized_set)}")
print(
    f"Reduction from full normalization: {len(set(key_symptoms)) - len(normalized_set)}"
)

# Show examples of variations
print(f"\n=== Example Variations ===")
# Find symptoms that normalize to the same value
normalized_dict = {}
for symptom in key_symptoms:
    norm = normalize_punctuation(symptom)
    if norm not in normalized_dict:
        normalized_dict[norm] = []
    normalized_dict[norm].append(symptom)

# Show groups with multiple variations
variation_groups = [
    (norm, variants) for norm, variants in normalized_dict.items() if len(variants) > 1
]
print(f"Number of symptom groups with variations: {len(variation_groups)}")

if variation_groups:
    print(f"\nSample variation groups (first 5):")
    for norm, variants in variation_groups[:5]:
        print(f'  Normalized: "{norm}"')
        for v in variants[:3]:  # Show first 3 variations
            print(f'    - "{v}"')
        if len(variants) > 3:
            print(f"    ... and {len(variants) - 3} more")
